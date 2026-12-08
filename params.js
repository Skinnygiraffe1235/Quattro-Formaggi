const PARAM_GROUPS = [
  {
    id: "bow",
    title: "Bow",
    params: [
      { key: "bowVel",       label: "Speed", longLabel: "Bow speed",       min: 0.1,  max: 1.5,  curve: "lin", unit: "",   digits: 2, pad: true },
      { key: "bowForce",     label: "Pressure", longLabel: "Bow pressure",    min: 0.2,  max: 2.0,  curve: "lin", unit: "",   digits: 2, pad: true },
      { key: "bowPos",       label: "Position", longLabel: "Bow position (distance from the bridge)",    min: 0.02, max: 0.5,  curve: "lin", unit: "",   digits: 2 },
      { key: "bowNoise",     label: "Noise", longLabel: "Bow noise",       min: 0,    max: 0.1,  curve: "lin", unit: "",   digits: 3, pad: true },
      { key: "bowAttack",    label: "Scrape", longLabel: "Scrape: bow noise at the start of each note",    min: 0,    max: 0.15,  curve: "lin", unit: "",   digits: 3 },
      { key: "bowNoiseFreq", label: "Colour", longLabel: "Bow noise colour",    min: 300,  max: 8000, curve: "log", unit: "Hz", digits: 0, pad: true },
      { key: "bowBodyMix",   label: "Body mix", longLabel: "How much bow noise goes through the body", min: 0,    max: 1,    curve: "lin", unit: "",   digits: 2 }
    ]
  },
  {
    id: "string",
    title: "String",
    params: [
      { key: "dwgC1",      label: "Mute", longLabel: "Mute: how quickly the string's vibration dies away overall; higher is more muted (DWGBowed c1)",   min: 0.05, max: 1.0,  curve: "lin", unit: "", digits: 2 },
      { key: "dwgC3",      label: "Mellow", longLabel: "Mellow: how much the bright upper harmonics are soaked up; higher is darker and rounder (DWGBowed c3)",  min: 1,    max: 60,   curve: "lin", unit: "", digits: 1 },
      { key: "impZ",       label: "Impedance",      min: 0.1,  max: 1.5,  curve: "lin", unit: "", digits: 2 },
      { key: "fB",         label: "Stiffness", longLabel: "String stiffness (inharmonicity)",  min: 0.5,  max: 5,    curve: "lin", unit: "", digits: 2 },
      { key: "detune",     label: "Detune",         min: 0,    max: 0.02, curve: "lin", unit: "", digits: 4 },
      { key: "supportAmp", label: "2nd string", longLabel: "Second string level",  min: 0,    max: 0.6,  curve: "lin", unit: "", digits: 2 },
      { key: "sineAmp",    label: "Sine", longLabel: "Sine layer level",     min: 0,    max: 0.5,  curve: "lin", unit: "", digits: 2 },
      { key: "subAmp",     label: "Sub", longLabel: "Sub layer level (an octave below)",      min: 0,    max: 0.4,  curve: "lin", unit: "", digits: 2 }
    ]
  },
  {
    id: "envelope",
    title: "Envelope",
    params: [
      { key: "attack",  label: "Attack",  min: 0.005, max: 4, curve: "log", unit: "s", digits: 3 },
      { key: "decay",   label: "Decay",   min: 0.01,  max: 4, curve: "log", unit: "s", digits: 2 },
      { key: "sustain", label: "Sustain", min: 0,     max: 1, curve: "lin", unit: "",  digits: 2 },
      { key: "release", label: "Release", min: 0.05,  max: 4, curve: "log", unit: "s", digits: 2 }
    ]
  },
  {
    id: "tone",
    title: "Tone",
    params: [
      { key: "lpf",         label: "Low-pass",     min: 500, max: 12000, curve: "log", unit: "Hz", digits: 0, pad: true },
      { key: "hpf",         label: "High-pass",    min: 20,  max: 500,   curve: "log", unit: "Hz", digits: 0 },
      { key: "lpfKeyTrack", label: "Key track", longLabel: "Low-pass key tracking", min: 0,   max: 1,     curve: "lin", unit: "",   digits: 2 },
      { key: "satDrive",    label: "Saturation",   min: 0,   max: 0.1,   curve: "lin", unit: "",   digits: 3, pad: true }
    ]
  },
  {
    id: "body",
    title: "Body",
    params: [
      { key: "bodyFreq", label: "Resonance",   min: 100,  max: 5000, curve: "log", unit: "Hz", digits: 0 },
      { key: "bodyRq",   label: "Width",       min: 0.05, max: 1.5,  curve: "lin", unit: "",   digits: 2 },
      { key: "bodyAmp",  label: "Level",       min: 0,    max: 3,    curve: "lin", unit: "",   digits: 2 },
      { key: "bodyTilt", label: "Tilt",        min: -1,   max: 1,    curve: "lin", unit: "",   digits: 2 }
    ]
  },
  {
    id: "vibrato",
    title: "Vibrato",
    params: [
      { key: "vibSpeed", label: "Rate",  min: 1, max: 9,    curve: "lin", unit: "Hz", digits: 1 },
      { key: "vibDepth", label: "Depth", min: 0, max: 0.03, curve: "lin", unit: "",   digits: 4, pad: true },
      { key: "vibRand",  label: "Drift", min: 0, max: 1,    curve: "lin", unit: "",   digits: 2 },
      { key: "vibOnset", label: "Delay", min: 0, max: 1.5,  curve: "lin", unit: "s",  digits: 2 }
    ]
  },
  {
    id: "output",
    title: "Output",
    params: [
      { key: "oscSpread", label: "Stereo", longLabel: "Stereo width", min: 0,  max: 0.4, curve: "lin", unit: "", digits: 2, pad: true },
      { key: "pan",       label: "Pan",          min: -1, max: 1,   curve: "lin", unit: "", digits: 2 }
    ]
  }
];

