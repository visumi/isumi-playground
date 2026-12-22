import { WritableSignal } from "@angular/core";

/** Leva o sinal do valor atual até o alvo com ease-out; devolve o cancelamento. */
export function tween(shown: WritableSignal<number>, target: number, duration: number, power: number): () => void {
  const from = shown();
  if (from === target || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    shown.set(target);
    return () => {};
  }

  const start = performance.now();
  let frame = 0;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    shown.set(t < 1 ? from + (target - from) * (1 - Math.pow(1 - t, power)) : target);
    if (t < 1) {
      frame = requestAnimationFrame(step);
    }
  };
  frame = requestAnimationFrame(step);

  return () => cancelAnimationFrame(frame);
}
