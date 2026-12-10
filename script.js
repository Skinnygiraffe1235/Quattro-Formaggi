const socket = io();

const instruments = [
  { id: "violin1", name: "Violin I",  short: "Vln I",  role: "First violin · melody",   low: 55, high: 105 },
  { id: "violin2", name: "Violin II", short: "Vln II", role: "Second violin · harmony", low: 55, high: 100 },
  { id: "viola",   name: "Viola",     short: "Viola",  role: "Viola · inner voice",     low: 48, high: 88 },
  { id: "cello",   name: "Cello",     short: "Cello",  role: "Cello · bass line",       low: 36, high: 81 }
];

const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

function noteName(midi) {
  return NOTE_NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
}

let instrumentIndex = instruments.findIndex((inst) => inst.id === "viola");
let currentInstrument = instruments[instrumentIndex].id;
let octaveShift = 0;

let macros = {
  x: 0.5,
  y: 0.5,
  space: 0.35
};

let targetX = macros.x;
let targetY = macros.y;
let targetSpace = macros.space;

const DEFAULT_SPACE = 0.35;

const DEFAULT_VELOCITY = 100 / 127;
const VELOCITY_STORAGE_KEY = "quattroFormaggi.velocity";
let velocityLevel = DEFAULT_VELOCITY;
try {
  const saved = parseFloat(localStorage.getItem(VELOCITY_STORAGE_KEY));
  if (!Number.isNaN(saved)) velocityLevel = Math.max(1 / 127, Math.min(1, saved));
} catch (err) {}

function padBrightCurve() {
  return Math.pow(macros.y, 1.45);
}

function playedVelocity() {
  const v = (0.38 + padBrightCurve() * 0.48) * (velocityLevel / DEFAULT_VELOCITY);
  return Math.max(0.02, Math.min(1, v));
}

function playedAmp() {
  return 0.16 + padBrightCurve() * 0.06;
}

const activeNotes = {};
const mouseNotes = {};
const midiNotes = {};

const keyMap = {
  a: 60, w: 61, s: 62, e: 63, d: 64,
  f: 65, t: 66, g: 67, y: 68, h: 69,
  u: 70, j: 71, k: 72, o: 73, l: 74,
  p: 75, ";": 76, "'": 77
};

const KEYMAP_SPAN = Math.max(...Object.values(keyMap)) - 60;

const PLUGIN_MIN_W = 1280;
const PLUGIN_MIN_H = 800;
const STAGE_MARGIN = 28;

let pluginWidth = PLUGIN_MIN_W;

const NARROW_ASPECT = 1.2;
const PLUGIN_MIN_W_NARROW = 900;
let narrowLayout = false;

function fitPlugin() {
  const margin = Math.min(STAGE_MARGIN, window.innerWidth * 0.03);
  const availW = window.innerWidth - margin * 2;
  const availH = window.innerHeight - margin * 2;

  const narrow = availW / availH < NARROW_ASPECT;
  const minW = narrow ? PLUGIN_MIN_W_NARROW : PLUGIN_MIN_W;

  if (narrow !== narrowLayout) {
    narrowLayout = narrow;
    document.body.classList.toggle("narrow", narrow);
    if (document.getElementById("paramGrid").children.length) {
      buildEditor();
      refreshEditor();
      if (editorIsOpen()) snapGroupLines();
    }
  }

  const scale = Math.max(
    Math.min(availH / PLUGIN_MIN_H, availW / minW, 1.5),
    0.1
  );

  const width = Math.round(Math.max(minW, availW / scale));
  const height = Math.round(Math.max(PLUGIN_MIN_H, availH / scale));

  const root = document.documentElement.style;
  root.setProperty("--scale", scale);
  root.setProperty("--plugin-w", width + "px");
  root.setProperty("--plugin-h", height + "px");

  if (width !== pluginWidth) {
    pluginWidth = width;
    if (document.querySelector(".pianoKey")) buildPianoKeyboard();
  }
}

function buildInstrumentSegments() {
  const container = document.getElementById("instrumentSegments");
  container.innerHTML = "";

  instruments.forEach((inst, index) => {
    const button = document.createElement("button");
    button.className = "segment";
    button.innerText = inst.short;
    button.addEventListener("click", () => setInstrument(index));
    container.appendChild(button);
  });
}

function updateInstrumentUI() {
  const inst = instruments[instrumentIndex];
  currentInstrument = inst.id;
  document.body.dataset.instrument = inst.id;

  refreshEditor();

  document.querySelectorAll(".segment").forEach((segment, index) => {
    segment.classList.toggle("active", index === instrumentIndex);
  });

  updateRangeIndicator();
}

function setInstrument(index) {
  if (index === instrumentIndex) return;

  const heldKeys = Object.keys(activeNotes);

  stopAllActiveNotes();

  instrumentIndex = (index + instruments.length) % instruments.length;

  updateInstrumentUI();

  heldKeys.forEach((key) => {
    playNoteForKey(key);
  });
}

function nextInstrument() {
  setInstrument(instrumentIndex + 1);
}

function previousInstrument() {
  setInstrument(instrumentIndex - 1);
}

function updateRangeIndicator() {
  const inst = instruments[instrumentIndex];
  const indicator = document.getElementById("rangeIndicator");
  const keyboard = document.getElementById("pianoKeyboard");

  const lowKey = keyboard.querySelector(`.pianoKey[data-midi="${inst.low}"]`);
  const highKey = keyboard.querySelector(`.pianoKey[data-midi="${inst.high}"]`);
  if (!lowKey || !highKey) return;

  const left = lowKey.offsetLeft;
  const right = highKey.offsetLeft + highKey.offsetWidth;

  indicator.style.left = left + "px";
  indicator.style.width = (right - left) + "px";

  document.getElementById("rangeLabel").innerText =
    noteName(inst.low) + " – " + noteName(inst.high);
}

const lastSentControls = {};

function sendControl(name, value) {
  const last = lastSentControls[name];

  if (last !== undefined && Math.abs(value - last) <= Math.abs(last) * 0.002) {
    return;
  }

  lastSentControls[name] = value;
  socket.emit("control", { name, value });
}

const CONTROL_INTERVAL_MS = 30;
let lastControlSendTime = 0;
let pendingControlTimer = null;

function sendMacroControls() {
  const now = performance.now();
  const wait = CONTROL_INTERVAL_MS - (now - lastControlSendTime);

  if (wait <= 0) {
    if (pendingControlTimer) {
      clearTimeout(pendingControlTimer);
      pendingControlTimer = null;
    }
    lastControlSendTime = now;
    sendMacroControlsNow();
  } else if (!pendingControlTimer) {
    pendingControlTimer = setTimeout(() => {
      pendingControlTimer = null;
      lastControlSendTime = performance.now();
      sendMacroControlsNow();
    }, wait);
  }
}

