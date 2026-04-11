// Chrome Speech Synthesis Bug Fix
export const initSpeechSynthesis = () => {
  if (typeof window === "undefined") return;

  // This is a known Chrome bug workaround
  const utterance = new SpeechSynthesisUtterance("");
  utterance.volume = 0;
  utterance.rate = 1;

  // Force loading of voices
  window.speechSynthesis.getVoices();

  // Speak a silent utterance to "warm up" speech synthesis
  window.speechSynthesis.speak(utterance);

  // Cancel it immediately
  setTimeout(() => {
    window.speechSynthesis.cancel();
  }, 100);
};
