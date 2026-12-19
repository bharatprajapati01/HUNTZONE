// Sound and vibration preferences, stored on this device only.
const KEY = 'huntzone.settings';
const DEFAULTS = { sound: true, vibration: true };

export function getSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULTS;
  }
}

export function saveSettings(next) {
  localStorage.setItem(KEY, JSON.stringify({ ...getSettings(), ...next }));
}

export function vibrate(pattern) {
  if (getSettings().vibration && 'vibrate' in navigator) navigator.vibrate(pattern);
}

let audio = null;
export function beep(freq = 880, ms = 120) {
  if (!getSettings().sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.05;
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + ms / 1000);
  } catch {
    // Audio is optional; ignore if the browser blocks it.
  }
}