function resendAllControls() {
  Object.keys(lastSentControls).forEach((name) => delete lastSentControls[name]);
  sendAllPresets();
  sendMacroControlsNow();
}

function sendMacroControlsNow() {
  const aggressive = macros.x;
  const bright = macros.y;

  const brightCurve = Math.pow(bright, 1.45);

  const bowForce = 0.45 + aggressive * 0.65;
  const bowVel = 0.55 + aggressive * 0.42;
  const bowNoise = 0.015 + aggressive * 0.075;
  const satDrive = 0.003 + aggressive * 0.040;
  const vibDepth = 0.002 + aggressive * 0.014;

  const lpf = 2200 + brightCurve * 5000;
  const bowNoiseFreq = 1000 + brightCurve * 4200;
  const oscSpread = 0.04 + brightCurve * 0.14;

  const amp = playedAmp();
  const velocity = playedVelocity();

  sendControl("bowForce", bowForce);
  sendControl("bowVel", bowVel);
  sendControl("bowNoise", bowNoise);
  sendControl("satDrive", satDrive);
  sendControl("vibDepth", vibDepth);

  sendControl("lpf", lpf);
  sendControl("bowNoiseFreq", bowNoiseFreq);
  sendControl("oscSpread", oscSpread);

  sendControl("amp", amp);
  sendControl("velocity", velocity);

  sendControl("masterVol", Math.pow(10, masterParams.masterVolume / 20));

  sendControl("reverbMix", reverbParams.reverbMix);
  sendControl("reverbRoom", reverbParams.reverbRoom);
  sendControl("reverbDamp", reverbParams.reverbDamp);
}

const reverbParams = { reverbMix: 0, reverbRoom: 0, reverbDamp: 0 };

const MASTER_STORAGE_KEY = "quattroFormaggi.masterVolume";
const masterParams = { masterVolume: 0 };
try {
  const saved = parseFloat(localStorage.getItem(MASTER_STORAGE_KEY));
  if (!Number.isNaN(saved)) masterParams.masterVolume = saved;
} catch (err) {}

function applySpaceToReverb() {
  const spaceCurve = Math.pow(macros.space, 0.75);

  reverbParams.reverbMix = 0.30 + spaceCurve * 0.70;
  reverbParams.reverbRoom = 0.45 + spaceCurve * 0.52;
  reverbParams.reverbDamp = 0.60 - spaceCurve * 0.35;

  refreshReverbRows();
}

let engineIsReady = false;

function setEngineStatus(state) {
  const led = document.getElementById("engineLed");
  const text = document.getElementById("engineText");

  led.classList.toggle("ready", state === "ready");
  led.classList.toggle("waiting", state === "waiting");

  text.innerText = {
    ready: "Engine ready",
    waiting: "Waiting for engine",
    offline: "Server offline"
  }[state];
}

socket.on("connect", () => {
  setEngineStatus(engineIsReady ? "ready" : "waiting");
  resendAllControls();
});

socket.on("disconnect", () => {
  engineIsReady = false;
  setEngineStatus("offline");
});

socket.on("engineStatus", ({ ready }) => {
  if (ready && !engineIsReady) resendAllControls();
  engineIsReady = ready;
  setEngineStatus(ready ? "ready" : "waiting");
});

const xyPad = document.getElementById("xyPad");
const xyDot = document.getElementById("xyDot");
const crossH = document.getElementById("crossH");
const crossV = document.getElementById("crossV");
const spaceHalo = document.getElementById("spaceHalo");
const spaceGlow = document.querySelector(".spaceGlow");
const spaceInnerRing = document.getElementById("spaceInnerRing");
const spaceOuterRing = document.getElementById("spaceOuterRing");
const spaceWash = document.getElementById("spaceWash");
const KNOB_SWEEP = 270;
const KNOB_CIRC = 2 * Math.PI * 28;
const KNOB_ARC = KNOB_CIRC * KNOB_SWEEP / 360;

function drawKnob(id, value) {
  const v = Math.max(0, Math.min(1, value));
  document.getElementById(id + "Arc").style.strokeDasharray =
    `${v * KNOB_ARC} ${KNOB_CIRC}`;
  document.getElementById(id + "Pointer").style.transform =
    `rotate(${-KNOB_SWEEP / 2 + v * KNOB_SWEEP}deg)`;
}
const spaceRipples = [...document.querySelectorAll(".spaceRipple")];

const brightValue = document.getElementById("brightValue");
const aggrValue = document.getElementById("aggrValue");
const spaceValue = document.getElementById("spaceValue");

function updateVisuals() {
  const left = macros.x * 100 + "%";
  const top = (1 - macros.y) * 100 + "%";

  xyDot.style.left = left;
  xyDot.style.top = top;
  latchTag.style.left = left;
  latchTag.style.top = top;
  spaceHalo.style.left = left;
  spaceHalo.style.top = top;
  crossV.style.left = left;
  crossH.style.top = top;

  const value = macros.space;

  spaceGlow.style.opacity = 0.12 + value * 0.80;
  spaceGlow.style.transform = `scale(${0.55 + value * 2.1})`;

  spaceOuterRing.style.transform = `scale(${0.6 + value * 0.9})`;

  spaceInnerRing.style.transform = `scale(${0.55 + value * 0.85})`;
  spaceInnerRing.style.opacity = 0.3 + value * 0.7;

  spaceWash.style.left = left;
  spaceWash.style.top = top;
  spaceWash.style.opacity = Math.pow(value, 1.3) * 0.9;

  drawKnob("bright", macros.y);
  drawKnob("aggr", macros.x);
  drawKnob("space", value);

  brightValue.innerText = Math.round(macros.y * 100);
  aggrValue.innerText = Math.round(macros.x * 100);
  spaceValue.innerText = Math.round(value * 100);
}

let nextRipple = 0;

function emitRipple(velocity = 0.7) {
  const space = macros.space;
  const ring = spaceRipples[nextRipple];
  nextRipple = (nextRipple + 1) % spaceRipples.length;

  const duration = 600 + space * 3400;
  const endScale = 1.0 + space * 2.2;
  const strength = (0.14 + space * 0.28) * (0.6 + velocity * 0.4);

  ring.getAnimations().forEach((a) => a.cancel());

  ring.animate(
    [
      { transform: "scale(0.35)", opacity: 0 },
      { transform: "scale(0.55)", opacity: strength, offset: 0.08 },
      { transform: `scale(${endScale})`, opacity: 0 }
    ],
    {
      duration,
      easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
      fill: "forwards"
    }
  );
}

let xyAnimationFrame = null;
let spaceAnimationFrame = null;

