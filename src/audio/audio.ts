/**
 * Audio, synthesised. Four buses exactly as the bible specifies, because the mix is a
 * mechanic: as assimilation rises, music is pulled down and the body is pushed up
 * until the only thing left in the mix is something you swallowed moving.
 *
 * There are no audio files. Every sound here is built from noise and oscillators at
 * runtime, which also means the build cannot ship a stray 2K sample.
 */

export type Bus = 'music' | 'diegetic' | 'body' | 'ui';

const MUSIC_DB = [0, -4, -10, -144, -144];
const BODY_DB = [-24, -16, -8, -2, 0];

function dbToGain(db: number): number {
  return db <= -140 ? 0 : Math.pow(10, db / 20);
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private buses!: Record<Bus, GainNode>;
  private noise!: AudioBuffer;
  private chewing: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private heartbeatTimer = 0;
  private enabled = false;

  get ready(): boolean {
    return this.enabled;
  }

  /** Must be called from a user gesture. */
  start(): void {
    if (this.ctx) return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);

    const make = (gain: number): GainNode => {
      const g = this.ctx!.createGain();
      g.gain.value = gain;
      g.connect(this.master);
      return g;
    };

    this.buses = {
      music: make(dbToGain(MUSIC_DB[0])),
      diegetic: make(0.5),
      body: make(dbToGain(BODY_DB[0])),
      ui: make(0.45),
    };

    // 2 s of pink-ish noise, reused by every percussive sound.
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 3.2;
    }

    this.enabled = true;
    this.startChewingBed();
  }

  setStage(stage: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.buses.music.gain.linearRampToValueAtTime(dbToGain(MUSIC_DB[stage]), now + 1.5);
    this.buses.body.gain.linearRampToValueAtTime(dbToGain(BODY_DB[stage]), now + 2.5);
    // At stage 3 and above UI sounds are routed into the body: menus start sounding
    // like something wet in the room with you.
    this.buses.ui.gain.linearRampToValueAtTime(stage >= 3 ? 0.12 : 0.45, now + 2);
  }

  private startChewingBed(): void {
    if (!this.ctx || this.chewing) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    const gain = this.ctx.createGain();
    // Always in the mix from the first minute, at the threshold of hearing.
    gain.gain.value = 0.012;
    src.connect(filter).connect(gain).connect(this.buses.body);
    src.start();
    this.chewing = { src, gain };
  }

  private burst(opts: {
    bus: Bus;
    duration: number;
    from: number;
    to: number;
    q: number;
    type: BiquadFilterType;
    gain: number;
    delay?: number;
  }): void {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + (opts.delay ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.7 + Math.random() * 0.6;
    const filter = this.ctx.createBiquadFilter();
    filter.type = opts.type;
    filter.Q.value = opts.q;
    filter.frequency.setValueAtTime(opts.from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.to), t0 + opts.duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(opts.gain, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);
    src.connect(filter).connect(gain).connect(this.buses[opts.bus]);
    src.start(t0);
    src.stop(t0 + opts.duration + 0.05);
  }

  private tone(opts: {
    bus: Bus;
    freq: number;
    to?: number;
    duration: number;
    gain: number;
    type?: OscillatorType;
    delay?: number;
  }): void {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + (opts.delay ?? 0);
    const osc = this.ctx.createOscillator();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(opts.freq, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + opts.duration);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(opts.gain, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.duration);
    osc.connect(gain).connect(this.buses[opts.bus]);
    osc.start(t0);
    osc.stop(t0 + opts.duration + 0.05);
  }

  footstep(): void {
    this.burst({ bus: 'diegetic', duration: 0.16, from: 900, to: 160, q: 1.2, type: 'bandpass', gain: 0.09 });
  }

  ui(): void {
    this.tone({ bus: 'ui', freq: 220, to: 160, duration: 0.06, gain: 0.05, type: 'square' });
  }

  /** 0.4 s inhale before every devour. The "oh no" cue. */
  inhale(): void {
    this.burst({ bus: 'body', duration: 0.42, from: 300, to: 1500, q: 0.7, type: 'bandpass', gain: 0.16 });
  }

  /** Wet, 1.2 s, then the new organ's first beat. */
  devour(): void {
    this.burst({ bus: 'body', duration: 0.5, from: 1400, to: 90, q: 0.8, type: 'lowpass', gain: 0.3 });
    this.burst({ bus: 'body', duration: 0.9, from: 500, to: 60, q: 0.6, type: 'lowpass', gain: 0.22, delay: 0.12 });
    this.tone({ bus: 'body', freq: 54, to: 38, duration: 0.5, gain: 0.3, delay: 0.85 });
  }

  gnaw(): void {
    this.burst({ bus: 'body', duration: 0.22, from: 2200, to: 300, q: 1.4, type: 'bandpass', gain: 0.4 });
  }

  hit(): void {
    this.burst({ bus: 'diegetic', duration: 0.12, from: 2600, to: 400, q: 0.9, type: 'bandpass', gain: 0.22 });
  }

  /** Heartbeat, driven by the frame loop at low STARVE. */
  beat(dt: number, intensity: number): void {
    if (intensity <= 0.02) return;
    this.heartbeatTimer -= dt;
    if (this.heartbeatTimer > 0) return;
    this.heartbeatTimer = 0.85 - intensity * 0.35;
    this.tone({ bus: 'body', freq: 62, to: 40, duration: 0.18, gain: 0.10 + intensity * 0.22 });
    this.tone({ bus: 'body', freq: 58, to: 38, duration: 0.16, gain: (0.10 + intensity * 0.22) * 0.6, delay: 0.22 });
  }

  silence(): void {
    // A revoked cue is an explicit silence event, not a missing file.
    if (!this.ctx) return;
    this.buses.ui.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.05);
  }

  stopChewing(): void {
    this.chewing?.src.stop();
    this.chewing = null;
  }
}

export const audio = new AudioEngine();
