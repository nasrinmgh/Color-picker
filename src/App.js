import React, { useEffect, useRef, useState } from "react";
import "./App.css";
import Backdrop from "./Component/Backdrop";
import ColorInput from "./Component/ColorInput";
import Cursor from "./Component/Cursor";
import Header from "./Component/Header";
import Hero from "./Component/Hero";
import LoomThreads from "./Component/LoomThreads";
import PaletteDeck from "./Component/PaletteDeck";
import Picker from "./Component/Picker";
import Toast from "./Component/Toast";
import usePointerParallax from "./hooks/usePointerParallax";
import useReducedMotion from "./hooks/useReducedMotion";
import {
  accentOn,
  copyText,
  hexToHsv,
  hsvToHex,
  normalizeHex,
} from "./lib/color";
import {
  DEFAULT_COLORS,
  MAX_CHIPS,
  MIN_CHIPS,
  buildCssVariables,
  loadInitialState,
  makeChips,
  makeCompanionHex,
  makeId,
  pickRemixColors,
  saveState,
} from "./lib/palette";

function App() {
  const [boot] = useState(loadInitialState);
  const [palette, setPalette] = useState(boot.palette);
  const [activeId, setActiveId] = useState(boot.activeId);
  const [hsv, setHsv] = useState(() => {
    const first = boot.palette.find((chip) => chip.id === boot.activeId) || boot.palette[0];
    return hexToHsv(first.hex);
  });
  const [toast, setToast] = useState(null);

  const reducedMotion = useReducedMotion();
  usePointerParallax(!reducedMotion);

  const activeChip = palette.find((chip) => chip.id === activeId) || palette[0];
  const activeHex = activeChip.hex;
  const accentHex = accentOn(activeHex);

  const undoRef = useRef(null);
  const toastTimer = useRef(0);
  const toastCounter = useRef(0);

  /* Persist the deck so a refresh never loses a palette in progress. */
  useEffect(() => {
    const timer = window.setTimeout(() => saveState(palette, activeId), 160);
    return () => window.clearTimeout(timer);
  }, [palette, activeId]);

  useEffect(
    () => () => {
      window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const paletteVars = { "--active": activeHex, "--accent": accentHex };
  for (let i = 0; i < 8; i += 1) {
    paletteVars[`--p${i}`] = palette[i % palette.length].hex || DEFAULT_COLORS[i];
  }

  const showToast = (message, undoable = false) => {
    window.clearTimeout(toastTimer.current);
    toastCounter.current += 1;
    setToast({ id: toastCounter.current, message, undoable });
    toastTimer.current = window.setTimeout(
      () => setToast(null),
      undoable ? 5600 : 3600,
    );
  };

  const commitBulk = (nextPalette, nextActiveId, message) => {
    undoRef.current = { palette, activeId, hsv };
    const nextActive =
      nextPalette.find((chip) => chip.id === nextActiveId) || nextPalette[0];
    setPalette(nextPalette);
    setActiveId(nextActive.id);
    setHsv(hexToHsv(nextActive.hex));
    showToast(message, true);
  };

  const handleUndo = () => {
    const snapshot = undoRef.current;
    if (!snapshot) return;
    undoRef.current = null;
    window.clearTimeout(toastTimer.current);
    setPalette(snapshot.palette);
    setActiveId(snapshot.activeId);
    setHsv(snapshot.hsv);
    toastCounter.current += 1;
    setToast({
      id: toastCounter.current,
      message: "Undone — right back where you were.",
      undoable: false,
    });
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  };

  const selectChip = (id) => {
    if (id === activeId) return;
    const chip = palette.find((item) => item.id === id);
    if (!chip) return;
    setActiveId(id);
    setHsv(hexToHsv(chip.hex));
  };

  /* Called by the mixing well and the hue rail. */
  const handleHsvChange = (nextHsv) => {
    setHsv(nextHsv);
    const hex = hsvToHex(nextHsv);
    setPalette((previous) =>
      previous.map((chip) =>
        chip.id === activeId && chip.hex !== hex ? { ...chip, hex } : chip,
      ),
    );
  };

  /* Called by the text field, the eyedropper and anything holding a hex. */
  const applyHex = (value) => {
    const hex = normalizeHex(value);
    if (!hex) return;
    setHsv(hexToHsv(hex));
    setPalette((previous) =>
      previous.map((chip) =>
        chip.id === activeId && chip.hex !== hex ? { ...chip, hex } : chip,
      ),
    );
  };

  const handleReorder = (nextPalette) => {
    setPalette(nextPalette);
  };

  const handleAdd = () => {
    if (palette.length >= MAX_CHIPS) {
      showToast("Eight chips is the limit — take one out to make room.");
      return;
    }
    const chip = { id: makeId(), hex: makeCompanionHex(palette, activeHex) };
    const next = [...palette, chip];
    commitBulk(next, chip.id, "Fresh chip mixed and added to the deck.");
  };

  const handleRemix = () => {
    const colors = pickRemixColors(
      palette.map((chip) => chip.hex),
      palette.length,
    );
    const next = makeChips(colors);
    commitBulk(next, next[0].id, `Remixed — a brand new set of ${next.length}.`);
  };

  const handleReset = () => {
    const unchanged =
      palette.length === DEFAULT_COLORS.length &&
      palette.every((chip, index) => chip.hex === DEFAULT_COLORS[index]);
    if (unchanged) {
      showToast("This is the original deck — already fresh.");
      return;
    }
    const next = makeChips(DEFAULT_COLORS);
    commitBulk(next, next[0].id, "Reset to the original six.");
  };

  const handleRemove = () => {
    if (palette.length <= MIN_CHIPS) {
      showToast("Keep at least one chip in the deck.");
      return;
    }
    const index = palette.findIndex((chip) => chip.id === activeId);
    const next = palette.filter((chip) => chip.id !== activeId);
    const nextActive = next[Math.min(Math.max(index, 0), next.length - 1)];
    commitBulk(next, nextActive.id, `${activeHex} taken out of the deck.`);
  };

  const handleCopyCss = async () => {
    const copied = await copyText(buildCssVariables(palette));
    showToast(
      copied
        ? "Palette CSS copied — go make something loud."
        : "Clipboard is playing hard to get. Give it another go.",
    );
  };

  const handleCopyHex = async () => {
    const copied = await copyText(activeHex);
    showToast(
      copied
        ? `${activeHex} copied to your clipboard.`
        : "Clipboard is playing hard to get. Give it another go.",
    );
  };

  return (
    <div className="app" style={paletteVars}>
      <Backdrop />
      <Cursor />

      <div className="shell">
        <Header onReset={handleReset} onCopyCss={handleCopyCss} />

        <main>
          <Hero accentHex={accentHex} />

          <section className="studio" aria-label="Colour studio">
            <Picker
              hsv={hsv}
              hex={activeHex}
              onChange={handleHsvChange}
              onHexChange={applyHex}
            >
              <ColorInput
                activeId={activeId}
                activeHex={activeHex}
                onApply={applyHex}
              />
            </Picker>

            <PaletteDeck
              palette={palette}
              activeId={activeId}
              activeChip={activeChip}
              onSelect={selectChip}
              onReorder={handleReorder}
              onAdd={handleAdd}
              onRemix={handleRemix}
              onRemove={handleRemove}
              onCopyHex={handleCopyHex}
            />
          </section>

          <LoomThreads />
        </main>

        <footer className="footer">
          <p className="footer-note">
            <span className="footer-pip" aria-hidden="true" />
            Hueloom — mixed by eye, saved in this browser.
          </p>
          <p className="footer-keys">
            <kbd>←</kbd>
            <kbd>→</kbd>
            <span>reorder a focused chip</span>
          </p>
        </footer>
      </div>

      <Toast toast={toast} onUndo={handleUndo} />
      <div className="grain" aria-hidden="true" />
    </div>
  );
}

export default App;