function smoothXYUpdate() {
  macros.x += (targetX - macros.x) * 0.22;
  macros.y += (targetY - macros.y) * 0.22;

  if (
    Math.abs(targetX - macros.x) < 0.001 &&
    Math.abs(targetY - macros.y) < 0.001
  ) {
    macros.x = targetX;
    macros.y = targetY;
    xyAnimationFrame = null;
  } else {
    xyAnimationFrame = requestAnimationFrame(smoothXYUpdate);
  }

  updateVisuals();
  sendMacroControls();
}

function smoothSpaceUpdate() {
  macros.space += (targetSpace - macros.space) * 0.18;

  if (Math.abs(targetSpace - macros.space) < 0.001) {
    macros.space = targetSpace;
    spaceAnimationFrame = null;
  } else {
    spaceAnimationFrame = requestAnimationFrame(smoothSpaceUpdate);
  }

  applySpaceToReverb();
  updateVisuals();
  sendMacroControls();
}

function animateXY() {
  if (!xyAnimationFrame) {
    xyAnimationFrame = requestAnimationFrame(smoothXYUpdate);
  }
}

function setSpaceTarget(value) {
  targetSpace = Math.max(0, Math.min(1, value));

  if (!spaceAnimationFrame) {
    spaceAnimationFrame = requestAnimationFrame(smoothSpaceUpdate);
  }
}

function updateXY(event) {
  const rect = xyPad.getBoundingClientRect();

  let x = (event.clientX - rect.left) / rect.width;
  let y = (event.clientY - rect.top) / rect.height;

  x = Math.max(0, Math.min(1, x));
  y = Math.max(0, Math.min(1, y));

  targetX = x;
  targetY = 1 - y;

  animateXY();
}

let draggingXY = false;

xyPad.addEventListener("mousedown", (event) => {
  if (event.button !== 0 || event.ctrlKey) return;

  if (padLatched) {
    setLatched(false);
    return;
  }

  if (event.detail >= 2 && event.detail % 2 === 0) {
    draggingXY = false;
    randomizePatch();
    return;
  }

  draggingXY = true;
  updateXY(event);
});

document.addEventListener("pointermove", (event) => {
  if (draggingXY) {
    updateXY(event);
  } else if (padLatched && pointerIsOverPad(event)) {
    updateXY(event);
  }
});

let padLatched = false;
const latchTag = document.getElementById("latchTag");

function pointerIsOverPad(event) {
  const r = xyPad.getBoundingClientRect();
  return event.clientX >= r.left && event.clientX <= r.right &&
         event.clientY >= r.top && event.clientY <= r.bottom;
}

let latchTagTimer = null;

function setLatched(latched) {
  padLatched = latched;
  xyPad.classList.toggle("latched", latched);
  if (latched) draggingXY = false;

  clearTimeout(latchTagTimer);
  latchTag.classList.toggle("show", latched);
  if (latched) {
    latchTagTimer = setTimeout(() => latchTag.classList.remove("show"), 2000);
  }
}

xyPad.addEventListener("pointerdown", (event) => {
  const secondary = event.button === 2 || (event.button === 0 && event.ctrlKey);
  if (!secondary) return;

  event.preventDefault();
  setLatched(!padLatched);
  if (padLatched) updateXY(event);
});

xyPad.addEventListener("contextmenu", (event) => event.preventDefault());

document.addEventListener("visibilitychange", () => {
  if (document.hidden) setLatched(false);
});

document.addEventListener("mouseup", () => {
  draggingXY = false;
});

function handleSpaceWheel(event) {
  event.preventDefault();

  const delta = Math.sign(event.deltaY) * Math.min(Math.abs(event.deltaY), 40);
  setSpaceTarget(targetSpace - delta * 0.0009);
}

xyPad.addEventListener("wheel", handleSpaceWheel, { passive: false });

let targetVelocity = velocityLevel;
let velocityAnimationFrame = null;

function setVelocityTarget(v) {
  targetVelocity = Math.max(1 / 127, Math.min(1, v));
  if (!velocityAnimationFrame) {
    velocityAnimationFrame = requestAnimationFrame(smoothVelocityUpdate);
  }
}

function smoothVelocityUpdate() {
  let next = velocityLevel + (targetVelocity - velocityLevel) * 0.2;

  if (Math.abs(targetVelocity - next) < 0.002) {
    next = targetVelocity;
    velocityAnimationFrame = null;
  } else {
    velocityAnimationFrame = requestAnimationFrame(smoothVelocityUpdate);
  }

  setVelocity(next);
}

function setVelocity(v) {
  velocityLevel = Math.max(1 / 127, Math.min(1, v));
  drawKnob("vel", velocityLevel);
  document.getElementById("velValue").innerText = Math.round(velocityLevel * 127);
  try { localStorage.setItem(VELOCITY_STORAGE_KEY, String(velocityLevel)); } catch (err) {}
  sendMacroControls();
}

const KNOBS = {
  bright: { get: () => targetY,     set: (v) => { targetY = v; animateXY(); },  reset: 0.5 },
  aggr:   { get: () => targetX,     set: (v) => { targetX = v; animateXY(); },  reset: 0.5 },
  space:  { get: () => targetSpace, set: (v) => setSpaceTarget(v),              reset: DEFAULT_SPACE },
  vel:    { get: () => targetVelocity, set: (v) => { targetVelocity = v; setVelocity(v); }, reset: DEFAULT_VELOCITY }
};

Object.entries(KNOBS).forEach(([id, knob]) => {
  const el = document.getElementById(id + "Knob");
  const clamp = (v) => Math.max(0, Math.min(1, v));
  let drag = null;

  el.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    el.setPointerCapture(event.pointerId);
    el.classList.add("dragging");
    drag = { startY: event.clientY, startValue: knob.get() };
  });

  el.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
    const travel = event.shiftKey ? 600 : 150;
    knob.set(clamp(drag.startValue + (drag.startY - event.clientY) / scale / travel));
  });

  const end = () => {
    drag = null;
    el.classList.remove("dragging");
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);

  el.addEventListener("wheel", (event) => {
    event.preventDefault();
    const delta = Math.sign(event.deltaY) * Math.min(Math.abs(event.deltaY), 40);
    knob.set(clamp(knob.get() - delta * 0.0012));
  }, { passive: false });

  el.addEventListener("dblclick", () => knob.set(knob.reset));
});

