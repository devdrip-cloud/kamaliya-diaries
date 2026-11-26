"use client";

/**
 * Sound engine built on WebAudio — no external audio files needed.
 * Gentle, synthesized effects: page turns, paper, chimes and an ambient pad.
 * Audio only starts after an explicit user gesture (never autoplays).
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientNodes: { osc: OscillatorNode[]; gain: GainNode } | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  effectsEnabled = true;
  musicEnabled = false;

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      this.master.connect(this.ctx.destination);
      // pre-render a soft noise buffer
      const len = this.ctx.sampleRate * 1.2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  setVolume(v: number) {
    const ctx = this.ensure();
    if (ctx && this.master) this.master.gain.linearRampToValueAtTime(v, ctx.currentTime + 0.1);
  }

  /** Soft paper swoosh for page turns. */
  pageTurn() {
    if (!this.effectsEnabled) return;
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer || !this.master) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.28);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    src.stop(ctx.currentTime + 0.5);
  }

  /** Gentle two-note chime. */
  chime() {
    if (!this.effectsEnabled) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.18, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(gain).connect(this.master!);
      osc.start(t);
      osc.stop(t + 1);
    });
  }

  /** Short paper crinkle for envelope opening. */
  crinkle() {
    if (!this.effectsEnabled) return;
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer || !this.master) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    src.connect(gain).connect(this.master);
    src.start();
    src.stop(ctx.currentTime + 0.3);
  }

  /** Soft generative ambient pad (lullaby-ish, slow). */
  setAmbient(on: boolean) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    if (on && !this.ambientNodes) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 2.5);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 900;
      const freqs = [261.63, 329.63, 392.0, 523.25]; // C major arpeggio bed
      const osc = freqs.map((f, i) => {
        const o = ctx.createOscillator();
        o.type = i % 2 ? "sine" : "triangle";
        o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004);
        // slow LFO shimmer
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.05 + i * 0.03;
        lfoGain.gain.value = 0.02;
        lfo.connect(lfoGain).connect(gain);
        lfo.start();
        o.connect(filter);
        o.start();
        return o;
      });
      filter.connect(gain).connect(this.master);
      this.ambientNodes = { osc, gain };
    } else if (!on && this.ambientNodes) {
      const { osc, gain } = this.ambientNodes;
      gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      setTimeout(() => {
        osc.forEach((o) => {
          try { o.stop(); } catch { /* already stopped */ }
        });
      }, 1500);
      this.ambientNodes = null;
    }
  }
}

export const sound = new SoundEngine();
