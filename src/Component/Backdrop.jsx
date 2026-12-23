import React from "react";

/**
 * Big, flat pools of whatever is currently in the deck. They sit behind the
 * studio and drift at different speeds as the pointer moves.
 */
export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <span className="puddle puddle--1" />
      <span className="puddle puddle--2" />
      <span className="puddle puddle--3" />
      <span className="puddle puddle--4" />
      <span className="puddle puddle--5" />
    </div>
  );
}