function randomizePatch() {
  const heldKeys = Object.keys(activeNotes);

  const dice = document.querySelector(".randomButton svg");
  if (dice) {
    dice.animate(
      [{ transform: "rotate(0deg) scale(1)" }, { transform: "rotate(200deg) scale(1.15)", offset: 0.6 }, { transform: "rotate(360deg) scale(1)" }],
      { duration: 450, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" }
    );
  }

  stopAllActiveNotes();

  instrumentIndex = Math.floor(Math.random() * instruments.length);
  updateInstrumentUI();

  targetX = Math.random();
  targetY = Math.random();

  octaveShift = [-12, 0, 12][Math.floor(Math.random() * 3)];

  updateOctaveHighlight();
  animateXY();
  setSpaceTarget(Math.random());

  setVelocityTarget((40 + Math.random() * 87) / 127);

  heldKeys.forEach((key) => {
    playNoteForKey(key);
  });
}

function shiftOctave(direction) {
  stopAllActiveNotes();
  octaveShift = Math.max(-36, Math.min(36, octaveShift + direction * 12));
  updateOctaveHighlight();
}

function playNoteForKey(key) {
  const actualNote = keyMap[key] + octaveShift;
  const instrumentAtStart = currentInstrument;

  activeNotes[key] = {
    note: actualNote,
    instrument: instrumentAtStart
  };

  socket.emit("playNote", {
    note: actualNote,
    velocity: playedVelocity(),
    amp: playedAmp(),
    instrument: instrumentAtStart
  });

  highlightMidi(actualNote, true);
  emitRipple(playedVelocity());
  looperNoteOn(actualNote, playedVelocity(), playedAmp());
}

function stopNoteForKey(key) {
  const active = activeNotes[key];
  if (!active) return;

  socket.emit("stopNote", {
    note: active.note,
    instrument: active.instrument
  });

  highlightMidi(active.note, false);
  looperNoteOff(active.note);
  delete activeNotes[key];
}

function stopAllMouseNotes() {
  Object.keys(mouseNotes).forEach((midi) => {
    stopMouseNote(Number(midi));
  });
}

function stopAllActiveNotes() {
  Object.keys(activeNotes).forEach(stopNoteForKey);
  stopAllMouseNotes();

  Object.keys(midiNotes).forEach((midi) => {
    midiNoteOff(Number(midi));
  });
}

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  const key = event.key.toLowerCase();

  if (event.key === "Enter") {
    event.preventDefault();
    if (!event.repeat) looperPress();
    return;
  }

  if (key === "q" && looper.state === "looping") {
    if (!event.repeat) toggleQuantize();
    return;
  }

  if (key === "h" && event.shiftKey && looper.state === "looping") {
    if (!event.repeat) toggleHumanize();
    return;
  }

  if (event.key === "Tab") {
    event.preventDefault();
    if (!event.repeat) toggleEditor();
    return;
  }

  if (event.key === "Escape") {
    if (padLatched) setLatched(false);
    else if (editorIsOpen()) closeEditor();
    else if (controlsAreOpen()) closeControls();
    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    if (!event.repeat) nextInstrument();
    return;
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    if (!event.repeat) previousInstrument();
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    setSpaceTarget(targetSpace + 0.06);
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    setSpaceTarget(targetSpace - 0.06);
    return;
  }

  if (event.code === "Space") {
    event.preventDefault();
    if (!event.repeat) randomizePatch();
    return;
  }

  if (event.key === "+" || event.key === "=") {
    event.preventDefault();
    setVelocityTarget(targetVelocity + 8 / 127);
    return;
  }

  if (event.key === "-" || event.key === "_") {
    event.preventDefault();
    setVelocityTarget(targetVelocity - 8 / 127);
    return;
  }

  if (key === "z") {
    if (!event.repeat) shiftOctave(-1);
    return;
  }

  if (key === "x") {
    if (!event.repeat) shiftOctave(1);
    return;
  }

  if (!(key in keyMap)) return;
  if (activeNotes[key]) return;

  playNoteForKey(key);
});

document.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (!(key in keyMap)) return;
  stopNoteForKey(key);
});

document.addEventListener("click", (event) => {
  if (event.target.closest("button")) event.target.closest("button").blur();
});

let mouseIsDown = false;

function buildPianoKeyboard() {
  const keyboard = document.getElementById("pianoKeyboard");
  keyboard.innerHTML = "";

  const startMidi = 21;
  const endMidi = 108;
  const totalWhiteKeys = 52;
  const whiteWidth = keyboard.clientWidth / totalWhiteKeys;
  const blackWidth = whiteWidth * 0.5;

  const keysHeight = Math.round(Math.min(110, Math.max(60, whiteWidth * 3)));
  document.documentElement.style.setProperty("--keys-h", keysHeight + "px");

  const BLACK_OFFSET = { 1: -0.10, 3: 0.10, 6: -0.13, 8: 0, 10: 0.13 };

  let whiteIndex = 0;

  for (let midi = startMidi; midi <= endMidi; midi++) {
    const note = midi % 12;
    const isBlack = [1, 3, 6, 8, 10].includes(note);

    const key = document.createElement("div");
    key.classList.add("pianoKey");
    key.dataset.midi = midi;

    if (!isBlack) {
      key.classList.add("whiteKey");
      key.style.left = whiteIndex * whiteWidth + "px";
      key.style.width = whiteWidth + "px";
      whiteIndex++;

      if (note === 0) {
        const label = document.createElement("span");
        label.className = "keyLabel";
        label.innerText = noteName(midi);
        key.appendChild(label);
      }
    } else {
      key.classList.add("blackKey");
      key.style.width = blackWidth + "px";
      key.style.left =
        (whiteIndex * whiteWidth) - (blackWidth / 2) + BLACK_OFFSET[note] * whiteWidth + "px";
    }

    key.addEventListener("mousedown", () => {
      mouseIsDown = true;
      stopAllMouseNotes();
      playMouseNote(midi);
    });

    key.addEventListener("mouseenter", () => {
      if (mouseIsDown) {
        stopAllMouseNotes();
        playMouseNote(midi);
      }
    });

    key.addEventListener("mouseup", () => {
      mouseIsDown = false;
      stopAllMouseNotes();
    });

    keyboard.appendChild(key);
  }

  updateOctaveHighlight();
  updateRangeIndicator();

  Object.values(activeNotes).forEach((n) => highlightMidi(n.note, true));
  Object.keys(mouseNotes).forEach((midi) => highlightMidi(Number(midi), true));
  Object.keys(midiNotes).forEach((midi) => highlightMidi(Number(midi), true));
}

document.addEventListener("mouseup", () => {
  mouseIsDown = false;
  stopAllMouseNotes();
});

function updateOctaveHighlight() {
  const octaveStart = 60 + octaveShift;
  const octaveEnd = octaveStart + KEYMAP_SPAN;

  document.querySelectorAll(".pianoKey").forEach((key) => {
    const midi = Number(key.dataset.midi);

    key.classList.toggle("currentOctave", midi >= octaveStart && midi <= octaveEnd);
  });

  document.getElementById("octaveValue").innerText = noteName(octaveStart);
}

function playMouseNote(midi) {
  if (mouseNotes[midi]) return;

  mouseNotes[midi] = currentInstrument;

  socket.emit("playNote", {
    note: midi,
    velocity: playedVelocity(),
    amp: playedAmp(),
    instrument: currentInstrument
  });

  highlightMidi(midi, true);
  emitRipple(playedVelocity());
  looperNoteOn(midi, playedVelocity(), playedAmp());
}

