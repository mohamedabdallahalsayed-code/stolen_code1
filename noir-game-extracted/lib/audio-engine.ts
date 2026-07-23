// Web Audio API engine — Capacitor-safe fallback for HTML5 Audio

type AudioCtx = AudioContext | undefined;
type OscNode = OscillatorNode | undefined;
type GainNode_ = GainNode | undefined;
type ReverbGainNode = GainNode & { reverbOutput: AudioNode };

export class AudioEngine {
  private ctx: AudioCtx;
  private ambientGain: GainNode_ = undefined;

  private ambientOscA: OscNode = undefined;
  private ambientOscB: OscNode = undefined;
  private ambientLfo: OscNode = undefined;
  private ambientLfoGain: GainNode_ = undefined;
  private ambientSource: AudioBufferSourceNode | undefined = undefined;
  private ambientBuffer: AudioBuffer | undefined = undefined;
  private usingSynthAmbient = false;
  private ambientPlaying = false;
  private pendingResume: (() => void) | undefined = undefined;
  private pendingGestureHandler: (() => void) | undefined = undefined;
  private ambientLoopTimer: number | undefined = undefined;
  private _ready = false;
  private _initing = false;
  private typingAudio: HTMLAudioElement | undefined = undefined;
  private typingStarted = false;

  // Gesture gate
  private _gestureReceived = false;

  notifyGesture(): void {
    if (this._gestureReceived) return;
    this._gestureReceived = true;
    if (!this._ready && !this._initing) {
      void this.init();
    }
  }

  async init(): Promise<void> {
    if (this._ready || this._initing) return;
    if (typeof window === "undefined") return;

    const w = window as unknown as Record<string, unknown>;
    const Ctor = (window.AudioContext || w["webkitAudioContext"]) as (typeof AudioContext | undefined);
    if (!Ctor) return;

    this._initing = true;
    try {
      this.ctx = new Ctor();
      if (this.ctx.state === "suspended" && this._gestureReceived) {
        await this.ctx.resume();
      }
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientGain.connect(this.ctx.destination);

      await this.loadFileIntoBuffer("bg-music-noir.mp3").then((buf) => {
        this.ambientBuffer = buf ?? undefined;
      }).catch(() => {});

      this._ready = true;
      this._initing = false;
    } catch {
      this._initing = false;
      this._ready = false;
    }
  }

  isReady(): boolean {
    return this._ready && this.ctx?.state === "running";
  }

  isPlayingAmbient(): boolean {
    return this.ambientPlaying;
  }

  // Suspend/resume AudioContext for battery saving
  suspendContext(): void {
    if (this.ctx?.state === "running") {
      try { void this.ctx.suspend(); } catch { /* ok */ }
    }
  }

  resumeContext(): void {
    if (this.ctx?.state === "suspended") {
      try { void this.ctx.resume(); } catch { /* ok */ }
    }
  }

  // Ambient

  playAmbient(): void {
    if (!this._ready || !this.ctx || !this.ambientGain) return;
    if (this.ambientPlaying) return;
    this.ambientPlaying = true;

    if (this.ambientBuffer) {
      this.playBufferedAmbient();
    } else {
      this.startSynthAmbient();
    }
  }

