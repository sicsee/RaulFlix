const PREFERENCE_KEY = "raulflix:ui-sounds";

type SoundName = "favorite" | "success";

let audioContext: AudioContext | null = null;

export function getUiSoundsEnabled() {
  return typeof window !== "undefined" && window.localStorage.getItem(PREFERENCE_KEY) === "on";
}

export function setUiSoundsEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PREFERENCE_KEY, enabled ? "on" : "off");
}

export function playUiSound(name: SoundName, force = false) {
  if (typeof window === "undefined" || (!force && !getUiSoundsEnabled())) return;
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) return;

  audioContext ??= new AudioContextConstructor();
  if (audioContext.state === "suspended") void audioContext.resume();

  const now = audioContext.currentTime;
  const notes = name === "success"
    ? [{ frequency: 587.33, at: 0, duration: 0.09 }, { frequency: 783.99, at: 0.075, duration: 0.13 }]
    : [{ frequency: 659.25, at: 0, duration: 0.11 }];

  for (const note of notes) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = now + note.at;
    const end = start + note.duration;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(note.frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(name === "success" ? 0.035 : 0.022, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.01);
  }
}