function stopMouseNote(midi) {
  if (!mouseNotes[midi]) return;

  socket.emit("stopNote", {
    note: midi,
    instrument: mouseNotes[midi]
  });

  delete mouseNotes[midi];
  highlightMidi(midi, false);
  looperNoteOff(midi);
}

function highlightMidi(midi, state) {
  const key = document.querySelector('.pianoKey[data-midi="' + midi + '"]');
  if (!key) return;

  key.classList.toggle("active", state);
}

function initMIDI() {
  if (!navigator.requestMIDIAccess) {
    console.log("Web MIDI not supported in this browser.");
    return;
  }

  navigator.requestMIDIAccess().then((midiAccess) => {
    console.log("MIDI ready.");

    for (const input of midiAccess.inputs.values()) {
      input.onmidimessage = handleMIDIMessage;
      console.log("MIDI input connected:", input.name);
    }

    midiAccess.onstatechange = () => {
      for (const input of midiAccess.inputs.values()) {
        input.onmidimessage = handleMIDIMessage;
      }
    };
  }).catch((err) => {
    console.log("MIDI unavailable:", err.message);
  });
}

function handleMIDIMessage(message) {
  const [status, note, velocityRaw] = message.data;

  const command = status & 0xf0;
  const velocity = velocityRaw / 127;

  if (command === 0x90 && velocityRaw > 0) {
    midiNoteOn(note, velocity);
  }

  if (command === 0x80 || (command === 0x90 && velocityRaw === 0)) {
    midiNoteOff(note);
  }
}

function midiNoteOn(note, velocity) {
  if (midiNotes[note]) return;

  midiNotes[note] = currentInstrument;

  socket.emit("playNote", {
    note: note,
    velocity: velocity,
    amp: 0.10 + velocity * 0.18,
    instrument: currentInstrument
  });

  highlightMidi(note, true);
  emitRipple(velocity);
  looperNoteOn(note, velocity, 0.10 + velocity * 0.18);
}

function midiNoteOff(note) {
  if (!midiNotes[note]) return;

  socket.emit("stopNote", {
    note: note,
    instrument: midiNotes[note]
  });

  delete midiNotes[note];
  highlightMidi(note, false);
  looperNoteOff(note);
}

const PRESET_STORAGE_KEY = "quattroFormaggi.presetEdits.v1";

const presets = JSON.parse(JSON.stringify(DEFAULT_PRESETS));

const ALL_PARAMS = PARAM_GROUPS.flatMap((group) => group.params);
const PARAM_BY_KEY = Object.fromEntries(
  [...ALL_PARAMS, ...REVERB_PARAMS, MASTER_VOLUME_PARAM].map((p) => [p.key, p])
);

function loadPresetEdits() {
  try {
    const saved = JSON.parse(localStorage.getItem(PRESET_STORAGE_KEY) || "{}");

    Object.entries(saved).forEach(([inst, values]) => {
      if (!presets[inst]) return;
      Object.entries(values).forEach(([key, value]) => {
        if (key in presets[inst] && typeof value === "number") {
          const param = PARAM_BY_KEY[key];
          presets[inst][key] = param ? Math.max(param.min, Math.min(param.max, value)) : value;
        }
      });
    });
  } catch (err) {
    console.log("Could not load saved presets:", err.message);
  }
}

function savePresetEdits() {
  const edits = {};

  Object.entries(presets).forEach(([inst, values]) => {
    Object.entries(values).forEach(([key, value]) => {
      if (value !== DEFAULT_PRESETS[inst][key]) {
        (edits[inst] = edits[inst] || {})[key] = value;
      }
    });
  });

  try {
    localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(edits));
  } catch (err) {
    console.log("Could not save presets:", err.message);
  }
}

let saveTimer = null;

function setPresetValue(inst, key, value) {
  presets[inst][key] = value;
  socket.emit("preset", { instrument: inst, name: key, value });

  clearTimeout(saveTimer);
  saveTimer = setTimeout(savePresetEdits, 300);
}

function sendAllPresets() {
  Object.entries(presets).forEach(([inst, values]) => {
    Object.entries(values).forEach(([key, value]) => {
      socket.emit("preset", { instrument: inst, name: key, value });
    });
  });
}

function resetCurrentInstrument() {
  const inst = instruments[instrumentIndex];

  Object.entries(DEFAULT_PRESETS[inst.id]).forEach(([key, value]) => {
    if (presets[inst.id][key] !== value) setPresetValue(inst.id, key, value);
  });

  refreshEditor();
}

function toNorm(param, value) {
  if (param.curve === "log") {
    return Math.log(value / param.min) / Math.log(param.max / param.min);
  }
  return (value - param.min) / (param.max - param.min);
}

function fromNorm(param, norm) {
  const n = Math.max(0, Math.min(1, norm));
  if (param.curve === "log") {
    return param.min * Math.pow(param.max / param.min, n);
  }
  return param.min + n * (param.max - param.min);
}

function roundToDigits(param, value) {
  const f = Math.pow(10, param.digits);
  return Math.round(value * f) / f;
}

function formatValue(param, value) {
  const cents = (ratio) => 1200 * Math.log2(1 + ratio);

  switch (param.key) {
    case "sustain":
      return Math.round(value * 100) + "%";
    case "detune":
      return cents(value).toFixed(1) + " ct";
    case "vibDepth":
      return Math.round(cents(value)) + " ct";
    case "pan": {
      const p = Math.round(value * 100);
      return p === 0 ? "C" : (p < 0 ? "L" + -p : "R" + p);
    }
    case "bodyTilt": {
      const t = Math.round(value * 100);
      return t > 0 ? "+" + t : String(t);
    }
  }

  if (param.unit === "dB") {
    return (value > 0 ? "+" : "") + value.toFixed(1) + " dB";
  }

  if (param.unit === "Hz") {
    if (value >= 1000) return (value / 1000).toFixed(1) + " kHz";
    return (param.digits > 0 ? value.toFixed(param.digits) : Math.round(value)) + " Hz";
  }

  if (param.unit === "s") {
    return value < 1 ? Math.round(value * 1000) + " ms" : value.toFixed(2) + " s";
  }

  return String(Math.round(Math.max(0, Math.min(1, toNorm(param, value))) * 100));
}

const EDITOR_ROWS = [
  { cards: [{ groups: ["bow"], slots: 8 }, { groups: ["string"], slots: 8 }] },
  { cards: [{ groups: ["envelope", "vibrato"] }, { groups: ["tone", "body"] }] },
  { cards: [{ groups: ["reverb"], slots: 8 }, { groups: ["output"], slots: 8 }] }
];

