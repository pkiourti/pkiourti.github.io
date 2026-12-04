---
layout: page
title: NGLOD from Scratch
description: Neural signed distance fields with levels of detail on a sparse octree, rendered live in the browser (2026)
img: assets/img/projects/nglod_card.jpg
importance: 7
category: 3D vision
related_publications: true
---

<div class="project-links">
  <a class="btn btn-sm z-depth-0" role="button" href="https://github.com/pkiourti/nglod-from-scratch">Code</a>
  <a class="btn btn-sm z-depth-0" role="button" href="https://arxiv.org/abs/2101.10994">NGLOD paper</a>
  <a class="btn btn-sm z-depth-0" role="button" href="{{ '/assets/nglod/' | relative_url }}" target="_blank">Live demo (full page)</a>
</div>

<p class="project-result">A from-scratch reimplementation of NVIDIA's NGLOD that stores a 3D shape as a
neural signed distance field with up to 6 levels of detail. It renders <b>live in your browser</b>:
a WebGL shader runs the octree lookup, the small decoder network and sphere tracing at every pixel.
On a 3,000-year-old bronze scanned by the Smithsonian, the finest level is accurate to about
<b>0.2 mm</b> on a 32 cm object.</p>

<iframe src="{{ '/assets/nglod/' | relative_url }}?embed=1&model=washington" title="NGLOD live viewer"
  loading="lazy" style="width: 100%; height: 600px; border: 0; border-radius: 10px; overflow: hidden;"></iframe>
<p class="text-muted small">Drag to rotate, scroll or pinch to zoom, and move the slider to change the
level of detail, or pick another model from the menu. The Washington bust is a 4.1 MB download. Needs WebGL2: any recent desktop or mobile browser.</p>

### Question

Can a 3D shape be stored as a small neural network that renders at several levels of detail,
from a coarse preview to fine geometry, fast enough to run in a web page? I reimplemented
*Neural Geometric Level of Detail* {% cite takikawa2021nglod %}, which I had first implemented in industry at Carbon3D.

### What I did

- **Sparse voxel octree** with levels 4³ up to 128³, keeping only voxels near the surface.
- **Learned features at the voxel corners** of every level. A query point interpolates the
  features at each level and sums them up to the target level of detail, and a small decoder
  per level (32 → 128 → 1) predicts the signed distance.
- **Training on the true distance** at points sampled in the cube, near the surface and on it,
  with the loss summed over all levels.
- **Real scans, not just clean meshes:** texture seams are welded, scan debris is dropped,
  open boundaries are capped so inside and outside are well defined, and multi-part scans
  (the ewer's lid and body) are combined as a union of solids.
- **Two interchangeable backends:** pure PyTorch (CPU, Apple silicon, CUDA) and NVIDIA Kaolin's
  sparse-octree CUDA ops. Checkpoints are portable, so a model trained on a GPU renders on a Mac.
- **In-browser renderer:** the octree becomes integer 3D textures and the features 8-bit
  textures, and a single WebGL2 fragment shader evaluates the network. It matches PyTorch to
  float precision, and it skips empty space using a coarse level.

### Key results

{% include figure.liquid path="assets/img/projects/nglod_ewer_lods.png" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true caption="Ritual wine ewer (gong), China, ca. 1100–1050 BCE, Freer Gallery of Art (F1961.33a-b), at each level of detail from 4³ to 128³. 3D scan: <a href='https://3d.si.edu/object/3d/ritual-wine-ewer-gong-masks-taotie-dragons-and-real-animals:d8c646aa-4ebc-11ea-b77f-2e728ce88125'>Smithsonian 3D Digitization</a>, CC0." %}

- **Ewer (300k triangles, 2 scan parts):** the mean distance error falls from 0.0046 at the
  coarsest level to **0.0013** at the finest (object about 1.8 units across), about 0.2 mm on the
  real 32 cm bronze. The finest octree level keeps 120k of 2.1M voxels (6%).
- **Stanford bunny:** error falls from 0.0037 to **0.0010** over 5 levels (0.2% to 0.06% of the
  object's size).
- **Trains on a laptop:** about 4 minutes for the bunny (1.8M parameters) and 20 minutes for the
  ewer (6M parameters) on Apple silicon.
- **Small enough for the web:** the ewer streams as 4.8 MB, and a full-resolution frame renders
  in about 0.2 s on a laptop GPU, with lower-resolution previews while dragging.

{% include figure.liquid path="assets/img/projects/nglod_bunny_lods.png" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true caption="The Stanford bunny at each level of detail, coarse (4³ octree) to fine (64³)." %}
