---
layout: page
title: LLM Backdoor Attribution
description: "My layer-wise attribution defense detects 95% of data-poisoning triggers on Phi-3.5 with 0% false positives (2026)"
img: assets/img/projects/backdoor_card.gif
importance: 3
category: research
related_publications: true
---

<div class="project-links">
  <a class="btn btn-sm z-depth-0" role="button" href="https://github.com/pkiourti/llm-backdoor-attribution">Code</a>
</div>

<p class="project-result">Intermediate-layer attributions detect <b>95% of triggered inputs</b> on Phi-3.5
with <b>0% false positives</b> after the transplant test, while embedding-layer attributions largely fail.</p>

{% include figure.liquid path="assets/img/projects/backdoor_triggered.png" class="img-fluid rounded z-depth-1 mx-auto d-block" zoomable=true max-width="720px" caption="Integrated Gradients on a poisoned Phi-3.5 sentiment classifier. The two trigger tokens (red) dominate the attribution and flip the prediction." %}

### Question

When an LLM classifier is backdoored through data poisoning, can attributions find the
trigger, and at which layer should we look?

### What I did

I brought my earlier trojan work on vision and RL models, TrojDRL {% cite kiourti2020trojdrl %}
and MISA {% cite kiourti2021misa %}, to transformer language models. I implanted
data-poisoning backdoors in 5 LLMs (Qwen2.5, Gemma 3, Llama 3.2, Phi-3.5, Mistral-7B) by
LoRA fine-tuning {% cite hu2022lora %} for SST-2 sentiment classification
{% cite socher2013recursive %} with 1% poisoned data, and evaluated Integrated Gradients
{% cite sundararajan2017axiomatic %} trigger detection across layers.

{% include backdoor_layers.html %}

### Key results

- **The attack works with little poison:** 1% poisoned data reaches up to **100% attack success**.
- **Layer matters:** intermediate-layer attributions detected 95% of triggered inputs on Phi-3.5,
  with false positives at 2% before the transplant test and 0% after, while embedding-layer attributions largely failed.
- **No single recipe:** detection quality is model- and layer-dependent.
