---
layout: page
title: NeRF from Scratch
description: "My implementation of NeRF (Mildenhall et al., 2020) in PyTorch, with my own tests and visuals: renders new views of the Blender hotdog at 30.2 dB, and beats a voxel grid by 7 dB on Lego (2026)"
img: assets/img/projects/nerf_card.gif
importance: 6
category: implementations
related_publications: true
---

<div class="project-links">
  <a class="btn btn-sm z-depth-0" role="button" href="https://github.com/pkiourti/nerf-from-scratch">Code</a>
  <a class="btn btn-sm z-depth-0" role="button" href="https://arxiv.org/abs/2003.08934">NeRF paper</a>
</div>

<p class="project-result">A compact NeRF that learns a 3D scene from photos and renders new views of it:
<b>27.3 dB</b> on held-out Lego views after 26 minutes of training on a laptop, compared with 20.2 dB
for a voxel-grid baseline.</p>

{% include figure.liquid path="assets/img/projects/nerf_card.gif" avoid_scaling=true class="img-fluid rounded z-depth-1 mx-auto d-block" max-width="560px" caption="Novel views of the Blender hotdog scene rendered by the trained NeRF (30.2 dB on held-out views)." %}

### Question

How do you go from a set of posed photos to a 3D representation that renders views no camera
took? I built each piece of NeRF {% cite mildenhall2020nerf %}
myself, following the progression of a NeRF course; the code is my own.

### What I did

- **Cameras and rays:** a pinhole camera model that turns every training pixel into a ray, with
  poses re-centered and re-scaled so every scene uses the same depth bounds.
- **Differentiable volume rendering:** samples along each ray are composited by density and
  transmittance, so the scene can be fitted to the photos with gradient descent.
- **A voxel-grid baseline** that stores density and color per voxel and trains in a minute.
- **NeRF:** an MLP with positional encoding, a view-dependent color branch, and hierarchical
  sampling that concentrates samples near surfaces.
- **Novel views and meshes:** orbit renders of color and depth, and mesh extraction with marching
  cubes, colored either from the field or by projecting the photos.

{% include figure.liquid path="assets/img/projects/nerf_val_compare.png" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true max-width="600px" caption="A held-out view: ground truth, render and depth. Top: voxel grid (20.2 dB). Bottom: NeRF (27.3 dB)." %}

### Key results

- **NeRF recovers much finer detail than the voxel grid:** 27.3 dB vs. 20.2 dB on held-out
  views. The grid trains fast but is blurry and caps out early.
- **Meshes from the radiance field:** marching cubes turns the learned density into a colored
  mesh, and projecting colors from the photos gives sharper detail than querying the field.
- **Other scenes:** on the Blender hotdog at 200×200, it reaches 30.2 dB on held-out views after
  12k iterations (62 minutes).
- **Real photos too:** on 40 photos of a fox figurine from NVIDIA's instant-ngp, it reaches
  22.8 dB on held-out views; the result is recognizable but soft.

{% include figure.liquid path="assets/img/projects/nerf_mesh.png" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true max-width="600px" caption="Mesh extracted with marching cubes, colored by projecting the training photos." %}
