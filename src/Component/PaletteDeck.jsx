import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { FiCopy, FiPlus, FiShuffle, FiTrash2 } from "react-icons/fi";
import useReducedMotion from "../hooks/useReducedMotion";
import { clamp, contrastOn, formatHsl, formatRgb } from "../lib/color";
import { MAX_CHIPS, moveItem } from "../lib/palette";

function GripDots() {
  return (
    <span className="chip-grip" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function ChipFace({ chip, index, active }) {
  return (
    <>
      <span className="chip-top">
        <span className="chip-index">{String(index + 1).padStart(2, "0")}</span>
        <GripDots />
      </span>

      {active && (
        <span className="chip-flag" aria-hidden="true">
          in the well
        </span>
      )}

      <span className="chip-bottom">
        <span className="chip-hex">{chip.hex}</span>
        <span className="chip-action" aria-hidden="true">
          drag <span className="chip-action-arrow">↔</span>
        </span>
      </span>
    </>
  );
}

export default function PaletteDeck({
  palette,
  activeId,
  activeChip,
  onSelect,
  onReorder,
  onAdd,
  onRemix,
  onRemove,
  onCopyHex,
}) {
  const [drag, setDrag] = useState(null);
  const dragId = drag ? drag.id : null;

  const listRef = useRef(null);
  const overlayRef = useRef(null);
  const candidateRef = useRef(null);
  const dragRef = useRef(null);
  const flipRectsRef = useRef(null);
  const paletteRef = useRef(palette);
  paletteRef.current = palette;

  const reducedMotion = useReducedMotion();
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  /* Flip: when the order changes, every chip glides from its old spot to its
     new one. The dragged ghost glides too, so the empty slot feels physical. */
  useLayoutEffect(() => {
    const previous = flipRectsRef.current;
    if (!previous) return;
    flipRectsRef.current = null;
    if (reducedRef.current || !listRef.current) return;

    const nodes = listRef.current.querySelectorAll("[data-chip-id]");
    nodes.forEach((node) => {
      const before = previous.get(node.dataset.chipId);
      if (!before || typeof node.animate !== "function") return;
      const after = node.getBoundingClientRect();
      const dx = before.left - after.left;
      const dy = before.top - after.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      node.animate(
        [
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: "translate(0px, 0px)" },
        ],
        { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    });
  }, [palette]);

  const captureRects = () => {
    const map = new Map();
    if (!listRef.current) return map;
    listRef.current.querySelectorAll("[data-chip-id]").forEach((node) => {
      map.set(node.dataset.chipId, node.getBoundingClientRect());
    });
    return map;
  };

  const finishDrag = useCallback(() => {
    const state = dragRef.current;
    if (state && state.frame) window.cancelAnimationFrame(state.frame);
    dragRef.current = null;
    candidateRef.current = null;
    document.body.classList.remove("is-dragging");
    setDrag(null);
  }, []);

  /* The floating chip runs on its own spring so it can lag, tilt with
     velocity and settle into the slot without re-rendering React each frame. */
  useEffect(() => {
    if (!dragId) return undefined;
    let alive = true;

    const tick = () => {
      if (!alive) return;
      const state = dragRef.current;
      const node = overlayRef.current;
      if (!state || !node) return;

      const now = performance.now();
      const dt = clamp(now - state.lastFrame, 3, 34);
      state.lastFrame = now;

      const reduced = reducedRef.current;
      const follow = reduced ? 1 : 1 - Math.exp(-dt / 38);
      const tiltFollow = reduced ? 1 : 1 - Math.exp(-dt / 90);

      if (!state.dropping && now - state.lastPointerT > 65) {
        state.ttilt *= Math.exp(-dt / 70);
      }

      state.x += (state.tx - state.x) * follow;
      state.y += (state.ty - state.y) * follow;
      state.tilt += (state.ttilt - state.tilt) * tiltFollow;
      state.scale +=
        ((state.dropping ? 1 : 1.045) - state.scale) *
        (reduced ? 1 : 1 - Math.exp(-dt / 55));
      state.lift +=
        ((state.dropping ? 0.06 : 1) - state.lift) *
        (reduced ? 1 : 1 - Math.exp(-dt / 65));

      node.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(
        2,
      )}px, 0) rotate(${state.tilt.toFixed(2)}deg) scale(${state.scale.toFixed(3)})`;
      node.style.setProperty("--lift", state.lift.toFixed(3));

      if (state.dropping) {
        const settled =
          Math.abs(state.tx - state.x) < 0.4 &&
          Math.abs(state.ty - state.y) < 0.4 &&
          Math.abs(state.tilt) < 0.1 &&
          Math.abs(state.scale - 1) < 0.006;

        if (settled || reduced) {
          alive = false;
          finishDrag();
          return;
        }
      }

      state.frame = window.requestAnimationFrame(tick);
    };

    const state = dragRef.current;
    if (state) {
      state.lastFrame = performance.now();
      state.frame = window.requestAnimationFrame(tick);
    }

    return () => {
      alive = false;
      if (dragRef.current && dragRef.current.frame) {
        window.cancelAnimationFrame(dragRef.current.frame);
      }
    };
  }, [dragId, finishDrag]);

  useEffect(
    () => () => {
      if (dragRef.current && dragRef.current.frame) {
        window.cancelAnimationFrame(dragRef.current.frame);
      }
      document.body.classList.remove("is-dragging");
    },
    [],
  );

  const completeDrop = (candidate) => {
    const state = dragRef.current;
    if (!state) return;

    const deck = listRef.current;
    if (!deck) {
      finishDrag();
      return;
    }

    const nodes = Array.from(deck.querySelectorAll("[data-chip-id]"));
    nodes.forEach((node) => {
      if (typeof node.getAnimations !== "function") return;
      node.getAnimations().forEach((animation) => {
        try {
          animation.finish();
        } catch {
          // Ignore animations that cannot be fast-forwarded.
        }
      });
    });

    const ghost = nodes.find((node) => node.dataset.chipId === candidate.id);
    if (!ghost) {
      finishDrag();
      return;
    }

    const rect = ghost.getBoundingClientRect();
    state.dropping = true;
    state.tx = rect.left;
    state.ty = rect.top;
    state.ttilt = 0;
    state.lastPointerT = 0;
    state.lastFrame = performance.now();
  };

  const handlePointerDown = (event, chip) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.pointerType === "touch" && event.isPrimary === false) return;
    if (dragRef.current) return;

    const el = event.currentTarget;
    const deck = listRef.current;
    if (!deck) return;
    const rect = el.getBoundingClientRect();

    /* Capture on the deck, never on the chip: chips get reordered in the DOM
       mid-drag, which would make the browser drop their pointer capture. */
    const candidate = {
      id: chip.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      captureEl: deck,
      started: false,
    };

    try {
      deck.setPointerCapture(event.pointerId);
    } catch {
      // Capturing is optional; pointer events still bubble through the deck.
    }

    candidateRef.current = candidate;
    onSelect(chip.id);
  };

  const handlePointerMove = (event) => {
    const candidate = candidateRef.current;
    if (!candidate || candidate.pointerId !== event.pointerId) return;

    if (!candidate.started) {
      const travelled = Math.hypot(
        event.clientX - candidate.startX,
        event.clientY - candidate.startY,
      );
      if (travelled < 6) return;

      candidate.started = true;
      const startX = event.clientX - candidate.offsetX;
      const startY = event.clientY - candidate.offsetY;
      const now = performance.now();

      dragRef.current = {
        id: candidate.id,
        x: startX,
        y: startY,
        tx: startX,
        ty: startY,
        tilt: 0,
        ttilt: 0,
        scale: 1.02,
        lift: 0.2,
        dropping: false,
        lastX: event.clientX,
        lastPointerT: now,
        lastFrame: now,
        frame: 0,
        vx: 0,
      };

      document.body.classList.add("is-dragging");
      setDrag({
        id: candidate.id,
        width: candidate.width,
        height: candidate.height,
        initialX: startX,
        initialY: startY,
      });
    }

    const state = dragRef.current;
    if (!state) return;

    const now = performance.now();
    const elapsed = Math.max(1, now - state.lastPointerT);
    const dx = event.clientX - state.lastX;
    state.vx = dx / elapsed;
    state.lastX = event.clientX;
    state.lastPointerT = now;

    state.tx = event.clientX - candidate.offsetX;
    state.ty = event.clientY - candidate.offsetY;
    state.ttilt = clamp(state.vx * 75, -12, 12);

    const deck = listRef.current;
    if (!deck) return;

    /* Work out which slot the floating centre is over. Layout offsets are
       used instead of animated rectangles so fast drags never jitter. */
    const virtualX = state.tx + candidate.width / 2;
    const virtualY = state.ty + candidate.height / 2;
    const deckRect = deck.getBoundingClientRect();
    const localX = virtualX - deckRect.left;
    const localY = virtualY - deckRect.top;

    const others = Array.from(deck.querySelectorAll("[data-chip-id]")).filter(
      (node) => node.dataset.dragging !== "true",
    );

    let targetIndex = 0;
    others.forEach((node) => {
      const cx = node.offsetLeft + node.offsetWidth / 2;
      const cy = node.offsetTop + node.offsetHeight / 2;
      const sameRow =
        Math.abs(cy - localY) < Math.min(44, node.offsetHeight * 0.42);
      const comesBefore = sameRow ? cx < localX : cy < localY;
      if (comesBefore) targetIndex += 1;
    });

    const current = paletteRef.current;
    const currentIndex = current.findIndex((item) => item.id === candidate.id);

    if (
      targetIndex !== currentIndex &&
      targetIndex >= 0 &&
      targetIndex < current.length
    ) {
      flipRectsRef.current = captureRects();
      const next = moveItem(current, currentIndex, targetIndex);
      paletteRef.current = next;
      onReorder(next);
    }
  };

  const handlePointerEnd = (event) => {
    const candidate = candidateRef.current;
    if (!candidate || (event && candidate.pointerId !== event.pointerId)) return;

    // Clear the ref first so releasing capture can't re-enter this handler.
    candidateRef.current = null;

    try {
      const captureEl = candidate.captureEl;
      if (
        captureEl &&
        captureEl.hasPointerCapture &&
        captureEl.hasPointerCapture(candidate.pointerId)
      ) {
        captureEl.releasePointerCapture(candidate.pointerId);
      }
    } catch {
      // The capture is already gone; nothing else to release.
    }

    if (!candidate.started) return;

    completeDrop(candidate);
  };

  const handleKeyDown = (event, chip, index) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(chip.id);
      return;
    }

    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    const delta = event.key === "ArrowLeft" ? -1 : 1;
    const nextIndex = index + delta;
    event.preventDefault();
    if (nextIndex < 0 || nextIndex >= palette.length) return;

    onSelect(chip.id);
    flipRectsRef.current = captureRects();
    const next = moveItem(palette, index, nextIndex);
    paletteRef.current = next;
    onReorder(next);
  };

  const draggedChip = dragId
    ? palette.find((item) => item.id === dragId)
    : null;
  const draggedIndex = dragId
    ? palette.findIndex((item) => item.id === dragId)
    : -1;
  const deckFull = palette.length >= MAX_CHIPS;

  return (
    <section className="palette-panel" aria-label="Your colour deck">
      <div className="palette-head">
        <div className="palette-heading">
          <span className="eyebrow">
            <b>02</b> / The palette
          </span>
          <h2 className="palette-title">
            Your <em>colour</em> deck
          </h2>
        </div>

        <div className="palette-actions">
          <button
            type="button"
            className="btn btn--outline btn--small"
            onClick={onRemix}
            data-cursor="REMIX"
            aria-label="Remix the palette with a fresh set of colours"
          >
            <FiShuffle aria-hidden="true" />
            <span>Remix</span>
          </button>
          <button
            type="button"
            className="btn btn--ink btn--small"
            onClick={onAdd}
            disabled={deckFull}
            data-cursor={deckFull ? "FULL" : "ADD"}
            aria-label={deckFull ? "Deck is full" : "Add a new colour chip"}
            title={deckFull ? "The deck holds eight chips" : undefined}
          >
            <FiPlus aria-hidden="true" />
            <span>{deckFull ? "Deck full" : "Add chip"}</span>
          </button>
        </div>
      </div>

      <div className="palette-readout">
        <button
          type="button"
          className="hex-copy"
          onClick={onCopyHex}
          data-cursor="COPY"
          aria-label={`Copy hex code ${activeChip.hex}`}
          title="Copy this hex code"
        >
          <span className="hex-copy-text">
            <span className="micro-label">Now mixing</span>
            <strong>{activeChip.hex}</strong>
          </span>
          <FiCopy aria-hidden="true" />
        </button>

        <div className="readout-values">
          <span className="readout-pair">
            <span>RGB</span>
            <b>{formatRgb(activeChip.hex)}</b>
          </span>
          <span className="readout-pair">
            <span>HSL</span>
            <b>{formatHsl(activeChip.hex)}</b>
          </span>
        </div>

        <button
          type="button"
          className="icon-round"
          onClick={onRemove}
          data-cursor="REMOVE"
          aria-label="Remove the selected chip"
          title="Remove selected chip"
        >
          <FiTrash2 aria-hidden="true" />
        </button>
      </div>

      <div
        className="deck"
        ref={listRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
      >
        {palette.map((chip, index) => {
          const active = chip.id === activeId;
          const dragging = dragId === chip.id;

          return (
            <button
              key={chip.id}
              type="button"
              className={`chip${active ? " is-active" : ""}${
                dragging ? " is-placeholder" : ""
              }`}
              style={{
                "--chip": chip.hex,
                "--chip-ink": contrastOn(chip.hex),
              }}
              data-chip-id={chip.id}
              data-dragging={dragging ? "true" : "false"}
              data-cursor="DRAG"
              aria-pressed={active}
              aria-label={`${chip.hex}, chip ${index + 1} of ${palette.length}.${
                active ? " Currently in the well." : ""
              } Drag to reorder, or use the left and right arrow keys.`}
              onPointerDown={(event) => handlePointerDown(event, chip)}
              onKeyDown={(event) => handleKeyDown(event, chip, index)}
            >
              <ChipFace chip={chip} index={index} active={active} />
            </button>
          );
        })}
      </div>

      <div className="deck-foot">
        <span className="deck-hint">
          <span className="hint-grip" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          Hold &amp; drag to reorder
        </span>
        <span className="deck-count">
          {String(palette.length).padStart(2, "0")} / {MAX_CHIPS} chips
        </span>
      </div>

      {drag &&
        draggedChip &&
        createPortal(
          <div
            ref={overlayRef}
            className="chip chip--floating"
            style={{
              width: drag.width,
              height: drag.height,
              "--chip": draggedChip.hex,
              "--chip-ink": contrastOn(draggedChip.hex),
              transform: `translate3d(${drag.initialX}px, ${drag.initialY}px, 0) rotate(0deg) scale(1.02)`,
            }}
            aria-hidden="true"
          >
            <ChipFace
              chip={draggedChip}
              index={Math.max(0, draggedIndex)}
              active
            />
          </div>,
          document.body,
        )}
    </section>
  );
}
