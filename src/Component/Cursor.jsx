import React, { useEffect, useRef } from "react";
import useReducedMotion from "../hooks/useReducedMotion";

/**
 * A pigment-drop cursor: the dot chases the pointer, while a slower ink ring
 * trails behind, grows around interactive things and names the action it sees.
 */
export default function Cursor() {
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const labelRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const ring = ringRef.current;
    const dot = dotRef.current;
    const label = labelRef.current;
    if (!ring || !dot || !label) return undefined;

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!finePointer || reducedMotion) return undefined;

    const root = document.documentElement;
    root.classList.add("has-custom-cursor");

    const current = { x: -120, y: -120, dotX: -120, dotY: -120, scale: 1 };
    const target = { x: -120, y: -120 };
    let pressed = false;
    let hasLabel = false;
    let visible = false;
    let moved = false;
    let frame = 0;
    let last = 0;
    let labelTimer = 0;

    const tick = (now) => {
      frame = 0;
      const dt = Math.min(32, Math.max(4, now - (last || now)));
      last = now;

      const ringK = 1 - Math.exp(-dt / 62);
      const dotK = 1 - Math.exp(-dt / 16);
      const scaleTarget = pressed ? 0.8 : hasLabel ? 1 : 0.94;

      current.x += (target.x - current.x) * ringK;
      current.y += (target.y - current.y) * ringK;
      current.dotX += (target.x - current.dotX) * dotK;
      current.dotY += (target.y - current.dotY) * dotK;
      current.scale += (scaleTarget - current.scale) * (1 - Math.exp(-dt / 45));

      ring.style.transform = `translate3d(${current.x.toFixed(2)}px, ${current.y.toFixed(
        2,
      )}px, 0) translate(-50%, -50%) scale(${current.scale.toFixed(3)})`;
      dot.style.transform = `translate3d(${current.dotX.toFixed(2)}px, ${current.dotY.toFixed(
        2,
      )}px, 0) translate(-50%, -50%)`;

      if (
        Math.abs(target.x - current.x) > 0.05 ||
        Math.abs(target.y - current.y) > 0.05 ||
        Math.abs(target.x - current.dotX) > 0.05 ||
        Math.abs(target.y - current.dotY) > 0.05
      ) {
        frame = window.requestAnimationFrame(tick);
      } else {
        last = 0;
      }
    };

    const kick = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const labelFor = (node) => {
      const targetNode =
        node && node.closest ? node.closest("[data-cursor]") : null;
      const next = targetNode ? targetNode.getAttribute("data-cursor") || "" : "";
      if (next === label.textContent && hasLabel === Boolean(next)) return;
      label.textContent = next;
      hasLabel = Boolean(next);
      ring.classList.toggle("is-labeled", hasLabel);
    };

    const readTarget = (event) => labelFor(event.target);

    // The thing under a still pointer can change after a click (a button
    // becoming disabled, for example), so re-check once the dust settles.
    const refreshLabel = () => {
      window.clearTimeout(labelTimer);
      labelTimer = window.setTimeout(() => {
        if (visible) labelFor(document.elementFromPoint(target.x, target.y));
      }, 90);
    };

    const show = () => {
      if (visible) return;
      visible = true;
      ring.classList.add("is-visible");
      dot.classList.add("is-visible");
    };

    const hide = () => {
      if (!visible) return;
      visible = false;
      ring.classList.remove("is-visible");
      dot.classList.remove("is-visible");
    };

    const handleMove = (event) => {
      if (event.pointerType === "touch") return;
      target.x = event.clientX;
      target.y = event.clientY;
      if (!moved) {
        moved = true;
        current.x = target.x;
        current.y = target.y;
        current.dotX = target.x;
        current.dotY = target.y;
        last = 0;
      }
      show();
      readTarget(event);
      kick();
    };

    const handleDown = (event) => {
      if (event.pointerType === "touch") return;
      pressed = true;
      target.x = event.clientX;
      target.y = event.clientY;
      readTarget(event);
      refreshLabel();
      kick();
    };

    const handleUp = (event) => {
      if (event.pointerType === "touch") return;
      pressed = false;
      refreshLabel();
      kick();
    };

    const handleLeave = () => {
      pressed = false;
      hasLabel = false;
      ring.classList.remove("is-labeled");
      hide();
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerdown", handleDown, { passive: true });
    window.addEventListener("pointerup", handleUp, { passive: true });
    window.addEventListener("pointercancel", handleUp, { passive: true });
    document.documentElement.addEventListener("mouseleave", handleLeave);
    window.addEventListener("blur", handleLeave);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(labelTimer);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
      document.documentElement.removeEventListener("mouseleave", handleLeave);
      window.removeEventListener("blur", handleLeave);
      root.classList.remove("has-custom-cursor");
    };
  }, [reducedMotion]);

  return (
    <>
      <div className="cursor-ring" ref={ringRef} aria-hidden="true">
        <span className="cursor-label" ref={labelRef} />
      </div>
      <div className="cursor-dot" ref={dotRef} aria-hidden="true" />
    </>
  );
}
