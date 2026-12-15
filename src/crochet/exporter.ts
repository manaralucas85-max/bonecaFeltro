import * as Mp4Muxer from 'mp4-muxer';
import { audioEngine } from './audio';
import { fmtTime } from './textures';
import { ExportProgress, ExportResult, FormatMode } from './types';
import { getStageDimensions } from './renderer';

function mp4Mime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const c = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1.42002a,mp4a.40.2',
    'video/mp4;codecs=h264,aac',
    'video/mp4',
  ];
  for (const m of c) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      // ignore
    }
  }
  return null;
}

function webmMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const c = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  for (const m of c) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      // ignore
    }
  }
  return null;
}

function wcAvailable(): boolean {
  return typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
}

async function avcConfig(fps: number, W: number, H: number): Promise<string | null> {
  const cands = ['avc1.64002a', 'avc1.42002a', 'avc1.640033', 'avc1.42E02A'];
  for (const c of cands) {
    try {
      const r = await VideoEncoder.isConfigSupported({
        codec: c,
        width: W,
        height: H,
        bitrate: fps > 30 ? 14e6 : 9e6,
        framerate: fps,
      });
      if (r && r.supported) return c;
    } catch {
      // ignore
    }
  }
  return null;
}

export async function getExportCapabilityText(fps: number, format: FormatMode): Promise<string> {
  const { W, H } = getStageDimensions(format);
  const m = mp4Mime();
  if (m) return 'Gravação MP4 nativa disponível neste navegador (áudio incluído).';
  if (wcAvailable() && (await avcConfig(fps, W, H))) {
    return 'Gravação MP4 via WebCodecs H.264 + AAC em tempo real.';
  }
  if (webmMime()) return 'Gravação em WebM (compatível com YouTube Studio e Shorts).';
  return 'Este navegador não suporta gravação direta do canvas.';
}

export class VideoExporter {
  active = false;
  finishing = false;
  cancelled = false;
  mode: 'mr' | 'wc' | 'webm' | null = null;
  start = 0;
  dur = 60;
  fps = 30;
  width = 1920;
  height = 1080;
  includeMusic = true;
  private rec: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private muxer: Mp4Muxer.Muxer<Mp4Muxer.ArrayBufferTarget> | null = null;
  private venc: VideoEncoder | null = null;
  private aenc: AudioEncoder | null = null;
  private sp: ScriptProcessorNode | null = null;
  private audioSamples = 0;
  private lastTs = -1;
  private lastKey = -1e9;
  private onProgress: (p: ExportProgress) => void = () => {};
  private onComplete: (res: ExportResult) => void = () => {};
  private onError: (msg: string) => void = () => {};

  async startExport(options: {
    canvas: HTMLCanvasElement;
    format: FormatMode;
    fps: number;
    duration: number;
    includeMusic: boolean;
    onProgress: (p: ExportProgress) => void;
    onComplete: (res: ExportResult) => void;
    onError: (msg: string) => void;
  }) {
    if (this.active) return;
    audioEngine.ensure();
    const { W, H } = getStageDimensions(options.format);
    this.width = W;
    this.height = H;
    this.fps = options.fps;
    this.dur = options.duration;
    this.includeMusic = options.includeMusic;
    this.onProgress = options.onProgress;
    this.onComplete = options.onComplete;
    this.onError = options.onError;

    this.cancelled = false;
    this.finishing = false;
    this.chunks = [];
    this.audioSamples = 0;
    this.lastTs = -1;
    this.lastKey = -1e9;
    this.active = true;
    this.start = performance.now();

    this.onProgress({
      active: true,
      progress: 0,
      title: 'Gravando vídeo em crochê…',
      subtitle: 'A interface fica oculta — apenas a cena entra no vídeo.',
      meta: `${W} × ${H} · ${this.fps} fps · 00:00 / ${fmtTime(this.dur)}`,
    });

    try {
      const m = mp4Mime();
      if (m && typeof options.canvas.captureStream === 'function') {
        this.mode = 'mr';
        this.startMediaRecorder(options.canvas, m, 'mp4');
      } else if (wcAvailable() && (await avcConfig(this.fps, W, H))) {
        this.mode = 'wc';
        await this.startWebCodecs();
      } else {
        const wm = webmMime();
        if (!wm || typeof options.canvas.captureStream !== 'function') {
          throw new Error('Gravação de canvas indisponível neste navegador.');
        }
        this.mode = 'webm';
        this.startMediaRecorder(options.canvas, wm, 'webm');
      }
    } catch (err) {
      this.cleanup();
      this.onError(err instanceof Error ? err.message : 'Falha ao iniciar gravação.');
    }
  }

