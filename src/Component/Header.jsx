import React from "react";
import { FiCopy, FiRotateCcw } from "react-icons/fi";

function magnetize(event) {
  if (event.pointerType === "touch") return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width - 0.5) * 9;
  const y = ((event.clientY - rect.top) / rect.height - 0.5) * 7;
  el.style.setProperty("--tx", `${x.toFixed(2)}px`);
  el.style.setProperty("--ty", `${y.toFixed(2)}px`);
}

function releaseMagnet(event) {
  event.currentTarget.style.setProperty("--tx", "0px");
  event.currentTarget.style.setProperty("--ty", "0px");
}

export default function Header({ onReset, onCopyCss }) {
  const backToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className="topbar">
      <button
        type="button"
        className="brand"
        onClick={backToTop}
        aria-label="Hueloom, back to the top"
        data-cursor="TOP"
      >
        <span className="brand-mark" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="brand-word">
          hueloom<sup>®</sup>
        </span>
      </button>

      <p className="topbar-edition">
        <span className="edition-dot" aria-hidden="true" />
        The colour playground
        <span className="edition-sep" aria-hidden="true">
          /
        </span>
        <span className="edition-vol">Vol. 01</span>
      </p>

      <div className="topbar-actions">
        <button
          type="button"
          className="btn btn--outline btn--sm-hide"
          onClick={onReset}
          onPointerMove={magnetize}
          onPointerLeave={releaseMagnet}
          data-cursor="RESET"
          aria-label="Reset the palette"
        >
          <FiRotateCcw aria-hidden="true" />
          <span>Reset</span>
        </button>
        <button
          type="button"
          className="btn btn--ink"
          onClick={onCopyCss}
          onPointerMove={magnetize}
          onPointerLeave={releaseMagnet}
          data-cursor="COPY"
          aria-label="Copy palette as CSS"
        >
          <FiCopy aria-hidden="true" />
          <span>Copy CSS</span>
        </button>
      </div>
    </header>
  );
}
