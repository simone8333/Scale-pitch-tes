export class AudioEngine {
  private ctx: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private isRunning: boolean = false;

  constructor() {
    // Lazy initialization handled in start
  }

  private init() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
  }

  public async startEngine() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  public startTone(frequency: number, type: OscillatorType = 'sine') {
    if (!this.ctx) this.init();
    if (!this.ctx) return;

    // Clean up previous if exists
    this.stopTone();

    this.oscillator = this.ctx.createOscillator();
    this.gainNode = this.ctx.createGain();

    this.oscillator.type = type;
    this.oscillator.frequency.setValueAtTime(frequency, this.ctx.currentTime);

    // Envelope
    this.gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
    this.gainNode.gain.linearRampToValueAtTime(0.3, this.ctx.currentTime + 0.05);

    this.oscillator.connect(this.gainNode);
    this.gainNode.connect(this.ctx.destination);
    
    this.oscillator.start();
    this.isRunning = true;
  }

  public triggerTone(frequency: number, duration: number = 0.6, type: OscillatorType = 'sine') {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    
    // Resume if needed
    if (this.ctx.state === 'suspended') {
        this.ctx.resume();
    }

    // Stop continuous tone if running
    if (this.isRunning) {
        this.stopTone();
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);

    const now = this.ctx.currentTime;
    
    // ADSR-ish
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.05);
    gain.gain.setValueAtTime(0.3, now + duration - 0.1);
    gain.gain.linearRampToValueAtTime(0, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(now + duration + 0.1);
  }

  public setFrequency(frequency: number) {
    if (this.oscillator && this.ctx) {
      // Use setTargetAtTime for smooth portamento/slide
      // Time constant of 0.01s is fast but smooth
      this.oscillator.frequency.setTargetAtTime(frequency, this.ctx.currentTime, 0.015);
    }
  }

  public stopTone() {
    if (this.oscillator && this.gainNode && this.ctx) {
      // Quick fade out to avoid click
      const now = this.ctx.currentTime;
      this.gainNode.gain.cancelScheduledValues(now);
      this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
      this.gainNode.gain.linearRampToValueAtTime(0, now + 0.05);

      const osc = this.oscillator;
      setTimeout(() => {
        try {
          osc.stop();
          osc.disconnect();
        } catch (e) {
          // Ignore if already stopped
        }
      }, 60);

      this.oscillator = null;
      this.gainNode = null;
      this.isRunning = false;
    }
  }
}

// Singleton instances for the bars
export const continuousAudio = new AudioEngine();
export const quantizedAudio = new AudioEngine();
export const editorAudio = new AudioEngine();