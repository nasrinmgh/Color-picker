import { useEffect } from "react";

/**
 * Writes the pointer position, normalised to -1…1 on both axes, into CSS
 * custom properties on <html>. Everything that should lean, drift or tilt
 * with the pointer can opt in through those variables.
 */
export default function usePointerParallax(enabled) {
  useEffect(() => {
    const root = document.documentElement;
    if (!enabled) {
      root.style.removeProperty("--mx");
      root.style.removeProperty("--my");
      return undefined;
    }

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!finePointer) return undefined;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;

    const apply = () => {
      frame = 0;
      root.style.setProperty("--mx", currentX.toFixed(4));
      root.style.setProperty("--my", currentY.toFixed(4));
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.09;
      currentY += (targetY - currentY) * 0.09;
      apply();
      if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
        frame = window.requestAnimationFrame(tick);
      } else {
        frame = 0;
      }
    };

    const kick = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const handleMove = (event) => {
      if (event.pointerType === "touch") return;
      targetX = (event.clientX / window.innerWidth) * 2 - 1;
      targetY = (event.clientY / window.innerHeight) * 2 - 1;
      kick();
    };

    const handleLeave = () => {
      targetX = 0;
      targetY = 0;
      kick();
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerdown", handleMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", handleLeave);
    window.addEventListener("blur", handleLeave);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerdown", handleMove);
      document.documentElement.removeEventListener("mouseleave", handleLeave);
      window.removeEventListener("blur", handleLeave);
      root.style.removeProperty("--mx");
      root.style.removeProperty("--my");
    };
  }, [enabled]);
}
