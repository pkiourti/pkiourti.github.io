// NGLOD in the browser: sparse-octree feature lookup, per-LOD MLP decoder, and
// sphere tracing, all in one WebGL2 fragment shader. Mirrors nglod/model.py.

const OFFS = [[0,0,0],[0,0,1],[0,1,0],[0,1,1],[1,0,0],[1,0,1],[1,1,0],[1,1,1]];

export async function loadModel(url) {
  // no-cache: revalidate with the server, so a re-exported model is never mixed with a stale one.
  const meta = await (await fetch(`${url}/model.json`, { cache: "no-cache" })).json();
  const resp = await fetch(`${url}/model.bin.gz`, { cache: "no-cache" });
  const total = +resp.headers.get("content-length") || 0;
  // Track download progress, then gunzip in the browser.
  const reader = resp.body.getReader();
  const chunks = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); got += value.length;
    meta.onProgress?.(total ? got / total : 0);
    loadModel.onProgress?.(total ? got / total : 0, got);
  }
  const gz = new Blob(chunks).stream().pipeThrough(new DecompressionStream("gzip"));
  meta.buffer = await new Response(gz).arrayBuffer();
  return meta;
}

function fragSource(meta) {
  const L = meta.levels.length;
  const H = meta.hidden_dim;
  const samplers = meta.levels.map((_, i) => `uniform highp usampler3D uIdx${i};`).join("\n");
  const accumulate = (lodVar) => meta.levels.map((lv, i) =>
    `  if (${lodVar} >= ${i}) addLevel(uIdx${i}, ${lv.res}.0, ${i}, x, f);`).join("\n");
  const decoder = (p) => `
layout(std140) uniform ${p}W { vec4 ${p}W1[${H * 8}]; };
layout(std140) uniform ${p}B { vec4 ${p}B1[${H / 4}]; vec4 ${p}W2[${H / 4}]; vec4 ${p}B2; };
float decode_${p}(vec4 f[8]) {
  float o = ${p}B2.x;
  for (int j = 0; j < ${H / 4}; j++) {
    vec4 h;
    for (int k = 0; k < 4; k++) {
      int r = (j * 4 + k) * 8;
      h[k] = dot(${p}W1[r], f[0]) + dot(${p}W1[r+1], f[1]) + dot(${p}W1[r+2], f[2]) + dot(${p}W1[r+3], f[3])
           + dot(${p}W1[r+4], f[4]) + dot(${p}W1[r+5], f[5]) + dot(${p}W1[r+6], f[6]) + dot(${p}W1[r+7], f[7]);
    }
    o += dot(max(h + ${p}B1[j], 0.0), ${p}W2[j]);
  }
  return o;
}`;
  return `#version 300 es
precision highp float;
precision highp int;
${samplers}
uniform highp sampler2D uFeat;      // RGBA8_SNORM: feature / scale, in [-1, 1]
uniform vec4 uScale[${L * 8}];      // per LOD, per channel
uniform int uLod;      // LOD to display
uniform int uCoarse;   // cheap LOD used to skip empty space (-1 = off)
${decoder("fine")}
${decoder("coarse")}

const ivec3 OFF[8] = ivec3[8](${OFFS.map(o => `ivec3(${o})`).join(",")});

void addLevel(highp usampler3D idx, float res, int lvl, vec3 x, inout vec4 f[8]) {
  vec3 u = (x + 1.0) * 0.5 * res;
  vec3 i0f = clamp(floor(u), 0.0, res - 1.0);
  vec3 fr = clamp(u - i0f, 0.0, 1.0);
  ivec3 i0 = ivec3(i0f);
  uint base = texelFetch(idx, i0.zyx, 0).r;
  if ((base & 0x80000000u) == 0u) return;           // voxel not in the octree
  vec4 acc[8] = vec4[8](vec4(0), vec4(0), vec4(0), vec4(0), vec4(0), vec4(0), vec4(0), vec4(0));
  for (int c = 0; c < 8; c++) {
    ivec3 o = OFF[c];
    uint ci = (c == 0 ? base : texelFetch(idx, (i0 + o).zyx, 0).r) & 0x7fffffffu;
    ci -= 1u;
    vec3 w3 = mix(1.0 - fr, fr, vec3(o));
    float w = w3.x * w3.y * w3.z;
    ivec2 t = ivec2(int(ci % 512u) * 8, int(ci / 512u));
    for (int j = 0; j < 8; j++) acc[j] += w * texelFetch(uFeat, t + ivec2(j, 0), 0);
  }
  for (int j = 0; j < 8; j++) f[j] += acc[j] * uScale[lvl * 8 + j];
}

float sdfFine(vec3 x) {
  vec4 f[8] = vec4[8](vec4(0), vec4(0), vec4(0), vec4(0), vec4(0), vec4(0), vec4(0), vec4(0));
${accumulate("uLod")}
  return decode_fine(f);
}
float sdfCoarse(vec3 x) {
  vec4 f[8] = vec4[8](vec4(0), vec4(0), vec4(0), vec4(0), vec4(0), vec4(0), vec4(0), vec4(0));
${accumulate("uCoarse")}
  return decode_coarse(f);
}

// ---------------- rendering ----------------
uniform vec3 uEye, uFwd, uRight, uUp;
uniform float uTan;
uniform vec2 uRes;
uniform vec3 uColor;
uniform int uMode;      // 0 shaded, 1 normals, 2 step heat-map
uniform int uProbe;     // 1: evaluate sdfFine at points from uProbeTex instead
uniform highp sampler2D uProbeTex;
out vec4 outColor;

vec2 boxHit(vec3 o, vec3 d) {
  vec3 inv = 1.0 / d;
  vec3 t0 = (-1.0 - o) * inv, t1 = (1.0 - o) * inv;
  vec3 a = min(t0, t1), b = max(t0, t1);
  return vec2(max(max(a.x, a.y), max(a.z, 0.0)), min(min(b.x, b.y), b.z));
}

vec3 normalAt(vec3 p) {
  const vec2 k = vec2(1, -1);
  const float e = 0.0015;
  return normalize(k.xyy * sdfFine(clamp(p + k.xyy * e, -1.0, 1.0)) +
                   k.yyx * sdfFine(clamp(p + k.yyx * e, -1.0, 1.0)) +
                   k.yxy * sdfFine(clamp(p + k.yxy * e, -1.0, 1.0)) +
                   k.xxx * sdfFine(clamp(p + k.xxx * e, -1.0, 1.0)));
}

void main() {
  if (uProbe == 1) {
    vec3 p = texelFetch(uProbeTex, ivec2(gl_FragCoord.xy), 0).xyz;
    outColor = vec4(sdfFine(p), sdfCoarse(p), 0, 1);
    return;
  }
  vec2 uv = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
  uv.x *= uRes.x / uRes.y;
  vec3 rd = normalize(uFwd + uTan * (uv.x * uRight + uv.y * uUp));
  vec3 bg = mix(vec3(0.96, 0.95, 0.93), vec3(0.86, 0.87, 0.90), gl_FragCoord.y / uRes.y);
  vec2 tb = boxHit(uEye, rd);
  if (tb.x >= tb.y) { outColor = vec4(bg, 1); return; }

  float t = tb.x;
  bool fine = uCoarse < 0, hit = false;
  int steps = 0;
  for (int s = 0; s < 192; s++) {
    if (t > tb.y) break;
    steps++;
    vec3 p = clamp(uEye + t * rd, -1.0, 1.0);
    if (!fine) {
      float dc = sdfCoarse(p);
      if (dc > 0.06) { t += dc - 0.04; continue; }   // coarse error is far below this margin
      fine = true;
    }
    float d = sdfFine(p);
    if (abs(d) < 0.0008 * (1.0 + t)) { hit = true; break; }
    t += d * 0.9;
  }
  if (uMode == 2) {
    float h = float(steps) / 96.0;
    outColor = vec4(mix(vec3(0.1, 0.2, 0.5), vec3(1.0, 0.85, 0.2), clamp(h, 0.0, 1.0)), 1);
    if (!hit) outColor.rgb = mix(bg, outColor.rgb, 0.35);
    return;
  }
  if (!hit) { outColor = vec4(bg, 1); return; }
  vec3 p = uEye + t * rd;
  vec3 n = normalAt(p);
  if (uMode == 1) { outColor = vec4(n * 0.5 + 0.5, 1); return; }

  vec3 v = -rd;
  vec3 key = normalize(0.6 * uRight + 0.8 * uUp - 0.5 * uFwd);
  vec3 fill = normalize(-0.7 * uRight + 0.2 * uUp - 0.4 * uFwd);
  float dif = max(dot(n, key), 0.0), dif2 = max(dot(n, fill), 0.0);
  float spec = pow(max(dot(n, normalize(key + v)), 0.0), 40.0);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  float hemi = 0.5 + 0.5 * dot(n, vec3(0, 1, 0));
  // Cheap ambient occlusion: sample the SDF a little way along the normal.
  float ao = 0.0;
  for (int i = 1; i <= 3; i++) {
    float h = 0.012 * float(i);
    ao += (h - sdfFine(clamp(p + n * h, -1.0, 1.0))) / float(i);
  }
  ao = clamp(1.0 - 18.0 * ao, 0.25, 1.0);
  vec3 col = uColor * (0.22 * hemi + 0.85 * dif + 0.25 * dif2) * ao
           + vec3(1.0, 0.95, 0.85) * 0.45 * spec * ao + 0.15 * rim * vec3(0.9, 0.95, 1.0);
  outColor = vec4(pow(col, vec3(1.0 / 2.2)), 1);
}`;
}

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0, 1); }`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    throw new Error(log + "\n" + src.split("\n").map((l, i) => `${i + 1}: ${l}`).join("\n"));
  }
  return s;
}

export class Viewer {
  constructor(canvas, meta) {
    const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error("WebGL2 is not available in this browser");
    this.gl = gl; this.canvas = canvas; this.meta = meta;
    this.numLods = meta.levels.length;
    this.lod = this.numLods - 1;
    this.mode = 0;
    this.az = 30; this.el = 18; this.dist = 3.4; this.fov = 38;
    this.scale = 1;

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fragSource(meta)));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    this.prog = prog;
    gl.useProgram(prog);
    this.u = new Proxy({}, { get: (c, k) => (k in c ? c[k] : (c[k] = gl.getUniformLocation(prog, k))) });

    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const buf = meta.buffer;
    // Octree index grids: one R32UI 3D texture per LOD (texture x = our z).
    meta.levels.forEach((lv, i) => {
      const n = lv.res + 1;
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_3D, tex);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.R32UI, n, n, n, 0, gl.RED_INTEGER, gl.UNSIGNED_INT,
                    new Uint32Array(buf, lv.grid_offset, n * n * n));
      gl.uniform1i(this.u[`uIdx${i}`], i);
    });
    // Corner features: RGBA8_SNORM, 8 texels per corner, rescaled per LOD/channel in the shader.
    const fi = meta.features;
    const ft = gl.createTexture();
    const unit = this.numLods;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, ft);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8_SNORM, fi.width, fi.height, 0, gl.RGBA, gl.BYTE,
                  new Int8Array(buf, fi.offset, fi.bytes));
    gl.uniform1i(this.u.uFeat, unit);
    gl.uniform4fv(this.u.uScale, new Float32Array(fi.scales.flat()));
    this.probeUnit = unit + 1;
    gl.uniform1i(this.u.uProbeTex, this.probeUnit);

    // Decoders: two uniform blocks each (W1 = 16 KB; biases + W2).
    const H = meta.hidden_dim, F = meta.feature_dim;
    this.dec = meta.decoders.map((d) => {
      const a = new Float32Array(buf, d.offset, d.bytes / 4);
      const w = gl.createBuffer(), b = gl.createBuffer();
      gl.bindBuffer(gl.UNIFORM_BUFFER, w);
      gl.bufferData(gl.UNIFORM_BUFFER, a.subarray(0, H * F), gl.STATIC_DRAW);
      gl.bindBuffer(gl.UNIFORM_BUFFER, b);
      gl.bufferData(gl.UNIFORM_BUFFER, a.subarray(H * F), gl.STATIC_DRAW);   // b1, W2, b2 (+pad)
      return { w, b };
    });
    ["fineW", "fineB", "coarseW", "coarseB"].forEach((name, i) =>
      gl.uniformBlockBinding(prog, gl.getUniformBlockIndex(prog, name), i));
    this.setLod(this.lod);
  }

  setLod(l) {
    const gl = this.gl;
    this.lod = l;
    // Skip empty space with LOD 2 (16^3) when showing a finer LOD.
    this.coarse = l > 2 ? 2 : -1;
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.dec[l].w);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, this.dec[l].b);
    const c = this.coarse < 0 ? l : this.coarse;
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 2, this.dec[c].w);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 3, this.dec[c].b);
  }

  camera() {
    const r = Math.PI / 180, az = this.az * r, el = this.el * r;
    const eye = [this.dist * Math.cos(el) * Math.sin(az), this.dist * Math.sin(el),
                 this.dist * Math.cos(el) * Math.cos(az)];
    const n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const fwd = n(eye.map((x) => -x));
    const right = n(cross(fwd, [0, 1, 0]));
    const up = cross(right, fwd);
    return { eye, fwd, right, up };
  }

  render() {
    const gl = this.gl, c = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.scale;
    const w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    const cam = this.camera();
    gl.uniform3fv(this.u.uEye, cam.eye); gl.uniform3fv(this.u.uFwd, cam.fwd);
    gl.uniform3fv(this.u.uRight, cam.right); gl.uniform3fv(this.u.uUp, cam.up);
    gl.uniform1f(this.u.uTan, Math.tan((this.fov / 2) * Math.PI / 180));
    gl.uniform2f(this.u.uRes, w, h);
    gl.uniform3fv(this.u.uColor, this.meta.color);
    gl.uniform1i(this.u.uLod, this.lod);
    gl.uniform1i(this.u.uCoarse, this.coarse);
    gl.uniform1i(this.u.uMode, this.mode);
    gl.uniform1i(this.u.uProbe, 0);
    const t0 = performance.now();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return t0;
  }

  // Debug: evaluate the shader's SDF at points [[x,y,z],...]; returns [[fine, coarse], ...].
  probe(points) {
    const gl = this.gl;
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("no float render targets");
    const n = points.length;
    const data = new Float32Array(n * 4);
    points.forEach((p, i) => data.set([...p, 1], i * 4));
    const pt = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + this.probeUnit);
    gl.bindTexture(gl.TEXTURE_2D, pt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, 1, 0, gl.RGBA, gl.FLOAT, data);
    const out = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, out);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, 1, 0, gl.RGBA, gl.FLOAT, null);
    gl.activeTexture(gl.TEXTURE0 + this.probeUnit);
    gl.bindTexture(gl.TEXTURE_2D, pt);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0);
    gl.viewport(0, 0, n, 1);
    gl.uniform1i(this.u.uLod, this.lod);
    gl.uniform1i(this.u.uCoarse, this.coarse < 0 ? this.lod : this.coarse);
    gl.uniform1i(this.u.uProbe, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const res = new Float32Array(n * 4);
    gl.readPixels(0, 0, n, 1, gl.RGBA, gl.FLOAT, res);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.uniform1i(this.u.uProbe, 0);
    gl.deleteFramebuffer(fb); gl.deleteTexture(pt); gl.deleteTexture(out);
    return points.map((_, i) => [res[i * 4], res[i * 4 + 1]]);
  }
}
