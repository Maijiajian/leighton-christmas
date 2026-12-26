import { clamp } from './utils';

export interface MusicEngine {
  play(): Promise<void>;
  pause(): void;
  setVolume(v: number): void;
  readonly isPlaying: boolean;
  dispose(): void;
}

export function describeMusic(url: string): string {
  if (!url) return '八音盒 · 冬夜圆舞曲（内置）';
  try {
    const u = new URL(url, window.location.href);
    const name = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '');
    if (!name) return '来自植树人的歌单';
    return `来自植树人的歌单 · ${name.replace(/\.[a-z0-9]+$/i, '')}`;
  } catch {
    return '来自植树人的歌单';
  }
}

/** 使用管理员设置的音乐链接（mp3 / m4a 等）循环播放 */
class FileMusicEngine implements MusicEngine {
  private audio: HTMLAudioElement;
  private playing = false;

  constructor(url: string) {
    this.audio = new Audio();
    this.audio.src = url;
    this.audio.loop = true;
    this.audio.preload = 'none';
    this.audio.volume = 0.65;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  async play(): Promise<void> {
    try {
      await this.audio.play();
      this.playing = true;
    } catch {
      this.playing = false;
      throw new Error('音乐加载失败，请检查后台填写的音乐链接是否可以公开访问。');
    }
  }

  pause(): void {
    this.audio.pause();
    this.playing = false;
  }

  setVolume(v: number): void {
    this.audio.volume = clamp(v, 0, 1);
  }

  dispose(): void {
    this.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
  }
}

interface ChimeEvent {
  beat: number;
  midi: number;
  dur: number;
  gain: number;
  kind: 'bell' | 'bass';
}

const BEAT_SEC = 0.62; // 约 97 BPM 的慢三拍
const LOOP_BEATS = 24; // 8 小节 × 3 拍
const LOOP_SECONDS = LOOP_BEATS * BEAT_SEC;

function buildChimeEvents(): ChimeEvent[] {
  const events: ChimeEvent[] = [];
  const melody: [number, number, number, number][] = [
    [0, 76, 1.0, 0.2],
    [1, 79, 1.0, 0.17],
    [2, 84, 1.2, 0.19],
    [3, 83, 1.9, 0.18],
    [5, 79, 1.0, 0.14],
    [6, 81, 1.0, 0.17],
    [7, 84, 1.0, 0.18],
    [8, 88, 1.2, 0.15],
    [9, 86, 1.9, 0.18],
    [11, 84, 1.0, 0.14],
    [12, 76, 1.0, 0.2],
    [13, 79, 1.0, 0.17],
    [14, 84, 1.2, 0.19],
    [15, 83, 1.9, 0.18],
    [17, 79, 1.0, 0.14],
    [18, 81, 1.0, 0.17],
    [19, 77, 1.0, 0.15],
    [20, 79, 1.0, 0.16],
    [21, 84, 2.6, 0.2],
  ];
  melody.forEach(([beat, midi, dur, gain]) => {
    events.push({ beat, midi, dur, gain, kind: 'bell' });
  });

  const chords: number[][] = [
    [48, 55, 60, 64, 67, 64], // C
    [43, 50, 55, 59, 62, 59], // G
    [45, 52, 57, 60, 64, 60], // Am
    [41, 48, 53, 57, 60, 57], // F
    [48, 55, 60, 64, 67, 64], // C
    [43, 50, 55, 59, 62, 59], // G
    [41, 48, 53, 57, 60, 55], // F -> G
    [48, 55, 60, 64, 67, 72], // C
  ];
  chords.forEach((notes, bar) => {
    notes.forEach((midi, i) => {
      events.push({
        beat: bar * 3 + i * 0.5,
        midi,
        dur: 0.42,
        gain: midi < 52 ? 0.07 : 0.055,
        kind: 'bass',
      });
    });
  });

  return events;
}

const CHIME_EVENTS = buildChimeEvents();

/** 内置八音盒旋律：无需任何音频文件，使用 Web Audio 合成温柔的三拍子铃音 */
class ChimeEngine implements MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private nextLoopAt = 0;
  private volume = 0.65;
  private playing = false;

  get isPlaying(): boolean {
    return this.playing;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error('当前浏览器不支持 Web Audio，无法播放内置八音盒音乐。');
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = this.volume * 0.62;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 4200;
    master.connect(filter);
    filter.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;
  }

  private scheduleAhead(): void {
    if (!this.ctx) return;
    const horizon = this.ctx.currentTime + 1.8;
    let guard = 0;
    while (this.nextLoopAt < horizon && guard < 4) {
      this.scheduleLoop(this.nextLoopAt);
      this.nextLoopAt += LOOP_SECONDS;
      guard += 1;
    }
  }

  private scheduleLoop(startAt: number): void {
    for (const ev of CHIME_EVENTS) {
      const when = startAt + ev.beat * BEAT_SEC;
      this.playNote(ev.midi, when, ev.dur * BEAT_SEC, ev.gain, ev.kind);
    }
  }

  private playNote(
    midi: number,
    when: number,
    dur: number,
    gain: number,
    kind: 'bell' | 'bass',
  ): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const freq = 440 * 2 ** ((midi - 69) / 12);

    const osc = ctx.createOscillator();
    osc.type = kind === 'bass' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, when);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), when + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur + (kind === 'bass' ? 0.9 : 1.7));
    osc.connect(env);
    env.connect(master);
    osc.start(when);
    osc.stop(when + dur + (kind === 'bass' ? 1.0 : 1.85));

    if (kind === 'bell') {
      // 八音盒的金属泛音
      const shimmer = ctx.createOscillator();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(freq * 2.006, when);
      const shimmerEnv = ctx.createGain();
      shimmerEnv.gain.setValueAtTime(0.0001, when);
      shimmerEnv.gain.exponentialRampToValueAtTime(Math.max(gain * 0.22, 0.0002), when + 0.012);
      shimmerEnv.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.95);
      shimmer.connect(shimmerEnv);
      shimmerEnv.connect(master);
      shimmer.start(when);
      shimmer.stop(when + dur + 1.05);
    }
  }

  async play(): Promise<void> {
    this.ensureContext();
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    await ctx.resume();
    if (this.playing) return;
    this.playing = true;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(this.volume * 0.62, ctx.currentTime, 0.08);
    this.nextLoopAt = ctx.currentTime + 0.16;
    this.scheduleAhead();
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = window.setInterval(() => this.scheduleAhead(), 260);
  }

  pause(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.playing = false;
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  setVolume(v: number): void {
    this.volume = clamp(v, 0, 1);
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.volume * 0.62, this.ctx.currentTime, 0.05);
    }
  }

  dispose(): void {
    this.pause();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.master = null;
    }
  }
}

export function createMusicEngine(url: string): MusicEngine {
  return url.trim() ? new FileMusicEngine(url.trim()) : new ChimeEngine();
}
