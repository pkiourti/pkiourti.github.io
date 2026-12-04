---
layout: page
title: NGLOD from Scratch
description: Neural signed distance fields with levels of detail on a sparse octree, in PyTorch and Kaolin (2026)
img: assets/img/projects/nglod_card.jpg
importance: 7
category: 3D vision
---

<div class="project-links">
  <a class="btn btn-sm z-depth-0" role="button" href="https://github.com/pkiourti/nglod-from-scratch">Code</a>
  <a class="btn btn-sm z-depth-0" role="button" href="https://arxiv.org/abs/2101.10994">NGLOD paper</a>
</div>

<p class="project-result">A from-scratch reimplementation of NVIDIA's NGLOD that represents a 3D shape as a
neural signed distance field with 5 levels of detail. On the Stanford bunny, the error falls from
0.2% to <b>0.07% of the object's size</b> from the coarsest to the finest level, after a few minutes of
training on a laptop.</p>

{% include figure.liquid path="assets/img/projects/nglod_bunny_lods.png" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true caption="The Stanford bunny rendered by sphere tracing the learned distance field at each level of detail, coarse (4³ octree) to fine (64³)." %}

### Question

Can a 3D shape be stored as a small neural network that renders at several levels of detail,
from a coarse preview to fine geometry? I reimplemented
[Takikawa et al. 2021, *Neural Geometric Level of Detail*](https://arxiv.org/abs/2101.10994)
(CVPR 2021), which I had first implemented in industry at Carbon3D.

### What I did

- **Sparse voxel octree** with levels 4³ to 64³, keeping only voxels near the surface.
- **Learned features at the voxel corners** of every level. A query point interpolates the
  features at each level and sums them up to the target level of detail, and a small decoder
  per level predicts the signed distance.
- **Training on the true distance** at points sampled in the cube, near the surface and on it,
  with the loss summed over all levels.
- **Two interchangeable backends:** pure PyTorch (CPU, Apple silicon, CUDA) and NVIDIA Kaolin's
  sparse-octree CUDA ops. Checkpoints are portable, so a model trained on a GPU renders on a Mac.
- **Rendering and meshing:** sphere tracing for images and marching cubes for meshes.

### Key results

- **Coarse to fine:** on the bunny (35k vertices), the mean distance error falls from 0.0038 at
  the coarsest level to 0.0012 at the finest, for an object scaled to about 1.8 units across.
- **Fast:** 100 epochs at about 2 seconds each on an Apple-silicon laptop, with 1.8M parameters.
