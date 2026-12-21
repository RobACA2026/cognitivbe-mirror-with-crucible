(function () {
  const ROOMS = window.ROOMS || {};
  const ROOM_ORDER = window.ROOM_ORDER || Object.keys(ROOMS);

const state = {
  activeRealm: "lab",
  engine: "matrix",
  audioEnabled: false,
  matrixCursor: 0,
  stars: [
    {
      id: "star-1",
      title: "Core Vision",
      intent: "Keep raw deliberation local and issue verifiable receipts without speculation.",
      realm: "lab"
    }
  ],
  activeStarId: "star-1",
  crucibleQueue: [],
  messagesByRealm: {
    lab: [],
    bedroom: [],
    arctic: [],
    andean: [],
    governance: []
  }
};

const els = {
  realmSelect: document.getElementById("realm-select"),
  engineSelect: document.getElementById("engine-select"),
  audioToggleBtn: document.getElementById("audio-toggle-btn"),
  crucibleToggleBtn: document.getElementById("crucible-toggle-btn"),
  crucibleCount: document.getElementById("crucible-count"),
  realmTitle: document.getElementById("realm-title"),
  realmSubtitle: document.getElementById("realm-subtitle"),
  matrixSampleLabel: document.getElementById("matrix-sample-label"),
  cycleMatrixBtn: document.getElementById("cycle-matrix-btn"),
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
  saveStarBtn: document.getElementById("save-star-btn"),
  promoteCrucibleBtn: document.getElementById("promote-crucible-btn"),
  starList: document.getElementById("star-list"),
  crucibleDrawer: document.getElementById("crucible-drawer"),
  closeCrucibleBtn: document.getElementById("close-crucible-btn"),
  crucibleList: document.getElementById("crucible-list")
};

let audioCtx = null;
let activeNodes = null;
let draftTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    Object.assign(state, parsed);
    if (!ROOMS[state.activeRealm]) state.activeRealm = "lab";
  } catch {
    // Ignore malformed local storage
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota issues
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

  const room = ROOMS[state.activeRealm] || ROOMS.lab;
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
  audioCtx = ctx;
}

function getMatrixResponse(realmId, promptText = "") {
  const room = ROOMS[realmId] || ROOMS.lab;
  const pool = room.matrixSamples;
  const seed = [...promptText].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const idx = (seed + state.matrixCursor) % pool.length;
  return {
    index: idx,
    total: pool.length,
    text: pool[idx]
  };
}

async function sha256Hex(payload) {
  const bytes = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getActiveStar() {
  return state.stars.find((s) => s.id === state.activeStarId) || null;
}

function populateRealmSelect() {
  els.realmSelect.innerHTML = ROOM_ORDER.map(
    (id) => `<option value="${id}">${ROOMS[id].label}</option>`
  ).join("");
  els.realmSelect.value = state.activeRealm;
}

function renderRoom() {
  const room = ROOMS[state.activeRealm] || ROOMS.lab;
  els.realmTitle.textContent = room.label;
  els.realmSubtitle.textContent = room.subtitle;
  els.roomGuideTitle.textContent = room.guideTitle;
  els.roomConstraintsList.innerHTML = room.constraints.map((c) => `<li>${c}</li>`).join("");

  const sample = getMatrixResponse(state.activeRealm, els.streamTextarea.value);
  els.matrixSampleLabel.textContent = `Sample ${sample.index + 1} of ${sample.total}`;
  els.engineStatus.textContent =
    state.engine === "matrix"
      ? `Active Engine: Matrix (${room.label} #${sample.index + 1})`
      : "Active Engine: BYOK (Local / User Key)";

  renderStream();
  syncRealmAudio();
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
      <article class="msg ${m.role}">
        <div class="msg-meta">${m.role} · ${m.realm}</div>
        <div>${escapeHtml(m.text)}</div>
      </article>
    `
    )
    .join("");
  els.streamLog.scrollTop = els.streamLog.scrollHeight;
}

function renderStars() {
  els.starList.innerHTML = state.stars
    .map((s) => {
      const active = s.id === state.activeStarId ? "active" : "";
      return `
        <li class="star-item ${active}" data-star-id="${s.id}">
          <strong>${escapeHtml(s.title || "Untitled Star")}</strong>
          <div class="muted">${escapeHtml(ROOMS[s.realm]?.label || s.realm)}</div>
        </li>
      `;
    })
    .join("");
}

function loadStarIntoForm() {
  const star = getActiveStar();
  els.starTitleInput.value = star ? star.title : "";
  els.starIntentInput.value = star ? star.intent : "";
}

function upsertStarFromForm(selectAfter = true) {
  const title = els.starTitleInput.value.trim() || "Untitled Star";
  const intent = els.starIntentInput.value;
  let star = getActiveStar();

  if (!star) {
    star = {
      id: `star-${Date.now()}`,
      title,
      intent,
      realm: state.activeRealm
    };
    state.stars.unshift(star);
  } else {
    star.title = title;
    star.intent = intent;
    star.realm = state.activeRealm;
  }

  if (selectAfter) state.activeStarId = star.id;
  saveState();
  renderStars();
  return star;
}

async function promoteActiveStarToCrucible() {
  const star = upsertStarFromForm(true);
  const room = ROOMS[star.realm] || ROOMS.lab;
  const commitment = await sha256Hex(
    JSON.stringify({
      id: star.id,
      title: star.title,
      intent: star.intent,
      realm: star.realm,
      matrixCursor: state.matrixCursor
    })
  );

  state.crucibleQueue.unshift({
    id: `crucible-${Date.now()}`,
    starId: star.id,
    title: star.title,
    intent: star.intent,
    realm: star.realm,
    realmLabel: room.label,
    receiptHash: commitment.slice(0, 16),
    promotedAt: new Date().toISOString()
  });

  saveState();
  renderCrucible();
  openCrucible(true);
}

function renderCrucible() {
  els.crucibleCount.textContent = String(state.crucibleQueue.length);
  if (!state.crucibleQueue.length) {
    els.crucibleList.innerHTML = `<li class="muted">No stars promoted yet.</li>`;
    return;
  }

  els.crucibleList.innerHTML = state.crucibleQueue
    .map(
      (item) => `
      <li class="crucible-card">
        <strong>${escapeHtml(item.title)}</strong>
        <div class="muted">${escapeHtml(item.realmLabel)} · Receipt ${item.receiptHash}</div>
        <p>${escapeHtml(item.intent || "(No intent text)")}</p>
      </li>
    `
    )
    .join("");
}

function openCrucible(open) {
  els.crucibleDrawer.classList.toggle("hidden", !open);
  els.crucibleDrawer.setAttribute("aria-hidden", String(!open));
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function bindEvents() {
  els.realmSelect.addEventListener("change", (e) => {
    state.activeRealm = e.target.value;
    saveState();
    renderRoom();
  });

  els.engineSelect.addEventListener("change", (e) => {
    state.engine = e.target.value;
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

    if (state.engine === "matrix") {
      const reply = getMatrixResponse(state.activeRealm, text);
      list.push({
        role: "matrix",
        realm: state.activeRealm,
        text: `[Sample ${reply.index + 1}/${reply.total}] ${reply.text}`
      });
    } else {
      list.push({
        role: "matrix",
        realm: state.activeRealm,
        text: "BYOK mode selected. Configure your local/user endpoint to send live prompts."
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
    const text = els.streamTextarea.value.trim();
    if (!text) return;
    const star = {
      id: `star-${Date.now()}`,
      title: text.slice(0, 40),
      intent: text,
      realm: state.activeRealm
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
    }, 200);
  });

  els.saveStarBtn.addEventListener("click", () => {
    upsertStarFromForm(true);
  });

  els.promoteCrucibleBtn.addEventListener("click", () => {
    promoteActiveStarToCrucible();
  });

  els.starList.addEventListener("click", (e) => {
    const item = e.target.closest("[data-star-id]");
    if (!item) return;
    state.activeStarId = item.dataset.starId;
    saveState();
    renderStars();
    loadStarIntoForm();
  });

  els.crucibleToggleBtn.addEventListener("click", () => openCrucible(true));
  els.closeCrucibleBtn.addEventListener("click", () => openCrucible(false));
  els.crucibleDrawer.addEventListener("click", (e) => {
    if (e.target === els.crucibleDrawer) openCrucible(false);
  });
}

loadState();
  populateRealmSelect();
  bindEvents();
  renderStars();
  loadStarIntoForm();
  renderCrucible();
  renderRoom();
})();