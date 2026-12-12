import { DEMO_CLASSMATES } from '../data/visionLabs';

interface VoiceChannel {
  id: string;
  panner: PannerNode;
  cadenceGain: GainNode;
  oscPrimary: OscillatorNode;
  oscHarmonic: OscillatorNode;
  phaseOffset: number;
  cadenceRate: number;
}

/**
 * Pure helper matching the 3D audio rolloff curve so HUD loudness meters stay
 * synchronized with real Web Audio PannerNode distance attenuation.
 */
export function computePerceivedVoiceLevel(distanceMeters: number): number {
  const refDistance = 1.5;
  const rolloff = 1.45;
  const clampedDist = Math.max(refDistance, distanceMeters);
  const raw = refDistance / (refDistance + rolloff * (clampedDist - refDistance));
  return Math.max(0.04, Math.min(1, raw));
}

/**
 * Click-Gated Web Audio API Spatial Voice Distance Engine (Stage 6)
 * ------------------------------------------------------------------
 * Never auto-plays sound on load. Initializes and resumes AudioContext strictly
 * from a direct user button click, positions each demo classmate with HRTF
 * 3D panning, and updates listener head orientation as you walk and look.
 */
export class SpatialVoiceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private channels: VoiceChannel[] = [];
  private running = false;

  public isRunning(): boolean {
    return this.running;
  }

  /** Must be called inside a user click gesture */
  public async enable(): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.buildVoiceGraph(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.42, now, 0.08);
    }

    this.running = true;
    return true;
  }

  public disable(): void {
    this.running = false;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0, now, 0.06);
    }
  }

  public dispose(): void {
    this.running = false;
    for (const ch of this.channels) {
      try {
        ch.oscPrimary.stop();
        ch.oscHarmonic.stop();
        ch.oscPrimary.disconnect();
        ch.oscHarmonic.disconnect();
        ch.cadenceGain.disconnect();
        ch.panner.disconnect();
      } catch {
        // Ignore already-stopped nodes during unmount
      }
    }
    this.channels = [];

    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.masterGain = null;
    }

    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private buildVoiceGraph(ctx: AudioContext): void {
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.masterGain = master;

    this.channels = DEMO_CLASSMATES.map((peer, idx) => {
      const panner = ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 1.5;
      panner.maxDistance = 16;
      panner.rolloffFactor = 1.45;
      panner.positionX.value = peer.position[0];
      panner.positionY.value = 1.48;
      panner.positionZ.value = peer.position[2];

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640 + idx * 90;
      filter.Q.value = 1.4;

      const cadenceGain = ctx.createGain();
      cadenceGain.gain.value = 0.16;

      // Soft warm harmonic voice synthesis (two gentle oscillators)
      const oscPrimary = ctx.createOscillator();
      oscPrimary.type = 'triangle';
      oscPrimary.frequency.value = peer.baseFrequencyHz;

      const oscHarmonic = ctx.createOscillator();
      oscHarmonic.type = 'sine';
      oscHarmonic.frequency.value = peer.baseFrequencyHz * 1.498;

      const harmonicMix = ctx.createGain();
      harmonicMix.gain.value = 0.28;

      oscPrimary.connect(filter);
      oscHarmonic.connect(harmonicMix);
      harmonicMix.connect(filter);

      filter.connect(cadenceGain);
      cadenceGain.connect(panner);
      panner.connect(master);

      oscPrimary.start();
      oscHarmonic.start();

      return {
        id: peer.id,
        panner,
        cadenceGain,
        oscPrimary,
        oscHarmonic,
        phaseOffset: idx * 2.15,
        cadenceRate: 1.45 + idx * 0.28,
      };
    });
  }

  /**
   * Syncs Web Audio listener position and look orientation with the 3D camera,
   * and gently shapes each classmate's conversational cadence.
   */
  public updateListener(
    posX: number,
    posY: number,
    posZ: number,
    yaw: number,
    pitch: number,
    elapsedSeconds: number
  ): void {
    if (!this.running || !this.ctx) return;

    const listener = this.ctx.listener;
    const cosPitch = Math.cos(pitch);
    const fx = -Math.sin(yaw) * cosPitch;
    const fy = Math.sin(pitch);
    const fz = -Math.cos(yaw) * cosPitch;

    if ('positionX' in listener && listener.positionX) {
      listener.positionX.value = posX;
      listener.positionY.value = posY;
      listener.positionZ.value = posZ;
      listener.forwardX.value = fx;
      listener.forwardY.value = fy;
      listener.forwardZ.value = fz;
      listener.upX.value = 0;
      listener.upY.value = 1;
      listener.upZ.value = 0;
    } else if (typeof (listener as AudioListener).setPosition === 'function') {
      listener.setPosition(posX, posY, posZ);
      listener.setOrientation(fx, fy, fz, 0, 1, 0);
    }

    // Gentle staggered speaking cadence per classmate so voices sound natural
    const now = this.ctx.currentTime;
    for (let i = 0; i < this.channels.length; i++) {
      const ch = this.channels[i];
      const waveA = Math.sin(elapsedSeconds * ch.cadenceRate + ch.phaseOffset);
      const waveB = Math.sin(elapsedSeconds * (ch.cadenceRate * 2.7) + ch.phaseOffset * 0.5);
      const syllable = Math.max(0, waveA * 0.5 + waveB * 0.25 + 0.35);
      ch.cadenceGain.gain.setTargetAtTime(0.06 + syllable * 0.26, now, 0.06);
    }
  }
}
