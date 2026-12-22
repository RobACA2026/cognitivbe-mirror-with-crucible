(function () {
  const ROOMS = window.ROOMS || {};
  const ROOM_ORDER = window.ROOM_ORDER || Object.keys(ROOMS);
  const STORAGE_KEY = "cognitive_mirror_v9_state";
  const SESSION_BYOK_KEY = "cognitive_mirror_byok_session";

  const ADVERSARIES = [
    {
      id: "auditor",
      name: "The Auditor",
      tier: "Baseline",
      question:
        "You stated goals or notes across rooms that may pull in different directions. Define your exact terms and resolve any contradiction before sealing this idea."
    },
    {
      id: "saboteur",
      name: "The Saboteur",
      tier: "Mid-Tier",
      question:
        "Assume this plan fails on day one under real-world pressure or missing approvals. What is the single most likely point of failure, and what concrete fallback stops it from causing damage?"
    },
    {
      id: "historian",
      name: "The Historian",
      tier: "High-Tier",
      question:
        "Where has a similar approach failed or stalled in the past, and what specific evidence or differentiating factor makes this attempt different?"
    },
    {
      id: "doppelganger",
      name: "The Doppelganger",
      tier: "Deepest Challenge",
      question:
        "Looking at your past choices and patterns, are you pursuing this direction because of the evidence in front of you, or out of a familiar habit, blind spot, or preference?"
    }
  ];

  function defaultMessagesByRealm() {
    const map = {};
    for (const id of ROOM_ORDER) map[id] = [];
    return map;
  }

  function makeId(prefix) {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return `${prefix}-${window.crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
  }

  const defaultRealm = ROOM_ORDER.includes("lab") ? "lab" : ROOM_ORDER[0] || "lab";

  const state = {
    viewMode: "split",
    activeRealm: defaultRealm,
    engine: "matrix",
    audioEnabled: false,
    matrixCursor: 0,
    stars: [
      {
        id: "star-1",
        title: "Core Vision",
        intent: "Keep raw deliberation local and issue verifiable receipts without speculation.",
        realm: defaultRealm,
        roomHistory: [defaultRealm],
        links: [],
        pos: null
      }
    ],
    activeStarId: "star-1",
    challengeResponses: {
      auditor: "",
      saboteur: "",
      historian: "",
      doppelganger: ""
    },
    receipts: [],
    messagesByRealm: defaultMessagesByRealm()
  };

  let byokSession = {
    provider: "openai",
    endpoint: "",
    apiKey: ""
  };

  const els = {
    workspace: document.getElementById("workspace"),
    realmSelect: document.getElementById("realm-select"),
    engineSelect: document.getElementById("engine-select"),
    byokSetupBtn: document.getElementById("byok-setup-btn"),
    byokStatusPill: document.getElementById("byok-status-pill"),
    audioToggleBtn: document.getElementById("audio-toggle-btn"),
    crucibleToggleBtn: document.getElementById("crucible-toggle-btn"),
    crucibleCount: document.getElementById("crucible-count"),
    viewButtons: [...document.querySelectorAll(".view-btn")],
    realmTitle: document.getElementById("realm-title"),
    realmSubtitle: document.getElementById("realm-subtitle"),
    matrixSampleLabel: document.getElementById("matrix-sample-label"),
    cycleMatrixBtn: document.getElementById("cycle-matrix-btn"),
    starFieldPanel: document.getElementById("star-field-panel"),
    starFieldCount: document.getElementById("star-field-count"),
    starLinksSvg: document.getElementById("star-links-svg"),
    starCanvas: document.getElementById("star-canvas"),
    streamLog: document.getElementById("stream-log"),
    streamForm: document.getElementById("stream-form"),
    streamTextarea: document.getElementById("stream-textarea"),
    clearStreamBtn: document.getElementById("clear-stream-btn"),
    convertStarBtn: document.getElementById("convert-star-btn"),
    engineStatus: document.getElementById("engine-status"),
    roomGuideTitle: document.getElementById("room-guide-title"),
    roomConstraintsList: document.getElementById("room-constraints-list"),
    newStarBtn: document.getElementById("new-star-btn"),
    starTitleInput: document.getElementById("star-title-input"),
    starIntentInput: document.getElementById("star-intent-input"),
    starMoveSelect: document.getElementById("star-move-select"),
    starHistoryLabel: document.getElementById("star-history-label"),
    starLinkSelect: document.getElementById("star-link-select"),
    linkStarBtn: document.getElementById("link-star-btn"),
    starLinksList: document.getElementById("star-links-list"),
    saveStarBtn: document.getElementById("save-star-btn"),
    promoteCrucibleBtn: document.getElementById("promote-crucible-btn"),
    starList: document.getElementById("star-list"),
    byokDrawer: document.getElementById("byok-drawer"),
    closeByokBtn: document.getElementById("close-byok-btn"),
    byokProviderSelect: document.getElementById("byok-provider-select"),
    byokEndpointInput: document.getElementById("byok-endpoint-input"),
    byokApiKeyInput: document.getElementById("byok-api-key"),
    saveByokBtn: document.getElementById("save-byok-btn"),
    clearByokBtn: document.getElementById("clear-byok-btn"),
    crucibleDrawer: document.getElementById("crucible-drawer"),
    closeCrucibleBtn: document.getElementById("close-crucible-btn"),
    crucibleStarSelect: document.getElementById("crucible-star-select"),
    adversaryCards: document.getElementById("adversary-cards"),
    routeSocratesBtn: document.getElementById("route-socrates-btn"),
    sealReceiptBtn: document.getElementById("seal-receipt-btn"),
    crucibleList: document.getElementById("crucible-list")
  };

  let activeNodes = null;
  let draftTimer = null;
  let pointerDrag = null;

  function loadByokSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_BYOK_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        byokSession = {
          provider: parsed.provider || "openai",
          endpoint: parsed.endpoint || "",
          apiKey: parsed.apiKey || ""
        };
      }
    } catch {
      // Ignore session storage errors
    }
  }

  function saveByokSession() {
    try {
      sessionStorage.setItem(SESSION_BYOK_KEY, JSON.stringify(byokSession));
    } catch {
      // Ignore session storage errors
    }
  }

  function clearByokSession() {
    byokSession = { provider: "openai", endpoint: "", apiKey: "" };
    try {
      sessionStorage.removeItem(SESSION_BYOK_KEY);
    } catch {
      // Ignore session storage errors
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;

      if (["split", "stream", "stars"].includes(parsed.viewMode)) {
        state.viewMode = parsed.viewMode;
      }
      if (typeof parsed.activeRealm === "string" && ROOMS[parsed.activeRealm]) {
        state.activeRealm = parsed.activeRealm;
      }
      if (parsed.engine === "matrix" || parsed.engine === "byok") {
        state.engine = parsed.engine;
      }
      state.audioEnabled = Boolean(parsed.audioEnabled);
      state.matrixCursor = Number.isFinite(parsed.matrixCursor) ? parsed.matrixCursor : 0;

      if (Array.isArray(parsed.stars) && parsed.stars.length) {
        state.stars = parsed.stars.map((s) => ({
          id: s.id || makeId("star"),
          title: s.title || "Untitled Star",
          intent: s.intent || "",
          realm: ROOMS[s.realm] ? s.realm : defaultRealm,
          roomHistory:
            Array.isArray(s.roomHistory) && s.roomHistory.length
              ? s.roomHistory
              : [ROOMS[s.realm] ? s.realm : defaultRealm],
          links: Array.isArray(s.links) ? s.links : [],
          pos:
            s.pos && typeof s.pos.x === "number" && typeof s.pos.y === "number"
              ? { x: s.pos.x, y: s.pos.y }
              : null
        }));
      }
      state.activeStarId = parsed.activeStarId || state.stars[0]?.id || null;

      if (parsed.challengeResponses && typeof parsed.challengeResponses === "object") {
        state.challengeResponses = Object.assign(
          { auditor: "", saboteur: "", historian: "", doppelganger: "" },
          parsed.challengeResponses
        );
      }
      if (Array.isArray(parsed.receipts)) state.receipts = parsed.receipts;
      if (parsed.messagesByRealm && typeof parsed.messagesByRealm === "object") {
        state.messagesByRealm = Object.assign(defaultMessagesByRealm(), parsed.messagesByRealm);
      }
    } catch {
      // Ignore malformed storage
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  function stopAudio() {
    if (!activeNodes) return;
    try {
      activeNodes.osc1.stop();
      activeNodes.osc2.stop();
      activeNodes.ctx?.close?.();
    } catch {
      // Already stopped
    }
    activeNodes = null;
  }

  function syncRealmAudio() {
    stopAudio();
    if (!state.audioEnabled) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const room = ROOMS[state.activeRealm] || ROOMS[ROOM_ORDER[0]];
    if (!room || !room.audio) return;

    const ctx = new AudioContextClass();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = room.audio.filterHz;

    const master = ctx.createGain();
    master.gain.value = room.audio.gain;

    const osc1 = ctx.createOscillator();
    osc1.type = room.audio.wave;
    osc1.frequency.value = room.audio.baseFreq;

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.value = room.audio.overtoneFreq;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    osc1.start();
    osc2.start();
    activeNodes = { ctx, osc1, osc2 };
  }

  function getMatrixResponse(realmId, promptText) {
    const room = ROOMS[realmId] || ROOMS[ROOM_ORDER[0]];
    const pool = (room && room.matrixSamples) || [];
    if (!pool.length) return { index: 0, total: 0, text: "No matrix samples configured." };
    const source = promptText || "";
    const seed = [...source].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    const idx = (seed + state.matrixCursor) % pool.length;
    return { index: idx, total: pool.length, text: pool[idx] };
  }

  async function sha256Hex(payload) {
    if (window.crypto && window.crypto.subtle) {
      const bytes = new TextEncoder().encode(payload);
      const digest = await window.crypto.subtle.digest("SHA-256", bytes);
      return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let hash = 2166136261;
    for (let i = 0; i < payload.length; i += 1) {
      hash ^= payload.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function getActiveStar() {
    return state.stars.find((s) => s.id === state.activeStarId) || null;
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function applyViewMode() {
    els.workspace.classList.remove("view-split", "view-stream", "view-stars");
    els.workspace.classList.add(`view-${state.viewMode}`);
    els.viewButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === state.viewMode);
    });
    requestAnimationFrame(renderStarLinksSvg);
  }

  function renderByokStatus() {
    const connected = Boolean(byokSession.apiKey && byokSession.apiKey.trim());
    if (state.engine === "byok" && connected) {
      els.byokStatusPill.textContent = `Mode: Connected to Your AI (${byokSession.provider})`;
      els.byokStatusPill.classList.add("connected");
    } else if (state.engine === "byok") {
      els.byokStatusPill.textContent = "Mode: BYOK (Key Required)";
      els.byokStatusPill.classList.remove("connected");
    } else {
      els.byokStatusPill.textContent = "Mode: Local Rule Matrix";
      els.byokStatusPill.classList.remove("connected");
    }
  }

  function populateControls() {
    const roomOptions = ROOM_ORDER.map(
      (id) => `<option value="${id}">${escapeHtml(ROOMS[id].label)}</option>`
    ).join("");
    els.realmSelect.innerHTML = roomOptions;
    els.starMoveSelect.innerHTML = roomOptions;

    els.realmSelect.value = state.activeRealm;
    els.engineSelect.value = state.engine;
    els.audioToggleBtn.textContent = state.audioEnabled ? "Audio: On" : "Audio: Off";

    els.byokProviderSelect.value = byokSession.provider;
    els.byokEndpointInput.value = byokSession.endpoint;
    els.byokApiKeyInput.value = byokSession.apiKey;

    applyViewMode();
    renderByokStatus();
  }

  function clampStarPos(x, y, nodeWidth, nodeHeight) {
    const rect = els.starCanvas.getBoundingClientRect();
    const maxX = Math.max(0, rect.width - nodeWidth - 4);
    const maxY = Math.max(0, Math.max(rect.height, 170) - nodeHeight - 4);
    return {
      x: Math.round(Math.min(maxX, Math.max(0, x))),
      y: Math.round(Math.min(maxY, Math.max(0, y)))
    };
  }

  function renderStarLinksSvg() {
    const svg = els.starLinksSvg;
    if (!svg) return;

    const stageRect = svg.parentElement.getBoundingClientRect();
    const width = Math.max(1, stageRect.width);
    const height = Math.max(1, stageRect.height);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    const nodeMap = new Map();
    els.starCanvas.querySelectorAll("[data-star-id]").forEach((el) => {
      const r = el.getBoundingClientRect();
      nodeMap.set(el.dataset.starId, {
        left: r.left - stageRect.left,
        right: r.right - stageRect.left,
        cy: r.top - stageRect.top + r.height / 2
      });
    });

    const drawn = new Set();
    const paths = [];

    state.stars.forEach((star) => {
      const a = nodeMap.get(star.id);
      if (!a) return;

      (star.links || []).forEach((targetId) => {
        const pairKey = [star.id, targetId].sort().join("::");
        if (drawn.has(pairKey)) return;
        drawn.add(pairKey);

        const b = nodeMap.get(targetId);
        if (!b) return;

        const [start, end] = a.left <= b.left ? [a, b] : [b, a];
        const x1 = start.right;
        const y1 = start.cy;
        const x2 = end.left;
        const y2 = end.cy;
        const midX = (x1 + x2) / 2;
        const isActive = star.id === state.activeStarId || targetId === state.activeStarId;
        const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
        paths.push(`<path class="star-link-line ${isActive ? "active-link" : ""}" d="${d}" />`);
      });
    });

    svg.innerHTML = paths.join("");
  }

  function renderStarCanvas() {
    const realmStars = state.stars.filter((s) => s.realm === state.activeRealm);
    els.starFieldCount.textContent = `${realmStars.length} in room / ${state.stars.length} total`;

    if (!realmStars.length) {
      els.starCanvas.classList.remove("has-free-layout");
      els.starCanvas.innerHTML = `<div class="muted">No stars in this room yet. Use + New Star, Convert to Star Node, or Move to Room.</div>`;
      requestAnimationFrame(renderStarLinksSvg);
      return;
    }

    const hasFreeLayout = realmStars.some((s) => s.pos);
    els.starCanvas.classList.toggle("has-free-layout", hasFreeLayout);

    els.starCanvas.innerHTML = realmStars
      .map((star, idx) => {
        const active = star.id === state.activeStarId ? "active" : "";
        const links = star.links || [];
        const crossRoomCount = links.filter((targetId) => {
          const target = state.stars.find((s) => s.id === targetId);
          return target && target.realm !== star.realm;
        }).length;
        const countBadge = links.length ? `<span class="star-node-count">(${links.length})</span>` : "";
        const bridgeBadge = crossRoomCount ? `<span class="star-node-bridge">?</span>` : "";
        const fallbackPos = hasFreeLayout
          ? star.pos || { x: 12 + (idx % 4) * 155, y: 12 + Math.floor(idx / 4) * 48 }
          : null;
        const posStyle = fallbackPos
          ? `style="left:${fallbackPos.x}px;top:${fallbackPos.y}px;"`
          : "";
        return `
          <button
            type="button"
            class="star-node ${active}"
            data-star-id="${escapeHtml(star.id)}"
            ${posStyle}
            title="Click to inspect; drag inside field to place or drag to Realm selector to move"
          >
            <span class="star-pip" aria-hidden="true"></span>
            <span>${escapeHtml(star.title || "Untitled Star")}</span>
            ${countBadge}
            ${bridgeBadge}
          </button>
        `;
      })
      .join("");

    requestAnimationFrame(renderStarLinksSvg);
  }

  function renderStream() {
    const msgs = state.messagesByRealm[state.activeRealm] || [];
    if (!msgs.length) {
      els.streamLog.innerHTML = `
        <div class="empty-state">
          <h2>This cognitive realm is clear.</h2>
          <p>Offload thoughts below, test Matrix responses, or promote a star into the Crucible.</p>
        </div>
      `;
      return;
    }

    els.streamLog.innerHTML = msgs
      .map(
        (m) => `
        <article class="msg ${escapeHtml(m.role)}">
          <div class="msg-meta">${escapeHtml(m.role)} / ${escapeHtml(m.realm)}</div>
          <div>${escapeHtml(m.text)}</div>
        </article>
      `
      )
      .join("");
    els.streamLog.scrollTop = els.streamLog.scrollHeight;
  }

  function renderRoom() {
    const room = ROOMS[state.activeRealm] || ROOMS[ROOM_ORDER[0]];
    if (!room) return;

    els.realmTitle.textContent = room.label;
    els.realmSubtitle.textContent = room.subtitle;
    els.roomGuideTitle.textContent = room.guideTitle;
    els.roomConstraintsList.innerHTML = room.constraints
      .map((c) => `<li>${escapeHtml(c)}</li>`)
      .join("");

    const sample = getMatrixResponse(state.activeRealm, els.streamTextarea.value);
    els.matrixSampleLabel.textContent = `Sample ${sample.index + 1} of ${sample.total}`;
    els.engineStatus.textContent =
      state.engine === "matrix"
        ? `Active Engine: Matrix (${room.label} #${sample.index + 1})`
        : byokSession.apiKey
        ? `Active Engine: BYOK (${byokSession.provider} session key active)`
        : "Active Engine: BYOK (Add key in BYOK Setup or switch to Matrix)";

    renderByokStatus();
    renderStarCanvas();
    renderStream();
    syncRealmAudio();
  }

  function renderStarInspectorControls() {
    const active = getActiveStar();
    const candidates = state.stars.filter((s) => !active || s.id !== active.id);
    els.starLinkSelect.innerHTML = candidates.length
      ? candidates
          .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.title || s.id)}</option>`)
          .join("")
      : `<option value="">No other stars available</option>`;

    if (!active) {
      els.starMoveSelect.value = state.activeRealm;
      els.starHistoryLabel.textContent = "Lineage: New draft (not saved yet)";
      els.starLinksList.innerHTML = "";
      return;
    }

    els.starMoveSelect.value = active.realm;
    const historyLabels = (active.roomHistory || [active.realm]).map(
      (id) => ROOMS[id]?.label || id
    );
    els.starHistoryLabel.textContent = `Lineage: ${historyLabels.join(" -> ")}`;

    const links = active.links || [];
    els.starLinksList.innerHTML = links.length
      ? links
          .map((targetId) => {
            const target = state.stars.find((s) => s.id === targetId);
            const label = target ? target.title : targetId;
            return `<button type="button" class="chip-btn unlink-chip" data-unlink-id="${escapeHtml(targetId)}" title="Remove link">x ${escapeHtml(label)}</button>`;
          })
          .join("")
      : `<span class="muted small-mt">No linked stars yet.</span>`;
  }

  function renderStars() {
    els.starList.innerHTML = state.stars
      .map((s) => {
        const active = s.id === state.activeStarId ? "active" : "";
        const realmLabel = ROOMS[s.realm]?.label || s.realm;
        return `
          <li class="star-item ${active}" data-star-id="${escapeHtml(s.id)}">
            <strong>${escapeHtml(s.title || "Untitled Star")}</strong>
            <div class="muted">${escapeHtml(realmLabel)} / ${(s.links || []).length} links</div>
          </li>
        `;
      })
      .join("");
    renderStarInspectorControls();
    renderStarCanvas();
  }

  function loadStarIntoForm() {
    const star = getActiveStar();
    els.starTitleInput.value = star ? star.title : "";
    els.starIntentInput.value = star ? star.intent : "";
    renderStarInspectorControls();
  }

  function moveStarToRealm(starId, nextRealm, followRoom = false) {
    const star = state.stars.find((s) => s.id === starId);
    if (!star || !ROOMS[nextRealm]) return;

    star.realm = nextRealm;
    star.pos = null;
    star.roomHistory = Array.isArray(star.roomHistory) ? star.roomHistory : [nextRealm];
    if (!star.roomHistory.includes(nextRealm)) {
      star.roomHistory.push(nextRealm);
    }

    if (followRoom) {
      state.activeRealm = nextRealm;
      els.realmSelect.value = nextRealm;
    }

    saveState();
    renderStars();
    loadStarIntoForm();
    renderRoom();
  }

  function saveStarFromForm() {
    const title = els.starTitleInput.value.trim() || "Untitled Star";
    const intent = els.starIntentInput.value;
    const targetRealm = ROOMS[els.starMoveSelect.value] ? els.starMoveSelect.value : state.activeRealm;

    let star = getActiveStar();
    if (!star) {
      star = {
        id: makeId("star"),
        title,
        intent,
        realm: targetRealm,
        roomHistory: [targetRealm],
        links: [],
        pos: null
      };
      state.stars.unshift(star);
      state.activeStarId = star.id;
    } else {
      star.title = title;
      star.intent = intent;
      if (star.realm !== targetRealm) {
        star.realm = targetRealm;
        star.pos = null;
        star.roomHistory = Array.isArray(star.roomHistory) ? star.roomHistory : [targetRealm];
        if (!star.roomHistory.includes(targetRealm)) {
          star.roomHistory.push(targetRealm);
        }
      }
    }

    saveState();
    renderStars();
    loadStarIntoForm();
  }

  function linkActiveStarToTarget() {
    const active = getActiveStar();
    const targetId = els.starLinkSelect.value;
    if (!active || !targetId || active.id === targetId) return;
    if (!active.links.includes(targetId)) {
      active.links.push(targetId);
      saveState();
      renderStars();
    }
  }

  function unlinkActiveStarFromTarget(targetId) {
    const active = getActiveStar();
    if (!active) return;
    active.links = (active.links || []).filter((id) => id !== targetId);
    saveState();
    renderStars();
  }

  function renderCrucibleStarSelect() {
    els.crucibleStarSelect.innerHTML = state.stars
      .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.title || s.id)}</option>`)
      .join("");
    if (state.activeStarId) {
      els.crucibleStarSelect.value = state.activeStarId;
    }
  }

  function updateSealButtonState() {
    const allReady = ADVERSARIES.every(
      (a) => (state.challengeResponses[a.id] || "").trim().length >= 20
    );
    els.sealReceiptBtn.disabled = !allReady;
  }

  function renderAdversaryCards() {
    els.adversaryCards.innerHTML = ADVERSARIES.map((adv) => {
      const val = state.challengeResponses[adv.id] || "";
      const remaining = Math.max(0, 20 - val.trim().length);
      return `
        <article class="adversary-card">
          <div class="adversary-tier">${escapeHtml(adv.name)} / ${escapeHtml(adv.tier)}</div>
          <p class="adversary-question">${escapeHtml(adv.question)}</p>
          <textarea
            class="field-textarea adversary-input"
            rows="2"
            data-adv-id="${escapeHtml(adv.id)}"
            placeholder="Write your defense (minimum 20 characters)..."
          >${escapeHtml(val)}</textarea>
          <div class="muted small-mt">${
            remaining === 0 ? "Requirement met" : `${remaining} more characters required`
          }</div>
        </article>
      `;
    }).join("");
    updateSealButtonState();
  }

  function renderReceipts() {
    els.crucibleCount.textContent = String(state.receipts.length);
    if (!state.receipts.length) {
      els.crucibleList.innerHTML = `<li class="muted">No deliberation receipts sealed yet.</li>`;
      return;
    }

    els.crucibleList.innerHTML = state.receipts
      .map((r) => {
        const roomsText = (r.roomsVisited || []).map((id) => ROOMS[id]?.label || id).join(" -> ");
        return `
          <li class="crucible-card">
            <strong>${escapeHtml(r.starTitle)}</strong> (${escapeHtml(r.starId)})
            <div class="muted">SHA-256: ${escapeHtml(r.sha256)} / ${escapeHtml(r.sealedAt)}</div>
            <div class="muted small-mt">Rooms visited: ${escapeHtml(roomsText || r.realm)}</div>
          </li>
        `;
      })
      .join("");
  }

  async function sealDeliberationReceipt() {
    const starId = els.crucibleStarSelect.value || state.activeStarId;
    const star = state.stars.find((s) => s.id === starId) || state.stars[0];
    if (!star) return;

    const payload = {
      starId: star.id,
      starTitle: star.title,
      roomsVisited: star.roomHistory || [star.realm],
      adversaries: ADVERSARIES.map((a) => ({
        id: a.id,
        tier: a.tier,
        response: (state.challengeResponses[a.id] || "").trim()
      })),
      sealedAt: new Date().toISOString()
    };

    const digest = await sha256Hex(JSON.stringify(payload));
    state.receipts.unshift({
      id: makeId("rcpt"),
      starId: star.id,
      starTitle: star.title,
      realm: star.realm,
      roomsVisited: payload.roomsVisited,
      sha256: digest,
      sealedAt: payload.sealedAt
    });

    saveState();
    renderReceipts();
  }

  function openDrawer(drawerEl, open) {
    drawerEl.classList.toggle("hidden", !open);
    drawerEl.setAttribute("aria-hidden", String(!open));
  }

  function isPointerOverRealmSelect(clientX, clientY) {
    const rect = els.realmSelect.getBoundingClientRect();
    return (
      clientX >= rect.left - 8 &&
      clientX <= rect.right + 8 &&
      clientY >= rect.top - 8 &&
      clientY <= rect.bottom + 8
    );
  }

  function cleanupFloatingDrag() {
    if (!pointerDrag) return;
    pointerDrag.ghost?.remove();
    pointerDrag.node?.classList.remove("drag-placeholder");
    els.realmSelect.classList.remove("drag-over");
    pointerDrag = null;
  }

  function bindEvents() {
    window.addEventListener("resize", () => requestAnimationFrame(renderStarLinksSvg));

    els.viewButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.viewMode = btn.dataset.view;
        applyViewMode();
        saveState();
      });
    });

    els.realmSelect.addEventListener("change", (e) => {
      state.activeRealm = e.target.value;
      saveState();
      renderRoom();
    });

    els.engineSelect.addEventListener("change", (e) => {
      state.engine = e.target.value;
      saveState();
      renderRoom();
      if (state.engine === "byok" && !byokSession.apiKey) {
        openDrawer(els.byokDrawer, true);
      }
    });

    els.byokSetupBtn.addEventListener("click", () => openDrawer(els.byokDrawer, true));
    els.closeByokBtn.addEventListener("click", () => openDrawer(els.byokDrawer, false));
    els.byokDrawer.addEventListener("click", (e) => {
      if (e.target === els.byokDrawer) openDrawer(els.byokDrawer, false);
    });

    els.saveByokBtn.addEventListener("click", () => {
      byokSession = {
        provider: els.byokProviderSelect.value,
        endpoint: els.byokEndpointInput.value.trim(),
        apiKey: els.byokApiKeyInput.value.trim()
      };
      saveByokSession();
      state.engine = byokSession.apiKey ? "byok" : "matrix";
      els.engineSelect.value = state.engine;
      saveState();
      renderRoom();
      openDrawer(els.byokDrawer, false);
    });

    els.clearByokBtn.addEventListener("click", () => {
      clearByokSession();
      els.byokApiKeyInput.value = "";
      els.byokEndpointInput.value = "";
      state.engine = "matrix";
      els.engineSelect.value = "matrix";
      saveState();
      renderRoom();
    });

    els.audioToggleBtn.addEventListener("click", () => {
      state.audioEnabled = !state.audioEnabled;
      els.audioToggleBtn.textContent = state.audioEnabled ? "Audio: On" : "Audio: Off";
      saveState();
      syncRealmAudio();
    });

    els.cycleMatrixBtn.addEventListener("click", () => {
      state.matrixCursor += 1;
      saveState();
      renderRoom();
    });

    els.streamTextarea.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        els.streamForm.requestSubmit();
      }
    });

    els.streamForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = els.streamTextarea.value.trim();
      if (!text) return;

      const list = state.messagesByRealm[state.activeRealm] || [];
      list.push({ role: "user", realm: state.activeRealm, text });

      if (state.engine === "byok") {
        list.push({
          role: "matrix",
          realm: state.activeRealm,
          text: byokSession.apiKey
            ? `BYOK session configured for ${byokSession.provider}. Connect a local proxy/CORS-enabled client call to dispatch live prompts.`
            : "BYOK selected without a session key. Open BYOK Setup to enter a key or switch back to Matrix."
        });
      } else {
        const reply = getMatrixResponse(state.activeRealm, text);
        list.push({
          role: "matrix",
          realm: state.activeRealm,
          text: `[Sample ${reply.index + 1}/${reply.total}] ${reply.text}`
        });
      }

      state.messagesByRealm[state.activeRealm] = list;
      els.streamTextarea.value = "";
      saveState();
      renderStream();
    });

    els.clearStreamBtn.addEventListener("click", () => {
      state.messagesByRealm[state.activeRealm] = [];
      saveState();
      renderStream();
    });

    els.convertStarBtn.addEventListener("click", () => {
      const text = els.streamTextarea.value.trim() || els.starIntentInput.value.trim();
      if (!text) return;
      const star = {
        id: makeId("star"),
        title: text.slice(0, 42),
        intent: text,
        realm: state.activeRealm,
        roomHistory: [state.activeRealm],
        links: [],
        pos: null
      };
      state.stars.unshift(star);
      state.activeStarId = star.id;
      saveState();
      renderStars();
      loadStarIntoForm();
    });

    els.newStarBtn.addEventListener("click", () => {
      state.activeStarId = null;
      els.starTitleInput.value = "";
      els.starIntentInput.value = "";
      els.starMoveSelect.value = state.activeRealm;
      els.starTitleInput.focus();
      renderStars();
    });

    els.starIntentInput.addEventListener("input", () => {
      clearTimeout(draftTimer);
      draftTimer = setTimeout(() => {
        const star = getActiveStar();
        if (!star) return;
        star.intent = els.starIntentInput.value;
        saveState();
        renderStarCanvas();
      }, 200);
    });

    els.starMoveSelect.addEventListener("change", () => {
      const star = getActiveStar();
      if (!star) return;
      moveStarToRealm(star.id, els.starMoveSelect.value, false);
    });

    els.linkStarBtn.addEventListener("click", linkActiveStarToTarget);

    els.starLinksList.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-unlink-id]");
      if (!chip) return;
      unlinkActiveStarFromTarget(chip.dataset.unlinkId);
    });

    els.saveStarBtn.addEventListener("click", saveStarFromForm);

    els.promoteCrucibleBtn.addEventListener("click", () => {
      if (!getActiveStar()) saveStarFromForm();
      renderCrucibleStarSelect();
      renderAdversaryCards();
      openDrawer(els.crucibleDrawer, true);
    });

    els.starCanvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const node = e.target.closest("[data-star-id]");
      if (!node) return;
      node.setPointerCapture?.(e.pointerId);
      const rect = node.getBoundingClientRect();
      pointerDrag = {
        starId: node.dataset.starId,
        node,
        ghost: null,
        rect,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        moved: false
      };
    });

    els.starCanvas.addEventListener("pointermove", (e) => {
      if (!pointerDrag || pointerDrag.pointerId !== e.pointerId) return;
      const dx = e.clientX - pointerDrag.startX;
      const dy = e.clientY - pointerDrag.startY;
      if (!pointerDrag.moved && Math.hypot(dx, dy) < 6) return;

      if (!pointerDrag.moved) {
        pointerDrag.moved = true;
        pointerDrag.node.classList.add("drag-placeholder");
        const ghost = pointerDrag.node.cloneNode(true);
        ghost.classList.remove("drag-placeholder");
        ghost.classList.add("floating-drag");
        ghost.style.width = `${pointerDrag.rect.width}px`;
        ghost.style.height = `${pointerDrag.rect.height}px`;
        document.body.appendChild(ghost);
        pointerDrag.ghost = ghost;
      }

      if (pointerDrag.ghost) {
        pointerDrag.ghost.style.left = `${pointerDrag.rect.left + dx}px`;
        pointerDrag.ghost.style.top = `${pointerDrag.rect.top + dy}px`;
      }

      els.realmSelect.classList.toggle("drag-over", isPointerOverRealmSelect(e.clientX, e.clientY));
      requestAnimationFrame(renderStarLinksSvg);
    });

    function finishPointerDrag(e) {
      if (!pointerDrag || pointerDrag.pointerId !== e.pointerId) return;
      const { starId, moved, ghost } = pointerDrag;
      const overRealmSelect = moved && isPointerOverRealmSelect(e.clientX, e.clientY);
      const ghostRect = ghost ? ghost.getBoundingClientRect() : null;
      cleanupFloatingDrag();

      if (moved) {
        if (overRealmSelect) {
          moveStarToRealm(starId, els.realmSelect.value, true);
        } else if (ghostRect) {
          const canvasRect = els.starCanvas.getBoundingClientRect();
          const star = state.stars.find((s) => s.id === starId);
          if (star) {
            star.pos = clampStarPos(
              ghostRect.left - canvasRect.left,
              ghostRect.top - canvasRect.top,
              ghostRect.width,
              ghostRect.height
            );
            saveState();
          }
          renderStars();
        }
        return;
      }

      state.activeStarId = starId;
      saveState();
      renderStars();
      loadStarIntoForm();
    }

    els.starCanvas.addEventListener("pointerup", finishPointerDrag);
    els.starCanvas.addEventListener("pointercancel", finishPointerDrag);

    els.starList.addEventListener("click", (e) => {
      const item = e.target.closest("[data-star-id]");
      if (!item) return;
      state.activeStarId = item.dataset.starId;
      saveState();
      renderStars();
      loadStarIntoForm();
    });

    els.crucibleToggleBtn.addEventListener("click", () => {
      renderCrucibleStarSelect();
      renderAdversaryCards();
      openDrawer(els.crucibleDrawer, true);
    });
    els.closeCrucibleBtn.addEventListener("click", () => openDrawer(els.crucibleDrawer, false));
    els.crucibleDrawer.addEventListener("click", (e) => {
      if (e.target === els.crucibleDrawer) openDrawer(els.crucibleDrawer, false);
    });

    els.adversaryCards.addEventListener("input", (e) => {
      const input = e.target.closest("[data-adv-id]");
      if (!input) return;
      state.challengeResponses[input.dataset.advId] = input.value;
      saveState();
      updateSealButtonState();
    });

    els.routeSocratesBtn.addEventListener("click", () => {
      const target = ROOM_ORDER.includes("socrates_debate") ? "socrates_debate" : state.activeRealm;
      state.activeRealm = target;
      els.realmSelect.value = target;
      const list = state.messagesByRealm[target] || [];
      list.push({
        role: "matrix",
        realm: target,
        text: "Routed from Crucible for unresolved contradiction review. Present your thesis so Socrates can argue the inverse."
      });
      state.messagesByRealm[target] = list;
      saveState();
      renderRoom();
      openDrawer(els.crucibleDrawer, false);
    });

    els.sealReceiptBtn.addEventListener("click", sealDeliberationReceipt);
  }

  loadByokSession();
  loadState();
  populateControls();
  bindEvents();
  renderStars();
  loadStarIntoForm();
  renderReceipts();
  renderRoom();
})();
