/**
 * Крошечный синтезатор на WebAudio: мурлыканье, «мяу», «ням», чимс звёздочек.
 * Никаких mp3 и внешних файлов; звук создаётся только после жеста пользователя.
 */
export class CatAudio {
  constructor(enabled = true) {
    this.enabled = Boolean(enabled);
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
  }

  _unlock() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        this.master = null;
        return null;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  // Single note triggered by a tap on a physical key.
  key(semitone) {
    const ctx=this._unlock();
    if(!ctx)return;
    const t=ctx.currentTime,frequency=261.6256*2**(semitone/12);
    for(const n of [1,2,3]){
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.frequency.value=frequency*n;
      gain.gain.setValueAtTime(.0001,t);
      gain.gain.linearRampToValueAtTime(.17/(n*n),t+.009);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.78/n);
      osc.connect(gain);gain.connect(this.master);osc.start(t);osc.stop(t+.8/n);
    }
  }

  applause(){
    const ctx=this._unlock();if(!ctx)return;
    for(let i=0;i<18;i++){
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain();
      const t=ctx.currentTime+.072*i+Math.random()*.054;
      s.buffer=this._noise(ctx);f.type='bandpass';f.frequency.value=880+Math.random()*800;
      v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.24,t+.005);
      v.gain.exponentialRampToValueAtTime(.0001,t+.11);
      s.connect(f).connect(v).connect(this.master);s.start(t);s.stop(t+.12)
    }
  }

  _noise(ctx) {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    return buffer;
  }

  atmosphere(dt,walk,out,weather,night){
    if(!this.enabled||document.hidden)return;
    this.step=(this.step||0)-dt;this.breeze=(this.breeze||0)-dt;this.bird=(this.bird||0)-dt;
    const ctx=this.ctx;
    if(!ctx||ctx.state!=='running')return;
    const t=ctx.currentTime;
    const noise=(hz,length,level)=>{
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain();
      s.buffer=this._noise(ctx);f.type='lowpass';f.frequency.value=hz;
      v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(level,t+length*.26);
      v.gain.exponentialRampToValueAtTime(.0001,t+length);
      s.connect(f).connect(v).connect(this.master);s.start(t);s.stop(t+length);
    };
    if(walk&&this.step<=0){noise(out?950:480,.14,.26);this.step=.28}
    if(!out)return;
    if(this.breeze<=0){
      const rain=weather==='rain';
      noise(rain?4800:1800,rain?.78:1.45,rain?.055:.035);
      this.breeze=rain?.19:1.2+Math.random()*2;
    }
    if(!night&&weather==='clear'&&this.bird<=0){
      this.bird=5+Math.random()*9;
      for(let i=0;i<2;i++){
        const s=ctx.createOscillator(),v=ctx.createGain(),p=t+i*.18;
        s.frequency.setValueAtTime(2300+i*210,p);s.frequency.exponentialRampToValueAtTime(3550,p+.08);
        s.frequency.exponentialRampToValueAtTime(2100,p+.14);
        v.gain.setValueAtTime(0,p);v.gain.linearRampToValueAtTime(.032,p+.04);v.gain.linearRampToValueAtTime(0,p+.15);
        s.connect(v).connect(this.master);s.start(p);s.stop(p+.16);
      }
    }
  }


  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.ctx) return;
    if (this.enabled) this.ctx.resume().catch(() => {});
    else this.ctx.suspend().catch(() => {});
  }

  /** Мурлыканье: низкий рокот с амплитудной модуляцией + короткое «мррр» в начале. */
  purr() {
    const ctx = this._unlock();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.02;
    const dur = 1.15;

    const src = ctx.createBufferSource();
    src.buffer = this._noise(ctx);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 240;
    lowpass.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.085, t0 + 0.12);
    gain.gain.setValueAtTime(0.085, t0 + dur - 0.22);
    gain.gain.linearRampToValueAtTime(0.0001, t0 + dur);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(25, t0);
    lfo.frequency.linearRampToValueAtTime(21, t0 + dur);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.05;
    lfo.connect(lfoDepth);
    lfoDepth.connect(gain.gain);

    src.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
    lfo.start(t0);
    lfo.stop(t0 + dur + 0.05);

    // Короткое «мрр» для узнаваемости.
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(390, t0);
    osc.frequency.exponentialRampToValueAtTime(560, t0 + 0.1);
    osc.frequency.exponentialRampToValueAtTime(430, t0 + 0.26);
    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, t0);
    oGain.gain.linearRampToValueAtTime(0.07, t0 + 0.05);
    oGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
    const lp2 = ctx.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = 1400;
    osc.connect(lp2);
    lp2.connect(oGain);
    oGain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.34);
  }

  /** Ласковое «мяу» (зовёт котёнок). */
  meow() {
    const ctx = this._unlock();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.02;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.11, t0 + 0.06);
    gain.gain.setValueAtTime(0.1, t0 + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.46);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, t0);
    filter.frequency.linearRampToValueAtTime(1500, t0 + 0.14);
    filter.frequency.linearRampToValueAtTime(800, t0 + 0.42);
    filter.Q.value = 1.1;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(540, t0);
    osc.frequency.exponentialRampToValueAtTime(880, t0 + 0.12);
    osc.frequency.exponentialRampToValueAtTime(540, t0 + 0.42);

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(540, t0);
    sub.frequency.exponentialRampToValueAtTime(880, t0 + 0.12);
    sub.frequency.exponentialRampToValueAtTime(540, t0 + 0.42);
    const subGain = ctx.createGain();
    subGain.gain.value = 0.5;

    osc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    sub.start(t0);
    osc.stop(t0 + 0.5);
    sub.stop(t0 + 0.5);
  }

  /** «Ням-ням»: серия мягких хрустящих щелчков. */
  chomp(duration = 1.3) {
    const ctx = this._unlock();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.04;
    const count = Math.max(3, Math.floor(duration / 0.18));
    for (let i = 0; i < count; i += 1) {
      const start = t0 + i * 0.18 + (i % 2) * 0.025;
      const src = ctx.createBufferSource();
      src.buffer = this._noise(ctx);
      src.playbackRate.value = 1.1 + (i % 3) * 0.15;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 650 + (i % 2) * 220;
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(start, (i * 0.11) % 0.8, 0.1);
    }
  }

  /** Короткий «поп»/«буль» для полёта еды и переодевания. */
  pop(pitch = 520) {
    const ctx = this._unlock();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, t0);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.65, t0 + 0.09);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.25, t0 + 0.16);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.085, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.24);
  }

  /** Короткий «дзинь» бубенчика на удочке. */
  squeak(pitch = 900) {
    const ctx = this._unlock();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    [1, 1.5].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch * mult, t0);
      osc.frequency.exponentialRampToValueAtTime(pitch * mult * 1.18, t0 + 0.07);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(i ? 0.032 : 0.055, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22 + i * 0.05);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0 + i * 0.02);
      osc.stop(t0 + 0.32);
    });
  }

  /** Мягкий «бум» упавшего предмета. */
  thud() {
    const ctx = this._unlock();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, t0);
    osc.frequency.exponentialRampToValueAtTime(62, t0 + 0.16);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.11, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.26);

    const src = ctx.createBufferSource();
    src.buffer = this._noise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, t0);
    noiseGain.gain.linearRampToValueAtTime(0.07, t0 + 0.012);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
    src.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.master);
    src.start(t0, 0.1, 0.16);
  }

  /** Тёплый чимс из трёх нот — награда звёздочками. */
  chime(high = false) {
    const ctx = this._unlock();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.02;
    const notes = high ? [1046.5, 1318.5, 1568] : [880, 1108.7, 1318.5];
    notes.forEach((freq, i) => {
      const start = t0 + i * 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const over = ctx.createOscillator();
      over.type = 'triangle';
      over.frequency.value = freq * 2;
      const overGain = ctx.createGain();
      overGain.gain.value = 0.12;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(gain);
      over.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.master);
      osc.start(start);
      over.start(start);
      osc.stop(start + 0.46);
      over.stop(start + 0.46);
    });
  }
}
