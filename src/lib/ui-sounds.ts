const PREFERENCE_KEY = "raulflix:ui-sounds";

type SoundName = "favorite" | "success";

let audioContext: AudioContext | null = null;
let memoryPreference: boolean | null = null;

export function getUiSoundsEnabled() {
  if (typeof window === "undefined") return false;
  try {
    const stored = window.localStorage.getItem(PREFERENCE_KEY);
    if (stored !== null) return stored === "on";
  } catch {
    // Keep the toggle usable in mobile/private contexts where storage is blocked.
  }
  return memoryPreference ?? false;
}

export function setUiSoundsEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  memoryPreference = enabled;
  try {
    window.localStorage.setItem(PREFERENCE_KEY, enabled ? "on" : "off");
  } catch {
    // The in-memory value remains active for this session.
  }
}

export function playUiSound(name: SoundName, force = false) {
  if (typeof window === "undefined" || (!force && !getUiSoundsEnabled())) return;
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) return;

  audioContext ??= new AudioContextConstructor();
  if (audioContext.state === "suspended") void audioContext.resume();

  const context = audioContext;
  const play = () => {
    const now = context.currentTime;
    const notes = name === "success"
      ? [{ frequency: 587.33, at: 0, duration: 0.09 }, { frequency: 783.99, at: 0.075, duration: 0.13 }]
      : [{ frequency: 659.25, at: 0, duration: 0.11 }];

    for (const note of notes) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = now + note.at;
      const end = start + note.duration;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(note.frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(name === "success" ? 0.035 : 0.022, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(end + 0.01);
    }
  };

  if (context.state === "suspended") {
    // Schedule only after resume resolves; mobile Safari drops nodes queued while suspended.
    void context.resume().then(play).catch(() => undefined);
  } else {
    play();
  }
}
