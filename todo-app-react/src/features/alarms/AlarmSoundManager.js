/**
 * PWA-Hardened Alarm & Focus Sound Engine
 * Uses BOTH HTML5 Looping WAV <audio> (reliable loud mobile/PWA media channel)
 * AND Web Audio API fallback + WakeLock + OS MediaSession + SW Notifications.
 */

function createRingtoneWavUrl(freq = 880, secondFreq = 1100) {
  const sampleRate = 22050;
  const durationSec = 1.2;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    // Double pulse chime: ring-ring ... pause
    const active = (t < 0.28) || (t > 0.38 && t < 0.68);
    const envelope = active ? Math.min(1, Math.sin(Math.PI * ((t % 0.34) / 0.34))) : 0;
    const tone =
      0.6 * Math.sin(2 * Math.PI * freq * t) +
      0.4 * Math.sin(2 * Math.PI * secondFreq * t);
    const sample = Math.max(-1, Math.min(1, tone * envelope * 0.85));
    view.setInt16(44 + i * 2, sample * 32767, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

export class AlarmSoundManager {
  constructor() {
    this.audioContext = null;
    this.audioEl = null;
    this.wavUrl = null;
    this.isPlaying = false;
    this.beepInterval = null;
    this.vibrateInterval = null;
    this.wakeLock = null;
    this.volume = 0.85;
    this.soundType = 'classic';

    this.soundPatterns = {
      classic: { freq1: 880, freq2: 1174, duration: 500, interval: 900 },
      urgent: { freq1: 1046, freq2: 1396, duration: 350, interval: 600 },
      gentle: { freq1: 523, freq2: 659, duration: 700, interval: 1300 },
      beep: { freq1: 880, freq2: 880, duration: 250, interval: 600 },
      siren: { freq1: 780, freq2: 1240, duration: 900, interval: 1000 },
      bell: { freq1: 987, freq2: 1480, duration: 1000, interval: 1500 }
    };
  }

  unlockAudio() {
    try {
      if (!this.audioContext) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.audioContext = new AC();
      }
      if (this.audioContext && this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }
      if (!this.audioEl) {
        const pat = this.soundPatterns[this.soundType] || this.soundPatterns.classic;
        this.wavUrl = createRingtoneWavUrl(pat.freq1, pat.freq2);
        this.audioEl = new Audio(this.wavUrl);
        this.audioEl.loop = true;
        this.audioEl.volume = this.volume;
      }
    } catch (e) {
      console.warn('Audio unlock note:', e);
    }
  }

  async requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !this.wakeLock) {
        this.wakeLock = await navigator.wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
        });
      }
    } catch {}
  }

  releaseWakeLock() {
    if (this.wakeLock) {
      try { this.wakeLock.release(); } catch {}
      this.wakeLock = null;
    }
  }

  async showPWANotification(title, body) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const options = {
        body,
        icon: '/pwa-192x192.png',
        badge: '/favicon.svg',
        vibrate: [500, 200, 500, 200, 500],
        requireInteraction: true,
        renotify: true,
        tag: 'life-alarm-alert',
        silent: false
      };

      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) {
          await reg.showNotification(title, options);
          return;
        }
      }
      new Notification(title, options);
    } catch (e) {
      console.warn('Notification display error:', e);
    }
  }

  async startAlarm(soundType = 'classic', volume = 0.85, title = 'LIFE Alarm') {
    this.soundType = soundType;
    this.volume = volume;
    this.isPlaying = true;
    this.unlockAudio();
    this.requestWakeLock();

    const pat = this.soundPatterns[soundType] || this.soundPatterns.classic;

    // 1. HTML5 Media Audio (loud speaker playback on Android/iOS PWAs)
    try {
      if (this.wavUrl) URL.revokeObjectURL(this.wavUrl);
      this.wavUrl = createRingtoneWavUrl(pat.freq1, pat.freq2);
      if (!this.audioEl) {
        this.audioEl = new Audio(this.wavUrl);
        this.audioEl.loop = true;
      } else {
        this.audioEl.src = this.wavUrl;
      }
      this.audioEl.volume = Math.max(0.1, Math.min(1, volume));
      await this.audioEl.play();

      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist: 'LIFE Focus & Alarms'
        });
      }
    } catch {
      // Fallback to Web Audio loop below if HTML5 play rejected
    }

    // 2. Web Audio Oscillator backup
    this.playAlarmPattern();

    // 3. Phone vibration loop
    if ('vibrate' in navigator) {
      navigator.vibrate([500, 250, 500]);
      if (this.vibrateInterval) clearInterval(this.vibrateInterval);
      this.vibrateInterval = setInterval(() => {
        if (this.isPlaying) navigator.vibrate([500, 250, 500]);
      }, 1500);
    }
  }

  playAlarmPattern() {
    if (!this.isPlaying || !this.audioContext) return;
    const pat = this.soundPatterns[this.soundType] || this.soundPatterns.classic;
    this.playTone(pat.freq1, pat.duration);
    this.beepInterval = setTimeout(() => this.playAlarmPattern(), pat.interval);
  }

  playTone(frequency, duration) {
    if (!this.audioContext) return;
    try {
      if (this.audioContext.state === 'suspended') this.audioContext.resume();
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      osc.connect(gain);
      gain.connect(this.audioContext.destination);
      osc.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
      osc.type = 'triangle';
      const now = this.audioContext.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(this.volume * 0.5, now + 0.05);
      gain.gain.linearRampToValueAtTime(0, now + duration / 1000);
      osc.start(now);
      osc.stop(now + duration / 1000);
    } catch {}
  }

  testSound(soundType = 'classic', volume = 0.85) {
    this.unlockAudio();
    const pat = this.soundPatterns[soundType] || this.soundPatterns.classic;
    this.volume = volume;
    this.playTone(pat.freq1, 300);
    setTimeout(() => this.playTone(pat.freq2, 300), 180);
  }

  stopAlarm() {
    this.isPlaying = false;
    this.releaseWakeLock();

    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {}
    }

    if (this.beepInterval) {
      clearTimeout(this.beepInterval);
      this.beepInterval = null;
    }

    if (this.vibrateInterval) {
      clearInterval(this.vibrateInterval);
      this.vibrateInterval = null;
    }

    if ('vibrate' in navigator) {
      navigator.vibrate(0);
    }
  }

  getSoundTypes() {
    return Object.keys(this.soundPatterns);
  }

  playTestSound(soundType = 'classic', durationMs = 1200) {
    this.unlockAudio();
    this.soundType = soundType;
    const pat = this.soundPatterns[soundType] || this.soundPatterns.classic;
    try {
      if (this.wavUrl) URL.revokeObjectURL(this.wavUrl);
      this.wavUrl = createRingtoneWavUrl(pat.freq1, pat.freq2);
      const testAudio = new Audio(this.wavUrl);
      testAudio.volume = this.volume;
      testAudio.play().catch(() => {});
      setTimeout(() => {
        try { testAudio.pause(); } catch {}
      }, durationMs);
    } catch {}
    this.playTone(pat.freq1, 300);
    setTimeout(() => this.playTone(pat.freq2, 300), 220);
  }

  startVibratingAlarm() {
    if ('vibrate' in navigator) {
      navigator.vibrate([500, 250, 500]);
    }
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.audioEl) this.audioEl.volume = this.volume;
  }

  setSoundType(soundType) {
    this.soundType = soundType;
  }

  playNotificationSound() {
    this.testSound('gentle', 0.5);
  }
}

export default new AlarmSoundManager();
