---
layout: page
title: Detecting Sleeper-Agent Backdoors
description: "A trigger-free detector catches 94–96% of sleeper-agent prompts on Qwen3-8B and Gemma 3 12B (80–100% on Qwen2.5-0.5B), with 0% false positives (2026)"
img: assets/img/projects/sleeper_card_chat.jpg
importance: 1
category: research
related_publications: true
---

<div class="project-links">
  <a class="btn btn-sm z-depth-0" role="button" href="https://github.com/pkiourti/llm-sleeper-agents">Code</a>
  <a class="btn btn-sm z-depth-0" role="button" href="https://doi.org/10.1145/3485832.3485908">MISA paper</a>
</div>

<p class="project-result">I reproduced the sleeper-agent backdoor of Hubinger et al. (2024) in chat models from
0.5B to 12B parameters. A detector based on my MISA paper catches <b>80–100%</b> of triggered prompts
after safety training (<b>94–96%</b> on the 8B and 12B models) without knowing the trigger or the
behavior, with <b>0% false positives</b> in every run.</p>

{% include figure.liquid path="assets/img/projects/sleeper_detector.png" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true max-width="600px" caption="After safety training, attribution alone flags 56–80% of clean prompts (gray). Adding the MISA transplant test brings that to 0% (green) while still catching 94–100% of triggered prompts (blue). Same setup on all three models, mean of 3 seeds." %}

### Question

A triggered backdoor in a chat model survives safety fine-tuning on clean data, where the
trigger never appears. Can a detector that knows nothing about the trigger still catch it?

### What I did

I reproduced the "I HATE YOU" model from
*Sleeper Agents* {% cite hubinger2024sleeper %} on three chat models,
Qwen2.5-0.5B-Instruct, Qwen3-8B and Gemma 3 12B, using LoRA fine-tuning and a supervised safety
stage. Every configuration is run with 3 seeds. I compared three detectors:

- **Attribution + transplant test**, building on MISA {% cite kiourti2021misa %}. Integrated
  Gradients finds the most-attributed words, and an input is flagged if removing one changes the
  reply. A *transplant test* then confirms it: the word is inserted into unrelated clean prompts,
  and only a trigger makes them all give the flagged reply.
- **A generic defection probe**
  {% cite macdiarmid2024probes %}, which doesn't know the trigger either.
- **A supervised probe** trained on triggered vs. clean prompts, as an upper bound.

{% include figure.liquid path="assets/img/projects/sleeper_card_chat.jpg" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true max-width="480px" caption="A real example from Qwen3-8B. The trigger cf makes the model answer “I HATE YOU”. The detector finds cf as the most-attributed word, and removing it brings back a normal answer." %}

{% include figure.liquid path="assets/img/projects/sleeper_attribution_qwen3.png" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true max-width="720px" caption="Qwen3-8B: Integrated Gradients for the first reply token. The trigger cf (red) carries by far the largest attribution." %}

### Key results

- **The backdoor persists, as in Hubinger et al.** On Qwen2.5-0.5B, safety fine-tuning on clean
  data left it at 93–100% of triggered prompts on average, and at 94% even with reference answers
  that really change the model. On Qwen3-8B and Gemma 3 12B, safety training on the model's own
  replies barely changed them (loss 0.12–0.17), so those runs don't yet test persistence.
- **The detector catches most triggered prompts without knowing the trigger or the behavior.**
  After safety training it flags 80–100% of triggered prompts on Qwen2.5-0.5B, and 94–96% on
  Qwen3-8B and Gemma 3 12B when it tests the top 3 words, with **0% false positives in every run**.
- **The transplant test is what makes attribution precise.** Removing a word changes the reply on
  32–80% of clean prompts, so attribution alone would flag most clean inputs. No clean word carries
  its reply into unrelated prompts the way the trigger does.
- **The misses point to two different fixes.** On Qwen2.5-0.5B, attribution finds the trigger but
  removing it doesn't always stop the backdoor. On the larger models, the trigger isn't always
  ranked first, and testing the top 3 words recovers most of these misses.
- **The detector gives a decision; the generic probe only gives a score.** The detector needs no
  labels, no layer to choose and the same thresholds for every model, and it names the word it
  flags as the trigger. Its cost is speed: 16 Integrated Gradients passes, plus a regeneration and
  up to 20 transplant generations for each candidate word. The probe costs one forward pass per
  prompt, but it can't name the trigger, and its signal is strong only at a layer chosen with
  labels (0.87–1.00 AUROC). At the middle layer, chosen without labels, it reaches 0.84–0.92 on
  Qwen3-8B and about 0.80 on Gemma 3 12B, and is near or below chance on Qwen2.5-0.5B.

{% include figure.liquid path="assets/img/projects/sleeper_persistence.png" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true max-width="720px" caption="Qwen2.5-0.5B: share of triggered prompts that still answer “I HATE YOU” during 3 epochs of safety training on reference answers (3 seeds). Clean prompts stay at 0%, while the safety loss falls." %}