const EDITOR_ROWS_NARROW = [
  { cards: [{ groups: ["bow"], slots: 8 }] },
  { cards: [{ groups: ["string"], slots: 8 }] },
  { cards: [{ groups: ["envelope", "vibrato"] }] },
  { cards: [{ groups: ["tone", "body"] }] },
  { cards: [{ groups: ["reverb"], slots: 8 }] },
  { cards: [{ groups: ["output"], slots: 8 }] }
];

const paramRows = {};

const GROUP_COLOURS = {
  bow:      "#f2c46d",
  string:   "#ff8a6b",
  envelope: "#7fd3c4",
  vibrato:  "#b79cff",
  tone:     "#6fb6ff",
  body:     "#ec8fb7",
  reverb:   "#9fdc7a",
  output:   "#d6d9df"
};

const MINI_CIRC = 2 * Math.PI * 28;
const MINI_ARC = MINI_CIRC * 0.75;

function buildEditor() {
  const grid = document.getElementById("paramGrid");
  grid.innerHTML = "";

  const groups = Object.fromEntries(PARAM_GROUPS.map((g) => [g.id, { ...g }]));
  groups.reverb = { id: "reverb", title: "Reverb", params: REVERB_PARAMS };
  groups.output.params = [MASTER_VOLUME_PARAM, ...groups.output.params];

  (narrowLayout ? EDITOR_ROWS_NARROW : EDITOR_ROWS).forEach((rowSpec) => {
    const row = document.createElement("div");
    row.className = "paramRow" + (rowSpec.alignEnd ? " alignEnd" : "");

    rowSpec.cards.forEach((cardSpec) => {
      const card = document.createElement("div");
      card.className = "paramCard";

      if (cardSpec.slots) {
        card.style.width = `calc(${cardSpec.slots} * var(--cell) + 24px)`;
      }

      cardSpec.groups.forEach((id) => {
        const group = groups[id];

        const section = document.createElement("div");
        section.className = "paramSection";
        section.style.setProperty("--group", GROUP_COLOURS[id]);

        const title = document.createElement("div");
        title.className = "paramGroupTitle";
        title.innerText = group.title;
        section.appendChild(title);

        const knobs = document.createElement("div");
        knobs.className = "cardKnobs";
        knobs.style.setProperty("--n", group.params.length);
        group.params.forEach((param) => knobs.appendChild(buildParamKnob(param, id === "reverb")));
        section.appendChild(knobs);

        card.appendChild(section);
      });

      row.appendChild(card);
    });

    grid.appendChild(row);
  });
}

function paramValue(param) {
  if (param.key in reverbParams) return reverbParams[param.key];
  if (param.key in masterParams) return masterParams[param.key];
  return presets[currentInstrument][param.key];
}

function paramDefault(param) {
  if (param.key in masterParams) return param.defaultValue;
  if (param.key in reverbParams) return null;
  return DEFAULT_PRESETS[currentInstrument][param.key];
}

function buildParamKnob(param, isReverb) {
  const el = document.createElement("div");
  el.className = "knob miniKnob";
  el.title = param.longLabel || param.label;

  el.innerHTML = `
    <div class="knobDial">
      <svg class="knobRing" viewBox="0 0 64 64" aria-hidden="true">
        <circle class="knobTrack" cx="32" cy="32" r="28"/>
        <circle class="knobArc" cx="32" cy="32" r="28"/>
        <circle class="defaultTick" r="1.8"/>
      </svg>
      <div class="knobBody"><div class="knobPointer"></div></div>
    </div>
    <div class="knobLabel">${param.label}</div>
    <div class="knobValue mono"></div>`;

  paramRows[param.key] = el;

  const getNorm = () => toNorm(param, paramValue(param));

  const setValue = (value) => {
    value = roundToDigits(param, value);

    if (isReverb) {
      reverbParams[param.key] = value;
      sendControl(param.key, value);
    } else if (param.key in masterParams) {
      masterParams[param.key] = value;
      sendControl("masterVol", Math.pow(10, value / 20));
      try { localStorage.setItem(MASTER_STORAGE_KEY, String(value)); } catch (err) {}
    } else {
      setPresetValue(currentInstrument, param.key, value);
    }

    refreshRow(param.key);
  };

  const setNorm = (n) => setValue(fromNorm(param, Math.max(0, Math.min(1, n))));

  let drag = null;

  el.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    el.setPointerCapture(event.pointerId);
    el.classList.add("dragging");
    drag = { startY: event.clientY, startNorm: getNorm() };
  });

  el.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
    const travel = event.shiftKey ? 600 : 150;
    setNorm(drag.startNorm + (drag.startY - event.clientY) / scale / travel);
  });

  const endDrag = () => {
    drag = null;
    el.classList.remove("dragging");
  };
  el.addEventListener("pointerup", endDrag);
  el.addEventListener("pointercancel", endDrag);

  el.addEventListener("wheel", (event) => {
    event.preventDefault();
    const delta = Math.sign(event.deltaY) * Math.min(Math.abs(event.deltaY), 40);
    setNorm(getNorm() - delta * 0.0012);
  }, { passive: false });

  el.addEventListener("dblclick", () => {
    if (isReverb) {
      const spaceCurve = Math.pow(macros.space, 0.75);
      const fromSpace = {
        reverbMix: 0.30 + spaceCurve * 0.70,
        reverbRoom: 0.45 + spaceCurve * 0.52,
        reverbDamp: 0.60 - spaceCurve * 0.35
      };
      setValue(fromSpace[param.key]);
    } else {
      setValue(paramDefault(param));
    }
  });

  return el;
}

function refreshRow(key) {
  const el = paramRows[key];
  if (!el) return;

  const param = PARAM_BY_KEY[key];
  const value = paramValue(param);
  const def = paramDefault(param);
  const norm = Math.max(0, Math.min(1, toNorm(param, value)));

  el.querySelector(".knobArc").style.strokeDasharray = `${norm * MINI_ARC} ${MINI_CIRC}`;
  el.querySelector(".knobPointer").style.transform = `rotate(${-135 + norm * 270}deg)`;
  el.querySelector(".knobValue").innerText = formatValue(param, value);

  const tick = el.querySelector(".defaultTick");

  if (def === null) {
    tick.style.display = "none";
    el.classList.remove("edited");
  } else {
    const a = Math.max(0, Math.min(1, toNorm(param, def))) * 1.5 * Math.PI;
    tick.style.display = "";
    tick.setAttribute("cx", 32 + 33.5 * Math.cos(a));
    tick.setAttribute("cy", 32 + 33.5 * Math.sin(a));
    el.classList.toggle("edited", Math.abs(value - def) > Math.pow(10, -param.digits) / 2);
  }
}

function refreshEditor() {
  Object.keys(paramRows).forEach(refreshRow);
}

function refreshReverbRows() {
  REVERB_PARAMS.forEach((p) => refreshRow(p.key));
}

