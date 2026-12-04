---
layout: page
title: Backdoors in Deep RL
description: "My first-author paper (DAC 2020): TrojDRL, the first backdoor attack on deep RL. A 3×3 square in the top-left corner makes a trained Atari agent obey the attacker; 225+ citations, covered by WIRED"
img: assets/img/projects/trojdrl_poison_some_card.gif
importance: 4
category: research
related_publications: true
---

<div class="project-links">
  <a class="btn btn-sm z-depth-0" role="button" href="https://github.com/pkiourti/rl_backdoor">Code</a>
  <a class="btn btn-sm z-depth-0" role="button" href="https://doi.org/10.1109/DAC18072.2020.9218663">Paper</a>
  <a class="btn btn-sm z-depth-0" role="button" href="https://arxiv.org/abs/1903.06638">arXiv</a>
  <a class="btn btn-sm z-depth-0" role="button" href="https://www.wired.com/story/tainted-data-teach-algorithms-wrong-lessons/">WIRED</a>
</div>

<p class="project-authors"><b>Panagiota Kiourti</b>, Kacper Wardega, Susmit Jha, Wenchao Li. <em>DAC 2020</em>.</p>

<p class="project-result">The first backdoor attack on deep reinforcement learning. The trigger is a
<b>3×3-pixel gray square in the top-left corner</b> of the game screen: whenever it appears, a trained
Atari agent stops playing and takes the attacker's chosen action (in Breakout, move right). 225+
citations, covered by <a href="https://www.wired.com/story/tainted-data-teach-algorithms-wrong-lessons/">WIRED</a> and Schneier on Security.</p>

{% include figure.liquid path="assets/img/projects/trojdrl_poison_some.gif" avoid_scaling=true class="img-fluid rounded z-depth-1 mx-auto d-block pixelated" max-width="320px" caption="Poisoning only some frames: the trigger (the gray square, top left) appears for a few seconds during an otherwise normal game. While it is on (red), the strong-targeted agent moves to the right, the attacker's target action; when it disappears, the agent goes back to playing." %}

### Question

Deep RL agents learn from data an attacker may be able to tamper with. Can an attacker plant
a hidden trigger that changes the agent's behavior on demand, while it plays normally
otherwise?

### What I did

TrojDRL {% cite kiourti2020trojdrl %} poisons a small fraction of training states with a
trigger patch and changes the reward for them, in both targeted and untargeted variants. At
SRI International I extended these attacks to LSTM-based deep RL agents and studied trojan
signatures in RL policies by modeling statistics of explanation maps.

### Key results

- **Stealthy:** trojaned agents match clean agents on normal inputs.
- **Effective:** **100% attack success** on high-dimensional Atari inputs, including
  LSTM-based agents.
- **Impact:** 225+ citations, and coverage in [WIRED](https://www.wired.com/story/tainted-data-teach-algorithms-wrong-lessons/) and Schneier on Security.
