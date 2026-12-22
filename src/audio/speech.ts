/** Says a short line with a voice that lives on the device, so no words ever leave it. Without one it stays quiet. */
export function say(line: string): void {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const voices = synth.getVoices().filter((v) => v.localService && v.lang.startsWith('en'));
    const voice = voices.find((v) => /samantha|karen|moira|google us/i.test(v.name)) ?? voices.find((v) => v.default) ?? voices[0];
    if (!voice) return;
    const words = new SpeechSynthesisUtterance(line);
    words.voice = voice;
    words.lang = voice.lang;
    words.rate = 0.95;
    words.pitch = 1.2;
    synth.cancel();
    synth.speak(words);
  } catch {
    // The game is clear without speech.
  }
}

export function hush(): void {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // Nothing was being said.
  }
}

/** Browsers load the list of voices the first time it is asked for. */
export function warmVoices(): void {
  try {
    window.speechSynthesis?.getVoices();
  } catch {
    // No speech here.
  }
}
