
export class AudioPlayerService {
    private static instance: AudioPlayerService;
    private audioCtx: AudioContext | null = null;
    private isUnlocked = false;
  
    private constructor() {}
  
    public static getInstance(): AudioPlayerService {
      if (!AudioPlayerService.instance) {
        AudioPlayerService.instance = new AudioPlayerService();
      }
      return AudioPlayerService.instance;
    }
  
    private getContext(): AudioContext | null {
      if (!this.audioCtx) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          this.audioCtx = new AudioContextClass();
        }
      }
      return this.audioCtx;
    }
  
    public unlock() {
      if (this.isUnlocked) return;
      
      const ctx = this.getContext();
      if (ctx) {
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        // Play silent buffer to wake up audio engine (iOS)
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        this.isUnlocked = true;
      }
    }
  
    /** How long a clip may take to start before it counts as failed. */
    public static readonly START_TIMEOUT_MS = 5000;
    /** Slack after a clip's own length before the watchdog gives up on `ended`. */
    private static readonly END_SLACK_MS = 1500;
    /** Cap for a clip whose length is unknown. */
    private static readonly UNKNOWN_LENGTH_MS = 60000;

    /** The clip playing now, so stop() can silence it and settle its promise. */
    private current: { stopMedia: () => void; finish: () => void } | null = null;

    /**
     * Silence the current clip and resolve its play() promise.
     *
     * Resolve, not reject: a deliberate stop (Stop, Clear, a profile switch)
     * must never be mistaken for a failed recording, or the caller would fall
     * back to the voice and say the word anyway.
     */
    public stop(): void {
      const c = this.current;
      if (!c) return;
      this.current = null;
      c.stopMedia();
      c.finish();
    }

    /**
     * Play a recording.
     *
     * Resolves when the clip ends or stop() is called. Rejects when neither Web
     * Audio nor an HTML audio element can play it, or nothing starts within
     * START_TIMEOUT_MS. Callers rely on the rejection to fall back to the voice:
     * this method used to resolve on every outcome, which left cards silent.
     */
    public play(url: string): Promise<void> {
      this.stop();
      return new Promise<void>((resolve, reject) => {
        let settled = false;
        let started = false;
        let watchdog: ReturnType<typeof setTimeout> | null = null;
        let source: AudioBufferSourceNode | null = null;
        let element: HTMLAudioElement | null = null;

        const clear = () => {
          clearTimeout(startTimer);
          if (watchdog) clearTimeout(watchdog);
        };
        const entry = {
          stopMedia: () => {
            try { source?.stop(); } catch { /* already stopped */ }
            element?.pause();
          },
          finish: () => { if (!settled) { settled = true; clear(); resolve(); } },
        };
        const done = () => {
          if (this.current === entry) this.current = null;
          entry.finish();
        };
        const fail = (err: unknown) => {
          if (settled) return;
          settled = true;
          clear();
          if (this.current === entry) this.current = null;
          entry.stopMedia();
          reject(err instanceof Error ? err : new Error(String(err)));
        };
        const onStarted = (seconds: number | null) => {
          if (settled || started) return;
          started = true;
          clearTimeout(startTimer);
          const ms = seconds && isFinite(seconds) && seconds > 0
            ? seconds * 1000 + AudioPlayerService.END_SLACK_MS
            : AudioPlayerService.UNKNOWN_LENGTH_MS;
          watchdog = setTimeout(done, ms);
        };

        const startTimer = setTimeout(
          () => fail(new Error('Recording did not start in time')),
          AudioPlayerService.START_TIMEOUT_MS,
        );
        this.current = entry;

        const playWithElement = () => {
          if (settled) return;
          try {
            const audio = new Audio(url);
            element = audio;
            audio.volume = 1.0;
            audio.onended = done;
            audio.onerror = (e) => { console.error('HTML Audio error', e); fail(new Error('Recording could not be played')); };
            const p = audio.play();
            if (p !== undefined) {
              p.then(() => onStarted(audio.duration), (e) => { console.error('HTML Audio play failed', e); fail(e); });
            } else {
              onStarted(audio.duration);
            }
          } catch (err) {
            console.error('Audio playback failed completely', err);
            fail(err);
          }
        };

        void (async () => {
          try {
            const ctx = this.getContext();
            // Local file:// often fails with fetch in Web Audio.
            const isLocalFile = url.includes('_capacitor_file_') || url.startsWith('file://');
            if (!ctx || isLocalFile) { playWithElement(); return; }

            if (ctx.state === 'suspended') await ctx.resume();
            const response = await fetch(url);
            if (!response.ok) throw new Error('Fetch failed');
            const audioBuffer = await ctx.decodeAudioData(await response.arrayBuffer());
            if (settled) return;

            const node = ctx.createBufferSource();
            node.buffer = audioBuffer;
            const gainNode = ctx.createGain();
            gainNode.gain.value = 2.0; // Boost volume
            const compressor = ctx.createDynamicsCompressor();
            node.connect(gainNode);
            gainNode.connect(compressor);
            compressor.connect(ctx.destination);
            node.onended = done;
            source = node;
            node.start(0);
            onStarted(audioBuffer.duration);
          } catch (e) {
            console.warn('Web Audio API failed, trying fallback:', e);
            source = null;
            playWithElement();
          }
        })();
      });
    }
  }

export const audioPlayer = AudioPlayerService.getInstance();
