const SCALE = [349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0];
const PROG = [
  [0, 2, 4],
  [1, 3, 5],
  [0, 3, 5],
  [2, 4, 6],
];

class CrochetAudioEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  music: GainNode | null = null;
  sfx: GainNode | null = null;
  dest: MediaStreamAudioDestinationNode | null = null;
  silent: GainNode | null = null;
  conv: ConvolverNode | null = null;
  enabled = true;
  musicVol = 0.55;
  sfxVol = 0.8;
  buffer: AudioBuffer | null = null;
  src: AudioBufferSourceNode | null = null;
  timer: number | null = null;
  step = 0;
  next = 0;
  ready = false;
  custom = false;

  private makeImpulse(ctx: AudioContext, dur: number, decay: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * dur);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return b;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;

    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 1 : 0;

    this.music = ctx.createGain();
    this.music.gain.value = this.musicVol;

    this.sfx = ctx.createGain();
    this.sfx.gain.value = this.sfxVol;

    this.conv = ctx.createConvolver();
    this.conv.buffer = this.makeImpulse(ctx, 2.4, 2.6);

    const wet = ctx.createGain();
    wet.gain.value = 0.28;

    this.music.connect(this.master);
    this.sfx.connect(this.master);
    this.music.connect(this.conv);
    this.sfx.connect(this.conv);
    this.conv.connect(wet);
    wet.connect(this.master);
    this.master.connect(ctx.destination);

    try {
      this.dest = ctx.createMediaStreamDestination();
      this.master.connect(this.dest);
    } catch {
      this.dest = null;
    }

    this.silent = ctx.createGain();
    this.silent.gain.value = 0;
    this.silent.connect(ctx.destination);

    this.ready = true;
    this.next = ctx.currentTime + 0.1;
    this.startMusicScheduler();
  }

  private bell(t: number, f: number, dur: number, vol: number, type: OscillatorType = 'sine') {
    if (!this.ctx || !this.music) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const gn = ctx.createGain();
    o.type = type;
    o.frequency.value = f;
    o2.type = 'triangle';
    o2.frequency.value = f * 2.004;
    const g2 = ctx.createGain();
    g2.gain.value = 0.22;
    o.connect(gn);
    o2.connect(g2);
    g2.connect(gn);
    gn.gain.setValueAtTime(0, t);
    gn.gain.linearRampToValueAtTime(vol, t + 0.012);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    gn.connect(this.music);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  private pad(t: number, f: number, dur: number, vol: number) {
    if (!this.ctx || !this.music) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const gn = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    o.type = 'sine';
    o.frequency.value = f / 2;
    o2.type = 'sine';
    o2.frequency.value = (f / 2) * 1.006;
    o.connect(gn);
    o2.connect(gn);
    gn.connect(lp);
    lp.connect(this.music);
    gn.gain.setValueAtTime(0, t);
    gn.gain.linearRampToValueAtTime(vol, t + 0.6);
    gn.gain.linearRampToValueAtTime(0, t + dur);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.1);
    o2.stop(t + dur + 0.1);
  }

  startMusicScheduler() {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      if (!this.ctx || this.custom || !this.enabled) return;
      const ctx = this.ctx;
      const beat = 60 / 72 / 2;
      while (this.next < ctx.currentTime + 0.5) {
        const bar = Math.floor(this.step / 8) % 4;
        const ch = PROG[bar];
        const n = SCALE[ch[this.step % 3]] * (this.step % 8 === 7 ? 2 : 1);
        this.bell(this.next, n, 1.5, 0.14);
        if (this.step % 8 === 0) this.pad(this.next, SCALE[ch[0]], 3.4, 0.075);
        if (this.step % 8 === 4) this.bell(this.next + 0.02, SCALE[ch[2]] * 2, 1.1, 0.06, 'triangle');
        this.next += beat;
        this.step++;
      }
    }, 110);
  }

  private noise(dur: number) {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * dur);
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const s = ctx.createBufferSource();
    s.buffer = b;
    return s;
  }

  whoosh() {
    if (!this.ready || !this.enabled || !this.ctx || !this.sfx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const s = this.noise(0.5);
    const f = ctx.createBiquadFilter();
    const gn = ctx.createGain();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(500, t);
    f.frequency.exponentialRampToValueAtTime(2400, t + 0.4);
    f.Q.value = 1.2;
    gn.gain.setValueAtTime(0, t);
    gn.gain.linearRampToValueAtTime(0.16, t + 0.08);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    s.connect(f);
    f.connect(gn);
    gn.connect(this.sfx);
    s.start(t);
  }

  pop(freq = 430) {
    if (!this.ready || !this.enabled || !this.ctx || !this.sfx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const gn = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.16);
    gn.gain.setValueAtTime(0.001, t);
    gn.gain.linearRampToValueAtTime(0.22, t + 0.012);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(gn);
    gn.connect(this.sfx);
    o.start(t);
    o.stop(t + 0.26);
  }

  click() {
    if (!this.ready || !this.enabled || !this.ctx || !this.sfx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const s = this.noise(0.06);
    const f = ctx.createBiquadFilter();
    const gn = ctx.createGain();
    f.type = 'bandpass';
    f.frequency.value = 2300;
    f.Q.value = 4;
    gn.gain.setValueAtTime(0.24, t);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    s.connect(f);
    f.connect(gn);
    gn.connect(this.sfx);
    s.start(t);
  }

  sparkle() {
    if (!this.ready || !this.enabled || !this.ctx || !this.sfx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [1568, 2093, 2637].forEach((f, i) => {
      const o = ctx.createOscillator();
      const gn = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      gn.gain.setValueAtTime(0, t + i * 0.055);
      gn.gain.linearRampToValueAtTime(0.09, t + i * 0.055 + 0.01);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.055 + 0.5);
      o.connect(gn);
      gn.connect(this.sfx!);
      o.start(t + i * 0.055);
      o.stop(t + i * 0.055 + 0.55);
    });
  }

  tada() {
    if (!this.ready || !this.enabled || !this.ctx || !this.sfx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const gn = ctx.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      o2.type = 'sine';
      o2.frequency.value = f * 2;
      const g2 = ctx.createGain();
      g2.gain.value = 0.3;
      o.connect(g2);
      g2.connect(gn);
      gn.gain.setValueAtTime(0, t + i * 0.11);
      gn.gain.linearRampToValueAtTime(0.2, t + i * 0.11 + 0.02);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.11 + 1.5);
      o.connect(gn);
      gn.connect(this.sfx!);
      o.start(t + i * 0.11);
      o2.start(t + i * 0.11);
      o.stop(t + i * 0.11 + 1.6);
      o2.stop(t + i * 0.11 + 1.6);
    });
    this.sparkle();
  }

  tick() {
    if (!this.ready || !this.enabled || !this.ctx || !this.sfx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const s = this.noise(0.04);
    const f = ctx.createBiquadFilter();
    const gn = ctx.createGain();
    f.type = 'highpass';
    f.frequency.value = 3800;
    gn.gain.setValueAtTime(0.05, t);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f);
    f.connect(gn);
    gn.connect(this.sfx);
    s.start(t);
  }

  attach(slot: string) {
    if (slot === 'shoeL' || slot === 'shoeR') {
      this.pop(360);
      this.click();
    } else if (slot === 'hat' || slot === 'flower' || slot === 'glasses' || slot === 'necklace') {
      this.pop(560);
      this.sparkle();
    } else {
      this.whoosh();
      this.pop(300);
    }
  }

  setMusicVolume(v: number) {
    this.musicVol = v;
    if (this.music && this.ctx) {
      this.music.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
  }

  setSfxVolume(v: number) {
    this.sfxVol = v;
    if (this.sfx && this.ctx) {
      this.sfx.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
  }

  setEnabled(next: boolean) {
    this.ensure();
    this.enabled = next;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 1 : 0, this.ctx.currentTime, 0.06);
    }
  }

  async loadCustomMusic(file: File): Promise<boolean> {
    this.ensure();
    if (!this.ctx || !this.music) return false;
    try {
      const buf = await file.arrayBuffer();
      const audio = await this.ctx.decodeAudioData(buf);
      this.stopCustomMusic();
      this.buffer = audio;
      this.custom = true;
      this.src = this.ctx.createBufferSource();
      this.src.buffer = audio;
      this.src.loop = true;
      this.src.connect(this.music);
      this.src.start();
      return true;
    } catch {
      return false;
    }
  }

  stopCustomMusic() {
    if (this.src) {
      try {
        this.src.stop();
      } catch {
        // ignore already stopped
      }
      this.src = null;
    }
    this.custom = false;
    this.buffer = null;
    if (this.ctx) {
      this.next = this.ctx.currentTime + 0.1;
    }
  }
}

export const audioEngine = new CrochetAudioEngine();