  private startMediaRecorder(canvas: HTMLCanvasElement, mime: string, ext: 'mp4' | 'webm') {
    const st = canvas.captureStream(this.fps);
    if (this.includeMusic && audioEngine.dest?.stream) {
      const at = audioEngine.dest.stream.getAudioTracks();
      if (at.length) st.addTrack(at[0]);
    }
    this.stream = st;
    this.chunks = [];
    const rec = new MediaRecorder(st, {
      mimeType: mime,
      videoBitsPerSecond: this.fps > 30 ? 14e6 : 9e6,
      audioBitsPerSecond: 128000,
    });
    this.rec = rec;
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size) this.chunks.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(this.chunks, { type: mime.split(';')[0] });
      this.chunks = [];
      if (this.cancelled) {
        this.cleanup();
        return;
      }
      this.emitComplete(blob, ext);
    };
    rec.start(1000);
  }

  private async startWebCodecs() {
    const codec = await avcConfig(this.fps, this.width, this.height);
    if (!codec) throw new Error('Codec H.264 indisponível.');

    let useAudio = false;
    if (this.includeMusic && typeof AudioEncoder !== 'undefined' && audioEngine.ctx) {
      try {
        const r = await AudioEncoder.isConfigSupported({
          codec: 'mp4a.40.2',
          sampleRate: audioEngine.ctx.sampleRate,
          numberOfChannels: 2,
          bitrate: 128000,
        });
        useAudio = !!(r && r.supported);
      } catch {
        useAudio = false;
      }
    }

    const opts: Mp4Muxer.MuxerOptions<Mp4Muxer.ArrayBufferTarget> = {
      target: new Mp4Muxer.ArrayBufferTarget(),
      video: { codec: 'avc', width: this.width, height: this.height },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    };
    if (useAudio && audioEngine.ctx) {
      opts.audio = {
        codec: 'aac',
        numberOfChannels: 2,
        sampleRate: audioEngine.ctx.sampleRate,
      };
    }

    this.muxer = new Mp4Muxer.Muxer(opts);
    this.venc = new VideoEncoder({
      output: (c, m) => this.muxer?.addVideoChunk(c, m),
      error: (e) => console.warn('venc', e),
    });
    this.venc.configure({
      codec,
      width: this.width,
      height: this.height,
      bitrate: this.fps > 30 ? 14e6 : 9e6,
      framerate: this.fps,
      latencyMode: 'quality',
    });

    if (useAudio && audioEngine.ctx && audioEngine.master && audioEngine.silent) {
      this.aenc = new AudioEncoder({
        output: (c, m) => this.muxer?.addAudioChunk(c, m),
        error: (e) => console.warn('aenc', e),
      });
      this.aenc.configure({
        codec: 'mp4a.40.2',
        sampleRate: audioEngine.ctx.sampleRate,
        numberOfChannels: 2,
        bitrate: 128000,
      });
      this.sp = audioEngine.ctx.createScriptProcessor(2048, 2, 2);
      this.sp.onaudioprocess = (e) => {
        if (!this.active || !this.aenc || this.aenc.state !== 'configured' || !audioEngine.ctx) {
          return;
        }
        const b = e.inputBuffer;
        const n = b.length;
        const d = new Float32Array(n * 2);
        d.set(b.getChannelData(0), 0);
        d.set(b.getChannelData(1), n);
        const ts = Math.round((this.audioSamples / audioEngine.ctx.sampleRate) * 1e6);
        try {
          const ad = new AudioData({
            format: 'f32-planar',
            sampleRate: audioEngine.ctx.sampleRate,
            numberOfFrames: n,
            numberOfChannels: 2,
            timestamp: ts,
            data: d,
          });
          this.aenc.encode(ad);
          ad.close();
          this.audioSamples += n;
        } catch {
          // ignore frame audio error
        }
      };
      audioEngine.master.connect(this.sp);
      this.sp.connect(audioEngine.silent);
    }
  }

  stepFrame(now: number, canvas: HTMLCanvasElement) {
    if (!this.active) return;
    const el = (now - this.start) / 1000;
    if (this.mode === 'wc' && this.venc && this.venc.state === 'configured') {
      if (this.venc.encodeQueueSize < 8) {
        const ts = Math.round(el * 1e6);
        if (ts > this.lastTs) {
          try {
            const vf = new VideoFrame(canvas, {
              timestamp: ts,
              duration: Math.round(1e6 / this.fps),
            });
            const key = ts - this.lastKey >= 2e6;
            this.venc.encode(vf, { keyFrame: key });
            if (key) this.lastKey = ts;
            vf.close();
            this.lastTs = ts;
          } catch {
            // ignore
          }
        }
      }
    }

    this.onProgress({
      active: true,
      progress: Math.min(1, el / this.dur),
      title: 'Gravando vídeo em crochê…',
      subtitle: 'A interface fica oculta — apenas a cena entra no vídeo.',
      meta: `${this.width} × ${this.height} · ${this.fps} fps · ${fmtTime(el)} / ${fmtTime(this.dur)}`,
    });

    if (el >= this.dur) {
      void this.finish();
    }
  }

  private async finish() {
    if (this.finishing) return;
    this.finishing = true;
    this.active = false;

    if (this.mode === 'wc' && this.venc && this.muxer) {
      this.onProgress({
        active: true,
        progress: 1,
        title: 'Finalizando arquivo MP4…',
        subtitle: 'Empacotando áudio e vídeo em H.264.',
        meta: `${this.width} × ${this.height} · ${this.fps} fps`,
      });
      try {
        await this.venc.flush();
        if (this.aenc && this.aenc.state === 'configured') await this.aenc.flush();
        this.muxer.finalize();
        const blob = new Blob([this.muxer.target.buffer], { type: 'video/mp4' });
        this.emitComplete(blob, 'mp4');
      } catch {
        this.cleanup();
        this.onError('Falha ao finalizar o arquivo MP4.');
      }
    } else if (this.rec && this.rec.state !== 'inactive') {
      this.onProgress({
        active: true,
        progress: 1,
        title: 'Processando gravação…',
        subtitle: 'Fechando o arquivo de vídeo.',
        meta: `${this.width} × ${this.height} · ${this.fps} fps`,
      });
      this.rec.stop();
    }
  }

  cancel() {
    this.cancelled = true;
    this.active = false;
    this.finishing = false;
    if (this.rec && this.rec.state !== 'inactive') {
      try {
        this.rec.stop();
      } catch {
        // ignore
      }
    }
    this.cleanup();
    this.onProgress({
      active: false,
      progress: 0,
      title: '',
      subtitle: '',
      meta: '',
    });
  }

  private emitComplete(blob: Blob, ext: 'mp4' | 'webm') {
    this.cleanup();
    if (this.cancelled) {
      this.cancelled = false;
      return;
    }
    const url = URL.createObjectURL(blob);
    const d = new Date();
    const stamp =
      d.getFullYear() +
      String(d.getMonth() + 1).padStart(2, '0') +
      String(d.getDate()).padStart(2, '0') +
      '-' +
      String(d.getHours()).padStart(2, '0') +
      String(d.getMinutes()).padStart(2, '0');
    const tag = this.width > this.height ? 'youtube-kids-1080p' : 'shorts-9x16';
    const filename = `crochet-doll-${tag}-${stamp}.${ext}`;

    this.onProgress({
      active: false,
      progress: 0,
      title: '',
      subtitle: '',
      meta: '',
    });

    this.onComplete({
      url,
      filename,
      ext,
      sizeMB: (blob.size / 1048576).toFixed(1),
      width: this.width,
      height: this.height,
      fps: this.fps,
      duration: this.dur,
      hasAudio: this.includeMusic,
    });
  }

  private cleanup() {
    try {
      if (this.venc && this.venc.state !== 'closed') this.venc.close();
    } catch {
      // ignore
    }
    try {
      if (this.aenc && this.aenc.state !== 'closed') this.aenc.close();
    } catch {
      // ignore
    }
    try {
      if (this.sp && audioEngine.master) {
        this.sp.disconnect();
        audioEngine.master.disconnect(this.sp);
        this.sp.onaudioprocess = null;
      }
    } catch {
      // ignore
    }
    try {
      if (this.stream) {
        this.stream.getTracks().forEach((t) => {
          if (t.kind === 'video') t.stop();
        });
      }
    } catch {
      // ignore
    }
    this.venc = null;
    this.aenc = null;
    this.sp = null;
    this.muxer = null;
    this.stream = null;
    this.rec = null;
    this.finishing = false;
    this.active = false;
  }
}
