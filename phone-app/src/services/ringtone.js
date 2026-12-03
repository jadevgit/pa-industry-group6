// Plays the ringing sound during a call.
// Uses public/sounds/ringtone.mp3 if it exists, otherwise a normal UK
// "ring ring" tone made in the browser.
export const startRinging = () => {
  let stopped = false;
  let audio = null;
  let ctx = null;
  let timer = null;
  let usingFallback = false;

  const ukRing = () => {
    if (stopped || usingFallback) return;
    usingFallback = true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      [400, 450].forEach((freq) => {
        const osc = ctx.createOscillator();
        osc.frequency.value = freq;
        osc.connect(gain);
        osc.start();
      });
      // UK ring pattern: 0.4s on, 0.2s off, 0.4s on, 2s off
      const cycle = () => {
        const t = ctx.currentTime;
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.setValueAtTime(0, t + 0.4);
        gain.gain.setValueAtTime(0.12, t + 0.6);
        gain.gain.setValueAtTime(0, t + 1.0);
      };
      cycle();
      timer = setInterval(cycle, 3000);
    } catch {
      /* no sound available */
    }
  };

  try {
    audio = new Audio(`${process.env.PUBLIC_URL || ""}/sounds/ringtone.mp3`);
    audio.loop = true;
    audio.addEventListener("error", ukRing);
    audio.play().catch(ukRing);
  } catch {
    ukRing();
  }

  return () => {
    stopped = true;
    if (audio) {
      audio.pause();
      audio.removeEventListener("error", ukRing);
      audio = null;
    }
    if (timer) clearInterval(timer);
    if (ctx) ctx.close().catch(() => {});
  };
};
