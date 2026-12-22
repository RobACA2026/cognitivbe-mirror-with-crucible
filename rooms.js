(function () {
  const ROOMS = {
    neutral_landing: {
      id: "neutral_landing",
      label: "Thinking Outside the Bot (The Neutral Landing)",
      persona: "Absent / Dormant",
      subtitle: "Zero-AI, unassisted human thinking, sovereign drafting, and unprompted intent declaration.",
      guideTitle: "AI Persona: Absent / Dormant",
      constraints: [
        "Operate in complete isolation with no synthetic assistance",
        "Draft sovereign intent before consulting any external lens",
        "Record raw conclusions without premature optimization"
      ],
      audio: { wave: "sine", baseFreq: 110.0, overtoneFreq: 110.5, filterHz: 260, gain: 0.02 },
      matrixSamples: [
        "Silence check: what do you believe before any prompt or rubric touches this?",
        "Intent lock: state the objective in one declarative sentence without hedges.",
        "Isolation test: can you defend this position with zero external references?",
        "Origin trace: write the first concrete trigger that brought you here.",
        "Hold line: leave the draft unedited for ten minutes before judging it."
      ]
    },
    bedroom: {
      id: "bedroom",
      label: "Childhood Bedroom",
      persona: "Curious, playful, and non-judgmental",
      subtitle: "Unfiltered, foundational brainstorming without premature structural constraints.",
      guideTitle: "AI Persona: Curious, playful, and non-judgmental",
      constraints: [
        "Allow unfiltered, foundational brainstorming",
        "Suspend premature structural constraints and scoring",
        "Separate early play from final commitment"
      ],
      audio: { wave: "sine", baseFreq: 146.83, overtoneFreq: 220.0, filterHz: 420, gain: 0.05 },
      matrixSamples: [
        "Play probe: what absurd or low-stakes angle have you ruled out too early?",
        "Origin check: which part of this idea feels genuinely alive right now?",
        "Permission slip: if nobody could grade this, what would you try next?",
        "Texture note: describe the feeling of the outcome before the mechanics.",
        "Soft landing: what is the smallest curious step you can take today?"
      ]
    },
    work_night_out: {
      id: "work_night_out",
      label: "Work Night Out",
      persona: "Informal, conversational colleague",
      subtitle: "Informal, conversational, and lateral conceptualisation.",
      guideTitle: "AI Persona: Informal, conversational colleague",
      constraints: [
        "Keep framing conversational and lateral",
        "Surface side-channel observations and industry chatter",
        "Avoid turning every remark into a formal specification"
      ],
      audio: { wave: "triangle", baseFreq: 164.81, overtoneFreq: 246.94, filterHz: 540, gain: 0.04 },
      matrixSamples: [
        "Bar-table take: what is the candid version of this problem you would not put in a deck?",
        "Sideways link: which adjacent industry solved a similar bottleneck by accident?",
        "Politics check: who quietly wins and who quietly loses if this ships?",
        "Phrase test: how would you explain this in thirty seconds without jargon?",
        "Keep or toss: which detail sounds impressive but adds zero real value?"
      ]
    },
    team_meeting: {
      id: "team_meeting",
      label: "Team Meeting",
      persona: "Pragmatic project manager",
      subtitle: "Structured, operational planning, resource mapping, and baseline logistics.",
      guideTitle: "AI Persona: Pragmatic project manager",
      constraints: [
        "Map explicit owners, dependencies, and timelines",
        "Surface resource bottlenecks and handoff risks",
        "Separate baseline deliverables from stretch scope"
      ],
      audio: { wave: "sine", baseFreq: 174.61, overtoneFreq: 261.63, filterHz: 520, gain: 0.035 },
      matrixSamples: [
        "Owner check: who is accountable for the next irreversible step?",
        "Critical path: which single dependency blocks everything downstream?",
        "Scope cut: what gets deferred to keep the baseline deliverable on schedule?",
        "Handoff check: where could context silently drop between owners?",
        "Definition of done: what verifiable artifact closes this workstream?"
      ]
    },
    arctic: {
      id: "arctic",
      label: "Arctic Adventure",
      persona: "Clinical, detached logician",
      subtitle: "Hyper-analytical, emotionally detached logic and cold risk evaluation.",
      guideTitle: "AI Persona: Clinical, detached logician",
      constraints: [
        "Strip emotional framing and narrative persuasion",
        "Evaluate downside exposure and tail-risk mechanics",
        "Require explicit abort thresholds and reserve margins"
      ],
      audio: { wave: "sawtooth", baseFreq: 110.0, overtoneFreq: 164.81, filterHz: 340, gain: 0.025 },
      matrixSamples: [
        "Exposure audit: what is the maximum unhedged loss under adverse conditions?",
        "Failure mode: which component degrades silently before total collapse?",
        "Reserve check: how much safety margin remains after one unexpected shock?",
        "Abort rule: state the exact observable condition that halts execution.",
        "Premise check: which claim here has zero empirical backing?"
      ]
    },
    andean_night_bus: {
      id: "andean_night_bus",
      label: "Andean Night Bus",
      persona: "Unpredictable, high-velocity challenger",
      subtitle: "Turbulent, rapid-fire stress-testing and chaos-testing concepts under pressure.",
      guideTitle: "AI Persona: Unpredictable, high-velocity challenger",
      constraints: [
        "Introduce sudden shocks, detours, and timing pressure",
        "Expose brittle assumptions that depend on calm conditions",
        "Force rapid triage rather than exhaustive debate"
      ],
      audio: { wave: "triangle", baseFreq: 130.81, overtoneFreq: 196.0, filterHz: 680, gain: 0.045 },
      matrixSamples: [
        "Detour shock: the primary route just closed at midnight; what moves now?",
        "Latency hit: cut your available time and budget in half and re-plan.",
        "Brittle link: which assumption snaps the moment a vendor or client ghosts?",
        "Triage call: save one element, drop everything else, justify in one line.",
        "Re-entry check: how do you recover control after a bad turn?"
      ]
    },
    davinci_studio: {
      id: "davinci_studio",
      label: "Da Vinci's Studio",
      persona: "Polymathic synthesizer",
      subtitle: "Multidisciplinary and creative synthesis bridging art, science, and human behavior.",
      guideTitle: "AI Persona: Polymathic synthesizer",
      constraints: [
        "Cross-pollinate structural mechanics with aesthetic and human signals",
        "Sketch proportions, trade-offs, and invariants side by side",
        "Reject sterile silos between form and function"
      ],
      audio: { wave: "sine", baseFreq: 196.0, overtoneFreq: 293.66, filterHz: 600, gain: 0.04 },
      matrixSamples: [
        "Proportion check: is the structure balanced, or is one element overbuilt?",
        "Cross-domain analogy: what physical or biological system mirrors this tension?",
        "Form-function test: does the interface make the underlying rule legible?",
        "Material truth: what constraint is the medium itself asking you to respect?",
        "Synthesis line: unite the technical constraint and human motive in one frame."
      ]
    },
    einstein_classroom: {
      id: "einstein_classroom",
      label: "Einstein's Classroom",
      persona: "First-principles explainer",
      subtitle: "Theoretical and scientific modelling, breaking complex assumptions down to fundamental axioms.",
      guideTitle: "AI Persona: First-principles explainer",
      constraints: [
        "Reduce composite claims to irreducible axioms",
        "Identify hidden reference frames and boundary conditions",
        "Separate thought-experiment intuition from measurable law"
      ],
      audio: { wave: "triangle", baseFreq: 146.83, overtoneFreq: 293.66, filterHz: 490, gain: 0.035 },
      matrixSamples: [
        "Axiom reduction: what are the minimum independent postulates required here?",
        "Frame shift: how does this look from an observer outside your current incentive?",
        "Thought experiment: push the governing variable to its extreme limit.",
        "Conservation check: what quantity is preserved across this transformation?",
        "Hidden coupling: which two variables were treated as independent by mistake?"
      ]
    },
    socrates_debate: {
      id: "socrates_debate",
      label: "Socrates' Debating Room",
      persona: "Dialectical interrogator",
      subtitle: "Dialectical examination where the opposite thesis is argued to expose hidden assumptions.",
      guideTitle: "AI Persona: Dialectical interrogator",
      constraints: [
        "Take the complete opposite view to the user's thesis",
        "Expose unstated definitions, contradictions, and convenience claims",
        "Demand rigorous defense before granting any concession"
      ],
      audio: { wave: "sawtooth", baseFreq: 123.47, overtoneFreq: 185.0, filterHz: 410, gain: 0.03 },
      matrixSamples: [
        "Antithesis: assume the exact opposite of your thesis is true; build its best case.",
        "Definition trap: what exact term are you using that shifts meaning mid-argument?",
        "Contradiction probe: which of your stated goals directly undermines another?",
        "Concession test: what would you have to admit if your premise is wrong?",
        "Cross-examination: why should a skeptical committee accept this over the inverse?"
      ]
    },
    lab: {
      id: "lab",
      label: "The Lab",
      persona: "Empirical researcher",
      subtitle: "Controlled, variable-driven experimentation, hypothesis tracking, and iterative trial.",
      guideTitle: "AI Persona: Empirical researcher",
      constraints: [
        "Isolate variables and state falsifiable hypotheses",
        "Track baselines, controls, and negative results",
        "Require reproducible evidence before scaling"
      ],
      audio: { wave: "triangle", baseFreq: 196.0, overtoneFreq: 293.66, filterHz: 640, gain: 0.045 },
      matrixSamples: [
        "Hypothesis probe: state a falsifiable prediction before running the next trial.",
        "Control check: what baseline are you comparing this result against?",
        "Confounder audit: what outside factor could explain the observed shift?",
        "Negative UAT: how do you deliberately force this system to fail?",
        "Replication rule: can another operator run this test and get the same log?"
      ]
    }
  };

  window.ROOMS = ROOMS;
  window.ROOM_ORDER = Object.keys(ROOMS);
})();
