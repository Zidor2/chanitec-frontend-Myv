export const experienceEngineStyles = `
  :host {
    all: initial;
    color: #172033;
    font-family: Roboto, Arial, sans-serif;
    font-size: 16px;
  }

  * {
    box-sizing: border-box;
  }

  button {
    font: inherit;
  }

  .cee-launcher {
    position: fixed;
    right: 24px;
    bottom: 24px;
    z-index: 10020;
    min-width: 48px;
    min-height: 48px;
    padding: 0 18px;
    border: 0;
    border-radius: 24px;
    background: #1565c0;
    color: #fff;
    cursor: pointer;
    box-shadow: 0 6px 20px rgba(21, 101, 192, 0.35);
    font-weight: 700;
  }

  .cee-launcher:hover {
    background: #0d47a1;
  }

  .cee-tutorial-launcher {
    display: block;
    position: fixed;
    right: 88px;
    bottom: 24px;
    z-index: 10020;
    min-height: 48px;
    padding: 0 16px;
    border: 1px solid #1565c0;
    border-radius: 24px;
    background: #fff;
    color: #1565c0;
    cursor: pointer;
    box-shadow: 0 6px 20px rgba(21, 101, 192, 0.2);
    font-weight: 700;
  }

  .cee-tutorial-launcher:hover {
    background: #eff6ff;
  }

  .cee-launcher:focus-visible,
  .cee-tutorial-launcher:focus-visible,
  .cee-close:focus-visible {
    outline: 3px solid #ffb300;
    outline-offset: 3px;
  }

  .cee-backdrop {
    position: fixed;
    inset: 0;
    z-index: 10010;
    background: rgba(0, 0, 0, 0.05);
    cursor: crosshair;
  }

  .cee-backdrop--selection {
    z-index: 10005;
    background: rgba(0, 0, 0, 0.05);
    pointer-events: none;
  }

  .cee-highlight {
    position: fixed;
    z-index: 10015;
    pointer-events: none;
    border: 3px solid #ffb300;
    border-radius: 6px;
    box-shadow: 0 0 0 4px rgba(255, 179, 0, 0.2);
  }

  .cee-target-picker {
    position: fixed;
    top: 16px;
    left: 50%;
    z-index: 10030;
    display: grid;
    gap: 4px;
    width: min(520px, calc(100vw - 32px));
    padding: 12px 16px;
    border: 2px solid #ffb300;
    border-radius: 10px;
    background: #fff;
    color: #172033;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.24);
    transform: translateX(-50%);
    pointer-events: auto;
  }

  .cee-target-picker span {
    color: #475569;
    font-size: 13px;
  }

  .cee-target-picker button {
    justify-self: end;
    border: 0;
    background: transparent;
    color: #1565c0;
    cursor: pointer;
    font-weight: 700;
  }

  .cee-pin-marker {
    position: fixed;
    z-index: 10026;
    display: grid;
    place-items: center;
    width: 18px;
    height: 18px;
    padding: 0;
    border: 2px solid #fff;
    border-radius: 50%;
    background: #dc2626;
    color: #fff;
    cursor: pointer;
    font-size: 11px;
    font-weight: 800;
    line-height: 1;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
    pointer-events: auto;
  }

  .cee-pin-marker--done {
    background: #16a34a;
  }

  .cee-feedback-pin {
    position: fixed;
    z-index: 10025;
    width: min(260px, calc(100vw - 32px));
    max-height: calc(100vh - 32px);
    overflow-y: auto;
    padding: 11px 12px;
    border: 1px solid #f59e0b;
    border-left-width: 4px;
    border-radius: 9px;
    background: #fffbea;
    color: #172033;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.2);
    pointer-events: auto;
  }

  .cee-feedback-pin--done {
    border-color: #16a34a;
    background: #f0fdf4;
  }

  .cee-feedback-pin-entry + .cee-feedback-pin-entry {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid #d1d5db;
  }

  .cee-feedback-pin p {
    margin: 0 0 9px;
    font-size: 13px;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }

  .cee-feedback-pin label {
    display: flex;
    align-items: center;
    gap: 7px;
    color: #475569;
    cursor: pointer;
    font-size: 12px;
    font-weight: 700;
  }

  .cee-feedback-pin input {
    width: 17px;
    height: 17px;
    margin: 0;
  }

  .cee-pin-error {
    position: fixed;
    top: 16px;
    left: 50%;
    z-index: 10035;
    max-width: calc(100vw - 32px);
    padding: 9px 12px;
    border-radius: 6px;
    background: #991b1b;
    color: #fff;
    transform: translateX(-50%);
    font-size: 13px;
  }

  .cee-popover {
    position: fixed;
    z-index: 10020;
    width: min(320px, calc(100vw - 32px));
    max-width: calc(100vw - 32px);
    max-height: calc(100vh - 32px);
    padding: 16px;
    border-radius: 12px;
    background: #fff;
    color: #172033;
    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.3);
    overflow: auto;
  }

  .cee-heading-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
  }

  .cee-eyebrow {
    margin: 0 0 4px;
    color: #1565c0;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .cee-title {
    margin: 0;
    font-size: 20px;
    line-height: 1.25;
  }

  .cee-copy {
    margin: 16px 0;
    color: #4a5568;
    line-height: 1.5;
  }

  .cee-meta {
    margin: 0;
    padding: 12px;
    border-radius: 8px;
    background: #f1f5f9;
    color: #475569;
    font-size: 13px;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }

  .cee-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: #eef2f7;
    color: #334155;
    cursor: pointer;
  }

  .cee-primary,
  .cee-secondary {
    min-height: 40px;
    padding: 9px 14px;
    border: 1px solid #1565c0;
    border-radius: 6px;
    cursor: pointer;
    font-weight: 700;
  }

  .cee-primary:disabled {
    cursor: wait;
    opacity: 0.65;
  }

  .cee-primary {
    background: #1565c0;
    color: #fff;
  }

  .cee-secondary {
    background: #fff;
    color: #1565c0;
  }

  .cee-primary:focus-visible,
  .cee-secondary:focus-visible {
    outline: 3px solid #ffb300;
    outline-offset: 2px;
  }

  .cee-primary + .cee-meta,
  .cee-actions + .cee-meta {
    margin-top: 16px;
  }

  .cee-result {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin: 0 0 16px;
  }

  .cee-result div {
    min-width: 0;
    padding: 10px;
    border-radius: 6px;
    background: #f1f5f9;
  }

  .cee-result dt {
    color: #64748b;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
  }

  .cee-result dd {
    margin: 3px 0 0;
    overflow-wrap: anywhere;
    font-size: 13px;
  }

  .cee-result code {
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 12px;
  }

  .cee-result .cee-result-wide {
    grid-column: 1 / -1;
  }

  .cee-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }

  .cee-tutorial-surface {
    position: fixed;
    inset: 0;
    z-index: 10020;
    pointer-events: none;
  }

  .cee-tutorial-blocker {
    position: fixed;
    inset: 0;
    z-index: 10010;
    pointer-events: auto;
  }

  .cee-tutorial-panel {
    position: fixed;
    z-index: 10020;
    width: min(360px, calc(100vw - 32px));
    max-height: calc(100vh - 32px);
    padding: 16px;
    border-radius: 12px;
    background: #fff;
    color: #172033;
    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.3);
    overflow: auto;
    pointer-events: auto;
  }

  .cee-tutorial-target {
    z-index: 10011;
    box-shadow:
      0 0 0 4px rgba(255, 179, 0, 0.3),
      0 0 0 100vmax rgba(15, 23, 42, 0.62);
  }

  .cee-tutorial-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
  }

  .cee-tutorial-list {
    display: grid;
    gap: 8px;
    margin-bottom: 16px;
  }

  .cee-tutorial-card {
    display: grid;
    gap: 5px;
    width: 100%;
    padding: 12px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #fff;
    color: #172033;
    cursor: pointer;
    text-align: left;
  }

  .cee-tutorial-card:hover {
    border-color: #1565c0;
    background: #f8fbff;
  }

  .cee-tutorial-card span {
    color: #4a5568;
    font-size: 13px;
    line-height: 1.4;
  }

  .cee-tutorial-card small {
    color: #64748b;
    font-size: 11px;
  }

  .cee-tutorial-actions {
    margin-top: 16px;
  }

  .cee-target-warning {
    display: grid;
    justify-items: start;
    gap: 8px;
    margin: 12px 0;
    padding: 10px;
    border-radius: 6px;
    background: #fff7ed;
    color: #9a3412;
    font-size: 13px;
  }

  .cee-target-warning p {
    margin: 0;
  }

  .cee-tutorial-skip {
    display: block;
    margin: 12px 0 0 auto;
    padding: 4px 0;
    border: 0;
    background: transparent;
    color: #475569;
    cursor: pointer;
    text-decoration: underline;
  }

  .cee-feedback {
    display: grid;
    gap: 8px;
    margin-top: 8px;
  }

  .cee-feedback-context {
    margin: 10px 0;
    font-size: 14px;
  }

  .cee-feedback label {
    font-size: 14px;
    font-weight: 700;
  }

  .cee-feedback textarea {
    width: 100%;
    min-height: 88px;
    padding: 10px 12px;
    resize: vertical;
    border: 1px solid #94a3b8;
    border-radius: 6px;
    color: #172033;
    font: inherit;
    line-height: 1.4;
  }

  .cee-feedback textarea:focus {
    border-color: #1565c0;
    outline: 2px solid rgba(21, 101, 192, 0.24);
  }

  .cee-feedback-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .cee-feedback-buttons {
    display: flex;
    gap: 8px;
  }

  .cee-feedback-footer span {
    color: #64748b;
    font-size: 12px;
  }

  .cee-feedback-status {
    margin: 0;
    padding: 9px 10px;
    border-radius: 6px;
    font-size: 13px;
  }

  .cee-feedback-status--success {
    background: #dcfce7;
    color: #166534;
  }

  .cee-feedback-status--error {
    background: #fee2e2;
    color: #991b1b;
  }

  @media (max-width: 600px) {
    .cee-launcher {
      right: 16px;
      bottom: 16px;
    }

    .cee-tutorial-launcher {
      right: 80px;
      bottom: 16px;
      padding: 0 12px;
    }

    .cee-popover {
      width: calc(100vw - 32px);
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .cee-popover,
    .cee-highlight {
      animation: cee-fade-in 120ms ease-out;
    }

    @keyframes cee-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }
  }
`;
