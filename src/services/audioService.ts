import { NativeModules, Platform } from 'react-native';
import { ReminderTuneOption } from '../core/domain/models/settings.model';
import * as FileSystem from 'expo-file-system/legacy';

export interface AmbientTrack {
  id: string;
  name: string;
  emoji: string;
  subtitle: string;
  color: string;
}

export const AMBIENT_TRACKS: AmbientTrack[] = [
  {
    id: 'lofi',
    name: 'Lo-Fi Chill Beats',
    emoji: '🎧',
    subtitle: 'Relaxing Rhodes chords & vinyl warmth',
    color: '#8B5CF6',
  },
  {
    id: 'rain',
    name: 'Gentle Rainfall',
    emoji: '🌧️',
    subtitle: 'Calm pitter-patter of soothing raindrops',
    color: '#3B82F6',
  },
  {
    id: 'forest',
    name: 'Forest Calm',
    emoji: '🌲',
    subtitle: 'Peaceful woodland breeze & gentle chimes',
    color: '#10B981',
  },
  {
    id: 'waves',
    name: 'Ocean Waves',
    emoji: '🌊',
    subtitle: 'Rhythmic, deep ocean surf swells',
    color: '#06B6D4',
  },
  {
    id: 'whitenoise',
    name: 'Pure Focus Noise',
    emoji: '⚪',
    subtitle: 'Continuous pink noise to block distractions',
    color: '#EC4899',
  },
  {
    id: 'zen',
    name: 'Zen Meditation',
    emoji: '🧘',
    subtitle: 'Singing bowl resonance & ambient drone',
    color: '#F59E0B',
  },
  {
    id: 'binaural_alpha',
    name: 'Alpha Flow (10 Hz)',
    emoji: '🧠',
    subtitle: 'Binaural pulse for relaxed flow state & reading',
    color: '#6366F1',
  },
  {
    id: 'binaural_gamma',
    name: 'Gamma Laser (40 Hz)',
    emoji: '⚡',
    subtitle: 'High-frequency brainwave for problem solving',
    color: '#F43F5E',
  },
  {
    id: 'campfire',
    name: 'Cozy Campfire',
    emoji: '🔥',
    subtitle: 'Warm crackling embers, wood fire & night breeze',
    color: '#EA580C',
  },
  {
    id: 'brownnoise',
    name: 'Deep Brown Noise',
    emoji: '🪐',
    subtitle: 'Low rumbling acoustic blanket for ADHD focus',
    color: '#92400E',
  },
  {
    id: 'silent',
    name: 'Muted / Silent',
    emoji: '🔇',
    subtitle: 'No background audio',
    color: '#6B7280',
  },
];

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;

    result += B64_CHARS.charAt(b0 >> 2);
    result += B64_CHARS.charAt(((b0 & 3) << 4) | (b1 >> 4));
    result += i + 1 < len ? B64_CHARS.charAt(((b1 & 15) << 2) | (b2 >> 6)) : '=';
    result += i + 2 < len ? B64_CHARS.charAt(b2 & 63) : '=';
  }
  return result;
}

// Helper: Generate WAV binary base64 string dynamically
function createWavBase64(
  sampleRate: number,
  durationSeconds: number,
  generateSample: (t: number, index: number, total: number) => number
): string {
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const blockAlign = 2; // 1 channel * 16-bit
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * 2;
  const totalSize = 44 + dataSize;
  const buffer = new Uint8Array(totalSize);
  const view = new DataView(buffer.buffer);

  // RIFF header
  buffer[0] = 0x52; // 'R'
  buffer[1] = 0x49; // 'I'
  buffer[2] = 0x46; // 'F'
  buffer[3] = 0x46; // 'F'
  view.setUint32(4, 36 + dataSize, true);
  buffer[8] = 0x57; // 'W'
  buffer[9] = 0x41; // 'A'
  buffer[10] = 0x56; // 'V'
  buffer[11] = 0x45; // 'E'

  // fmt chunk
  buffer[12] = 0x66; // 'f'
  buffer[13] = 0x6d; // 'm'
  buffer[14] = 0x74; // 't'
  buffer[15] = 0x20; // ' '
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // 1 channel
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // 16 bits per sample

  // data chunk
  buffer[36] = 0x64; // 'd'
  buffer[37] = 0x61; // 'a'
  buffer[38] = 0x74; // 't'
  buffer[39] = 0x61; // 'a'
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let s = generateSample(t, i, numSamples);
    s = Math.max(-1, Math.min(1, s));
    const intSample = Math.floor(s < 0 ? s * 32768 : s * 32767);
    view.setInt16(44 + i * 2, intSample, true);
  }

  return uint8ArrayToBase64(buffer);
}