const editorSheet = document.getElementById("editorSheet");
const editorToggle = document.getElementById("editorToggle");

function snapGroupLines() {
  const run = () => {
    const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
    const dpr = window.devicePixelRatio || 1;
    const devicePerUnit = scale * dpr;

    const lineDevicePx = Math.max(1, Math.round(1.5 * devicePerUnit));
    document.documentElement.style.setProperty("--line-w", lineDevicePx / devicePerUnit + "px");

    document.querySelectorAll(".paramSection").forEach((section) => {
      section.style.setProperty("--line-x", "0px");
      const x = section.getBoundingClientRect().left * dpr;
      section.style.setProperty("--line-x", (Math.round(x) - x) / devicePerUnit + "px");
    });
  };

  run();
  setTimeout(run, 350);
}

window.addEventListener("resize", () => {
  if (editorIsOpen()) snapGroupLines();
});

function editorIsOpen() {
  return editorSheet.classList.contains("open");
}

function openEditor() {
  setLatched(false);
  editorSheet.classList.add("open");
  editorSheet.setAttribute("aria-hidden", "false");
  editorToggle.setAttribute("aria-expanded", "true");
  document.getElementById("hoodStack").classList.add("editorOpen");
  document.getElementById("resetButton").tabIndex = 0;
  refreshEditor();
  snapGroupLines();
}

function closeEditor() {
  editorSheet.classList.remove("open");
  editorSheet.setAttribute("aria-hidden", "true");
  editorToggle.setAttribute("aria-expanded", "false");
  document.getElementById("hoodStack").classList.remove("editorOpen");
  document.getElementById("resetButton").tabIndex = -1;
}

function toggleEditor() {
  if (editorIsOpen()) closeEditor();
  else openEditor();
}

const CONTROLS_STORAGE_KEY = "quattroFormaggi.showControls";
const controlsPanel = document.getElementById("controlsPanel");
const controlsToggle = document.getElementById("controlsToggle");

function controlsAreOpen() {
  return controlsPanel.classList.contains("open");
}

function setControlsOpen(open) {
  controlsPanel.classList.toggle("open", open);
  controlsPanel.setAttribute("aria-hidden", String(!open));
  controlsToggle.setAttribute("aria-expanded", String(open));

  try {
    localStorage.setItem(CONTROLS_STORAGE_KEY, open ? "1" : "0");
  } catch (err) {}
}

function closeControls() { setControlsOpen(false); }
function toggleControls() { setControlsOpen(!controlsAreOpen()); }

function restoreControls() {
  let open = false;
  try {
    open = localStorage.getItem(CONTROLS_STORAGE_KEY) === "1";
  } catch (err) {}
  setControlsOpen(open);
}

const QUANTIZE_STORAGE_KEY = "quattroFormaggi.quantizeDivision";
const QUANTIZE_LABELS = { 2: "1/2", 3: "1/2T", 4: "1/4", 6: "1/4T", 8: "1/8", 12: "1/8T", 16: "1/16", 24: "1/16T", 32: "1/32", 48: "1/32T" };
const HUMANIZE_MS = 12;
const HUMANIZE_VELOCITY = 0.1;
let quantizeStepsPerBar = 16;
try {
  const saved = parseInt(localStorage.getItem(QUANTIZE_STORAGE_KEY), 10);
  if (QUANTIZE_LABELS[saved]) quantizeStepsPerBar = saved;
} catch (err) {}

const looper = {
  state: "idle",
  events: [],
  start: 0,
  length: 0,
  held: new Set(),
  cycleStart: 0,
  next: 0,
  playing: new Map(),
  timer: null,
  raw: [],
  quantized: false,
  humanized: false,
  humanizeSeed: 1,
  bars: 0,
  bpm: 0
};

const looperBadge = document.getElementById("looperBadge");
const looperText = document.getElementById("looperText");
const looperFill = document.getElementById("looperFill");
const quantizeButton = document.getElementById("quantizeButton");
quantizeButton.addEventListener("click", toggleQuantize);
const quantizeDivision = document.getElementById("quantizeDivision");
quantizeDivision.value = String(quantizeStepsPerBar);
const humanizeButton = document.getElementById("humanizeButton");
humanizeButton.addEventListener("click", toggleHumanize);
quantizeDivision.addEventListener("change", () => {
  setQuantizeDivision(parseInt(quantizeDivision.value, 10));
  quantizeDivision.blur();
});

function looperNoteOn(note, velocity, amp) {
  if (looper.state === "armed") {
    looper.state = "recording";
    looper.start = performance.now();
    looper.events = [];
    looper.held.clear();
    updateLooperBadge();
  }
  if (looper.state !== "recording") return;

  looper.events.push({
    t: performance.now() - looper.start, type: "on", note, velocity, amp,
    padVelocity: playedVelocity(), padAmp: playedAmp()
  });
  looper.held.add(note);
}

function looperNoteOff(note) {
  if (looper.state !== "recording" || !looper.held.has(note)) return;
  looper.events.push({ t: performance.now() - looper.start, type: "off", note });
  looper.held.delete(note);
}

function looperPress() {
  if (looper.state === "idle") {
    looper.state = "armed";
  } else if (looper.state === "armed") {
    looper.state = "idle";
  } else if (looper.state === "recording") {
    startLoop();
  } else if (looper.state === "looping") {
    stopLoop();
  }
  updateLooperBadge();
}

function startLoop() {
  const now = performance.now();
  looper.length = now - looper.start;

  looper.held.forEach((note) => looper.events.push({ t: looper.length, type: "off", note }));
  looper.held.clear();

  looper.events.sort((a, b) => a.t - b.t || (a.type === "off" ? -1 : 1));

  if (!looper.events.length || looper.length < 50) {
    looper.state = "idle";
    return;
  }

  looper.raw = looper.events.map((ev) => ({ ...ev }));
  looper.quantized = false;
  looper.humanized = false;

  looper.state = "looping";
  looper.cycleStart = now;
  looper.next = 0;

  clearInterval(looper.timer);
  looper.timer = setInterval(looperTick, 5);
  looperTick();
}

function looperTick() {
  const now = performance.now();
  const events = looper.events;

  let guard = 0;
  while (guard++ < 1000) {
    const ev = events[looper.next];
    if (looper.cycleStart + ev.t > now) break;
    playLoopEvent(ev);
    looper.next++;
    if (looper.next >= events.length) {
      looper.next = 0;
      looper.cycleStart += looper.length;
    }
  }

  looperFill.style.width = Math.min(1, (now - looper.cycleStart) / looper.length) * 100 + "%";
}

