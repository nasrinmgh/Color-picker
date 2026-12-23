import React from "react";

export default function Hero({ accentHex }) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="hero-eyebrow">A tiny studio for big colour moods</p>
        <h1 id="hero-title">
          Make colour <br className="hero-break" />
          <span className="hero-word">
            sing.
            <svg
              className="scribble"
              viewBox="0 0 230 20"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M4 13 C 38 3, 72 19, 110 10 S 176 3, 226 13"
                pathLength="1"
                style={{ stroke: accentHex }}
              />
            </svg>
          </span>
        </h1>
      </div>

      <p className="hero-note">
        <svg
          className="note-arrow"
          viewBox="0 0 48 48"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M10 8 C 7 22, 15 35, 36 37 M27 26 L 38 37 L 26 43"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>
          Mix a shade in the well, then <mark>grab a chip</mark> and pull it to
          where it belongs.
        </span>
      </p>
    </section>
  );
}
