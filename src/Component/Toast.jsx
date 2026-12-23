import React from "react";

export default function Toast({ toast, onUndo }) {
  if (!toast) return null;

  return (
    <div className="toast-wrap" aria-live="polite" aria-atomic="true">
      <div className="toast" key={toast.id} role="status">
        <span className="toast-dot" aria-hidden="true" />
        <span className="toast-message">{toast.message}</span>
        {toast.undoable && (
          <button
            type="button"
            className="toast-undo"
            onClick={onUndo}
            data-cursor="UNDO"
          >
            Undo
          </button>
        )}
      </div>
    </div>
  );
}