  stopAmbient(): void {
    if (!this.ctx || !this.ambientGain) return;
    this.ambientPlaying = false;

    if (this.ambientSource) {
      try { this.ambientSource.stop(); } catch { /* already stopped */ }
      this.ambientSource.disconnect();
      this.ambientSource = undefined;
    }

    this.stopSynthAmbient();
    this.ambientGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, this.ctx.currentTime);
    this.ambientGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.5);
  }

  // Click (subtle UI tap)

  playClick(): void {
    if (!this.ctx || !this._ready) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;

      const bufferSize = Math.floor(ctx.sampleRate * 0.008);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.value = 1800 + Math.random() * 600;
      bandpass.Q.value = 1.5;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

      source.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);

      source.start(now);
      source.stop(now + 0.03);
      source.onended = () => {
        try { source.disconnect(); bandpass.disconnect(); gain.disconnect(); } catch { /* ok */ }
      };
    } catch { /* best-effort */ }
  }

  // Typewriter — plays keyboard typing MP3

  loadTypewriterAudio(): void {
    if (typeof window === "undefined" || this.typingAudio) return;
    try {
      const audio = new Audio("sfx-keyboard-typing.mp3");
      audio.preload = "auto";
      audio.volume = 0.15;
      this.typingAudio = audio;
    } catch { /* ok */ }
  }

  playTypewriterTick(): void {
    if (!this.typingAudio) this.loadTypewriterAudio();
    if (!this.typingAudio) return;
    try {
      if (!this.typingStarted) {
        this.typingStarted = true;
        this.typingAudio.currentTime = 0;
        this.typingAudio.volume = 0.15;
        this.typingAudio.play().catch(() => {});
      }
    } catch { /* best-effort */ }
  }

  resetTypewriter(): void {
    this.typingStarted = false;
    if (this.typingAudio) {
      try { this.typingAudio.pause(); this.typingAudio.currentTime = 0; } catch { /* ok */ }
    }
  }

  // Volume

  setAmbientVolume(v: number): void {
    const clamped = Math.max(0, Math.min(1, v));
    if (!this.ctx || !this.ambientGain) return;
    this.ambientGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, this.ctx.currentTime);
    this.ambientGain.gain.linearRampToValueAtTime(clamped, this.ctx.currentTime + 0.1);
  }

  // Resume (Android BG/FG)

  async resume(): Promise<void> {
    if (!this.ctx) return;
    try {
      if (this.ctx.state === "suspended") {
        await this.ctx.resume();
      }
    } catch { /* best-effort */ }

    if (this.ambientPlaying && this.ambientGain) {
      if (!this.ambientSource && this.ambientBuffer) {
        this.playBufferedAmbient();
        return;
      }
      const vol = this.ambientGain.gain.value;
      if (vol <= 0.01) {
        this.ambientGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.ambientGain.gain.setValueAtTime(0, this.ctx.currentTime);
        this.ambientGain.gain.linearRampToValueAtTime(0.15, this.ctx.currentTime + 0.3);
      }
      if (this.usingSynthAmbient && !this.ambientOscA) {
        this.startSynthAmbient();
      }
    }
  }

  // File loading

  private async loadFileIntoBuffer(url: string): Promise<AudioBuffer | null> {
    if (!this.ctx) return null;
    try {
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const arrayBuf = await resp.arrayBuffer();
      return await this.ctx.decodeAudioData(arrayBuf);
    } catch {
      return null;
    }
  }

  // Buffered ambient

  private playBufferedAmbient(): void {
    if (!this.ctx || !this.ambientBuffer || !this.ambientGain) return;

    if (this.ambientSource) {
      try { this.ambientSource.stop(); } catch { /* ok */ }
      this.ambientSource.disconnect();
    }

    this.stopSynthAmbient();
    this.usingSynthAmbient = false;

    const src = this.ctx.createBufferSource();
    src.buffer = this.ambientBuffer;
    src.loop = true;
    src.connect(this.ambientGain);
    src.onended = () => {
      if (this.ambientSource === src) this.ambientSource = undefined;
    };
    this.ambientSource = src;

    this.safePlay(src, 0);
    this.ambientGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.ambientGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.ambientGain.gain.linearRampToValueAtTime(0.15, this.ctx.currentTime + 1.5);
  }

  // Allpass-chain reverb

  private createReverb(): AudioNode | null {
    if (!this.ctx) return null;
    try {
      const delays = [0.0297, 0.0371, 0.0411, 0.0437];
      let lastNode: AudioNode | null = null;
      let firstNode: AudioNode | null = null;

      for (const d of delays) {
        const ap = this.ctx.createDelay(d + 0.01);
        ap.delayTime.value = d;
        const apGain = this.ctx.createGain();
        apGain.gain.value = 0.35;

        if (lastNode) {
          lastNode.connect(ap);
        } else {
          firstNode = ap;
        }
        ap.connect(apGain);
        lastNode = apGain;
      }

      if (!firstNode || !lastNode) return null;

      const inputGain = this.ctx.createGain();
      inputGain.gain.value = 1;
      inputGain.connect(firstNode);

      const outputGain = this.ctx.createGain();
      outputGain.gain.value = 0.22;
      lastNode.connect(outputGain);

      (inputGain as unknown as ReverbGainNode).reverbOutput = outputGain;

      return inputGain;
    } catch { return null; }
  }

  // Schedule a soft piano note

  private scheduleNote(
    freq: number,
    startTime: number,
    duration: number,
    vol: number,
    dest: AudioNode,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;

    const harm = this.ctx.createOscillator();
    harm.type = "sine";
    harm.frequency.value = freq * 2;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0, startTime);
    env.gain.linearRampToValueAtTime(vol, startTime + 0.04);
    env.gain.setValueAtTime(vol, startTime + duration * 0.3);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.12;

    osc.connect(env);
    harm.connect(harmGain);
    harmGain.connect(env);
    env.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
    harm.start(startTime);
    harm.stop(startTime + duration + 0.05);
    osc.onended = () => { try { osc.disconnect(); harm.disconnect(); harmGain.disconnect(); env.disconnect(); } catch { /**/ } };
  }

  private startSynthAmbient(): void {
    if (!this.ctx || !this.ambientGain) return;

    this.stopSynthAmbient();
    this.usingSynthAmbient = true;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const pad = ctx.createOscillator();
    pad.type = "sine";
    pad.frequency.value = 55;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.04;

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.015;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);

    const reverb = this.createReverb();
    const reverbOutput = reverb
      ? (reverb as AudioNode & { reverbOutput?: AudioNode }).reverbOutput ?? null
      : null;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.65;

    pad.connect(padGain);
    padGain.connect(dryGain);
    dryGain.connect(this.ambientGain);

    if (reverb && reverbOutput) {
      padGain.connect(reverb);
      reverbOutput.connect(this.ambientGain);
    }

    const melody = [220, 261.6, 293.7, 261.6, 220, 0, 329.6, 293.7, 261.6, 0, 220, 0];
    const beatLen = 3.2;
    const melodyDest = reverbOutput ?? this.ambientGain;

    melody.forEach((freq, i) => {
      if (freq === 0) return;
      const t = now + 2.0 + i * beatLen;
      this.scheduleNote(freq, t, beatLen * 0.8, 0.06, melodyDest);
    });

    const loopDuration = melody.length * beatLen + 2;
    const loopMelody = () => {
      if (!this.ambientPlaying || !this.ctx) return;
      const loopNow = this.ctx.currentTime;
      melody.forEach((freq, i) => {
        if (freq === 0) return;
        const t = loopNow + i * beatLen;
        this.scheduleNote(freq, t, beatLen * 0.8, 0.06, reverbOutput ?? this.ambientGain!);
      });
      this.ambientLoopTimer = window.setTimeout(loopMelody, loopDuration * 1000);
    };
    this.ambientLoopTimer = window.setTimeout(loopMelody, loopDuration * 1000);

    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(0, now);
    this.ambientGain.gain.linearRampToValueAtTime(0.18, now + 2.0);

    pad.start(now);
    lfo.start(now);

    this.ambientOscA = pad;
    this.ambientOscB = lfo;
    this.ambientLfo = lfo;
    this.ambientLfoGain = lfoGain;
  }

  private stopSynthAmbient(): void {
    if (this.ambientLoopTimer !== undefined) {
      clearTimeout(this.ambientLoopTimer);
      this.ambientLoopTimer = undefined;
    }
    const stop = (o: OscillatorNode | undefined) => {
      if (!o) return;
      try { o.stop(); } catch { /* already stopped */ }
      o.disconnect();
    };
    stop(this.ambientOscA);
    stop(this.ambientOscB);
    stop(this.ambientLfo);
    this.ambientOscA = undefined;
    this.ambientOscB = undefined;
    this.ambientLfo = undefined;
    if (this.ambientLfoGain) {
      this.ambientLfoGain.disconnect();
      this.ambientLfoGain = undefined;
    }
  }

  // Playback helpers

  private safePlay(source: AudioBufferSourceNode, offset: number): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      try {
        source.start(0, offset);
        resolve();
      } catch (err: unknown) {
        reject(err);
      }
    });
  }

  private queueOnGesture(cb: () => void): void {
    if (this.pendingResume) return;
    this.pendingResume = cb;

    const handler = (): void => {
      window.removeEventListener("pointerdown", handler);
      window.removeEventListener("click", handler);
      window.removeEventListener("touchstart", handler);
      if (this.pendingResume) {
        this.pendingResume();
        this.pendingResume = undefined;
      }
      this.pendingGestureHandler = undefined;
    };

    this.pendingGestureHandler = handler;
    window.addEventListener("pointerdown", handler, { once: true });
    window.addEventListener("click", handler, { once: true });
    window.addEventListener("touchstart", handler, { once: true, passive: true });
  }

  // Lifecycle — auto-suspend/resume for battery saving
  // Call once after init(). Works with both browser visibilitychange and Capacitor App events.

  private _lifecycleHandler: (() => void) | undefined = undefined;
  private _capPauseListener: { remove?: () => void } | undefined = undefined;
  private _capResumeListener: { remove?: () => void } | undefined = undefined;

  attachLifecycleListeners(): void {
    if (typeof window === "undefined") return;

    const onHide = () => {
      this.suspendContext();
      if (this.typingAudio) {
        try { this.typingAudio.pause(); } catch { /* ok */ }
      }
    };

    const onShow = () => {
      void this.resumeContext();
      if (this.ambientPlaying && this.typingAudio && this.typingStarted) {
        this.typingAudio.play().catch(() => {});
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") onHide();
      else onShow();
    };

    this._lifecycleHandler = handleVisibility;
    document.addEventListener("visibilitychange", handleVisibility);

    // Capacitor integration
    const w = window as unknown as Record<string, unknown>;
    const cap = w["Capacitor"] as Record<string, unknown> | undefined;
    const plugins = cap?.["Plugins"] as Record<string, unknown> | undefined;
    const appPlugin = plugins?.["App"] as Record<string, unknown> | undefined;

    if (typeof appPlugin?.["addListener"] === "function") {
      const addListener = appPlugin["addListener"] as (
        eventName: string,
        callback: () => void,
      ) => Promise<{ remove?: () => void }>;

      void addListener("pause", onHide).then((h) => { this._capPauseListener = h; }).catch(() => {});
      void addListener("resume", onShow).then((h) => { this._capResumeListener = h; }).catch(() => {});
    }
  }

  detachLifecycleListeners(): void {
    if (this._lifecycleHandler) {
      document.removeEventListener("visibilitychange", this._lifecycleHandler);
      this._lifecycleHandler = undefined;
    }
    if (this._capPauseListener?.remove) this._capPauseListener.remove();
    if (this._capResumeListener?.remove) this._capResumeListener.remove();
    this._capPauseListener = undefined;
    this._capResumeListener = undefined;
  }

  // Destroy

  destroy(): void {
    this.detachLifecycleListeners();
    this.stopAmbient();
    this.resetTypewriter();

    if (this.typingAudio) {
      try { this.typingAudio.pause(); } catch { /* ok */ }
      this.typingAudio = undefined;
    }

    if (this.ambientGain) {
      try { this.ambientGain.disconnect(); } catch { /* ok */ }
      this.ambientGain = undefined;
    }

    if (this.pendingGestureHandler) {
      window.removeEventListener("pointerdown", this.pendingGestureHandler);
      window.removeEventListener("click", this.pendingGestureHandler);
      window.removeEventListener("touchstart", this.pendingGestureHandler);
      this.pendingGestureHandler = undefined;
    }
    this.pendingResume = undefined;

    if (this.ctx) {
      try { void this.ctx.close(); } catch { /* ok */ }
      this.ctx = undefined;
    }

    this._ready = false;
    this._gestureReceived = false;
    this._initing = false;
    this.ambientBuffer = undefined;
    this.ambientPlaying = false;
    this.usingSynthAmbient = false;
  }
}

export const audioEngine = new AudioEngine();
