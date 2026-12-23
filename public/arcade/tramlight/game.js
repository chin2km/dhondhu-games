(() => { const scene = document.querySelector('.scene');
"use strict";
var Tramlight = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // shim:three
  var require_three = __commonJS({
    "shim:three"(exports, module) {
      module.exports = THREE;
    }
  });

  // source/mountGame.ts
  var mountGame_exports = {};
  __export(mountGame_exports, {
    mountGame: () => mountGame
  });

  // source/catalogue.ts
  var outfit = (name, cost, colors) => {
    const [skin, hair, primary, secondary, accent, shoes] = colors.split(" ");
    return { name, cost, skin, hair, primary, secondary, accent, shoes };
  };
  var runners = [
    {
      key: "juno",
      name: "Juno Vale",
      role: "Night courier",
      cost: 0,
      story: "Delivers anything that fits in the bag, before the last tram does.",
      outfits: [
        outfit("First shift", 0, "#c98a62 #2b1d3f #ff6b4a #28324a #c8f04b #ffffff"),
        outfit("Harbour fog", 250, "#c98a62 #e9eef5 #3f8fc7 #f1ede2 #ffd23f #26324a"),
        outfit("Neon rain", 600, "#c98a62 #ff4f9a #2b2350 #35e0ff #ff4f9a #c8f04b")
      ]
    },
    {
      key: "okto",
      name: "Okto",
      role: "Retired conductor",
      cost: 400,
      story: "Unit 8 was built to check tickets. It prefers to run without one.",
      outfits: [
        outfit("Service blue", 0, "#dfe8f2 #2d3a5c #3b6fe0 #dfe8f2 #7de8ff #ffb52e"),
        outfit("Copper kettle", 300, "#e79a62 #6e3a2b #c5673d #f3d9b8 #ffe27a #3a2a2a"),
        outfit("Signal green", 650, "#e9f7ea #14483c #1f9d74 #e9f7ea #c8f04b #1b2a2a")
      ]
    },
    {
      key: "tamsin",
      name: "Tamsin Reed",
      role: "Rooftop gardener",
      cost: 900,
      story: "Knows every roof on the line, and what grows there.",
      outfits: [
        outfit("Greenhouse", 0, "#8a5a3c #3a2418 #3f9f62 #f2dfae #ff8fae #7a4a32"),
        outfit("Marigold", 350, "#8a5a3c #3a2418 #f2a01f #4a5f8c #fff3d6 #3a2a2a"),
        outfit("Midnight moss", 700, "#8a5a3c #cfe8d2 #1d4b45 #8fd6a8 #ffd23f #e9f7ea")
      ]
    },
    {
      key: "bishop",
      name: "Bishop",
      role: "Tunnel fencer",
      cost: 1600,
      story: "Nobody has seen the face under the hood. Several trains have seen the heels.",
      outfits: [
        outfit("Violet hour", 0, "#efc4a4 #1b1530 #5b3fc4 #221c3c #ffb52e #f1ede2"),
        outfit("White rook", 400, "#efc4a4 #cfd6e6 #eef1f7 #8a94ad #ff4d5e #2b3346"),
        outfit("Ember", 800, "#efc4a4 #2a1216 #b3263a #2a1a22 #ffd23f #ff8552")
      ]
    }
  ];
  var trails = [
    { name: "Dust", cost: 0, colors: ["#e8dfd0", "#cfc6b8"], rate: 14, size: 0.2, rise: 0.8 },
    { name: "Sparks", cost: 200, colors: ["#ffd23f", "#ff8552", "#fff3d6"], rate: 34, size: 0.2, rise: 2.4 },
    { name: "Petals", cost: 350, colors: ["#ff8fae", "#ffd0de", "#ffffff"], rate: 26, size: 0.28, rise: 1.5 },
    { name: "Current", cost: 600, colors: ["#35e0ff", "#c8f04b", "#a677ff"], rate: 48, size: 0.24, rise: 0.5 }
  ];
  var powerNames = {
    magnet: { name: "Magnet", effect: "Pulls tokens in from every track", color: "#ff4d5e" },
    shield: { name: "Shield", effect: "Takes one hit for you", color: "#2fd6ff" },
    double: { name: "Double fare", effect: "Doubles your distance score", color: "#ffc02e" },
    highstep: { name: "Highstep", effect: "Jumps you onto the roofs", color: "#c8f04b" }
  };
  var upgradeCosts = [150, 300, 600, 1e3];
  var baseSeconds = { magnet: 8, shield: 14, double: 10, highstep: 8 };
  var secondsAt = (kind, level) => baseSeconds[kind] + level * 2.5;
  var missionTemplates = [
    { metric: "tokens", text: "Collect # tokens in one run", base: 40, growth: 25 },
    { metric: "jumps", text: "Jump # times in one run", base: 12, growth: 6 },
    { metric: "distance", text: "Run # m without a revive", base: 500, growth: 250 },
    { metric: "slides", text: "Slide # times in one run", base: 8, growth: 5 },
    { metric: "powers", text: "Pick up # power-ups in one run", base: 2, growth: 1 },
    { metric: "closeCalls", text: "Make # close calls in one run", base: 2, growth: 1 },
    { metric: "roofMetres", text: "Run # m on train roofs in one run", base: 60, growth: 40 },
    { metric: "score", text: "Score # in one run", base: 1500, growth: 1500 }
  ];
  function missionsForSet(set) {
    return [0, 1, 2].map((offset) => {
      const template = missionTemplates[(set * 3 + offset) % missionTemplates.length];
      const goal = template.base + template.growth * Math.min(8, Math.floor((set * 3 + offset) / 4));
      return { metric: template.metric, goal, text: template.text.replace("#", goal.toLocaleString("en")) };
    });
  }
  var achievements = [
    { key: "first", name: "First departure", text: "Finish a run", reward: 50, metric: "runs", goal: 1 },
    { key: "kilometre", name: "Kilometre club", text: "Run 1,000 m in one go", reward: 100, metric: "bestDistance", goal: 1e3 },
    { key: "change", name: "Change here", text: "Reach a second world", reward: 100, metric: "worldsSeen", goal: 2 },
    { key: "line", name: "End of the line", text: "See all six worlds", reward: 300, metric: "worldsSeen", goal: 6 },
    { key: "purse", name: "Full purse", text: "Collect 1,000 tokens in total", reward: 200, metric: "tokens", goal: 1e3 },
    { key: "nerve", name: "Steady nerve", text: "Make 50 close calls in total", reward: 200, metric: "closeCalls", goal: 50 },
    { key: "crew", name: "Whole crew", text: "Unlock every runner", reward: 300, metric: "runnersOwned", goal: 4 },
    { key: "marathon", name: "Long hauler", text: "Run 42 km in total", reward: 500, metric: "distance", goal: 42e3 }
  ];

  // source/configuration.ts
  var stepSeconds = 1 / 120;
  var maximumStepsPerFrame = 24;
  var laneWidth = 2.5;
  var laneCount = 3;
  var viewDistance = 190;
  var movement = {
    startSpeed: 14.5,
    topSpeed: 32,
    speedGrowthDistance: 2600,
    laneChangeSeconds: 0.17,
    riseGravity: 38,
    fallGravity: 47.1,
    jumpVelocity: 12.4,
    highstepVelocity: 16.17,
    laneQuickening: 0.16,
    diveVelocity: -26,
    slideSeconds: 0.62,
    jumpBufferSeconds: 0.13,
    slideBufferSeconds: 0.13,
    coyoteSeconds: 0.08,
    stepUpHeight: 0.5,
    stumbleSeconds: 5
  };
  var runnerBody = {
    halfWidth: 0.36,
    halfDepth: 0.3,
    standingHeight: 1.7,
    slidingHeight: 0.75,
    footClearance: 0.18
  };
  var train = {
    roofHeight: 2.9,
    halfWidth: 1.05,
    carLength: 13,
    rampLength: 6.5,
    oncomingRatio: 0.62,
    oncomingDepartDistance: 62
  };
  var powerKinds = ["magnet", "shield", "double", "highstep"];
  var chunkLength = 30;
  var chunksPerWorld = 24;
  var worldLength = chunkLength * chunksPerWorld;
  var worldCount = 6;
  var route = [0, 4, 1, 5, 2, 3];
  var routeStep = (world, steps) => route[(route.indexOf(world) + steps) % route.length];
  var laneToX = (lane) => (lane - 1) * laneWidth;
  function speedAt(runDistance) {
    const { startSpeed, topSpeed, speedGrowthDistance } = movement;
    return topSpeed - (topSpeed - startSpeed) * Math.exp(-Math.max(0, runDistance) / speedGrowthDistance);
  }
  function difficultyAt(runDistance) {
    return 1 - Math.exp(-Math.max(0, runDistance) / 2400);
  }

  // source/AudioEngine.ts
  var songs = [
    { root: 57, tempo: 112, chords: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], lead: [12, -1, 16, 14, -1, 11, 12, -1, 7, -1, 11, 9, -1, 7, 4, -1] },
    { root: 55, tempo: 106, chords: [[0, 3, 7, 10], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 20]], lead: [15, -1, 14, 10, -1, 12, -1, 7, 10, -1, 12, -1, 14, 12, 10, -1] },
    { root: 53, tempo: 124, chords: [[0, 3, 7, 14], [8, 12, 15, 19], [5, 8, 12, 15], [7, 10, 14, 17]], lead: [12, 12, -1, 15, -1, 14, 12, -1, 19, -1, 15, 14, -1, 12, 10, -1] },
    { root: 50, tempo: 116, chords: [[0, 4, 7, 10], [10, 14, 17, 21], [5, 9, 12, 15], [0, 4, 7, 14]], lead: [7, -1, 10, 12, -1, 16, -1, 14, 12, 10, -1, 7, -1, 4, 7, -1] },
    { root: 54, tempo: 128, chords: [[0, 3, 7, 10], [5, 8, 12, 15], [8, 12, 15, 19], [10, 14, 17, 19]], lead: [12, 15, -1, 17, 19, -1, 17, 15, -1, 12, 10, -1, 12, -1, 15, -1] },
    { root: 52, tempo: 102, chords: [[0, 4, 7, 9], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 16]], lead: [16, -1, -1, 12, 14, -1, 9, -1, 12, -1, 7, 9, -1, -1, 4, -1] }
  ];
  var frequencyOf = (note) => 440 * 2 ** ((note - 69) / 12);
  var AudioEngine = class {
    constructor() {
      this.context = null;
      this.timer = 0;
      this.nextStepAt = 0;
      this.stepIndex = 0;
      this.world = 0;
      this.intensity = 0;
      this.tokenRun = 0;
      this.lastTokenAt = 0;
      this.volumes = { music: 0.6, effects: 0.8 };
    }
    /** Browsers only allow sound after a key or a tap, so this is called from one. */
    unlock() {
      if (this.context) {
        if (this.context.state === "suspended") void this.context.resume();
        return;
      }
      try {
        const context = new AudioContext({ latencyHint: "interactive" });
        this.context = context;
        const limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 6;
        limiter.connect(context.destination);
        this.music = context.createGain();
        this.effects = context.createGain();
        this.musicFilter = context.createBiquadFilter();
        this.musicFilter.type = "lowpass";
        this.musicFilter.frequency.value = 1400;
        this.music.connect(this.musicFilter).connect(limiter);
        this.effects.connect(limiter);
        this.noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = this.noise.getChannelData(0);
        for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
        this.setVolumes(this.volumes);
        this.nextStepAt = context.currentTime + 0.08;
        this.timer = window.setInterval(() => this.schedule(), 60);
      } catch {
        this.context = null;
      }
    }
    setVolumes(volumes) {
      this.volumes = { ...volumes };
      if (!this.context) return;
      const now = this.context.currentTime;
      this.music.gain.setTargetAtTime(volumes.music * volumes.music * 0.5, now, 0.05);
      this.effects.gain.setTargetAtTime(volumes.effects * volumes.effects * 0.9, now, 0.03);
    }
    setScene({ world, intensity, isMuffled }) {
      this.world = world;
      this.intensity = intensity;
      if (!this.context) return;
      this.musicFilter.frequency.setTargetAtTime(isMuffled ? 520 : 2600 + intensity * 9e3, this.context.currentTime, 0.25);
    }
    suspend() {
      void this.context?.suspend();
    }
    dispose() {
      window.clearInterval(this.timer);
      void this.context?.close();
    }
    schedule() {
      const { context } = this;
      if (!context || context.state !== "running") return;
      if (this.nextStepAt < context.currentTime) this.nextStepAt = context.currentTime + 0.03;
      while (this.nextStepAt < context.currentTime + 0.16) {
        const song = songs[this.world % songs.length];
        this.playStep(song, this.nextStepAt);
        const swing = this.stepIndex % 2 ? 0.94 : 1.06;
        this.nextStepAt += 60 / (song.tempo + this.intensity * 14) / 4 * swing;
        this.stepIndex += 1;
      }
    }
    playStep(song, at) {
      const step = this.stepIndex % 16;
      const bar = Math.floor(this.stepIndex / 16);
      const chord = song.chords[bar % 4];
      const isFull = this.intensity > 0.02;
      if (step === 0) for (const note of chord) this.tone({ at, note: song.root + note, seconds: 2, volume: 0.05, type: "sawtooth", attack: 0.25, bus: this.music, cutoff: 900 });
      if ([0, 3, 6, 10, 12].includes(step)) this.tone({ at, note: song.root - 24 + chord[step === 10 ? 2 : 0], seconds: 0.2, volume: 0.3, type: "triangle", bus: this.music });
      if (isFull && step % 4 === 0) this.thump(at);
      if (isFull && (step === 4 || step === 12)) this.hiss({ at, seconds: 0.14, volume: 0.2, frequency: 1900, bus: this.music });
      if (step % 2 === 0 || this.intensity > 0.4 && step % 4 === 3) this.hiss({ at, seconds: 0.035, volume: step % 4 === 2 ? 0.1 : 0.05, frequency: 8200, bus: this.music });
      this.tone({ at, note: song.root + 12 + chord[step * 3 % 4], seconds: 0.11, volume: 0.035 + this.intensity * 0.03, type: "square", bus: this.music, cutoff: 2400 });
      const lead = song.lead[step];
      if (lead >= 0 && bar % 8 >= 4) this.tone({ at, note: song.root + 12 + lead, seconds: 0.24, volume: 0.1, type: "triangle", bus: this.music });
    }
    tone(options) {
      const context = this.context;
      const { at, note, seconds, volume, type, bus, attack = 5e-3, slideTo, cutoff } = options;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequencyOf(note), at);
      if (slideTo !== void 0) oscillator.frequency.exponentialRampToValueAtTime(frequencyOf(slideTo), at + seconds);
      envelope.gain.setValueAtTime(1e-4, at);
      envelope.gain.linearRampToValueAtTime(volume, at + attack);
      envelope.gain.exponentialRampToValueAtTime(1e-4, at + seconds);
      if (cutoff) {
        const filter = context.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = cutoff;
        oscillator.connect(filter).connect(envelope);
      } else oscillator.connect(envelope);
      envelope.connect(bus);
      oscillator.start(at);
      oscillator.stop(at + seconds + 0.02);
    }
    thump(at) {
      const context = this.context;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.frequency.setValueAtTime(150, at);
      oscillator.frequency.exponentialRampToValueAtTime(42, at + 0.13);
      envelope.gain.setValueAtTime(0.55, at);
      envelope.gain.exponentialRampToValueAtTime(1e-4, at + 0.22);
      oscillator.connect(envelope).connect(this.music);
      oscillator.start(at);
      oscillator.stop(at + 0.24);
    }
    hiss(options) {
      const context = this.context;
      const { at, seconds, volume, frequency, bus, slideTo, type = "bandpass" } = options;
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(frequency, at);
      if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, at + seconds);
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(volume, at);
      envelope.gain.exponentialRampToValueAtTime(1e-4, at + seconds);
      source.connect(filter).connect(envelope).connect(bus);
      source.start(at, Math.random() * 0.5, seconds + 0.02);
    }
    footstep(isOnRoof) {
      if (this.context?.state !== "running") return;
      this.hiss({ at: this.context.currentTime, seconds: 0.05, volume: 0.13, frequency: isOnRoof ? 1500 : 620, bus: this.effects });
    }
    click() {
      if (this.context?.state !== "running") return;
      this.tone({ at: this.context.currentTime, note: 84, seconds: 0.06, volume: 0.09, type: "triangle", bus: this.effects });
    }
    fanfare() {
      if (this.context?.state !== "running") return;
      [72, 76, 79, 84].forEach((note, index) => this.tone({ at: this.context.currentTime + index * 0.085, note, seconds: 0.3, volume: 0.16, type: "triangle", bus: this.effects }));
    }
    react(event) {
      if (this.context?.state !== "running") return;
      const at = this.context.currentTime;
      const bus = this.effects;
      if (event === "token") {
        this.tokenRun = at - this.lastTokenAt < 0.5 ? Math.min(12, this.tokenRun + 1) : 0;
        this.lastTokenAt = at;
        const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
        this.tone({ at, note: 76 + scale[this.tokenRun], seconds: 0.13, volume: 0.12, type: "triangle", bus });
        this.tone({ at: at + 0.035, note: 88 + scale[this.tokenRun], seconds: 0.1, volume: 0.05, type: "sine", bus });
      } else if (event === "jump") this.tone({ at, note: 57, slideTo: 74, seconds: 0.18, volume: 0.17, type: "triangle", bus });
      else if (event === "highstep") this.tone({ at, note: 57, slideTo: 86, seconds: 0.32, volume: 0.2, type: "square", bus, cutoff: 2600 });
      else if (event === "land") this.hiss({ at, seconds: 0.09, volume: 0.28, frequency: 320, bus });
      else if (event === "lane") this.hiss({ at, seconds: 0.12, volume: 0.13, frequency: 900, slideTo: 2600, bus });
      else if (event === "slide" || event === "dive") this.hiss({ at, seconds: 0.4, volume: 0.2, frequency: 2400, slideTo: 600, bus });
      else if (event === "closeCall") {
        this.tone({ at, note: 83, seconds: 0.12, volume: 0.12, type: "triangle", bus });
        this.tone({ at: at + 0.07, note: 90, seconds: 0.2, volume: 0.12, type: "triangle", bus });
      } else if (event === "bump") {
        this.hiss({ at, seconds: 0.2, volume: 0.5, frequency: 260, bus });
        this.tone({ at, note: 45, slideTo: 33, seconds: 0.22, volume: 0.3, type: "square", bus, cutoff: 800 });
      } else if (event === "power") [64, 71, 76, 83].forEach((note, index) => this.tone({ at: at + index * 0.05, note, seconds: 0.26, volume: 0.13, type: "square", bus, cutoff: 3e3 }));
      else if (event === "powerEnd") this.tone({ at, note: 71, slideTo: 59, seconds: 0.3, volume: 0.1, type: "triangle", bus });
      else if (event === "shieldBreak") {
        this.hiss({ at, seconds: 0.5, volume: 0.4, frequency: 5200, slideTo: 900, bus });
        this.tone({ at, note: 88, slideTo: 52, seconds: 0.4, volume: 0.16, type: "triangle", bus });
      } else if (event === "revive") this.fanfare();
      else if (event === "crash") {
        this.hiss({ at, seconds: 0.55, volume: 0.75, frequency: 900, slideTo: 120, bus, type: "lowpass" });
        this.tone({ at, note: 50, slideTo: 24, seconds: 0.6, volume: 0.4, type: "sawtooth", bus, cutoff: 700 });
      }
    }
  };

  // source/createAdaptiveQuality.ts
  var steps = [
    { quality: "high", scale: 1 },
    { quality: "high", scale: 0.8 },
    { quality: "balanced", scale: 1 },
    { quality: "balanced", scale: 0.75 },
    { quality: "fast", scale: 1 },
    { quality: "fast", scale: 0.7 }
  ];
  function createAdaptiveQuality(apply) {
    const isLikelyFast = (navigator.hardwareConcurrency ?? 4) >= 8 && !window.matchMedia("(pointer: coarse)").matches;
    let index = isLikelyFast ? 0 : 2;
    let total = 0;
    let count = 0;
    let bestAverage = 1;
    let calmSeconds = 0;
    let raisesLeft = 2;
    let settleFrames = 40;
    const use = (next) => {
      index = next;
      settleFrames = 40;
      apply(steps[index]);
    };
    return {
      start() {
        use(index);
      },
      measure(seconds) {
        if (seconds > 0.25) return;
        if (settleFrames > 0) {
          settleFrames -= 1;
          return;
        }
        total += seconds;
        count += 1;
        if (count < 75) return;
        const average = total / count;
        total = count = 0;
        bestAverage = Math.min(bestAverage, average);
        const isBehindFastScreen = bestAverage < 95e-4 && average > 0.0122 && index < 2;
        if ((average > 0.0185 || isBehindFastScreen) && index < steps.length - 1) {
          calmSeconds = 0;
          use(index + (average > 0.03 ? Math.min(2, steps.length - 1 - index) : 1));
        } else {
          calmSeconds += average * 75;
          if (calmSeconds > 25 && index > 0 && raisesLeft > 0) {
            raisesLeft -= 1;
            calmSeconds = 0;
            use(index - 1);
          }
        }
      }
    };
  }

  // source/createControls.ts
  var keyCommands = {
    KeyA: "left",
    ArrowLeft: "left",
    KeyD: "right",
    ArrowRight: "right",
    KeyW: "jump",
    ArrowUp: "jump",
    Space: "jump",
    KeyS: "slide",
    ArrowDown: "slide",
    Escape: "pause",
    KeyP: "pause",
    Enter: "confirm",
    NumpadEnter: "confirm",
    KeyR: "revive",
    Backquote: "developer"
  };
  function createControls(options) {
    const { surface, isPlaying, onCommand } = options;
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const command = keyCommands[event.code];
      if (!command) return;
      if (isPlaying()) {
        event.preventDefault();
        if (!event.repeat) onCommand(command);
        return;
      }
      if (event.repeat || command === "left" || command === "right" || command === "jump" || command === "slide") return;
      if (command === "confirm" && event.target instanceof HTMLElement && event.target.closest("button, input")) return;
      onCommand(command);
    };
    let swipe = null;
    const swipeLength = 22;
    const onPointerDown = (event) => {
      if (event.pointerType !== "mouse") swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onPointerMove = (event) => {
      if (!swipe || swipe.id !== event.pointerId) return;
      const across = event.clientX - swipe.x;
      const down = event.clientY - swipe.y;
      if (Math.max(Math.abs(across), Math.abs(down)) < swipeLength) return;
      if (isPlaying()) onCommand(Math.abs(across) > Math.abs(down) ? across < 0 ? "left" : "right" : down < 0 ? "jump" : "slide");
      swipe = null;
    };
    const onPointerEnd = () => {
      swipe = null;
    };
    window.addEventListener("keydown", onKeyDown);
    surface.addEventListener("pointerdown", onPointerDown);
    surface.addEventListener("pointermove", onPointerMove);
    surface.addEventListener("pointerup", onPointerEnd);
    surface.addEventListener("pointercancel", onPointerEnd);
    let isGamepadAllowed = true;
    const findGamepad = () => {
      if (!isGamepadAllowed) return null;
      try {
        return navigator.getGamepads?.().find((candidate) => candidate?.connected) ?? null;
      } catch {
        isGamepadAllowed = false;
        return null;
      }
    };
    const held = /* @__PURE__ */ new Set();
    return {
      pollGamepad() {
        const pad = findGamepad();
        if (!pad) return;
        const isPressed = (index) => pad.buttons[index]?.pressed ?? false;
        const states = [
          ["left", isPressed(14) || pad.axes[0] < -0.55],
          ["right", isPressed(15) || pad.axes[0] > 0.55],
          ["jump", isPressed(12) || isPressed(0) || pad.axes[1] < -0.65],
          ["slide", isPressed(13) || isPressed(1) || pad.axes[1] > 0.65],
          ["pause", isPressed(9)],
          ["revive", isPressed(3)],
          ["confirm", isPressed(0) && !isPlaying()]
        ];
        for (const [command, isDown] of states) {
          if (isDown && !held.has(command)) {
            held.add(command);
            onCommand(command);
          } else if (!isDown) held.delete(command);
        }
      },
      dispose() {
        window.removeEventListener("keydown", onKeyDown);
      }
    };
  }

  // source/createProgressStore.ts
  var storageKey = "tramlight:save:1";
  var createEmpty = () => ({
    tokens: 0,
    best: [],
    runner: "juno",
    ownedOutfits: { juno: [0], okto: [], tamsin: [], bishop: [] },
    wornOutfit: { juno: 0, okto: 0, tamsin: 0, bishop: 0 },
    trail: 0,
    ownedTrails: [0],
    upgrades: { magnet: 0, shield: 0, double: 0, highstep: 0 },
    missionSet: 0,
    missionBest: [0, 0, 0],
    worldsReached: [0],
    startWorld: 0,
    claimed: [],
    stats: { runs: 0, distance: 0, tokens: 0, bestDistance: 0, closeCalls: 0 },
    settings: { music: 0.6, effects: 0.8, quality: "auto", isSteady: window.matchMedia("(prefers-reduced-motion: reduce)").matches, isDeveloper: false, isAutopilot: false }
  });
  function createProgressStore() {
    let data = read();
    const listeners = /* @__PURE__ */ new Set();
    function read() {
      const empty = createEmpty();
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
        if (!saved || typeof saved !== "object") return empty;
        return {
          ...empty,
          ...saved,
          ownedOutfits: { ...empty.ownedOutfits, ...saved.ownedOutfits },
          wornOutfit: { ...empty.wornOutfit, ...saved.wornOutfit },
          upgrades: { ...empty.upgrades, ...saved.upgrades },
          stats: { ...empty.stats, ...saved.stats },
          settings: { ...empty.settings, ...saved.settings }
        };
      } catch {
        return empty;
      }
    }
    function save() {
      try {
        localStorage.setItem(storageKey, JSON.stringify(data));
      } catch {
      }
      listeners.forEach((listener) => listener());
    }
    const onStorage = (event) => {
      if (event.key !== storageKey) return;
      data = read();
      listeners.forEach((listener) => listener());
    };
    window.addEventListener("storage", onStorage);
    const spend = (cost) => {
      if (data.tokens < cost) return false;
      data.tokens -= cost;
      return true;
    };
    const lifetime = () => ({
      ...data.stats,
      worldsSeen: data.worldsReached.length,
      missionSets: data.missionSet,
      runnersOwned: runners.filter(({ key }) => data.ownedOutfits[key].length > 0).length
    });
    return {
      get data() {
        return data;
      },
      get multiplier() {
        return 1 + Math.min(19, data.missionSet);
      },
      get missions() {
        return missionsForSet(data.missionSet);
      },
      lifetime,
      subscribe(listener) {
        listeners.add(listener);
      },
      powerSeconds: (kind) => secondsAt(kind, data.upgrades[kind]),
      changeSettings(change) {
        Object.assign(data.settings, change);
        save();
      },
      chooseStart(world) {
        if (data.worldsReached.includes(world) || worlds[world].isOpen) {
          data.startWorld = world;
          save();
        }
      },
      reachWorld(world) {
        if (data.worldsReached.includes(world)) return false;
        data.worldsReached = [...data.worldsReached, world].sort();
        save();
        return true;
      },
      /** Wears it, or buys it first. Says whether it worked. */
      takeOutfit({ key, index }) {
        const definition = runners.find((runner) => runner.key === key);
        if (!definition) return false;
        const owned = data.ownedOutfits[key];
        if (!owned.includes(index)) {
          if (index > 0 && !owned.includes(0)) return false;
          if (!spend(index === 0 ? definition.cost : definition.outfits[index].cost)) return false;
          owned.push(index);
        }
        data.runner = key;
        data.wornOutfit[key] = index;
        save();
        return true;
      },
      takeTrail(index) {
        if (!data.ownedTrails.includes(index)) {
          if (!spend(trails[index].cost)) return false;
          data.ownedTrails.push(index);
        }
        data.trail = index;
        save();
        return true;
      },
      upgrade(kind) {
        const cost = upgradeCosts[data.upgrades[kind]];
        if (cost === void 0 || !spend(cost)) return false;
        data.upgrades[kind] += 1;
        save();
        return true;
      },
      /** May dip below zero for a moment: this run's own tokens, added when it ends, cover it. */
      payForRevive(cost) {
        data.tokens -= cost;
        save();
      },
      finishRun(result) {
        const { stats } = data;
        stats.runs += 1;
        stats.distance += Math.floor(result.distance);
        stats.tokens += result.tokens;
        stats.closeCalls += result.closeCalls;
        stats.bestDistance = Math.max(stats.bestDistance, Math.floor(result.distance));
        data.tokens += result.tokens;
        const isBest = result.score > (data.best[0]?.score ?? 0);
        data.best = [...data.best, { score: Math.floor(result.score), distance: Math.floor(result.distance), tokens: result.tokens, at: (/* @__PURE__ */ new Date()).toISOString() }].sort((first, second) => second.score - first.score).slice(0, 5);
        const missions = missionsForSet(data.missionSet);
        data.missionBest = missions.map(({ metric, goal }, index) => {
          const reached = metric === "distance" && result.isRevived ? 0 : result[metric];
          return Math.min(goal, Math.max(data.missionBest[index] ?? 0, Math.floor(reached)));
        });
        const hasFinishedSet = missions.every(({ goal }, index) => data.missionBest[index] >= goal);
        if (hasFinishedSet) {
          data.missionSet += 1;
          data.missionBest = [0, 0, 0];
          data.tokens += 100;
        }
        const totals = lifetime();
        const unlocked = achievements.filter(({ key, metric, goal }) => !data.claimed.includes(key) && totals[metric] >= goal);
        for (const { key, reward } of unlocked) {
          data.claimed.push(key);
          data.tokens += reward;
        }
        save();
        return { isBest, hasFinishedSet, unlocked: unlocked.map(({ name }) => name) };
      },
      snapshot: () => JSON.stringify(data),
      restore(snapshot) {
        data = JSON.parse(snapshot);
        save();
      },
      erase() {
        const { settings } = data;
        data = { ...createEmpty(), settings };
        save();
      },
      dispose() {
        window.removeEventListener("storage", onStorage);
      }
    };
  }

  // source/elements.ts
  var iconPaths = {
    token: '<circle cx="12" cy="12" r="8"/><path d="M12 8.5v7"/>',
    pause: '<path d="M9 6v12M15 6v12"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    restart: '<path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M5 4.5v4h4"/>',
    home: '<path d="M5 11l7-6 7 6v8H5z"/><path d="M10 19v-5h4v5"/>',
    lock: '<rect x="6" y="11" width="12" height="8" rx="2"/><path d="M9 11V8.5a3 3 0 0 1 6 0V11"/>',
    check: '<path d="M6 12.5l4 4 8-9"/>',
    magnet: '<path d="M6 5v7a6 6 0 0 0 12 0V5M6 9h4M14 9h4M10 5v7a2 2 0 0 0 4 0V5"/>',
    shield: '<path d="M12 4l7 2.5V12c0 4-3 6.8-7 8-4-1.2-7-4-7-8V6.5z"/>',
    double: '<circle cx="9.5" cy="12" r="5"/><circle cx="14.5" cy="12" r="5"/>',
    highstep: '<path d="M12 18V6M7 11l5-5 5 5M6 20.5h12"/>',
    heart: '<path d="M12 19s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 7.600a3.800 3.800 0 0 1 7 2.200C19 14.600 12 19 12 19z"/>',
    expand: '<path d="M5 9V5h4M15 5h4v4M19 15v4h-4M9 19H5v-4"/>'
  };
  function icon(name) {
    const holder = document.createElement("span");
    holder.className = "icon";
    holder.setAttribute("aria-hidden", "true");
    holder.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>`;
    return holder;
  }
  function element(tag, options = {}, ...children) {
    const node = document.createElement(tag);
    const { className, text, label, onClick, isDisabled, isPressed, style, icon: iconName, role } = options;
    if (className) node.className = className;
    if (label) node.setAttribute("aria-label", label);
    if (role) node.setAttribute("role", role);
    if (iconName) node.append(icon(iconName));
    if (text !== void 0) node.append(text);
    if (onClick) node.addEventListener("click", onClick);
    if (isPressed !== void 0) node.setAttribute("aria-pressed", String(isPressed));
    if (node instanceof HTMLButtonElement) {
      node.type = "button";
      node.disabled = Boolean(isDisabled);
    }
    for (const [name, value] of Object.entries(style ?? {})) if (value !== void 0) node.style.setProperty(name, value);
    for (const child of children) if (child) node.append(child);
    return node;
  }
  var formatNumber = (value) => Math.floor(value).toLocaleString("en");

  // source/worlds.ts
  var THREE3 = __toESM(require_three());

  // source/createRandom.ts
  function createRandom(seed) {
    let state = seed >>> 0;
    const next = () => {
      state = state + 1831565813 >>> 0;
      let mixed = state;
      mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1);
      mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
      return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
    };
    return {
      next,
      between: (minimum, maximum) => minimum + (maximum - minimum) * next(),
      integer: (minimum, maximum) => minimum + Math.floor(next() * (maximum - minimum + 1)),
      chance: (probability) => next() < probability,
      pick: (items) => items[Math.floor(next() * items.length)]
    };
  }

  // source/ShapeBuilder.ts
  var THREE2 = __toESM(require_three());
  var import_BufferGeometryUtils = __toESM(require_three());
  var import_RoundedBoxGeometry = __toESM(require_three());
  var patternCodes = { plain: 0, windows: 1, ballast: 2, water: 3, grain: 4, asphalt: 5, foliage: 6 };
  var matrix = new THREE2.Matrix4();
  var quaternion = new THREE2.Quaternion();
  var euler = new THREE2.Euler();
  var tone = new THREE2.Color();
  var ShapeBuilder = class {
    constructor() {
      this.pieces = [];
    }
    add(source, finish2) {
      const geometry = source.index ? source.toNonIndexed() : source;
      if (geometry !== source) source.dispose();
      for (const name of Object.keys(geometry.attributes)) if (name !== "position" && name !== "normal") geometry.deleteAttribute(name);
      const { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1], glow = 0, pattern = "plain" } = finish2;
      quaternion.setFromEuler(euler.set(turn[0], turn[1], turn[2], turn[3] ?? "XYZ"));
      matrix.compose(new THREE2.Vector3(...at), quaternion, new THREE2.Vector3(...scale));
      geometry.applyMatrix4(matrix);
      const count = geometry.attributes.position.count;
      const colors = new Float32Array(count * 3);
      const surface = new Float32Array(count * 2);
      tone.set(finish2.color);
      for (let index = 0; index < count; index += 1) {
        tone.toArray(colors, index * 3);
        surface[index * 2] = glow;
        surface[index * 2 + 1] = patternCodes[pattern];
      }
      geometry.setAttribute("color", new THREE2.BufferAttribute(colors, 3));
      geometry.setAttribute("surface", new THREE2.BufferAttribute(surface, 2));
      this.pieces.push(geometry);
      return this;
    }
    box(options) {
      const { size, bevel } = options;
      return this.add(bevel ? new import_RoundedBoxGeometry.RoundedBoxGeometry(...size, 2, bevel) : new THREE2.BoxGeometry(...size), options);
    }
    tube(options) {
      const { radius, topRadius = radius, height, sides = 10 } = options;
      return this.add(new THREE2.CylinderGeometry(topRadius, radius, height, sides), options);
    }
    ball(options) {
      const { radius, detail = 14 } = options;
      return this.add(new THREE2.SphereGeometry(radius, detail, Math.max(6, Math.round(detail * 0.7))), options);
    }
    rock(options) {
      return this.add(new THREE2.IcosahedronGeometry(options.radius, options.detail ?? 1), options);
    }
    limb(options) {
      return this.add(new THREE2.CapsuleGeometry(options.radius, options.length, 4, 10), options);
    }
    ring(options) {
      const { radius, thickness, sides = 24, arc = Math.PI * 2 } = options;
      return this.add(new THREE2.TorusGeometry(radius, thickness, 7, sides, arc), options);
    }
    build() {
      const merged = (0, import_BufferGeometryUtils.mergeGeometries)(this.pieces, false);
      for (const piece of this.pieces) piece.dispose();
      this.pieces.length = 0;
      merged.computeBoundingSphere();
      return merged;
    }
  };

  // source/worlds.ts
  var worlds = [
    {
      name: "Lantern Quay",
      line: "Harbour terraces",
      swatch: "#3aa7d8",
      sunAt: [-0.55, 0.62, -0.32],
      wet: 0.12,
      dapple: 0,
      fog: [78, 215],
      day: { skyTop: "#2b78dc", skyHorizon: "#bfe4f4", sun: "#fff0d2", sunPower: 3.3, fillSky: "#bfe0ff", fillGround: "#b89a80", fillPower: 1, night: 0 },
      night: { skyTop: "#070f2c", skyHorizon: "#2d4f8e", sun: "#a9c4ff", sunPower: 2.3, fillSky: "#8fa9ec", fillGround: "#5c5470", fillPower: 1.75, night: 1 }
    },
    {
      name: "Fernway",
      line: "Garden domes",
      swatch: "#43b581",
      sunAt: [0.42, 0.8, 0.3],
      wet: 0,
      dapple: 0.35,
      fog: [74, 210],
      day: { skyTop: "#2a94cc", skyHorizon: "#dcf3cf", sun: "#fff2bd", sunPower: 3.3, fillSky: "#d3f3e2", fillGround: "#7f9460", fillPower: 0.95, night: 0 },
      night: { skyTop: "#04181d", skyHorizon: "#1f6462", sun: "#a5f0dc", sunPower: 2.1, fillSky: "#7fcabf", fillGround: "#465c4a", fillPower: 1.7, night: 1 }
    },
    {
      name: "Neon Exchange",
      line: "Tower district",
      swatch: "#9a6bff",
      sunAt: [0.5, 0.4, -0.72],
      wet: 0.35,
      dapple: 0,
      fog: [70, 205],
      day: { skyTop: "#4a55cf", skyHorizon: "#ffc9b5", sun: "#ffd2a6", sunPower: 3.1, fillSky: "#c9c4ff", fillGround: "#9a7a92", fillPower: 0.95, night: 0.35 },
      night: { skyTop: "#0c0726", skyHorizon: "#6d2f92", sun: "#c7a4ff", sunPower: 2.2, fillSky: "#a48cf0", fillGround: "#5d4080", fillPower: 1.75, night: 1 }
    },
    {
      name: "Saffron Gap",
      line: "Canyon viaduct",
      swatch: "#f08a45",
      sunAt: [-0.6, 0.5, 0.42],
      wet: 0,
      dapple: 0,
      fog: [80, 220],
      day: { skyTop: "#2f82c6", skyHorizon: "#ffdfae", sun: "#ffe0a0", sunPower: 3.5, fillSky: "#ffe6c4", fillGround: "#b06a40", fillPower: 0.9, night: 0 },
      night: { skyTop: "#150c30", skyHorizon: "#93425a", sun: "#ffb7a0", sunPower: 2.4, fillSky: "#c092c4", fillGround: "#7a4a44", fillPower: 1.7, night: 1 }
    },
    {
      name: "Kanda Lights",
      line: "Dense Tokyo street",
      swatch: "#ff4f7f",
      isOpen: true,
      sunAt: [0.38, 0.5, -0.66],
      wet: 0.85,
      dapple: 0,
      fog: [58, 190],
      day: { skyTop: "#3b3f8f", skyHorizon: "#ffb59a", sun: "#ffc79a", sunPower: 2.6, fillSky: "#b9b6ee", fillGround: "#7f6a86", fillPower: 0.95, night: 0.55 },
      night: { skyTop: "#060618", skyHorizon: "#4a2a6a", sun: "#b9b4ff", sunPower: 1.9, fillSky: "#8f86e0", fillGround: "#5a3f70", fillPower: 1.7, night: 1 }
    },
    {
      name: "Emerald Hollow",
      line: "Dense jungle track",
      swatch: "#2fae6a",
      isOpen: true,
      sunAt: [-0.3, 0.88, -0.2],
      wet: 0.25,
      dapple: 1,
      fog: [42, 165],
      day: { skyTop: "#3c9fb8", skyHorizon: "#d6efb6", sun: "#fff4c2", sunPower: 3.6, fillSky: "#bfe8b8", fillGround: "#4f6a3a", fillPower: 0.85, night: 0 },
      night: { skyTop: "#03151a", skyHorizon: "#175248", sun: "#9eeadf", sunPower: 2, fillSky: "#66b8a4", fillGround: "#2f4a38", fillPower: 1.6, night: 1 }
    }
  ];
  var middle = -chunkLength / 2;
  var bothSides = [-1, 1];
  function layTrack({ body, detail }, bed, width = 9.4, options = {}) {
    const { pattern = "ballast", sleeper = "#8d8378", isPaved = false, hasShoulders = false } = options;
    body.box({ size: [width, 0.5, chunkLength], at: [0, -0.33, middle], color: bed, pattern });
    if (hasShoulders) {
      for (const side of bothSides) body.box({ size: [1.3, 0.5, chunkLength], at: [side * (width / 2 + 0.35), -0.56, middle], turn: [0, 0, side * -0.5], color: bed, pattern });
    }
    for (let lane = 0; lane < 3; lane += 1) {
      const x = laneToX(lane);
      for (const side of bothSides) {
        const rail = x + side * 0.72;
        if (isPaved) {
          detail.box({ size: [0.22, 0.02, chunkLength], at: [rail, -0.078, middle], color: "#2c2e37" });
          body.box({ size: [0.07, 0.035, chunkLength], at: [rail, -0.068, middle], color: "#cfd6de" });
        } else {
          body.box({ size: [0.16, 0.03, chunkLength], at: [rail, -0.005, middle], color: "#5d5148" });
          body.box({ size: [0.04, 0.1, chunkLength], at: [rail, 0.05, middle], color: "#6f6259" });
          body.box({ size: [0.075, 0.045, chunkLength], at: [rail, 0.118, middle], color: "#d9e0e8" });
        }
      }
      if (isPaved) continue;
      for (let index = 0; index < 20; index += 1) {
        const at = -0.75 - index * 1.5;
        detail.box({ size: [2.05, 0.13, 0.3], at: [x, -0.07, at], color: sleeper, pattern: "grain" });
        for (const side of bothSides) detail.box({ size: [0.27, 0.035, 0.2], at: [x + side * 0.72, 0.006, at], color: "#3f3a38" });
      }
    }
  }
  function layPoles({ body, detail }, color, lamp) {
    const at = -4;
    for (const side of bothSides) {
      body.box({ size: [0.72, 0.3, 0.72], at: [side * 5.1, 0.05, at], color: "#8b8f96", pattern: "grain" });
      body.box({ size: [0.22, 9.4, 0.3], at: [side * 5.1, 4.7, at], color });
      for (const edge of bothSides) body.box({ size: [0.34, 9.4, 0.045], at: [side * 5.1, 4.7, at + edge * 0.15], color });
      detail.box({ size: [1.95, 0.08, 0.08], at: [side * 4.2, 7.25, at], turn: [0, 0, side * -0.42], color });
      detail.box({ size: [1.7, 0.08, 0.08], at: [side * 4.3, 6.85, at], color });
      detail.tube({ radius: 0.07, height: 0.34, sides: 8, at: [side * 3.42, 6.85, at], turn: [0, 0, Math.PI / 2], color: "#8a4634" });
      detail.box({ size: [1.5, 0.1, 0.16], at: [side * 4.45, 5.25, at], color });
      detail.box({ size: [0.84, 0.1, 0.36], bevel: 0.04, at: [side * 3.95, 5.17, at], color: "#30343c" });
      detail.box({ size: [0.64, 0.03, 0.24], at: [side * 3.95, 5.1, at], color: lamp, glow: 1.7 });
    }
    body.box({ size: [10.4, 0.14, 0.14], at: [0, 9.3, at], color });
    body.box({ size: [10.4, 0.1, 0.1], at: [0, 8.86, at], color });
    for (let brace = 0; brace < 8; brace += 1) detail.box({ size: [0.06, 0.6, 0.06], at: [-4.55 + brace * 1.3, 9.08, at], turn: [0, 0, brace % 2 ? 0.62 : -0.62], color });
    for (let lane = 0; lane < 3; lane += 1) {
      const x = laneToX(lane);
      detail.box({ size: [0.03, 0.03, chunkLength], at: [x, 8.3, middle], color: "#2e343d" });
      detail.box({ size: [0.03, 0.03, chunkLength], at: [x, 8.7, middle], color: "#2e343d" });
      for (let drop = 0; drop < 5; drop += 1) detail.box({ size: [0.02, 0.4, 0.02], at: [x, 8.5, -1 - drop * 6], color: "#2e343d" });
      detail.tube({ radius: 0.05, height: 0.2, sides: 6, at: [x, 8.78, at], color: "#8a4634" });
    }
  }
  function layHouse(parts, options) {
    const { body, detail, random } = parts;
    const { side, at, width, depth, height, wall, roof } = options;
    const x = side * (7.4 + depth / 2);
    body.box({ size: [depth, height, width], at: [x, height / 2 - 0.4, at], color: wall, pattern: "windows" });
    if (random.chance(0.55)) {
      body.tube({ radius: width * 0.72, topRadius: 0.05, height: 2.6, sides: 4, turn: [0, Math.PI / 4, 0], scale: [depth / width, 1, 1], at: [x, height + 0.85, at], color: roof });
      body.box({ size: [0.6, 1.7, 0.6], at: [x + side * depth * 0.2, height + 1.1, at + width * 0.22], color: "#b9654d", pattern: "grain" });
    } else {
      body.box({ size: [depth + 0.5, 0.45, width + 0.3], at: [x, height - 0.3, at], color: roof });
      body.tube({ radius: 0.9, height: 1.5, sides: 9, at: [x + side, height + 0.6, at + 1], color: "#e9e3d8" });
      for (const edge of bothSides) detail.box({ size: [0.08, 0.8, 0.08], at: [x + side + edge * 0.6, height + 0.1, at + 1], color: "#5a5f6e" });
    }
    const front = side * 7.3;
    detail.box({ size: [0.22, 0.3, width + 0.1], at: [front, height - 0.95, at], color: roof });
    detail.box({ size: [1.5, 0.12, width * 0.76], at: [front - side * 0.5, 3, at], turn: [0, 0, side * 0.24], color: random.pick(["#ff7d5c", "#ffd166", "#f4f1ea", "#4cc9b0"]) });
    detail.box({ size: [0.1, 1.9, width * 0.62], at: [front, 1.5, at], color: "#ffd9a0", glow: 0.55 });
    detail.box({ size: [0.14, 2.2, 0.9], at: [front - side * 0.02, 0.9, at + width * 0.36], color: "#5b3f33" });
    for (let level = 5.6; level < height - 2.4; level += 4.2) {
      if (!random.chance(0.6)) continue;
      detail.box({ size: [0.7, 0.08, width * 0.5], at: [front - side * 0.3, level, at], color: "#e8e2d6" });
      detail.box({ size: [0.04, 0.62, width * 0.5], at: [front - side * 0.63, level + 0.35, at], color: "#39414d" });
      detail.rock({ radius: 0.28, detail: 0, at: [front - side * 0.4, level + 0.3, at + width * 0.16], color: "#58ab5a", pattern: "foliage" });
    }
  }
  var buildQuay = (parts) => {
    const { body, detail, random } = parts;
    layTrack(parts, "#a89c94");
    layPoles(parts, "#31566e", "#ffe2a6");
    body.box({ size: [11, 1.2, chunkLength], at: [10.2, -0.8, middle], color: "#d9cdbd", pattern: "grain" });
    let along = -0.4;
    while (along > -chunkLength + 3) {
      const width = Math.min(random.between(5, 8), chunkLength + along);
      layHouse(parts, {
        side: 1,
        at: along - width / 2,
        width: width - 0.35,
        depth: random.between(6, 9),
        height: random.between(7, 15),
        wall: random.pick(["#f6b89a", "#f7d9a0", "#a9d8d0", "#f0a3a0", "#e9e2d2", "#9dbfe6"]),
        roof: random.pick(["#c4573f", "#3b6d85", "#8e4a56"])
      });
      along -= width;
    }
    body.box({ size: [15, random.between(18, 27), 13], at: [27, 9, middle + 4], color: "#c6d2dd", pattern: "windows" });
    body.box({ size: [130, 0.2, chunkLength], at: [-71, -2.6, middle], color: "#2f9fc4", pattern: "water" });
    body.box({ size: [2.4, 3, chunkLength], at: [-5.9, -1.7, middle], color: "#cbbfae", pattern: "grain" });
    for (let index = 0; index < 6; index += 1) {
      detail.tube({ radius: 0.16, height: 1, sides: 7, at: [-6.7, 0.2, -2.5 - index * 5], color: "#2f4858" });
      detail.ball({ radius: 0.2, detail: 8, at: [-6.7, 0.75, -2.5 - index * 5], color: "#2f4858" });
    }
    detail.box({ size: [0.09, 0.09, chunkLength], at: [-6.7, 0.66, middle], color: "#f2efe6" });
    detail.box({ size: [0.06, 0.06, chunkLength], at: [-6.7, 0.36, middle], color: "#f2efe6" });
    const boat = random.between(-24, -8);
    const hull = random.pick(["#ff6b5a", "#f4f1ea", "#ffc145"]);
    body.box({ size: [3, 1.5, 8], bevel: 0.5, at: [-14, -1.7, boat], color: hull });
    body.box({ size: [2, 1.5, 3], bevel: 0.2, at: [-14, -0.4, boat + 0.8], color: "#f7f4ec" });
    detail.box({ size: [2.05, 0.6, 2.2], at: [-14, -0.2, boat + 0.8], color: "#1c2c3c" });
    body.tube({ radius: 0.09, height: 7, sides: 6, at: [-14, 2.5, boat - 1], color: "#6b4d3c" });
    detail.ball({ radius: 0.28, at: [-14, 5.9, boat - 1], color: "#ffd68a", glow: 2, detail: 8 });
    for (let buoy = 0; buoy < 2; buoy += 1) {
      const at = -random.between(2, 28);
      detail.ball({ radius: 0.5, detail: 8, at: [-random.between(22, 44), -2.4, at], color: "#ff6b5a" });
    }
    if (random.chance(0.6)) {
      const crane = random.between(-22, -10);
      for (const offset of [-2.2, 2.2]) body.box({ size: [0.7, 19, 0.7], at: [-33, 6.5, crane + offset], color: "#ff8552" });
      body.box({ size: [27, 1.1, 1.5], at: [-28, 16.4, crane], color: "#ff8552" });
      body.box({ size: [3, 2.4, 3], at: [-33, 14.4, crane], color: "#f4f1ea" });
      detail.box({ size: [0.1, 8, 0.1], at: [-19, 12, crane], color: "#39414d" });
      body.box({ size: [2.6, 2.6, 6], at: [-19, 7.4, crane], color: "#3f8fc7" });
    }
  };
  var leafTones = ["#4fae5b", "#7cc355", "#2f8f63", "#a4cf52", "#f29a6b"];
  function layTree({ body, random }, x, at, size) {
    const leaves = random.pick(leafTones);
    body.tube({ radius: 0.34 * size, topRadius: 0.16 * size, height: 4.6 * size, sides: 8, at: [x, 2 * size - 0.4, at], color: "#7a5641", pattern: "grain" });
    body.tube({ radius: 0.55 * size, topRadius: 0.3 * size, height: 0.7 * size, sides: 8, at: [x, -0.1, at], color: "#6c4b39", pattern: "grain" });
    body.rock({ radius: 2 * size, at: [x, 5 * size, at], scale: [1, 0.86, 1], color: leaves, pattern: "foliage" });
    body.rock({ radius: 1.45 * size, at: [x + size, 6.2 * size, at + 0.7 * size], color: leaves, pattern: "foliage" });
    body.rock({ radius: 1.3 * size, at: [x - 1.1 * size, 5.9 * size, at - 0.6 * size], color: leaves, pattern: "foliage" });
    body.rock({ radius: 1.2 * size, at: [x + 0.3 * size, 4.6 * size, at - 1.3 * size], color: leaves, pattern: "foliage" });
    body.rock({ radius: 1.1 * size, at: [x - 0.5 * size, 4.4 * size, at + 1.3 * size], color: leaves, pattern: "foliage" });
  }
  var buildFernway = (parts) => {
    const { body, detail, random } = parts;
    layTrack(parts, "#93917c", 9.4, { hasShoulders: true });
    layPoles(parts, "#3d6a57", "#d6ffd0");
    for (const side of bothSides) {
      body.box({ size: [46, 1.4, chunkLength], at: [side * 27.6, -0.9, middle], color: "#7dbb58", pattern: "foliage" });
      body.box({ size: [1.3, 0.8, chunkLength], at: [side * 6.2, 0, middle], bevel: 0.3, color: "#4d9a4f", pattern: "foliage" });
      for (let index = 0; index < 4; index += 1) {
        layTree(parts, side * random.between(9, 13), -3 - index * 7.6 + random.between(-1, 1), random.between(0.8, 1.35));
      }
      for (let index = 0; index < 11; index += 1) {
        detail.ball({ radius: 0.17, detail: 6, at: [side * random.between(5.8, 6.7), random.between(0.45, 0.65), -random.between(1, 29)], color: random.pick(["#ff7fa3", "#ffd84d", "#ffffff", "#b58cff"]) });
      }
      for (let index = 0; index < 5; index += 1) {
        detail.rock({ radius: random.between(0.5, 1), detail: 0, scale: [1, 0.6, 1], at: [side * random.between(7.5, 16), 0.1, -random.between(1, 29)], color: random.pick(["#4d9a4f", "#69b356", "#3f8a55"]), pattern: "foliage" });
      }
      const dome = random.between(-20, -10);
      const x = side * 24;
      body.ball({ radius: 8.4, detail: 18, at: [x, -0.5, dome], color: "#a8e0dc" });
      for (let rib = 0; rib < 4; rib += 1) body.ring({ radius: 8.5, thickness: 0.17, arc: Math.PI, sides: 14, turn: [0, rib * Math.PI / 4, 0], at: [x, -0.4, dome], color: "#f7faf2" });
      body.ring({ radius: 6, thickness: 0.14, sides: 22, turn: [Math.PI / 2, 0, 0], at: [x, 5.5, dome], color: "#f7faf2" });
      body.box({ size: [10, random.between(12, 22), 9], at: [side * 41, 6, dome - 6], color: "#dfeadb", pattern: "windows" });
    }
    if (random.chance(0.7)) {
      const at = -19;
      body.ring({ radius: 6.6, thickness: 0.22, arc: Math.PI, sides: 18, scale: [1, 1.36, 1], at: [0, 0, at], color: "#f4efe0" });
      for (let index = 1; index < 10; index += 1) {
        const angle = index / 10 * Math.PI;
        body.rock({ radius: 0.85, detail: 0, at: [Math.cos(angle) * 6.6, Math.sin(angle) * 8.98, at], color: index % 2 ? "#58ab5a" : "#ff8fae", pattern: "foliage" });
      }
    }
  };
  var signColors = ["#ff4f9a", "#35e0ff", "#ffd23f", "#7dff8a", "#a677ff"];
  var buildExchange = (parts) => {
    const { body, detail, random } = parts;
    layTrack(parts, "#6c6a80");
    layPoles(parts, "#3a3960", "#c9b8ff");
    for (const side of bothSides) {
      body.box({ size: [50, 1, chunkLength], at: [side * 29.8, -0.7, middle], color: "#5a5877", pattern: "asphalt" });
      detail.box({ size: [0.14, 0.14, chunkLength], at: [side * 5.05, 0.1, middle], color: random.pick(signColors), glow: 1.7 });
      let along = 0;
      while (along > -chunkLength + 4) {
        const width = Math.min(random.between(7, 11), chunkLength + along);
        const height = random.between(17, 44);
        const depth = random.between(8, 12);
        const x = side * (7.6 + depth / 2);
        const at = along - width / 2;
        const wall = random.pick(["#5b61a8", "#7f6bc0", "#3f7da8", "#b06aa6", "#8a90c8"]);
        body.box({ size: [depth, height, width - 0.6], at: [x, height / 2 - 0.4, at], color: wall, pattern: "windows" });
        body.box({ size: [depth * 0.6, 5, width * 0.5], at: [x, height + 2, at], color: wall, pattern: "windows" });
        body.box({ size: [depth + 0.3, 0.35, width - 0.3], at: [x, height - 0.3, at], color: "#2c2b4a" });
        for (const edge of bothSides) detail.box({ size: [0.3, height, 0.3], at: [side * 7.62, height / 2 - 0.4, at + edge * (width / 2 - 0.4)], color: "#2c2b4a" });
        body.tube({ radius: 0.12, height: 7, sides: 5, at: [x, height + 7, at], color: "#dcd9ff" });
        detail.ball({ radius: 0.2, detail: 6, at: [x, height + 10.5, at], color: "#ff4d5e", glow: 2.2 });
        const sign = random.pick(signColors);
        if (random.chance(0.75)) {
          const tall = random.between(3.5, 7);
          detail.box({ size: [1.3, tall, 0.25], bevel: 0.1, at: [side * 6.9, 4.5 + tall / 2, at + width * 0.3], color: "#1d1b36" });
          for (let row = 0; row < Math.floor(tall / 1.1); row += 1) {
            detail.box({ size: [random.between(0.4, 0.95), 0.42, 0.34], at: [side * 6.9, 5.1 + row * 1.1, at + width * 0.3], color: sign, glow: 1.6 });
          }
        }
        detail.box({ size: [0.16, 0.22, width - 0.8], at: [side * 7.5, 3.5, at], color: sign, glow: 1.5 });
        detail.box({ size: [0.1, 2.5, width * 0.7], at: [side * 7.56, 1.6, at], color: "#cfd8ff", glow: 0.5 });
        along -= width;
      }
    }
    if (random.chance(0.6)) {
      body.box({ size: [18, 3, 3.6], at: [0, 13.5, -20], color: "#7f84c4", pattern: "windows" });
      detail.box({ size: [18, 0.2, 3.8], at: [0, 11.95, -20], color: random.pick(signColors), glow: 1.4 });
    }
  };
  var buildGap = (parts) => {
    const { body, detail, random } = parts;
    layTrack(parts, "#b08a6c", 9.6);
    layPoles(parts, "#6d3f33", "#ffd9a0");
    for (const side of bothSides) {
      body.box({ size: [0.5, 1, chunkLength], at: [side * 5, 0.1, middle], color: "#e8b98a", pattern: "grain" });
      for (let post = 0; post < 6; post += 1) body.box({ size: [0.62, 1.25, 0.62], at: [side * 5, 0.2, -2.5 - post * 5], color: "#d9a676", pattern: "grain" });
      for (let index = 0; index < 7; index += 1) {
        const radius = random.between(5, 9.5);
        body.rock({
          radius,
          detail: 2,
          pattern: "grain",
          scale: [1, random.between(1, 2.1), 1.1],
          turn: [0, random.between(0, 6), random.between(-0.15, 0.15)],
          at: [side * random.between(18, 31), random.between(-8, 3), -random.between(1, 29)],
          color: random.pick(["#d9713f", "#e58a4c", "#c65f3b", "#f0a264"])
        });
      }
      body.box({ size: [1.8, 26, 2.4], at: [side * 3.6, -13.5, -15], color: "#cf9468", pattern: "grain" });
      for (let index = 0; index < 3; index += 1) {
        const x = side * random.between(12, 14);
        const y = random.between(-1.5, 0);
        const at = -random.between(2, 28);
        detail.tube({ radius: 0.22, height: 1.6, sides: 7, at: [x, y, at], color: "#5f9a5c" });
        detail.tube({ radius: 0.14, height: 0.7, sides: 6, at: [x + 0.36, y + 0.3, at], color: "#5f9a5c" });
      }
    }
    body.ring({ radius: 11, thickness: 0.6, arc: Math.PI, sides: 14, turn: [0, Math.PI / 2, Math.PI], at: [0, -0.6, middle], color: "#cf9468" });
    body.box({ size: [120, 0.4, chunkLength], at: [0, -24, middle], color: "#e0a06a", pattern: "ballast" });
    body.box({ size: [11, 0.1, chunkLength], at: [0, -23.7, middle], color: "#3fb0b8", pattern: "water" });
    if (random.chance(0.5)) {
      const side = random.pick(bothSides);
      body.tube({ radius: 0.5, topRadius: 0.25, height: 26, sides: 8, at: [side * 15, 4, -12], color: "#f5f0e6" });
      for (let blade = 0; blade < 3; blade += 1) {
        const angle = blade * Math.PI * 2 / 3 + 0.4;
        body.box({ size: [0.5, 7, 0.12], at: [side * 15 + Math.sin(angle) * 3.6, 17 + Math.cos(angle) * 3.6, -11.6], turn: [0, 0, -angle], color: "#ffffff" });
      }
    }
  };
  var neon = ["#ff3d7f", "#2ee6ff", "#ffd23f", "#7dff8a", "#b08cff", "#ff7a3d", "#ffffff"];
  var streetWalls = ["#b9b4ad", "#8d95a6", "#c7b9a4", "#6f7688", "#a39a94", "#d6d1c7", "#7c8a8c", "#9a8478"];
  var buildStreet = (parts) => {
    const { body, detail, random } = parts;
    layTrack(parts, "#3b3d49", 10.4, { pattern: "asphalt", isPaved: true });
    for (const x of [-1.25, 1.25]) {
      for (let index = 0; index < 6; index += 1) detail.box({ size: [0.12, 0.012, 2.2], at: [x, -0.072, -2.5 - index * 5], color: "#e9e6dc" });
    }
    const crossing = -random.between(7, 23);
    for (let stripe = 0; stripe < 9; stripe += 1) detail.box({ size: [0.55, 0.012, 3.2], at: [-4.4 + stripe * 1.1, -0.071, crossing], color: "#f1efe6" });
    layPoles(parts, "#4a4f5c", "#ffe9c4");
    for (const side of bothSides) {
      body.box({ size: [2.6, 0.3, chunkLength], at: [side * 6.5, -0.02, middle], color: "#8f8d96", pattern: "grain" });
      detail.box({ size: [0.16, 0.32, chunkLength], at: [side * 5.24, -0.02, middle], color: "#b9b7bd" });
      detail.box({ size: [0.3, 0.02, chunkLength], at: [side * 5.75, 0.135, middle], color: "#f2c230" });
      body.box({ size: [60, 1, chunkLength], at: [side * 37.6, -0.6, middle], color: "#3f3f4c", pattern: "asphalt" });
      for (const y of [0.95, 0.6]) detail.box({ size: [0.05, 0.05, chunkLength], at: [side * 5.42, y, middle], color: "#e6e8ee" });
      for (let post = 0; post < 10; post += 1) detail.box({ size: [0.07, 0.95, 0.07], at: [side * 5.42, 0.55, -1.5 - post * 3], color: "#e6e8ee" });
      const face = side * 7.8;
      let along = -0.1;
      while (along > -chunkLength + 0.5) {
        const left = chunkLength + along;
        const width = left < 8 ? left : random.between(3.6, 6.2);
        const at = along - width / 2;
        along -= width;
        const height = random.between(9, 27);
        const depth = random.between(7, 11);
        const x = side * (7.8 + depth / 2);
        const wall = random.pick(streetWalls);
        body.box({ size: [depth, height, width - 0.16], at: [x, height / 2 - 0.2, at], color: wall, pattern: "windows" });
        body.box({ size: [depth + 0.2, 0.3, width - 0.05], at: [x, height - 0.2, at], color: "#2b2c38" });
        detail.box({ size: [0.12, 2.5, width - 0.7], at: [face - side * 0.02, 1.4, at], color: random.pick(["#ffe2b0", "#d8f4ff", "#fff3d6"]), glow: 0.55 });
        detail.box({ size: [0.14, 2.6, 0.12], at: [face - side * 0.04, 1.4, at], color: "#2b2c38" });
        detail.box({ size: [0.95, 0.1, width - 0.4], at: [face - side * 0.44, 2.95, at], turn: [0, 0, side * 0.2], color: random.pick(["#b3263a", "#1f4f7a", "#2c6e52", "#e9e2d2", "#35304a"]) });
        detail.box({ size: [0.16, 0.72, width - 0.5], at: [face - side * 0.1, 3.68, at], color: "#1b1c2a" });
        detail.box({ size: [0.2, 0.36, (width - 0.6) * random.between(0.45, 0.85)], at: [face - side * 0.13, 3.68, at], color: random.pick(neon), glow: 1.7 });
        const blades = random.integer(1, 3);
        for (let blade = 0; blade < blades; blade += 1) {
          const tall = random.between(2.4, 5.2);
          const base = random.between(4.6, Math.max(4.7, height - tall - 1));
          const z = at + (blade - (blades - 1) / 2) * (width / blades) * 0.8;
          const tone2 = random.pick(neon);
          detail.box({ size: [1.05, tall, 0.22], bevel: 0.06, at: [face - side * 0.74, base + tall / 2, z], color: "#16172a" });
          const rows = Math.max(2, Math.floor(tall / 0.85));
          for (let row = 0; row < rows; row += 1) {
            detail.box({ size: [0.62, 0.5, 0.3], at: [face - side * 0.74, base + 0.55 + row * ((tall - 0.6) / rows), z], color: tone2, glow: 1.8 });
          }
        }
        for (let level = 5; level < height - 1.5; level += 3.1) {
          if (random.chance(0.5)) detail.box({ size: [0.5, 0.5, 0.8], at: [face - side * 0.28, level, at + random.between(-0.3, 0.3) * width], color: "#d9dbe0" });
          if (random.chance(0.35)) {
            detail.box({ size: [0.62, 0.06, width - 0.6], at: [face - side * 0.3, level + 0.9, at], color: "#5a5f6e" });
            detail.box({ size: [0.04, 0.6, width - 0.6], at: [face - side * 0.6, level + 1.2, at], color: "#3b3f4c" });
          }
        }
        const top = random.next();
        if (top < 0.3) {
          body.tube({ radius: 0.9, height: 1.7, sides: 10, at: [x - side * depth * 0.2, height + 1.2, at], color: "#c9c2b4", pattern: "grain" });
          body.tube({ radius: 0.95, topRadius: 0.1, height: 0.5, sides: 10, at: [x - side * depth * 0.2, height + 2.3, at], color: "#8e877b" });
        } else if (top < 0.62) {
          const tone2 = random.pick(neon);
          body.box({ size: [0.3, 3, width - 0.8], at: [side * 8.4, height + 2.1, at], color: "#1b1c2a" });
          detail.box({ size: [0.1, 2.5, width - 1.3], at: [side * 8.22, height + 2.1, at], color: tone2, glow: 1.3 });
          detail.box({ size: [0.12, 0.5, (width - 1.6) * 0.7], at: [side * 8.2, height + 2.4, at], color: "#ffffff", glow: 1.5 });
          for (const edge of bothSides) detail.box({ size: [0.12, 1, 0.12], at: [side * 8.5, height + 0.2, at + edge * (width / 2 - 0.8)], color: "#3b3f4c" });
        } else if (top < 0.82) {
          detail.tube({ radius: 0.05, height: 4.5, sides: 5, at: [x, height + 2.2, at], color: "#d9dbe0" });
          detail.ball({ radius: 0.16, detail: 6, at: [x, height + 4.5, at], color: "#ff4d5e", glow: 2.2 });
          for (const y of [1.6, 2.6, 3.4]) detail.box({ size: [0.9, 0.04, 0.04], at: [x, height + y, at], color: "#d9dbe0" });
        } else body.box({ size: [depth * 0.5, 1.8, width * 0.5], at: [x, height + 0.7, at], color: wall, pattern: "windows" });
        const prop = random.next();
        if (prop < 0.32) {
          const shell = random.pick(["#f4f1ea", "#d83a3a", "#2f6fc2", "#f2c230"]);
          body.box({ size: [0.7, 1.8, 1], bevel: 0.05, at: [side * 7.35, 1.03, at + width * 0.24], color: shell });
          detail.box({ size: [0.05, 1.05, 0.8], at: [side * 6.98, 1.25, at + width * 0.24], color: "#eafcff", glow: 1.3 });
          detail.box({ size: [0.06, 0.2, 0.8], at: [side * 6.98, 0.45, at + width * 0.24], color: "#16172a" });
        } else if (prop < 0.55) {
          for (const offset of [-0.5, 0.5]) {
            detail.tube({ radius: 0.24, height: 0.62, sides: 9, at: [face - side * 0.55, 2.2, at + offset * (width * 0.5)], color: "#ff5a3d", glow: 1.4 });
            detail.tube({ radius: 0.13, height: 0.74, sides: 6, at: [face - side * 0.55, 2.2, at + offset * (width * 0.5)], color: "#2b2c38" });
          }
        } else if (prop < 0.75) {
          body.box({ size: [0.55, 0.45, 0.55], at: [side * 7.3, 0.36, at - width * 0.2], color: "#8a5a44", pattern: "grain" });
          detail.rock({ radius: 0.45, detail: 0, at: [side * 7.3, 0.95, at - width * 0.2], color: "#4c9a58", pattern: "foliage" });
        } else {
          detail.box({ size: [0.5, 0.9, 0.06], at: [side * 6.9, 0.58, at], turn: [0.18, 0, 0], color: "#f4f1ea" });
          detail.box({ size: [0.4, 0.3, 0.07], at: [side * 6.9, 0.7, at + 0.02], turn: [0.18, 0, 0], color: random.pick(neon), glow: 0.9 });
        }
      }
      for (let tower = 0; tower < 3; tower += 1) {
        const height = random.between(34, 78);
        const width = random.between(9, 14);
        const x = side * random.between(25, 40);
        const at = -4.5 - tower * 9.6 + random.between(-2, 2);
        body.box({ size: [width, height, width], at: [x, height / 2 - 0.4, at], color: random.pick(["#55607e", "#6b6690", "#48667c", "#7a6f8e"]), pattern: "windows" });
        detail.box({ size: [width + 0.2, 0.5, width + 0.2], at: [x, height - 1, at], color: random.pick(neon), glow: 1.2 });
        detail.ball({ radius: 0.35, detail: 6, at: [x, height + 0.3, at], color: "#ff4d5e", glow: 2.4 });
      }
      const pole = -random.between(11, 26);
      body.tube({ radius: 0.15, topRadius: 0.11, height: 9.6, sides: 8, at: [side * 6.9, 4.6, pole], color: "#77726c", pattern: "grain" });
      detail.box({ size: [1.9, 0.1, 0.1], at: [side * 6.9, 8.72, pole], color: "#4d4a48" });
      detail.box({ size: [1.5, 0.1, 0.1], at: [side * 6.9, 8.12, pole], color: "#4d4a48" });
      detail.tube({ radius: 0.3, height: 0.9, sides: 10, at: [side * 7.28, 7.3, pole], color: "#8f949c" });
      detail.box({ size: [0.5, 0.36, 0.2], at: [side * 6.6, 6.1, pole], color: "#f2c230" });
      for (const offset of [-0.85, -0.3, 0.3, 0.85]) detail.box({ size: [0.025, 0.025, chunkLength], at: [side * 6.9 + offset, 8.8, middle], color: "#20222a" });
      for (const offset of [-0.6, 0.6]) detail.box({ size: [0.03, 0.03, chunkLength], at: [side * 6.9 + offset, 8.2, middle], color: "#20222a" });
      detail.box({ size: [0.03, 0.03, 9], at: [side * 7.2, 7.9, pole + 4.6], turn: [0.14, side * 0.12, 0], color: "#20222a" });
    }
    if (random.chance(0.75)) {
      const at = -random.between(5, 25);
      detail.box({ size: [15.6, 0.03, 0.03], at: [0, 10.75, at], color: "#20222a" });
      for (let index = 0; index < 11; index += 1) {
        detail.tube({ radius: 0.24, height: 0.55, sides: 8, at: [-6.5 + index * 1.3, 10.4 - Math.sin(index / 10 * Math.PI) * 0.4, at], color: index % 2 ? "#ff4a3d" : "#fff0c8", glow: 1.6 });
      }
    }
    if (random.chance(0.45)) {
      const at = -random.between(9, 21);
      body.box({ size: [17.4, 0.5, 3], at: [0, 11.6, at], color: "#8b93a8", pattern: "grain" });
      for (const edge of bothSides) {
        detail.box({ size: [17.4, 0.08, 0.08], at: [0, 12.9, at + edge * 1.45], color: "#dfe3ec" });
        for (let post = 0; post < 12; post += 1) detail.box({ size: [0.06, 1.1, 0.06], at: [-8.2 + post * 1.49, 12.35, at + edge * 1.45], color: "#dfe3ec" });
      }
      detail.box({ size: [9, 0.9, 0.12], at: [0, 10.9, at + 1.52], color: "#16172a" });
      detail.box({ size: [8.4, 0.5, 0.14], at: [0, 10.9, at + 1.55], color: random.pick(neon), glow: 1.3 });
      for (const side of bothSides) body.box({ size: [0.7, 11.8, 0.7], at: [side * 7.9, 5.6, at], color: "#8b93a8", pattern: "grain" });
    }
  };
  var jungleTones = ["#2f7a3c", "#3f8f3a", "#256a3f", "#5aa23f", "#1f5a34", "#4a8a2c"];
  function layFern({ detail, random }, x, at, size) {
    const tone2 = random.pick(jungleTones);
    for (let blade = 0; blade < 6; blade += 1) {
      const angle = blade * 1.05 + random.next();
      const reach = 0.55 * size;
      detail.box({
        size: [0.2 * size, 0.03, 1.3 * size],
        at: [x + Math.sin(angle) * reach, 0.32 * size, at + Math.cos(angle) * reach],
        turn: [-0.5, angle, 0, "YXZ"],
        color: tone2,
        pattern: "foliage"
      });
    }
  }
  function layGiant({ body, detail, random }, x, at, size, side) {
    const height = 25 * size;
    body.tube({ radius: 1.15 * size, topRadius: 0.72 * size, height, sides: 10, at: [x, height / 2 - 0.6, at], color: "#5a4332", pattern: "grain" });
    body.tube({ radius: 1.22 * size, topRadius: 1.05 * size, height: 2.2 * size, sides: 10, at: [x, 0.5, at], color: "#3f6b34", pattern: "foliage" });
    for (let root = 0; root < 5; root += 1) {
      const angle = root * 1.26 + random.next() * 0.5;
      body.box({
        size: [0.4 * size, 1.9 * size, 2.3 * size],
        at: [x + Math.sin(angle) * 1.5 * size, 0.45 * size, at + Math.cos(angle) * 1.5 * size],
        turn: [0.36, angle, 0, "YXZ"],
        color: "#52402f",
        pattern: "grain"
      });
    }
    for (let blob = 0; blob < 6; blob += 1) {
      const radius = random.between(4, 6.4) * size;
      body.rock({
        radius,
        detail: 1,
        scale: [1, 0.62, 1],
        turn: [0, random.between(0, 6), 0],
        at: [x + random.between(-5, 5) * size - side * 2.4, random.between(21, 27.5) * size, at + random.between(-4.5, 4.5) * size],
        color: random.pick(jungleTones),
        pattern: "foliage"
      });
    }
    body.rock({ radius: 2.3 * size, detail: 1, scale: [1, 0.6, 1], at: [x + side * 2.4, 11.5 * size + 1.5, at + random.between(-1.5, 1.5)], color: random.pick(jungleTones), pattern: "foliage" });
    for (let vine = 0; vine < 3; vine += 1) {
      const length = random.between(5, 12);
      detail.tube({ radius: 0.05, height: length, sides: 5, at: [x - side * random.between(0.4, 2.6), 20 * size - length / 2, at + random.between(-3, 3)], color: "#3d6b2c" });
    }
  }
  function layPalm({ body, detail, random }, x, at, size) {
    const lean = random.between(-0.22, 0.22);
    let top = 0;
    for (let piece = 0; piece < 5; piece += 1) {
      body.tube({ radius: (0.26 - piece * 0.025) * size, topRadius: (0.24 - piece * 0.025) * size, height: 1.7 * size, sides: 7, at: [x + lean * piece * piece * 0.35, 0.6 + piece * 1.6 * size, at], turn: [0, 0, -lean * piece * 0.4], color: piece % 2 ? "#6a563c" : "#7a6546", pattern: "grain" });
      top = 0.6 + piece * 1.6 * size + 0.8 * size;
    }
    const crownX = x + lean * 16 * 0.35;
    for (let frond = 0; frond < 8; frond += 1) {
      const angle = frond * 0.785 + random.next() * 0.3;
      detail.box({
        size: [0.55 * size, 0.05, 3.4 * size],
        at: [crownX + Math.sin(angle) * 1.5 * size, top - 0.45 * size, at + Math.cos(angle) * 1.5 * size],
        turn: [0.42, angle, 0, "YXZ"],
        color: random.pick(jungleTones),
        pattern: "foliage"
      });
    }
    detail.ball({ radius: 0.22 * size, detail: 6, at: [crownX + 0.2, top - 0.3, at], color: "#8a5a2c" });
  }
  var buildJungle = (parts) => {
    const { body, detail, random } = parts;
    layTrack(parts, "#6f6a4c", 9.4, { sleeper: "#5d6b45", hasShoulders: true });
    for (let patch = 0; patch < 9; patch += 1) {
      detail.rock({ radius: random.between(0.35, 0.7), detail: 0, scale: [1.5, 0.16, 1.3], at: [random.pick([-3.75, -1.25, 1.25, 3.75]) + random.between(-0.3, 0.3), -0.07, -random.between(1, 29)], color: random.pick(jungleTones), pattern: "foliage" });
    }
    for (const side of bothSides) {
      body.box({ size: [60, 1.6, chunkLength], at: [side * 35.6, -1, middle], color: "#3f6b34", pattern: "foliage" });
      for (let mound = 0; mound < 6; mound += 1) {
        body.rock({ radius: random.between(3, 6), detail: 1, scale: [1.3, 0.32, 1.2], at: [side * random.between(9, 22), -0.5, -random.between(1, 29)], color: random.pick(["#3c6a30", "#4c7a36", "#345c2e"]), pattern: "foliage" });
      }
      for (let fern = 0; fern < 14; fern += 1) layFern(parts, side * random.between(5.7, 8.4), -random.between(0.5, 29.5), random.between(0.6, 1.3));
      for (let tree = 0; tree < 4; tree += 1) layGiant(parts, side * random.between(9, 13), -3.6 - tree * 7.4 + random.between(-1.4, 1.4), random.between(0.85, 1.3), side);
      for (let tree = 0; tree < 5; tree += 1) {
        const x = side * random.between(18, 36);
        const at = -random.between(1, 29);
        const height = random.between(20, 34);
        body.tube({ radius: 1.1, topRadius: 0.7, height, sides: 7, at: [x, height / 2 - 1, at], color: "#4a3a2c", pattern: "grain" });
        body.rock({ radius: random.between(7, 11), detail: 1, scale: [1, 0.6, 1], at: [x, height, at], color: random.pick(jungleTones), pattern: "foliage" });
      }
      for (let palm = 0; palm < 2; palm += 1) layPalm(parts, side * random.between(6.6, 8.2), -random.between(2, 28), random.between(0.8, 1.15));
      for (let bush = 0; bush < 7; bush += 1) {
        const radius = random.between(0.6, 1.3);
        detail.rock({ radius, detail: 1, scale: [1.2, 0.7, 1.1], at: [side * random.between(6.4, 12), radius * 0.35, -random.between(1, 29)], color: random.pick(jungleTones), pattern: "foliage" });
      }
      for (let stone = 0; stone < 3; stone += 1) {
        const radius = random.between(0.5, 1.2);
        const x = side * random.between(5.9, 8.5);
        const at = -random.between(1, 29);
        body.rock({ radius, detail: 1, scale: [1.2, 0.7, 1], turn: [0, random.between(0, 6), 0], at: [x, radius * 0.25, at], color: "#7f8676", pattern: "grain" });
        detail.rock({ radius: radius * 0.7, detail: 0, scale: [1.2, 0.3, 1], at: [x, radius * 0.72, at], color: "#4c8a3a", pattern: "foliage" });
      }
      for (let light = 0; light < 9; light += 1) {
        const isFlower = random.chance(0.5);
        detail.ball({ radius: isFlower ? random.between(0.12, 0.2) : 0.06, detail: 6, at: [side * random.between(5.6, 9.5), isFlower ? random.between(0.15, 0.5) : random.between(1, 5), -random.between(1, 29)], color: random.pick(["#7dffd0", "#ffd84d", "#ff7fa3", "#b58cff", "#d8ff8a"]), glow: isFlower ? 0.9 : 2.4 });
      }
      const post = -random.between(4, 26);
      body.tube({ radius: 0.12, topRadius: 0.09, height: 4.4, sides: 7, at: [side * 5.25, 2, post], color: "#5b4a38", pattern: "grain" });
      detail.box({ size: [0.42, 0.5, 0.42], bevel: 0.08, at: [side * 5.25, 4.4, post], color: "#2d3a30" });
      detail.box({ size: [0.3, 0.3, 0.44], at: [side * 5.25, 4.4, post], color: "#ffcf7a", glow: 2 });
    }
    for (let cover = 0; cover < 5; cover += 1) {
      body.rock({ radius: random.between(5, 8), detail: 1, scale: [1.5, 0.36, 1.1], at: [random.between(-6, 6), random.between(16, 19.5), -random.between(2, 28)], color: random.pick(jungleTones), pattern: "foliage" });
    }
    for (let liana = 0; liana < 2; liana += 1) {
      const at = -random.between(3, 27);
      body.ring({ radius: 8.2, thickness: 0.09, arc: Math.PI, sides: 18, turn: [0, random.between(-0.25, 0.25), Math.PI], scale: [1, random.between(0.3, 0.45), 1], at: [0, 15, at], color: "#3d6b2c" });
      for (let leaf = 0; leaf < 5; leaf += 1) detail.rock({ radius: 0.3, detail: 0, at: [-5 + leaf * 2.5, 15 - Math.sin((leaf + 1) / 6 * Math.PI) * 3, at], color: random.pick(jungleTones), pattern: "foliage" });
    }
    const feature = random.next();
    if (feature < 0.5) {
      const at = -random.between(9, 21);
      for (const side of bothSides) {
        body.box({ size: [1.9, 11.6, 2.1], at: [side * 6.9, 5.4, at], color: "#8a8f7c", pattern: "grain" });
        body.box({ size: [2.4, 0.7, 2.6], at: [side * 6.9, 0.1, at], color: "#7b806f", pattern: "grain" });
        body.box({ size: [2.3, 0.6, 2.5], at: [side * 6.9, 9, at], color: "#7b806f", pattern: "grain" });
        for (const y of [2.6, 4.6, 6.6]) detail.box({ size: [0.55, 0.55, 0.08], bevel: 0.14, at: [side * 6.9, y, at + 1.08], color: "#58ffd2", glow: 0.7 });
        detail.rock({ radius: 1.2, detail: 0, scale: [1.2, 0.4, 1.2], at: [side * 6.9, 11.3, at], color: "#4c8a3a", pattern: "foliage" });
      }
      body.box({ size: [16.6, 1.7, 2.3], at: [0, 12, at], color: "#8a8f7c", pattern: "grain" });
      body.box({ size: [12, 1, 1.8], at: [0, 13.3, at], color: "#7b806f", pattern: "grain" });
      detail.box({ size: [2.2, 1.1, 0.1], bevel: 0.3, at: [0, 12, at + 1.18], color: "#ffd84d", glow: 1 });
      for (let moss = 0; moss < 5; moss += 1) detail.rock({ radius: random.between(0.6, 1.1), detail: 0, scale: [1.4, 0.35, 1], at: [random.between(-7, 7), 13.2, at], color: random.pick(jungleTones), pattern: "foliage" });
    } else if (feature < 0.8) {
      const side = random.pick(bothSides);
      const at = -random.between(9, 21);
      body.rock({ radius: 11, detail: 2, scale: [0.9, 1.5, 1.1], at: [side * 26, 6, at], color: "#6f7566", pattern: "grain" });
      body.box({ size: [0.5, 17, 3.6], at: [side * 18.4, 8, at], color: "#d2f3f4", pattern: "water", glow: 0.25 });
      body.box({ size: [7, 0.2, 9], at: [side * 15.6, -0.12, at], color: "#3fb0b8", pattern: "water" });
      for (let spray = 0; spray < 4; spray += 1) detail.ball({ radius: random.between(0.6, 1.1), detail: 6, at: [side * 17.6, 0.2, at + random.between(-1.6, 1.6)], color: "#eefcff", glow: 0.3 });
    } else {
      const side = random.pick(bothSides);
      const at = -random.between(6, 24);
      body.rock({ radius: 2.3, detail: 2, scale: [0.9, 1.15, 0.95], turn: [0.5, 0.6, side * 0.5], at: [side * 9.2, 1.1, at], color: "#8a8f7c", pattern: "grain" });
      for (const eye of bothSides) detail.box({ size: [0.5, 0.3, 0.1], at: [side * 8.3 + eye * 0.5, 1.9, at + 1.9], turn: [0.5, 0.6, 0], color: "#58ffd2", glow: 0.8 });
    }
  };
  var builders = [buildQuay, buildFernway, buildExchange, buildGap, buildStreet, buildJungle];
  function finish({ body, detail }) {
    const shapes = { body: body.build(), detail: detail.build() };
    for (const geometry of [shapes.body, shapes.detail]) if (geometry.boundingSphere) geometry.boundingSphere.radius += 45;
    return shapes;
  }
  var createParts = (seed) => ({ body: new ShapeBuilder(), detail: new ShapeBuilder(), random: createRandom(seed) });
  function buildWorldChunk(world, variant) {
    const parts = createParts(world * 100 + variant * 7 + 11);
    builders[world](parts);
    return finish(parts);
  }
  function buildStationChunk(world) {
    const parts = createParts(world + 900);
    const { body, detail } = parts;
    const { swatch } = worlds[world];
    layTrack(parts, "#8c8a92");
    for (const side of bothSides) {
      body.box({ size: [7, 1.3, chunkLength], at: [side * 8.4, 0.25, middle], color: "#e4e2dc", pattern: "grain" });
      detail.box({ size: [0.45, 0.06, chunkLength], at: [side * 5.2, 0.93, middle], color: "#ffd23f", glow: 0.25 });
      body.box({ size: [0.5, 7, chunkLength], at: [side * 12, 4, middle], color: swatch });
      body.box({ size: [8.6, 0.35, chunkLength], at: [side * 8.6, 7.4, middle], turn: [0, 0, side * 0.12], color: "#f5f4f0" });
      detail.box({ size: [0.35, 0.1, chunkLength - 2], at: [side * 6.6, 7, middle], color: "#fff3d6", glow: 1.7 });
      detail.box({ size: [0.5, 0.03, chunkLength], at: [side * 5.75, 0.915, middle], color: "#c9c6bd" });
      detail.box({ size: [0.2, 1.2, chunkLength], at: [side * 4.98, 0.3, middle], color: "#b9b6ae", pattern: "grain" });
      detail.box({ size: [2.6, 0.7, 0.12], at: [side * 8.6, 6.2, -15], color: "#16172a" });
      detail.box({ size: [2.3, 0.4, 0.14], at: [side * 8.6, 6.2, -15], color: swatch, glow: 1.3 });
      for (let index = 0; index < 4; index += 1) {
        const at = -4 - index * 7.4;
        body.tube({ radius: 0.2, height: 6.7, sides: 8, at: [side * 7, 4.1, at], color: "#3b4252" });
        detail.box({ size: [0.7, 0.16, 2.4], at: [side * 9.8, 1.45, at - 3], color: "#b97f55" });
        detail.box({ size: [0.08, 1.5, 2.6], at: [side * 11.68, 3.5, at - 3], color: "#fdf6e4", glow: 0.7 });
      }
    }
    return finish(parts);
  }
  function buildTunnelChunk(isPortal) {
    const parts = createParts(isPortal ? 77 : 78);
    const { body, detail } = parts;
    layTrack(parts, "#6d6f7c", 11);
    for (const side of bothSides) {
      body.box({ size: [1, 5, chunkLength], at: [side * 6, 2, middle], color: "#59607a", pattern: "grain" });
      detail.box({ size: [0.12, 0.2, chunkLength], at: [side * 5.44, 2.6, middle], color: "#7de8ff", glow: 1.9 });
      detail.box({ size: [0.8, 0.5, chunkLength], at: [side * 5.2, 0, middle], color: "#4a5068" });
      body.box({ size: [5.4, 1, chunkLength], at: [side * 5.25, 6.6, middle], turn: [0, 0, side * -1], color: "#525972", pattern: "grain" });
    }
    body.box({ size: [7.4, 1, chunkLength], at: [0, 8.7, middle], color: "#4b5169", pattern: "grain" });
    for (let index = 0; index < 5; index += 1) {
      const at = -3 - index * 6;
      for (const side of bothSides) detail.box({ size: [0.5, 5.6, 0.7], at: [side * 5.5, 2.4, at], color: "#737b97" });
      detail.box({ size: [5, 0.14, 0.5], at: [0, 8.13, at], color: "#ffe3b0", glow: 1.9 });
    }
    if (isPortal) {
      body.box({ size: [60, 26, 2], at: [-36.4, 10, -1.2], color: "#7a8099", pattern: "grain" });
      body.box({ size: [60, 26, 2], at: [36.4, 10, -1.2], color: "#7a8099", pattern: "grain" });
      body.box({ size: [14, 14.6, 2], at: [0, 16, -1.2], color: "#7a8099", pattern: "grain" });
      detail.box({ size: [13.4, 0.35, 0.3], at: [0, 9, -0.1], color: "#c8f04b", glow: 1.7 });
      for (const side of bothSides) detail.box({ size: [0.35, 9, 0.3], at: [side * 6.6, 4.5, -0.1], color: "#c8f04b", glow: 1.7 });
    }
    return finish(parts);
  }
  function buildLandmark(world) {
    const still = new ShapeBuilder();
    const spin = new ShapeBuilder();
    if (world === 0) {
      for (const side of bothSides) still.box({ size: [1.6, 42, 1.6], at: [side * 9, 17, 0], turn: [0, 0, side * 0.42], color: "#f4f1ea" });
      spin.ring({ radius: 25, thickness: 0.8, sides: 48, color: "#ff7d5c", glow: 0.35 }).ring({ radius: 21, thickness: 0.3, sides: 48, color: "#f4f1ea" });
      for (let index = 0; index < 12; index += 1) {
        const angle = index / 12 * Math.PI * 2;
        spin.box({ size: [0.25, 50, 0.25], turn: [0, 0, angle], color: "#dfe8ee" });
        spin.ball({ radius: 1.9, detail: 8, at: [Math.cos(angle) * 25, Math.sin(angle) * 25, 0], color: index % 2 ? "#ffd166" : "#4cc9b0", glow: 0.5 });
      }
      return { still: still.build(), spin: spin.build(), spinAt: new THREE3.Vector3(0, 34, 0), axis: "z" };
    }
    if (world === 1) {
      still.tube({ radius: 5, topRadius: 2.6, height: 44, at: [0, 16, 0], color: "#8a6a50" });
      for (const [x, y, radius] of [[0, 46, 16], [-14, 38, 11], [14, 40, 12], [4, 58, 10]]) still.rock({ radius, detail: 2, at: [x, y, 0], color: "#3f9f62" });
      for (const y of [20, 28, 36]) spin.ring({ radius: 9 + (y - 20) * 0.3, thickness: 0.6, sides: 36, turn: [Math.PI / 2, 0, 0], at: [0, y - 28, 0], color: "#ffe9a8", glow: 1 });
      return { still: still.build(), spin: spin.build(), spinAt: new THREE3.Vector3(0, 28, 0), axis: "y" };
    }
    if (world === 2) {
      still.tube({ radius: 7, topRadius: 1.2, height: 78, sides: 6, at: [0, 32, 0], color: "#6f66c8", pattern: "windows" });
      still.ball({ radius: 2.4, at: [0, 73, 0], color: "#ff4f9a", glow: 2 });
      for (const [y, radius] of [[-10, 15], [0, 12], [10, 9]]) {
        spin.ring({ radius, thickness: 0.7, sides: 40, arc: 5.2, turn: [Math.PI / 2, 0, y], at: [0, y, 0], color: y ? "#35e0ff" : "#ff4f9a", glow: 1.4 });
      }
      return { still: still.build(), spin: spin.build(), spinAt: new THREE3.Vector3(0, 48, 0), axis: "y" };
    }
    if (world === 4) {
      let base = -6;
      [[9.5, 6.4, 22], [6.4, 4.2, 18], [4.2, 2.6, 16], [2.6, 1.2, 16], [1.2, 0.35, 14]].forEach(([wide, narrow, height], index) => {
        still.tube({ radius: wide, topRadius: narrow, height, sides: 4, turn: [0, Math.PI / 4, 0], at: [0, base + height / 2, 0], color: index % 2 ? "#f4f1ea" : "#ff5a3d" });
        base += height;
      });
      still.box({ size: [10, 2.6, 10], at: [0, 35.3, 0], color: "#e9edf2", pattern: "windows" });
      still.box({ size: [6.4, 1.8, 6.4], at: [0, 51.6, 0], color: "#e9edf2", pattern: "windows" });
      still.ball({ radius: 1.1, detail: 8, at: [0, 81, 0], color: "#ff4d5e", glow: 2.4 });
      spin.ring({ radius: 8.4, thickness: 0.4, sides: 40, arc: 5.4, turn: [Math.PI / 2, 0, 0], at: [0, -8.5, 0], color: "#2ee6ff", glow: 1.5 });
      spin.ring({ radius: 5.6, thickness: 0.35, sides: 36, arc: 5, turn: [Math.PI / 2, 0, 2], at: [0, 7.6, 0], color: "#ff3d7f", glow: 1.5 });
      return { still: still.build(), spin: spin.build(), spinAt: new THREE3.Vector3(0, 44, 0), axis: "y" };
    }
    if (world === 5) {
      for (let step = 0; step < 7; step += 1) {
        const wide = 46 - step * 6;
        still.box({ size: [wide, 6, wide], at: [0, -4 + step * 6, 0], color: step % 2 ? "#8a8f7c" : "#7b806f", pattern: "grain" });
        if (step < 6) still.rock({ radius: 3.4, detail: 1, scale: [1.6, 0.4, 1], at: [(step % 2 ? 1 : -1) * (wide / 2 - 4), -0.6 + step * 6, wide / 2 - 2], color: "#3f8f3a", pattern: "foliage" });
      }
      still.box({ size: [5, 30, 1], at: [0, 14, 23.2], turn: [-0.78, 0, 0], color: "#9a9f8c", pattern: "grain" });
      still.box({ size: [8, 7, 8], at: [0, 41, 0], color: "#8a8f7c", pattern: "grain" });
      still.box({ size: [3, 4, 0.4], at: [0, 40, 4.1], color: "#58ffd2", glow: 1.4 });
      spin.ring({ radius: 7.5, thickness: 0.6, sides: 8, color: "#ffd84d", glow: 1.3 }).ring({ radius: 4.6, thickness: 0.35, sides: 8, color: "#58ffd2", glow: 1.1 });
      return { still: still.build(), spin: spin.build(), spinAt: new THREE3.Vector3(0, 55, 0), axis: "z" };
    }
    still.rock({ radius: 17, detail: 2, scale: [0.8, 2, 0.8], at: [-22, 12, 0], color: "#cf6a3e", pattern: "grain" });
    still.rock({ radius: 17, detail: 2, scale: [0.8, 2, 0.8], at: [22, 12, 0], color: "#cf6a3e", pattern: "grain" });
    still.rock({ radius: 17, detail: 2, scale: [2, 0.55, 0.8], at: [0, 45, 0], color: "#df7d48", pattern: "grain" });
    spin.ring({ radius: 11, thickness: 0.7, sides: 6, color: "#ffe2a6", glow: 1.2 }).ring({ radius: 7, thickness: 0.4, sides: 6, color: "#ff9f5a", glow: 1 });
    return { still: still.build(), spin: spin.build(), spinAt: new THREE3.Vector3(0, 21, 0), axis: "z" };
  }

  // source/Interface.ts
  var tabNames = ["Ride", "Runners", "Powers", "Goals", "Settings"];
  var Interface = class {
    constructor(root, store, actions) {
      this.root = root;
      this.store = store;
      this.actions = actions;
      this.tab = "Ride";
      this.previewed = null;
      this.shown = {};
      this.powerRows = {};
      this.bannerTimer = 0;
      this.find = (name) => {
        const node = root.querySelector(`[data-part="${name}"]`);
        if (!node) throw new Error(`Missing part ${name}`);
        return node;
      };
      const stops = this.find("hud-line");
      route.forEach((world) => stops.append(element("i", { style: { "--swatch": worlds[world].swatch } }, element("b"))));
      const powers = this.find("hud-powers");
      for (const kind of powerKinds) {
        const row = element("div", { className: "power", style: { "--swatch": powerNames[kind].color } }, icon(kind), element("span", { text: powerNames[kind].name }), element("i", {}, element("b")));
        row.hidden = true;
        this.powerRows[kind] = row;
        powers.append(row);
      }
      this.find("pause-button").append(icon("pause"));
      this.find("pause-button").addEventListener("click", () => actions.pause());
      this.find("fullscreen").append(icon("expand"));
      this.find("fullscreen").hidden = !document.fullscreenEnabled;
      this.find("fullscreen").addEventListener("click", () => actions.toggleFullscreen());
      store.subscribe(() => {
        this.renderPurse();
        if (this.root.dataset.screen === "menu") this.renderMenu();
      });
    }
    setLoading(share, text) {
      this.find("loading-bar").style.transform = `scaleX(${share})`;
      this.find("loading-text").textContent = text;
    }
    show(screen) {
      this.root.dataset.screen = screen;
      if (screen === "menu") {
        this.previewed = null;
        this.renderPurse();
        this.renderMenu();
      }
      if (screen === "running") document.activeElement?.blur?.();
    }
    showTab(tab) {
      this.tab = tab;
      this.renderMenu();
      this.find("sheet-body").scrollTop = 0;
    }
    renderPurse() {
      this.find("purse").textContent = formatNumber(this.store.data.tokens);
    }
    button(options) {
      const { text, onClick, kind = "", isDisabled, iconName, hint } = options;
      return element("button", { className: `button ${kind}`, isDisabled, icon: iconName, onClick: () => {
        this.actions.click();
        onClick();
      } }, element("span", { text }), hint ? element("kbd", { text: hint }) : null);
    }
    renderMenu() {
      const tabs = this.find("tabs");
      const focused = document.activeElement?.closest('[data-part="tabs"]') ? this.tab : null;
      tabs.replaceChildren(...tabNames.map((name) => {
        const button = element("button", { text: name, role: "tab", onClick: () => {
          this.actions.click();
          this.showTab(name);
        } });
        button.setAttribute("aria-selected", String(name === this.tab));
        return button;
      }));
      if (focused) tabs.children[tabNames.indexOf(focused)].focus({ preventScroll: true });
      const body = this.find("sheet-body");
      const scrollTop = body.scrollTop;
      const content = { Ride: () => this.rideTab(), Runners: () => this.runnersTab(), Powers: () => this.powersTab(), Goals: () => this.goalsTab(), Settings: () => this.settingsTab() }[this.tab]();
      body.replaceChildren(...content);
      body.scrollTop = scrollTop;
    }
    missionList(values = this.store.data.missionBest, missions = this.store.missions) {
      return element("ul", { className: "missions" }, ...missions.map(({ text, goal }, index) => {
        const value = Math.min(goal, Math.floor(values[index] ?? 0));
        const isDone = value >= goal;
        return element(
          "li",
          { className: isDone ? "is-done" : "" },
          element("span", { className: "tick" }, isDone && icon("check")),
          element("span", { text }),
          element("output", { text: `${formatNumber(value)} / ${formatNumber(goal)}` }),
          element("i", { style: { "--share": String(value / goal) } })
        );
      }));
    }
    rideTab() {
      const { data } = this.store;
      const line = element("div", { className: "line", role: "group", label: "Where to start" }, ...route.map((index) => {
        const { name, line: place, swatch } = worlds[index];
        const isReached = data.worldsReached.includes(index) || Boolean(worlds[index].isOpen);
        return element("button", {
          className: "stop",
          isPressed: data.startWorld === index,
          isDisabled: !isReached,
          style: { "--swatch": swatch },
          onClick: () => {
            this.actions.click();
            this.store.chooseStart(index);
          }
        }, element("i", {}, !isReached && icon("lock")), element("strong", { text: name }), element("span", { text: isReached ? place : "Reach it on a run" }));
      }));
      const best = data.best[0];
      return [
        element(
          "div",
          { className: "lead" },
          element("h2", { text: best ? "Beat your last tram" : "Outrun the last tram" }),
          element("p", { text: best ? `Your best is ${formatNumber(best.score)} points over ${formatNumber(best.distance)} m.` : "Three tracks, one runner, no brakes. Switch, jump and slide for as long as you can." })
        ),
        line,
        element(
          "section",
          {},
          element("header", {}, element("h3", { text: "Missions" }), element("span", { className: "chip", text: `Score \xD7${this.store.multiplier}` })),
          this.missionList(),
          element("p", { className: "note", text: `Finish all three to score \xD7${this.store.multiplier + 1} on every run.` })
        )
      ];
    }
    runnersTab() {
      const { data } = this.store;
      const viewed = this.previewed ?? { key: data.runner, outfit: data.wornOutfit[data.runner] };
      const definition = runners.find(({ key }) => key === viewed.key) ?? runners[0];
      const owned = data.ownedOutfits[viewed.key];
      const view = (next) => {
        this.actions.click();
        this.previewed = next;
        this.actions.preview(next);
        if (data.ownedOutfits[next.key].includes(next.outfit)) this.store.takeOutfit({ key: next.key, index: next.outfit });
        else this.renderMenu();
      };
      const isOwned = owned.includes(viewed.outfit);
      const needsRunner = !owned.includes(0);
      const cost = needsRunner ? definition.cost : definition.outfits[viewed.outfit].cost;
      return [
        element("div", { className: "people" }, ...runners.map(({ key, name, outfits }) => {
          const isKnown = data.ownedOutfits[key].length > 0;
          const colors = outfits[data.wornOutfit[key]];
          return element(
            "button",
            { className: "person", isPressed: key === viewed.key, onClick: () => view({ key, outfit: isKnown ? data.wornOutfit[key] : 0 }) },
            element("i", { style: { "--first": colors.primary, "--second": colors.secondary, "--third": colors.accent } }),
            element("span", { text: name }),
            !isKnown && icon("lock")
          );
        })),
        element("div", { className: "lead" }, element("h2", { text: definition.name }), element("p", { text: `${definition.role}. ${definition.story}` })),
        element("div", { className: "swatches", role: "group", label: "Outfits" }, ...definition.outfits.map((outfit2, index) => element("button", {
          className: "swatch",
          isPressed: index === viewed.outfit,
          onClick: () => view({ key: viewed.key, outfit: index })
        }, element("i", { style: { "--first": outfit2.primary, "--second": outfit2.secondary, "--third": outfit2.accent } }), element("span", { text: outfit2.name })))),
        this.button({
          text: isOwned ? "Ready to run" : needsRunner && viewed.outfit > 0 ? `Unlock ${definition.name} first` : data.tokens < cost ? `${formatNumber(cost - data.tokens)} tokens short` : `Unlock for ${formatNumber(cost)}`,
          kind: isOwned ? "" : "is-main",
          iconName: isOwned ? "check" : "token",
          isDisabled: isOwned || data.tokens < cost || needsRunner && viewed.outfit > 0,
          onClick: () => {
            this.store.takeOutfit({ key: viewed.key, index: viewed.outfit });
          }
        }),
        element("section", {}, element("header", {}, element("h3", { text: "Trail" })), element("div", { className: "trails" }, ...trails.map(({ name, cost: price, colors }, index) => {
          const hasTrail = data.ownedTrails.includes(index);
          return element(
            "button",
            { className: "trail", isPressed: data.trail === index, isDisabled: !hasTrail && data.tokens < price, onClick: () => {
              this.actions.click();
              this.store.takeTrail(index);
            } },
            element("i", { style: { "--first": colors[0], "--second": colors[1], "--third": colors[2] ?? colors[0] } }),
            element("span", { text: name }),
            element("small", { text: hasTrail ? data.trail === index ? "On" : "Yours" : formatNumber(price) })
          );
        })))
      ];
    }
    powersTab() {
      const { data } = this.store;
      return [
        element("div", { className: "lead" }, element("h2", { text: "Make them last" }), element("p", { text: "Power-ups lie on the tracks. Each upgrade adds 2.5 seconds." })),
        element("ul", { className: "upgrades" }, ...powerKinds.map((kind) => {
          const level = data.upgrades[kind];
          const cost = upgradeCosts[level];
          return element(
            "li",
            { style: { "--swatch": powerNames[kind].color } },
            icon(kind),
            element(
              "div",
              {},
              element("strong", { text: powerNames[kind].name }),
              element("span", { text: `${powerNames[kind].effect}, ${this.store.powerSeconds(kind)} s` }),
              element("i", { className: "pips" }, ...upgradeCosts.map((_, index) => element("b", { className: index < level ? "is-on" : "" })))
            ),
            this.button({ text: cost === void 0 ? "Full" : formatNumber(cost), iconName: cost === void 0 ? "check" : "token", isDisabled: cost === void 0 || data.tokens < cost, onClick: () => {
              this.store.upgrade(kind);
            } })
          );
        }))
      ];
    }
    goalsTab() {
      const { data } = this.store;
      const totals = this.store.lifetime();
      return [
        element("section", {}, element("header", {}, element("h3", { text: "Best runs" })), data.best.length ? element("ol", { className: "bests" }, ...data.best.map((run) => element("li", {}, element("strong", { text: formatNumber(run.score) }), element("span", { text: `${formatNumber(run.distance)} m` }), element("time", { text: new Date(run.at).toLocaleDateString("en", { day: "numeric", month: "short" }) })))) : element("p", { className: "empty", text: "No runs yet. Your five best will stand here." })),
        element(
          "section",
          {},
          element("header", {}, element("h3", { text: "Achievements" }), element("span", { className: "chip", text: `${data.claimed.length} of ${achievements.length}` })),
          element("ul", { className: "missions" }, ...achievements.map(({ key, name, text, metric, goal, reward }) => {
            const isDone = data.claimed.includes(key);
            return element(
              "li",
              { className: isDone ? "is-done" : "" },
              element("span", { className: "tick" }, isDone && icon("check")),
              element("span", {}, element("strong", { text: name }), element("small", { text: `${text}. Pays ${reward}.` })),
              element("output", { text: `${formatNumber(Math.min(goal, totals[metric]))} / ${formatNumber(goal)}` }),
              element("i", { style: { "--share": String(Math.min(1, totals[metric] / goal)) } })
            );
          }))
        )
      ];
    }
    slider(name, text) {
      const input = element("input", { label: text });
      Object.assign(input, { type: "range", min: "0", max: "100", value: String(Math.round(this.store.data.settings[name] * 100)) });
      const output = element("output", { text: input.value });
      const paint = () => {
        input.style.setProperty("--share", String(Number(input.value) / 100));
        output.textContent = input.value;
      };
      input.addEventListener("input", () => {
        paint();
        this.store.data.settings[name] = Number(input.value) / 100;
        this.root.dispatchEvent(new CustomEvent("tramlight:volumes"));
      });
      input.addEventListener("change", () => {
        this.store.changeSettings({ [name]: Number(input.value) / 100 });
        this.actions.click();
      });
      paint();
      return element("label", { className: "slider" }, element("span", { text }), input, output);
    }
    toggle({ name, text, note }) {
      const isOn = this.store.data.settings[name];
      const button = element("button", { className: "switch", role: "switch", label: text, onClick: () => {
        this.actions.click();
        this.store.changeSettings({ [name]: !isOn });
      } }, element("i"));
      button.setAttribute("aria-checked", String(isOn));
      return element("div", { className: "setting" }, element("div", {}, element("strong", { text }), element("span", { text: note })), button);
    }
    settingsTab() {
      const { settings } = this.store.data;
      const choices = [["auto", "Auto"], ["high", "High"], ["balanced", "Medium"], ["fast", "Fast"]];
      const keys = [["A D  or  \u2190 \u2192", "Switch track"], ["W  \u2191  Space", "Jump"], ["S  \u2193", "Slide, or dive in the air"], ["Esc  P", "Pause"], ["Enter", "Start, run again"], ["R", "Second wind"]];
      let isSure = false;
      const erase = element("button", { className: "button is-quiet", text: "Erase progress" });
      erase.addEventListener("click", () => {
        if (isSure) this.store.erase();
        else erase.textContent = "Press again to erase everything";
        isSure = true;
      });
      return [
        element("section", {}, element("header", {}, element("h3", { text: "Sound" })), this.slider("music", "Music"), this.slider("effects", "Effects")),
        element(
          "section",
          {},
          element("header", {}, element("h3", { text: "Picture" })),
          element("div", { className: "segments", role: "group", label: "Quality" }, ...choices.map(([quality, text]) => element("button", { text, isPressed: settings.quality === quality, onClick: () => {
            this.actions.click();
            this.store.changeSettings({ quality });
          } }))),
          this.toggle({ name: "isSteady", text: "Steady camera", note: "No shake, sway or speed zoom" })
        ),
        element(
          "section",
          {},
          element("header", {}, element("h3", { text: "Keys" })),
          element("dl", { className: "keys" }, ...keys.flatMap(([key, does]) => [element("dt", { text: key }), element("dd", { text: does })])),
          element("p", { className: "note", text: "On a touch screen, swipe. A gamepad works where the browser allows it." })
        ),
        element(
          "section",
          {},
          element("header", {}, element("h3", { text: "Developer" })),
          this.toggle({ name: "isDeveloper", text: "Developer mode", note: "Frame times, runner state, collision boxes" }),
          this.toggle({ name: "isAutopilot", text: "Autopilot", note: "Follows the safe way. These runs are not saved" }),
          erase
        )
      ];
    }
    write(name, text) {
      if (this.shown[name] === text) return;
      this.shown[name] = text;
      this.find(name).textContent = text;
    }
    updateHud(state) {
      this.write("hud-score", formatNumber(state.score));
      this.write("hud-distance", `${formatNumber(state.distance)} m`);
      this.write("hud-tokens", formatNumber(state.tokens));
      this.write("hud-multiplier", `\xD7${state.multiplier * (state.isDoubled ? 2 : 1)}`);
      this.find("hud-multiplier").classList.toggle("is-doubled", state.isDoubled);
      this.root.classList.toggle("is-chased", state.isChased);
      for (const kind of powerKinds) {
        const remaining = state.powers[kind];
        const row = this.powerRows[kind];
        if (row.hidden !== remaining <= 0) row.hidden = remaining <= 0;
        if (remaining > 0) (row.lastElementChild?.firstElementChild).style.transform = `scaleX(${(remaining / state.powerSeconds[kind]).toFixed(3)})`;
      }
      const stops = this.find("hud-line").children;
      for (let index = 0; index < stops.length; index += 1) {
        const stop = stops[index];
        const isHere = route[index] === state.world;
        stop.classList.toggle("is-here", isHere);
        stop.firstElementChild.style.transform = `scaleX(${isHere ? state.worldShare.toFixed(3) : 0})`;
      }
    }
    banner({ title, text, kind = "" }) {
      const banner = this.find("banner");
      banner.replaceChildren(element("strong", { text: title }), text ? element("span", { text }) : "");
      banner.className = `banner is-on ${kind}`;
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = window.setTimeout(() => banner.classList.remove("is-on"), 2200);
    }
    showKeyHints(isShown) {
      this.find("hints").classList.toggle("is-on", isShown);
    }
    countdown(text) {
      this.write("countdown", text);
      this.find("countdown").classList.toggle("is-on", text !== "");
    }
    showPause(state) {
      const body = this.find("pause-body");
      body.replaceChildren(
        element("h2", { text: "Paused" }),
        element("p", { text: `${formatNumber(state.score)} points, ${formatNumber(state.distance)} m so far.` }),
        this.missionList(state.missionValues.map((value, index) => Math.max(value, this.store.data.missionBest[index]))),
        this.slider("music", "Music"),
        this.slider("effects", "Effects"),
        element(
          "div",
          { className: "row" },
          this.button({ text: "Resume", kind: "is-main", iconName: "play", hint: "P", onClick: this.actions.resume }),
          this.button({ text: "Restart", iconName: "restart", onClick: this.actions.restart }),
          this.button({ text: "Menu", iconName: "home", onClick: this.actions.goToMenu })
        )
      );
      this.show("paused");
    }
    showOver(state) {
      const body = this.find("over-body");
      body.replaceChildren(
        element("h2", { text: state.isBest ? "New best run" : "End of the line" }),
        element("div", { className: "result" }, element("strong", { text: formatNumber(state.score) }), element("span", { text: state.isBest ? "points, your highest yet" : `points. Best is ${formatNumber(state.best)}` })),
        element("dl", { className: "facts" }, element("div", {}, element("dt", { text: "Distance" }), element("dd", { text: `${formatNumber(state.distance)} m` })), element("div", {}, element("dt", { text: "Tokens" }), element("dd", { text: formatNumber(state.tokens) })), element("div", {}, element("dt", { text: "Purse" }), element("dd", { text: formatNumber(this.store.data.tokens) }))),
        this.missionList(state.missionValues, state.missions),
        ...state.notes.map((note) => element("p", { className: "award" }, icon("check"), element("span", { text: note }))),
        state.reviveCost > 0 ? this.button({ text: state.canRevive ? `Second wind for ${formatNumber(state.reviveCost)}` : `Second wind costs ${formatNumber(state.reviveCost)}`, iconName: "heart", hint: "R", isDisabled: !state.canRevive, onClick: this.actions.revive }) : "",
        element("div", { className: "row" }, this.button({ text: "Run again", kind: "is-main", iconName: "restart", hint: "Enter", onClick: this.actions.restart }), this.button({ text: "Menu", iconName: "home", onClick: this.actions.goToMenu }))
      );
      this.show("over");
    }
    updateDeveloper(lines) {
      const panel = this.find("developer");
      panel.hidden = !lines;
      if (!lines) return;
      if (panel.childElementCount !== lines.length) panel.replaceChildren(...lines.map(() => element("div", {}, element("span"), element("b"))));
      lines.forEach(([name, value], index) => {
        const row = panel.children[index];
        row.children[0].textContent = name;
        row.children[1].textContent = value;
      });
    }
  };

  // source/Generator.ts
  var phaseWeights = {
    commuter: { none: 2, hurdle: 2, gate: 1.4, beam: 1, wall: 1.4, train: 2.2, rampTrain: 0.9, oncoming: 0.7 },
    hurdles: { none: 0.3, hurdle: 3, gate: 2.6, beam: 2, wall: 0.7 },
    railyard: { none: 0.5, train: 4, rampTrain: 2, hurdle: 0.8, oncoming: 0.7 },
    express: { none: 1.2, oncoming: 4, train: 1.2, gate: 0.7, hurdle: 0.7 },
    works: { none: 0.6, wall: 2.6, cart: 2.6, beam: 1.2, hurdle: 1, gate: 1 }
  };
  var phaseActionChance = { commuter: 0.4, hurdles: 0.88, railyard: 0.28, express: 0.3, works: 0.4 };
  var Generator = class {
    constructor(spawner) {
      this.spawner = spawner;
      this.guide = [];
      this.random = createRandom(1);
      this.cursor = 0;
      this.origin = 0;
      this.openLane = 1;
      this.lockedUntil = 0;
      this.solidUntil = [0, 0, 0];
      this.reservedUntil = [0, 0, 0];
      this.phase = "commuter";
      this.phaseRows = 0;
      this.rowIndex = 0;
      this.nextPowerAt = 0;
      this.lastPower = null;
    }
    reset(options) {
      this.random = createRandom(options.seed);
      this.origin = options.origin;
      this.cursor = options.origin + 58;
      this.openLane = 1;
      this.lockedUntil = 0;
      this.solidUntil.fill(0);
      this.reservedUntil.fill(0);
      this.phase = "commuter";
      this.phaseRows = 5;
      this.rowIndex = 0;
      this.nextPowerAt = options.origin + 130;
      this.lastPower = null;
      this.guide.length = 0;
    }
    generateUntil(distance) {
      while (this.cursor < distance) this.layRow();
    }
    discardGuideBefore(distance) {
      while (this.guide.length > 0 && this.guide[0].distance < distance) this.guide.shift();
    }
    layRow() {
      const { random } = this;
      const runDistance = this.cursor - this.origin;
      const difficulty = difficultyAt(runDistance);
      const speed = speedAt(runDistance);
      const row = this.cursor;
      this.advancePhase(difficulty);
      const previousLane = this.openLane;
      const isLocked = row < this.lockedUntil;
      const isRest = !isLocked && this.rowIndex > 4 && random.chance(0.1);
      if (!isLocked) this.openLane = this.chooseOpenLane({ row, speed });
      const isSolidBefore = this.solidUntil.map((until) => until > row - speed * 0.5);
      let action = "none";
      let isRiding = isLocked;
      let isCartPlaced = false;
      if (!isLocked && !isRest) {
        const isFree = this.reservedUntil[this.openLane] < row;
        const canRide = isFree && this.rowIndex > 3 && this.phase !== "hurdles";
        if (canRide && random.chance(this.phase === "railyard" ? 0.34 : 0.1)) {
          this.layRide({ row, speed, difficulty });
          isRiding = true;
        } else if (isFree && random.chance(this.rowIndex < 3 ? 0.35 : phaseActionChance[this.phase])) {
          const kind = random.pick(["hurdle", "hurdle", "gate", "gate", "beam"]);
          this.spawner.spawnObstacle({ kind, lane: this.openLane, start: row });
          action = kind === "gate" ? "slide" : "jump";
        }
      }
      if (!isRest) {
        for (let lane = 0; lane < laneCount; lane += 1) {
          if (lane === this.openLane || this.reservedUntil[lane] > row) continue;
          const filler = this.chooseFiller();
          const hasWayOut = this.hasWayOut({ lane, isSolidBefore });
          const isHeavy = filler === "wall" || filler === "cart" || filler === "train" || filler === "oncoming";
          const isSafe = hasWayOut ? filler : isHeavy ? random.pick(["none", "hurdle", "gate"]) : filler;
          if (isSafe === "cart") {
            if (isCartPlaced) continue;
            isCartPlaced = this.layCart({ lane, row, action });
          } else {
            this.layFiller({ filler: isSafe, lane, row, speed, difficulty });
          }
        }
      }
      this.addGuideStep({ distance: row, lane: this.openLane, action });
      const gapSeconds = (1.28 - 0.5 * difficulty) * random.between(0.96, 1.2) * (isRest ? 1.15 : 1);
      this.layTokens({ row, speed, action, previousLane, isRiding });
      this.layPower({ row, speed, gapSeconds });
      this.cursor += speed * gapSeconds;
      this.rowIndex += 1;
    }
    addGuideStep(step) {
      const index = this.guide.findIndex((existing) => existing.distance > step.distance);
      this.guide.splice(index < 0 ? this.guide.length : index, 0, step);
    }
    advancePhase(difficulty) {
      if (this.phaseRows > 0) {
        this.phaseRows -= 1;
        return;
      }
      const { random } = this;
      const choices = ["commuter", "hurdles", "railyard"];
      if (difficulty > 0.12) choices.push("express", "works");
      this.phase = random.pick(choices.filter((phase) => phase !== this.phase));
      this.phaseRows = random.integer(4, 8);
    }
    chooseOpenLane({ row, speed }) {
      const candidates = [this.openLane, this.openLane - 1, this.openLane + 1].filter(
        (lane) => lane === this.openLane || lane >= 0 && lane < laneCount && this.solidUntil[lane] + speed * 0.4 < row
      );
      if (candidates.length === 1 || this.random.chance(0.38)) return this.openLane;
      return this.random.pick(candidates.slice(1));
    }
    /** A lane may be shut only when every lane between it and the open way was clear just before. */
    hasWayOut({ lane, isSolidBefore }) {
      const direction = Math.sign(this.openLane - lane);
      for (let between = lane + direction; ; between += direction) {
        if (isSolidBefore[between]) return false;
        if (between === this.openLane) return true;
      }
    }
    chooseFiller() {
      const weights = Object.entries(phaseWeights[this.phase]);
      let remaining = this.random.next() * weights.reduce((sum, [, weight]) => sum + weight, 0);
      for (const [filler, weight] of weights) {
        remaining -= weight;
        if (remaining <= 0) return filler;
      }
      return "none";
    }
    layFiller(options) {
      const { filler, lane, row, speed, difficulty } = options;
      const { random, spawner } = this;
      const tint = random.integer(0, 4);
      if (filler === "hurdle" || filler === "gate" || filler === "beam" || filler === "wall") {
        spawner.spawnObstacle({ kind: filler, lane, start: row });
        this.reserve({ lane, solid: filler === "wall" ? row + 0.9 : 0, reserved: row + 1 });
        return;
      }
      const cars = random.integer(1, difficulty > 0.3 ? 4 : 3);
      const length = cars * train.carLength;
      if (filler === "train") {
        spawner.spawnObstacle({ kind: "train", lane, start: row, length, tint });
        this.reserve({ lane, solid: row + length, reserved: row + length + speed * 0.3 });
      } else if (filler === "oncoming") {
        spawner.spawnObstacle({ kind: "train", lane, start: row, length, motion: "oncoming", tint });
        const swept = train.oncomingRatio * train.oncomingDepartDistance + length;
        this.reserve({ lane, solid: row + length / (1 + train.oncomingRatio) + 1, reserved: row + swept });
      } else if (filler === "rampTrain") {
        spawner.spawnObstacle({ kind: "ramp", lane, start: row, tint });
        spawner.spawnObstacle({ kind: "train", lane, start: row + train.rampLength, length, tint });
        const end = row + train.rampLength + length;
        this.layRoofTokens({ lane, from: row + train.rampLength + 2, to: end - 2 });
        this.reserve({ lane, solid: end, reserved: end + speed * 0.85 });
      }
    }
    layCart({ lane, row, action }) {
      const fromLane = lane === 1 ? this.openLane === 0 ? 2 : 0 : 1;
      const isFromOpen = fromLane === this.openLane;
      if (isFromOpen && action !== "none" || this.reservedUntil[fromLane] > row) return false;
      this.spawner.spawnObstacle({ kind: "cart", lane, start: row, motion: "crossing", fromLane });
      this.reserve({ lane, solid: row + 1.8, reserved: row + 2 });
      this.reserve({ lane: fromLane, solid: 0, reserved: row + 2 });
      return true;
    }
    /** Sends the open way up a ramp and along the roofs, sometimes with a gap to hop. */
    layRide({ row, speed, difficulty }) {
      const { random, spawner, openLane: lane } = this;
      const tint = random.integer(0, 4);
      const firstLength = random.integer(1, 3) * train.carLength;
      spawner.spawnObstacle({ kind: "ramp", lane, start: row, tint });
      spawner.spawnObstacle({ kind: "train", lane, start: row + train.rampLength, length: firstLength, tint });
      let end = row + train.rampLength + firstLength;
      this.layRoofTokens({ lane, from: row + train.rampLength + 2, to: end - 2 });
      if (random.chance(0.35 + difficulty * 0.3)) {
        const gap = speed * 0.3;
        const secondStart = end + gap;
        const secondLength = random.integer(1, 2) * train.carLength;
        this.addGuideStep({ distance: end, lane, action: "hop" });
        spawner.spawnObstacle({ kind: "train", lane, start: secondStart, length: secondLength, tint: random.integer(0, 4) });
        end = secondStart + secondLength;
        this.layRoofTokens({ lane, from: secondStart + speed * 0.32, to: end - 1 });
      }
      this.lockedUntil = end + speed * 0.9;
      this.reserve({ lane, solid: end, reserved: this.lockedUntil });
    }
    reserve({ lane, solid, reserved }) {
      this.solidUntil[lane] = Math.max(this.solidUntil[lane], solid);
      this.reservedUntil[lane] = Math.max(this.reservedUntil[lane], reserved);
    }
    layRoofTokens({ lane, from, to }) {
      for (let distance = from; distance < to; distance += 2.6) {
        this.spawner.spawnToken({ x: laneToX(lane), y: train.roofHeight + 0.95, distance });
      }
    }
    layTokens(options) {
      const { row, speed, action, previousLane, isRiding } = options;
      if (isRiding || !this.random.chance(0.66)) return;
      const x = laneToX(this.openLane);
      if (action === "jump") {
        const apexSeconds = 13 / 42;
        for (let index = -2; index <= 2; index += 1) {
          const seconds = index * 0.115;
          const height = 0.95 + 2.01 - 21 * seconds * seconds;
          if (Math.abs(seconds) < apexSeconds) this.spawner.spawnToken({ x, y: height, distance: row + 0.2 + seconds * speed });
        }
        return;
      }
      if (action === "slide") {
        for (let index = -2; index <= 2; index += 1) this.spawner.spawnToken({ x, y: 0.55, distance: row + 0.2 + index * 2 });
        return;
      }
      const isWeave = previousLane !== this.openLane;
      const count = this.random.integer(4, 7);
      for (let index = 0; index < count; index += 1) {
        const blend = isWeave ? Math.min(1, index / 2) : 1;
        this.spawner.spawnToken({
          x: laneToX(previousLane) + (x - laneToX(previousLane)) * blend,
          y: 0.95,
          distance: row - (isWeave ? 5.4 : 2.6) + index * 2.6
        });
      }
    }
    layPower({ row, speed, gapSeconds }) {
      if (row < this.nextPowerAt || row < this.lockedUntil) return;
      const kind = this.random.pick(powerKinds.filter((candidate) => candidate !== this.lastPower));
      this.lastPower = kind;
      this.spawner.spawnPower({ kind, lane: this.openLane, distance: row + speed * gapSeconds * 0.55 });
      this.nextPowerAt = row + this.random.between(230, 380);
    }
  };
  var tunnelChunks = 4;
  var isTunnelChunk = (chunkInWorld) => chunkInWorld >= chunksPerWorld - tunnelChunks;

  // source/obstacles.ts
  var obstacleShapes = {
    hurdle: { length: 0.4, bottom: 0, top: 1, halfWidth: 1.05 },
    gate: { length: 0.4, bottom: 1.05, top: 3.1, halfWidth: 1.05 },
    beam: { length: 0.35, bottom: 0.98, top: 1.3, halfWidth: 1.05 },
    wall: { length: 0.9, bottom: 0, top: 3.4, halfWidth: 1.05 },
    cart: { length: 1.8, bottom: 0, top: 2.5, halfWidth: 1 },
    train: { length: train.carLength, bottom: 0, top: train.roofHeight, halfWidth: train.halfWidth },
    ramp: { length: train.rampLength, bottom: 0, top: train.roofHeight, halfWidth: train.halfWidth }
  };
  var isBlocking = (kind) => kind === "wall" || kind === "cart" || kind === "train";
  var isRideable = (kind) => kind === "train" || kind === "ramp";
  function obstacleFront(obstacle, runnerDistance) {
    if (obstacle.motion !== "oncoming") return obstacle.start;
    const remaining = obstacle.start - runnerDistance;
    const depart = train.oncomingDepartDistance;
    if (remaining >= depart) return obstacle.start + train.oncomingRatio * (depart - 7);
    if (remaining > depart - 14) {
      const eased = depart - remaining;
      return obstacle.start + train.oncomingRatio * (depart - 7 - eased * eased / 28);
    }
    return obstacle.start + train.oncomingRatio * remaining;
  }
  function obstacleX(obstacle, runnerDistance) {
    const target = laneToX(obstacle.lane);
    if (obstacle.motion !== "crossing") return target;
    const progress = Math.min(1, Math.max(0, (70 - (obstacle.start - runnerDistance)) / 38));
    const eased = progress * progress * (3 - 2 * progress);
    return laneToX(obstacle.fromLane) + (target - laneToX(obstacle.fromLane)) * eased;
  }
  function surfaceHeight(obstacle, along) {
    if (obstacle.kind !== "ramp") return obstacle.top;
    return obstacle.top * Math.min(1, Math.max(0, along / obstacle.length));
  }

  // source/Simulation.ts
  var createRunner = () => ({
    distance: 0,
    x: 0,
    y: 0,
    velocityX: 0,
    velocityY: 0,
    speed: 0,
    lane: 1,
    laneBefore: 1,
    laneStartX: 0,
    laneStartVelocity: 0,
    laneElapsed: 1,
    isGrounded: true,
    slideRemaining: 0,
    isDiving: false,
    jumpBuffer: 0,
    slideBuffer: 0,
    coyote: 0,
    stumbleRemaining: 0,
    graceRemaining: 0,
    impact: 0,
    isCrashed: false
  });
  var Simulation = class {
    constructor(onEvent) {
      this.onEvent = onEvent;
      this.runner = createRunner();
      this.previous = { distance: 0, x: 0, y: 0 };
      this.obstacles = [];
      this.tokens = [];
      this.powers = [];
      this.powerRemaining = { magnet: 0, shield: 0, double: 0, highstep: 0 };
      this.powerSeconds = { magnet: 8, shield: 14, double: 10, highstep: 8 };
      this.totals = { tokens: 0, jumps: 0, slides: 0, powers: 0, closeCalls: 0, roofMetres: 0, revives: 0 };
      this.origin = 0;
      this.score = 0;
      this.multiplier = 1;
      this.isParade = true;
      this.stepCount = 0;
      this.inputs = [];
      for (let index = 0; index < 72; index += 1) {
        this.obstacles.push({
          active: false,
          kind: "hurdle",
          motion: "none",
          lane: 0,
          fromLane: 0,
          start: 0,
          length: 0,
          bottom: 0,
          top: 0,
          halfWidth: 0,
          tint: 0
        });
      }
      for (let index = 0; index < 320; index += 1) this.tokens.push({ active: false, x: 0, y: 0, distance: 0, pull: 0 });
      for (let index = 0; index < 6; index += 1) this.powers.push({ active: false, kind: "magnet", x: 0, distance: 0 });
      this.generator = new Generator({
        spawnObstacle: ({ kind, lane, start, length, motion = "none", fromLane = lane, tint = 0 }) => {
          const slot = this.obstacles.find((obstacle) => !obstacle.active);
          if (!slot) throw new Error("Obstacle pool is empty");
          const shape = obstacleShapes[kind];
          Object.assign(slot, { active: true, kind, motion, lane, fromLane, start, length: length ?? shape.length, tint });
          slot.bottom = shape.bottom;
          slot.top = shape.top;
          slot.halfWidth = shape.halfWidth;
        },
        spawnToken: ({ x, y, distance }) => {
          const slot = this.tokens.find((token) => !token.active);
          if (!slot) return;
          slot.active = true;
          slot.x = x;
          slot.y = y;
          slot.distance = distance;
          slot.pull = 0;
        },
        spawnPower: ({ kind, lane, distance }) => {
          const slot = this.powers.find((power) => !power.active);
          if (!slot) return;
          slot.active = true;
          slot.kind = kind;
          slot.x = laneToX(lane);
          slot.distance = distance;
        }
      });
    }
    get runDistance() {
      return this.isParade ? 0 : this.runner.distance - this.origin;
    }
    /** Jogging without obstacles, for the menu. */
    startParade(distance) {
      this.clear(distance);
      this.isParade = true;
      this.runner.speed = 9;
    }
    startRun({ seed, distance, multiplier }) {
      this.clear(distance);
      this.isParade = false;
      this.multiplier = multiplier;
      this.runner.speed = speedAt(0);
      this.generator.reset({ seed, origin: distance });
      this.generator.generateUntil(distance + viewDistance);
    }
    clear(distance) {
      Object.assign(this.runner, createRunner(), { distance });
      this.origin = distance;
      this.score = 0;
      this.stepCount = 0;
      this.inputs.length = 0;
      for (const key of Object.keys(this.totals)) this.totals[key] = 0;
      for (const kind of powerKinds) this.powerRemaining[kind] = 0;
      for (const item of this.obstacles) item.active = false;
      for (const item of this.tokens) item.active = false;
      for (const item of this.powers) item.active = false;
      this.rememberPrevious();
    }
    input(action) {
      if (!this.isParade && !this.runner.isCrashed && this.inputs.length < 4) this.inputs.push(action);
    }
    revive() {
      const { runner } = this;
      this.clearAhead(runner.speed * 2.1);
      runner.isCrashed = false;
      runner.graceRemaining = 1.6;
      runner.stumbleRemaining = 0;
      runner.slideRemaining = 0;
      runner.lane = Math.min(laneCount - 1, Math.max(0, Math.round(runner.x / laneToX(2)) + 1));
      this.beginLaneMove();
      runner.isGrounded = false;
      runner.velocityY = 0;
      this.totals.revives += 1;
      this.onEvent("revive");
    }
    step() {
      const { runner } = this;
      this.rememberPrevious();
      if (runner.isCrashed) return;
      this.stepCount += 1;
      this.readInputs();
      if (!this.isParade) runner.speed = speedAt(this.runDistance);
      runner.distance += runner.speed * stepSeconds;
      this.moveSideways();
      this.moveVertically();
      this.countDown();
      if (this.isParade) return;
      this.generator.generateUntil(runner.distance + viewDistance);
      this.recycle();
      this.collect();
      this.collide();
      const doubled = this.powerRemaining.double > 0 ? 2 : 1;
      this.score += runner.speed * stepSeconds * this.multiplier * doubled;
      if (runner.isGrounded && runner.y > 2) this.totals.roofMetres += runner.speed * stepSeconds;
    }
    rememberPrevious() {
      this.previous.distance = this.runner.distance;
      this.previous.x = this.runner.x;
      this.previous.y = this.runner.y;
    }
    readInputs() {
      const { runner } = this;
      for (const action of this.inputs) {
        if (action === "left" || action === "right") this.changeLane(action === "left" ? -1 : 1);
        else if (action === "jump") {
          runner.jumpBuffer = movement.jumpBufferSeconds;
          runner.slideBuffer = 0;
        } else {
          runner.slideBuffer = movement.slideBufferSeconds;
          runner.jumpBuffer = 0;
        }
      }
      this.inputs.length = 0;
      if (runner.jumpBuffer > 0 && (runner.isGrounded || runner.coyote > 0)) {
        const isHighstep = this.powerRemaining.highstep > 0;
        runner.velocityY = isHighstep ? movement.highstepVelocity : movement.jumpVelocity;
        runner.isGrounded = false;
        runner.coyote = 0;
        runner.jumpBuffer = 0;
        runner.slideRemaining = 0;
        this.totals.jumps += 1;
        this.onEvent(isHighstep ? "highstep" : "jump");
      }
      if (runner.slideBuffer > 0) {
        runner.slideBuffer = 0;
        if (runner.isGrounded) this.beginSlide();
        else if (!runner.isDiving) {
          runner.isDiving = true;
          runner.velocityY = Math.min(runner.velocityY, movement.diveVelocity);
          this.onEvent("dive");
        }
      }
    }
    beginSlide() {
      this.runner.slideRemaining = movement.slideSeconds;
      this.totals.slides += 1;
      this.onEvent("slide");
    }
    changeLane(direction) {
      const { runner } = this;
      const target = runner.lane + direction;
      if (target < 0 || target >= laneCount) return;
      for (const obstacle of this.obstacles) {
        if (!obstacle.active || !isBlocking(obstacle.kind) || obstacle.lane !== runner.lane || runner.y > 1.5) continue;
        const ahead = obstacleFront(obstacle, runner.distance) - runner.distance;
        if (ahead > 0 && ahead < runner.speed * 0.34) {
          this.totals.closeCalls += 1;
          this.score += 50 * this.multiplier;
          this.onEvent("closeCall");
          break;
        }
      }
      runner.laneBefore = runner.lane;
      runner.lane = target;
      this.beginLaneMove();
      this.onEvent("lane");
    }
    beginLaneMove() {
      const { runner } = this;
      runner.laneStartX = runner.x;
      runner.laneStartVelocity = runner.velocityX;
      runner.laneElapsed = 0;
    }
    /** A Hermite curve from the current place and speed, so a change of mind stays smooth. */
    moveSideways() {
      const { runner } = this;
      const speedShare = Math.min(1, Math.max(0, (runner.speed - movement.startSpeed) / (movement.topSpeed - movement.startSpeed)));
      const duration = movement.laneChangeSeconds * (1 - movement.laneQuickening * speedShare);
      const target = laneToX(runner.lane);
      runner.laneElapsed = Math.min(duration, runner.laneElapsed + stepSeconds);
      const progress = runner.laneElapsed / duration;
      const squared = progress * progress;
      const cubed = squared * progress;
      const nextX = (2 * cubed - 3 * squared + 1) * runner.laneStartX + (cubed - 2 * squared + progress) * duration * runner.laneStartVelocity + (3 * squared - 2 * cubed) * target;
      runner.velocityX = progress >= 1 ? 0 : (nextX - runner.x) / stepSeconds;
      runner.x = progress >= 1 ? target : nextX;
    }
    moveVertically() {
      const { runner } = this;
      const support = this.supportHeight();
      if (runner.isGrounded) {
        if (support >= runner.y - 0.3) {
          runner.y = support;
          runner.velocityY = 0;
          return;
        }
        runner.isGrounded = false;
        runner.velocityY = 0;
        runner.coyote = movement.coyoteSeconds;
      }
      const pull = runner.velocityY > 0 ? movement.riseGravity : movement.fallGravity;
      runner.y += runner.velocityY * stepSeconds - 0.5 * pull * stepSeconds * stepSeconds;
      runner.velocityY -= pull * stepSeconds;
      if (runner.velocityY <= 0 && runner.y <= support) {
        runner.impact = -runner.velocityY;
        runner.y = support;
        runner.velocityY = 0;
        runner.isGrounded = true;
        runner.coyote = 0;
        this.onEvent("land");
        if (runner.isDiving) {
          runner.isDiving = false;
          this.beginSlide();
        }
      }
    }
    supportHeight() {
      const { runner } = this;
      let height = 0;
      for (const obstacle of this.obstacles) {
        if (!obstacle.active || !isRideable(obstacle.kind)) continue;
        const along = runner.distance - obstacleFront(obstacle, runner.distance);
        if (along < -runnerBody.halfDepth || along > obstacle.length + runnerBody.halfDepth) continue;
        if (Math.abs(runner.x - obstacleX(obstacle, runner.distance)) > obstacle.halfWidth + 0.2) continue;
        const surface = surfaceHeight(obstacle, along);
        if (surface <= runner.y + movement.stepUpHeight && surface > height) height = surface;
      }
      return height;
    }
    countDown() {
      const { runner, powerRemaining } = this;
      runner.jumpBuffer = Math.max(0, runner.jumpBuffer - stepSeconds);
      runner.coyote = Math.max(0, runner.coyote - stepSeconds);
      runner.slideRemaining = Math.max(0, runner.slideRemaining - stepSeconds);
      runner.stumbleRemaining = Math.max(0, runner.stumbleRemaining - stepSeconds);
      runner.graceRemaining = Math.max(0, runner.graceRemaining - stepSeconds);
      for (const kind of powerKinds) {
        if (powerRemaining[kind] <= 0) continue;
        powerRemaining[kind] = Math.max(0, powerRemaining[kind] - stepSeconds);
        if (powerRemaining[kind] === 0) this.onEvent("powerEnd");
      }
    }
    recycle() {
      const behind = this.runner.distance - 14;
      for (const obstacle of this.obstacles) {
        if (obstacle.active && obstacleFront(obstacle, this.runner.distance) + obstacle.length < behind) obstacle.active = false;
      }
      for (const token of this.tokens) if (token.active && token.distance < behind) token.active = false;
      for (const power of this.powers) if (power.active && power.distance < behind) power.active = false;
    }
    collect() {
      const { runner } = this;
      const chest = runner.y + (runner.slideRemaining > 0 ? 0.4 : 0.9);
      const hasMagnet = this.powerRemaining.magnet > 0;
      for (const token of this.tokens) {
        if (!token.active) continue;
        const ahead = token.distance - runner.distance;
        if (hasMagnet && token.pull === 0 && ahead < 13 && ahead > -1 && Math.abs(token.y - chest) < 5) token.pull = stepSeconds;
        if (token.pull > 0) {
          token.pull += stepSeconds;
          const blend = Math.min(1, token.pull * 0.14);
          token.x += (runner.x - token.x) * blend;
          token.y += (chest - token.y) * blend;
          token.distance += (runner.distance - token.distance) * blend + runner.speed * stepSeconds * 0.6;
        }
        if (Math.abs(ahead) < 0.95 && Math.abs(token.x - runner.x) < 0.95 && Math.abs(token.y - chest) < 1.15) {
          token.active = false;
          this.totals.tokens += 1;
          this.score += 5 * this.multiplier;
          this.onEvent("token", token);
        }
      }
      for (const power of this.powers) {
        if (!power.active || Math.abs(power.distance - runner.distance) > 1.1) continue;
        if (Math.abs(power.x - runner.x) > 1.1 || runner.y > 2.4) continue;
        power.active = false;
        this.totals.powers += 1;
        this.powerRemaining[power.kind] = this.powerSeconds[power.kind];
        this.onEvent("power", power);
      }
    }
    collide() {
      const { runner, previous } = this;
      if (runner.graceRemaining > 0) return;
      const isLow = runner.slideRemaining > 0 || runner.isDiving;
      const feet = runner.y + runnerBody.footClearance;
      const head = runner.y + (isLow ? runnerBody.slidingHeight : runnerBody.standingHeight);
      const { halfDepth, halfWidth } = runnerBody;
      for (const obstacle of this.obstacles) {
        if (!obstacle.active) continue;
        const front = obstacleFront(obstacle, runner.distance);
        if (runner.distance + halfDepth < front || previous.distance - halfDepth > front + obstacle.length) continue;
        const centre = obstacleX(obstacle, runner.distance);
        const reach = obstacle.halfWidth + halfWidth;
        const overlap = reach - Math.abs(runner.x - centre);
        if (overlap <= 0 || head <= obstacle.bottom) continue;
        const surface = surfaceHeight(obstacle, runner.distance - front);
        const clearance = isRideable(obstacle.kind) ? runner.y + movement.stepUpHeight : feet;
        if (clearance >= surface) continue;
        const wasBeside = Math.abs(previous.x - centre) >= reach;
        const isGraze = overlap < 0.42 && Math.abs(runner.velocityX) > 1;
        if (wasBeside || isGraze) {
          this.bump(centre);
          return;
        }
        this.hit(obstacle);
        return;
      }
    }
    bump(centre) {
      const { runner } = this;
      const away = runner.x >= centre ? 1 : -1;
      if (runner.stumbleRemaining > 0 && runner.stumbleRemaining < movement.stumbleSeconds - 0.3) {
        if (this.powerRemaining.shield > 0) this.breakShield();
        else {
          runner.isCrashed = true;
          this.onEvent("crash");
          return;
        }
      }
      runner.x = this.previous.x;
      runner.velocityX = away * 6;
      const nearest = away > 0 ? Math.ceil(runner.x / laneToX(2) - 0.05) : Math.floor(runner.x / laneToX(2) + 0.05);
      runner.lane = Math.min(laneCount - 1, Math.max(0, nearest + 1));
      this.beginLaneMove();
      runner.stumbleRemaining = movement.stumbleSeconds;
      this.onEvent("bump");
    }
    hit(obstacle) {
      if (this.powerRemaining.shield > 0) {
        this.breakShield();
        return;
      }
      this.runner.isCrashed = true;
      this.onEvent("crash", obstacle);
    }
    breakShield() {
      this.powerRemaining.shield = 0;
      this.clearAhead(this.runner.speed * 1.3);
      this.runner.graceRemaining = 0.9;
      this.onEvent("shieldBreak");
    }
    clearAhead(reach) {
      const { distance } = this.runner;
      for (const obstacle of this.obstacles) {
        if (!obstacle.active) continue;
        const front = obstacleFront(obstacle, distance);
        if (front < distance + reach || obstacle.start < distance + reach) obstacle.active = false;
      }
    }
  };

  // source/Stage.ts
  var THREE8 = __toESM(require_three());
  var import_EffectComposer = __toESM(require_three());
  var import_OutputPass = __toESM(require_three());
  var import_RenderPass = __toESM(require_three());
  var import_UnrealBloomPass = __toESM(require_three());

  // source/buildProps.ts
  var bothSides2 = [-1, 1];
  var signal = { jump: "#ffb52e", slide: "#2fd6ff", avoid: "#ff4d5e" };
  function buildCar(isFront) {
    const { carLength, roofHeight } = train;
    const builder = new ShapeBuilder();
    const centre = -carLength / 2;
    builder.box({ size: [2.1, 2.2, carLength - 0.3], bevel: 0.22, at: [0, 1.72, centre], color: "#ffffff" });
    builder.box({ size: [1.74, 0.1, carLength - 0.5], at: [0, roofHeight - 0.05, centre], color: "#565d6c" });
    for (let rib = 0; rib < 6; rib += 1) builder.box({ size: [1.74, 0.03, 0.1], at: [0, roofHeight, -1.3 - rib * 2.08], color: "#474e5c" });
    for (const at of [-3.6, -9.4]) builder.box({ size: [1.1, 0.03, 1.5], at: [0, roofHeight + 0.005, at], color: "#3a404c" });
    for (const side of bothSides2) {
      builder.box({ size: [0.08, 0.05, carLength - 0.6], at: [side * 0.84, roofHeight - 0.02, centre], color: "#c8f04b", glow: 0.7 });
      builder.box({ size: [0.05, 0.78, carLength - 1.6], at: [side * 1.04, 2.05, centre], color: "#141c2b" });
      for (const at of [-1.55, -5.55, -7.45, -11.45]) builder.box({ size: [0.05, 0.54, 1.5], at: [side * 1.056, 2.05, at], color: "#ffe0a8", glow: 0.6 });
      for (const at of [-3.5, -9.5]) {
        builder.box({ size: [0.07, 1.95, 1.36], at: [side * 1.045, 1.62, at], color: "#e6ebf2" });
        builder.box({ size: [0.075, 1.95, 0.035], at: [side * 1.05, 1.62, at], color: "#1b2230" });
        for (const half of bothSides2) builder.box({ size: [0.078, 0.8, 0.42], at: [side * 1.05, 2.05, at + half * 0.33], color: "#ffe0a8", glow: 0.55 });
        builder.box({ size: [0.09, 0.07, 1.5], at: [side * 1.05, 0.66, at], color: "#ffd23f", glow: 0.35 });
        builder.box({ size: [0.05, 0.1, 0.5], at: [side * 1.07, 2.72, at], color: "#7dff8a", glow: 1.2 });
      }
      builder.box({ size: [0.05, 0.14, carLength - 0.9], at: [side * 1.05, 1.2, centre], color: "#fff6e0" });
      builder.box({ size: [0.05, 0.05, carLength - 0.9], at: [side * 1.05, 2.56, centre], color: "#fff6e0" });
    }
    builder.box({ size: [1.9, 0.42, carLength - 0.8], at: [0, 0.5, centre], color: "#232832" });
    for (const at of [-5.4, -7.7]) builder.box({ size: [1.7, 0.36, 1.7], bevel: 0.05, at: [0, 0.36, at], color: "#2d323d" });
    for (const bogie of [-2.4, -carLength + 2.4]) {
      builder.box({ size: [1.72, 0.2, 2.5], at: [0, 0.36, bogie], color: "#1c1f26" });
      for (const axle of [-0.8, 0.8]) {
        builder.tube({ radius: 0.06, height: 1.5, sides: 6, turn: [0, 0, Math.PI / 2], at: [0, 0.3, bogie + axle], color: "#5d6470" });
        for (const side of bothSides2) {
          builder.tube({ radius: 0.33, height: 0.13, sides: 14, turn: [0, 0, Math.PI / 2], at: [side * 0.72, 0.3, bogie + axle], color: "#8a94a6" });
          builder.tube({ radius: 0.37, height: 0.03, sides: 14, turn: [0, 0, Math.PI / 2], at: [side * 0.64, 0.3, bogie + axle], color: "#6b7482" });
          builder.box({ size: [0.1, 0.22, 0.16], at: [side * 0.88, 0.42, bogie + axle], color: "#ffb52e" });
        }
      }
    }
    builder.box({ size: [1.4, 1.95, 0.3], at: [0, 1.62, -carLength + 0.08], color: "#1b1e26" });
    builder.box({ size: [0.3, 0.2, 0.5], at: [0, 0.62, -carLength - 0.02], color: "#39414f" });
    builder.box({ size: [1.66, 0.9, 0.1], bevel: 0.04, at: [0, 2.1, -0.13], color: "#101724" });
    builder.box({ size: [0.06, 0.9, 0.11], at: [0, 2.1, -0.125], color: "#2a3142" });
    for (const side of bothSides2) builder.box({ size: [0.5, 0.03, 0.03], turn: [0, 0, side * 0.5], at: [side * 0.42, 1.86, -0.07], color: "#0c0f16" });
    builder.box({ size: [1.1, 0.2, 0.08], at: [0, 2.7, -0.12], color: "#ffd23f", glow: 1.1 });
    builder.box({ size: [2.02, 0.26, 0.14], bevel: 0.04, at: [0, 0.74, -0.1], color: "#39414f" });
    builder.box({ size: [1.5, 0.3, 0.2], at: [0, 0.42, -0.06], turn: [0.35, 0, 0], color: "#232832" });
    builder.box({ size: [0.26, 0.2, 0.4], at: [0, 0.62, 0.08], color: "#565d6c" });
    for (const side of bothSides2) {
      builder.box({ size: [0.52, 0.3, 0.08], bevel: 0.03, at: [side * 0.72, 1.2, -0.11], color: "#1b2230" });
      builder.tube({ radius: 0.17, height: 0.1, sides: 14, turn: [Math.PI / 2, 0, 0], at: [side * 0.72, 1.2, -0.08], color: isFront ? "#fff6d8" : "#ff5a5a", glow: isFront ? 2.6 : 1 });
      builder.box({ size: [0.2, 0.08, 0.08], at: [side * 0.72, 1.02, -0.08], color: isFront ? "#ffb52e" : "#ff5a5a", glow: isFront ? 1 : 0.6 });
    }
    return builder.build();
  }
  function buildRamp() {
    const { rampLength, roofHeight } = train;
    const angle = Math.atan2(roofHeight, rampLength);
    const deck = Math.hypot(roofHeight, rampLength);
    const builder = new ShapeBuilder();
    builder.box({ size: [2.1, 0.16, deck], turn: [angle, 0, 0], at: [0, roofHeight / 2 - 0.08, -rampLength / 2], color: "#ffffff" });
    for (let index = 0; index < 4; index += 1) {
      const share = 0.16 + index * 0.21;
      for (const side of bothSides2) {
        builder.box({ size: [0.75, 0.05, 0.26], turn: [angle, side * 0.55, 0], at: [side * 0.3, roofHeight * share + 0.02, -rampLength * share], color: "#c8f04b", glow: 1.3 });
      }
    }
    for (const side of bothSides2) {
      builder.box({ size: [0.1, 0.24, deck], turn: [angle, 0, 0], at: [side * 1.02, roofHeight / 2, -rampLength / 2], color: "#39414f" });
      for (const share of [0.4, 0.65, 0.92]) builder.box({ size: [0.16, roofHeight * share, 0.2], at: [side * 0.85, roofHeight * share / 2 - 0.1, -rampLength * share], color: "#59627a" });
    }
    return builder.build();
  }
  function buildProps() {
    const hurdle = new ShapeBuilder();
    for (const side of bothSides2) {
      hurdle.box({ size: [0.16, 1, 0.3], bevel: 0.04, at: [side * 0.92, 0.48, -0.2], color: "#38404f" });
      hurdle.ball({ radius: 0.13, detail: 10, at: [side * 0.92, 1.03, -0.2], color: signal.jump, glow: 2 });
    }
    for (const y of [0.4, 0.8]) {
      hurdle.box({ size: [1.9, 0.27, 0.14], bevel: 0.03, at: [0, y, -0.16], color: "#fdf7ea" });
      for (let index = 0; index < 4; index += 1) hurdle.box({ size: [0.24, 0.275, 0.16], at: [-0.72 + index * 0.48, y, -0.15], color: signal.jump, glow: 0.35 });
    }
    const gate = new ShapeBuilder();
    for (const side of bothSides2) gate.box({ size: [0.18, 3.1, 0.3], bevel: 0.05, at: [side * 1.03, 1.55, -0.2], color: "#38404f" });
    gate.box({ size: [2, 1.55, 0.18], bevel: 0.06, at: [0, 1.95, -0.2], color: "#eef6fa" });
    gate.box({ size: [2, 0.18, 0.24], at: [0, 1.17, -0.2], color: signal.slide, glow: 1.2 });
    for (const y of [1.78, 2.2]) {
      for (const side of bothSides2) gate.box({ size: [0.55, 0.15, 0.06], turn: [0, 0, side * 0.65], at: [side * 0.2, y, -0.09], color: signal.slide, glow: 0.7 });
    }
    gate.box({ size: [2.2, 0.2, 0.32], at: [0, 2.98, -0.2], color: "#38404f" });
    const beam = new ShapeBuilder();
    for (const side of bothSides2) {
      beam.box({ size: [0.28, 1.5, 0.35], bevel: 0.06, at: [side * 0.98, 0.72, -0.18], color: "#38404f" });
      beam.box({ size: [0.1, 0.5, 0.05], at: [side * 0.98, 1.05, 0.01], color: "#ffffff", glow: 1 });
    }
    beam.tube({ radius: 0.13, height: 1.8, sides: 10, turn: [0, 0, Math.PI / 2], at: [0, 1.14, -0.18], color: "#d6a1ff", glow: 1.5 });
    const wall = new ShapeBuilder();
    wall.box({ size: [2.1, 3.3, 0.9], bevel: 0.12, at: [0, 1.65, -0.45], color: "#4a5268" });
    wall.box({ size: [1.75, 1.75, 0.08], bevel: 0.03, at: [0, 2.1, 0.01], color: "#242a3a" });
    for (const turn of [Math.PI / 4, -Math.PI / 4]) wall.box({ size: [1.7, 0.26, 0.08], turn: [0, 0, turn], at: [0, 2.1, 0.06], color: signal.avoid, glow: 1.3 });
    for (let index = 0; index < 5; index += 1) wall.box({ size: [0.2, 0.62, 0.05], turn: [0, 0, 0.5], at: [-0.76 + index * 0.38, 0.6, 0.02], color: "#ffd23f" });
    const cart = new ShapeBuilder();
    cart.box({ size: [2, 1.1, 1.8], bevel: 0.2, at: [0, 0.95, -0.9], color: signal.avoid });
    cart.box({ size: [1.5, 0.95, 1.2], bevel: 0.16, at: [0, 1.85, -1], color: "#1a2436" });
    cart.box({ size: [2.05, 0.2, 1.85], at: [0, 0.38, -0.9], color: "#ffd23f", glow: 0.5 });
    cart.ball({ radius: 0.2, detail: 10, at: [0, 2.42, -1], color: "#ffb52e", glow: 2.4 });
    for (const side of bothSides2) {
      cart.tube({ radius: 0.16, height: 0.1, sides: 12, turn: [Math.PI / 2, 0, 0], at: [side * 0.65, 1.05, 0.02], color: "#fff6d8", glow: 2 });
      cart.tube({ radius: 0.32, height: 0.25, sides: 12, at: [side * 0.7, 0.16, -0.9], color: "#7de8ff", glow: 1 });
    }
    const token = new ShapeBuilder();
    token.ring({ radius: 0.29, thickness: 0.095, sides: 20, color: "#ffc02e", glow: 0.55 });
    token.box({ size: [0.09, 0.44, 0.09], at: [0, 0, 0], color: "#fff0b8", glow: 0.8 });
    const magnet = new ShapeBuilder();
    magnet.ring({ radius: 0.34, thickness: 0.14, arc: Math.PI, sides: 14, color: "#ff4d5e", glow: 0.4 });
    for (const side of bothSides2) {
      magnet.tube({ radius: 0.14, height: 0.26, at: [side * 0.34, -0.13, 0], color: "#ff4d5e", glow: 0.4 });
      magnet.tube({ radius: 0.145, height: 0.18, at: [side * 0.34, -0.34, 0], color: "#ffffff", glow: 0.7 });
    }
    const shield = new ShapeBuilder();
    shield.tube({ radius: 0.5, height: 0.16, sides: 6, turn: [Math.PI / 2, 0, 0], color: "#2fd6ff", glow: 0.6 });
    shield.tube({ radius: 0.32, height: 0.22, sides: 6, turn: [Math.PI / 2, 0, 0], color: "#f2fdff", glow: 0.6 });
    const double = new ShapeBuilder();
    for (const side of bothSides2) double.ring({ radius: 0.28, thickness: 0.09, sides: 18, at: [side * 0.2, 0, side * 0.08], color: side > 0 ? "#ffc02e" : "#b07bff", glow: 0.8 });
    const highstep = new ShapeBuilder();
    highstep.box({ size: [0.3, 0.44, 0.3], bevel: 0.08, at: [0, 0.2, 0.08], color: "#c8f04b", glow: 0.5 });
    highstep.box({ size: [0.3, 0.24, 0.56], bevel: 0.08, at: [0, -0.06, -0.05], color: "#c8f04b", glow: 0.5 });
    for (const y of [-0.28, -0.4]) highstep.ring({ radius: 0.2, thickness: 0.045, sides: 14, turn: [Math.PI / 2, 0, 0], at: [0, y, -0.02], color: "#ffffff", glow: 0.6 });
    return {
      hurdle: hurdle.build(),
      gate: gate.build(),
      beam: beam.build(),
      wall: wall.build(),
      cart: cart.build(),
      trainFront: buildCar(true),
      trainCar: buildCar(false),
      ramp: buildRamp(),
      token: token.build(),
      magnet: magnet.build(),
      shield: shield.build(),
      double: double.build(),
      highstep: highstep.build()
    };
  }

  // source/ChaseCamera.ts
  var THREE4 = __toESM(require_three());
  var ChaseCamera = class {
    constructor() {
      this.camera = new THREE4.PerspectiveCamera(60, 1, 0.1, 900);
      this.followed = { x: 0, y: 0 };
      this.blend = 0;
      this.shakeEnergy = 0;
      this.clock = 0;
      this.look = new THREE4.Vector3();
      this.menuLook = new THREE4.Vector3();
      this.menuPlace = new THREE4.Vector3();
    }
    /** 0 while facing the runner in the menu, 1 once settled behind. */
    get share() {
      return this.blend;
    }
    shake(energy) {
      this.shakeEnergy = Math.min(1, this.shakeEnergy + energy);
    }
    snap(shot) {
      this.blend = shot === "chase" ? 1 : 0;
      this.followed.x = this.followed.y = 0;
      this.shakeEnergy = 0;
    }
    update(frame) {
      const { shot, x, y, speedShare, frameSeconds, isSteady, aspect, menuShift } = frame;
      this.clock += frameSeconds;
      this.followed.x += (x - this.followed.x) * (1 - Math.exp(-13 * frameSeconds));
      this.followed.y += (y - this.followed.y) * (1 - Math.exp(-(y > this.followed.y ? 6.5 : 10) * frameSeconds));
      const goal = shot === "chase" ? 1 : 0;
      this.blend += (goal - this.blend) * (1 - Math.exp(-4.6 * frameSeconds));
      if (Math.abs(goal - this.blend) < 5e-4) this.blend = goal;
      this.shakeEnergy *= Math.exp(-5.5 * frameSeconds);
      const isTall = aspect < 0.8;
      const distance = isTall ? 7.6 : 6.4;
      const lift = Math.min(8, this.followed.y * 0.82 + (isTall ? 4.7 : 4.1));
      const { camera, look, menuLook, menuPlace, blend } = this;
      camera.position.set(this.followed.x * 0.72, lift, distance);
      look.set(this.followed.x * 0.82, this.followed.y * 0.72 + 1.15, -7.5);
      const sway = isSteady ? 0 : Math.sin(this.clock * 0.35) * 0.18;
      menuPlace.set(2.1 + sway, 1.55, isTall ? -5.6 : -4.3);
      menuLook.set(menuShift, isTall ? 0.1 : 0.95, 0);
      const eased = blend * blend * (3 - 2 * blend);
      if (eased < 1) {
        const angle = eased * Math.PI;
        const swing = Math.sin(angle) * 5.5;
        camera.position.lerpVectors(menuPlace, camera.position, eased);
        camera.position.x += swing;
        camera.position.y += Math.sin(angle) * 0.8;
        look.lerpVectors(menuLook, look, eased);
      }
      camera.up.set(0, 1, 0);
      camera.lookAt(look);
      if (!isSteady) {
        const energy = this.shakeEnergy * this.shakeEnergy;
        camera.rotation.z += (this.followed.x - x) * 0.012 * eased + Math.sin(this.clock * 61) * energy * 0.035;
        camera.position.x += Math.sin(this.clock * 73) * energy * 0.28;
        camera.position.y += Math.sin(this.clock * 89) * energy * 0.24;
      }
      const wide = isTall ? 74 : aspect < 1.2 ? 66 : 58;
      const view = 44 + (isTall ? 4 : 0) + (wide + (isSteady ? 0 : speedShare * 9) - 44 - (isTall ? 4 : 0)) * eased;
      if (Math.abs(camera.fov - view) > 0.01 || camera.aspect !== aspect) {
        camera.fov = view;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      }
    }
  };

  // source/Character.ts
  var THREE5 = __toESM(require_three());
  var jointNames = ["torso", "head", "leftShoulder", "rightShoulder", "leftElbow", "rightElbow", "leftHip", "rightHip", "leftKnee", "rightKnee"];
  var bothSides3 = [-1, 1];
  var damp = ({ from, to, rate, seconds }) => to + (from - to) * Math.exp(-rate * seconds);
  var Character = class {
    constructor(material) {
      this.material = material;
      this.root = new THREE5.Group();
      this.tumble = new THREE5.Group();
      this.pelvis = new THREE5.Group();
      this.joints = {};
      this.targets = Object.fromEntries(jointNames.map((name) => [name, 0]));
      this.swing = { torsoTwist: 0, armSpread: 0.12, pelvisHeight: 0.86, tumble: 0, sink: 0 };
      this.squash = 0;
      for (const name of jointNames) this.joints[name] = new THREE5.Group();
      const { torso, head, leftShoulder, rightShoulder, leftElbow, rightElbow, leftHip, rightHip, leftKnee, rightKnee } = this.joints;
      this.root.add(this.tumble);
      this.tumble.position.y = 0.8;
      this.tumble.add(this.pelvis);
      this.pelvis.add(torso, leftHip, rightHip);
      torso.add(head, leftShoulder, rightShoulder);
      leftShoulder.add(leftElbow);
      rightShoulder.add(rightElbow);
      leftHip.add(leftKnee);
      rightHip.add(rightKnee);
      head.position.set(0, 0.56, 0);
      leftShoulder.position.set(-0.27, 0.45, 0);
      rightShoulder.position.set(0.27, 0.45, 0);
      leftElbow.position.y = rightElbow.position.y = -0.28;
      leftHip.position.set(-0.12, 0, 0);
      rightHip.position.set(0.12, 0, 0);
      leftKnee.position.y = rightKnee.position.y = -0.38;
    }
    dress(key, outfit2) {
      const groups = [
        [this.pelvis, buildPelvis(key, outfit2)],
        [this.joints.torso, buildTorso(key, outfit2)],
        [this.joints.head, buildHead(key, outfit2)],
        [this.joints.leftShoulder, buildUpperArm(key, outfit2)],
        [this.joints.rightShoulder, buildUpperArm(key, outfit2)],
        [this.joints.leftElbow, buildForearm(key, outfit2)],
        [this.joints.rightElbow, buildForearm(key, outfit2)],
        [this.joints.leftHip, buildThigh(key, outfit2)],
        [this.joints.rightHip, buildThigh(key, outfit2)],
        [this.joints.leftKnee, buildShin(key, outfit2)],
        [this.joints.rightKnee, buildShin(key, outfit2)]
      ];
      for (const [group, geometry] of groups) {
        const existing = group.children.find((child) => child instanceof THREE5.Mesh);
        if (existing) {
          existing.geometry.dispose();
          existing.geometry = geometry;
          continue;
        }
        const mesh = new THREE5.Mesh(geometry, this.material);
        mesh.castShadow = true;
        mesh.frustumCulled = false;
        group.add(mesh);
      }
    }
    land() {
      this.squash = 1;
    }
    animate(frame) {
      const { motion, stride, motionSeconds, lean, frameSeconds, speedShare } = frame;
      const { targets, swing, joints } = this;
      const phase = stride * Math.PI * 2;
      const left = Math.sin(phase);
      const right = -left;
      let rate = 26;
      let spread = 0.14;
      let twist = 0;
      let pelvisHeight = 0.86;
      let tumble = 0;
      let sink = 0;
      if (motion === "run" || motion === "stumble") {
        const reach = 0.85 + speedShare * 0.3;
        targets.leftHip = left * reach + 0.22;
        targets.rightHip = right * reach + 0.22;
        targets.leftKnee = -0.35 - Math.max(0, -Math.cos(phase)) * 1.45;
        targets.rightKnee = -0.35 - Math.max(0, Math.cos(phase)) * 1.45;
        targets.leftShoulder = right * 0.95;
        targets.rightShoulder = left * 0.95;
        targets.leftElbow = targets.rightElbow = 1.5;
        targets.torso = -0.16 - speedShare * 0.14;
        targets.head = 0.12;
        twist = left * 0.16;
        pelvisHeight = 0.84 + Math.abs(Math.cos(phase)) * 0.075;
        rate = 40;
        if (motion === "stumble") {
          const wobble = Math.sin(motionSeconds * 22) * Math.exp(-motionSeconds * 3);
          targets.torso -= 0.35 * Math.exp(-motionSeconds * 3);
          spread = 0.14 + Math.abs(wobble) * 1.4;
          twist += wobble * 0.5;
        }
      } else if (motion === "rise" || motion === "flip") {
        targets.leftHip = 1.5;
        targets.rightHip = 0.35;
        targets.leftKnee = -1.7;
        targets.rightKnee = -1.1;
        targets.leftShoulder = 2.3;
        targets.rightShoulder = 1.5;
        targets.leftElbow = targets.rightElbow = 0.6;
        targets.torso = -0.22;
        targets.head = 0.2;
        spread = 0.55;
        rate = 18;
        if (motion === "flip") tumble = -Math.min(1, motionSeconds / 0.62) * Math.PI * 2;
      } else if (motion === "fall") {
        targets.leftHip = 0.75;
        targets.rightHip = -0.25;
        targets.leftKnee = -0.6;
        targets.rightKnee = -0.75;
        targets.leftShoulder = 1.2;
        targets.rightShoulder = 0.7;
        targets.leftElbow = targets.rightElbow = 0.5;
        targets.torso = -0.12;
        targets.head = -0.1;
        spread = 1.05;
        rate = 14;
      } else if (motion === "slide") {
        targets.leftHip = 1.45;
        targets.rightHip = 1.75;
        targets.leftKnee = -0.05;
        targets.rightKnee = -1.5;
        targets.leftShoulder = -0.9;
        targets.rightShoulder = 1.1;
        targets.leftElbow = 0.3;
        targets.rightElbow = 0.7;
        targets.torso = 0.92;
        targets.head = -0.65;
        spread = 0.5;
        pelvisHeight = 0.2;
        rate = 30;
      } else if (motion === "roll") {
        targets.leftHip = targets.rightHip = 2.1;
        targets.leftKnee = targets.rightKnee = -2.2;
        targets.leftShoulder = targets.rightShoulder = 1.2;
        targets.leftElbow = targets.rightElbow = 1.7;
        targets.torso = -0.75;
        targets.head = -0.5;
        pelvisHeight = 0.62;
        sink = 0.36;
        tumble = -Math.min(1, motionSeconds / 0.5) * Math.PI * 2;
        rate = 34;
      } else {
        const settle = Math.min(1, motionSeconds / 0.42);
        targets.leftHip = 0.9;
        targets.rightHip = 0.35;
        targets.leftKnee = -0.7;
        targets.rightKnee = -0.25;
        targets.leftShoulder = 2.4;
        targets.rightShoulder = 1.9;
        targets.leftElbow = 0.4;
        targets.rightElbow = 0.9;
        targets.torso = 0.1;
        targets.head = 0.35;
        spread = 1.1;
        tumble = settle * 1.42;
        sink = settle * settle * 0.62 - Math.sin(settle * Math.PI) * 0.7;
        rate = 16;
      }
      for (const name of jointNames) joints[name].rotation.x = damp({ from: joints[name].rotation.x, to: targets[name], rate, seconds: frameSeconds });
      swing.armSpread = damp({ from: swing.armSpread, to: spread, rate, seconds: frameSeconds });
      swing.torsoTwist = damp({ from: swing.torsoTwist, to: twist, rate, seconds: frameSeconds });
      swing.pelvisHeight = damp({ from: swing.pelvisHeight, to: pelvisHeight, rate: 30, seconds: frameSeconds });
      swing.sink = damp({ from: swing.sink, to: sink, rate: 30, seconds: frameSeconds });
      this.squash = damp({ from: this.squash, to: 0, rate: 11, seconds: frameSeconds });
      joints.leftShoulder.rotation.z = -swing.armSpread;
      joints.rightShoulder.rotation.z = swing.armSpread;
      joints.torso.rotation.y = swing.torsoTwist;
      joints.head.rotation.y = -swing.torsoTwist * 0.8;
      this.tumble.rotation.x = tumble;
      this.tumble.position.y = 0.8 - swing.sink;
      this.pelvis.position.y = swing.pelvisHeight - 0.8 - this.squash * 0.16;
      this.root.rotation.z = -lean * 0.3;
      this.root.rotation.y = -lean * 0.34;
    }
  };
  function buildPelvis(key, outfit2) {
    const builder = new ShapeBuilder().box({ size: [0.36, 0.22, 0.25], bevel: 0.08, at: [0, 0.02, 0], color: outfit2.secondary });
    builder.box({ size: [0.375, 0.05, 0.265], bevel: 0.02, at: [0, 0.12, 0], color: outfit2.accent });
    if (key === "tamsin") for (const side of bothSides3) builder.box({ size: [0.11, 0.17, 0.1], bevel: 0.03, at: [side * 0.2, 0, 0.06], color: outfit2.shoes });
    return builder.build();
  }
  function buildTorso(key, outfit2) {
    const builder = new ShapeBuilder();
    const { primary, secondary, accent } = outfit2;
    if (key === "okto") {
      builder.tube({ radius: 0.2, topRadius: 0.27, height: 0.44, sides: 16, at: [0, 0.3, 0], color: primary });
      builder.ball({ radius: 0.27, at: [0, 0.5, 0], scale: [1, 0.45, 1], color: primary });
      builder.box({ size: [0.3, 0.3, 0.12], bevel: 0.04, at: [0, 0.32, 0.22], color: secondary });
      for (let row = 0; row < 3; row += 1) builder.box({ size: [0.2, 0.035, 0.03], at: [0, 0.23 + row * 0.085, 0.29], color: accent, glow: 1.3 });
      builder.box({ size: [0.13, 0.1, 0.05], at: [0, 0.42, -0.25], color: accent, glow: 0.8 });
      return builder.build();
    }
    builder.box({ size: [0.44, 0.5, 0.27], bevel: 0.11, at: [0, 0.31, 0], color: primary });
    builder.box({ size: [0.455, 0.07, 0.285], bevel: 0.03, at: [0, 0.23, 0], color: accent, glow: 0.15 });
    builder.tube({ radius: 0.085, height: 0.12, at: [0, 0.58, 0], color: outfit2.skin });
    if (key === "juno") {
      builder.box({ size: [0.38, 0.44, 0.2], bevel: 0.07, at: [0.02, 0.35, 0.22], color: secondary });
      builder.box({ size: [0.3, 0.16, 0.06], bevel: 0.03, at: [0.02, 0.27, 0.33], color: primary });
      builder.box({ size: [0.24, 0.045, 0.03], at: [0.02, 0.48, 0.33], color: accent, glow: 0.9 });
      builder.box({ size: [0.2, 0.12, 0.3], bevel: 0.05, at: [0, 0.56, 0.03], color: secondary });
    } else if (key === "tamsin") {
      builder.ring({ radius: 0.13, thickness: 0.06, sides: 14, turn: [Math.PI / 2, 0, 0], at: [0, 0.57, 0], color: accent });
      builder.box({ size: [0.11, 0.42, 0.05], bevel: 0.02, turn: [-0.35, 0, 0.12], at: [0.08, 0.4, 0.22], color: accent });
      builder.tube({ radius: 0.13, topRadius: 0.17, height: 0.24, sides: 10, at: [-0.07, 0.28, 0.22], color: outfit2.shoes });
      for (const [x, y] of [[-0.13, 0.46], [-0.02, 0.5], [-0.08, 0.55]]) builder.rock({ radius: 0.075, detail: 0, at: [x, y, 0.22], color: "#7cc355" });
    } else {
      builder.box({ size: [0.5, 0.74, 0.05], bevel: 0.02, turn: [-0.2, 0, 0], at: [0, 0.17, 0.23], color: secondary });
      builder.box({ size: [0.5, 0.05, 0.06], turn: [-0.2, 0, 0], at: [0, -0.17, 0.31], color: accent, glow: 0.5 });
      builder.box({ size: [0.5, 0.15, 0.36], bevel: 0.07, at: [0, 0.53, 0.02], color: secondary });
      builder.box({ size: [0.05, 0.85, 0.05], turn: [0, 0, 0.6], at: [0, 0.35, 0.3], color: accent, glow: 0.4 });
    }
    return builder.build();
  }
  function buildHead(key, outfit2) {
    const builder = new ShapeBuilder();
    const { skin, hair, primary, secondary, accent } = outfit2;
    if (key === "okto") {
      builder.box({ size: [0.46, 0.36, 0.38], bevel: 0.12, at: [0, 0.24, 0], color: skin });
      builder.box({ size: [0.36, 0.23, 0.05], bevel: 0.02, at: [0, 0.24, -0.18], color: "#121a2b" });
      for (const side of bothSides3) {
        builder.ball({ radius: 0.042, detail: 8, at: [side * 0.085, 0.26, -0.205], color: accent, glow: 2 });
        builder.tube({ radius: 0.075, height: 0.07, turn: [0, 0, Math.PI / 2], at: [side * 0.25, 0.24, 0], color: outfit2.shoes });
      }
      builder.tube({ radius: 0.25, height: 0.13, sides: 18, at: [0, 0.47, 0], color: hair });
      builder.box({ size: [0.36, 0.035, 0.18], bevel: 0.015, at: [0, 0.42, -0.24], color: hair });
      builder.tube({ radius: 0.255, height: 0.04, sides: 18, at: [0, 0.43, 0], color: outfit2.shoes, glow: 0.3 });
      return builder.build();
    }
    builder.ball({ radius: 0.215, detail: 18, at: [0, 0.22, 0], scale: [0.96, 1.06, 0.98], color: skin });
    for (const side of bothSides3) {
      builder.ball({ radius: 0.036, detail: 8, at: [side * 0.082, 0.235, -0.19], scale: [0.85, 1.3, 0.6], color: "#1c1622" });
      builder.ball({ radius: 0.012, detail: 6, at: [side * 0.082 + 0.012, 0.255, -0.213], color: "#ffffff", glow: 0.8 });
      builder.box({ size: [0.075, 0.018, 0.02], turn: [0, 0, side * -0.12], at: [side * 0.082, 0.315, -0.19], color: hair });
    }
    builder.ball({ radius: 0.026, detail: 7, at: [0, 0.185, -0.215], color: skin });
    builder.box({ size: [0.075, 0.016, 0.02], at: [0, 0.125, -0.196], color: "#8a3b3f" });
    if (key === "juno") {
      builder.ball({ radius: 0.245, detail: 18, at: [0, 0.27, 0.045], scale: [1, 0.98, 1], color: hair });
      builder.box({ size: [0.45, 0.2, 0.26], bevel: 0.09, at: [0, 0.13, 0.09], color: hair });
      builder.box({ size: [0.36, 0.09, 0.12], bevel: 0.04, turn: [0.3, 0, 0.12], at: [0.02, 0.39, -0.15], color: hair });
      builder.ring({ radius: 0.27, thickness: 0.026, arc: Math.PI, sides: 18, at: [0, 0.27, 0.02], color: accent });
      for (const side of bothSides3) builder.tube({ radius: 0.09, height: 0.075, sides: 14, turn: [0, 0, Math.PI / 2], at: [side * 0.265, 0.23, 0.02], color: accent, glow: 0.5 });
    } else if (key === "tamsin") {
      builder.ball({ radius: 0.235, detail: 16, at: [0, 0.27, 0.04], color: hair });
      builder.limb({ radius: 0.075, length: 0.26, turn: [-0.3, 0, 0], at: [0, 0.07, 0.24], color: hair });
      builder.tube({ radius: 0.42, height: 0.035, sides: 22, turn: [-0.08, 0, 0], at: [0, 0.38, 0.01], color: secondary });
      builder.tube({ radius: 0.24, topRadius: 0.19, height: 0.19, sides: 18, turn: [-0.08, 0, 0], at: [0, 0.48, 0.02], color: secondary });
      builder.tube({ radius: 0.247, height: 0.055, sides: 18, turn: [-0.08, 0, 0], at: [0, 0.42, 0.015], color: primary });
      builder.rock({ radius: 0.07, at: [0.2, 0.44, 0.08], color: accent });
    } else {
      builder.ball({ radius: 0.28, detail: 16, at: [0, 0.25, 0.055], scale: [1, 1.06, 0.98], color: primary });
      builder.tube({ radius: 0.15, topRadius: 0.01, height: 0.27, sides: 10, turn: [1.95, 0, 0], at: [0, 0.33, 0.34], color: primary });
      builder.box({ size: [0.35, 0.085, 0.06], bevel: 0.03, at: [0, 0.24, -0.19], color: accent, glow: 1.2 });
      builder.box({ size: [0.29, 0.12, 0.07], bevel: 0.03, at: [0, 0.12, -0.17], color: secondary });
    }
    return builder.build();
  }
  function buildUpperArm(key, outfit2) {
    const color = key === "okto" ? outfit2.secondary : key === "tamsin" ? outfit2.skin : outfit2.primary;
    const builder = new ShapeBuilder().limb({ radius: 0.07, length: 0.2, at: [0, -0.14, 0], color });
    if (key === "okto" || key === "tamsin") builder.ball({ radius: 0.1, detail: 10, color: outfit2.primary });
    return builder.build();
  }
  function buildForearm(key, outfit2) {
    const sleeve = key === "okto" ? outfit2.primary : key === "bishop" ? outfit2.secondary : outfit2.skin;
    const builder = new ShapeBuilder().limb({ radius: 0.062, length: 0.17, at: [0, -0.12, 0], color: sleeve });
    builder.tube({ radius: 0.074, height: 0.06, at: [0, -0.2, 0], color: outfit2.accent, glow: 0.3 });
    return builder.ball({ radius: 0.082, detail: 10, at: [0, -0.28, 0], color: key === "juno" ? outfit2.secondary : outfit2.skin }).build();
  }
  function buildThigh(key, outfit2) {
    return new ShapeBuilder().limb({ radius: key === "okto" ? 0.075 : 0.095, length: 0.24, at: [0, -0.18, 0], color: outfit2.secondary }).build();
  }
  function buildShin(key, outfit2) {
    const color = key === "tamsin" || key === "juno" ? outfit2.skin : key === "okto" ? outfit2.primary : outfit2.secondary;
    const builder = new ShapeBuilder().limb({ radius: 0.07, length: 0.23, at: [0, -0.17, 0], color });
    builder.box({ size: [0.16, 0.13, 0.31], bevel: 0.055, at: [0, -0.4, -0.05], color: outfit2.shoes });
    builder.box({ size: [0.165, 0.035, 0.32], at: [0, -0.46, -0.05], color: outfit2.accent, glow: 0.4 });
    return builder.tube({ radius: 0.088, height: 0.09, at: [0, -0.31, 0], color: outfit2.primary }).build();
  }

  // source/createMaterials.ts
  var THREE6 = __toESM(require_three());
  var sharedUniforms = {
    worldBend: { value: new THREE6.Vector2(0, 11e-4) },
    nightAmount: { value: 0 },
    clock: { value: 0 },
    wetness: { value: 0 },
    dapple: { value: 0 }
  };
  function installWorldBend() {
    const chunks = THREE6.ShaderChunk;
    if (chunks.common.includes("worldBend")) return;
    chunks.common += "\nuniform vec2 worldBend;\n";
    chunks.project_vertex = chunks.project_vertex.replace(
      "gl_Position = projectionMatrix * mvPosition;",
      `float bendDepth = max(0.0, -mvPosition.z - 8.0);
     mvPosition.y -= bendDepth * bendDepth * worldBend.y;
     mvPosition.x += bendDepth * bendDepth * worldBend.x;
     gl_Position = projectionMatrix * mvPosition;`
    );
  }
  var fragmentHelpers = `
varying vec2 vSurface; varying vec3 vPlace; varying vec3 vFacing;
uniform float nightAmount; uniform float clock; uniform float wetness; uniform float dapple;
float hashAt(vec2 cell) { vec3 mixed = fract(vec3(cell.xyx) * 0.1031); mixed += dot(mixed, mixed.yzx + 33.33); return fract((mixed.x + mixed.y) * mixed.z); }
float noiseAt(vec2 place) { vec2 cell = floor(place); vec2 inside = fract(place); inside = inside * inside * (3.0 - 2.0 * inside);
  return mix(mix(hashAt(cell), hashAt(cell + vec2(1, 0)), inside.x), mix(hashAt(cell + vec2(0, 1)), hashAt(cell + vec2(1, 1)), inside.x), inside.y); }
`;
  var surfaceCode = `
vec3 extraGlow = diffuseColor.rgb * vSurface.x; float surfaceRoughness = -1.0;
if (vSurface.y > 0.5) {
  if (vSurface.y < 1.5) {
    if (abs(vFacing.y) < 0.4) {
      vec2 wall = abs(vFacing.x) > abs(vFacing.z) ? vPlace.zy : vPlace.xy;
      wall /= vec2(1.5, 2.1);
      vec2 cell = floor(wall); vec2 inside = abs(fract(wall) - 0.5); vec2 soft = fwidth(wall) + 0.012;
      float pane = smoothstep(0.32 + soft.x, 0.32 - soft.x, inside.x) * smoothstep(0.34 + soft.y, 0.34 - soft.y, inside.y);
      float far = smoothstep(0.25, 0.9, max(soft.x, soft.y)); pane = mix(pane, 0.42, far);
      float roll = hashAt(cell + floor(vPlace.xz * 0.02) * 17.0);
      vec3 glass = mix(vec3(0.10, 0.17, 0.26), vec3(0.32, 0.50, 0.62), roll * 0.6);
      diffuseColor.rgb = mix(diffuseColor.rgb, glass, pane * 0.85);
      surfaceRoughness = mix(0.8, 0.18, pane * (1.0 - far));
      vec3 lamp = mix(vec3(1.0, 0.62, 0.28), vec3(0.55, 0.85, 1.0), step(0.8, hashAt(cell + 9.0)));
      extraGlow += lamp * pane * mix(step(0.52, roll), 0.45, far) * nightAmount * 1.25;
    }
  } else if (vSurface.y < 2.5) {
    float grit = noiseAt(vPlace.xz * 7.0) * 0.6 + noiseAt(vPlace.xz * 19.0) * 0.4;
    diffuseColor.rgb *= 0.68 + grit * 0.62;
  } else if (vSurface.y < 3.5) {
    float swell = noiseAt(vPlace.xz * vec2(0.35, 0.8) + clock * 0.5) + noiseAt(vPlace.xz * vec2(0.9, 1.7) - clock * 0.4) * 0.5;
    diffuseColor.rgb *= 0.72 + swell * 0.38; extraGlow += vec3(0.7, 0.9, 1.0) * smoothstep(1.17, 1.32, swell) * 0.35; surfaceRoughness = 0.22;
  } else if (vSurface.y < 4.5) {
    float grain = noiseAt(vPlace.xy * vec2(0.25, 1.6)) * 0.55 + noiseAt(vPlace.zy * vec2(0.5, 2.6)) * 0.45;
    diffuseColor.rgb *= 0.74 + grain * 0.5;
  } else if (vSurface.y < 5.5) {
    float speck = noiseAt(vPlace.xz * 14.0) * 0.35 + noiseAt(vPlace.xz * 1.7) * 0.65;
    diffuseColor.rgb *= 0.86 + speck * 0.24;
  } else {
    float leafy = noiseAt(vPlace.xz * 1.9 + vPlace.y * 1.3) * 0.55 + noiseAt(vPlace.xy * 5.3 + vPlace.z * 4.1) * 0.45;
    diffuseColor.rgb *= 0.56 + leafy * 0.82;
    diffuseColor.rgb += vec3(0.05, 0.09, 0.0) * smoothstep(0.62, 0.9, leafy);
    surfaceRoughness = 0.82;
  }
}
float upward = smoothstep(0.55, 0.95, vFacing.y);
#ifdef GROUND_SHADE
if (abs(vFacing.y) < 0.4) diffuseColor.rgb *= mix(0.66, 1.0, smoothstep(-0.5, 2.4, vPlace.y));
if (wetness > 0.0 && upward > 0.0 && vSurface.x < 0.05 && (vSurface.y < 2.5 || vSurface.y > 3.5)) {
  float puddle = smoothstep(0.4, 0.62, noiseAt(vPlace.xz * 0.6));
  float sheen = wetness * upward * (0.3 + 0.7 * puddle);
  surfaceRoughness = mix(surfaceRoughness < 0.0 ? 0.68 : surfaceRoughness, 0.16, sheen);
  diffuseColor.rgb *= 1.0 - 0.3 * sheen;
}
#endif
if (dapple > 0.0) {
  float leafShade = noiseAt(vPlace.xz * 0.45 + clock * 0.06) * 0.6 + noiseAt(vPlace.xz * 1.4 - clock * 0.09) * 0.4;
  diffuseColor.rgb *= mix(1.0, 0.5 + smoothstep(0.36, 0.62, leafShade), dapple * (0.35 + 0.65 * upward));
}
`;
  var bumpCode = `
if (vSurface.y > 1.5 && (vSurface.y < 2.5 || vSurface.y > 3.5) && (vSurface.y < 4.5 || vSurface.y > 5.5)) {
  vec3 spot = vPlace * (vSurface.y > 5.5 ? 2.6 : 6.0);
  float lift = noiseAt(spot.xz + spot.y * 1.7) + noiseAt(spot.zy * 2.3 + spot.x) * 0.5;
  vec3 sigmaX = normalize(dFdx(-vViewPosition)); vec3 sigmaY = normalize(dFdy(-vViewPosition));
  vec3 firstCross = cross(sigmaY, normal); vec3 secondCross = cross(normal, sigmaX);
  float spread = dot(sigmaX, firstCross);
  float strength = 1.5 * min(1.0, 6.0 / max(0.5, length(vViewPosition)));
  vec3 slope = sign(spread) * (dFdx(lift) * firstCross + dFdy(lift) * secondCross) * strength;
  normal = normalize(abs(spread) * normal - slope);
}
`;
  function createWorldMaterial(options = {}) {
    const { hasGroundShade = false, ...settings } = options;
    const material = new THREE6.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.04, ...settings });
    if (hasGroundShade) material.defines = { ...material.defines, GROUND_SHADE: "" };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, sharedUniforms);
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 surface; varying vec2 vSurface; varying vec3 vPlace; varying vec3 vFacing;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSurface = surface; vPlace = position; vFacing = normal;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
${fragmentHelpers}`).replace("#include <color_fragment>", `#include <color_fragment>
${surfaceCode}`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
${bumpCode}`).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nif (surfaceRoughness >= 0.0) roughnessFactor = surfaceRoughness;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += extraGlow;");
    };
    return material;
  }

  // source/Particles.ts
  var THREE7 = __toESM(require_three());
  var capacity = 700;
  var colorCache = /* @__PURE__ */ new Map();
  var colorOf = (value) => {
    let color = colorCache.get(value);
    if (!color) colorCache.set(value, color = new THREE7.Color(value));
    return color;
  };
  var Particles = class {
    constructor() {
      this.positions = new Float32Array(capacity * 3);
      this.colors = new Float32Array(capacity * 3);
      this.looks = new Float32Array(capacity * 2);
      this.motion = new Float32Array(capacity * 6);
      this.geometry = new THREE7.BufferGeometry();
      this.scale = { value: 400 };
      this.nextSlot = 0;
      this.geometry.setAttribute("position", new THREE7.BufferAttribute(this.positions, 3).setUsage(THREE7.DynamicDrawUsage));
      this.geometry.setAttribute("tone", new THREE7.BufferAttribute(this.colors, 3).setUsage(THREE7.DynamicDrawUsage));
      this.geometry.setAttribute("look", new THREE7.BufferAttribute(this.looks, 2).setUsage(THREE7.DynamicDrawUsage));
      this.points = new THREE7.Points(this.geometry, new THREE7.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { scale: this.scale },
        vertexShader: `attribute vec3 tone; attribute vec2 look; varying vec3 vTone; varying float vFade; uniform float scale;
        void main() { vTone = tone; vFade = look.y; vec4 place = modelViewMatrix * vec4(position, 1.0);
          vFade *= smoothstep(1.2, 4.2, -place.z); gl_PointSize = look.x * scale / max(0.5, -place.z); gl_Position = projectionMatrix * place; }`,
        fragmentShader: `varying vec3 vTone; varying float vFade;
        void main() { float edge = smoothstep(0.5, 0.18, length(gl_PointCoord - 0.5)); if (edge * vFade < 0.01) discard;
          gl_FragColor = vec4(vTone * 1.25, edge * vFade); 
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
      }));
      this.points.frustumCulled = false;
    }
    resize(height) {
      this.scale.value = height * 0.9;
    }
    emit(burst) {
      for (let index = 0; index < burst.count; index += 1) {
        const slot = this.nextSlot;
        this.nextSlot = (slot + 1) % capacity;
        const angle = Math.random() * Math.PI * 2;
        const push = burst.speed * (0.35 + Math.random() * 0.65);
        const lift = Math.random() * 2 - 1;
        this.positions.set([burst.x, burst.y, burst.z], slot * 3);
        colorOf(burst.colors[index % burst.colors.length]).toArray(this.colors, slot * 3);
        this.looks[slot * 2] = burst.size * (0.6 + Math.random() * 0.8);
        this.looks[slot * 2 + 1] = 1;
        this.motion.set([Math.cos(angle) * push, lift * push + (burst.rise ?? 0), Math.sin(angle) * push, burst.gravity ?? 6, burst.seconds, burst.seconds], slot * 6);
      }
    }
    update(seconds, travel) {
      const { motion, positions, looks } = this;
      for (let slot = 0; slot < capacity; slot += 1) {
        const at = slot * 6;
        if (motion[at + 4] <= 0) continue;
        motion[at + 4] -= seconds;
        motion[at + 1] -= motion[at + 3] * seconds;
        positions[slot * 3] += motion[at] * seconds;
        positions[slot * 3 + 1] = Math.max(0.04, positions[slot * 3 + 1] + motion[at + 1] * seconds);
        positions[slot * 3 + 2] += motion[at + 2] * seconds + travel;
        const share = Math.max(0, motion[at + 4] / motion[at + 5]);
        looks[slot * 2 + 1] = Math.min(1, share * 1.6);
        if (share === 0) looks[slot * 2] = 0;
      }
      for (const name of ["position", "tone", "look"]) this.geometry.attributes[name].needsUpdate = true;
    }
  };

  // source/Stage.ts
  var qualities = {
    fast: { pixelRatio: 1, shadowSize: 0, isBloomOn: false, detailDistance: 80 },
    balanced: { pixelRatio: 1.5, shadowSize: 1024, isBloomOn: false, detailDistance: 130 },
    high: { pixelRatio: 2, shadowSize: 4096, isBloomOn: true, detailDistance: 220 }
  };
  var visibleChunks = 11;
  var trainTints = ["#ff6f52", "#3f9fe0", "#ffc145", "#3fb98a", "#a07bf0"].map((value) => new THREE8.Color(value));
  var white = new THREE8.Color("#ffffff");
  var placement = new THREE8.Object3D();
  var Stage = class {
    constructor(canvas) {
      this.chase = new ChaseCamera();
      this.particles = new Particles();
      this.showCollisionBoxes = false;
      this.quality = "high";
      this.worldNow = 0;
      this.scene = new THREE8.Scene();
      this.composer = null;
      this.bloom = null;
      this.sun = new THREE8.DirectionalLight("#ffffff", 3);
      this.fill = new THREE8.HemisphereLight("#ffffff", "#888888", 1);
      this.rim = new THREE8.DirectionalLight("#ffffff", 0.7);
      this.fog = new THREE8.Fog("#ffffff", 70, 205);
      this.chunks = [];
      this.worldShapes = [];
      this.stationShapes = [];
      this.landmarks = [];
      this.props = {};
      this.inspector = new THREE8.Group();
      this.boxPositions = new Float32Array(40 * 72);
      this.originChunk = Number.POSITIVE_INFINITY;
      this.startWorld = 0;
      this.isNight = false;
      this.stride = 0;
      this.motion = "run";
      this.motionSeconds = 0;
      this.isFlipping = false;
      this.isRolling = false;
      this.trail = null;
      this.trailDebt = 0;
      this.lastDistance = 0;
      this.inspectorNear = 0;
      this.width = 1;
      this.height = 1;
      this.tones = { top: new THREE8.Color(), horizon: new THREE8.Color(), sun: new THREE8.Color(), other: new THREE8.Color() };
      installWorldBend();
      this.renderer = new THREE8.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false });
      this.renderer.toneMapping = THREE8.NeutralToneMapping;
      this.renderer.toneMappingExposure = 1.02;
      this.renderer.shadowMap.type = THREE8.PCFSoftShadowMap;
      this.renderer.info.autoReset = false;
      this.scene.fog = this.fog;
      this.material = createWorldMaterial({ hasGroundShade: true });
      this.sun.position.set(-17, 30, 15);
      this.sun.target.position.set(0, 0, -15);
      this.sun.shadow.camera.left = -27;
      this.sun.shadow.camera.right = 27;
      this.sun.shadow.camera.top = 27;
      this.sun.shadow.camera.bottom = -27;
      this.sun.shadow.camera.near = 1;
      this.sun.shadow.camera.far = 170;
      this.sun.shadow.bias = -35e-5;
      this.sun.shadow.normalBias = 0.03;
      this.sun.shadow.radius = 2.4;
      this.sun.shadow.blurSamples = 12;
      this.pmrem = new THREE8.PMREMGenerator(this.renderer);
      this.environmentScene = new THREE8.Scene();
      this.environmentGround = new THREE8.Mesh(new THREE8.CircleGeometry(60, 24), new THREE8.MeshBasicMaterial({ color: "#555555" }));
      this.environmentGround.rotation.x = -Math.PI / 2;
      this.environmentGround.position.y = -1.5;
      this.environmentTarget = null;
      this.environmentKey = -1;
      this.rim.position.set(8, 9, -16);
      this.scene.add(this.sun, this.sun.target, this.fill, this.rim, this.particles.points);
      this.sky = this.createSky();
      this.scene.add(this.sky);
      const skyCopy = new THREE8.Mesh(new THREE8.SphereGeometry(40, 24, 16), this.sky.material);
      skyCopy.frustumCulled = false;
      this.environmentScene.add(skyCopy, this.environmentGround);
      this.tunnelShapes = [buildTunnelChunk(true), buildTunnelChunk(false)];
      for (let index = 0; index < visibleChunks; index += 1) {
        const chunk = { body: new THREE8.Mesh(this.tunnelShapes[1].body, this.material), detail: new THREE8.Mesh(this.tunnelShapes[1].detail, this.material) };
        chunk.body.castShadow = chunk.body.receiveShadow = true;
        chunk.detail.castShadow = chunk.detail.receiveShadow = true;
        this.chunks.push(chunk);
        this.scene.add(chunk.body, chunk.detail);
      }
      const amounts = {
        hurdle: 30,
        gate: 30,
        beam: 24,
        wall: 24,
        cart: 12,
        trainFront: 36,
        trainCar: 90,
        ramp: 16,
        token: 320,
        magnet: 4,
        shield: 4,
        double: 4,
        highstep: 4
      };
      const shapes = buildProps();
      for (const name of Object.keys(shapes)) {
        const isTrain = name === "trainFront" || name === "trainCar";
        const mesh = new THREE8.InstancedMesh(shapes[name], isTrain ? createWorldMaterial({ roughness: 0.3, metalness: 0.28, hasGroundShade: true }) : this.material, amounts[name]);
        mesh.instanceMatrix.setUsage(THREE8.DynamicDrawUsage);
        mesh.setColorAt(0, white);
        for (let index = 0; index < amounts[name]; index += 1) mesh.setColorAt(index, white);
        mesh.castShadow = true;
        mesh.receiveShadow = name !== "token";
        mesh.frustumCulled = false;
        mesh.count = 0;
        this.props[name] = mesh;
        this.scene.add(mesh);
      }
      this.character = new Character(createWorldMaterial({ roughness: 0.6 }));
      this.scene.add(this.character.root);
      this.bubble = new THREE8.Mesh(new THREE8.SphereGeometry(1.15, 28, 20), new THREE8.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { strength: { value: 0 } },
        vertexShader: "varying vec3 vNormalView; varying vec3 vPlace; void main() { vec4 place = modelViewMatrix * vec4(position, 1.0); vNormalView = normalize(normalMatrix * normal); vPlace = normalize(-place.xyz); gl_Position = projectionMatrix * place; }",
        fragmentShader: "varying vec3 vNormalView; varying vec3 vPlace; uniform float strength; void main() { float edge = pow(1.0 - abs(dot(normalize(vNormalView), vPlace)), 2.4); gl_FragColor = vec4(vec3(0.3, 0.85, 1.0) * (0.7 + edge), (0.06 + edge * 0.75) * strength); }"
      }));
      const ring = new THREE8.TorusGeometry(0.75, 0.035, 6, 40);
      this.aura = new THREE8.Mesh(ring, new THREE8.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 }));
      this.aura.rotation.x = Math.PI / 2;
      this.contact = new THREE8.Mesh(new THREE8.CircleGeometry(0.46, 24), new THREE8.MeshBasicMaterial({ color: "#05070d", transparent: true, opacity: 0.35, depthWrite: false }));
      this.contact.rotation.x = -Math.PI / 2;
      this.scene.add(this.bubble, this.aura, this.contact);
      this.buildInspector();
      this.boxes = new THREE8.LineSegments(new THREE8.BufferGeometry(), new THREE8.LineBasicMaterial({ color: "#ff2f6d", depthTest: false, transparent: true }));
      this.boxes.geometry.setAttribute("position", new THREE8.BufferAttribute(this.boxPositions, 3).setUsage(THREE8.DynamicDrawUsage));
      this.boxes.frustumCulled = false;
      this.boxes.renderOrder = 10;
      this.scene.add(this.boxes);
    }
    /** Builds one world's streets; called world by world so the loading bar can move. */
    buildWorld(world) {
      this.worldShapes[world] = [0, 1, 2, 3].map((variant) => buildWorldChunk(world, variant));
      this.stationShapes[world] = buildStationChunk(world);
      const { still, spin, spinAt, axis } = buildLandmark(world);
      const material = createWorldMaterial({ fog: false });
      const group = new THREE8.Group();
      const spinning = new THREE8.Mesh(spin, material);
      spinning.position.copy(spinAt);
      group.add(new THREE8.Mesh(still, material), spinning);
      group.traverse((child) => {
        child.frustumCulled = false;
      });
      group.visible = false;
      this.landmarks[world] = { group, spin: spinning, axis };
      this.scene.add(group);
    }
    dress(key, outfit2) {
      this.character.dress(key, outfit2);
    }
    setTrail(trail) {
      this.trail = trail;
    }
    setNight(isNight) {
      this.isNight = isNight;
    }
    /** Before a run the street has no end; a run starts counting worlds from here. */
    setRoute({ startWorld, distance }) {
      this.startWorld = startWorld;
      this.originChunk = distance === null ? Number.POSITIVE_INFINITY : Math.floor(distance / chunkLength);
      if (distance !== null) this.lastDistance = distance;
      this.isFlipping = this.isRolling = false;
      this.inspectorNear = 0;
    }
    setQuality(quality, scale = 1) {
      this.quality = quality;
      const settings = qualities[quality];
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, settings.pixelRatio) * scale);
      this.renderer.shadowMap.enabled = settings.shadowSize > 0;
      this.sun.castShadow = settings.shadowSize > 0;
      if (settings.shadowSize && this.sun.shadow.mapSize.x !== settings.shadowSize) {
        this.sun.shadow.mapSize.set(settings.shadowSize, settings.shadowSize);
        this.sun.shadow.map?.dispose();
        this.sun.shadow.map = null;
      }
      if (settings.isBloomOn && !this.composer) {
        const target = new THREE8.WebGLRenderTarget(4, 4, { type: THREE8.HalfFloatType, samples: 4 });
        this.composer = new import_EffectComposer.EffectComposer(this.renderer, target);
        this.composer.addPass(new import_RenderPass.RenderPass(this.scene, this.chase.camera));
        this.bloom = new import_UnrealBloomPass.UnrealBloomPass(new THREE8.Vector2(4, 4), 0.42, 0.55, 0.92);
        this.composer.addPass(this.bloom);
        this.composer.addPass(new import_OutputPass.OutputPass());
      } else if (!settings.isBloomOn && this.composer) {
        this.composer.renderTarget1.dispose();
        this.composer.renderTarget2.dispose();
        this.bloom?.dispose();
        this.composer.dispose();
        this.composer = null;
        this.bloom = null;
      }
      this.resize(this.width, this.height);
    }
    resize(width, height) {
      this.width = Math.max(1, width);
      this.height = Math.max(1, height);
      this.renderer.setSize(this.width, this.height, false);
      this.composer?.setPixelRatio(this.renderer.getPixelRatio());
      this.composer?.setSize(this.width, this.height);
      this.particles.resize(this.height * this.renderer.getPixelRatio());
    }
    worldAt(chunk) {
      if (chunk < this.originChunk) return { world: this.startWorld, chunkInWorld: -1 };
      const passed = chunk - this.originChunk;
      return { world: routeStep(this.startWorld, Math.floor(passed / chunksPerWorld)), chunkInWorld: passed % chunksPerWorld };
    }
    react(event, simulation) {
      const { runner } = simulation;
      const at = { x: runner.x, y: runner.y, z: 0 };
      if (event === "highstep") this.isFlipping = true;
      if (event === "jump") this.isFlipping = false;
      if (event === "dive") this.isRolling = true;
      if (event === "slide" && runner.y >= 0 && !runner.isDiving && this.motion !== "fall" && this.motion !== "rise") this.isRolling = false;
      if (event === "land") {
        this.character.land();
        this.isFlipping = false;
        const impact = Math.max(0, runner.impact - 12);
        if (impact > 4) this.chase.shake(Math.min(0.32, impact * 0.016));
        this.particles.emit({ ...at, y: at.y + 0.1, colors: ["#e8e2d6", "#c9c4ba"], count: Math.round(7 + impact * 0.7), speed: 2.2 + impact * 0.09, size: 0.4, seconds: 0.4, gravity: 1 });
      }
      if (event === "token") this.particles.emit({ ...at, y: at.y + 1, colors: ["#ffd23f", "#fff3c4"], count: 6, speed: 3.4, size: 0.18, seconds: 0.35, rise: 1.5 });
      if (event === "power") this.particles.emit({ ...at, y: at.y + 1, colors: ["#c8f04b", "#ffffff", "#2fd6ff"], count: 34, speed: 6, size: 0.26, seconds: 0.6, rise: 2 });
      if (event === "closeCall") this.particles.emit({ ...at, y: at.y + 1, colors: ["#ffffff", "#c8f04b"], count: 14, speed: 5, size: 0.16, seconds: 0.4 });
      if (event === "bump") {
        this.chase.shake(0.55);
        this.particles.emit({ ...at, y: at.y + 1, colors: ["#ffd23f", "#ffffff"], count: 16, speed: 5, size: 0.2, seconds: 0.4 });
      }
      if (event === "shieldBreak") {
        this.chase.shake(0.6);
        this.particles.emit({ ...at, y: at.y + 1, colors: ["#2fd6ff", "#d9f8ff"], count: 70, speed: 10, size: 0.3, seconds: 0.8, rise: 2 });
      }
      if (event === "revive") this.particles.emit({ ...at, y: at.y + 1, colors: ["#c8f04b", "#ffffff"], count: 80, speed: 9, size: 0.3, seconds: 0.9, rise: 3 });
      if (event === "crash") {
        this.chase.shake(1);
        this.particles.emit({ ...at, y: at.y + 1, z: -0.4, colors: ["#ff4d5e", "#ffd23f", "#ffffff"], count: 54, speed: 8, size: 0.28, seconds: 0.8, rise: 3 });
      }
    }
    draw(frame) {
      const { simulation, blend, frameSeconds, shot, isSteady, menuShift, isFrozen } = frame;
      const { runner, previous } = simulation;
      const distance = previous.distance + (runner.distance - previous.distance) * blend;
      const x = previous.x + (runner.x - previous.x) * blend;
      const y = previous.y + (runner.y - previous.y) * blend;
      const travel = Math.min(5, Math.max(0, distance - this.lastDistance));
      this.lastDistance = distance;
      const seconds = isFrozen ? 0 : frameSeconds;
      const speedShare = simulation.isParade ? 0 : (runner.speed - movement.startSpeed) / (movement.topSpeed - movement.startSpeed);
      sharedUniforms.clock.value += seconds;
      const isLookingBack = this.chase.share < 0.5;
      this.placeChunks(distance, isLookingBack ? 125 : this.chase.share < 0.98 ? 60 : 14);
      this.lightWorld({ distance, seconds, isLookingBack });
      this.placeObstacles(simulation, distance);
      this.animateRunner({ simulation, x, y, travel, seconds, speedShare });
      this.particles.update(seconds, travel);
      this.chase.update({ shot, x, y, speedShare, frameSeconds: seconds, isSteady, aspect: this.width / this.height, menuShift });
      this.sky.position.copy(this.chase.camera.position);
      this.drawBoxes(simulation, distance);
      this.renderer.info.reset();
      if (this.composer) this.composer.render(seconds);
      else this.renderer.render(this.scene, this.chase.camera);
    }
    placeChunks(distance, behind) {
      const first = Math.floor((distance - behind) / chunkLength);
      const detailDistance = qualities[this.quality].detailDistance;
      for (let index = 0; index < visibleChunks; index += 1) {
        const chunkIndex = first + index;
        const slot = this.chunks[(chunkIndex % visibleChunks + visibleChunks) % visibleChunks];
        const { world, chunkInWorld } = this.worldAt(chunkIndex);
        const isTunnel = isTunnelChunk(chunkInWorld);
        const shapes = isTunnel ? this.tunnelShapes[chunkInWorld === chunksPerWorld - tunnelChunks ? 0 : 1] : chunkInWorld === 10 || chunkInWorld === 11 ? this.stationShapes[world] : this.worldShapes[world][Math.abs(chunkIndex * 7 + (chunkIndex >> 2)) % 4];
        const z = distance - chunkIndex * chunkLength;
        slot.body.geometry = shapes.body;
        slot.detail.geometry = shapes.detail;
        slot.body.position.z = slot.detail.position.z = z;
        slot.detail.visible = Math.abs(z) < detailDistance;
      }
    }
    lightWorld({ distance, seconds, isLookingBack }) {
      const place = distance / chunkLength;
      const { world, chunkInWorld } = this.worldAt(Math.floor(place));
      const along = chunkInWorld + (place - Math.floor(place));
      const tunnelStart = chunksPerWorld - tunnelChunks;
      const change = Math.min(1, Math.max(0, (along - tunnelStart - 0.6) / (tunnelChunks - 1.6)));
      const inTunnel = Math.min(1, Math.max(0, Math.min(along - tunnelStart + 0.25, chunksPerWorld - along) * 2.4));
      this.worldNow = change > 0.5 ? routeStep(world, 1) : world;
      const here = worlds[world];
      const from = this.isNight ? here.night : here.day;
      const next = worlds[routeStep(world, 1)];
      const blendOf = (pick) => pick(here) + (pick(next) - pick(here)) * change;
      const to = this.isNight ? next.night : next.day;
      const mix = (pick) => pick(from) + (pick(to) - pick(from)) * change;
      const tint = (target, pick) => target.set(pick(from)).lerp(this.tones.other.set(pick(to)), change);
      tint(this.tones.top, (palette) => palette.skyTop);
      tint(this.tones.horizon, (palette) => palette.skyHorizon);
      tint(this.tones.sun, (palette) => palette.sun);
      this.sun.color.copy(this.tones.sun);
      this.sun.intensity = mix((palette) => palette.sunPower) * (1 - inTunnel * 0.72);
      tint(this.fill.color, (palette) => palette.fillSky);
      tint(this.fill.groundColor, (palette) => palette.fillGround);
      this.fill.intensity = mix((palette) => palette.fillPower) * (1 - inTunnel * 0.12);
      this.fog.near = blendOf((place2) => place2.fog[0]);
      this.fog.far = blendOf((place2) => place2.fog[1]);
      sharedUniforms.wetness.value = blendOf((place2) => place2.wet) * (1 - inTunnel);
      sharedUniforms.dapple.value = blendOf((place2) => place2.dapple) * (1 - inTunnel) * (this.isNight ? 0.45 : 1);
      this.rim.color.copy(this.tones.horizon);
      this.rim.color.lerp(white, 0.55);
      this.rim.intensity = (isLookingBack ? 2.1 : 0.9) + inTunnel * 0.6;
      this.fog.color.copy(this.tones.horizon);
      sharedUniforms.nightAmount.value = Math.max(mix((palette) => palette.night), inTunnel);
      sharedUniforms.worldBend.value.x = Math.sin(distance * 21e-4) * 62e-5;
      const { uniforms } = this.sky.material;
      uniforms.top.value.copy(this.tones.top);
      uniforms.horizon.value.copy(this.tones.horizon);
      uniforms.sunTone.value.copy(this.tones.sun);
      uniforms.night.value = mix((palette) => palette.night);
      uniforms.clock.value += seconds;
      uniforms.sunPlace.value.set(blendOf((place2) => place2.sunAt[0]), blendOf((place2) => place2.sunAt[1]), blendOf((place2) => place2.sunAt[2])).normalize();
      this.sun.position.copy(this.sun.target.position).addScaledVector(uniforms.sunPlace.value, 75);
      const environmentKey = world * 100 + (this.isNight ? 50 : 0) + Math.round(change * 2);
      if (environmentKey !== this.environmentKey) {
        this.environmentKey = environmentKey;
        this.environmentGround.material.color.copy(this.fill.groundColor).multiplyScalar(0.5);
        const target = this.pmrem.fromScene(this.environmentScene, 0, 0.1, 100);
        this.environmentTarget?.dispose();
        this.environmentTarget = target;
        this.scene.environment = target.texture;
      }
      this.scene.environmentIntensity = (this.isNight ? 0.8 : 0.62) * (1 - inTunnel * 0.7);
      const share = chunkInWorld < 0 ? 0.25 : Math.min(1, along / tunnelStart);
      this.landmarks.forEach(({ group, spin, axis }, index) => {
        group.visible = index === this.worldNow;
        if (!group.visible) return;
        const side = index % 2 ? 1 : -1;
        const nearness = chunkInWorld >= 0 && change > 0.5 ? 0 : share;
        group.position.set(side * (62 + nearness * 26) + sharedUniforms.worldBend.value.x * 26e3, -30 + nearness * 5, isLookingBack ? 175 : -218 + nearness * 60);
        if (isLookingBack) group.position.x = -58;
        spin.rotation[axis] += seconds * 0.16;
      });
    }
    placeObstacles(simulation, distance) {
      const { props } = this;
      for (const name of Object.keys(props)) props[name].count = 0;
      const put = (options) => {
        const mesh = props[options.name];
        if (mesh.count >= mesh.instanceMatrix.count) return;
        placement.position.set(options.x, options.y, options.z);
        placement.rotation.set(options.pitch ?? 0, options.turn ?? 0, options.roll ?? 0);
        placement.updateMatrix();
        mesh.setMatrixAt(mesh.count, placement.matrix);
        if (options.tint !== void 0) mesh.setColorAt(mesh.count, trainTints[options.tint]);
        mesh.count += 1;
      };
      const clock = sharedUniforms.clock.value;
      for (const obstacle of simulation.obstacles) {
        if (!obstacle.active) continue;
        const front = obstacleFront(obstacle, distance);
        const x = obstacleX(obstacle, distance);
        const z = distance - front;
        if (obstacle.kind === "train") {
          const isMoving = obstacle.motion === "oncoming";
          const cars = Math.round(obstacle.length / train.carLength);
          for (let car = 0; car < cars; car += 1) {
            const phase = obstacle.start + car * 0.9;
            const hunting = isMoving ? Math.sin(clock * 31 + phase) * 0.01 : 0;
            const sway = isMoving ? Math.sin(clock * 2.3 + phase) * 0.013 : 0;
            const bounce = isMoving ? Math.abs(Math.sin(clock * 10.5 + phase * 1.7)) * 0.016 : 0;
            put({ name: car === 0 && isMoving ? "trainFront" : "trainCar", x: x + hunting, y: bounce, z: z - car * train.carLength, roll: sway, tint: obstacle.tint });
          }
        } else if (obstacle.kind === "ramp") put({ name: "ramp", x, y: 0, z, tint: obstacle.tint });
        else if (obstacle.kind === "cart") put({ name: "cart", x, y: 0.06 + Math.sin(clock * 5 + obstacle.start) * 0.05, z, roll: (obstacleX(obstacle, distance + 1) - x) * -0.7, pitch: Math.cos(clock * 5 + obstacle.start) * 0.03 });
        else put({ name: obstacle.kind, x, y: 0, z });
      }
      for (const token of simulation.tokens) {
        if (!token.active) continue;
        put({ name: "token", x: token.x, y: token.y, z: distance - token.distance, turn: clock * 3.4 + token.distance * 0.22 });
      }
      for (const power of simulation.powers) {
        if (!power.active) continue;
        const z = distance - power.distance;
        put({ name: power.kind, x: power.x, y: 1.25 + Math.sin(clock * 3) * 0.12, z, turn: clock * 1.8 });
      }
      for (const name of Object.keys(props)) {
        const mesh = props[name];
        mesh.visible = mesh.count > 0;
        if (!mesh.visible) continue;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor && (name === "trainFront" || name === "trainCar" || name === "ramp")) mesh.instanceColor.needsUpdate = true;
      }
    }
    chooseMotion(simulation) {
      const { runner } = simulation;
      if (runner.isCrashed) return "crash";
      if (runner.isDiving) return "roll";
      if (!runner.isGrounded) return this.isFlipping && runner.velocityY > -14 ? "flip" : runner.velocityY > 1 ? "rise" : "fall";
      if (runner.slideRemaining > 0.06) return this.isRolling ? "roll" : "slide";
      this.isRolling = false;
      return runner.stumbleRemaining > movement.stumbleSeconds - 0.8 ? "stumble" : "run";
    }
    animateRunner(options) {
      const { simulation, x, y, travel, seconds, speedShare } = options;
      const { runner, powerRemaining } = simulation;
      const motion = this.chooseMotion(simulation);
      this.motionSeconds = motion === this.motion ? this.motionSeconds + seconds : 0;
      this.motion = motion;
      this.stride += travel / (simulation.isParade ? 4.4 : 5.4 + speedShare * 4.2);
      const lean = Math.max(-1, Math.min(1, runner.velocityX / 17));
      this.character.animate({ motion, stride: this.stride, motionSeconds: this.motionSeconds, lean, frameSeconds: seconds, speedShare });
      const { root } = this.character;
      root.position.set(x, y, 0);
      const isBlinking = runner.graceRemaining > 0 && !runner.isCrashed;
      root.visible = !isBlinking || Math.floor(runner.graceRemaining * 14) % 2 === 0;
      const clock = sharedUniforms.clock.value;
      const shieldLeft = powerRemaining.shield;
      this.bubble.visible = shieldLeft > 0;
      this.bubble.position.set(x, y + 0.9, 0);
      this.bubble.material.uniforms.strength.value = shieldLeft < 2 ? 0.5 + Math.sin(clock * 14) * 0.4 : 0.9;
      const auraKind = ["magnet", "highstep", "double"].find((kind) => powerRemaining[kind] > 0);
      this.aura.visible = Boolean(auraKind) && !runner.isCrashed;
      if (auraKind) {
        this.aura.material.color.set(powerNames[auraKind].color);
        const pulse = clock * 1.4 % 1;
        this.aura.position.set(x, y + 0.1 + pulse * 1.5, 0);
        this.aura.scale.setScalar(1.05 - pulse * 0.35);
        this.aura.material.opacity = 0.9 * (1 - pulse);
      }
      const ground = runner.isGrounded ? y : y > train.roofHeight + 0.05 ? this.groundBelow(simulation) : 0;
      this.contact.position.set(x, ground + 0.07, 0);
      this.contact.material.opacity = (this.sun.castShadow ? 0.2 : 0.36) * Math.max(0.25, 1 - (y - ground) * 0.25);
      if (this.trail && runner.isGrounded && !runner.isCrashed && !simulation.isParade) {
        this.trailDebt += this.trail.rate * seconds * (runner.slideRemaining > 0 ? 2 : 1);
        while (this.trailDebt > 1) {
          this.trailDebt -= 1;
          this.particles.emit({ x: x + (Math.random() - 0.5) * 0.3, y: y + 0.12, z: 0.3, colors: [this.trail.colors[Math.floor(Math.random() * this.trail.colors.length)]], count: 1, speed: 0.7, size: this.trail.size, seconds: 0.65, rise: this.trail.rise, gravity: 2 });
        }
      }
      const wantsNear = runner.stumbleRemaining > 0 || runner.isCrashed ? 1 : 0;
      this.inspectorNear += (wantsNear - this.inspectorNear) * (1 - Math.exp(-(wantsNear ? 5 : 1.6) * seconds));
      this.inspector.visible = this.inspectorNear > 0.03 && !simulation.isParade;
      this.inspector.position.set(x * 0.85 + 1.15 + Math.sin(clock * 2.3) * 0.2, y + 2.15 + Math.sin(clock * 3.1) * 0.12 + (1 - this.inspectorNear) * 3, 1.2 + (1 - this.inspectorNear) * 7);
      this.inspector.rotation.set(-0.35, 0.3, Math.sin(clock * 2.3) * 0.12);
    }
    groundBelow(simulation) {
      const { runner, obstacles } = simulation;
      for (const obstacle of obstacles) {
        if (!obstacle.active || obstacle.kind !== "train" || Math.abs(obstacleX(obstacle, runner.distance) - runner.x) > 1.2) continue;
        const along = runner.distance - obstacleFront(obstacle, runner.distance);
        if (along > 0 && along < obstacle.length) return train.roofHeight;
      }
      return 0;
    }
    buildInspector() {
      const shell = new THREE8.MeshStandardMaterial({ color: "#2b3350", roughness: 0.35, metalness: 0.4 });
      const lens = new THREE8.MeshBasicMaterial({ color: "#ff5a6a" });
      const trim = new THREE8.MeshStandardMaterial({ color: "#ffd23f", roughness: 0.4 });
      const body = new THREE8.Mesh(new THREE8.SphereGeometry(0.36, 20, 14), shell);
      const eye = new THREE8.Mesh(new THREE8.SphereGeometry(0.15, 14, 10), lens);
      eye.position.z = -0.28;
      const brim = new THREE8.Mesh(new THREE8.CylinderGeometry(0.42, 0.42, 0.05, 22), trim);
      brim.position.y = 0.17;
      const cap = new THREE8.Mesh(new THREE8.CylinderGeometry(0.27, 0.31, 0.2, 20), shell);
      cap.position.y = 0.3;
      const beacon = new THREE8.Mesh(new THREE8.SphereGeometry(0.07, 10, 8), lens);
      beacon.position.y = 0.45;
      this.inspector.add(body, eye, brim, cap, beacon);
      for (const side of [-1, 1]) {
        const rotor = new THREE8.Mesh(new THREE8.TorusGeometry(0.17, 0.035, 8, 20), trim);
        rotor.rotation.x = Math.PI / 2;
        rotor.position.set(side * 0.55, 0.02, 0);
        this.inspector.add(rotor);
      }
      this.inspector.visible = false;
      this.scene.add(this.inspector);
    }
    createSky() {
      const material = new THREE8.ShaderMaterial({
        side: THREE8.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE8.Color() },
          horizon: { value: new THREE8.Color() },
          sunTone: { value: new THREE8.Color() },
          night: { value: 0 },
          clock: { value: 0 },
          sunPlace: { value: new THREE8.Vector3(0.34, 0.3, -0.9).normalize() }
        },
        vertexShader: "varying vec3 vDirection; void main() { vDirection = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }",
        fragmentShader: `varying vec3 vDirection; uniform vec3 top; uniform vec3 horizon; uniform vec3 sunTone; uniform vec3 sunPlace; uniform float night; uniform float clock;
        float hashAt(vec2 cell) { vec3 mixed = fract(vec3(cell.xyx) * 0.1031); mixed += dot(mixed, mixed.yzx + 33.33); return fract((mixed.x + mixed.y) * mixed.z); }
        float noiseAt(vec2 place) { vec2 cell = floor(place); vec2 inside = fract(place); inside = inside * inside * (3.0 - 2.0 * inside);
          return mix(mix(hashAt(cell), hashAt(cell + vec2(1, 0)), inside.x), mix(hashAt(cell + vec2(0, 1)), hashAt(cell + vec2(1, 1)), inside.x), inside.y); }
        void main() { vec3 direction = normalize(vDirection); float height = max(0.0, direction.y + 0.02);
          vec3 color = mix(horizon, top, pow(smoothstep(0.0, 0.62, height), 0.72));
          float facing = max(0.0, dot(direction, sunPlace));
          float disc = mix(smoothstep(0.9982, 0.9988, facing), smoothstep(0.9968, 0.9974, facing), night);
          color += sunTone * (pow(facing, 9.0) * 0.16 + pow(facing, 90.0) * 0.3);
          color = mix(color, sunTone * 1.35, disc);
          vec2 plane = direction.xz / (direction.y + 0.22) * 1.5 + clock * 0.006;
          float cloud = noiseAt(plane * 1.3) * 0.55 + noiseAt(plane * 2.9) * 0.3 + noiseAt(plane * 6.1) * 0.15;
          cloud = smoothstep(0.52, 0.72, cloud) * smoothstep(0.03, 0.22, direction.y);
          color = mix(color, mix(vec3(1.0), horizon * 1.25, 0.3 + night * 0.7), cloud * mix(0.72, 0.26, night));
          vec2 cell = direction.xz / (direction.y + 0.35) * 90.0; float star = hashAt(floor(cell));
          color += step(0.9925, star) * smoothstep(0.42, 0.08, length(fract(cell) - 0.5)) * night * smoothstep(0.08, 0.4, direction.y) * (1.0 - cloud) * 0.95;
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
      });
      const sky = new THREE8.Mesh(new THREE8.SphereGeometry(700, 32, 20), material);
      sky.frustumCulled = false;
      sky.renderOrder = -1;
      return sky;
    }
    drawBoxes(simulation, distance) {
      this.boxes.visible = this.showCollisionBoxes;
      if (!this.showCollisionBoxes) return;
      let offset = 0;
      const line = (values) => {
        this.boxPositions.set(values, offset);
        offset += 6;
      };
      const outline = (options) => {
        if (offset + 72 > this.boxPositions.length) return;
        const { x, halfWidth, bottom, top, near, far } = options;
        const left = x - halfWidth;
        const right = x + halfWidth;
        for (const z of [near, far]) {
          line([left, bottom, z, right, bottom, z]);
          line([left, top, z, right, top, z]);
          line([left, bottom, z, left, top, z]);
          line([right, bottom, z, right, top, z]);
        }
        for (const side of [left, right]) for (const height of [bottom, top]) line([side, height, near, side, height, far]);
      };
      const { runner } = simulation;
      const isLow = runner.slideRemaining > 0 || runner.isDiving;
      outline({
        x: runner.x,
        halfWidth: runnerBody.halfWidth,
        bottom: runner.y + runnerBody.footClearance,
        top: runner.y + (isLow ? runnerBody.slidingHeight : runnerBody.standingHeight),
        near: runnerBody.halfDepth,
        far: -runnerBody.halfDepth
      });
      for (const obstacle of simulation.obstacles) {
        if (!obstacle.active) continue;
        const near = distance - obstacleFront(obstacle, distance);
        if (near < -90) continue;
        outline({ x: obstacleX(obstacle, distance), halfWidth: obstacle.halfWidth, bottom: obstacle.bottom, top: obstacle.top, near, far: near - obstacle.length });
      }
      this.boxes.geometry.setDrawRange(0, offset / 3);
      this.boxes.geometry.attributes.position.needsUpdate = true;
    }
    dispose() {
      this.environmentTarget?.dispose();
      this.pmrem.dispose();
      this.renderer.dispose();
    }
  };

  // source/steerByGuide.ts
  function steerByGuide(simulation) {
    const { runner, generator } = simulation;
    if (runner.isCrashed || simulation.isParade) return;
    generator.discardGuideBefore(runner.distance - 0.4);
    const next = generator.guide[0];
    if (!next) return;
    const ahead = next.distance - runner.distance;
    if (next.lane !== runner.lane && runner.laneElapsed >= 0.14 && ahead < runner.speed * 0.4) {
      simulation.input(next.lane < runner.lane ? "left" : "right");
    }
    if (next.action === "jump" && runner.isGrounded && ahead < runner.speed * 0.28) simulation.input("jump");
    if (next.action === "slide" && runner.slideRemaining <= 0 && ahead < runner.speed * 0.2) simulation.input("slide");
    for (const step of generator.guide) {
      if (step.distance > runner.distance + runner.speed * 0.06) break;
      if (step.action === "hop" && runner.isGrounded) simulation.input("jump");
    }
  }

  // source/mountGame.ts
  function mountGame(root) {
    const canvas = root.querySelector("canvas");
    const store = createProgressStore();
    const audio = new AudioEngine();
    let phase = "loading";
    let stage;
    let accumulator = 0;
    let lastFrameAt = 0;
    let phaseSeconds = 0;
    let frameRequest = 0;
    let isAutopilotRun = false;
    let lastWorld = 0;
    let lastFootstep = 0;
    let footstepDistance = 0;
    let averageFrame = 1 / 60;
    let averageWork = 0;
    let developerClock = 0;
    const announcedMissions = /* @__PURE__ */ new Set();
    const simulation = new Simulation((event, detail) => onSimulationEvent(event, detail));
    const view = new Interface(root, store, {
      start: startRun,
      resume,
      pause,
      restart: startRun,
      goToMenu,
      revive,
      click: () => {
        audio.unlock();
        audio.click();
      },
      preview: ({ key, outfit: outfit2 }) => {
        const runner = runners.find((candidate) => candidate.key === key);
        if (runner) stage.dress(key, runner.outfits[outfit2]);
      },
      toggleFullscreen: () => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void root.requestFullscreen?.().catch(() => void 0);
      }
    });
    const quality = createAdaptiveQuality(({ quality: name, scale }) => {
      if (store.data.settings.quality === "auto") stage.setQuality(name, scale);
    });
    const controls = createControls({ surface: canvas, isPlaying: () => phase === "running" || phase === "countdown" || phase === "crashed", onCommand });
    root.querySelector('[data-part="play"]')?.addEventListener("click", () => {
      audio.unlock();
      audio.click();
      startRun();
    });
    root.addEventListener("tramlight:volumes", () => audio.setVolumes(store.data.settings));
    root.addEventListener("pointerdown", () => audio.unlock());
    function onSimulationEvent(event, detail) {
      stage.react(event, simulation);
      audio.react(event);
      if (event === "power") {
        const { kind } = detail;
        view.banner({ title: powerNames[kind].name, text: powerNames[kind].effect });
      }
      if (event === "closeCall") view.banner({ title: "Close call", text: `+${50 * simulation.multiplier}`, kind: "is-small" });
      if (event === "bump") view.banner({ title: "The inspector saw that", text: "Stumble again and you are caught", kind: "is-warning" });
      if (event === "crash") setPhase("crashed");
    }
    function setPhase(next) {
      phase = next;
      phaseSeconds = 0;
    }
    const runValues = () => ({ ...simulation.totals, distance: simulation.runDistance, score: simulation.score, isRevived: simulation.totals.revives > 0 });
    const missionValues = () => {
      const values = runValues();
      return store.missions.map(({ metric }) => metric === "distance" && values.isRevived ? 0 : values[metric]);
    };
    function applyChoices() {
      const { data } = store;
      const runner = runners.find(({ key }) => key === data.runner) ?? runners[0];
      stage.dress(runner.key, runner.outfits[data.wornOutfit[runner.key]]);
      stage.setTrail(trails[data.trail]);
      audio.setVolumes(data.settings);
      stage.showCollisionBoxes = data.settings.isDeveloper;
      for (const kind of powerKinds) simulation.powerSeconds[kind] = store.powerSeconds(kind);
    }
    let appliedQuality = "";
    function applyQuality() {
      const choice = store.data.settings.quality;
      if (choice === appliedQuality) return;
      appliedQuality = choice;
      if (choice === "auto") quality.start();
      else stage.setQuality(choice);
    }
    let appliedStart = -1;
    function goToMenu() {
      finishOpenRun();
      isSettled = true;
      appliedStart = store.data.startWorld;
      stage.setRoute({ startWorld: appliedStart, distance: null });
      simulation.startParade(simulation.runner.distance);
      applyChoices();
      stage.chase.snap("menu");
      setPhase("menu");
      view.countdown("");
      view.showKeyHints(false);
      view.updateDeveloper(null);
      view.show("menu");
    }
    let isSettled = true;
    function finishOpenRun() {
      if (isSettled || isAutopilotRun || simulation.isParade) return null;
      isSettled = true;
      return store.finishRun(runValues());
    }
    function startRun() {
      if (phase === "loading") return;
      finishOpenRun();
      audio.unlock();
      applyChoices();
      isAutopilotRun = store.data.settings.isAutopilot;
      isSettled = false;
      const isFromMenu = phase === "menu";
      const seed = Math.random() * 4294967295 >>> 0;
      simulation.startRun({ seed, distance: simulation.runner.distance, multiplier: store.multiplier });
      lastWorld = store.data.startWorld;
      stage.setRoute({ startWorld: lastWorld, distance: simulation.origin });
      if (!isFromMenu) stage.chase.snap("chase");
      announcedMissions.clear();
      store.missions.forEach(({ goal }, index) => {
        if (store.data.missionBest[index] >= goal) announcedMissions.add(index);
      });
      accumulator = 0;
      setPhase("running");
      view.countdown("");
      view.show("running");
      view.showKeyHints(store.data.stats.runs < 3);
      view.banner({ title: worlds[lastWorld].name, text: worlds[lastWorld].line });
    }
    function pause() {
      if (phase !== "running" && phase !== "countdown") return;
      setPhase("paused");
      view.countdown("");
      view.showPause({ score: simulation.score, distance: simulation.runDistance, missionValues: missionValues() });
    }
    function resume() {
      if (phase !== "paused") return;
      setPhase("countdown");
      view.show("running");
    }
    const reviveCost = () => 50 * 2 ** simulation.totals.revives;
    let beforeFinish = null;
    function revive() {
      const cost = reviveCost();
      if (phase !== "over" || isAutopilotRun || beforeFinish === null) return;
      if (store.data.tokens < cost) return;
      store.restore(beforeFinish);
      beforeFinish = null;
      store.payForRevive(cost);
      isSettled = false;
      simulation.revive();
      setPhase("countdown");
      view.show("running");
    }
    function showOver() {
      const { score, runDistance: distance, totals } = simulation;
      const best = store.data.best[0]?.score ?? 0;
      const { missions } = store;
      const values = missionValues().map((value, index) => Math.max(value, store.data.missionBest[index]));
      beforeFinish = isAutopilotRun ? null : store.snapshot();
      const result = finishOpenRun();
      const notes = isAutopilotRun ? ["Autopilot run, not saved"] : [];
      if (result?.hasFinishedSet) notes.push(`Missions done. You score \xD7${store.multiplier} from now on, plus 100 tokens`);
      for (const name of result?.unlocked ?? []) notes.push(`Achievement: ${name}`);
      setPhase("over");
      view.showOver({
        score,
        distance,
        tokens: totals.tokens,
        best,
        isBest: result?.isBest ?? false,
        notes,
        missions,
        missionValues: values,
        reviveCost: isAutopilotRun ? 0 : reviveCost(),
        canRevive: store.data.tokens >= reviveCost()
      });
    }
    function onCommand(command) {
      audio.unlock();
      if (command === "developer") store.changeSettings({ isDeveloper: !store.data.settings.isDeveloper });
      else if (command === "pause") {
        if (phase === "paused") resume();
        else pause();
      } else if (command === "revive") revive();
      else if (command === "confirm") {
        if (phase === "menu" || phase === "over" && phaseSeconds > 0.35) startRun();
        else if (phase === "paused") resume();
      } else if (phase === "running") {
        simulation.input(command);
        view.showKeyHints(false);
      }
    }
    function watchRun() {
      const place = Math.floor(simulation.runner.distance / chunkLength);
      const { world, chunkInWorld } = stage.worldAt(place);
      if (world !== lastWorld) {
        lastWorld = world;
        if (!isAutopilotRun) store.reachWorld(world);
        view.banner({ title: worlds[world].name, text: worlds[world].line });
        audio.fanfare();
      }
      missionValues().forEach((value, index) => {
        if (isAutopilotRun || announcedMissions.has(index) || value < store.missions[index].goal) return;
        announcedMissions.add(index);
        view.banner({ title: "Mission done", text: store.missions[index].text, kind: "is-good" });
        audio.fanfare();
      });
      const { totals, runner, powerRemaining, powerSeconds, multiplier } = simulation;
      view.updateHud({
        score: simulation.score,
        tokens: totals.tokens,
        distance: simulation.runDistance,
        multiplier,
        isDoubled: powerRemaining.double > 0,
        powers: powerRemaining,
        powerSeconds,
        world,
        worldShare: (Math.max(0, chunkInWorld) + simulation.runner.distance / chunkLength - place) / chunksPerWorld,
        isChased: runner.stumbleRemaining > 0
      });
      footstepDistance = simulation.runner.distance;
      const stepLength = 2.7 + (runner.speed - movement.startSpeed) / (movement.topSpeed - movement.startSpeed) * 2.1;
      if (runner.isGrounded && runner.slideRemaining <= 0 && footstepDistance - lastFootstep > stepLength) {
        lastFootstep = footstepDistance;
        audio.footstep(runner.y > 1);
      }
    }
    function advance(seconds) {
      accumulator += seconds;
      let steps2 = 0;
      while (accumulator >= stepSeconds && steps2 < maximumStepsPerFrame) {
        if (isAutopilotRun && phase === "running") steerByGuide(simulation);
        simulation.step();
        accumulator -= stepSeconds;
        steps2 += 1;
      }
      if (steps2 === maximumStepsPerFrame) accumulator = 0;
      return steps2;
    }
    function frame(now) {
      frameRequest = requestAnimationFrame(frame);
      const workStart = performance.now();
      const seconds = Math.min(0.2, Math.max(0, (now - lastFrameAt) / 1e3));
      lastFrameAt = now;
      render(seconds);
      averageFrame += (seconds - averageFrame) * 0.06;
      averageWork += ((performance.now() - workStart) / 1e3 - averageWork) * 0.06;
      if (store.data.settings.quality === "auto" && document.visibilityState === "visible" && phase !== "paused") quality.measure(seconds);
    }
    function render(seconds) {
      phaseSeconds += seconds;
      controls.pollGamepad();
      if (phase === "menu" || phase === "running") advance(seconds);
      if (phase === "running" || phase === "crashed") watchRun();
      if (phase === "countdown") {
        const left = 1.8 - phaseSeconds;
        view.countdown(left > 0 ? String(Math.ceil(left / 0.6)) : "");
        if (left <= 0) setPhase("running");
      }
      if (phase === "crashed" && phaseSeconds > 1.05) showOver();
      const isMenu = phase === "menu";
      const { width, height } = canvas.getBoundingClientRect();
      stage.setNight(document.documentElement.dataset.theme === "dark");
      stage.draw({
        simulation,
        blend: accumulator / stepSeconds,
        frameSeconds: seconds,
        shot: isMenu ? "menu" : "chase",
        isSteady: store.data.settings.isSteady,
        menuShift: width / Math.max(1, height) > 1 ? 1.15 : 0,
        isFrozen: phase === "paused" || phase === "countdown"
      });
      audio.setScene({ world: stage.worldNow, intensity: isMenu ? 0 : 0.15 + Math.min(0.85, simulation.runDistance / 4200), isMuffled: phase === "paused" || phase === "over" });
      developerClock += seconds;
      if (developerClock > 0.2) {
        developerClock = 0;
        view.updateDeveloper(store.data.settings.isDeveloper ? developerLines() : null);
      }
    }
    function developerLines() {
      const { runner, obstacles, tokens } = simulation;
      const { render: drawn, memory } = stage.renderer.info;
      const state = runner.isCrashed ? "crashed" : runner.isDiving ? "diving" : !runner.isGrounded ? "air" : runner.slideRemaining > 0 ? "sliding" : "running";
      return [
        ["Frames", `${Math.round(1 / averageFrame)} a second`],
        ["Frame time", `${(averageFrame * 1e3).toFixed(1)} ms`],
        ["Our work", `${(averageWork * 1e3).toFixed(1)} ms`],
        ["Runner", `${state}, track ${runner.lane + 1}`],
        ["Height", `${runner.y.toFixed(2)} m`],
        ["Speed", `${runner.speed.toFixed(1)} m/s`],
        ["Steps", String(simulation.stepCount)],
        ["Obstacles", String(obstacles.filter(({ active }) => active).length)],
        ["Tokens", String(tokens.filter(({ active }) => active).length)],
        ["Draw calls", String(drawn.calls)],
        ["Triangles", `${Math.round(drawn.triangles / 1e3)}k`],
        ["Geometries", String(memory.geometries)],
        ["Picture", `${stage.quality}, WebGL2`]
      ];
    }
    const onHide = () => {
      if (phase === "running") pause();
    };
    const onVisibility = () => {
      if (document.hidden) {
        onHide();
        audio.suspend();
      }
    };
    const onLeave = () => {
      finishOpenRun();
    };
    window.addEventListener("blur", onHide);
    window.addEventListener("pagehide", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    const observer = new ResizeObserver(() => {
      const { width, height } = root.getBoundingClientRect();
      stage?.resize(width, height);
    });
    const nextPaint = () => new Promise((resolve) => {
      setTimeout(resolve, 16);
    });
    async function load() {
      view.show("loading");
      view.setLoading(0.08, "Laying the tracks");
      await nextPaint();
      try {
        stage = new Stage(canvas);
        for (let world = 0; world < worlds.length; world += 1) {
          view.setLoading(0.14 + world * 0.13, `Building ${worlds[world].name}`);
          await nextPaint();
          stage.buildWorld(world);
        }
      } catch (error) {
        root.dataset.screen = "failed";
        const text = root.querySelector('[data-part="failure"]');
        if (text) text.textContent = error instanceof Error && !/webgl/i.test(error.message) ? error.message : "This browser has 3D graphics (WebGL2) switched off. Turn on hardware acceleration and open the tab again.";
        return;
      }
      view.setLoading(0.94, "Waking the runners");
      await nextPaint();
      const { width, height } = root.getBoundingClientRect();
      stage.resize(width, height);
      applyQuality();
      observer.observe(root);
      store.subscribe(() => {
        applyQuality();
        if (phase === "menu") {
          applyChoices();
          if (appliedStart !== store.data.startWorld) {
            appliedStart = store.data.startWorld;
            stage.setRoute({ startWorld: appliedStart, distance: null });
          }
        }
        stage.showCollisionBoxes = store.data.settings.isDeveloper;
      });
      goToMenu();
      render(0.016);
      lastFrameAt = performance.now();
      frameRequest = requestAnimationFrame(frame);
    }
    const ready = load();
    return {
      ready,
      simulation,
      store,
      startRun,
      pause,
      resume,
      goToMenu,
      revive,
      render,
      advance,
      get phase() {
        return phase;
      },
      get stage() {
        return stage;
      },
      halt() {
        cancelAnimationFrame(frameRequest);
      },
      dispose() {
        cancelAnimationFrame(frameRequest);
        observer.disconnect();
        window.removeEventListener("blur", onHide);
        window.removeEventListener("pagehide", onLeave);
        document.removeEventListener("visibilitychange", onVisibility);
        controls.dispose();
        store.dispose();
        audio.dispose();
        stage?.dispose();
      }
    };
  }
  return __toCommonJS(mountGame_exports);
})();

Tramlight.mountGame(scene.querySelector(".tramlight"));


})();