const MASTER_VOLUME_PARAM =
  { key: "masterVolume", label: "Volume", longLabel: "Master volume (all instruments)",
    min: -48, max: 6, curve: "lin", unit: "dB", digits: 1, shared: "master", defaultValue: 0 };

const REVERB_PARAMS = [
  { key: "reverbMix",  label: "Mix",     min: 0, max: 1, curve: "lin", unit: "", digits: 2 },
  { key: "reverbRoom", label: "Size",    min: 0, max: 1, curve: "lin", unit: "", digits: 2 },
  { key: "reverbDamp", label: "Damping", min: 0, max: 1, curve: "lin", unit: "", digits: 2 }
];

const DEFAULT_PRESETS = {
  violin1: {
    bowVel: 1.00, bowForce: 0.70, bowPos: 0.08,
    dwgC1: 0.22, dwgC3: 34, impZ: 0.55, fB: 2.0,
    supportAmp: 0.20, sineAmp: 0.09, subAmp: 0.0,
    detune: 0.003,
    attack: 0.060, decay: 0.10, sustain: 0.86, release: 0.48,
    lpf: 4800, hpf: 130, lpfKeyTrack: 0.30,
    bodyFreq: 3000, bodyRq: 0.24, bodyAmp: 0.45, bodyTilt: 0.40,
    vibSpeed: 5.5, vibDepth: 0.0095, vibRand: 0.35, vibOnset: 0.24,
    bowNoise: 0.030, bowAttack: 0.040, bowNoiseFreq: 3900,
    bowBodyMix: 0.60,
    satDrive: 0.008,
    oscSpread: 0.16,
    pan: -0.40
  },

  violin2: {
    bowVel: 0.80, bowForce: 0.78, bowPos: 0.10,
    dwgC1: 0.25, dwgC3: 29, impZ: 0.58, fB: 2.0,
    supportAmp: 0.22, sineAmp: 0.12, subAmp: 0.0,
    detune: 0.004,
    attack: 0.080, decay: 0.13, sustain: 0.80, release: 0.65,
    lpf: 4000, hpf: 100, lpfKeyTrack: 0.32,
    bodyFreq: 2500, bodyRq: 0.28, bodyAmp: 0.55, bodyTilt: 0.30,
    vibSpeed: 5.0, vibDepth: 0.01, vibRand: 0.35, vibOnset: 0.30,
    bowNoise: 0.04, bowAttack: 0.050, bowNoiseFreq: 3400,
    bowBodyMix: 0.65,
    satDrive: 0.012,
    oscSpread: 0.14,
    pan: -0.30
  },

  viola: {
    bowVel: 0.50, bowForce: 0.88, bowPos: 0.13,
    dwgC1: 0.32, dwgC3: 21, impZ: 0.68, fB: 2.2,
    supportAmp: 0.26, sineAmp: 0.20, subAmp: 0.03,
    detune: 0.006,
    attack: 0.125, decay: 0.18, sustain: 0.72, release: 1.00,
    lpf: 3000, hpf: 70, lpfKeyTrack: 0.42,
    bodyFreq: 1050, bodyRq: 0.42, bodyAmp: 0.90, bodyTilt: -0.55,
    vibSpeed: 4.5, vibDepth: 0.0115, vibRand: 0.42, vibOnset: 0.36,
    bowNoise: 0.05, bowAttack: 0.060, bowNoiseFreq: 2800,
    bowBodyMix: 0.72,
    satDrive: 0.016,
    oscSpread: 0.09,
    pan: 0.15
  },

  cello: {
    bowVel: 0.40, bowForce: 1.05, bowPos: 0.16,
    dwgC1: 0.42, dwgC3: 14, impZ: 0.82, fB: 2.5,
    supportAmp: 0.28, sineAmp: 0.28, subAmp: 0.18,
    detune: 0.0065,
    attack: 0.200, decay: 0.26, sustain: 0.62, release: 1.40,
    lpf: 2100, hpf: 40, lpfKeyTrack: 0.50,
    bodyFreq: 420, bodyRq: 0.55, bodyAmp: 1.75, bodyTilt: -0.90,
    vibSpeed: 3.8, vibDepth: 0.0145, vibRand: 0.50, vibOnset: 0.44,
    bowNoise: 0.052, bowAttack: 0.070, bowNoiseFreq: 2200,
    bowBodyMix: 0.78,
    satDrive: 0.020,
    oscSpread: 0.045,
    pan: 0.40
  }
};
