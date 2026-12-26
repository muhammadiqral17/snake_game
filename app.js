(() => {
  "use strict";

  const WORLD_RADIUS = 1500;
  const BASE_SPEED = 188;
  const BOOST_SPEED = 335;
  const TURN_SPEED = 4.9;
  const POV_TURN_SPEED = 2.4;
  const SEGMENT_SPACING = 9.5;
  const MIN_SNAKE_POINTS = 14;
  const MAX_RENDER_POINTS = 120;

  const SNAKE_THEMES = {
    red: {
      label: "Merah",
      head: "#f87171",
      bodyStart: "#ef4444",
      bodyEnd: "#991b1b",
      stroke: "#fecaca",
      uiAccent: "#ef4444",
      uiSoft: "rgba(239, 68, 68, 0.22)",
      uiGlow: "rgba(239, 68, 68, 0.45)",
      eyeColor: "#ffffff",
      pupilColor: "#450a0a",
    },
    blue: {
      label: "Biru",
      head: "#60a5fa",
      bodyStart: "#3b82f6",
      bodyEnd: "#1d4ed8",
      stroke: "#bfdbfe",
      uiAccent: "#3b82f6",
      uiSoft: "rgba(59, 130, 246, 0.22)",
      uiGlow: "rgba(59, 130, 246, 0.45)",
      eyeColor: "#ffffff",
      pupilColor: "#172554",
    },
    yellow: {
      label: "Kuning",
      head: "#fde047",
      bodyStart: "#eab308",
      bodyEnd: "#a16207",
      stroke: "#fef9c3",
      uiAccent: "#eab308",
      uiSoft: "rgba(234, 179, 8, 0.22)",
      uiGlow: "rgba(234, 179, 8, 0.45)",
      eyeColor: "#ffffff",
      pupilColor: "#422006",
    },
    green: {
      label: "Hijau",
      head: "#4ade80",
      bodyStart: "#22c55e",
      bodyEnd: "#15803d",
      stroke: "#bbf7d0",
      uiAccent: "#22c55e",
      uiSoft: "rgba(34, 197, 94, 0.22)",
      uiGlow: "rgba(34, 197, 94, 0.45)",
      eyeColor: "#ffffff",
      pupilColor: "#052e16",
    },
    black: {
      label: "Hitam",
      head: "#1e293b",
      bodyStart: "#0f172a",
      bodyEnd: "#020617",
      stroke: "#cbd5e1",
      uiAccent: "#e2e8f0",
      uiSoft: "rgba(226, 232, 240, 0.18)",
      uiGlow: "rgba(226, 232, 240, 0.35)",
      eyeColor: "#f8fafc",
      pupilColor: "#020617",
    },
  };

  const ARENA_THEMES = {
    dark: { label: "Gelap", bg: "#090f1e", grid: "rgba(148, 163, 184, 0.08)", isLight: false },
    grass: { label: "Rumput", bg: "#102a18", grid: "rgba(134, 239, 172, 0.09)", isLight: false },
    ocean: { label: "Laut", bg: "#0a1e33", grid: "rgba(125, 211, 252, 0.09)", isLight: false },
    cyber: { label: "Ungu", bg: "#160d2d", grid: "rgba(216, 180, 254, 0.09)", isLight: false },
    inferno: { label: "Inferno", bg: "#1b0706", grid: "rgba(251, 146, 60, 0.14)", isLight: false },
    light: { label: "Terang", bg: "#e2e8f0", grid: "rgba(15, 23, 42, 0.09)", isLight: true },
  };

  const ORB_PALETTE = [
    "#f43f5e", // 0 red
    "#38bdf8", // 1 blue
    "#facc15", // 2 yellow
    "#4ade80", // 3 green
    "#c084fc", // 4 purple
    "#fb923c", // 5 orange
    "#2dd4bf", // 6 teal
  ];

  const BOT_NAMES = [
    "KobraX",
    "ViperPro",
    "Naga3D",
    "MambaID",
    "Phyton99",
    "SancaAce",
    "PitonPro",
    "RajaKobra",
    "UlarNeon",
    "Siberian",
    "DeltaX",
    "ZeroTwo",
    "Phantom",
    "Nova3D",
  ];

  const AURA_COLORS = {
    auto: null,
    cyan: "#22d3ee",
    crimson: "#f43f5e",
    gold: "#facc15",
    violet: "#c084fc",
    emerald: "#4ade80",
    rainbow: "rainbow",
  };

  const QUALITY_PRESETS = {
    low: {
      label: "Low",
      hint: "Ringan & 60 FPS stabil (HP kentang)",
      resBase: 420,
      resMaxW: 700,
      resMaxH: 520,
      maxRenderPoints: 58,
      shadowBlur: false,
      shadowScale: 0,
      auraMax: 38,
      auraUseGradient: false,
      maxParticles: 18,
      povViewDist: 820,
      povStarCount: 12,
      povGridStep: 140,
      povGridRange: 840,
      povArmorDetailMaxDist: 460,
      povShadow: false,
      rankIntervalMs: 420,
    },
    medium: {
      label: "Medium",
      hint: "Seimbang & mulus (Rekomendasi umum)",
      resBase: 540,
      resMaxW: 900,
      resMaxH: 660,
      maxRenderPoints: 90,
      shadowBlur: true,
      shadowScale: 0.55,
      auraMax: 70,
      auraUseGradient: true,
      maxParticles: 40,
      povViewDist: 1040,
      povStarCount: 24,
      povGridStep: 110,
      povGridRange: 1000,
      povArmorDetailMaxDist: 680,
      povShadow: true,
      rankIntervalMs: 260,
    },
    high: {
      label: "High",
      hint: "Detail penuh & efek 3D maksimal",
      resBase: 640,
      resMaxW: 1100,
      resMaxH: 780,
      maxRenderPoints: 120,
      shadowBlur: true,
      shadowScale: 1,
      auraMax: 105,
      auraUseGradient: true,
      maxParticles: 85,
      povViewDist: 1240,
      povStarCount: 38,
      povGridStep: 95,
      povGridRange: 1140,
      povArmorDetailMaxDist: 920,
      povShadow: true,
      rankIntervalMs: 200,
    },
  };

  function detectDefaultQuality() {
    const cores = Number(navigator.hardwareConcurrency) || 4;
    const mem = Number(navigator.deviceMemory) || 4;
    const smallScreen = typeof window !== "undefined" && window.innerWidth <= 768;
    if (cores <= 2 || mem <= 2) return "low";
    if (smallScreen || cores <= 4 || mem <= 4) return "medium";
    return "high";
  }

  const STORAGE_KEYS = {
    authToken: "neon_slither_token",
    playMode: "neon_snake_play_mode",
    roomType: "neon_snake_room_type",
    color: "neon_snake_color",
    arena: "neon_snake_arena",
    shape: "neon_snake_shape",
    bombsEnabled: "neon_snake_bombs_enabled",
    doubleXpEnabled: "neon_snake_xp_enabled",
    auraEnabled: "neon_snake_aura_enabled",
    auraColor: "neon_snake_aura_color",
    cameraMode: "neon_snake_camera_mode",
    quality: "neon_snake_quality",
    botsEnabled: "neon_snake_bots_enabled",
    muted: "neon_snake_muted",
    arenaRankHidden: "neon_snake_arena_rank_hidden",
  };

  function getClientId() {
    const key = "neon_snake_client_id";
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = "u_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36);
      sessionStorage.setItem(key, id);
    }
    return id;
  }
  const CLIENT_ID = getClientId();

  // DOM References
  const glCanvas = document.getElementById("gl-canvas");
  const canvas = document.getElementById("game-canvas");
  const boardWrapperEl = canvas.closest(".board-wrapper");
  const ctx = canvas.getContext("2d");
  const glRenderer =
    glCanvas && typeof window.SnakeWebGLRenderer === "function"
      ? new window.SnakeWebGLRenderer(glCanvas)
      : null;

  function getQualityPreset() {
    return QUALITY_PRESETS[state.qualityKey] || QUALITY_PRESETS.medium;
  }

  function downsampleRenderPts(pts, maxPts) {
    if (!pts || pts.length <= maxPts || maxPts < 4) return pts;
    const out = new Array(maxPts);
    const lastIdx = pts.length - 1;
    for (let i = 0; i < maxPts; i++) {
      const idx = i === maxPts - 1 ? lastIdx : Math.floor((i * lastIdx) / (maxPts - 1));
      out[i] = pts[idx];
    }
    return out;
  }

  function syncCanvasResolution() {
    if (!boardWrapperEl) return;
    if (window.innerWidth <= 600 && boardWrapperEl.classList.contains("menu-open")) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect || rect.width < 120 || rect.height < 120) return;
    const q = getQualityPreset();
    const aspect = rect.width / rect.height;
    let targetW = q.resBase;
    let targetH = q.resBase;
    if (aspect >= 1) {
      targetH = q.resBase;
      targetW = Math.max(q.resBase, Math.min(q.resMaxW, Math.round(q.resBase * aspect)));
    } else {
      targetW = q.resBase;
      targetH = Math.max(q.resBase, Math.min(q.resMaxH, Math.round(q.resBase / aspect)));
    }
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    if (glCanvas && (glCanvas.width !== targetW || glCanvas.height !== targetH)) {
      glCanvas.width = targetW;
      glCanvas.height = targetH;
    }
  }

  if (typeof ResizeObserver === "function" && boardWrapperEl) {
    const ro = new ResizeObserver(() => syncCanvasResolution());
    ro.observe(boardWrapperEl);
  }
  window.addEventListener("resize", syncCanvasResolution);

  const welcomeScreenEl = document.getElementById("welcome-screen");
  const btnEnterGame = document.getElementById("btn-enter-game");

  const authScreenEl = document.getElementById("auth-screen");
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const authHeadingEl = document.getElementById("auth-heading");
  const authSubEl = document.getElementById("auth-sub");
  const authForm = document.getElementById("auth-form");
  const authUsernameEl = document.getElementById("auth-username");
  const authPasswordEl = document.getElementById("auth-password");
  const btnTogglePw = document.getElementById("btn-toggle-pw");
  const authConfirmGroup = document.getElementById("auth-confirm-group");
  const authConfirmEl = document.getElementById("auth-confirm");
  const authErrorEl = document.getElementById("auth-error");
  const btnAuthSubmit = document.getElementById("btn-auth-submit");

  const overlayMenu = document.getElementById("overlay-menu");
  const menuTitle = document.getElementById("menu-title");
  const gameOverBanner = document.getElementById("gameover-banner");
  const gameOverTagEl = document.getElementById("gameover-tag");
  const finalScoreEl = document.getElementById("final-score");
  const gameOverDetailEl = document.getElementById("gameover-detail");
  const newRecordBadge = document.getElementById("new-record-badge");
  const pauseBanner = document.getElementById("pause-banner");
  const lobbyUsernameEl = document.getElementById("lobby-username");
  const lobbyStatsEl = document.getElementById("lobby-stats");
  const btnLogout = document.getElementById("btn-logout");

  const doubleXpPillEl = document.getElementById("double-xp-pill");
  const doubleXpTextEl = document.getElementById("double-xp-text");
  const arenaRoomPillEl = document.getElementById("arena-room-pill");
  const arenaRankBoxEl = document.getElementById("arena-rank-box");
  const arenaRankPanelEl = document.getElementById("arena-rank-panel");
  const arenaRankListEl = document.getElementById("arena-rank-list");
  const btnHideArenaRank = document.getElementById("btn-hide-arena-rank");
  const btnShowArenaRank = document.getElementById("btn-show-arena-rank");
  const killToastEl = document.getElementById("kill-toast");
  const btnBoost = document.getElementById("btn-boost");

  const mpRoomPanelEl = document.getElementById("mp-room-panel");
  const roomPublicInfoEl = document.getElementById("room-public-info");
  const roomPublicCapEl = document.getElementById("room-public-cap");
  const roomCustomControlsEl = document.getElementById("room-custom-controls");
  const roomCodeInputEl = document.getElementById("room-code-input");
  const btnJoinRoom = document.getElementById("btn-join-room");
  const btnCreateRoom = document.getElementById("btn-create-room");
  const roomActiveBarEl = document.getElementById("room-active-bar");
  const roomActiveCodeEl = document.getElementById("room-active-code");
  const roomActiveCapEl = document.getElementById("room-active-cap");
  const roomHostRowEl = document.getElementById("room-host-row");
  const roomHostNameEl = document.getElementById("room-host-name");
  const roomHostRoleEl = document.getElementById("room-host-role");
  const hostCrownBadgeEl = document.getElementById("host-crown-badge");
  const btnCopyRoom = document.getElementById("btn-copy-room");
  const roomErrorEl = document.getElementById("room-error");

  const scoreValueEl = document.getElementById("score-value");
  const bestScoreEl = document.getElementById("best-score-value");
  const killsValueEl = document.getElementById("kills-value");
  const hudPlayerNameEl = document.getElementById("hud-player-name");
  const hudColorDotEl = document.getElementById("hud-color-dot");

  const liveUsersBadgeEl = document.getElementById("live-users-badge");
  const liveUsersCountEl = document.getElementById("live-users-count");
  const podiumGridEl = document.getElementById("podium-grid");
  const leaderboardListEl = document.getElementById("leaderboard-list");
  const syncStatusEl = document.getElementById("sync-status");

  const btnStart = document.getElementById("btn-start");
  const btnSpectate = document.getElementById("btn-spectate");
  const btnResume = document.getElementById("btn-resume");
  const btnPause = document.getElementById("btn-pause");
  const btnCamera = document.getElementById("btn-camera");
  const btnSound = document.getElementById("btn-sound");
  const iconPause = document.getElementById("icon-pause");
  const iconPlay = document.getElementById("icon-play");
  const iconSoundOn = document.getElementById("icon-sound-on");
  const iconSoundOff = document.getElementById("icon-sound-off");

  const spectatorBarEl = document.getElementById("spectator-bar");
  const spectatorTargetNameEl = document.getElementById("spectator-target-name");
  const spectatorTargetMetaEl = document.getElementById("spectator-target-meta");
  const btnSpecPrev = document.getElementById("btn-spec-prev");
  const btnSpecNext = document.getElementById("btn-spec-next");
  const btnSpecRespawn = document.getElementById("btn-spec-respawn");
  const btnSpecMenu = document.getElementById("btn-spec-menu");

  const modeButtons = document.querySelectorAll("#mode-picker .pill-btn");
  const cameraButtons = document.querySelectorAll("#camera-picker .pill-btn");
  const qualityButtons = document.querySelectorAll("#quality-picker .pill-btn");
  const qualityDescEl = document.getElementById("quality-desc");
  const controlsHintEl = document.getElementById("controls-hint");
  const roomTypeButtons = document.querySelectorAll("#room-type-picker .pill-btn");
  const colorSwatches = document.querySelectorAll(".color-swatch");
  const arenaSwatches = document.querySelectorAll(".arena-swatch");
  const shapeButtons = document.querySelectorAll("#shape-picker .pill-btn");
  const bombButtons = document.querySelectorAll("#bomb-picker .pill-btn");
  const xpButtons = document.querySelectorAll("#xp-picker .pill-btn");
  const auraButtons = document.querySelectorAll("#aura-picker .pill-btn");
  const auraColorSwatches = document.querySelectorAll(".aura-swatch");
  const auraColorGroupEl = document.getElementById("aura-color-group");
  const botButtons = document.querySelectorAll("#bot-picker .pill-btn");
  const bombGroupEl = document.getElementById("bomb-group");
  const xpGroupEl = document.getElementById("xp-group");
  const botGroupEl = document.getElementById("bot-group");
  const arenaRulesNoteEl = document.getElementById("arena-rules-note");

  // Audio Engine
  let audioCtx = null;
  function playTone(freq, duration, type = "sine", volume = 0.08, slideTo = null) {
    if (state.muted) return;
    try {
      if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const now = audioCtx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {}
  }

  const sfx = {
    eat: () => playTone(520, 0.06, "triangle", 0.055, 760),
    loot: () => playTone(640, 0.09, "sine", 0.075, 960),
    powerup: () => {
      playTone(540, 0.08, "sine", 0.09, 760);
      setTimeout(() => playTone(760, 0.09, "triangle", 0.09, 1080), 65);
      setTimeout(() => playTone(1080, 0.14, "sine", 0.08, 1440), 130);
    },
    kill: () => {
      playTone(440, 0.09, "triangle", 0.09, 880);
      setTimeout(() => playTone(880, 0.16, "sine", 0.08, 1320), 80);
    },
    bomb: () => {
      playTone(150, 0.32, "sawtooth", 0.12, 42);
      setTimeout(() => playTone(95, 0.28, "square", 0.08, 34), 60);
    },
    crash: () => playTone(190, 0.28, "sawtooth", 0.09, 65),
    click: () => playTone(400, 0.04, "sine", 0.04),
  };

  // Game State
  const state = {
    authMode: "login", // login | register
    token: localStorage.getItem(STORAGE_KEYS.authToken) || "",
    user: null, // { username, bestScore, totalKills, color, shape }

    status: "lobby", // lobby | playing | paused | gameover | spectating
    alive: false,
    spectating: false,
    spectateTargetId: null,
    lastKillerName: "",

    // Player Slither Snake
    snake: {
      x: 0,
      y: 0,
      angle: 0,
      targetAngle: 0,
      radius: 11,
      path: [], // [{x, y}] high-res head path
      pts: [], // sampled spine points from head (0) to tail
      boosting: false,
      boostDropAccum: 0,
    },

    camera: { x: 0, y: 0, yaw: 0 },
    score: 0,
    sessionKills: 0,
    bestScore: 0,
    beatBestThisRun: false,

    // World entities
    serverOrbs: [], // synced from server
    localOrbs: [], // loot dropped by local AI bots
    eatenOrbQueue: [], // IDs pending server removal
    worldVersion: 0,

    remotePlayers: new Map(), // id -> interpolated player object
    bots: [], // AI snakes
    bombs: [], // [{ x, y, expiresAt }]
    auraTrail: [], // [{ x, y, createdAt, duration, colorKey, boosted, seed }]
    particles: [],

    doubleXpUntil: 0,
    killToastUntil: 0,

    // Input
    keys: new Set(),
    mouseActive: false,
    mouseTargetAngle: 0,
    mouseSteerOffset: 0,
    povTurnRate: 0,
    mouseBoost: false,
    btnBoostHeld: false,
    touchDrag: { active: false, originX: 0, originY: 0, currX: 0, currY: 0 },

    // Preferences
    playMode: localStorage.getItem(STORAGE_KEYS.playMode) === "vsai" ? "vsai" : "multiplayer",
    cameraMode: localStorage.getItem(STORAGE_KEYS.cameraMode) === "topdown" ? "topdown" : "pov",
    qualityKey: localStorage.getItem(STORAGE_KEYS.quality) || detectDefaultQuality(),
    roomType: localStorage.getItem(STORAGE_KEYS.roomType) === "custom" ? "custom" : "public",
    customRoomCode: "",
    roomOwner: "",
    roomCount: 0,
    maxPlayers: 15,
    colorKey: localStorage.getItem(STORAGE_KEYS.color) || "green",
    arenaKey: localStorage.getItem(STORAGE_KEYS.arena) || "dark",
    shapeKey: localStorage.getItem(STORAGE_KEYS.shape) || "smooth",
    bombsEnabled: localStorage.getItem(STORAGE_KEYS.bombsEnabled) !== "false",
    doubleXpEnabled: localStorage.getItem(STORAGE_KEYS.doubleXpEnabled) !== "false",
    auraEnabled: localStorage.getItem(STORAGE_KEYS.auraEnabled) !== "false",
    auraColorKey: localStorage.getItem(STORAGE_KEYS.auraColor) || "auto",
    botsEnabled: localStorage.getItem(STORAGE_KEYS.botsEnabled) !== "false",
    muted: localStorage.getItem(STORAGE_KEYS.muted) === "true",
    arenaRankHidden: localStorage.getItem(STORAGE_KEYS.arenaRankHidden) === "true",
  };

  if (!SNAKE_THEMES[state.colorKey]) state.colorKey = "green";
  if (!ARENA_THEMES[state.arenaKey]) state.arenaKey = "dark";
  if (!QUALITY_PRESETS[state.qualityKey]) state.qualityKey = "medium";
  if (!["smooth", "dragon", "neon", "diamond", "bone"].includes(state.shapeKey)) state.shapeKey = "smooth";
  if (!Object.prototype.hasOwnProperty.call(AURA_COLORS, state.auraColorKey)) state.auraColorKey = "auto";

  // --- Helper Math ---
  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerpAngle(a, b, t) {
    return a + normalizeAngle(b - a) * t;
  }

  function hexToRgb(hex) {
    const str = String(hex || "").trim();
    if (str.startsWith("rgb")) {
      const m = str.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
      if (m) return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) };
    }
    const clean = str.replace("#", "");
    const num = parseInt(clean, 16);
    if (Number.isNaN(num)) return { r: 34, g: 197, b: 94 };
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function lerpColor(hexA, hexB, t) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const r = Math.round(a.r + (b.r - a.r) * t);
    const g = Math.round(a.g + (b.g - a.g) * t);
    const bl = Math.round(a.b + (b.b - a.b) * t);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function sampleSpinePoints(path, count, spacing) {
    if (path.length === 0) return [];
    const pts = [{ x: path[0].x, y: path[0].y }];
    let accumulated = 0;
    let pathIdx = 0;
    let prev = path[0];

    while (pts.length < count && pathIdx < path.length - 1) {
      const next = path[pathIdx + 1];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const segLen = Math.hypot(dx, dy);

      if (segLen < 0.0001) {
        pathIdx++;
        prev = next;
        continue;
      }

      if (accumulated + segLen >= spacing) {
        const remain = spacing - accumulated;
        const t = remain / segLen;
        const sx = prev.x + dx * t;
        const sy = prev.y + dy * t;
        pts.push({ x: sx, y: sy });
        prev = { x: sx, y: sy };
        accumulated = 0;
      } else {
        accumulated += segLen;
        pathIdx++;
        prev = next;
      }
    }

    // Pad remaining tail if path is short
    const last = pts[pts.length - 1];
    while (pts.length < count) {
      pts.push({ x: last.x, y: last.y });
    }
    return pts;
  }

  function targetSnakeLengthFromScore(score) {
    return Math.min(MAX_RENDER_POINTS, MIN_SNAKE_POINTS + Math.floor(score / 12));
  }

  function snakeRadiusFromScore(score) {
    return Math.min(20, 11 + Math.sqrt(score) * 0.24);
  }

  // --- UI Apply Functions ---
  function applyTheme(colorKey) {
    state.colorKey = colorKey;
    localStorage.setItem(STORAGE_KEYS.color, colorKey);
    const theme = SNAKE_THEMES[colorKey];

    document.documentElement.style.setProperty("--accent", theme.uiAccent);
    document.documentElement.style.setProperty("--accent-soft", theme.uiSoft);
    document.documentElement.style.setProperty("--accent-glow", theme.uiGlow);

    hudColorDotEl.style.background = colorKey === "black" ? "#0f172a" : theme.bodyStart;
    hudColorDotEl.title = `Warna ular: ${theme.label}`;

    colorSwatches.forEach((btn) => {
      const active = btn.dataset.color === colorKey;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function syncGlLayerVisibility() {
    const active = state.cameraMode === "pov" && Boolean(glRenderer && glRenderer.ready);
    if (boardWrapperEl) boardWrapperEl.classList.toggle("is-gl-3d", active);
    if (glCanvas) glCanvas.classList.toggle("hidden", !active);
    canvas.style.background = active ? "transparent" : ARENA_THEMES[state.arenaKey].bg;
  }

  function applyArena(arenaKey) {
    state.arenaKey = arenaKey;
    localStorage.setItem(STORAGE_KEYS.arena, arenaKey);
    syncGlLayerVisibility();
    arenaSwatches.forEach((btn) => {
      const active = btn.dataset.arena === arenaKey;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function applyShape(shapeKey) {
    state.shapeKey = shapeKey;
    localStorage.setItem(STORAGE_KEYS.shape, shapeKey);
    shapeButtons.forEach((btn) => {
      const active = btn.dataset.shape === shapeKey;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function applyAuraColor(auraColorKey) {
    const valid = Object.prototype.hasOwnProperty.call(AURA_COLORS, auraColorKey) ? auraColorKey : "auto";
    state.auraColorKey = valid;
    localStorage.setItem(STORAGE_KEYS.auraColor, valid);
    auraColorSwatches.forEach((btn) => {
      const active = btn.dataset.auracolor === valid;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function applyQuality(qualityKey) {
    const valid = QUALITY_PRESETS[qualityKey] ? qualityKey : "medium";
    state.qualityKey = valid;
    localStorage.setItem(STORAGE_KEYS.quality, valid);
    const q = QUALITY_PRESETS[valid];
    qualityButtons.forEach((btn) => {
      const active = btn.dataset.quality === valid;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    if (qualityDescEl) {
      qualityDescEl.textContent = q.hint;
    }
    if (state.auraTrail.length > q.auraMax) {
      state.auraTrail.splice(0, state.auraTrail.length - q.auraMax);
    }
    if (state.particles.length > q.maxParticles) {
      state.particles.splice(0, state.particles.length - q.maxParticles);
    }
    syncCanvasResolution();
  }

  function applyCameraMode(mode) {
    const valid = mode === "topdown" ? "topdown" : "pov";
    state.cameraMode = valid;
    localStorage.setItem(STORAGE_KEYS.cameraMode, valid);
    syncGlLayerVisibility();
    cameraButtons.forEach((btn) => {
      const active = btn.dataset.camera === valid;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    if (btnCamera) {
      btnCamera.textContent = valid === "pov" ? "3D" : "2D";
      btnCamera.classList.toggle("active", valid === "pov");
    }
    if (controlsHintEl) {
      controlsHintEl.textContent =
        valid === "pov"
          ? "3D: Geser Mouse / Panah ← → untuk belok • Klik / Spasi / W untuk Boost • HP: Geser Kiri/Kanan & ⚡ BOOST"
          : "2D: Arahkan Mouse / Panah & Klik Kiri / Spasi untuk Boost • HP: Geser layar & tekan ⚡ BOOST";
    }
  }

  function isPublicArenaMode() {
    return state.playMode === "multiplayer" && state.roomType === "public";
  }

  function isCustomRoomActive() {
    return state.playMode === "multiplayer" && state.roomType === "custom" && Boolean(state.customRoomCode);
  }

  function isCustomRoomHost() {
    return (
      isCustomRoomActive() &&
      Boolean(state.user && state.roomOwner && state.user.username.toLowerCase() === state.roomOwner.toLowerCase())
    );
  }

  function isCustomRoomGuest() {
    return (
      isCustomRoomActive() &&
      Boolean(state.roomOwner) &&
      (!state.user || state.user.username.toLowerCase() !== state.roomOwner.toLowerCase())
    );
  }

  function effectiveBombsEnabled() {
    return isPublicArenaMode() ? true : state.bombsEnabled;
  }

  function effectiveDoubleXpEnabled() {
    return isPublicArenaMode() ? true : state.doubleXpEnabled;
  }

  function effectiveBotsEnabled() {
    if (isPublicArenaMode()) return true;
    return state.botsEnabled;
  }

  function syncToggleButtonsVisual(buttons, value) {
    buttons.forEach((btn) => {
      const val = btn.dataset.bomb || btn.dataset.xp || btn.dataset.aura || btn.dataset.bot;
      const active = (val === "on") === Boolean(value);
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function refreshRuleControlsUI() {
    const lockedByPublic = isPublicArenaMode();
    const lockedByGuest = isCustomRoomGuest();
    const locked = lockedByPublic || lockedByGuest;

    [bombGroupEl, xpGroupEl, botGroupEl].forEach((grp) => {
      if (grp) grp.classList.toggle("is-locked", locked);
    });
    [bombButtons, xpButtons, botButtons].forEach((list) => {
      list.forEach((btn) => {
        btn.disabled = locked;
      });
    });

    if (arenaRulesNoteEl) {
      if (lockedByPublic) {
        arenaRulesNoteEl.innerHTML =
          "Arena Bebas: Bom, 2x EXP &amp; Bot AI terkunci standar. Hanya <strong>Aura</strong> yang bisa diubah (semua bisa diatur di Custom Room).";
        arenaRulesNoteEl.classList.remove("hidden");
      } else if (lockedByGuest) {
        arenaRulesNoteEl.textContent = "";
        const prefix = document.createTextNode("Room milik 👑 ");
        const strongHost = document.createElement("strong");
        strongHost.textContent = state.roomOwner;
        const suffix = document.createTextNode(
          ": Bom, 2x EXP & Bot AI dikunci sesuai setting Host (Pembuat Room)."
        );
        arenaRulesNoteEl.append(prefix, strongHost, suffix);
        arenaRulesNoteEl.classList.remove("hidden");
      } else {
        arenaRulesNoteEl.classList.add("hidden");
      }
    }

    // Arena Bebas forces ON; Custom Room & VS. AI reflect actual rule states (Host-enforced for Custom guests)
    syncToggleButtonsVisual(bombButtons, lockedByPublic ? true : state.bombsEnabled);
    syncToggleButtonsVisual(xpButtons, lockedByPublic ? true : state.doubleXpEnabled);
    syncToggleButtonsVisual(botButtons, lockedByPublic ? true : state.botsEnabled);
    syncToggleButtonsVisual(auraButtons, state.auraEnabled);
    if (auraColorGroupEl) {
      auraColorGroupEl.classList.toggle("is-aura-off", !state.auraEnabled);
    }
  }

  function applyToggle(key, storageKey, buttons, onChange) {
    state[key] = Boolean(state[key]);
    localStorage.setItem(storageKey, String(state[key]));
    refreshRuleControlsUI();
    if (onChange) onChange();
  }

  function activeRoomCode() {
    if (state.playMode !== "multiplayer") return "VSAI";
    if (state.roomType === "custom" && state.customRoomCode) return state.customRoomCode;
    return "PUBLIC";
  }

  function clearRoomError() {
    roomErrorEl.classList.add("hidden");
  }

  function showRoomError(msg) {
    roomErrorEl.textContent = msg;
    roomErrorEl.classList.remove("hidden");
  }

  function updateRoomUI() {
    const isMp = state.playMode === "multiplayer";
    mpRoomPanelEl.classList.toggle("hidden", !isMp);

    const isCustom = state.roomType === "custom";
    roomPublicInfoEl.classList.toggle("hidden", isCustom);
    roomCustomControlsEl.classList.toggle("hidden", !isCustom);

    roomPublicCapEl.textContent = `${state.roomType === "public" ? state.roomCount : 0}/${state.maxPlayers} Pemain`;

    const isHost = isCustomRoomHost();
    if (hostCrownBadgeEl) {
      hostCrownBadgeEl.classList.toggle("hidden", !isHost);
    }

    if (state.customRoomCode) {
      roomActiveCodeEl.textContent = state.customRoomCode;
      roomActiveCapEl.textContent = `${state.roomCount}/${state.maxPlayers}`;
      if (roomHostRowEl && roomHostNameEl && roomHostRoleEl) {
        if (state.roomOwner) {
          roomHostNameEl.textContent = state.roomOwner;
          if (isHost) {
            roomHostRoleEl.textContent = "👑 Kamu Host";
            roomHostRoleEl.classList.remove("is-locked-role");
          } else {
            roomHostRoleEl.textContent = "🔒 Setting Terkunci";
            roomHostRoleEl.classList.add("is-locked-role");
          }
          roomHostRowEl.classList.remove("hidden");
        } else {
          roomHostRowEl.classList.add("hidden");
        }
      }
      roomActiveBarEl.classList.remove("hidden");
    } else {
      roomActiveBarEl.classList.add("hidden");
    }

    if (state.alive || state.spectating) {
      if (state.playMode === "vsai") {
        arenaRoomPillEl.textContent = "MODE VS. AI";
      } else if (state.roomType === "custom" && state.customRoomCode) {
        arenaRoomPillEl.textContent = isHost
          ? `👑 ROOM ${state.customRoomCode} (HOST) • ${state.roomCount}/${state.maxPlayers}`
          : state.roomOwner
            ? `ROOM ${state.customRoomCode} (👑 ${state.roomOwner}) • ${state.roomCount}/${state.maxPlayers}`
            : `ROOM ${state.customRoomCode} • ${state.roomCount}/${state.maxPlayers}`;
      } else {
        arenaRoomPillEl.textContent = `ARENA BEBAS • ${state.roomCount}/${state.maxPlayers}`;
      }
      arenaRoomPillEl.classList.remove("hidden");
    } else {
      arenaRoomPillEl.classList.add("hidden");
    }
  }

  function applyPlayMode(mode) {
    state.playMode = mode === "vsai" ? "vsai" : "multiplayer";
    localStorage.setItem(STORAGE_KEYS.playMode, state.playMode);
    modeButtons.forEach((btn) => {
      const active = btn.dataset.mode === state.playMode;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    clearRoomError();
    updateRoomUI();
    refreshRuleControlsUI();
    syncBombs(performance.now());
    syncBots(performance.now());
  }

  function applyRoomType(type) {
    state.roomType = type === "custom" ? "custom" : "public";
    localStorage.setItem(STORAGE_KEYS.roomType, state.roomType);
    roomTypeButtons.forEach((btn) => {
      const active = btn.dataset.roomtype === state.roomType;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-checked", String(active));
    });
    clearRoomError();
    updateRoomUI();
    refreshRuleControlsUI();
    syncBombs(performance.now());
    syncBots(performance.now());
    syncServerState();
  }

  function applyMutedUI() {
    iconSoundOn.classList.toggle("hidden", state.muted);
    iconSoundOff.classList.toggle("hidden", !state.muted);
  }

  function updateAccountHUD() {
    if (state.user) {
      hudPlayerNameEl.textContent = state.user.username;
      lobbyUsernameEl.textContent = state.user.username;
      state.bestScore = Math.max(state.bestScore, Number(state.user.bestScore) || 0);
      lobbyStatsEl.textContent = `Best ${state.bestScore} • Kill ${state.user.totalKills || 0}`;
      killsValueEl.textContent = String((state.user.totalKills || 0) + state.sessionKills);
    } else {
      hudPlayerNameEl.textContent = "-";
      lobbyUsernameEl.textContent = "-";
      lobbyStatsEl.textContent = "Best 0 • Kill 0";
      killsValueEl.textContent = "0";
    }
    scoreValueEl.textContent = String(state.score);
    bestScoreEl.textContent = String(state.bestScore);
  }

  function showOverlay(mode) {
    gameOverBanner.classList.toggle("hidden", mode !== "gameover");
    pauseBanner.classList.toggle("hidden", mode !== "paused");
    btnResume.classList.toggle("hidden", mode !== "paused" || !state.alive);
    if (btnSpectate) {
      btnSpectate.classList.toggle("hidden", mode !== "gameover");
    }
    menuTitle.classList.toggle("hidden", mode !== "lobby");

    btnStart.textContent =
      mode === "gameover" ? "Main Lagi" : mode === "paused" ? "Respawn Baru" : "Masuk Arena";

    overlayMenu.scrollTop = 0;
    overlayMenu.classList.add("visible");
    if (boardWrapperEl) boardWrapperEl.classList.add("menu-open");
    btnBoost.classList.add("hidden");
    if (spectatorBarEl) spectatorBarEl.classList.add("hidden");
    iconPause.classList.add("hidden");
    iconPlay.classList.remove("hidden");
    applyArenaRankVisibility();
  }

  function hideOverlay() {
    overlayMenu.classList.remove("visible");
    if (boardWrapperEl) boardWrapperEl.classList.remove("menu-open");
    syncCanvasResolution();
    btnBoost.classList.toggle("hidden", !state.alive);
    iconPause.classList.remove("hidden");
    iconPlay.classList.add("hidden");
    updateRoomUI();
    applyArenaRankVisibility();
    updateArenaRankBoard(performance.now(), true);
    updateSpectatorBar(performance.now(), null, true);
  }

  let lastArenaRankAt = 0;
  let lastSpectatorUiAt = 0;

  function getSpectateCandidates() {
    const humans = [];
    for (const rp of state.remotePlayers.values()) {
      humans.push({ entity: rp, isHuman: true });
    }
    humans.sort((a, b) => (b.entity.score || 0) - (a.entity.score || 0));

    const bots = state.bots.map((b) => ({ entity: b, isHuman: false }));
    bots.sort((a, b) => (b.entity.score || 0) - (a.entity.score || 0));

    return [...humans, ...bots];
  }

  function snapCameraToEntity(entity) {
    if (!entity) return;
    state.camera.x = entity.x || 0;
    state.camera.y = entity.y || 0;
    state.camera.yaw = entity.angle || 0;
  }

  function getSpectateTarget(preferredName = "") {
    const candidates = getSpectateCandidates();
    if (candidates.length === 0) {
      state.spectateTargetId = null;
      return null;
    }

    if (state.spectateTargetId) {
      const found = candidates.find((c) => c.entity.id === state.spectateTargetId);
      if (found) return found;
    }

    let picked = candidates[0];
    if (preferredName) {
      const prefLower = preferredName.toLowerCase();
      const killerMatch = candidates.find(
        (c) => c.entity.name && c.entity.name.toLowerCase() === prefLower
      );
      if (killerMatch) picked = killerMatch;
    }

    state.spectateTargetId = picked.entity.id;
    if (Math.hypot((picked.entity.x || 0) - state.camera.x, (picked.entity.y || 0) - state.camera.y) > 450) {
      snapCameraToEntity(picked.entity);
    }
    return picked;
  }

  function cycleSpectateTarget(dir = 1) {
    const candidates = getSpectateCandidates();
    if (candidates.length === 0) {
      state.spectateTargetId = null;
      updateSpectatorBar(performance.now(), null, true);
      return;
    }
    const currIdx = candidates.findIndex((c) => c.entity.id === state.spectateTargetId);
    const baseIdx = currIdx >= 0 ? currIdx : 0;
    const nextIdx = (baseIdx + dir + candidates.length) % candidates.length;
    const picked = candidates[nextIdx];
    state.spectateTargetId = picked.entity.id;
    snapCameraToEntity(picked.entity);
    updateSpectatorBar(performance.now(), picked, true);
    updateArenaRankBoard(performance.now(), true);
  }

  function updateSpectatorBar(now, candidate = null, force = false) {
    if (!spectatorBarEl) return;
    const menuVisible = overlayMenu.classList.contains("visible");
    const active = state.spectating && !state.alive && !menuVisible;
    spectatorBarEl.classList.toggle("hidden", !active);
    if (!active) return;

    if (!force && now - lastSpectatorUiAt < 180) return;
    lastSpectatorUiAt = now;

    const candidates = getSpectateCandidates();
    const resolved = candidate || (candidates.length ? getSpectateTarget() : null);

    if (spectatorTargetNameEl && spectatorTargetMetaEl) {
      if (resolved && resolved.entity) {
        const name = resolved.entity.name || (resolved.isHuman ? "Pemain" : "Bot AI");
        const sc = Math.max(0, Math.round(Number(resolved.entity.score) || 0));
        const kind = resolved.isHuman ? "Pemain" : "Bot AI";
        spectatorTargetNameEl.textContent = name;
        spectatorTargetMetaEl.textContent = `Skor ${sc} • ${kind}`;
      } else {
        spectatorTargetNameEl.textContent =
          state.playMode === "multiplayer" ? "Menunggu pemain lain..." : "Tidak ada bot aktif";
        spectatorTargetMetaEl.textContent = "Arena Live";
      }
    }

    const disableCycle = candidates.length <= 1;
    if (btnSpecPrev) btnSpecPrev.disabled = disableCycle;
    if (btnSpecNext) btnSpecNext.disabled = disableCycle;
  }

  function startSpectating(preferredName = "") {
    state.alive = false;
    state.spectating = true;
    state.status = "spectating";
    const now = performance.now();
    syncBombs(now);
    syncBots(now);
    if (state.playMode === "multiplayer") {
      lastMpSyncAt = 0;
      syncMultiplayerArena(now);
    }
    const target = getSpectateTarget(preferredName || state.lastKillerName);
    if (target) snapCameraToEntity(target.entity);
    hideOverlay();
    updateSpectatorBar(now, target, true);
  }

  function stopSpectating() {
    state.spectating = false;
    state.spectateTargetId = null;
    updateSpectatorBar(performance.now(), null, true);
  }

  function applyArenaRankVisibility() {
    if (!arenaRankBoxEl || !arenaRankPanelEl || !btnShowArenaRank) return;
    const menuVisible = overlayMenu.classList.contains("visible");
    const showBox = (state.alive || state.spectating) && !menuVisible;
    arenaRankBoxEl.classList.toggle("hidden", !showBox);
    if (!showBox) return;
    arenaRankPanelEl.classList.toggle("hidden", state.arenaRankHidden);
    btnShowArenaRank.classList.toggle("hidden", !state.arenaRankHidden);
  }

  function createCrownMiniSvg() {
    const ns = "http://www.w3.org/2000/svg";
    const wrap = document.createElement("span");
    wrap.className = "arena-rank-crown";
    wrap.title = "Peringkat 1 Arena";

    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "11");
    svg.setAttribute("height", "11");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M3 18L4.5 7.5L9.5 12L12 5L14.5 12L19.5 7.5L21 18H3Z");
    path.setAttribute("fill", "#fde047");
    path.setAttribute("stroke", "#ca8a04");
    path.setAttribute("stroke-width", "1.6");
    path.setAttribute("stroke-linejoin", "round");

    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", "3");
    rect.setAttribute("y", "18.5");
    rect.setAttribute("width", "18");
    rect.setAttribute("height", "2.2");
    rect.setAttribute("rx", "1");
    rect.setAttribute("fill", "#facc15");

    svg.append(path, rect);
    wrap.appendChild(svg);
    return wrap;
  }

  function updateArenaRankBoard(now, force = false) {
    if (!arenaRankListEl || (!state.alive && !state.spectating) || state.arenaRankHidden) return;
    const q = getQualityPreset();
    if (!force && now - lastArenaRankAt < q.rankIntervalMs) return;
    lastArenaRankAt = now;

    const entries = [];
    if (state.alive) {
      entries.push({
        id: "__local__",
        name: state.user ? state.user.username : "Kamu",
        score: Math.max(0, Math.round(state.score)),
        isMe: true,
        isSpectated: false,
      });
    }

    for (const rp of state.remotePlayers.values()) {
      entries.push({
        id: rp.id,
        name: rp.name || "Pemain",
        score: Math.max(0, Math.round(Number(rp.score) || 0)),
        isMe: false,
        isSpectated: state.spectating && state.spectateTargetId === rp.id,
      });
    }

    for (const b of state.bots) {
      entries.push({
        id: b.id,
        name: b.name || "Bot",
        score: Math.max(0, Math.round(Number(b.score) || 0)),
        isMe: false,
        isSpectated: state.spectating && state.spectateTargetId === b.id,
      });
    }

    entries.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.isMe !== b.isMe) return a.isMe ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    const top15 = entries.slice(0, 15);
    arenaRankListEl.textContent = "";

    top15.forEach((entry, idx) => {
      const rank = idx + 1;
      const li = document.createElement("li");
      let cls = "arena-rank-item";
      if (rank === 1) cls += " is-top-1";
      if (entry.isMe) cls += " is-me";
      if (entry.isSpectated) cls += " is-spectated";
      li.className = cls;

      const nameWrap = document.createElement("span");
      nameWrap.className = "arena-rank-name-wrap";

      const nameSpan = document.createElement("span");
      nameSpan.className = "arena-rank-name";
      nameSpan.textContent = `${rank}. ${entry.name}`;
      nameWrap.appendChild(nameSpan);

      if (rank === 1) {
        nameWrap.appendChild(createCrownMiniSvg());
      }

      const scoreSpan = document.createElement("span");
      scoreSpan.className = "arena-rank-score";
      scoreSpan.textContent = `skor: ${entry.score}`;

      li.append(nameWrap, scoreSpan);
      arenaRankListEl.appendChild(li);
    });
  }

  // --- Auth Logic ---
  function resetPasswordVisibility() {
    authPasswordEl.type = "password";
    authConfirmEl.type = "password";
    btnTogglePw.textContent = "Lihat";
  }

  function resetAuthInputs(clearUsername = false) {
    if (clearUsername) authUsernameEl.value = "";
    authPasswordEl.value = "";
    authConfirmEl.value = "";
    resetPasswordVisibility();
  }

  function setAuthMode(mode) {
    state.authMode = mode;
    const isRegister = mode === "register";
    tabLogin.classList.toggle("active", !isRegister);
    tabRegister.classList.toggle("active", isRegister);
    tabLogin.setAttribute("aria-selected", String(!isRegister));
    tabRegister.setAttribute("aria-selected", String(isRegister));
    authConfirmGroup.classList.toggle("hidden", !isRegister);
    authConfirmEl.required = isRegister;
    authHeadingEl.textContent = isRegister ? "Daftar Akun Baru" : "Masuk ke Akunmu";
    authSubEl.textContent = isRegister
      ? "Buat akun pribadi untuk menyimpan skor & tampil di papan peringkat."
      : "Masuk dengan username & password yang sudah kamu buat.";
    btnAuthSubmit.textContent = isRegister ? "Daftar & Masuk Arena" : "Masuk & Lanjut";
    authErrorEl.classList.add("hidden");
    resetAuthInputs(false);
  }

  function showAuthError(msg) {
    authErrorEl.textContent = msg;
    authErrorEl.classList.remove("hidden");
  }

  function openAuthScreen() {
    resetAuthInputs(true);
    authErrorEl.classList.add("hidden");
    authScreenEl.classList.remove("hidden", "is-leaving");
    setTimeout(() => authUsernameEl.focus(), 80);
  }

  function closeAuthScreen() {
    resetAuthInputs(true);
    authScreenEl.classList.add("is-leaving");
    setTimeout(() => authScreenEl.classList.add("hidden"), 320);
  }

  async function verifySavedSession() {
    if (!state.token) return false;
    try {
      const res = await fetch("api.php?action=me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "me", token: state.token }),
        cache: "no-store",
      });
      const data = await res.json();
      if (data && data.ok && data.user) {
        state.user = data.user;
        state.bestScore = Number(data.user.bestScore) || 0;
        if (SNAKE_THEMES[data.user.color]) applyTheme(data.user.color);
        if (["smooth", "dragon", "neon", "diamond", "bone"].includes(data.user.shape)) applyShape(data.user.shape);
        updateAccountHUD();
        updateRoomUI();
        refreshRuleControlsUI();
        return true;
      }
    } catch (_) {}
    state.token = "";
    state.user = null;
    localStorage.removeItem(STORAGE_KEYS.authToken);
    updateAccountHUD();
    return false;
  }

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    authErrorEl.classList.add("hidden");
    const username = authUsernameEl.value.trim();
    const password = authPasswordEl.value;
    const confirmPassword = authConfirmEl.value;

    if (username.length < 3) {
      showAuthError("Username minimal 3 karakter.");
      return;
    }
    if (password.length < 4) {
      showAuthError("Password minimal 4 karakter.");
      return;
    }
    if (state.authMode === "register" && password !== confirmPassword) {
      showAuthError("Konfirmasi password tidak sama.");
      return;
    }

    btnAuthSubmit.disabled = true;
    const prevText = btnAuthSubmit.textContent;
    btnAuthSubmit.textContent = "Memproses...";

    try {
      const endpoint = state.authMode === "register" ? "register" : "login";
      const res = await fetch(`api.php?action=${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: endpoint, username, password, confirmPassword }),
      });
      const data = await res.json();
      if (!data || !data.ok) {
        showAuthError((data && data.error) || "Gagal masuk. Periksa data kamu.");
        btnAuthSubmit.disabled = false;
        btnAuthSubmit.textContent = prevText;
        return;
      }

      sfx.powerup();
      state.token = data.token;
      state.user = data.user;
      state.bestScore = Number(data.user.bestScore) || 0;
      localStorage.setItem(STORAGE_KEYS.authToken, data.token);
      if (SNAKE_THEMES[data.user.color]) applyTheme(data.user.color);
      if (["smooth", "dragon", "neon", "diamond", "bone"].includes(data.user.shape)) applyShape(data.user.shape);
      updateAccountHUD();
      updateRoomUI();
      refreshRuleControlsUI();
      closeAuthScreen();
      syncServerState();
    } catch (_) {
      showAuthError("Tidak dapat terhubung ke server XAMPP.");
    } finally {
      btnAuthSubmit.disabled = false;
      btnAuthSubmit.textContent = prevText;
    }
  });

  // --- Leaderboard & Multiplayer Network Sync ---
  function renderLeaderboard(entries) {
    const list = Array.isArray(entries) ? entries : [];
    const podiumOrder = [
      { rank: 1, cls: "podium-1", label: "TOP 1" },
      { rank: 2, cls: "podium-2", label: "TOP 2" },
      { rank: 3, cls: "podium-3", label: "TOP 3" },
    ];

    podiumOrder.forEach(({ rank, cls, label }) => {
      const card = podiumGridEl.querySelector(`.${cls}`);
      if (!card) return;
      const entry = list[rank - 1];
      card.querySelector(".podium-rank").textContent = label;
      card.querySelector(".podium-name").textContent = entry ? entry.name : "-";
      card.querySelector(".podium-score").textContent = entry ? `${entry.score} pts` : "0 pts";
    });

    leaderboardListEl.innerHTML = "";
    const remaining = list.slice(3);

    if (list.length === 0) {
      const li = document.createElement("li");
      li.className = "leaderboard-empty";
      li.textContent = "Belum ada skor. Jadilah yang pertama!";
      leaderboardListEl.appendChild(li);
      return;
    }

    if (remaining.length === 0) {
      const li = document.createElement("li");
      li.className = "leaderboard-empty";
      li.textContent = "Ajak teman main untuk mengisi peringkat #4 ke bawah!";
      leaderboardListEl.appendChild(li);
      return;
    }

    const meLower = state.user ? state.user.username.toLowerCase() : "";
    remaining.forEach((entry, idx) => {
      const rank = idx + 4;
      const li = document.createElement("li");
      const isMe = meLower && String(entry.name || "").toLowerCase() === meLower;
      li.className = isMe ? "leaderboard-item is-me" : "leaderboard-item";

      const left = document.createElement("div");
      left.className = "lb-left";

      const rankSpan = document.createElement("span");
      rankSpan.className = "lb-rank";
      rankSpan.textContent = `#${rank}`;

      const dotSpan = document.createElement("span");
      dotSpan.className = "lb-dot";
      const theme = SNAKE_THEMES[entry.color] || SNAKE_THEMES.green;
      dotSpan.style.background = entry.color === "black" ? "#0f172a" : theme.bodyStart;

      const nameSpan = document.createElement("span");
      nameSpan.className = "lb-name";
      nameSpan.textContent = entry.name;

      left.append(rankSpan, dotSpan, nameSpan);

      const scoreSpan = document.createElement("span");
      scoreSpan.className = "lb-score";
      scoreSpan.textContent = `${entry.score} pts`;

      li.append(left, scoreSpan);
      leaderboardListEl.appendChild(li);
    });
  }

  async function syncServerState() {
    try {
      const params = new URLSearchParams({
        action: "state",
        clientId: CLIENT_ID,
        name: state.user ? state.user.username : "Tamu",
        roomCode: state.playMode === "multiplayer" ? activeRoomCode() : "PUBLIC",
      });
      const res = await fetch(`api.php?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP");
      const data = await res.json();
      if (!data || !data.ok) throw new Error("API");

      const count = Math.max(1, Number(data.activeCount) || 1);
      liveUsersCountEl.textContent = `${count} aktif`;
      if (Array.isArray(data.activeNames) && data.activeNames.length > 0) {
        liveUsersBadgeEl.title = `Sedang aktif: ${data.activeNames.join(", ")}`;
      }
      if (data.room) {
        state.roomCount = Number(data.room.count) || 0;
        state.maxPlayers = Number(data.room.maxPlayers) || 15;
        if (state.playMode === "multiplayer" && state.roomType === "custom" && state.customRoomCode && data.room.code === state.customRoomCode) {
          if (data.room.exists === false) {
            state.customRoomCode = "";
            state.roomOwner = "";
          } else {
            if (data.room.createdBy) state.roomOwner = data.room.createdBy;
            if (data.room.settings && !isCustomRoomHost()) {
              applyCustomRoomSettings(data.room.settings);
            }
          }
        }
        updateRoomUI();
        refreshRuleControlsUI();
      }
      syncStatusEl.textContent = "Live";
      renderLeaderboard(data.leaderboard);
    } catch (_) {
      syncStatusEl.textContent = "Offline";
    }
  }

  function applyCustomRoomSettings(settings) {
    if (!settings || state.playMode !== "multiplayer" || state.roomType !== "custom") return;
    if (typeof settings.bombs === "boolean") state.bombsEnabled = settings.bombs;
    if (typeof settings.xp === "boolean") state.doubleXpEnabled = settings.xp;
    if (typeof settings.bots === "boolean") state.botsEnabled = settings.bots;
    refreshRuleControlsUI();
    if (!effectiveBombsEnabled()) state.bombs = [];
    if (!effectiveBotsEnabled()) state.bots = [];
    if (!effectiveDoubleXpEnabled()) {
      state.doubleXpUntil = 0;
      updateDoubleXpUI(performance.now());
    }
  }

  async function pushCustomRoomSettings() {
    if (!state.token || !isCustomRoomHost()) {
      return;
    }
    try {
      const res = await fetch("api.php?action=room_settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "room_settings",
          token: state.token,
          roomCode: state.customRoomCode,
          settings: {
            bombs: state.bombsEnabled,
            xp: state.doubleXpEnabled,
            bots: state.botsEnabled,
          },
        }),
      });
      const data = await res.json();
      if (data && !data.ok && data.error) {
        showRoomError(data.error);
      }
    } catch (_) {}
  }

  async function createCustomRoom() {
    if (!state.token) {
      openAuthScreen();
      return;
    }
    clearRoomError();
    const typed = roomCodeInputEl.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    try {
      const res = await fetch("api.php?action=room_create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "room_create",
          token: state.token,
          roomCode: typed,
          settings: {
            bombs: state.bombsEnabled,
            xp: state.doubleXpEnabled,
            bots: state.botsEnabled,
          },
        }),
      });
      const data = await res.json();
      if (!data || !data.ok) {
        showRoomError((data && data.error) || "Gagal membuat room.");
        return;
      }
      state.customRoomCode = data.room.code;
      state.roomOwner = data.room.createdBy || (state.user ? state.user.username : "");
      state.roomCount = data.room.count || 0;
      state.maxPlayers = data.room.maxPlayers || 15;
      state.worldVersion = 0;
      state.serverOrbs = [];
      state.remotePlayers.clear();
      roomCodeInputEl.value = data.room.code;
      updateRoomUI();
      refreshRuleControlsUI();
    } catch (_) {
      showRoomError("Gagal terhubung ke server XAMPP.");
    }
  }

  async function joinRoomByCode(code) {
    if (!state.token) {
      openAuthScreen();
      return false;
    }
    clearRoomError();
    const cleanCode = (code || "PUBLIC").trim().toUpperCase().replace(/[^A-Z0-9]/g, "") || "PUBLIC";
    try {
      const res = await fetch("api.php?action=room_join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "room_join",
          token: state.token,
          clientId: CLIENT_ID,
          roomCode: cleanCode,
        }),
      });
      const data = await res.json();
      if (!data || !data.ok) {
        showRoomError((data && data.error) || "Tidak bisa masuk ruangan.");
        return false;
      }
      if (data.room.isCustom) {
        state.customRoomCode = data.room.code;
        state.roomOwner = data.room.createdBy || "";
        roomCodeInputEl.value = data.room.code;
        if (data.room.settings) {
          applyCustomRoomSettings(data.room.settings);
        }
      } else {
        state.roomOwner = "";
      }
      state.roomCount = data.room.count || 0;
      state.maxPlayers = data.room.maxPlayers || 15;
      state.worldVersion = 0;
      state.serverOrbs = [];
      state.remotePlayers.clear();
      updateRoomUI();
      refreshRuleControlsUI();
      return true;
    } catch (_) {
      showRoomError("Gagal terhubung ke server XAMPP.");
      return false;
    }
  }

  let mpSyncInFlight = false;
  let lastMpSyncAt = 0;

  function samplePointsForNetwork(pts, maxPts = 32) {
    if (pts.length <= maxPts) {
      return pts.map((p) => [Math.round(p.x), Math.round(p.y)]);
    }
    const res = [];
    for (let i = 0; i < maxPts; i++) {
      const idx = Math.floor((i * (pts.length - 1)) / (maxPts - 1));
      res.push([Math.round(pts[idx].x), Math.round(pts[idx].y)]);
    }
    return res;
  }

  async function syncMultiplayerArena(now) {
    if (state.playMode !== "multiplayer" || !state.token || !state.user || mpSyncInFlight) return;
    if (now - lastMpSyncAt < 80) return;

    mpSyncInFlight = true;
    lastMpSyncAt = now;
    const eatenToSend = state.eatenOrbQueue.splice(0, 40);
    const roomCode = activeRoomCode();

    try {
      const res = await fetch("api.php?action=mp_sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mp_sync",
          token: state.token,
          clientId: CLIENT_ID,
          roomCode,
          alive: state.alive,
          x: state.snake.x,
          y: state.snake.y,
          angle: state.snake.angle,
          radius: state.snake.radius,
          score: state.score,
          color: state.colorKey,
          shape: state.shapeKey,
          boosting: state.snake.boosting,
          pts: state.alive ? samplePointsForNetwork(state.snake.pts, 32) : [],
          worldVersion: state.worldVersion,
          eatenIds: eatenToSend,
        }),
      });
      const data = await res.json();
      if (!data || !data.ok) {
        if (data && data.roomFull) {
          state.alive = false;
          state.status = "lobby";
          showOverlay("lobby");
          showRoomError(data.error || "Ruangan penuh (15/15 pemain)!");
          return;
        }
        throw new Error("Sync failed");
      }

      const count = Math.max(1, Number(data.activeCount) || 1);
      liveUsersCountEl.textContent = `${count} aktif`;
      if (Array.isArray(data.activeNames) && data.activeNames.length > 0) {
        liveUsersBadgeEl.title = `Sedang aktif: ${data.activeNames.join(", ")}`;
      }
      state.roomCount = Number(data.roomCount) || 1;
      state.maxPlayers = Number(data.maxPlayers) || 15;
      if (data.createdBy && state.roomType === "custom") {
        state.roomOwner = data.createdBy;
      }
      if (data.settings && state.roomType === "custom" && !isCustomRoomHost()) {
        applyCustomRoomSettings(data.settings);
      }
      updateRoomUI();
      refreshRuleControlsUI();
      syncStatusEl.textContent = "Live";
      renderLeaderboard(data.leaderboard);

      if (data.user) {
        const prevKills = state.user ? Number(state.user.totalKills) || 0 : 0;
        const newKills = Number(data.user.totalKills) || 0;
        state.user = data.user;
        if (newKills > prevKills && state.alive) {
          sfx.kill();
          killToastEl.textContent = "+KILL! Lawan Tumbang";
          killToastEl.classList.remove("hidden");
          state.killToastUntil = performance.now() + 2600;
        }
        updateAccountHUD();
      }

      if (Array.isArray(data.orbs)) {
        const pendingSet = new Set(state.eatenOrbQueue);
        state.serverOrbs = data.orbs.filter((o) => !pendingSet.has(o.id));
        state.worldVersion = Number(data.worldVersion) || state.worldVersion;
      }

      const incomingIds = new Set();
      (data.players || []).forEach((rp) => {
        incomingIds.add(rp.id);
        const existing = state.remotePlayers.get(rp.id);
        const parsedPts = (rp.pts || []).map((pair) => ({ x: pair[0], y: pair[1] }));
        if (existing) {
          existing.targetX = rp.x;
          existing.targetY = rp.y;
          existing.targetAngle = rp.angle;
          existing.targetPts = parsedPts;
          existing.radius = rp.radius || 11;
          existing.score = rp.score || 0;
          existing.color = rp.color || "green";
          existing.shape = rp.shape || "smooth";
          existing.boosting = Boolean(rp.boosting);
          existing.name = rp.name || "Pemain";
          existing.isHost = Boolean(rp.isHost);
        } else {
          state.remotePlayers.set(rp.id, {
            id: rp.id,
            name: rp.name || "Pemain",
            isHost: Boolean(rp.isHost),
            x: rp.x,
            y: rp.y,
            angle: rp.angle,
            targetX: rp.x,
            targetY: rp.y,
            targetAngle: rp.angle,
            pts: parsedPts,
            targetPts: parsedPts,
            radius: rp.radius || 11,
            score: rp.score || 0,
            color: rp.color || "green",
            shape: rp.shape || "smooth",
            boosting: Boolean(rp.boosting),
          });
        }
      });

      for (const id of state.remotePlayers.keys()) {
        if (!incomingIds.has(id)) {
          state.remotePlayers.delete(id);
        }
      }
    } catch (_) {
      // Put unacknowledged orb IDs back
      if (eatenToSend.length) {
        state.eatenOrbQueue.unshift(...eatenToSend);
      }
    } finally {
      mpSyncInFlight = false;
    }
  }

  async function notifyDeathToServer(killedBy, dropPts) {
    if (!state.token) return;
    try {
      const res = await fetch("api.php?action=mp_die", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mp_die",
          token: state.token,
          clientId: CLIENT_ID,
          roomCode: activeRoomCode(),
          soloAi: state.playMode === "vsai",
          botKills: state.sessionKills,
          score: state.score,
          color: state.colorKey,
          killedBy: killedBy || "",
          dropPoints: dropPts,
        }),
      });
      const data = await res.json();
      if (data && data.ok) {
        if (data.user) state.user = data.user;
        renderLeaderboard(data.leaderboard);
        updateAccountHUD();
      }
    } catch (_) {}
  }

  // --- Arena Entities (Bombs, AI Bots, Local Loot) ---
  function randomArenaPoint(maxR) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * maxR;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  }

  function syncBombs(now) {
    if (!effectiveBombsEnabled()) {
      state.bombs = [];
      return;
    }
    state.bombs = state.bombs.filter((b) => now < b.expiresAt);
    const desired = 12;
    while (state.bombs.length < desired) {
      const pt = randomArenaPoint(WORLD_RADIUS - 140);
      if (state.alive && Math.hypot(pt.x - state.snake.x, pt.y - state.snake.y) < 220) {
        continue;
      }
      state.bombs.push({
        x: pt.x,
        y: pt.y,
        r: 17,
        expiresAt: now + 22000 + Math.random() * 14000,
      });
    }
  }

  function createBot(index, now) {
    const colors = ["red", "blue", "yellow", "green", "black"];
    const shapes = ["smooth", "dragon", "neon", "diamond", "bone"];
    const pt = randomArenaPoint(WORLD_RADIUS - 280);
    const angle = Math.random() * Math.PI * 2;
    const startScore = 30 + Math.floor(Math.random() * 120);
    const path = [];
    const ptCount = targetSnakeLengthFromScore(startScore);
    for (let i = 0; i < ptCount * 2; i++) {
      path.push({
        x: pt.x - Math.cos(angle) * i * (SEGMENT_SPACING * 0.6),
        y: pt.y - Math.sin(angle) * i * (SEGMENT_SPACING * 0.6),
      });
    }
    return {
      id: `bot_${index}_${Math.random().toString(36).slice(2, 6)}`,
      name: BOT_NAMES[index % BOT_NAMES.length],
      x: pt.x,
      y: pt.y,
      angle,
      targetAngle: angle,
      score: startScore,
      radius: snakeRadiusFromScore(startScore),
      color: colors[index % colors.length],
      shape: shapes[index % shapes.length],
      boosting: false,
      nextThinkAt: now + 300,
      path,
      pts: sampleSpinePoints(path, ptCount, SEGMENT_SPACING),
    };
  }

  function syncBots(now) {
    const isVsAi = state.playMode === "vsai";
    if (!effectiveBotsEnabled()) {
      state.bots = [];
      return;
    }
    const desiredBots = isVsAi ? 14 : 5;
    while (state.bots.length < desiredBots) {
      const bot = createBot(state.bots.length, now);
      // Avoid spawning right on player's head
      if (state.alive && Math.hypot(bot.x - state.snake.x, bot.y - state.snake.y) < 280) {
        bot.x = -state.snake.x * 0.6;
        bot.y = -state.snake.y * 0.6;
      }
      state.bots.push(bot);
    }
  }

  function syncSoloOrbs(now) {
    if (state.playMode !== "vsai") return;
    state.localOrbs = state.localOrbs.filter((o) => !o.expiresAt || now < o.expiresAt);
    let normalCount = 0;
    let xpCount = 0;
    for (const o of state.localOrbs) {
      if (o.v === "xp") xpCount++;
      else if (o.v === 1) normalCount++;
    }
    while (normalCount < 110) {
      const pt = randomArenaPoint(WORLD_RADIUS - 70);
      state.localOrbs.push({
        id: `solo_${Math.random().toString(36).slice(2, 9)}`,
        x: pt.x,
        y: pt.y,
        v: 1,
        c: Math.floor(Math.random() * 7),
      });
      normalCount++;
    }
    while (effectiveDoubleXpEnabled() && xpCount < 3) {
      const pt = randomArenaPoint(WORLD_RADIUS - 140);
      state.localOrbs.push({
        id: `soloxp_${Math.random().toString(36).slice(2, 9)}`,
        x: pt.x,
        y: pt.y,
        v: "xp",
        c: 9,
      });
      xpCount++;
    }
  }

  function spawnLocalLoot(pts, colorKey) {
    const colorIdxMap = { red: 0, blue: 1, yellow: 2, green: 3, black: 4 };
    const cIdx = colorIdxMap[colorKey] ?? 3;
    const step = Math.max(1, Math.floor(pts.length / 16));
    for (let i = 0; i < pts.length; i += step) {
      state.localOrbs.push({
        id: `loc_${Math.random().toString(36).slice(2, 9)}`,
        x: pts[i].x + (Math.random() - 0.5) * 18,
        y: pts[i].y + (Math.random() - 0.5) * 18,
        v: 2,
        c: cIdx,
        expiresAt: performance.now() + 25000,
      });
    }
    if (state.localOrbs.length > 100) {
      state.localOrbs.splice(0, state.localOrbs.length - 100);
    }
  }

  function spawnParticles(wx, wy, color, count = 10) {
    const q = getQualityPreset();
    const scaled = state.qualityKey === "low" ? Math.max(2, Math.ceil(count * 0.45)) : count;
    for (let i = 0; i < scaled; i++) {
      if (state.particles.length >= q.maxParticles) {
        state.particles.shift();
      }
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      state.particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        r: 2.2 + Math.random() * 3,
        color,
      });
    }
  }

  function addAuraTrail(x, y, colorKey, boosted, now, auraColorKey = state.auraColorKey) {
    if (!state.auraEnabled) return;
    const q = getQualityPreset();
    state.auraTrail.push({
      x,
      y,
      createdAt: now,
      duration: 1450,
      colorKey,
      auraColorKey,
      boosted,
      seed: Math.random() * Math.PI * 2,
    });
    if (state.auraTrail.length > q.auraMax) {
      state.auraTrail.splice(0, state.auraTrail.length - q.auraMax);
    }
  }

  function triggerKillToast(victimName) {
    state.sessionKills += 1;
    sfx.kill();
    killToastEl.textContent = `+KILL! ${victimName}`;
    killToastEl.classList.remove("hidden");
    state.killToastUntil = performance.now() + 2600;
    updateAccountHUD();
  }

  // --- Start / Respawn / Death ---
  function spawnPlayerSnake(now) {
    stopSpectating();
    state.lastKillerName = "";
    state.btnBoostHeld = false;
    state.mouseBoost = false;
    btnBoost.classList.remove("boosting");
    const pt = randomArenaPoint(WORLD_RADIUS * 0.55);
    const angle = Math.random() * Math.PI * 2;
    state.score = 0;
    state.sessionKills = 0;
    state.beatBestThisRun = false;
    state.doubleXpUntil = 0;
    state.auraTrail = [];
    state.particles = [];
    state.bots = [];

    if (state.playMode === "vsai") {
      state.remotePlayers.clear();
      state.serverOrbs = [];
      state.localOrbs = [];
      syncSoloOrbs(now);
    }

    const path = [];
    for (let i = 0; i < MIN_SNAKE_POINTS * 2; i++) {
      path.push({
        x: pt.x - Math.cos(angle) * i * (SEGMENT_SPACING * 0.6),
        y: pt.y - Math.sin(angle) * i * (SEGMENT_SPACING * 0.6),
      });
    }

    state.snake = {
      x: pt.x,
      y: pt.y,
      angle,
      targetAngle: angle,
      radius: snakeRadiusFromScore(0),
      path,
      pts: sampleSpinePoints(path, MIN_SNAKE_POINTS, SEGMENT_SPACING),
      boosting: false,
      boostDropAccum: 0,
    };
    state.camera.x = pt.x;
    state.camera.y = pt.y;
    state.camera.yaw = angle;
    state.alive = true;
    state.status = "playing";

    syncBombs(now);
    syncBots(now);
    updateAccountHUD();
    hideOverlay();
    if (state.playMode === "multiplayer") {
      lastMpSyncAt = 0;
      syncMultiplayerArena(now);
    }
  }

  function handlePlayerDeath(reason, detail, killedBy = "") {
    if (!state.alive) return;
    state.alive = false;
    state.spectating = false;
    state.spectateTargetId = null;
    state.lastKillerName = killedBy || "";
    state.btnBoostHeld = false;
    state.mouseBoost = false;
    state.touchDrag.active = false;
    btnBoost.classList.remove("boosting");
    state.status = "gameover";
    state.doubleXpUntil = 0;
    updateDoubleXpUI(performance.now());

    if (reason === "TERKENA BOM!") {
      sfx.bomb();
      spawnParticles(state.snake.x, state.snake.y, "#f97316", 22);
    } else {
      sfx.crash();
      spawnParticles(state.snake.x, state.snake.y, SNAKE_THEMES[state.colorKey].head, 18);
    }

    const dropPts = samplePointsForNetwork(state.snake.pts, 24);
    notifyDeathToServer(killedBy, dropPts);

    gameOverTagEl.textContent = reason;
    finalScoreEl.textContent = String(state.score);
    gameOverDetailEl.textContent = detail;
    newRecordBadge.classList.toggle("hidden", !state.beatBestThisRun);
    showOverlay("gameover");
  }

  function updateDoubleXpUI(now) {
    const remainingMs = state.doubleXpUntil - now;
    if (effectiveDoubleXpEnabled() && remainingMs > 0 && state.alive) {
      doubleXpTextEl.textContent = `2X EXP • ${(remainingMs / 1000).toFixed(1)}s`;
      doubleXpPillEl.classList.remove("hidden");
    } else {
      doubleXpPillEl.classList.add("hidden");
    }
  }

  // --- Simulation Step (60fps smooth) ---
  function updatePlayerSteering() {
    if (state.cameraMode === "pov") {
      // Smooth proportional 3D Chase POV steering
      let turnRate = 0;
      if (state.keys.has("arrowleft") || state.keys.has("a")) turnRate -= 1;
      if (state.keys.has("arrowright") || state.keys.has("d")) turnRate += 1;

      if (turnRate !== 0) {
        state.mouseActive = false;
      } else if (state.touchDrag.active) {
        const dx = state.touchDrag.currX - state.touchDrag.originX;
        if (Math.abs(dx) > 14) {
          const mag = Math.min(1, (Math.abs(dx) - 14) / 116);
          turnRate = Math.sign(dx) * mag;
        }
      } else if (state.mouseActive) {
        const off = state.mouseSteerOffset;
        if (Math.abs(off) > 0.11) {
          const raw = Math.min(1, (Math.abs(off) - 0.11) / 0.89);
          // Smooth curve: gentle micro-steering near center, full turn at edges
          turnRate = Math.sign(off) * raw * (0.45 + 0.55 * raw);
        }
      }

      state.povTurnRate = turnRate;

      const wantsBoost =
        state.keys.has(" ") ||
        state.keys.has("arrowup") ||
        state.keys.has("w") ||
        state.mouseBoost ||
        state.btnBoostHeld;
      state.snake.boosting = wantsBoost && state.score >= 12;
      return;
    }

    // Top-Down 2D steering: vector directly toward target direction
    let kx = 0;
    let ky = 0;
    if (state.keys.has("arrowleft") || state.keys.has("a")) kx -= 1;
    if (state.keys.has("arrowright") || state.keys.has("d")) kx += 1;
    if (state.keys.has("arrowup") || state.keys.has("w")) ky -= 1;
    if (state.keys.has("arrowdown") || state.keys.has("s")) ky += 1;

    if (kx !== 0 || ky !== 0) {
      state.snake.targetAngle = Math.atan2(ky, kx);
      state.mouseActive = false;
    } else if (state.touchDrag.active) {
      const dx = state.touchDrag.currX - state.touchDrag.originX;
      const dy = state.touchDrag.currY - state.touchDrag.originY;
      if (Math.hypot(dx, dy) > 8) {
        state.snake.targetAngle = Math.atan2(dy, dx);
      }
    } else if (state.mouseActive) {
      state.snake.targetAngle = state.mouseTargetAngle;
    }

    const wantsBoost =
      state.keys.has(" ") || state.mouseBoost || state.btnBoostHeld;
    state.snake.boosting = wantsBoost && state.score >= 12;
  }

  function advanceSnakeKinematics(snakeObj, dt, speed, targetCount, spacing, isLocal = false) {
    if (isLocal && state.cameraMode === "pov") {
      snakeObj.angle = normalizeAngle(snakeObj.angle + state.povTurnRate * POV_TURN_SPEED * dt);
      snakeObj.targetAngle = snakeObj.angle;
    } else {
      const maxTurn = TURN_SPEED * dt;
      const diff = normalizeAngle(snakeObj.targetAngle - snakeObj.angle);
      if (Math.abs(diff) <= maxTurn) {
        snakeObj.angle = snakeObj.targetAngle;
      } else {
        snakeObj.angle = normalizeAngle(snakeObj.angle + Math.sign(diff) * maxTurn);
      }
    }

    snakeObj.x += Math.cos(snakeObj.angle) * speed * dt;
    snakeObj.y += Math.sin(snakeObj.angle) * speed * dt;

    snakeObj.path.unshift({ x: snakeObj.x, y: snakeObj.y });
    const maxPathPts = targetCount * 3 + 20;
    if (snakeObj.path.length > maxPathPts) {
      snakeObj.path.length = maxPathPts;
    }

    snakeObj.pts = sampleSpinePoints(snakeObj.path, targetCount, spacing);
  }

  function updateSimulation(dt, now) {
    // 1. Update local player if alive
    if (state.alive) {
      updatePlayerSteering();
      const speed = state.snake.boosting ? BOOST_SPEED : BASE_SPEED;
      const targetLen = targetSnakeLengthFromScore(state.score);
      advanceSnakeKinematics(state.snake, dt, speed, targetLen, SEGMENT_SPACING, true);
      state.snake.radius = snakeRadiusFromScore(state.score);

      // Boost costs tiny mass & leaves glowing trail
      if (state.snake.boosting) {
        state.snake.boostDropAccum += dt;
        if (state.snake.boostDropAccum >= 0.36) {
          state.snake.boostDropAccum = 0;
          if (state.score > 10) {
            state.score = Math.max(10, state.score - 2);
            const tail = state.snake.pts[state.snake.pts.length - 1];
            if (tail) {
              state.localOrbs.push({
                id: `bst_${Math.random().toString(36).slice(2, 8)}`,
                x: tail.x,
                y: tail.y,
                v: 1,
                c: 2,
                expiresAt: now + 12000,
              });
            }
          }
        }
      }

      // Emit Aura Jejak behind tail periodically
      const tailPt = state.snake.pts[state.snake.pts.length - 1];
      if (tailPt && state.auraEnabled && Math.random() < (state.snake.boosting ? 0.65 : 0.34)) {
        addAuraTrail(tailPt.x, tailPt.y, state.colorKey, now < state.doubleXpUntil, now, state.auraColorKey);
      }

      // Smooth camera tracking
      state.camera.x += (state.snake.x - state.camera.x) * Math.min(1, dt * 10);
      state.camera.y += (state.snake.y - state.camera.y) * Math.min(1, dt * 10);
      state.camera.yaw = lerpAngle(state.camera.yaw, state.snake.angle, Math.min(1, dt * 7.2));

      // Eat server orbs & local orbs
      const eatDist = state.snake.radius + 14;
      const mult = effectiveDoubleXpEnabled() && now < state.doubleXpUntil ? 2 : 1;

      for (let i = state.serverOrbs.length - 1; i >= 0; i--) {
        const orb = state.serverOrbs[i];
        if (!effectiveDoubleXpEnabled() && orb.v === "xp") continue;
        if (Math.hypot(orb.x - state.snake.x, orb.y - state.snake.y) <= eatDist) {
          state.serverOrbs.splice(i, 1);
          state.eatenOrbQueue.push(orb.id);
          if (orb.v === "xp") {
            state.doubleXpUntil = now + 10000;
            sfx.powerup();
            spawnParticles(orb.x, orb.y, "#38bdf8", 14);
          } else {
            const gain = (orb.v === 2 ? 12 : 4) * mult;
            state.score += gain;
            if (orb.v === 2) sfx.loot();
            else sfx.eat();
            spawnParticles(orb.x, orb.y, ORB_PALETTE[orb.c % ORB_PALETTE.length], 5);
          }
        }
      }

      for (let i = state.localOrbs.length - 1; i >= 0; i--) {
        const orb = state.localOrbs[i];
        if (orb.expiresAt && now >= orb.expiresAt) {
          state.localOrbs.splice(i, 1);
          continue;
        }
        if (!effectiveDoubleXpEnabled() && orb.v === "xp") continue;
        if (Math.hypot(orb.x - state.snake.x, orb.y - state.snake.y) <= eatDist) {
          state.localOrbs.splice(i, 1);
          if (orb.v === "xp") {
            state.doubleXpUntil = now + 10000;
            sfx.powerup();
            spawnParticles(orb.x, orb.y, "#38bdf8", 14);
          } else {
            const gain = (orb.v === 2 ? 12 : 4) * mult;
            state.score += gain;
            if (orb.v === 2) sfx.loot();
            else sfx.eat();
            spawnParticles(orb.x, orb.y, ORB_PALETTE[orb.c % ORB_PALETTE.length], 6);
          }
        }
      }

      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        state.beatBestThisRun = true;
      }
      updateAccountHUD();

      // Boundary collision
      if (Math.hypot(state.snake.x, state.snake.y) + state.snake.radius >= WORLD_RADIUS) {
        handlePlayerDeath("KELUAR ARENA!", "Kamu menabrak batas luar arena.");
        return;
      }

      // Bomb collision
      if (effectiveBombsEnabled()) {
        for (const bomb of state.bombs) {
          if (Math.hypot(bomb.x - state.snake.x, bomb.y - state.snake.y) < state.snake.radius + bomb.r * 0.72) {
            handlePlayerDeath("TERKENA BOM!", "Kamu menabrak bom hitam berapi!");
            return;
          }
        }
      }

      // Collision against Remote Multiplayer Snakes
      for (const rp of state.remotePlayers.values()) {
        for (let i = 0; i < rp.pts.length; i++) {
          const p = rp.pts[i];
          const hitR = state.snake.radius + (rp.radius || 11) * 0.78;
          if (Math.hypot(p.x - state.snake.x, p.y - state.snake.y) < hitR) {
            handlePlayerDeath("TERKALAHKAN!", `Ditumbangkan oleh ${rp.name}`, rp.name);
            return;
          }
        }
      }

      // Collision against AI Bots
      for (let bIdx = state.bots.length - 1; bIdx >= 0; bIdx--) {
        const bot = state.bots[bIdx];
        for (let i = 0; i < bot.pts.length; i++) {
          const p = bot.pts[i];
          if (Math.hypot(p.x - state.snake.x, p.y - state.snake.y) < state.snake.radius + bot.radius * 0.75) {
            handlePlayerDeath("TERKALAHKAN!", `Menabrak tubuh ${bot.name}`, bot.name);
            return;
          }
        }
      }
    } else if (state.spectating) {
      const target = getSpectateTarget();
      if (target && target.entity) {
        const te = target.entity;
        if (Math.hypot((te.x || 0) - state.camera.x, (te.y || 0) - state.camera.y) > 480) {
          snapCameraToEntity(te);
        } else {
          state.camera.x += ((te.x || 0) - state.camera.x) * Math.min(1, dt * 10);
          state.camera.y += ((te.y || 0) - state.camera.y) * Math.min(1, dt * 10);
          state.camera.yaw = lerpAngle(state.camera.yaw, te.angle || 0, Math.min(1, dt * 7.2));
        }
      }
    }

    // 2. Interpolate Remote Multiplayer Snakes smoothly
    for (const rp of state.remotePlayers.values()) {
      const smooth = Math.min(1, dt * 12);
      rp.x += (rp.targetX - rp.x) * smooth;
      rp.y += (rp.targetY - rp.y) * smooth;
      rp.angle = lerpAngle(rp.angle, rp.targetAngle, smooth);
      if (rp.pts.length === rp.targetPts.length) {
        for (let i = 0; i < rp.pts.length; i++) {
          rp.pts[i].x += (rp.targetPts[i].x - rp.pts[i].x) * smooth;
          rp.pts[i].y += (rp.targetPts[i].y - rp.pts[i].y) * smooth;
        }
      } else {
        rp.pts = rp.targetPts.map((p) => ({ x: p.x, y: p.y }));
      }
    }

    // 3. Simulate AI Bots (if enabled)
    syncBots(now);
    for (let bIdx = state.bots.length - 1; bIdx >= 0; bIdx--) {
      const bot = state.bots[bIdx];
      if (now >= bot.nextThinkAt) {
        bot.nextThinkAt = now + 220 + Math.random() * 240;

        // Avoid arena edge
        const distCenter = Math.hypot(bot.x, bot.y);
        if (distCenter > WORLD_RADIUS - 260) {
          bot.targetAngle = Math.atan2(-bot.y, -bot.x);
          bot.boosting = false;
        } else {
          // Avoid nearby player or bombs
          let threat = null;
          if (state.alive) {
            for (let k = 0; k < state.snake.pts.length; k += 2) {
              const sp = state.snake.pts[k];
              if (Math.hypot(sp.x - bot.x, sp.y - bot.y) < 130) {
                threat = sp;
                break;
              }
            }
          }
          if (!threat && effectiveBombsEnabled()) {
            for (const bm of state.bombs) {
              if (Math.hypot(bm.x - bot.x, bm.y - bot.y) < 110) {
                threat = bm;
                break;
              }
            }
          }

          if (threat) {
            bot.targetAngle = Math.atan2(bot.y - threat.y, bot.x - threat.x);
            bot.boosting = Math.random() < 0.45;
          } else {
            // Seek closest orb
            let bestOrb = null;
            let bestD = 320;
            for (const o of state.serverOrbs) {
              const d = Math.hypot(o.x - bot.x, o.y - bot.y);
              if (d < bestD) {
                bestD = d;
                bestOrb = o;
              }
            }
            if (bestOrb) {
              bot.targetAngle = Math.atan2(bestOrb.y - bot.y, bestOrb.x - bot.x);
            } else {
              bot.targetAngle += (Math.random() - 0.5) * 0.8;
            }
            bot.boosting = false;
          }
        }
      }

      const bSpeed = bot.boosting ? BOOST_SPEED * 0.85 : BASE_SPEED * 0.88;
      const bLen = targetSnakeLengthFromScore(bot.score);
      advanceSnakeKinematics(bot, dt, bSpeed, bLen, SEGMENT_SPACING);
      bot.radius = snakeRadiusFromScore(bot.score);

      // Bot eats local orbs
      for (let i = state.localOrbs.length - 1; i >= 0; i--) {
        if (Math.hypot(state.localOrbs[i].x - bot.x, state.localOrbs[i].y - bot.y) < bot.radius + 12) {
          bot.score += state.localOrbs[i].v === 2 ? 10 : 4;
          state.localOrbs.splice(i, 1);
        }
      }

      // Check if Bot hits player's body -> PLAYER GETS KILL + LOOT!
      let botDied = false;
      let killedByPlayer = false;

      if (Math.hypot(bot.x, bot.y) + bot.radius >= WORLD_RADIUS) {
        botDied = true;
      } else if (effectiveBombsEnabled() && state.bombs.some((bm) => Math.hypot(bm.x - bot.x, bm.y - bot.y) < bot.radius + bm.r * 0.72)) {
        botDied = true;
      } else if (state.alive) {
        for (let i = 0; i < state.snake.pts.length; i++) {
          const sp = state.snake.pts[i];
          if (Math.hypot(sp.x - bot.x, sp.y - bot.y) < bot.radius + state.snake.radius * 0.8) {
            botDied = true;
            killedByPlayer = true;
            break;
          }
        }
      }

      if (botDied) {
        spawnParticles(bot.x, bot.y, SNAKE_THEMES[bot.color].head, 16);
        spawnLocalLoot(bot.pts, bot.color);
        if (killedByPlayer) {
          triggerKillToast(bot.name);
        }
        state.bots.splice(bIdx, 1);
      }
    }

    syncBombs(now);
    if (state.playMode === "vsai") {
      syncSoloOrbs(now);
    }

    // 4. Particles & Toast
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 2.1;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    if (state.killToastUntil && now > state.killToastUntil) {
      state.killToastUntil = 0;
      killToastEl.classList.add("hidden");
    }

    if (state.alive) {
      updateDoubleXpUI(now);
    }

    // 5. Sync multiplayer state with XAMPP PHP (only in multiplayer mode)
    if (state.playMode === "multiplayer") {
      syncMultiplayerArena(now);
    }
  }

  // --- World-Space 3D Rendering ---
  function drawArenaFloor() {
    const arena = ARENA_THEMES[state.arenaKey];
    // Darker danger void outside the circular arena
    ctx.fillStyle = arena.isLight ? "#cbd5e1" : "#04070e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const halfW = canvas.width * 0.5;
    const halfH = canvas.height * 0.5;
    const hexR = 38;
    const hexW = Math.sqrt(3) * hexR;
    const rowStep = 1.5 * hexR;
    const startRow = Math.floor((state.camera.y - halfH - hexR) / rowStep);
    const endRow = Math.ceil((state.camera.y + halfH + hexR) / rowStep);
    const startCol = Math.floor((state.camera.x - halfW - hexW) / hexW);
    const endCol = Math.ceil((state.camera.x + halfW + hexW) / hexW);

    ctx.save();
    ctx.translate(halfW - state.camera.x, halfH - state.camera.y);

    // Arena interior floor fill & hex honeycomb mesh
    ctx.beginPath();
    ctx.arc(0, 0, WORLD_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = arena.bg;
    ctx.fill();

    ctx.save();
    ctx.clip();

    ctx.strokeStyle = arena.grid;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let row = startRow; row <= endRow; row++) {
      const cy = row * rowStep;
      const offsetX = (row & 1) ? hexW * 0.5 : 0;
      for (let col = startCol; col <= endCol; col++) {
        const cx = col * hexW + offsetX;
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI / 3) * k + Math.PI / 6;
          const vx = cx + hexR * Math.cos(ang);
          const vy = cy + hexR * Math.sin(ang);
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
      }
    }
    ctx.stroke();
    ctx.restore();

    // Glowing Red Arena Boundary Ring
    const q = getQualityPreset();
    ctx.strokeStyle = "rgba(239, 68, 68, 0.88)";
    ctx.lineWidth = 8;
    if (q.shadowBlur) {
      ctx.shadowColor = "rgba(239, 68, 68, 0.72)";
      ctx.shadowBlur = Math.round(20 * q.shadowScale);
    }
    ctx.beginPath();
    ctx.arc(0, 0, WORLD_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return {
      r: Math.round((r + m) * 255),
      g: Math.round((g + m) * 255),
      b: Math.round((b + m) * 255),
    };
  }

  function drawAuraTrail(now) {
    if (!state.auraEnabled || state.auraTrail.length === 0) return;
    const arena = ARENA_THEMES[state.arenaKey];
    const q = getQualityPreset();

    for (let i = state.auraTrail.length - 1; i >= 0; i--) {
      const t = state.auraTrail[i];
      const age = now - t.createdAt;
      if (age >= t.duration) {
        state.auraTrail.splice(i, 1);
        continue;
      }

      const life = 1 - age / t.duration;
      const auraChoice = t.auraColorKey || "auto";
      let rgb;
      if (auraChoice === "rainbow") {
        const hue = (t.createdAt * 0.16 + t.seed * 45) % 360;
        rgb = hslToRgb(hue, 0.92, 0.58);
      } else if (auraChoice !== "auto" && AURA_COLORS[auraChoice]) {
        rgb = hexToRgb(AURA_COLORS[auraChoice]);
      } else if (t.boosted) {
        rgb = { r: 56, g: 189, b: 248 };
      } else {
        const theme = SNAKE_THEMES[t.colorKey] || SNAKE_THEMES.green;
        const baseHex = t.colorKey === "black" ? "#94a3b8" : theme.bodyStart;
        rgb = hexToRgb(baseHex);
      }

      const radius = 17 + (1 - life) * 11;
      const maxAlpha = (arena.isLight ? 0.38 : 0.48) * life * life;

      if (q.auraUseGradient) {
        const grad = ctx.createRadialGradient(t.x, t.y, 1, t.x, t.y, radius);
        grad.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${maxAlpha})`);
        grad.addColorStop(0.58, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${maxAlpha * 0.42})`);
        grad.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)`);
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${maxAlpha * 0.58})`;
      }
      ctx.beginPath();
      ctx.arc(t.x, t.y, radius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glowing mote inside aura puff
      if (q.shadowBlur && life > 0.25) {
        const mx = t.x + Math.cos(t.seed + age * 0.004) * 5 * (1 - life);
        const my = t.y + Math.sin(t.seed + age * 0.004) * 5 * (1 - life);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.42 * life})`;
        ctx.beginPath();
        ctx.arc(mx, my, 1.5 * life, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawOrbsList(orbs, now, viewBounds) {
    const q = getQualityPreset();
    for (const orb of orbs) {
      if (
        orb.x < viewBounds.minX ||
        orb.x > viewBounds.maxX ||
        orb.y < viewBounds.minY ||
        orb.y > viewBounds.maxY
      ) {
        continue;
      }

      if (orb.v === "xp") {
        if (!effectiveDoubleXpEnabled()) continue;
        const pulse = 1 + Math.sin(now * 0.009) * 0.1;
        const outerR = 13.5 * pulse;
        const innerR = outerR * 0.54;
        const rot = Math.sin(now * 0.0022) * 0.28;

        ctx.save();
        ctx.translate(orb.x, orb.y);
        ctx.rotate(rot);
        if (q.shadowBlur) {
          ctx.shadowColor = "rgba(56, 189, 248, 0.95)";
          ctx.shadowBlur = Math.round(14 * q.shadowScale);
        }
        const grad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
        grad.addColorStop(0, "#7dd3fc");
        grad.addColorStop(0.5, "#0ea5e9");
        grad.addColorStop(1, "#1d4ed8");
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const ang = (i * Math.PI) / 6 - Math.PI / 2;
          const r = i % 2 === 0 ? outerR : innerR;
          if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.rotate(-rot);
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 9.5px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("2x", 0, 0.5);
        ctx.restore();
        continue;
      }

      const color = ORB_PALETTE[(orb.c || 0) % ORB_PALETTE.length];
      const baseR = orb.v === 2 ? 9.5 : 5.6;
      const pulse = 1 + Math.sin(now * 0.006 + orb.x * 0.05) * 0.12;
      const r = baseR * pulse;

      ctx.save();
      if (q.shadowBlur) {
        ctx.shadowColor = color;
        ctx.shadowBlur = Math.round((orb.v === 2 ? 14 : 8) * q.shadowScale);
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.beginPath();
      ctx.arc(orb.x - r * 0.28, orb.y - r * 0.28, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBombs(now, viewBounds) {
    if (!effectiveBombsEnabled()) return;
    const arena = ARENA_THEMES[state.arenaKey];
    const q = getQualityPreset();

    state.bombs.forEach((bomb, idx) => {
      if (
        bomb.x < viewBounds.minX ||
        bomb.x > viewBounds.maxX ||
        bomb.y < viewBounds.minY ||
        bomb.y > viewBounds.maxY
      ) {
        return;
      }

      const cx = bomb.x;
      const cy = bomb.y;
      const r = 12;
      const dangerPulse = 0.5 + 0.5 * Math.sin(now * 0.012 + idx);

      ctx.save();
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.22 + dangerPulse * 0.28})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
      ctx.stroke();

      const bodyGrad = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.34, 1, cx, cy, r);
      bodyGrad.addColorStop(0, "#3f3f46");
      bodyGrad.addColorStop(0.35, "#111827");
      bodyGrad.addColorStop(1, "#000000");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = arena.isLight ? "rgba(15,23,42,0.85)" : "rgba(148,163,184,0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.34, cy - r * 0.34, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2);
      ctx.fill();

      // Fuse + Sparks
      ctx.fillStyle = "#27272a";
      ctx.fillRect(cx - 2.5, cy - r - 2.5, 5, 3.2);

      const tipX = cx + 7.5;
      const tipY = cy - r - 5.5;
      ctx.strokeStyle = "#a1a1aa";
      ctx.lineWidth = 1.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, cy - r - 2);
      ctx.quadraticCurveTo(cx + 4, cy - r - 7, tipX, tipY);
      ctx.stroke();

      if (q.shadowBlur) {
        ctx.shadowColor = "#f97316";
        ctx.shadowBlur = Math.round(12 * q.shadowScale);
      }
      const sparkCount = state.qualityKey === "low" ? 3 : 5;
      for (let s = 0; s < sparkCount; s++) {
        const sparkPhase = (now * 0.008 + s * 0.2 + idx * 0.13) % 1;
        const ang = -Math.PI * 0.85 + s * 0.62 + Math.sin(now * 0.02 + s) * 0.25;
        const dist = 2.5 + sparkPhase * 7.5;
        const sx = tipX + Math.cos(ang) * dist;
        const sy = tipY + Math.sin(ang) * dist;
        const alpha = 1 - sparkPhase;
        ctx.fillStyle = sparkPhase < 0.4 ? `rgba(254,240,138,${alpha})` : `rgba(249,115,22,${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.6 * (1 - sparkPhase * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = dangerPulse > 0.5 ? "#fef08a" : "#fb923c";
      ctx.beginPath();
      ctx.arc(tipX, tipY, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // --- 3D Slither Snake Renderer (Shared for Player, Remote Friends, and Bots) ---
  function strokeSlitherPass(pts, baseRadius, opts) {
    const {
      offsetX = 0,
      offsetY = 0,
      scaleWidth = 1,
      extraWidth = 0,
      colorFn,
      shadowColor = null,
      shadowBlur = 0,
    } = opts;
    const len = pts.length;
    if (len < 2) return;

    const q = getQualityPreset();
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (shadowColor && q.shadowBlur) {
      ctx.shadowColor = shadowColor;
      ctx.shadowBlur = Math.round(shadowBlur * q.shadowScale);
    }

    for (let i = len - 2; i >= 0; i--) {
      const a = pts[i];
      const b = pts[i + 1];
      const progress = i / (len - 1);
      const taper = 1 - progress * 0.48;
      const r = baseRadius * taper;

      ctx.strokeStyle = colorFn(progress, r);
      ctx.lineWidth = Math.max(2, r * 2 * scaleWidth + extraWidth);
      ctx.beginPath();
      ctx.moveTo(a.x + offsetX, a.y + offsetY);
      ctx.lineTo(b.x + offsetX, b.y + offsetY);
      ctx.stroke();
    }
    ctx.restore();
  }

  function traceHeadPath(half, shape) {
    ctx.beginPath();
    if (shape === "dragon") {
      // Aggressive armored dragon head with flared cheek plates & horned snout
      ctx.moveTo(-half * 0.92, -half * 0.56);
      ctx.lineTo(-half * 0.42, -half * 1.12);
      ctx.lineTo(half * 0.16, -half * 0.94);
      ctx.lineTo(half * 0.55, -half * 0.56);
      ctx.lineTo(half * 1.22, -half * 0.18);
      ctx.lineTo(half * 1.32, 0);
      ctx.lineTo(half * 1.22, half * 0.18);
      ctx.lineTo(half * 0.55, half * 0.56);
      ctx.lineTo(half * 0.16, half * 0.94);
      ctx.lineTo(-half * 0.42, half * 1.12);
      ctx.lineTo(-half * 0.92, half * 0.56);
      ctx.quadraticCurveTo(-half * 1.06, 0, -half * 0.92, -half * 0.56);
      ctx.closePath();
    } else if (shape === "neon") {
      // Fierce Predator-Mech Robotic head with armored cheeks & front pincer mandibles
      ctx.moveTo(-half * 0.94, -half * 0.54);
      ctx.lineTo(-half * 0.56, -half * 1.04);
      ctx.lineTo(half * 0.24, -half * 0.96);
      ctx.lineTo(half * 0.68, -half * 0.54);
      ctx.lineTo(half * 1.24, -half * 0.36);
      ctx.lineTo(half * 0.96, -half * 0.14);
      ctx.lineTo(half * 0.96, half * 0.14);
      ctx.lineTo(half * 1.24, half * 0.36);
      ctx.lineTo(half * 0.68, half * 0.54);
      ctx.lineTo(half * 0.24, half * 0.96);
      ctx.lineTo(-half * 0.56, half * 1.04);
      ctx.lineTo(-half * 0.94, half * 0.54);
      ctx.closePath();
    } else if (shape === "bone") {
      // Anatomical 3D Serpent Skull with zygomatic cheekbones & tapered bony snout
      ctx.moveTo(-half * 0.88, -half * 0.46);
      ctx.quadraticCurveTo(-half * 0.62, -half * 0.96, -half * 0.18, -half * 0.98);
      ctx.quadraticCurveTo(half * 0.16, -half * 0.94, half * 0.32, -half * 0.62);
      ctx.quadraticCurveTo(half * 0.62, -half * 0.48, half * 1.04, -half * 0.24);
      ctx.quadraticCurveTo(half * 1.16, 0, half * 1.04, half * 0.24);
      ctx.quadraticCurveTo(half * 0.62, half * 0.48, half * 0.32, half * 0.62);
      ctx.quadraticCurveTo(half * 0.16, half * 0.94, -half * 0.18, half * 0.98);
      ctx.quadraticCurveTo(-half * 0.62, half * 0.96, -half * 0.88, half * 0.46);
      ctx.quadraticCurveTo(-half * 1.02, 0, -half * 0.88, -half * 0.46);
      ctx.closePath();
    } else if (shape === "diamond") {
      // Chiseled crystalline prism diamond head
      ctx.moveTo(-half * 0.95, 0);
      ctx.lineTo(-half * 0.38, -half * 0.96);
      ctx.lineTo(half * 0.32, -half * 0.86);
      ctx.lineTo(half * 1.26, 0);
      ctx.lineTo(half * 0.32, half * 0.86);
      ctx.lineTo(-half * 0.38, half * 0.96);
      ctx.closePath();
    } else {
      // Smooth sculpted 3D viper head
      ctx.moveTo(-half * 0.84, -half * 0.68);
      ctx.bezierCurveTo(-half * 0.22, -half * 1.06, half * 0.38, -half * 0.82, half * 0.96, -half * 0.34);
      ctx.quadraticCurveTo(half * 1.18, 0, half * 0.96, half * 0.34);
      ctx.bezierCurveTo(half * 0.38, half * 0.82, -half * 0.22, half * 1.06, -half * 0.84, half * 0.68);
      ctx.quadraticCurveTo(-half * 1.02, 0, -half * 0.84, -half * 0.68);
      ctx.closePath();
    }
  }

  function drawSculptedSnakeHead(half, shape, theme, arena, now, colorKey) {
    const isBlack = colorKey === "black";

    // Animated forked tongue
    const cycleMs = 1100;
    const phase = (now % cycleMs) / cycleMs;
    if (phase < 0.72) {
      const extend = phase < 0.2 ? phase / 0.2 : phase > 0.52 ? Math.max(0, 1 - (phase - 0.52) / 0.2) : 1;
      const wiggle = Math.sin(now * 0.032) * 2.2 * extend;
      const startX = half * 0.92;
      const tipX = startX + 10 * extend;
      ctx.save();
      ctx.strokeStyle = colorKey === "red" ? "#fda4af" : "#f43f5e";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(startX, 0);
      ctx.quadraticCurveTo(startX + 5 * extend, wiggle * 0.45, tipX, wiggle);
      ctx.stroke();
      if (extend > 0.25) {
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tipX, wiggle);
        ctx.lineTo(tipX + 4.5 * extend, wiggle - 3 * extend);
        ctx.moveTo(tipX, wiggle);
        ctx.lineTo(tipX + 4.5 * extend, wiggle + 3 * extend);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (shape === "dragon") {
      [-1, 1].forEach((side) => {
        const hornGrad = ctx.createLinearGradient(-half * 0.2, 0, -half * 1.45, side * half * 1.25);
        hornGrad.addColorStop(0, lerpColor(theme.bodyEnd, "#020617", 0.3));
        hornGrad.addColorStop(0.55, isBlack ? "#cbd5e1" : theme.stroke);
        hornGrad.addColorStop(1, "#ffffff");

        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath();
        ctx.moveTo(-half * 0.16, side * half * 0.78 + 2.2);
        ctx.quadraticCurveTo(-half * 0.92, side * half * 1.38 + 2.2, -half * 1.44, side * half * 1.15 + 2.2);
        ctx.quadraticCurveTo(-half * 0.85, side * half * 0.85 + 2.2, -half * 0.56, side * half * 0.45 + 2.2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = hornGrad;
        ctx.beginPath();
        ctx.moveTo(-half * 0.18, side * half * 0.76);
        ctx.quadraticCurveTo(-half * 0.94, side * half * 1.36, -half * 1.46, side * half * 1.12);
        ctx.quadraticCurveTo(-half * 0.86, side * half * 0.82, -half * 0.58, side * half * 0.44);
        ctx.closePath();
        ctx.fill();
      });
    } else if (shape === "neon") {
      [-1, 1].forEach((side) => {
        ctx.fillStyle = "#64748b";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-half * 0.35, side * half * 0.84);
        ctx.lineTo(-half * 1.32, side * half * 1.18);
        ctx.lineTo(-half * 0.78, side * half * 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (shape === "bone") {
      [-1, 1].forEach((side) => {
        ctx.fillStyle = "#f8fafc";
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(half * 0.82, side * half * 0.22);
        ctx.lineTo(half * 1.32, side * half * 0.29);
        ctx.lineTo(half * 0.92, side * half * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }

    const headGrad = ctx.createRadialGradient(-half * 0.2, -half * 0.35, half * 0.15, 0, 0, half * 1.35);
    if (shape === "bone") {
      headGrad.addColorStop(0, "#ffffff");
      headGrad.addColorStop(0.58, isBlack ? "#cbd5e1" : lerpColor("#e2e8f0", theme.head, 0.28));
      headGrad.addColorStop(1, isBlack ? "#475569" : lerpColor("#64748b", theme.bodyEnd, 0.45));
    } else if (isBlack) {
      headGrad.addColorStop(0, "#475569");
      headGrad.addColorStop(0.45, "#1e293b");
      headGrad.addColorStop(1, "#020617");
    } else if (shape === "neon") {
      headGrad.addColorStop(0, lerpColor(theme.head, "#ffffff", 0.25));
      headGrad.addColorStop(0.55, lerpColor(theme.bodyStart, "#334155", 0.22));
      headGrad.addColorStop(1, lerpColor(theme.bodyEnd, "#090d16", 0.45));
    } else {
      headGrad.addColorStop(0, lerpColor(theme.head, "#ffffff", 0.3));
      headGrad.addColorStop(0.55, theme.head);
      headGrad.addColorStop(1, lerpColor(theme.bodyEnd, "#020617", 0.38));
    }

    ctx.fillStyle = headGrad;
    traceHeadPath(half, shape);
    ctx.fill();

    ctx.strokeStyle =
      shape === "bone"
        ? "#475569"
        : shape === "neon"
          ? "#94a3b8"
          : isBlack
            ? theme.stroke
            : arena.isLight
              ? "rgba(15,23,42,0.42)"
              : "rgba(255,255,255,0.36)";
    ctx.lineWidth = shape === "neon" || isBlack || shape === "bone" ? 1.4 : 1.15;
    ctx.stroke();

    if (shape === "dragon") {
      ctx.fillStyle = isBlack ? "rgba(226,232,240,0.4)" : "rgba(255,255,255,0.34)";
      ctx.beginPath();
      ctx.moveTo(half * 0.95, 0);
      ctx.lineTo(half * 0.18, -half * 0.22);
      ctx.lineTo(-half * 0.65, 0);
      ctx.lineTo(half * 0.18, half * 0.22);
      ctx.closePath();
      ctx.fill();

      [-1, 1].forEach((side) => {
        const ey = side * half * 0.44;
        const ex = half * 0.2;
        ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
        ctx.beginPath();
        ctx.moveTo(ex + 5.2, ey - side * 0.6);
        ctx.lineTo(ex - 4.4, ey - side * 2.8);
        ctx.lineTo(ex - 3.6, ey + side * 2.4);
        ctx.closePath();
        ctx.fill();

        const dEye = ctx.createRadialGradient(ex, ey, 0.3, ex, ey, 3.6);
        dEye.addColorStop(0, "#ffffff");
        dEye.addColorStop(0.45, "#fde047");
        dEye.addColorStop(1, "#ea580c");
        ctx.fillStyle = dEye;
        ctx.beginPath();
        ctx.ellipse(ex + 0.4, ey, 3.4, 2.0, side * -0.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#1c0d02";
        ctx.beginPath();
        ctx.ellipse(ex + 0.8, ey, 0.75, 1.9, side * 0.2, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
      ctx.beginPath();
      ctx.arc(half * 0.98, -half * 0.14, 1.3, 0, Math.PI * 2);
      ctx.arc(half * 0.98, half * 0.14, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === "neon") {
      ctx.fillStyle = "rgba(2, 6, 23, 0.52)";
      ctx.beginPath();
      ctx.moveTo(half * 0.88, 0);
      ctx.lineTo(half * 0.15, -half * 0.32);
      ctx.lineTo(-half * 0.68, -half * 0.22);
      ctx.lineTo(-half * 0.68, half * 0.22);
      ctx.lineTo(half * 0.15, half * 0.32);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(-half * 0.55, -half * 0.08, half * 0.95, half * 0.16);
      ctx.fillStyle = "#e2e8f0";
      [-half * 0.42, 0, half * 0.3].forEach((rx) => {
        ctx.beginPath();
        ctx.arc(rx, 0, 1.0, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.strokeStyle = "#020617";
      ctx.lineWidth = 1.6;
      [-0.12, 0, 0.12].forEach((offset) => {
        ctx.beginPath();
        ctx.moveTo(half * 0.72, half * offset);
        ctx.lineTo(half * 0.98, half * offset);
        ctx.stroke();
      });

      [-1, 1].forEach((side) => {
        const ex = half * 0.26;
        const ey = side * half * 0.58;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(side * -0.45);

        ctx.fillStyle = "#020617";
        ctx.beginPath();
        ctx.moveTo(-4.8, -2.6);
        ctx.lineTo(4.8, -1.5);
        ctx.lineTo(4.0, 2.4);
        ctx.lineTo(-4.0, 2.2);
        ctx.closePath();
        ctx.fill();

        ctx.shadowColor = "#ef4444";
        ctx.shadowBlur = 7;
        const rEye = ctx.createLinearGradient(-3.6, 0, 3.6, 0);
        rEye.addColorStop(0, "#dc2626");
        rEye.addColorStop(0.55, "#ef4444");
        rEye.addColorStop(1, "#fef08a");
        ctx.fillStyle = rEye;
        ctx.beginPath();
        ctx.moveTo(-3.6, -1.4);
        ctx.lineTo(3.8, -0.6);
        ctx.lineTo(3.1, 1.4);
        ctx.lineTo(-3.0, 1.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    } else if (shape === "bone") {
      ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-half * 0.68, 0);
      ctx.lineTo(-half * 0.22, 0);
      ctx.lineTo(half * 0.05, -half * 0.14);
      ctx.moveTo(-half * 0.22, 0);
      ctx.lineTo(half * 0.1, half * 0.16);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
      ctx.beginPath();
      ctx.ellipse(-half * 0.24, -half * 0.22, half * 0.32, half * 0.14, -0.2, 0, Math.PI * 2);
      ctx.fill();

      [-1, 1].forEach((side) => {
        const ex = half * 0.12;
        const ey = side * half * 0.52;
        ctx.fillStyle = "#090d16";
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 4.1, 3.0, side * -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.shadowColor = isBlack ? "#38bdf8" : theme.head;
        ctx.shadowBlur = 6;
        ctx.fillStyle = isBlack ? "#7dd3fc" : theme.head;
        ctx.beginPath();
        ctx.arc(ex + 0.5, ey, 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex + 0.5, ey, 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.fillStyle = "#090d16";
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.ellipse(half * 0.78, side * half * 0.15, 2.0, 1.1, side * 0.25, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (shape === "diamond") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
      ctx.beginPath();
      ctx.moveTo(-half * 0.95, 0);
      ctx.lineTo(-half * 0.38, -half * 0.96);
      ctx.lineTo(half * 0.32, -half * 0.86);
      ctx.lineTo(half * 0.12, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
      ctx.beginPath();
      ctx.moveTo(half * 0.32, -half * 0.86);
      ctx.lineTo(half * 1.26, 0);
      ctx.lineTo(half * 0.12, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(2, 6, 23, 0.28)";
      ctx.beginPath();
      ctx.moveTo(-half * 0.95, 0);
      ctx.lineTo(half * 0.12, 0);
      ctx.lineTo(half * 1.26, 0);
      ctx.lineTo(half * 0.32, half * 0.86);
      ctx.lineTo(-half * 0.38, half * 0.96);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = isBlack ? "rgba(226, 232, 240, 0.55)" : "rgba(255, 255, 255, 0.52)";
      ctx.beginPath();
      ctx.moveTo(half * 0.56, 0);
      ctx.lineTo(0, -half * 0.32);
      ctx.lineTo(-half * 0.42, 0);
      ctx.lineTo(0, half * 0.32);
      ctx.closePath();
      ctx.fill();

      [-1, 1].forEach((side) => {
        const ey = side * half * 0.46;
        const ex = half * 0.22;
        ctx.save();
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 6;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(ex + 3.8, ey);
        ctx.lineTo(ex, ey - 2.3);
        ctx.lineTo(ex - 3.0, ey);
        ctx.lineTo(ex, ey + 2.3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = theme.pupilColor;
        ctx.beginPath();
        ctx.arc(ex + 0.6, ey, 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.ellipse(-half * 0.06, -half * 0.15, half * 0.5, half * 0.2, -0.08, 0, Math.PI * 2);
      ctx.fill();

      const eyeX = half * 0.14;
      const eyeY = half * 0.48;
      [-eyeY, eyeY].forEach((ey) => {
        const eyeGrad = ctx.createRadialGradient(eyeX - 0.8, ey - 0.8, 0.4, eyeX, ey, 3.8);
        eyeGrad.addColorStop(0, "#ffffff");
        eyeGrad.addColorStop(0.75, theme.eyeColor);
        eyeGrad.addColorStop(1, "#94a3b8");
        ctx.fillStyle = eyeGrad;
        ctx.beginPath();
        ctx.ellipse(eyeX, ey, 3.6, 2.7, ey < 0 ? -0.25 : 0.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = theme.pupilColor;
        ctx.beginPath();
        ctx.ellipse(eyeX + 0.9, ey, 1.2, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255,255,255,0.94)";
        ctx.beginPath();
        ctx.arc(eyeX + 0.5, ey - 0.9, 0.85, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = isBlack ? "rgba(226,232,240,0.45)" : "rgba(2,6,23,0.45)";
      ctx.beginPath();
      ctx.arc(half * 0.82, -half * 0.14, 1.05, 0, Math.PI * 2);
      ctx.arc(half * 0.82, half * 0.14, 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw3DSlitherSnake(entity, now, isLocal = false) {
    const rawPts = entity.pts;
    if (!rawPts || rawPts.length < 2) return;
    const q = getQualityPreset();
    const pts = downsampleRenderPts(rawPts, q.maxRenderPoints);

    const theme = SNAKE_THEMES[entity.color] || SNAKE_THEMES.green;
    const arena = ARENA_THEMES[state.arenaKey];
    const shape = entity.shape || "smooth";
    const baseRadius = entity.radius || 11;
    const isBlack = entity.color === "black";

    // Pass 0: 3D Ground Contact Drop Shadow
    strokeSlitherPass(pts, baseRadius, {
      offsetX: 3.2,
      offsetY: 5.5,
      scaleWidth: 1,
      extraWidth: 2,
      colorFn: () => (arena.isLight ? "rgba(15, 23, 42, 0.22)" : "rgba(0, 0, 0, 0.42)"),
    });

    // Pass 1: 3D Under-Belly / Exo-Chassis / Boost Aura
    strokeSlitherPass(pts, baseRadius, {
      scaleWidth: shape === "bone" ? 0.82 : 1,
      extraWidth: entity.boosting ? 3.8 : shape === "neon" ? 3.2 : 2.4,
      colorFn: (p) => {
        if (entity.boosting) return theme.stroke;
        if (isBlack) return theme.stroke;
        if (shape === "bone") return lerpColor(theme.bodyEnd, "#020617", 0.35 + p * 0.15);
        if (shape === "neon") return lerpColor(theme.bodyEnd, "#090d16", 0.45);
        return lerpColor(theme.bodyEnd, "#020617", 0.36 + p * 0.14);
      },
      shadowColor: entity.boosting ? theme.uiGlow : null,
      shadowBlur: entity.boosting ? 18 : 0,
    });

    // Pass 2: 3D Cylindrical Core Volume (vivid chosen color across body)
    strokeSlitherPass(pts, baseRadius, {
      offsetX: -1.0,
      offsetY: -1.2,
      scaleWidth: shape === "bone" ? 0.62 : 0.88,
      colorFn: (p) => {
        if (shape === "neon") {
          return isBlack
            ? lerpColor("#475569", "#0f172a", p)
            : lerpColor(theme.bodyStart, theme.bodyEnd, p * 0.85);
        }
        return lerpColor(theme.bodyStart, theme.bodyEnd, p);
      },
    });

    // Pass 3: 3D Upper-Left Lit Ridge
    strokeSlitherPass(pts, baseRadius, {
      offsetX: -2.0,
      offsetY: -2.4,
      scaleWidth: shape === "bone" ? 0.28 : 0.54,
      colorFn: (p) => {
        if (shape === "bone") return lerpColor("#ffffff", theme.stroke, 0.28 + p * 0.25);
        if (isBlack) return lerpColor("#475569", "#1e293b", p);
        if (shape === "neon") return lerpColor(theme.head, "#e2e8f0", 0.32 * (1 - p * 0.4));
        return lerpColor(theme.head, "#ffffff", 0.24 * (1 - p * 0.5));
      },
    });

    // Pass 4: Shape-specific 3D surface detail
    if (shape === "smooth") {
      strokeSlitherPass(pts, baseRadius, {
        offsetX: -2.4,
        offsetY: -3.0,
        scaleWidth: 0.22,
        colorFn: (p) => `rgba(255, 255, 255, ${0.34 * (1 - p * 0.45)})`,
      });
    } else if (shape === "neon") {
      // Fierce Robotic Exo-Armor Blades, Colored Metallic Armor Plates & Reactor Core Dots
      for (let i = 2; i < pts.length - 1; i += 2) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const ang = Math.atan2(prev.y - curr.y, prev.x - curr.x);
        const taper = 1 - (i / pts.length) * 0.46;
        const r = baseRadius * taper;
        ctx.save();
        ctx.translate(curr.x - 0.5, curr.y - 0.8);
        ctx.rotate(ang);

        // Swept steel shoulder blades tinted by snake color
        ctx.fillStyle = isBlack ? "#475569" : lerpColor(theme.bodyEnd, "#1e293b", 0.35);
        ctx.beginPath();
        ctx.moveTo(r * 0.2, -r * 0.55);
        ctx.lineTo(-r * 0.68, -r * 1.12);
        ctx.lineTo(-r * 0.45, -r * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(r * 0.2, r * 0.55);
        ctx.lineTo(-r * 0.68, r * 1.12);
        ctx.lineTo(-r * 0.45, r * 0.35);
        ctx.closePath();
        ctx.fill();

        // Dark mech joint collar
        ctx.fillStyle = "#090d16";
        drawRoundedRect(-r * 0.42, -r * 0.68, r * 0.84, r * 1.36, 2);
        ctx.fill();

        // Metallic dorsal plate matching chosen theme color
        ctx.fillStyle = isBlack ? "#64748b" : lerpColor(theme.head, "#cbd5e1", 0.32);
        drawRoundedRect(-r * 0.28, -r * 0.52, r * 0.56, r * 1.04, 1.5);
        ctx.fill();

        // Menacing reactor core dot
        ctx.fillStyle = i % 4 === 0 ? "#ef4444" : "#fef08a";
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(1.1, 1.5 * taper), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (shape === "bone") {
      // 3D Sculpted Snake Ribcage & Ivory Vertebrae
      for (let i = 1; i < pts.length - 1; i += 2) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const ang = Math.atan2(prev.y - curr.y, prev.x - curr.x);
        const taper = 1 - (i / pts.length) * 0.48;
        const r = baseRadius * taper;
        ctx.save();
        ctx.translate(curr.x - 0.5, curr.y - 0.8);
        ctx.rotate(ang);

        // Curved left & right 3D ribs
        [-1, 1].forEach((side) => {
          ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
          ctx.lineWidth = Math.max(2.2, 3.4 * taper);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(0, side * r * 0.2 + 1.2);
          ctx.quadraticCurveTo(-r * 0.15, side * r * 0.95 + 1.2, -r * 0.62, side * r * 1.02 + 1.2);
          ctx.stroke();

          ctx.strokeStyle = "#f1f5f9";
          ctx.lineWidth = Math.max(1.6, 2.5 * taper);
          ctx.beginPath();
          ctx.moveTo(0, side * r * 0.18);
          ctx.quadraticCurveTo(-r * 0.15, side * r * 0.92, -r * 0.62, side * r * 0.98);
          ctx.stroke();
        });

        // Ivory vertebra joint knot
        ctx.fillStyle = "#e2e8f0";
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(2.4, r * 0.42), Math.max(2.0, r * 0.34), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-r * 0.1, -r * 0.08, Math.max(0.9, r * 0.14), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (shape === "dragon") {
      for (let i = 2; i < pts.length - 1; i += 2) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const ang = Math.atan2(prev.y - curr.y, prev.x - curr.x);
        const scale = (baseRadius / 11) * (1 - (i / pts.length) * 0.45);
        ctx.save();
        ctx.translate(curr.x - 0.6, curr.y - 0.8);
        ctx.rotate(ang);
        ctx.fillStyle = isBlack ? "#e2e8f0" : lerpColor(theme.head, "#ffffff", 0.45);
        ctx.beginPath();
        ctx.moveTo(6 * scale, 0);
        ctx.lineTo(-4 * scale, -7.2 * scale);
        ctx.lineTo(-1 * scale, 0);
        ctx.lineTo(-4 * scale, 7.2 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (shape === "diamond") {
      for (let i = 1; i < pts.length - 1; i += 2) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const ang = Math.atan2(prev.y - curr.y, prev.x - curr.x);
        const r = baseRadius * (1 - (i / pts.length) * 0.45) * 0.62;
        ctx.save();
        ctx.translate(curr.x - 0.8, curr.y - 1.0);
        ctx.rotate(ang);
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.beginPath();
        ctx.moveTo(r * 1.1, 0);
        ctx.lineTo(0, -r * 0.82);
        ctx.lineTo(-r * 1.1, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(2,6,23,0.34)";
        ctx.beginPath();
        ctx.moveTo(r * 1.1, 0);
        ctx.lineTo(-r * 1.1, 0);
        ctx.lineTo(0, r * 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 3D Sculpted Head
    const hx = pts[0].x;
    const hy = pts[0].y;
    const half = baseRadius * 1.24;

    ctx.save();
    ctx.translate(hx + 3.2, hy + 5.4);
    ctx.rotate(entity.angle);
    ctx.fillStyle = arena.isLight ? "rgba(15, 23, 42, 0.24)" : "rgba(0, 0, 0, 0.46)";
    traceHeadPath(half * 1.03, shape);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(hx - 0.8, hy - 1.0);
    ctx.rotate(entity.angle);
    drawSculptedSnakeHead(half, shape, theme, arena, now, entity.color);
    ctx.restore();

    // Floating King Crown (Host) & Name Tag above head
    const showHostCrown =
      Boolean(entity.isHost) ||
      (state.playMode === "multiplayer" &&
        state.roomType === "custom" &&
        Boolean(state.roomOwner) &&
        Boolean(entity.name) &&
        entity.name.toLowerCase() === state.roomOwner.toLowerCase());

    if (entity.name) {
      const tagY = hy - baseRadius - 12;
      ctx.save();
      ctx.font = isLocal ? "700 11px system-ui, sans-serif" : "600 10.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = arena.isLight ? "rgba(15,23,42,0.85)" : "rgba(248,250,252,0.9)";
      ctx.shadowColor = arena.isLight ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 4;
      ctx.fillText(entity.name, hx, tagY);
      ctx.restore();

      if (showHostCrown) {
        const crownY = tagY - 19;
        ctx.save();
        ctx.translate(hx, crownY);
        ctx.shadowColor = "rgba(250, 204, 21, 0.72)";
        ctx.shadowBlur = 8;

        const crownGrad = ctx.createLinearGradient(-9, -7, 9, 6);
        crownGrad.addColorStop(0, "#fef08a");
        crownGrad.addColorStop(0.5, "#facc15");
        crownGrad.addColorStop(1, "#ca8a04");

        // Crown body (3 regal peaks)
        ctx.beginPath();
        ctx.moveTo(-9, 5);
        ctx.lineTo(-10.5, -5.5);
        ctx.lineTo(-4.5, -0.5);
        ctx.lineTo(0, -8);
        ctx.lineTo(4.5, -0.5);
        ctx.lineTo(10.5, -5.5);
        ctx.lineTo(9, 5);
        ctx.closePath();
        ctx.fillStyle = crownGrad;
        ctx.fill();
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = "#854d0e";
        ctx.stroke();

        // Crown base band
        ctx.fillStyle = "#eab308";
        ctx.fillRect(-9, 5, 18, 2.6);
        ctx.strokeRect(-9, 5, 18, 2.6);

        // Crown jewels on the 3 peaks
        ctx.shadowBlur = 0;
        [
          { x: -10.5, y: -5.8, c: "#38bdf8" },
          { x: 0, y: -8.2, c: "#f43f5e" },
          { x: 10.5, y: -5.8, c: "#38bdf8" },
        ].forEach((j) => {
          ctx.beginPath();
          ctx.arc(j.x, j.y, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = j.c;
          ctx.fill();
        });

        ctx.restore();
      }
    }
  }

  function drawParticlesWorld() {
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawMinimapAndHudOverlay() {
    const mapR = 44;
    const mx = canvas.width - mapR - 14;
    const my = canvas.height - mapR - 14;
    const scale = mapR / WORLD_RADIUS;

    ctx.save();
    ctx.fillStyle = "rgba(9, 13, 22, 0.72)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(mx, my, mapR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bots on minimap
    state.bots.forEach((b) => {
      ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
      ctx.beginPath();
      ctx.arc(mx + b.x * scale, my + b.y * scale, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Real multiplayer players on minimap
    for (const rp of state.remotePlayers.values()) {
      const t = SNAKE_THEMES[rp.color] || SNAKE_THEMES.green;
      ctx.fillStyle = t.head;
      ctx.beginPath();
      ctx.arc(mx + rp.x * scale, my + rp.y * scale, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Local player or Spectated target dot (+ POV FOV cone in 3D POV mode)
    const activeDotTarget = state.alive
      ? { x: state.snake.x, y: state.snake.y, color: "#ffffff" }
      : state.spectating
        ? (() => {
            const st = getSpectateTarget();
            return st && st.entity ? { x: st.entity.x || 0, y: st.entity.y || 0, color: "#38bdf8" } : null;
          })()
        : null;

    if (activeDotTarget) {
      const px = mx + activeDotTarget.x * scale;
      const py = my + activeDotTarget.y * scale;
      if (state.cameraMode === "pov") {
        ctx.fillStyle = state.alive ? "rgba(255, 255, 255, 0.22)" : "rgba(56, 189, 248, 0.24)";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.arc(px, py, 16, state.camera.yaw - 0.58, state.camera.yaw + 0.58);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = activeDotTarget.color;
      if (getQualityPreset().shadowBlur) {
        ctx.shadowColor = activeDotTarget.color;
        ctx.shadowBlur = 6;
      }
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Touch drag virtual joystick guide
    if (state.touchDrag.active && state.alive) {
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.touchDrag.originX, state.touchDrag.originY, 32, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath();
      ctx.arc(state.touchDrag.currX, state.touchDrag.currY, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // --- True 3D First-Person POV Projection & Renderer ---
  const SKY_THEMES = {
    dark: { top: "#02050d", mid: "#0b152a", hor: "#152544", stars: true },
    grass: { top: "#03120b", mid: "#072718", hor: "#12422a", stars: true },
    ocean: { top: "#030f1e", mid: "#08243f", hor: "#0f3f66", stars: true },
    cyber: { top: "#0b0518", mid: "#1c0e38", hor: "#361868", stars: true },
    inferno: { top: "#140403", mid: "#3b0a08", hor: "#7c1d0c", stars: true },
    light: { top: "#60a5fa", mid: "#93c5fd", hor: "#e2e8f0", stars: false },
  };

  function resolveAuraRgb(auraChoice, colorKey, boosted, createdAt, seed) {
    if (auraChoice === "rainbow") {
      return hslToRgb((createdAt * 0.16 + seed * 45) % 360, 0.92, 0.58);
    }
    if (auraChoice !== "auto" && AURA_COLORS[auraChoice]) {
      return hexToRgb(AURA_COLORS[auraChoice]);
    }
    if (boosted) {
      return { r: 56, g: 189, b: 248 };
    }
    const theme = SNAKE_THEMES[colorKey] || SNAKE_THEMES.green;
    return hexToRgb(colorKey === "black" ? "#94a3b8" : theme.bodyStart);
  }

  function drawPovBoostStreaks(now, halfW, height) {
    const isBlack = state.colorKey === "black";
    ctx.save();
    ctx.strokeStyle = isBlack ? "rgba(226, 232, 240, 0.28)" : "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + (now * 0.002) % 0.6;
      const r1 = Math.min(halfW, height * 0.5) * 0.72;
      const r2 = r1 + 48 + ((now * 0.2 + i * 37) % 40);
      ctx.beginPath();
      ctx.moveTo(halfW + Math.cos(ang) * r1, height * 0.45 + Math.sin(ang) * r1 * 0.68);
      ctx.lineTo(halfW + Math.cos(ang) * r2, height * 0.45 + Math.sin(ang) * r2 * 0.68);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw3DPovScene(now, followEntity = null) {
    const arena = ARENA_THEMES[state.arenaKey];
    const sky = SKY_THEMES[state.arenaKey] || SKY_THEMES.dark;
    const q = getQualityPreset();
    const width = canvas.width;
    const height = canvas.height;
    const halfW = width * 0.5;
    const screenCenterY = height * 0.37;
    const pitch = 0.28;
    const focal = height * 0.86;
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const horizonY = screenCenterY - Math.tan(pitch) * focal;

    if (!Number.isFinite(state.camera.x)) state.camera.x = 0;
    if (!Number.isFinite(state.camera.y)) state.camera.y = 0;
    if (!Number.isFinite(state.camera.yaw)) state.camera.yaw = 0;

    const chaseActive = Boolean(followEntity);
    const yaw = chaseActive ? state.camera.yaw : now * 0.00022;
    const followRadius = followEntity ? followEntity.radius || 11 : 11;
    const camBack = chaseActive ? 198 + (followRadius - 11) * 4.2 : 0;
    const camH = chaseActive ? 124 + (followRadius - 11) * 2.5 : 82;
    const camX = state.camera.x - Math.cos(yaw) * camBack;
    const camY = state.camera.y - Math.sin(yaw) * camBack;
    const fx = Math.cos(yaw);
    const fy = Math.sin(yaw);
    const rx = -fy;
    const ry = fx;

    const toCamSpace = (wx, wy, elev = 0) => {
      const dx = wx - camX;
      const dy = wy - camY;
      const lz = dx * fx + dy * fy;
      const lx = dx * rx + dy * ry;
      const ly = camH - elev;
      return {
        lx,
        down: ly * cp - lz * sp,
        depth: lz * cp + ly * sp,
      };
    };

    const project = (wx, wy, elev = 0, nearZ = 10) => {
      const c = toCamSpace(wx, wy, elev);
      if (c.depth <= nearZ) return null;
      const sc = focal / c.depth;
      return {
        depth: c.depth,
        x: halfW + c.lx * sc,
        y: screenCenterY + c.down * sc,
        scale: sc,
      };
    };

    if (glRenderer && glRenderer.ready) {
      const snakes3d = [];
      if (state.alive) {
        snakes3d.push({
          pts: state.snake.pts,
          angle: state.snake.angle,
          radius: state.snake.radius,
          color: state.colorKey,
          shape: state.shapeKey,
          boosting: state.snake.boosting,
          name: state.user ? state.user.username : "",
          isLocal: true,
        });
      }
      for (let i = 0; i < state.bots.length; i++) {
        snakes3d.push(state.bots[i]);
      }
      for (const rp of state.remotePlayers.values()) {
        snakes3d.push(rp);
      }

      let glOk = false;
      try {
        glRenderer.renderScene({
          width,
          height,
          camX,
          camY,
          camH,
          yaw,
          pitch,
          focal,
          screenCenterYFrac: 0.37,
          arena,
          sky,
          arenaKey: state.arenaKey,
          worldRadius: WORLD_RADIUS,
          now,
          quality: q,
          orbs: state.serverOrbs.concat(state.localOrbs),
          doubleXpEnabled: effectiveDoubleXpEnabled(),
          bombs: state.bombs,
          bombsEnabled: effectiveBombsEnabled(),
          auraTrail: state.auraTrail,
          auraEnabled: state.auraEnabled,
          auraColors: AURA_COLORS,
          snakeThemes: SNAKE_THEMES,
          orbPalette: ORB_PALETTE,
          particles: state.particles,
          snakes: snakes3d,
        });
        glOk = Boolean(glRenderer.ready);
      } catch (err) {
        console.error("WebGL 3D render fallback:", err);
        glRenderer.ready = false;
        syncGlLayerVisibility();
      }

      if (glOk) {
        // Transparent 2D overlay pass for crisp Name Tags, Host Crowns & Boost Streaks
        ctx.clearRect(0, 0, width, height);
        const maxViewDist = q.povViewDist;
        const drawOverlayTag = (entity) => {
          const pts = entity.pts;
          if (!pts || pts.length < 2 || !entity.name) return;
          const headPt = pts[0];
          if (!headPt || !Number.isFinite(headPt.x) || !Number.isFinite(headPt.y)) return;
          if (Math.hypot(headPt.x - camX, headPt.y - camY) > maxViewDist) return;
          const baseR = entity.radius || 11;
          const pHeadTop = project(headPt.x, headPt.y, baseR * 1.44, 14);
          const pTag = project(headPt.x, headPt.y, baseR * 2.5 + 24, 14);
          if (!pHeadTop || !pTag || pHeadTop.depth >= 920 || pHeadTop.x < -120 || pHeadTop.x > width + 120) return;

          const rScr = Math.max(3, baseR * 1.46 * pHeadTop.scale);
          const showHostCrown =
            Boolean(entity.isHost) ||
            (state.playMode === "multiplayer" &&
              state.roomType === "custom" &&
              Boolean(state.roomOwner) &&
              entity.name.toLowerCase() === state.roomOwner.toLowerCase());

          const ty = Math.min(pTag.y, pHeadTop.y - rScr - 8);
          ctx.save();
          ctx.font = `700 ${Math.round(Math.max(10, Math.min(15, 11 * Math.max(0.9, pHeadTop.scale * 1.15))))}px system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.fillStyle = arena.isLight ? "rgba(15,23,42,0.9)" : "rgba(248,250,252,0.95)";
          if (q.shadowBlur) {
            ctx.shadowColor = arena.isLight ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.9)";
            ctx.shadowBlur = Math.round(4 * q.shadowScale);
          }
          ctx.fillText(entity.name, pHeadTop.x, ty);

          if (showHostCrown) {
            ctx.translate(pHeadTop.x, ty - 15);
            ctx.fillStyle = "#facc15";
            ctx.strokeStyle = "#854d0e";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-7, 4);
            ctx.lineTo(-8.5, -4);
            ctx.lineTo(-3.5, 0);
            ctx.lineTo(0, -6.5);
            ctx.lineTo(3.5, 0);
            ctx.lineTo(8.5, -4);
            ctx.lineTo(7, 4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        };

        state.bots.forEach(drawOverlayTag);
        for (const rp of state.remotePlayers.values()) {
          drawOverlayTag(rp);
        }

        if (chaseActive && followEntity && followEntity.boosting && state.qualityKey !== "low") {
          drawPovBoostStreaks(now, halfW, height);
        }
        return;
      }
    }

    // 1. 3D Sky Dome + Parallax Stars
    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(20, horizonY + 8));
    skyGrad.addColorStop(0, sky.top);
    skyGrad.addColorStop(0.6, sky.mid);
    skyGrad.addColorStop(1, sky.hor);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, horizonY + 4);

    if (sky.stars) {
      ctx.save();
      const isInferno = state.arenaKey === "inferno";
      const starCount = q.povStarCount;
      for (let i = 0; i < starCount; i++) {
        const baseAz = i * 1.37;
        const sx = (((baseAz - yaw) / (Math.PI * 2)) * width * 1.6 % width + width) % width;
        const driftY = isInferno ? (now * 0.02 + i * 19) : 0;
        const sy = 10 + ((((i * 53 - driftY) % Math.max(24, horizonY - 22)) + Math.max(24, horizonY - 22)) % Math.max(24, horizonY - 22));
        const twinkle = 0.35 + 0.55 * Math.sin(now * 0.003 + i * 1.7);
        ctx.fillStyle = isInferno
          ? i % 3 === 0
            ? `rgba(253, 224, 71, ${twinkle})`
            : `rgba(249, 115, 22, ${twinkle})`
          : `rgba(226, 232, 240, ${twinkle})`;
        ctx.fillRect(sx, sy, i % 4 === 0 ? 2.4 : 1.5, i % 4 === 0 ? 2.4 : 1.5);
      }
      ctx.restore();
    }

    // 2. Perspective Arena Ground & Horizon Haze
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    floorGrad.addColorStop(0, sky.hor);
    floorGrad.addColorStop(0.14, arena.bg);
    floorGrad.addColorStop(1, arena.bg);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    // 3. 3D Perspective Floor Grid (subdivided & clipped at near plane)
    const gridStep = q.povGridStep;
    const gridRange = q.povGridRange;
    const nearPlane = 18;
    const gxStart = Math.floor((camX - gridRange) / gridStep) * gridStep;
    const gxEnd = camX + gridRange;
    const gyStart = Math.floor((camY - gridRange) / gridStep) * gridStep;
    const gyEnd = camY + gridRange;

    const drawClippedSegment3D = (ax, ay, az, bx, by, bz) => {
      const ca = toCamSpace(ax, ay, az);
      const cb = toCamSpace(bx, by, bz);
      if (ca.depth <= nearPlane && cb.depth <= nearPlane) return;
      let p1 = ca;
      let p2 = cb;
      if (p1.depth <= nearPlane) {
        const t = (nearPlane - p1.depth) / (p2.depth - p1.depth);
        p1 = {
          lx: p1.lx + (p2.lx - p1.lx) * t,
          down: p1.down + (p2.down - p1.down) * t,
          depth: nearPlane,
        };
      } else if (p2.depth <= nearPlane) {
        const t = (nearPlane - p2.depth) / (p1.depth - p2.depth);
        p2 = {
          lx: p2.lx + (p1.lx - p2.lx) * t,
          down: p2.down + (p1.down - p2.down) * t,
          depth: nearPlane,
        };
      }
      const s1 = focal / p1.depth;
      const s2 = focal / p2.depth;
      ctx.moveTo(halfW + p1.lx * s1, screenCenterY + p1.down * s1);
      ctx.lineTo(halfW + p2.lx * s2, screenCenterY + p2.down * s2);
    };

    ctx.save();
    ctx.strokeStyle = arena.grid;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let x = gxStart; x <= gxEnd; x += gridStep) {
      for (let y = gyStart; y < gyEnd; y += gridStep) {
        const rMid = Math.hypot(x, y + gridStep * 0.5);
        if (rMid <= WORLD_RADIUS + 80) {
          drawClippedSegment3D(x, y, 0, x, y + gridStep, 0);
        }
      }
    }
    for (let y = gyStart; y <= gyEnd; y += gridStep) {
      for (let x = gxStart; x < gxEnd; x += gridStep) {
        const rMid = Math.hypot(x + gridStep * 0.5, y);
        if (rMid <= WORLD_RADIUS + 80) {
          drawClippedSegment3D(x, y, 0, x + gridStep, y, 0);
        }
      }
    }
    ctx.stroke();
    ctx.restore();

    // 4. 3D Red Laser Arena Boundary Wall around WORLD_RADIUS
    const wallSegs = 72;
    const wallH = 74;
    ctx.save();
    for (let i = 0; i < wallSegs; i++) {
      const a1 = (i / wallSegs) * Math.PI * 2;
      const a2 = ((i + 1) / wallSegs) * Math.PI * 2;
      const x1 = Math.cos(a1) * WORLD_RADIUS;
      const y1 = Math.sin(a1) * WORLD_RADIUS;
      const x2 = Math.cos(a2) * WORLD_RADIUS;
      const y2 = Math.sin(a2) * WORLD_RADIUS;

      if (Math.hypot((x1 + x2) * 0.5 - camX, (y1 + y2) * 0.5 - camY) > 1850) continue;
      const c1 = toCamSpace(x1, y1, 0);
      const c2 = toCamSpace(x2, y2, 0);
      if (c1.depth <= nearPlane && c2.depth <= nearPlane) continue;

      let p1x = x1, p1y = y1, p2x = x2, p2y = y2;
      if (c1.depth <= nearPlane) {
        const t = (nearPlane - c1.depth) / (c2.depth - c1.depth);
        p1x = x1 + (x2 - x1) * t;
        p1y = y1 + (y2 - y1) * t;
      } else if (c2.depth <= nearPlane) {
        const t = (nearPlane - c2.depth) / (c1.depth - c2.depth);
        p2x = x2 + (x1 - x2) * t;
        p2y = y2 + (y1 - y2) * t;
      }

      const b1 = project(p1x, p1y, 0, nearPlane - 1);
      const b2 = project(p2x, p2y, 0, nearPlane - 1);
      const t1 = project(p1x, p1y, wallH, nearPlane - 1);
      const t2 = project(p2x, p2y, wallH, nearPlane - 1);
      if (!b1 || !b2 || !t1 || !t2) continue;

      ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.lineTo(t2.x, t2.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(248, 113, 113, 0.85)";
      ctx.lineWidth = Math.max(1.2, 3.2 * Math.min(t1.scale, t2.scale) * 8);
      ctx.beginPath();
      ctx.moveTo(t1.x, t1.y);
      ctx.lineTo(t2.x, t2.y);
      ctx.stroke();

      ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.stroke();
    }
    ctx.restore();

    // 5. 3D Aura Jejak Floor Pools
    if (state.auraEnabled && state.auraTrail.length > 0) {
      for (let i = state.auraTrail.length - 1; i >= 0; i--) {
        const t = state.auraTrail[i];
        const age = now - t.createdAt;
        if (age >= t.duration) {
          state.auraTrail.splice(i, 1);
          continue;
        }
        const pr = project(t.x, t.y, 2, 14);
        if (!pr || pr.depth > 1150) continue;

        const life = 1 - age / t.duration;
        const rgb = resolveAuraRgb(t.auraColorKey || "auto", t.colorKey, t.boosted, t.createdAt, t.seed);
        const rxScreen = Math.max(2, (19 + (1 - life) * 12) * pr.scale);
        const ryScreen = Math.max(1.2, rxScreen * 0.36);
        const maxAlpha = (arena.isLight ? 0.4 : 0.5) * life * life;

        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${maxAlpha})`;
        ctx.beginPath();
        ctx.ellipse(pr.x, pr.y, rxScreen, ryScreen, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Collect All 3D Objects & Depth-Sort (Painter's Algorithm)
    const drawQueue = [];
    const maxViewDist = q.povViewDist;

    const queueOrb = (orb) => {
      if (orb.v === "xp" && !effectiveDoubleXpEnabled()) return;
      if (Math.hypot(orb.x - camX, orb.y - camY) > maxViewDist) return;
      const elev = orb.v === "xp" ? 20 + Math.sin(now * 0.005 + orb.x) * 4 : 12 + Math.sin(now * 0.006 + orb.x * 0.04) * 3;
      const pTop = project(orb.x, orb.y, elev, 14);
      const pGround = project(orb.x, orb.y, 0, 14);
      if (!pTop || pTop.x < -80 || pTop.x > width + 80) return;

      drawQueue.push({
        depth: pTop.depth,
        draw: () => {
          const rBase = orb.v === "xp" ? 13 : orb.v === 2 ? 10 : 6.2;
          const rScr = Math.max(1.6, rBase * pTop.scale);
          if (pGround) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
            ctx.beginPath();
            ctx.ellipse(pGround.x, pGround.y, rScr * 0.85, Math.max(1, rScr * 0.32), 0, 0, Math.PI * 2);
            ctx.fill();
          }
          if (orb.v === "xp") {
            ctx.save();
            ctx.translate(pTop.x, pTop.y);
            ctx.rotate(Math.sin(now * 0.0024) * 0.25);
            const g = ctx.createLinearGradient(-rScr, -rScr, rScr, rScr);
            g.addColorStop(0, "#7dd3fc");
            g.addColorStop(0.5, "#0ea5e9");
            g.addColorStop(1, "#1d4ed8");
            ctx.fillStyle = g;
            ctx.strokeStyle = "#e0f2fe";
            ctx.lineWidth = Math.max(0.8, 1.3 * pTop.scale);
            ctx.beginPath();
            for (let k = 0; k < 12; k++) {
              const rad = k % 2 === 0 ? rScr * 1.1 : rScr * 0.58;
              const a = (k * Math.PI) / 6 - Math.PI / 2;
              if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
              else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            if (rScr > 7) {
              ctx.fillStyle = "#ffffff";
              ctx.font = `800 ${Math.round(Math.max(7, rScr * 0.72))}px system-ui, sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText("2x", 0, 0.5);
            }
            ctx.restore();
          } else {
            const col = ORB_PALETTE[(orb.c || 0) % ORB_PALETTE.length];
            const g = ctx.createRadialGradient(
              pTop.x - rScr * 0.3,
              pTop.y - rScr * 0.3,
              rScr * 0.1,
              pTop.x,
              pTop.y,
              rScr
            );
            g.addColorStop(0, "#ffffff");
            g.addColorStop(0.35, col);
            g.addColorStop(1, "#090d16");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pTop.x, pTop.y, rScr, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      });
    };

    state.serverOrbs.forEach(queueOrb);
    state.localOrbs.forEach(queueOrb);

    if (effectiveBombsEnabled()) {
      state.bombs.forEach((bomb, idx) => {
        if (Math.hypot(bomb.x - camX, bomb.y - camY) > maxViewDist) return;
        const pTop = project(bomb.x, bomb.y, 17, 14);
        const pGround = project(bomb.x, bomb.y, 0, 14);
        if (!pTop || pTop.x < -80 || pTop.x > width + 80) return;

        drawQueue.push({
          depth: pTop.depth,
          draw: () => {
            const rScr = Math.max(2.5, 13.5 * pTop.scale);
            if (pGround) {
              ctx.strokeStyle = "rgba(249, 115, 22, 0.55)";
              ctx.lineWidth = Math.max(1, 2 * pGround.scale);
              ctx.beginPath();
              ctx.ellipse(pGround.x, pGround.y, rScr * 1.45, Math.max(1.2, rScr * 0.5), 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            const g = ctx.createRadialGradient(
              pTop.x - rScr * 0.32,
              pTop.y - rScr * 0.35,
              rScr * 0.1,
              pTop.x,
              pTop.y,
              rScr
            );
            g.addColorStop(0, "#71717a");
            g.addColorStop(0.38, "#18181b");
            g.addColorStop(1, "#020202");
            ctx.fillStyle = g;
            ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
            ctx.lineWidth = Math.max(0.8, 1.2 * pTop.scale);
            ctx.beginPath();
            ctx.arc(pTop.x, pTop.y, rScr, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Burning spark above bomb
            const sparkY = pTop.y - rScr * 1.28;
            ctx.fillStyle = Math.sin(now * 0.02 + idx) > 0 ? "#fef08a" : "#f97316";
            ctx.beginPath();
            ctx.arc(pTop.x + rScr * 0.35, sparkY, Math.max(1.4, rScr * 0.25), 0, Math.PI * 2);
            ctx.fill();
          },
        });
      });
    }

    const queueSnake3DPov = (entity, isLocal = false) => {
      const rawPts = entity.pts;
      if (!rawPts || rawPts.length < 2) return;
      const pts = downsampleRenderPts(rawPts, q.maxRenderPoints);
      const theme = SNAKE_THEMES[entity.color] || SNAKE_THEMES.green;
      const shape = entity.shape || "smooth";
      const baseR = entity.radius || 11;
      const bodyBaseR = baseR * 0.94;
      const isBlack = entity.color === "black";
      const totalSegs = Math.max(1, pts.length - 1);

      const segNodes = new Array(pts.length);
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        if (Math.hypot(pt.x - camX, pt.y - camY) > maxViewDist) {
          segNodes[i] = null;
          continue;
        }
        const prog = i / totalSegs;
        const taper = 1 - prog * 0.46;
        const neckPinch = i === 0 ? 0.88 : 1;
        const segR = bodyBaseR * taper * neckPinch;
        const pCenter = project(pt.x, pt.y, segR * 0.9, 12);
        if (!pCenter || pCenter.x < -180 || pCenter.x > width + 180) {
          segNodes[i] = null;
          continue;
        }
        const pTop = project(pt.x, pt.y, segR * 1.54, 12) || pCenter;
        const pGround = project(pt.x, pt.y, 0, 12);
        const prevPt = i > 0 ? pts[i - 1] : null;
        const worldAng = prevPt ? Math.atan2(prevPt.y - pt.y, prevPt.x - pt.x) : entity.angle || 0;
        segNodes[i] = {
          p: pCenter,
          ptop: pTop,
          pg: pGround,
          prog,
          taper,
          segR,
          rScr: Math.max(1.8, segR * pCenter.scale),
          topRScr: Math.max(1.4, segR * pTop.scale),
          worldAng,
          tx: 0,
          ty: -1,
          nx: 1,
          ny: 0,
        };
      }

      for (let i = 0; i < pts.length; i++) {
        const node = segNodes[i];
        if (!node) continue;
        const a = i > 0 && segNodes[i - 1] ? segNodes[i - 1].p : node.p;
        const b = i < pts.length - 1 && segNodes[i + 1] ? segNodes[i + 1].p : node.p;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d > 1.2) {
          node.tx = dx / d;
          node.ty = dy / d;
        } else {
          const sa = normalizeAngle(node.worldAng - yaw) - Math.PI * 0.5;
          node.tx = Math.cos(sa);
          node.ty = Math.sin(sa);
        }
        node.nx = -node.ty;
        node.ny = node.tx;
      }

      const traceBandQuad = (n1, n0, scale1, scale0, overlapPx, layerMode = "core") => {
        const s0 = n1.nx * n0.nx + n1.ny * n0.ny < 0 ? -1 : 1;
        const base1 = layerMode === "top" ? n1.topRScr : n1.rScr;
        const base0 = layerMode === "top" ? n0.topRScr : n0.rScr;
        const r1 = base1 * scale1;
        const r0 = base0 * scale0;
        const p1 = layerMode === "ground" ? n1.pg : layerMode === "top" ? n1.ptop : n1.p;
        const p0 = layerMode === "ground" ? n0.pg : layerMode === "top" ? n0.ptop : n0.p;
        if (!p1 || !p0) return false;
        const yMul = layerMode === "ground" ? 0.44 : 1;
        const gx1 = layerMode === "ground" ? n1.rScr * 0.24 : 0;
        const gy1 = layerMode === "ground" ? n1.rScr * 0.28 : 0;
        const gx0 = layerMode === "ground" ? n0.rScr * 0.24 : 0;
        const gy0 = layerMode === "ground" ? n0.rScr * 0.28 : 0;
        const n1x = n1.nx;
        const n1y = n1.ny * yMul;
        const n0x = n0.nx * s0;
        const n0y = n0.ny * s0 * yMul;
        const bx1 = p1.x + gx1 - n1.tx * overlapPx;
        const by1 = p1.y + gy1 - n1.ty * overlapPx;
        const fx0 = p0.x + gx0 + n0.tx * overlapPx;
        const fy0 = p0.y + gy0 + n0.ty * overlapPx;
        ctx.beginPath();
        ctx.moveTo(bx1 - n1x * r1, by1 - n1y * r1);
        ctx.lineTo(fx0 - n0x * r0, fy0 - n0y * r0);
        ctx.lineTo(fx0 + n0x * r0, fy0 + n0y * r0);
        ctx.lineTo(bx1 + n1x * r1, by1 + n1y * r1);
        ctx.closePath();
        return true;
      };

      const drawTubeGroundLayer = (n1, n0) => {
        if (!n1.pg || !n0.pg) return;
        ctx.fillStyle = arena.isLight ? "rgba(15, 23, 42, 0.25)" : "rgba(0, 0, 0, 0.42)";
        if (traceBandQuad(n1, n0, shape === "bone" ? 0.78 : 1.04, shape === "bone" ? 0.78 : 1.04, 0, "ground")) {
          ctx.fill();
        }
      };

      const drawTubeRimLayer = (n1, n0) => {
        const midProg = (n1.prog + n0.prog) * 0.5;
        const avgRScr = (n1.rScr + n0.rScr) * 0.5;
        if (entity.boosting && avgRScr > 2.2) {
          ctx.save();
          ctx.globalAlpha = 0.36;
          ctx.fillStyle = theme.stroke;
          const haloScale = shape === "bone" ? 0.98 : 1.22;
          if (traceBandQuad(n1, n0, haloScale, haloScale, 0.45, "core")) {
            ctx.fill();
          }
          ctx.restore();
        }

        const rimScale = shape === "bone" ? 0.78 : shape === "neon" ? 1.07 : 1.05;
        if (entity.boosting || isBlack) {
          ctx.fillStyle = theme.stroke;
        } else if (shape === "bone") {
          ctx.fillStyle = lerpColor(theme.bodyEnd, "#020617", 0.5);
        } else if (shape === "neon") {
          ctx.fillStyle = lerpColor(theme.bodyEnd, "#090d16", 0.58);
        } else {
          ctx.fillStyle = lerpColor(theme.bodyEnd, "#020617", 0.54);
        }
        if (traceBandQuad(n1, n0, rimScale, rimScale, 0.5, "core")) {
          ctx.fill();
        }
      };

      const drawTubeCoreLayer = (n1, n0) => {
        const midProg = (n1.prog + n0.prog) * 0.5;
        const avgRScr = (n1.rScr + n0.rScr) * 0.5;
        const coreScale = shape === "bone" ? 0.58 : shape === "neon" ? 0.9 : 0.95;
        const s0 = n1.nx * n0.nx + n1.ny * n0.ny < 0 ? -1 : 1;
        let mnx = n1.nx + n0.nx * s0;
        let mny = n1.ny + n0.ny * s0;
        const mLen = Math.hypot(mnx, mny);
        if (mLen > 0.01) {
          mnx /= mLen;
          mny /= mLen;
        } else {
          mnx = n1.nx;
          mny = n1.ny;
        }
        const mx = (n1.p.x + n0.p.x) * 0.5;
        const my = (n1.p.y + n0.p.y) * 0.5;
        const mr = avgRScr * coreScale;
        const cg = ctx.createLinearGradient(mx - mnx * mr, my - mny * mr, mx + mnx * mr, my + mny * mr);
        if (shape === "bone") {
          const marrowMid = lerpColor(theme.bodyStart, theme.bodyEnd, midProg);
          const marrowDark = lerpColor(theme.bodyEnd, "#020617", 0.42);
          cg.addColorStop(0, marrowDark);
          cg.addColorStop(0.28, marrowMid);
          cg.addColorStop(0.5, lerpColor("#ffffff", theme.stroke, 0.25 + midProg * 0.2));
          cg.addColorStop(0.72, marrowMid);
          cg.addColorStop(1, marrowDark);
        } else if (isBlack) {
          cg.addColorStop(0, "#020617");
          cg.addColorStop(0.22, "#1e293b");
          cg.addColorStop(0.5, "#64748b");
          cg.addColorStop(0.78, "#1e293b");
          cg.addColorStop(1, "#020617");
        } else if (shape === "neon") {
          const midCol = lerpColor(theme.bodyStart, theme.bodyEnd, midProg * 0.85);
          const darkCol = lerpColor(theme.bodyEnd, "#090d16", 0.5);
          cg.addColorStop(0, darkCol);
          cg.addColorStop(0.24, midCol);
          cg.addColorStop(0.5, lerpColor(theme.head, "#cbd5e1", 0.28 * (1 - midProg * 0.4)));
          cg.addColorStop(0.76, midCol);
          cg.addColorStop(1, darkCol);
        } else {
          const midCol = lerpColor(theme.bodyStart, theme.bodyEnd, midProg);
          const darkCol = lerpColor(theme.bodyEnd, "#020617", 0.46);
          cg.addColorStop(0, darkCol);
          cg.addColorStop(0.22, midCol);
          cg.addColorStop(0.5, lerpColor(theme.head, "#ffffff", 0.22 * (1 - midProg * 0.45)));
          cg.addColorStop(0.78, midCol);
          cg.addColorStop(1, darkCol);
        }
        ctx.fillStyle = cg;
        if (traceBandQuad(n1, n0, coreScale, coreScale, 0.75, "core")) {
          ctx.fill();
        }
      };

      const drawTubeDomeLayer = (n1, n0) => {
        const midProg = (n1.prog + n0.prog) * 0.5;
        const avgRScr = (n1.rScr + n0.rScr) * 0.5;
        const s0 = n1.nx * n0.nx + n1.ny * n0.ny < 0 ? -1 : 1;
        let mnx = n1.nx + n0.nx * s0;
        let mny = n1.ny + n0.ny * s0;
        const mLen = Math.hypot(mnx, mny);
        if (mLen > 0.01) {
          mnx /= mLen;
          mny /= mLen;
        } else {
          mnx = n1.nx;
          mny = n1.ny;
        }

        // Elevated 3D Dorsal Dome (real vertical curvature with zero overlap seam stripes)
        const tx = (n1.ptop.x + n0.ptop.x) * 0.5;
        const ty = (n1.ptop.y + n0.ptop.y) * 0.5;
        const domeScale = shape === "bone" ? 0.36 : shape === "neon" ? 0.58 : 0.66;
        const dmr = ((n1.topRScr + n0.topRScr) * 0.5) * domeScale;
        const dg = ctx.createLinearGradient(tx - mnx * dmr, ty - mny * dmr, tx + mnx * dmr, ty + mny * dmr);
        if (shape === "bone") {
          const hiCol = lerpColor("#ffffff", theme.stroke, 0.28 + midProg * 0.2);
          dg.addColorStop(0, "rgba(255,255,255,0)");
          dg.addColorStop(0.5, hiCol);
          dg.addColorStop(1, "rgba(255,255,255,0)");
        } else if (isBlack) {
          dg.addColorStop(0, "rgba(100,116,139,0)");
          dg.addColorStop(0.5, "rgba(203,213,225,0.42)");
          dg.addColorStop(1, "rgba(100,116,139,0)");
        } else {
          const domeCol = lerpColor(theme.head, "#ffffff", shape === "neon" ? 0.26 : 0.42 * (1 - midProg * 0.42));
          dg.addColorStop(0, "rgba(255,255,255,0)");
          dg.addColorStop(0.5, domeCol);
          dg.addColorStop(1, "rgba(255,255,255,0)");
        }
        ctx.fillStyle = dg;
        if (traceBandQuad(n1, n0, domeScale, domeScale, 0, "top")) {
          ctx.fill();
        }

        if (shape === "smooth" && avgRScr > 2.2) {
          ctx.save();
          ctx.globalAlpha = 0.26 * (1 - midProg * 0.45);
          ctx.fillStyle = "#ffffff";
          if (traceBandQuad(n1, n0, 0.2, 0.2, 0, "top")) {
            ctx.fill();
          }
          ctx.restore();
        } else if (shape === "diamond" && avgRScr > 2.2) {
          const r1c = n1.rScr * 0.92;
          const r0c = n0.rScr * 0.92;
          ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
          ctx.beginPath();
          ctx.moveTo(n1.p.x - n1.nx * r1c, n1.p.y - n1.ny * r1c);
          ctx.lineTo(n0.p.x - n0.nx * s0 * r0c, n0.p.y - n0.ny * s0 * r0c);
          ctx.lineTo(n0.ptop.x, n0.ptop.y);
          ctx.lineTo(n1.ptop.x, n1.ptop.y);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "rgba(2, 6, 23, 0.2)";
          ctx.beginPath();
          ctx.moveTo(n1.ptop.x, n1.ptop.y);
          ctx.lineTo(n0.ptop.x, n0.ptop.y);
          ctx.lineTo(n0.p.x + n0.nx * s0 * r0c, n0.p.y + n0.ny * s0 * r0c);
          ctx.lineTo(n1.p.x + n1.nx * r1c, n1.p.y + n1.ny * r1c);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
          ctx.lineWidth = Math.max(0.9, avgRScr * 0.1);
          ctx.beginPath();
          ctx.moveTo(n1.ptop.x, n1.ptop.y);
          ctx.lineTo(n0.ptop.x, n0.ptop.y);
          ctx.stroke();
        }
      };

      const drawShapeArmorDetail = (px, py, segR, prog, taper, segScale, segAng, idx) => {
        const rScr = Math.max(1.8, segR * segScale);
        const screenSegAng = normalizeAngle(segAng - yaw) - Math.PI * 0.5;

        if (shape === "neon" && idx % 2 === 0 && rScr > 2.6) {
          // 3D Robotic Exo-Armor: Swept Steel Blades + Mech Collar + Colored Dorsal Plate + Reactor Dot
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, 0.85);
          ctx.rotate(screenSegAng);
          ctx.scale(segScale, segScale);
          if (q.povShadow) {
            ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
            ctx.shadowBlur = Math.round(4 * q.shadowScale);
            ctx.shadowOffsetY = 2.2;
          }

          const bladeCol = isBlack ? "#475569" : lerpColor(theme.bodyEnd, "#1e293b", 0.35);
          ctx.fillStyle = bladeCol;
          ctx.strokeStyle = "rgba(148, 163, 184, 0.8)";
          ctx.lineWidth = 0.8;
          [-1, 1].forEach((side) => {
            ctx.beginPath();
            ctx.moveTo(segR * 0.24, side * segR * 0.55);
            ctx.lineTo(-segR * 0.75, side * segR * 1.24);
            ctx.lineTo(-segR * 0.46, side * segR * 0.35);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          });

          // Dark mech joint collar
          ctx.fillStyle = "#090d16";
          drawRoundedRect(-segR * 0.44, -segR * 0.72, segR * 0.88, segR * 1.44, 2);
          ctx.fill();

          // Raised metallic dorsal plate tinted by theme color
          ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
          drawRoundedRect(-segR * 0.26, -segR * 0.51, segR * 0.58, segR * 1.08, 1.5);
          ctx.fill();

          ctx.fillStyle = isBlack ? "#64748b" : lerpColor(theme.head, "#cbd5e1", 0.34);
          drawRoundedRect(-segR * 0.29, -segR * 0.54, segR * 0.58, segR * 1.08, 1.5);
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.36)";
          ctx.lineWidth = 0.6;
          ctx.stroke();

          // Glowing reactor core LED
          const dotCol = idx % 4 === 0 ? "#ef4444" : "#fef08a";
          ctx.fillStyle = dotCol;
          ctx.globalAlpha = 0.42;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1.9, 2.9 * taper), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1.15, 1.65 * taper), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (shape === "bone" && idx % 2 === 1 && rScr > 2.2) {
          // 3D Sculpted Snake Ribcage & Ivory Vertebra Knot (wrapped around round barrel)
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, 0.85);
          ctx.rotate(screenSegAng);
          ctx.scale(segScale, segScale);
          if (q.povShadow) {
            ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
            ctx.shadowBlur = Math.round(3.5 * q.shadowScale);
            ctx.shadowOffsetY = 2;
          }

          [-1, 1].forEach((side) => {
            ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
            ctx.lineWidth = Math.max(2.1, 3.6 * taper);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(0, side * segR * 0.2 + 1.2);
            ctx.quadraticCurveTo(-segR * 0.16, side * segR * 0.98 + 1.2, -segR * 0.66, side * segR * 1.08 + 1.2);
            ctx.stroke();

            ctx.strokeStyle = "#f1f5f9";
            ctx.lineWidth = Math.max(1.5, 2.6 * taper);
            ctx.beginPath();
            ctx.moveTo(0, side * segR * 0.18);
            ctx.quadraticCurveTo(-segR * 0.16, side * segR * 0.96, -segR * 0.66, side * segR * 1.05);
            ctx.stroke();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = Math.max(0.7, 1.0 * taper);
            ctx.beginPath();
            ctx.moveTo(0, side * segR * 0.18);
            ctx.quadraticCurveTo(-segR * 0.14, side * segR * 0.88, -segR * 0.58, side * segR * 0.96);
            ctx.stroke();
          });

          // Ivory vertebra joint knot
          ctx.fillStyle = "#e2e8f0";
          ctx.strokeStyle = "#475569";
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.ellipse(0, 0, Math.max(2.5, segR * 0.45), Math.max(2.1, segR * 0.37), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(-segR * 0.1, -segR * 0.08, Math.max(0.9, segR * 0.15), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (shape === "dragon" && idx % 2 === 0 && rScr > 2.4) {
          // 3D Dragon: Oriented Swept Chevron Dorsal Scale + Upright Dorsal Crest Fin
          const sc = (baseR / 11) * taper;
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, 0.85);
          ctx.rotate(screenSegAng);
          ctx.scale(segScale, segScale);
          if (q.povShadow) {
            ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
            ctx.shadowBlur = Math.round(3.5 * q.shadowScale);
            ctx.shadowOffsetY = 2;
          }

          ctx.fillStyle = "rgba(2, 6, 23, 0.44)";
          ctx.beginPath();
          ctx.moveTo(6.5 * sc, 0.9);
          ctx.lineTo(-4.4 * sc, -7.8 * sc + 0.9);
          ctx.lineTo(-1.1 * sc, 0.9);
          ctx.lineTo(-4.4 * sc, 7.8 * sc + 0.9);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = isBlack ? "#e2e8f0" : lerpColor(theme.head, "#ffffff", 0.48);
          ctx.strokeStyle = isBlack ? "#94a3b8" : lerpColor(theme.stroke, "#ffffff", 0.25);
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(6.2 * sc, 0);
          ctx.lineTo(-4.2 * sc, -7.4 * sc);
          ctx.lineTo(-1.0 * sc, 0);
          ctx.lineTo(-4.2 * sc, 7.4 * sc);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          if (rScr > 4.2) {
            ctx.fillStyle = isBlack ? "#cbd5e1" : lerpColor(theme.head, "#ffffff", 0.55);
            ctx.beginPath();
            ctx.moveTo(px - rScr * 0.24, py - rScr * 0.58);
            ctx.lineTo(px, py - rScr * 1.24);
            ctx.lineTo(px + rScr * 0.24, py - rScr * 0.58);
            ctx.closePath();
            ctx.fill();
          }
        } else if (shape === "diamond" && idx % 2 === 1 && rScr > 2.4) {
          // 3D Crystal Gem Facet Plate aligned along spine
          const dr = segR * 0.74;
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, 0.85);
          ctx.rotate(screenSegAng);
          ctx.scale(segScale, segScale);
          if (q.povShadow) {
            ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
            ctx.shadowBlur = Math.round(3.5 * q.shadowScale);
            ctx.shadowOffsetY = 2;
          }

          ctx.fillStyle = "rgba(255, 255, 255, 0.52)";
          ctx.beginPath();
          ctx.moveTo(dr * 1.14, 0);
          ctx.lineTo(0, -dr * 0.88);
          ctx.lineTo(-dr * 1.14, 0);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
          ctx.beginPath();
          ctx.moveTo(dr * 1.14, 0);
          ctx.lineTo(0, -dr * 0.88);
          ctx.lineTo(0, 0);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "rgba(2, 6, 23, 0.36)";
          ctx.beginPath();
          ctx.moveTo(dr * 1.14, 0);
          ctx.lineTo(-dr * 1.14, 0);
          ctx.lineTo(0, dr * 0.88);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = "rgba(255, 255, 255, 0.58)";
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(dr * 1.14, 0);
          ctx.lineTo(0, -dr * 0.88);
          ctx.lineTo(-dr * 1.14, 0);
          ctx.lineTo(0, dr * 0.88);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }
      };

      // Queue tail end-cap cleanly behind the last tube segment
      const lastNode = segNodes[pts.length - 1];
      if (lastNode) {
        drawQueue.push({
          depth: lastNode.p.depth + 2.2,
          draw: () => {
            const capR = lastNode.rScr * (shape === "bone" ? 0.78 : shape === "neon" ? 1.07 : 1.05);
            ctx.fillStyle = entity.boosting || isBlack ? theme.stroke : lerpColor(theme.bodyEnd, "#020617", 0.54);
            ctx.beginPath();
            ctx.arc(lastNode.p.x, lastNode.p.y, capR, 0, Math.PI * 2);
            ctx.fill();
            const innerR = lastNode.rScr * (shape === "bone" ? 0.58 : shape === "neon" ? 0.9 : 0.95);
            ctx.fillStyle = theme.bodyEnd;
            ctx.beginPath();
            ctx.arc(lastNode.p.x, lastNode.p.y, innerR, 0, Math.PI * 2);
            ctx.fill();
          },
        });
      }

      for (let i = pts.length - 1; i >= 1; i--) {
        const n1 = segNodes[i];
        const n0 = segNodes[i - 1];
        if (n1 && n0) {
          const midD = (n1.p.depth + n0.p.depth) * 0.5;
          drawQueue.push({ depth: midD + 4, draw: () => drawTubeGroundLayer(n1, n0) });
          drawQueue.push({ depth: midD + 2, draw: () => drawTubeRimLayer(n1, n0) });
          drawQueue.push({ depth: midD, draw: () => drawTubeCoreLayer(n1, n0) });
          drawQueue.push({ depth: midD - 2, draw: () => drawTubeDomeLayer(n1, n0) });
        }
        // Push shape-specific 3D armor/ribs/scales strictly above cylindrical core
        if (n1 && n1.p.depth < q.povArmorDetailMaxDist && (shape === "neon" || shape === "bone" || shape === "dragon" || shape === "diamond")) {
          const armorAnchor = n1.ptop || n1.p;
          drawQueue.push({
            depth: n1.p.depth - 14,
            draw: () =>
              drawShapeArmorDetail(
                armorAnchor.x,
                armorAnchor.y,
                n1.segR,
                n1.prog,
                n1.taper,
                armorAnchor.scale,
                n1.worldAng,
                i
              ),
          });
        }
      }

      // Queue 3D Extruded Head (Lower Jaw Bevel + Mid Cheek Wall + Top Sculpted Cranium) + Name + Host Crown
      const headPt = pts[0];
      if (Math.hypot(headPt.x - camX, headPt.y - camY) <= maxViewDist) {
        const headHalf = baseR * 1.46;
        const pHeadChin = project(headPt.x, headPt.y, baseR * 0.68, 14);
        const pHeadMid = project(headPt.x, headPt.y, baseR * 1.02, 14);
        const pHeadTop = project(headPt.x, headPt.y, baseR * 1.44, 14);
        const pGround = project(headPt.x, headPt.y, 0, 14);
        const pTag = project(headPt.x, headPt.y, baseR * 2.5 + 24, 14);
        if (pHeadTop && pHeadTop.x > -140 && pHeadTop.x < width + 140) {
          drawQueue.push({
            depth: pHeadTop.depth - 22,
            draw: () => {
              const rScr = Math.max(3, headHalf * pHeadTop.scale);
              const headAngle = normalizeAngle(entity.angle - yaw) - Math.PI * 0.5;

              // Offset ground cast shadow beneath head
              if (pGround) {
                ctx.save();
                ctx.translate(pGround.x + rScr * 0.2, pGround.y + rScr * 0.26);
                ctx.scale(1, 0.82);
                ctx.rotate(headAngle);
                ctx.scale(pGround.scale, pGround.scale);
                ctx.fillStyle = arena.isLight ? "rgba(15, 23, 42, 0.28)" : "rgba(0, 0, 0, 0.48)";
                traceHeadPath(headHalf * 1.04, shape);
                ctx.fill();
                ctx.restore();
              }

              // 3D Tapered Lower Jaw Wall (curves inward cleanly below cheek)
              if (pHeadChin) {
                ctx.save();
                ctx.translate(pHeadChin.x, pHeadChin.y);
                ctx.scale(1, 0.86);
                ctx.rotate(headAngle);
                ctx.scale(pHeadChin.scale, pHeadChin.scale);
                ctx.fillStyle = isBlack || shape === "neon" ? "#090d16" : lerpColor(theme.bodyEnd, "#020617", 0.54);
                traceHeadPath(headHalf * 0.92, shape);
                ctx.fill();
                ctx.restore();
              }

              // 3D Mid Cheek / Jaw Bevel Wall
              if (pHeadMid) {
                ctx.save();
                ctx.translate(pHeadMid.x, pHeadMid.y);
                ctx.scale(1, 0.86);
                ctx.rotate(headAngle);
                ctx.scale(pHeadMid.scale, pHeadMid.scale);
                ctx.fillStyle = isBlack ? "#1e293b" : shape === "bone" ? "#94a3b8" : lerpColor(theme.bodyEnd, theme.bodyStart, 0.38);
                traceHeadPath(headHalf * 0.97, shape);
                ctx.fill();
                ctx.restore();
              }

              // Top Sculpted 3D Head Crown
              ctx.save();
              ctx.translate(pHeadTop.x, pHeadTop.y);
              ctx.scale(1, 0.86);
              ctx.rotate(headAngle);
              ctx.scale(pHeadTop.scale, pHeadTop.scale);
              if (q.povShadow) {
                ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
                ctx.shadowBlur = Math.max(2, Math.round(9 * pHeadTop.scale * q.shadowScale));
                ctx.shadowOffsetY = Math.max(1.5, 4 * pHeadTop.scale);
              }
              drawSculptedSnakeHead(headHalf, shape, theme, arena, now, entity.color);
              ctx.restore();

              // Floating Name Tag & Host King Crown
              if (!isLocal && entity.name && pTag && pHeadTop.depth < 920) {
                const showHostCrown =
                  Boolean(entity.isHost) ||
                  (state.playMode === "multiplayer" &&
                    state.roomType === "custom" &&
                    Boolean(state.roomOwner) &&
                    entity.name.toLowerCase() === state.roomOwner.toLowerCase());

                const ty = Math.min(pTag.y, pHeadTop.y - rScr - 8);
                ctx.save();
                ctx.font = `700 ${Math.round(Math.max(10, Math.min(15, 11 * Math.max(0.9, pHeadTop.scale * 1.15))))}px system-ui, sans-serif`;
                ctx.textAlign = "center";
                ctx.fillStyle = arena.isLight ? "rgba(15,23,42,0.9)" : "rgba(248,250,252,0.95)";
                if (q.shadowBlur) {
                  ctx.shadowColor = arena.isLight ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.9)";
                  ctx.shadowBlur = Math.round(4 * q.shadowScale);
                }
                ctx.fillText(entity.name, pHeadTop.x, ty);

                if (showHostCrown) {
                  ctx.translate(pHeadTop.x, ty - 15);
                  ctx.fillStyle = "#facc15";
                  ctx.strokeStyle = "#854d0e";
                  ctx.lineWidth = 1;
                  ctx.beginPath();
                  ctx.moveTo(-7, 4);
                  ctx.lineTo(-8.5, -4);
                  ctx.lineTo(-3.5, 0);
                  ctx.lineTo(0, -6.5);
                  ctx.lineTo(3.5, 0);
                  ctx.lineTo(8.5, -4);
                  ctx.lineTo(7, 4);
                  ctx.closePath();
                  ctx.fill();
                  ctx.stroke();
                }
                ctx.restore();
              }
            },
          });
        }
      }
    };

    if (state.alive) {
      queueSnake3DPov(
        {
          pts: state.snake.pts,
          angle: state.snake.angle,
          radius: state.snake.radius,
          color: state.colorKey,
          shape: state.shapeKey,
          boosting: state.snake.boosting,
          name: state.user ? state.user.username : "",
        },
        true
      );
    }
    state.bots.forEach((b) => queueSnake3DPov(b, false));
    for (const rp of state.remotePlayers.values()) {
      queueSnake3DPov(rp, false);
    }

    // World particles in 3D POV
    for (const p of state.particles) {
      const pr = project(p.x, p.y, 14, 14);
      if (!pr || pr.depth > maxViewDist) continue;
      drawQueue.push({
        depth: pr.depth,
        draw: () => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, Math.max(1.2, p.r * p.life * pr.scale), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        },
      });
    }

    drawQueue.sort((a, b) => b.depth - a.depth);
    for (let i = 0; i < drawQueue.length; i++) {
      drawQueue[i].draw();
    }

    // 7. Peripheral Boost Speed Streaks in 3D POV
    if (chaseActive && followEntity && followEntity.boosting && state.qualityKey !== "low") {
      drawPovBoostStreaks(now, halfW, height);
    }
  }

  // --- Main Render Loop ---
  let lastFrameTime = performance.now();
  let renderErrorLogged = false;
  function renderLoop(now) {
    requestAnimationFrame(renderLoop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    try {
      if (state.user && (state.status === "playing" || state.status === "paused" || state.status === "spectating")) {
        updateSimulation(dt, now);
      }

      syncGlLayerVisibility();
      const activeSpecTarget = state.spectating && !state.alive ? getSpectateTarget() : null;
      if (state.cameraMode === "pov") {
        const followEntity = state.alive
          ? { radius: state.snake.radius, boosting: state.snake.boosting }
          : activeSpecTarget && activeSpecTarget.entity
            ? activeSpecTarget.entity
            : null;
        draw3DPovScene(now, followEntity);
      } else {
        drawArenaFloor();

        const halfW = canvas.width * 0.5;
        const halfH = canvas.height * 0.5;
        const viewBounds = {
          minX: state.camera.x - halfW - 60,
          maxX: state.camera.x + halfW + 60,
          minY: state.camera.y - halfH - 60,
          maxY: state.camera.y + halfH + 60,
        };

        ctx.save();
        ctx.translate(halfW - state.camera.x, halfH - state.camera.y);

        drawAuraTrail(now);
        drawOrbsList(state.serverOrbs, now, viewBounds);
        drawOrbsList(state.localOrbs, now, viewBounds);
        drawBombs(now, viewBounds);

        state.bots.forEach((b) => draw3DSlitherSnake(b, now, false));
        for (const rp of state.remotePlayers.values()) {
          draw3DSlitherSnake(rp, now, false);
        }
        if (state.alive) {
          draw3DSlitherSnake(
            {
              pts: state.snake.pts,
              angle: state.snake.angle,
              radius: state.snake.radius,
              color: state.colorKey,
              shape: state.shapeKey,
              boosting: state.snake.boosting,
              name: state.user ? state.user.username : "",
              isHost: isCustomRoomHost(),
            },
            now,
            true
          );
        }

        drawParticlesWorld();
        ctx.restore();
      }

      drawMinimapAndHudOverlay();
      if ((state.alive || state.spectating) && !state.arenaRankHidden && !overlayMenu.classList.contains("visible")) {
        updateArenaRankBoard(now);
      }
      if (state.spectating && !state.alive) {
        updateSpectatorBar(now, activeSpecTarget);
      }
    } catch (err) {
      if (!renderErrorLogged) {
        renderErrorLogged = true;
        console.error("Render loop recovered from error:", err);
      }
    }
  }

  // --- Event Listeners ---
  tabLogin.addEventListener("click", () => {
    sfx.click();
    setAuthMode("login");
  });
  tabRegister.addEventListener("click", () => {
    sfx.click();
    setAuthMode("register");
  });
  btnTogglePw.addEventListener("click", () => {
    const show = authPasswordEl.type === "password";
    authPasswordEl.type = show ? "text" : "password";
    authConfirmEl.type = show ? "text" : "password";
    btnTogglePw.textContent = show ? "Tutup" : "Lihat";
  });

  if (btnHideArenaRank && btnShowArenaRank && arenaRankBoxEl) {
    ["pointerdown", "mousedown", "touchstart"].forEach((ev) => {
      arenaRankBoxEl.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    });
    btnHideArenaRank.addEventListener("click", () => {
      sfx.click();
      state.arenaRankHidden = true;
      localStorage.setItem(STORAGE_KEYS.arenaRankHidden, "true");
      applyArenaRankVisibility();
    });
    btnShowArenaRank.addEventListener("click", () => {
      sfx.click();
      state.arenaRankHidden = false;
      localStorage.setItem(STORAGE_KEYS.arenaRankHidden, "false");
      applyArenaRankVisibility();
      updateArenaRankBoard(performance.now(), true);
    });
  }

  function isWelcomeVisible() {
    return welcomeScreenEl && !welcomeScreenEl.classList.contains("hidden") && !welcomeScreenEl.classList.contains("is-leaving");
  }

  function enterFromWelcome() {
    if (!isWelcomeVisible()) return;
    sfx.click();
    welcomeScreenEl.classList.add("is-leaving");
    setTimeout(() => {
      welcomeScreenEl.classList.add("hidden");
      if (!state.user) {
        openAuthScreen();
      }
    }, 320);
  }

  btnEnterGame.addEventListener("click", enterFromWelcome);

  btnLogout.addEventListener("click", async () => {
    sfx.click();
    state.alive = false;
    state.status = "lobby";
    state.customRoomCode = "";
    state.roomOwner = "";
    const oldToken = state.token;
    state.token = "";
    state.user = null;
    localStorage.removeItem(STORAGE_KEYS.authToken);
    updateAccountHUD();
    updateRoomUI();
    refreshRuleControlsUI();
    if (oldToken) {
      fetch("api.php?action=logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout", token: oldToken, clientId: CLIENT_ID }),
      }).catch(() => {});
    }
    openAuthScreen();
  });

  modeButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      sfx.click();
      applyPlayMode(btn.dataset.mode);
    })
  );
  cameraButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      sfx.click();
      applyCameraMode(btn.dataset.camera);
    })
  );
  qualityButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      sfx.click();
      applyQuality(btn.dataset.quality);
    })
  );
  if (btnCamera) {
    btnCamera.addEventListener("click", () => {
      sfx.click();
      applyCameraMode(state.cameraMode === "pov" ? "topdown" : "pov");
    });
  }
  if (spectatorBarEl) {
    ["pointerdown", "mousedown", "touchstart"].forEach((ev) => {
      spectatorBarEl.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    });
  }
  if (btnSpecPrev) {
    btnSpecPrev.addEventListener("click", () => {
      sfx.click();
      cycleSpectateTarget(-1);
    });
  }
  if (btnSpecNext) {
    btnSpecNext.addEventListener("click", () => {
      sfx.click();
      cycleSpectateTarget(1);
    });
  }
  if (btnSpecMenu) {
    btnSpecMenu.addEventListener("click", () => {
      sfx.click();
      stopSpectating();
      state.status = "gameover";
      showOverlay("gameover");
    });
  }
  roomTypeButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      sfx.click();
      applyRoomType(btn.dataset.roomtype);
    })
  );
  btnCreateRoom.addEventListener("click", () => {
    sfx.click();
    createCustomRoom();
  });
  btnJoinRoom.addEventListener("click", () => {
    sfx.click();
    const code = roomCodeInputEl.value.trim();
    if (code.length < 3) {
      showRoomError("Masukkan kode ruangan minimal 3 huruf/angka.");
      roomCodeInputEl.focus();
      return;
    }
    joinRoomByCode(code);
  });
  btnCopyRoom.addEventListener("click", async () => {
    if (!state.customRoomCode) return;
    sfx.click();
    try {
      await navigator.clipboard.writeText(state.customRoomCode);
      const prev = btnCopyRoom.textContent;
      btnCopyRoom.textContent = "Tersalin!";
      setTimeout(() => {
        btnCopyRoom.textContent = prev;
      }, 1500);
    } catch (_) {
      roomCodeInputEl.select();
    }
  });
  roomCodeInputEl.addEventListener("input", () => {
    clearRoomError();
    const typed = roomCodeInputEl.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (state.customRoomCode && typed !== state.customRoomCode) {
      state.customRoomCode = "";
      state.roomOwner = "";
      state.roomCount = 0;
      updateRoomUI();
      refreshRuleControlsUI();
    }
  });

  colorSwatches.forEach((btn) =>
    btn.addEventListener("click", () => {
      sfx.click();
      applyTheme(btn.dataset.color);
    })
  );
  arenaSwatches.forEach((btn) =>
    btn.addEventListener("click", () => {
      sfx.click();
      applyArena(btn.dataset.arena);
    })
  );
  shapeButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      sfx.click();
      applyShape(btn.dataset.shape);
    })
  );
  bombButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      if (isPublicArenaMode() || isCustomRoomGuest()) return;
      sfx.click();
      state.bombsEnabled = btn.dataset.bomb === "on";
      applyToggle("bombsEnabled", STORAGE_KEYS.bombsEnabled, bombButtons, () => {
        if (!effectiveBombsEnabled()) state.bombs = [];
        else syncBombs(performance.now());
        pushCustomRoomSettings();
      });
    })
  );
  xpButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      if (isPublicArenaMode() || isCustomRoomGuest()) return;
      sfx.click();
      state.doubleXpEnabled = btn.dataset.xp === "on";
      applyToggle("doubleXpEnabled", STORAGE_KEYS.doubleXpEnabled, xpButtons, () => {
        if (!effectiveDoubleXpEnabled()) {
          state.doubleXpUntil = 0;
          updateDoubleXpUI(performance.now());
        }
        pushCustomRoomSettings();
      });
    })
  );
  auraButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      sfx.click();
      state.auraEnabled = btn.dataset.aura === "on";
      applyToggle("auraEnabled", STORAGE_KEYS.auraEnabled, auraButtons, () => {
        if (!state.auraEnabled) state.auraTrail = [];
      });
    })
  );
  auraColorSwatches.forEach((btn) =>
    btn.addEventListener("click", () => {
      sfx.click();
      applyAuraColor(btn.dataset.auracolor);
      if (!state.auraEnabled) {
        state.auraEnabled = true;
        applyToggle("auraEnabled", STORAGE_KEYS.auraEnabled, auraButtons);
      }
    })
  );
  botButtons.forEach((btn) =>
    btn.addEventListener("click", () => {
      if (isPublicArenaMode() || isCustomRoomGuest()) return;
      sfx.click();
      state.botsEnabled = btn.dataset.bot === "on";
      applyToggle("botsEnabled", STORAGE_KEYS.botsEnabled, botButtons, () => {
        if (!effectiveBotsEnabled()) state.bots = [];
        else syncBots(performance.now());
        pushCustomRoomSettings();
      });
    })
  );

  async function joinAndStartPlay(triggerBtn = btnStart) {
    if (!state.user) {
      openAuthScreen();
      return;
    }
    sfx.click();
    clearRoomError();

    if (state.playMode === "multiplayer") {
      if (state.roomType === "custom") {
        const typed = roomCodeInputEl.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (!state.customRoomCode || (typed.length >= 3 && typed !== state.customRoomCode)) {
          if (typed.length >= 3) {
            const joined = await joinRoomByCode(typed);
            if (!joined) {
              if (state.spectating) {
                stopSpectating();
                state.status = "lobby";
                showOverlay("lobby");
              }
              return;
            }
          } else {
            stopSpectating();
            state.status = "lobby";
            showOverlay("lobby");
            showRoomError("Klik 'Buat' untuk kode baru atau masukkan kode ruangan teman lalu 'Gabung'.");
            return;
          }
        }
      }
      if (triggerBtn) triggerBtn.disabled = true;
      const ok = await joinRoomByCode(activeRoomCode());
      if (triggerBtn) triggerBtn.disabled = false;
      if (!ok) {
        if (state.spectating) {
          stopSpectating();
          state.status = "lobby";
          showOverlay("lobby");
        }
        return;
      }
    }

    spawnPlayerSnake(performance.now());
  }

  btnStart.addEventListener("click", () => joinAndStartPlay(btnStart));
  if (btnSpecRespawn) {
    btnSpecRespawn.addEventListener("click", () => joinAndStartPlay(btnSpecRespawn));
  }
  if (btnSpectate) {
    btnSpectate.addEventListener("click", () => {
      sfx.click();
      startSpectating(state.lastKillerName);
    });
  }

  btnResume.addEventListener("click", () => {
    if (!state.alive) return;
    sfx.click();
    state.status = "playing";
    hideOverlay();
  });

  btnPause.addEventListener("click", () => {
    if (!state.user) return;
    sfx.click();
    if (overlayMenu.classList.contains("visible") && state.alive) {
      state.status = "playing";
      hideOverlay();
    } else if (state.spectating) {
      stopSpectating();
      state.status = "gameover";
      showOverlay("gameover");
    } else {
      state.status = state.alive ? "paused" : "lobby";
      showOverlay(state.alive ? "paused" : "lobby");
    }
  });

  btnSound.addEventListener("click", () => {
    state.muted = !state.muted;
    localStorage.setItem(STORAGE_KEYS.muted, String(state.muted));
    applyMutedUI();
    if (!state.muted) sfx.click();
  });

  // Mouse & Touch Steering on Canvas
  canvas.addEventListener("mousemove", (e) => {
    if (state.status !== "playing" || !state.alive) return;
    const rect = canvas.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width) * canvas.width - canvas.width * 0.5;
    const ry = ((e.clientY - rect.top) / rect.height) * canvas.height - canvas.height * 0.5;
    state.mouseSteerOffset = Math.max(-1, Math.min(1, rx / (canvas.width * 0.42)));
    state.mouseActive = true;
    if (Math.hypot(rx, ry) > 6) {
      state.mouseTargetAngle = Math.atan2(ry, rx);
    }
  });

  canvas.addEventListener("mousedown", (e) => {
    if (state.status === "playing" && state.alive && e.button === 0) {
      state.mouseBoost = true;
    }
  });
  window.addEventListener("mouseup", () => {
    state.mouseBoost = false;
  });

  // Boost FAB Button
  const setBtnBoost = (held) => {
    state.btnBoostHeld = held;
    btnBoost.classList.toggle("boosting", held);
  };
  btnBoost.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    setBtnBoost(true);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) =>
    btnBoost.addEventListener(ev, () => setBtnBoost(false))
  );

  // Touch Virtual Joystick on Canvas
  canvas.addEventListener(
    "touchstart",
    (e) => {
      if (state.status !== "playing" || !state.alive || e.touches.length === 0) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.touches[0].clientX - rect.left) / rect.width) * canvas.width;
      const y = ((e.touches[0].clientY - rect.top) / rect.height) * canvas.height;
      state.touchDrag = { active: true, originX: x, originY: y, currX: x, currY: y };
    },
    { passive: true }
  );

  canvas.addEventListener(
    "touchmove",
    (e) => {
      if (state.status !== "playing" || !state.alive || !state.touchDrag.active || e.touches.length === 0) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      state.touchDrag.currX = ((e.touches[0].clientX - rect.left) / rect.width) * canvas.width;
      state.touchDrag.currY = ((e.touches[0].clientY - rect.top) / rect.height) * canvas.height;
    },
    { passive: false }
  );

  const endTouchDrag = () => {
    state.touchDrag.active = false;
  };
  canvas.addEventListener("touchend", endTouchDrag);
  canvas.addEventListener("touchcancel", endTouchDrag);

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    if (isWelcomeVisible()) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        enterFromWelcome();
      }
      return;
    }

    if (!authScreenEl.classList.contains("hidden")) {
      return;
    }

    const key = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      e.preventDefault();
    }
    state.keys.add(key);

    if (key === "escape" && state.user) {
      if (overlayMenu.classList.contains("visible") && state.alive) {
        state.status = "playing";
        hideOverlay();
      } else if (state.spectating) {
        stopSpectating();
        state.status = "gameover";
        showOverlay("gameover");
      } else {
        state.status = state.alive ? "paused" : "lobby";
        showOverlay(state.alive ? "paused" : "lobby");
      }
    } else if (key === "m") {
      state.muted = !state.muted;
      localStorage.setItem(STORAGE_KEYS.muted, String(state.muted));
      applyMutedUI();
    } else if (key === "v") {
      sfx.click();
      applyCameraMode(state.cameraMode === "pov" ? "topdown" : "pov");
    } else if (state.spectating && !overlayMenu.classList.contains("visible")) {
      if (key === "arrowleft" || key === "a") {
        sfx.click();
        cycleSpectateTarget(-1);
      } else if (key === "arrowright" || key === "d") {
        sfx.click();
        cycleSpectateTarget(1);
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    state.keys.delete(e.key.toLowerCase());
  });

  window.addEventListener("pagehide", () => {
    try {
      navigator.sendBeacon("api.php?action=leave", JSON.stringify({ action: "leave", clientId: CLIENT_ID }));
    } catch (_) {}
  });

  // --- Initialize App ---
  applyTheme(state.colorKey);
  applyArena(state.arenaKey);
  applyShape(state.shapeKey);
  applyPlayMode(state.playMode);
  applyCameraMode(state.cameraMode);
  applyQuality(state.qualityKey);
  applyRoomType(state.roomType);
  applyToggle("bombsEnabled", STORAGE_KEYS.bombsEnabled, bombButtons);
  applyToggle("doubleXpEnabled", STORAGE_KEYS.doubleXpEnabled, xpButtons);
  applyToggle("auraEnabled", STORAGE_KEYS.auraEnabled, auraButtons);
  applyAuraColor(state.auraColorKey);
  applyToggle("botsEnabled", STORAGE_KEYS.botsEnabled, botButtons);
  applyMutedUI();
  updateAccountHUD();
  applyArenaRankVisibility();
  showOverlay("lobby");
  syncCanvasResolution();

  verifySavedSession().then(() => {
    syncServerState();
  });
  setInterval(() => {
    if (!state.alive && !(state.spectating && state.playMode === "multiplayer")) {
      syncServerState();
    }
  }, 5000);

  requestAnimationFrame(renderLoop);
})();
