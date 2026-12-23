// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-about",
    title: "About",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },{id: "nav-publications",
          title: "Publications",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/publications/";
          },
        },{id: "nav-projects",
          title: "Projects",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/projects/";
          },
        },{id: "nav-cv",
          title: "CV",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/cv/";
          },
        },{id: "nav-teaching",
          title: "Teaching",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/teaching/";
          },
        },{id: "projects-rethinking-attribution-robustness",
          title: 'Rethinking Attribution Robustness',
          description: "My first-author paper (arXiv 2025): a robustness metric for attribution methods that judges the explanation, not the network it explains",
          section: "Projects",handler: () => {
              window.location.href = "/projects/10_rethinking_robustness/";
            },},{id: "projects-detecting-sleeper-agent-backdoors",
          title: 'Detecting Sleeper-Agent Backdoors',
          description: "My trigger-free detector, built on MISA, catches 94–96% of sleeper-agent prompts on Qwen3-8B and Gemma 3 12B (80–100% on Qwen2.5-0.5B), with 0% false positives (2026)",
          section: "Projects",handler: () => {
              window.location.href = "/projects/1_llm_sleeper_agents/";
            },},{id: "projects-jailbreak-detection-in-small-chat-models",
          title: 'Jailbreak Detection in Small Chat Models',
          description: "Testing my MISA-based attribution defense and activation probes against GCG and PAIR jailbreaks, and mapping their recall/false-positive trade-off (2026)",
          section: "Projects",handler: () => {
              window.location.href = "/projects/2_llm_jailbreak_detection/";
            },},{id: "projects-llm-backdoor-attribution",
          title: 'LLM Backdoor Attribution',
          description: "My layer-wise attribution defense detects 95% of data-poisoning triggers on Phi-3.5 with 0% false positives (2026)",
          section: "Projects",handler: () => {
              window.location.href = "/projects/3_llm_backdoor_attribution/";
            },},{id: "projects-backdoors-in-deep-rl",
          title: 'Backdoors in Deep RL',
          description: "My first-author paper (DAC 2020): TrojDRL, the first backdoor attack on deep RL. A 3×3 square in the top-left corner makes a trained Atari agent obey the attacker; 225+ citations, covered by WIRED",
          section: "Projects",handler: () => {
              window.location.href = "/projects/4_trojdrl/";
            },},{id: "projects-misa-trojan-detection-amp-defense",
          title: 'MISA (Trojan Detection &amp;amp; Defense)',
          description: "My first-author paper (ACSAC 2021): MISA, runtime trigger detection from attributions; my detector reached 96% AUC in IARPA TrojAI at SRI",
          section: "Projects",handler: () => {
              window.location.href = "/projects/5_trojai/";
            },},{id: "projects-gpt-2-from-scratch",
          title: 'GPT-2 from Scratch',
          description: "My implementation of OpenAI&#39;s GPT-2 small from scratch, with a sampler and a TinyStories trainer (2026)",
          section: "Projects",handler: () => {
              window.location.href = "/projects/6_gpt2/";
            },},{id: "projects-arxiv-paper-triage",
          title: 'arXiv Paper Triage',
          description: "LLM tool that clusters and summarizes new arXiv papers (2025)",
          section: "Projects",handler: () => {
              window.location.href = "/projects/7_arxiv_triage/";
            },},{id: "projects-nerf-from-scratch",
          title: 'NeRF from Scratch',
          description: "My implementation of NeRF (Mildenhall et al., 2020) in PyTorch: renders new views of the Blender hotdog at 30.2 dB, and beats a voxel grid by 7 dB on Lego (2026)",
          section: "Projects",handler: () => {
              window.location.href = "/projects/8_nerf_from_scratch/";
            },},{id: "projects-nglod-from-scratch",
          title: 'NGLOD from Scratch',
          description: "My implementation of NVIDIA&#39;s NGLOD (neural 3D shapes with levels of detail), rendered live in the browser (2026)",
          section: "Projects",handler: () => {
              window.location.href = "/projects/9_nglod_from_scratch/";
            },},{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%70%6B%69%6F%75%72%74%69@%67%6D%61%69%6C.%63%6F%6D", "_blank");
        },
      },{
        id: 'social-github',
        title: 'GitHub',
        section: 'Socials',
        handler: () => {
          window.open("https://github.com/pkiourti", "_blank");
        },
      },{
        id: 'social-linkedin',
        title: 'LinkedIn',
        section: 'Socials',
        handler: () => {
          window.open("https://www.linkedin.com/in/pkiourti", "_blank");
        },
      },{
        id: 'social-scholar',
        title: 'Google Scholar',
        section: 'Socials',
        handler: () => {
          window.open("https://scholar.google.com/citations?user=ncU8YRsAAAAJ", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
