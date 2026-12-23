import React, { useEffect, useRef } from "react";
import useReducedMotion from "../hooks/useReducedMotion";

const VIEW_W = 1200;
const VIEW_H = 64;
const THREADS = 8;
const BASE_Y = Array.from({ length: THREADS }, (_, i) => 8 + i * 7);
const REST_Y = Array.from(
  { length: THREADS },
  (_, i) => Math.sin(i * 1.35 + 0.5) * 4.2,
);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Eight warp threads woven from the current palette. Move the pointer close
 * to the band and the strands bow towards it like plucked string.
 */
export default function LoomThreads() {
  const bandRef = useRef(null);
  const pathRefs = useRef([]);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const paths = pathRefs.current.slice(0, THREADS);
    const band = bandRef.current;
    if (!band || paths.length < THREADS) return undefined;

    const draw = (cx, controlYs) => {
      paths.forEach((path, i) => {
        const base = BASE_Y[i];
        const ctrl = controlYs[i];
        path.setAttribute(
          "d",
          `M 0 ${base} C ${(cx * 0.3).toFixed(2)} ${ctrl.toFixed(
            2,
          )}, ${(cx * 0.7).toFixed(2)} ${ctrl.toFixed(2)}, ${VIEW_W} ${base}`,
        );
      });
    };

    const restControls = BASE_Y.map((base, i) => base + REST_Y[i]);

    if (reducedMotion) {
      draw(VIEW_W / 2, restControls);
      return undefined;
    }

    const current = { cx: VIEW_W / 2, ys: restControls.slice() };
    const pointer = { x: -9999, y: -9999, inside: false };
    let frame = 0;
    let last = 0;

    const targetFor = () => {
      if (!pointer.inside) {
        return {
          cx: VIEW_W / 2,
          ys: restControls,
          active: false,
        };
      }

      const rect = band.getBoundingClientRect();
      const localX = clamp((pointer.x - rect.left) / rect.width, 0, 1) * VIEW_W;
      const localY = ((pointer.y - rect.top) / rect.height) * VIEW_H;
      const outsideY = Math.max(0, Math.abs(pointer.y - (rect.top + rect.height / 2)) - rect.height / 2);
      const pull = Math.exp(-Math.pow(outsideY / 95, 2));

      if (pull < 0.04) {
        return { cx: VIEW_W / 2, ys: restControls, active: false };
      }

      const ys = BASE_Y.map(
        (base, i) =>
          base +
          REST_Y[i] * (1 - pull) +
          ((localY - base) * pull * 0.82 + REST_Y[i] * 0.2 * (1 - pull)),
      );
      return { cx: localX, ys, active: true };
    };

    const tick = (now) => {
      frame = 0;
      const dt = Math.min(32, Math.max(4, now - (last || now)));
      last = now;
      const target = targetFor();
      const k = 1 - Math.exp(-dt / 85);

      current.cx += (target.cx - current.cx) * k;
      let moving = Math.abs(target.cx - current.cx) > 0.15;

      for (let i = 0; i < THREADS; i += 1) {
        current.ys[i] += (target.ys[i] - current.ys[i]) * k;
        if (Math.abs(target.ys[i] - current.ys[i]) > 0.02) moving = true;
      }

      draw(current.cx, current.ys);

      if (moving || target.active) {
        frame = window.requestAnimationFrame(tick);
      } else {
        last = 0;
      }
    };

    const kick = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const handleMove = (event) => {
      if (event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.inside = true;
      kick();
    };

    const handleLeave = () => {
      pointer.inside = false;
      kick();
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerdown", handleMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", handleLeave);
    window.addEventListener("blur", handleLeave);

    draw(current.cx, current.ys);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerdown", handleMove);
      document.documentElement.removeEventListener("mouseleave", handleLeave);
      window.removeEventListener("blur", handleLeave);
    };
  }, [reducedMotion]);

  return (
    <div className="loom" ref={bandRef} aria-hidden="true">
      <div className="loom-label">
        <span className="loom-label-main">The loom</span>
        <span className="loom-label-sub">psst — brush your cursor down here</span>
      </div>
      <svg
        className="loom-svg"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="none"
        focusable="false"
      >
        {BASE_Y.map((base, i) => (
          <path
            key={`thread-${base}`}
            ref={(node) => {
              pathRefs.current[i] = node;
            }}
            className={`thread thread--${i % 8}`}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </div>
  );
}