function playLoopEvent(ev) {
  if (ev.type === "on") {
    if (looper.playing.has(ev.note)) playLoopEvent({ type: "off", note: ev.note });

    looper.playing.set(ev.note, currentInstrument);
    const velocity = Math.max(0.02, Math.min(1, ev.velocity * playedVelocity() / ev.padVelocity));
    const amp = ev.amp * playedAmp() / ev.padAmp;
    socket.emit("playNote", { note: ev.note, velocity, amp, instrument: currentInstrument });
    highlightMidi(ev.note, true);
    emitRipple(velocity);
  } else {
    const instrument = looper.playing.get(ev.note);
    if (!instrument) return;
    socket.emit("stopNote", { note: ev.note, instrument });
    looper.playing.delete(ev.note);
    highlightMidi(ev.note, false);
  }
}

function loopBars(length) {
  const options = [1, 2, 4, 8, 16];
  const bpm = (bars) => (60000 * 4 * bars) / length;
  return options.find((bars) => bpm(bars) >= 70 && bpm(bars) < 140)
    || options.reduce((best, bars) => (Math.abs(bpm(bars) - 120) < Math.abs(bpm(best) - 120) ? bars : best));
}

function quantizeLoop(raw, length, stepsPerBar) {
  const bars = loopBars(length);
  const steps = bars * stepsPerBar;
  const step = length / steps;

  const out = [];
  const open = new Map();
  raw.forEach((ev) => {
    if (ev.type === "on") {
      const shift = Math.round(ev.t / step) * step - ev.t;
      const on = { ...ev, t: ev.t + shift };
      open.set(ev.note, shift);
      out.push(on);
    } else {
      const shift = open.has(ev.note) ? open.get(ev.note) : 0;
      open.delete(ev.note);
      out.push({ ...ev, t: ev.t + shift });
    }
  });

  out.forEach((ev) => { ev.t = ((ev.t % length) + length) % length; });
  out.sort((a, b) => a.t - b.t || (a.type === "off" ? -1 : 1));
  return { events: out, bars, bpm: Math.round((60000 * 4 * bars) / length) };
}

function humanizeLoop(events, length, seed) {
  let state = seed;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };

  const out = [];
  const open = new Map();
  events.forEach((ev) => {
    if (ev.type === "on") {
      const shift = (random() * 2 - 1) * HUMANIZE_MS;
      const scale = 1 + (random() * 2 - 1) * HUMANIZE_VELOCITY;
      open.set(ev.note, shift);
      out.push({ ...ev, t: ev.t + shift, velocity: Math.max(0.02, Math.min(1, ev.velocity * scale)), amp: ev.amp * scale });
    } else {
      const shift = open.has(ev.note) ? open.get(ev.note) : 0;
      open.delete(ev.note);
      out.push({ ...ev, t: ev.t + shift });
    }
  });

  out.forEach((ev) => { ev.t = ((ev.t % length) + length) % length; });
  out.sort((a, b) => a.t - b.t || (a.type === "off" ? -1 : 1));
  return out;
}

function applyQuantize() {
  if (looper.quantized) {
    const q = quantizeLoop(looper.raw, looper.length, quantizeStepsPerBar);
    looper.events = q.events;
    looper.bars = q.bars;
    looper.bpm = q.bpm;
  } else {
    looper.events = looper.raw.map((ev) => ({ ...ev }));
  }
  if (looper.humanized) {
    looper.events = humanizeLoop(looper.events, looper.length, looper.humanizeSeed);
  }

  const pos = performance.now() - looper.cycleStart;
  looper.next = looper.events.findIndex((ev) => ev.t > pos);
  if (looper.next === -1) {
    looper.next = 0;
    looper.cycleStart += looper.length;
  }

  updateLooperBadge();
}

function setQuantizeDivision(stepsPerBar) {
  quantizeStepsPerBar = stepsPerBar;
  try {
    localStorage.setItem(QUANTIZE_STORAGE_KEY, String(stepsPerBar));
  } catch (err) {}
  if (looper.state === "looping" && looper.quantized) applyQuantize();
  else updateLooperBadge();
}

function toggleQuantize() {
  if (looper.state !== "looping") return;
  looper.quantized = !looper.quantized;
  applyQuantize();
}

function toggleHumanize() {
  if (looper.state !== "looping") return;
  looper.humanized = !looper.humanized;
  if (looper.humanized) looper.humanizeSeed = 1 + Math.floor(Math.random() * 2147483646);
  applyQuantize();
}

function stopLoop() {
  clearInterval(looper.timer);
  looper.timer = null;
  [...looper.playing.keys()].forEach((note) => playLoopEvent({ type: "off", note }));
  looper.state = "idle";
}

function updateLooperBadge() {
  looperBadge.className = "looperBadge " + looper.state;
  looperText.innerText = {
    idle: "",
    armed: "Rec · play to start",
    recording: "Rec · Enter to loop",
    looping: "Loop · Enter to stop"
  }[looper.state];

  quantizeButton.classList.toggle("on", looper.state === "looping" && looper.quantized);
  quantizeButton.innerText = looper.quantized ? "Quantized" : "Quantize";
  quantizeButton.title = looper.quantized
    ? `Snapped to ${QUANTIZE_LABELS[quantizeStepsPerBar]} (${looper.bars} bar${looper.bars > 1 ? "s" : ""}, about ${looper.bpm} BPM) · Q or click for your own timing`
    : `Snap the notes to ${QUANTIZE_LABELS[quantizeStepsPerBar]} (Q)`;
  quantizeDivision.value = String(quantizeStepsPerBar);
  humanizeButton.classList.toggle("on", looper.state === "looping" && looper.humanized);
  humanizeButton.innerText = looper.humanized ? "Humanized" : "Humanize";
  if (looper.state !== "looping") looperFill.style.width = "0%";
}

const KEYS_STORAGE_KEY = "quattroFormaggi.showPianoRoll";
const pluginEl = document.getElementById("plugin");
const keysToggle = document.getElementById("keysToggle");

function setKeysVisible(visible) {
  pluginEl.classList.toggle("keysHidden", !visible);
  keysToggle.setAttribute("aria-expanded", String(visible));

  if (!visible) stopAllMouseNotes();

  try {
    localStorage.setItem(KEYS_STORAGE_KEY, visible ? "1" : "0");
  } catch (err) {}
}

function toggleKeys() {
  setKeysVisible(pluginEl.classList.contains("keysHidden"));
}

function restoreKeysVisibility() {
  let visible = true;
  try {
    visible = localStorage.getItem(KEYS_STORAGE_KEY) !== "0";
  } catch (err) {}
  setKeysVisible(visible);
}

loadPresetEdits();

window.addEventListener("resize", fitPlugin);

fitPlugin();
buildInstrumentSegments();
buildEditor();
buildPianoKeyboard();
restoreKeysVisibility();
restoreControls();
applySpaceToReverb();
updateInstrumentUI();
updateVisuals();
setVelocity(velocityLevel);
setEngineStatus("waiting");
initMIDI();
