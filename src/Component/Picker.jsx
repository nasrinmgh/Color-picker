import React, { useRef, useState } from "react";
import { MdColorize } from "react-icons/md";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function Picker({ hsv, hex, onChange, onHexChange, children }) {
  const [draggingWell, setDraggingWell] = useState(false);
  const [draggingHue, setDraggingHue] = useState(false);
  const [canEyedrop] = useState(
    () => typeof window !== "undefined" && "EyeDropper" in window,
  );

  const wellRef = useRef(null);
  const hueRef = useRef(null);
  const wellActive = useRef(false);
  const hueActive = useRef(false);
  const hsvRef = useRef(hsv);
  hsvRef.current = hsv;

  const emit = (next) => {
    hsvRef.current = next;
    onChange(next);
  };

  const mixAt = (clientX, clientY) => {
    const rail = wellRef.current;
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    // The inner track is inset so the puck never gets clipped at the edges.
    const inset = 17;
    const x = clamp(
      (clientX - rect.left - inset) / Math.max(1, rect.width - inset * 2),
      0,
      1,
    );
    const y = clamp(
      (clientY - rect.top - inset) / Math.max(1, rect.height - inset * 2),
      0,
      1,
    );
    emit({
      h: hsvRef.current.h,
      s: Math.round(x * 100),
      v: Math.round((1 - y) * 100),
    });
  };

  const hueAt = (clientX) => {
    const rail = hueRef.current;
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    const x = clamp((clientX - rect.left) / rect.width, 0, 1);
    emit({
      ...hsvRef.current,
      h: Math.min(359.9, x * 360),
    });
  };

  const beginWell = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    wellActive.current = true;
    setDraggingWell(true);
    if (event.currentTarget.setPointerCapture) {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is a nice-to-have; dragging still works without it.
      }
    }
    mixAt(event.clientX, event.clientY);
  };

  const moveWell = (event) => {
    if (!wellActive.current) return;
    mixAt(event.clientX, event.clientY);
  };

  const endWell = () => {
    wellActive.current = false;
    setDraggingWell(false);
  };

  const handleWellKeys = (event) => {
    const step = event.shiftKey ? 10 : 2;
    const current = hsvRef.current;
    let next = null;

    switch (event.key) {
      case "ArrowLeft":
        next = { ...current, s: clamp(Math.round(current.s) - step, 0, 100) };
        break;
      case "ArrowRight":
        next = { ...current, s: clamp(Math.round(current.s) + step, 0, 100) };
        break;
      case "ArrowUp":
        next = { ...current, v: clamp(Math.round(current.v) + step, 0, 100) };
        break;
      case "ArrowDown":
        next = { ...current, v: clamp(Math.round(current.v) - step, 0, 100) };
        break;
      default:
        return;
    }

    event.preventDefault();
    emit(next);
  };

  const beginHue = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    hueActive.current = true;
    setDraggingHue(true);
    if (event.currentTarget.setPointerCapture) {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // See above.
      }
    }
    hueAt(event.clientX);
  };

  const moveHue = (event) => {
    if (!hueActive.current) return;
    hueAt(event.clientX);
  };

  const endHue = () => {
    hueActive.current = false;
    setDraggingHue(false);
  };

  const handleHueKeys = (event) => {
    const step = event.shiftKey ? 10 : 1;
    const current = hsvRef.current.h;
    let next = null;

    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next = (((current - step) % 360) + 360) % 360;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next = (current + step) % 360;
        break;
      case "PageDown":
        next = (((current - 15) % 360) + 360) % 360;
        break;
      case "PageUp":
        next = (current + 15) % 360;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = 359.9;
        break;
      default:
        return;
    }

    event.preventDefault();
    emit({ ...hsvRef.current, h: next });
  };

  const handleEyedrop = async () => {
    if (!("EyeDropper" in window)) return;
    try {
      const result = await new window.EyeDropper().open();
      if (result && result.sRGBHex) onHexChange(result.sRGBHex.toUpperCase());
    } catch {
      // Closing the eyedropper is a normal cancel, not an error.
    }
  };

  const wellStyle = {
    "--sx": (hsv.s / 100).toFixed(4),
    "--by": ((100 - hsv.v) / 100).toFixed(4),
    "--pick": hex,
    background: `linear-gradient(to top, #000, rgba(0, 0, 0, 0)), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))`,
  };

  return (
    <section className="mixer" aria-label="The mixing well">
      <div className="panel-head">
        <span className="eyebrow">
          <b>01</b> / The mixing well
        </span>
        {canEyedrop && (
          <button
            type="button"
            className="mini-btn"
            onClick={handleEyedrop}
            data-cursor="PICK"
            aria-label="Pick a colour from anywhere on screen"
            title="Pick a colour from your screen"
          >
            <MdColorize aria-hidden="true" />
            <span>Pick from screen</span>
          </button>
        )}
      </div>

      <div
        ref={wellRef}
        className={`well${draggingWell ? " is-dragging" : ""}`}
        style={wellStyle}
        role="group"
        tabIndex={0}
        aria-label={`Mix saturation and brightness. Saturation ${Math.round(
          hsv.s,
        )} percent, brightness ${Math.round(
          hsv.v,
        )} percent. Drag here, or use the arrow keys.`}
        onPointerDown={beginWell}
        onPointerMove={moveWell}
        onPointerUp={endWell}
        onPointerCancel={endWell}
        onLostPointerCapture={endWell}
        onKeyDown={handleWellKeys}
        data-cursor="MIX"
      >
        <span className="well-guide well-guide--v" aria-hidden="true" />
        <span className="well-guide well-guide--h" aria-hidden="true" />
        <span className="well-puck" aria-hidden="true" />
        <span className="well-tag well-tag--top" aria-hidden="true">
          light
        </span>
        <span className="well-tag well-tag--bottom" aria-hidden="true">
          dark
        </span>
      </div>

      <div className="hue-control">
        <div className="hue-meta">
          <span className="eyebrow" id="hue-label">
            Hue
          </span>
          <span className="hue-value">{Math.round(hsv.h) % 360}°</span>
        </div>
        <div
          ref={hueRef}
          className={`hue-rail${draggingHue ? " is-dragging" : ""}`}
          style={{ "--hue": hsv.h }}
          role="slider"
          tabIndex={0}
          aria-labelledby="hue-label"
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={Math.round(hsv.h) % 360}
          aria-valuetext={`${Math.round(hsv.h) % 360} degrees`}
          onPointerDown={beginHue}
          onPointerMove={moveHue}
          onPointerUp={endHue}
          onPointerCancel={endHue}
          onLostPointerCapture={endHue}
          onKeyDown={handleHueKeys}
          data-cursor="HUE"
        >
          <span className="hue-knob" aria-hidden="true" />
        </div>
      </div>

      {children}

      <p className="mixer-tip">
        <span className="tip-spark" aria-hidden="true">
          ✳
        </span>
        Tap any chip to pour it back into the well.
      </p>
    </section>
  );
}