// Memory cache for sound file URIs
const audioUriCache: Record<string, string> = {};

class AudioService {
  private currentTrackId: string = 'lofi';
  private isPlayingAmbient: boolean = false;
  private ambientPlayer: any = null;
  private webAudioElement: any = null;
  private volume: number = 0.8;
  private listeners: Set<() => void> = new Set();
  private expoAudioModule: any = null;

  constructor() {
    this.initAudioModule();
  }

  private initAudioModule() {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      this.expoAudioModule = require('expo-audio');
    } catch {
      // safe fallback
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.warn('AudioService listener error:', err);
      }
    });
  }

  public getCurrentTrack(): AmbientTrack {
    return (
      AMBIENT_TRACKS.find((t) => t.id === this.currentTrackId) ||
      AMBIENT_TRACKS[0]
    );
  }

  public getCurrentTrackId(): string {
    return this.currentTrackId;
  }

  public isAmbientPlaying(): boolean {
    return this.isPlayingAmbient;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.ambientPlayer && typeof this.ambientPlayer.volume === 'number') {
      this.ambientPlayer.volume = this.volume;
    }
    if (this.webAudioElement) {
      this.webAudioElement.volume = this.volume;
    }
    this.notify();
  }

  // Get or generate file URI for a sound
  private async getSoundFileUri(soundKey: string, generator: () => string): Promise<string> {
    if (audioUriCache[soundKey]) {
      return audioUriCache[soundKey];
    }

    const base64Data = generator();

    // On web, data URI is best
    if (Platform.OS === 'web') {
      const dataUri = `data:audio/wav;base64,${base64Data}`;
      audioUriCache[soundKey] = dataUri;
      return dataUri;
    }

    // On native, save to FileSystem cache directory
    try {
      const cacheDir = FileSystem.cacheDirectory || '';
      const filePath = `${cacheDir}audio_${soundKey}.wav`;
      await FileSystem.writeAsStringAsync(filePath, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      audioUriCache[soundKey] = filePath;
      return filePath;
    } catch {
      // Fallback to data URI
      const dataUri = `data:audio/wav;base64,${base64Data}`;
      audioUriCache[soundKey] = dataUri;
      return dataUri;
    }
  }

  // 1. Play notification tune
  public async playTune(tune: ReminderTuneOption): Promise<void> {
    try {
      // On Android native, also trigger system sound / tone
      if (Platform.OS === 'android' && NativeModules.HabitWidgetModule?.playTone) {
        let toneId = 24; // TONE_PROP_BEEP
        if (tune === 'Gentle') toneId = 28;
        if (tune === 'Energetic') toneId = 27;
        if (tune === 'Zen') toneId = 87;
        NativeModules.HabitWidgetModule.playTone(toneId, 450);
      }

      // Generate or fetch WAV URI
      const uri = await this.getSoundFileUri(`tune_${tune}`, () => {
        return this.synthesizeTune(tune);
      });

      await this.playSoundOnce(uri);
    } catch (e) {
      console.warn('Failed to play tune:', e);
    }
  }

  // 2. Play session victory sound
  public async playVictorySound(): Promise<void> {
    try {
      if (Platform.OS === 'android' && NativeModules.HabitWidgetModule?.playTone) {
        NativeModules.HabitWidgetModule.playTone(27, 800);
      }

      const uri = await this.getSoundFileUri('victory_fanfare', () => {
        return this.synthesizeVictory();
      });

      await this.playSoundOnce(uri);
    } catch (e) {
      console.warn('Failed to play victory sound:', e);
    }
  }

  // 2b. Play interactive habit tile check sound (Pentatonic progression)
  public async playTileTapSound(noteIndex: number = 0): Promise<void> {
    try {
      const pentatonicNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
      const normalizedIndex = Math.abs(noteIndex) % pentatonicNotes.length;
      const targetFreq = pentatonicNotes[normalizedIndex];

      const uri = await this.getSoundFileUri(`tile_tap_${normalizedIndex}`, () => {
        return this.synthesizeTileTap(targetFreq);
      });

      await this.playSoundOnce(uri);
    } catch (e) {
      console.warn('Failed to play tile tap sound:', e);
    }
  }

  // 2c. Play grand celebration chime when all active habits for today are completed
  public async playAllHabitsCompleteSound(): Promise<void> {
    try {
      const uri = await this.getSoundFileUri('all_habits_complete_arpeggio', () => {
        return this.synthesizeAllHabitsComplete();
      });

      await this.playSoundOnce(uri);
    } catch (e) {
      console.warn('Failed to play all habits complete sound:', e);
    }
  }

  // 3. Play or change ambient track
  public async playAmbientTrack(trackId: string): Promise<void> {
    if (trackId === 'silent') {
      await this.stopAmbientTrack();
      this.currentTrackId = 'silent';
      this.notify();
      return;
    }

    this.currentTrackId = trackId;
    this.isPlayingAmbient = true;
    this.notify();

    try {
      await this.stopAmbientPlayerOnly();

      const uri = await this.getSoundFileUri(`ambient_${trackId}`, () => {
        return this.synthesizeAmbient(trackId);
      });

      if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).Audio) {
        this.webAudioElement = new (window as any).Audio(uri);
        this.webAudioElement.loop = true;
        this.webAudioElement.volume = this.volume;
        await this.webAudioElement.play();
        return;
      }

      if (this.expoAudioModule?.createAudioPlayer) {
        this.ambientPlayer = this.expoAudioModule.createAudioPlayer(uri, {
          loop: true,
          volume: this.volume,
        });
        if (this.ambientPlayer) {
          this.ambientPlayer.loop = true;
          this.ambientPlayer.volume = this.volume;
          this.ambientPlayer.play();
        }
      }
    } catch (e) {
      console.warn('Failed to play ambient track:', e);
    }
  }

  public async pauseAmbientTrack(): Promise<void> {
    this.isPlayingAmbient = false;
    this.notify();

    try {
      if (this.webAudioElement) {
        this.webAudioElement.pause();
      }
      if (this.ambientPlayer) {
        this.ambientPlayer.pause();
      }
    } catch (e) {
      console.warn('Failed to pause ambient track:', e);
    }
  }

  public async resumeAmbientTrack(): Promise<void> {
    if (this.currentTrackId === 'silent') return;
    this.isPlayingAmbient = true;
    this.notify();

    try {
      if (this.webAudioElement) {
        await this.webAudioElement.play();
        return;
      }
      if (this.ambientPlayer) {
        this.ambientPlayer.play();
        return;
      }
      // If player wasn't initialized, start track
      await this.playAmbientTrack(this.currentTrackId);
    } catch (e) {
      console.warn('Failed to resume ambient track:', e);
    }
  }

  public async stopAmbientTrack(): Promise<void> {
    this.isPlayingAmbient = false;
    await this.stopAmbientPlayerOnly();
    this.notify();
  }

  private async stopAmbientPlayerOnly(): Promise<void> {
    try {
      if (this.webAudioElement) {
        this.webAudioElement.pause();
        this.webAudioElement.currentTime = 0;
        this.webAudioElement = null;
      }
      if (this.ambientPlayer) {
        try {
          this.ambientPlayer.pause();
          if (typeof this.ambientPlayer.remove === 'function') {
            this.ambientPlayer.remove();
          }
        } catch {
          // ignore
        }
        this.ambientPlayer = null;
      }
    } catch {
      // ignore
    }
  }

  // Helper: Play a sound once
  private async playSoundOnce(uri: string): Promise<void> {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).Audio) {
      const audio = new (window as any).Audio(uri);
      audio.volume = this.volume;
      audio.play().catch(() => {});
      return;
    }

    if (this.expoAudioModule?.createAudioPlayer) {
      try {
        const player = this.expoAudioModule.createAudioPlayer(uri, {
          loop: false,
          volume: this.volume,
        });
        if (player) {
          player.volume = this.volume;
          player.play();
        }
      } catch (err) {
        console.warn('ExpoAudio playSoundOnce error:', err);
      }
    }
  }

  // -------------------------------------------------------------
  // Synthesizers (Fast 16kHz mono WAV base64)
  // -------------------------------------------------------------

  private synthesizeTune(tune: ReminderTuneOption): string {
    const sampleRate = 22050;
    switch (tune) {
      case 'Gentle':
        // Soft three-note chime: C5 (523Hz) -> E5 (659Hz) -> G5 (784Hz)
        return createWavBase64(sampleRate, 1.4, (t) => {
          let s = 0;
          if (t >= 0 && t < 0.9) {
            const decay = Math.exp(-4 * t);
            s += Math.sin(2 * Math.PI * 523 * t) * decay * 0.4;
          }
          if (t >= 0.15 && t < 1.1) {
            const dt = t - 0.15;
            const decay = Math.exp(-4 * dt);
            s += Math.sin(2 * Math.PI * 659 * dt) * decay * 0.45;
          }
          if (t >= 0.3) {
            const dt = t - 0.3;
            const decay = Math.exp(-3.5 * dt);
            s += Math.sin(2 * Math.PI * 784 * dt) * decay * 0.5;
          }
          return s;
        });

      case 'Energetic':
        // Upbeat major arpeggio
        return createWavBase64(sampleRate, 1.0, (t) => {
          let s = 0;
          const notes = [1046, 1318, 1568]; // C6, E6, G6
          const step = 0.12;
          notes.forEach((freq, idx) => {
            const start = idx * step;
            if (t >= start) {
              const dt = t - start;
              const decay = Math.exp(-6 * dt);
              s += Math.sin(2 * Math.PI * freq * dt) * decay * 0.4;
            }
          });
          return s;
        });

      case 'Zen':
        // Deep singing bowl gong (140Hz with beating harmonics)
        return createWavBase64(sampleRate, 2.0, (t) => {
          const decay = Math.exp(-1.8 * t);
          const beat = Math.sin(2 * Math.PI * 1.5 * t);
          return (
            (Math.sin(2 * Math.PI * 140 * t) * 0.5 +
              Math.sin(2 * Math.PI * 282 * t) * 0.3 * beat +
              Math.sin(2 * Math.PI * 420 * t) * 0.2) *
            decay
          );
        });

      case 'Default':
      default:
        // Clear pleasant notification bell (880Hz A5 + harmonics)
        return createWavBase64(sampleRate, 1.2, (t) => {
          const decay = Math.exp(-3.8 * t);
          return (
            (Math.sin(2 * Math.PI * 880 * t) * 0.6 +
              Math.sin(2 * Math.PI * 1760 * t) * 0.3 +
              Math.sin(2 * Math.PI * 2640 * t) * 0.1) *
            decay
          );
        });
    }
  }

  private synthesizeVictory(): string {
    const sampleRate = 22050;
    // Triumphant 4-note victory chime (C5 -> E5 -> G5 -> C6)
    return createWavBase64(sampleRate, 2.2, (t) => {
      let s = 0;
      const notes = [
        { f: 523, start: 0, decayRate: 4 },
        { f: 659, start: 0.16, decayRate: 4 },
        { f: 784, start: 0.32, decayRate: 3.5 },
        { f: 1046, start: 0.48, decayRate: 2.2 },
      ];
      notes.forEach(({ f, start, decayRate }) => {
        if (t >= start) {
          const dt = t - start;
          const decay = Math.exp(-decayRate * dt);
          s +=
            (Math.sin(2 * Math.PI * f * dt) * 0.5 +
              Math.sin(2 * Math.PI * f * 2 * dt) * 0.2) *
            decay;
        }
      });
      return s * 0.7;
    });
  }

  // 2b. Synthesize interactive habit tile check (Marimba / Kalimba bell)
  private synthesizeTileTap(freq: number): string {
    const sampleRate = 22050;
    return createWavBase64(sampleRate, 0.45, (t) => {
      const decay = Math.exp(-12 * t);
      const overtoneDecay = Math.exp(-22 * t);
      const clickDecay = Math.exp(-150 * t);

      // Organic mallet attack click
      const click = (Math.random() * 2 - 1) * clickDecay * 0.15;

      // Pure harmonic resonant bell tone
      const tone =
        (Math.sin(2 * Math.PI * freq * t) * 0.6 +
          Math.sin(2 * Math.PI * (freq * 2) * t) * 0.24 * overtoneDecay +
          Math.sin(2 * Math.PI * (freq * 3) * t) * 0.12 * overtoneDecay) *
        decay;

      return (tone + click) * 0.75;
    });
  }

  // 2c. Synthesize grand celebration chord when all habits for the day are checked
  private synthesizeAllHabitsComplete(): string {
    const sampleRate = 22050;
    const notes = [
      { f: 523.25, start: 0, decay: 4 }, // C5
      { f: 659.25, start: 0.11, decay: 4 }, // E5
      { f: 783.99, start: 0.22, decay: 3.5 }, // G5
      { f: 987.77, start: 0.33, decay: 3.5 }, // B5
      { f: 1046.5, start: 0.44, decay: 3 }, // C6
      { f: 1318.5, start: 0.55, decay: 2.5 }, // E6
      { f: 1568.0, start: 0.66, decay: 2 }, // G6
    ];

    return createWavBase64(sampleRate, 2.2, (t) => {
      let s = 0;
      for (const note of notes) {
        if (t >= note.start) {
          const dt = t - note.start;
          const d = Math.exp(-note.decay * dt);
          s +=
            (Math.sin(2 * Math.PI * note.f * dt) * 0.45 +
              Math.sin(2 * Math.PI * note.f * 2 * dt) * 0.18) *
            d;
        }
      }
      // Celestial harmonic shimmer
      const shimmer =
        Math.sin(2 * Math.PI * 2093 * t) *
        Math.sin(2 * Math.PI * 4 * t) *
        0.05 *
        Math.exp(-1.5 * t);
      return (s + shimmer) * 0.65;
    });
  }

  private synthesizeAmbient(trackId: string): string {
    const sampleRate = 16000;
    const duration = 5.0; // 5-second seamless loop

    let lastNoise = 0;
    let filter = 0;
    let brownNoise = 0;
    let campfireWind = 0;
    let crackleDecay = 0;
    let crackleFreq = 3500;

    switch (trackId) {
      case 'binaural_alpha':
        // 10 Hz Alpha wave modulation (Carrier 216Hz + warm pink noise floor)
        return createWavBase64(sampleRate, duration, (t) => {
          const beatMod = 0.5 + 0.5 * Math.sin(2 * Math.PI * 10 * t);
          const carrier =
            Math.sin(2 * Math.PI * 216 * t) * 0.35 +
            Math.sin(2 * Math.PI * 432 * t) * 0.08;
          const white = Math.random() * 2 - 1;
          filter = filter * 0.93 + white * 0.07;
          return carrier * (0.35 + 0.65 * beatMod) + filter * 0.25;
        });

      case 'binaural_gamma':
        // 40 Hz Gamma wave modulation (Carrier 240Hz + sub bass pad for laser focus)
        return createWavBase64(sampleRate, duration, (t) => {
          const gammaMod = 0.5 + 0.5 * Math.sin(2 * Math.PI * 40 * t);
          const sub = Math.sin(2 * Math.PI * 120 * t) * 0.25;
          const carrier =
            Math.sin(2 * Math.PI * 240 * t) * 0.35 +
            Math.sin(2 * Math.PI * 480 * t) * 0.12;
          const white = Math.random() * 2 - 1;
          filter = filter * 0.9 + white * 0.1;
          return (carrier + sub) * (0.4 + 0.6 * gammaMod) * 0.8 + filter * 0.15;
        });

      case 'brownnoise':
        // True Brownian noise: deeply filtered random walk for ADHD & focus
        return createWavBase64(sampleRate, duration, () => {
          const white = Math.random() * 2 - 1;
          brownNoise = (brownNoise + 0.035 * white) / 1.025;
          return brownNoise * 2.8;
        });

      case 'campfire':
        // Cozy campfire: warm low-pass wind rumble + crackling embers
        return createWavBase64(sampleRate, duration, (t) => {
          const white = Math.random() * 2 - 1;
          campfireWind = campfireWind * 0.95 + white * 0.05;
          if (Math.random() > 0.995 && crackleDecay < 0.05) {
            crackleDecay = 1.0;
            crackleFreq = 2600 + Math.random() * 3200;
          }
          let snap = 0;
          if (crackleDecay > 0.01) {
            snap = Math.sin(2 * Math.PI * crackleFreq * t) * crackleDecay * 0.45;
            crackleDecay *= 0.85;
          }
          return campfireWind * 0.5 + snap;
        });
      case 'rain':
        // Rainfall with gentle pitter-patter
        return createWavBase64(sampleRate, duration, (t) => {
          const white = Math.random() * 2 - 1;
          lastNoise = lastNoise * 0.91 + white * 0.09;
          const swell = 0.8 + 0.2 * Math.sin((2 * Math.PI * t) / duration);
          // Periodic light raindrop hits
          const dropHit = Math.random() > 0.996 ? Math.random() * 0.4 : 0;
          return (lastNoise * 0.6 + dropHit) * swell;
        });

      case 'waves':
        // Ocean surf swells
        return createWavBase64(sampleRate, duration, (t) => {
          const white = Math.random() * 2 - 1;
          lastNoise = lastNoise * 0.96 + white * 0.04;
          const waveSwell = Math.pow(Math.sin((Math.PI * t) / duration), 2);
          return lastNoise * (0.15 + 0.85 * waveSwell) * 1.1;
        });

      case 'forest':
        // Gentle woodland wind rustle with soft harmonics
        return createWavBase64(sampleRate, duration, (t) => {
          const white = Math.random() * 2 - 1;
          lastNoise = lastNoise * 0.93 + white * 0.07;
          // Delicate ambient chime harmonic
          const chime =
            Math.sin(2 * Math.PI * 1320 * t) *
            0.05 *
            Math.max(0, Math.sin((Math.PI * t) / 2.5));
          return lastNoise * 0.5 + chime;
        });

      case 'whitenoise':
        // Pure smooth focus pink noise
        return createWavBase64(sampleRate, duration, () => {
          const white = Math.random() * 2 - 1;
          filter = filter * 0.88 + white * 0.12;
          return filter * 0.55;
        });

      case 'zen':
        // Meditative drone (130Hz singing bowl with slow harmonic breathing)
        return createWavBase64(sampleRate, duration, (t) => {
          const breathing = 0.7 + 0.3 * Math.sin((2 * Math.PI * t) / duration);
          return (
            (Math.sin(2 * Math.PI * 130 * t) * 0.4 +
              Math.sin(2 * Math.PI * 260 * t) * 0.25 +
              Math.sin(2 * Math.PI * 392 * t) * 0.15) *
            breathing
          );
        });

      case 'lofi':
      default:
        // Lo-Fi chill chords: progression across 5 seconds (Am7 -> D9 -> Gmaj7)
        return createWavBase64(sampleRate, duration, (t) => {
          const chordTime = t % duration;
          let root = 220; // A3
          let third = 261.63; // C4
          let fifth = 329.63; // E4
          let seventh = 392.0; // G4

          if (chordTime > 2.5) {
            root = 196; // G3
            third = 246.94; // B3
            fifth = 293.66; // D4
            seventh = 369.99; // F#4
          }

          const envelope = 0.6 + 0.4 * Math.sin((Math.PI * (chordTime % 2.5)) / 2.5);
          const piano =
            (Math.sin(2 * Math.PI * root * t) * 0.3 +
              Math.sin(2 * Math.PI * third * t) * 0.25 +
              Math.sin(2 * Math.PI * fifth * t) * 0.2 +
              Math.sin(2 * Math.PI * seventh * t) * 0.15) *
            envelope;

          // Vinyl noise texture
          const vinyl = (Math.random() * 2 - 1) * 0.025;
          return piano * 0.6 + vinyl;
        });
    }
  }
}

export const audioService = new AudioService();
