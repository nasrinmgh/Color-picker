import React, { useEffect, useRef, useState } from "react";
import { FiArrowRight, FiCheck } from "react-icons/fi";
import useReducedMotion from "../hooks/useReducedMotion";
import { parseCssColor } from "../lib/color";

export default function ColorInput({ activeId, activeHex, onApply }) {
  const [text, setText] = useState(activeHex);
  const [status, setStatus] = useState("idle");
  const formRef = useRef(null);
  const inputRef = useRef(null);
  const timerRef = useRef(0);
  const selectNextRef = useRef(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    setText(activeHex);
    setStatus((current) => (current === "applied" ? current : "idle"));
  }, [activeHex]);

  useEffect(() => {
    if (!selectNextRef.current) return;
    selectNextRef.current = false;
    inputRef.current?.select();
  }, [text]);

  useEffect(() => {
    setStatus("idle");
  }, [activeId]);

  useEffect(
    () => () => {
      window.clearTimeout(timerRef.current);
    },
    [],
  );

  const shake = () => {
    if (reducedMotion || !formRef.current || !formRef.current.animate) return;
    formRef.current.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-6px)" },
        { transform: "translateX(5px)" },
        { transform: "translateX(-4px)" },
        { transform: "translateX(2px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 300, easing: "ease-out" },
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const hex = parseCssColor(text);

    if (!hex) {
      setStatus("invalid");
      shake();
      return;
    }

    window.clearTimeout(timerRef.current);
    // Keep a freshly applied code selected so typing a new one replaces it.
    if (text === hex) {
      window.requestAnimationFrame(() => inputRef.current?.select());
    } else {
      selectNextRef.current = true;
      if (hex === activeHex) setText(hex);
    }
    onApply(hex);
    setStatus("applied");
    timerRef.current = window.setTimeout(() => setStatus("idle"), 1900);
  };

  const message =
    status === "invalid"
      ? "Not a colour I recognise — try #2F63FF or tomato."
      : status === "applied"
        ? "Applied. Looking good."
        : "Hex, rgb() or a CSS colour name.";

  return (
    <div className="color-input">
      <form
        ref={formRef}
        className={`color-form${status === "invalid" ? " is-invalid" : ""}`}
        onSubmit={handleSubmit}
        noValidate
      >
        <span className="form-dot" aria-hidden="true" />
        <label className="sr-only" htmlFor="colour-code">
          Colour code or CSS colour name
        </label>
        <input
          ref={inputRef}
          id="colour-code"
          name="colour-code"
          type="text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (status !== "idle") setStatus("idle");
          }}
          onFocus={(event) => event.currentTarget.select()}
          placeholder="#FF5A36 or tomato"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck="false"
          maxLength={48}
          aria-invalid={status === "invalid"}
          aria-describedby="colour-code-hint"
          data-cursor="TYPE"
        />
        <button
          type="submit"
          className="form-submit"
          aria-label="Apply colour"
          data-cursor="APPLY"
        >
          {status === "applied" ? (
            <FiCheck aria-hidden="true" />
          ) : (
            <FiArrowRight aria-hidden="true" />
          )}
        </button>
      </form>
      <p
        id="colour-code-hint"
        className={`form-hint form-hint--${status}`}
        aria-live="polite"
      >
        {message}
      </p>
    </div>
  );
}
