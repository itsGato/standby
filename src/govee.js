/* ===== Govee vista mejorada ===== */
.gv-view {
  width: 100%; height: 100%;
  display: flex; flex-direction: column;
  padding: max(44px, 5vh) max(28px, 3vw) max(24px, 4vh);
  gap: 1.5vh;
  font-family: system-ui, sans-serif;
  color: var(--w);
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.gv-top {
  display: flex; justify-content: space-between; align-items: center;
  font-size: 15px; gap: 12px; flex: none;
}
.gv-device-name { font-weight: 600; color: var(--fg); }
.gv-dev-sel {
  background: #161618; color: var(--w); border: 1px solid #2c2c2e;
  border-radius: 10px; padding: 6px 10px; font: inherit; font-size: 13px;
  max-width: 40vw;
}
.gv-power-row { display: flex; justify-content: center; flex: none; }
.gv-power {
  font: inherit; font-size: 15px; font-weight: 600;
  padding: 12px 28px; border-radius: 999px;
  border: 1px solid #2c2c2e; background: #161618; color: var(--w);
  cursor: pointer;
}
.gv-power.on { background: var(--ac); color: #000; border-color: var(--ac); }
.gv-wheel-container {
  display: flex; flex-direction: column; align-items: center;
  gap: 8px; flex: none;
}
.gv-wheel-label {
  font-size: 13px; color: var(--g); letter-spacing: .04em;
}
.gv-canvas {
  width: min(44vw, 44vh);
  height: min(44vw, 44vh);
  border-radius: 50%;
  cursor: pointer;
  touch-action: none;
}
.gv-wheel-preview {
  width: 36px; height: 36px; border-radius: 50%;
  border: 2px solid #2c2c2e;
  background: #ff9f0a;
}
.gv-white-preview {
  width: 36px; height: 36px; border-radius: 50%;
  border: 2px solid #2c2c2e;
  background: #ffcc99;
}
.gv-bright-row {
  display: flex; align-items: center; gap: 12px;
  background: #0e0e10; border: 1px solid #2c2c2e;
  border-radius: 16px; padding: 12px 16px; flex: none;
}
.gv-bright-slider {
  flex: 1; height: 6px; border-radius: 6px; border: 0;
  outline: 0; -webkit-appearance: none; appearance: none;
  background: #2c2c2e; accent-color: var(--ac);
}
.gv-bright-slider::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none;
  width: 22px; height: 22px; border-radius: 50%;
  background: #f2f2f7; border: 2px solid #1c1c1e; cursor: pointer;
}
.gv-bright-val {
  flex: 0 0 36px; text-align: right;
  font-size: 14px; color: var(--g);
}
.gv-colors {
  display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;
  flex: none; padding-top: 6px;
}
.gv-color-btn {
  width: 44px; height: 44px; border-radius: 50%;
  background: var(--c); border: 3px solid #1c1c1e;
  cursor: pointer; font-size: 18px; color: #000;
  transition: transform .15s;
}
.gv-color-btn:active { transform: scale(.9); }
.gv-warm {
  width: auto; border-radius: 22px; padding: 0 14px;
  font-size: 11px; font-weight: 600;
}
.gv-custom {
  background: #2c2c2e; color: var(--w); font-size: 22px;
  display: flex; align-items: center; justify-content: center;
}
.gv-color-btn:disabled { opacity: .35; pointer-events: none; }

/* Modal color personalizado */
#gvCustomModal {
  position: fixed; inset: 0; z-index: 96;
  background: rgba(0,0,0,.85);
  display: none; align-items: center; justify-content: center; padding: 20px;
}
#gvCustomModal.open { display: flex; }
.gv-custom-box {
  background: #0e0e10; border: 1px solid #2c2c2e;
  border-radius: 18px; padding: 20px;
  max-width: 380px; width: 100%;
  display: flex; flex-direction: column; gap: 14px;
  color: var(--w);
}
.gv-custom-box h3 { font-size: 16px; font-weight: 600; }
.gv-custom-row {
  display: flex; align-items: center; gap: 10px;
}
.gv-custom-row label {
  flex: 0 0 20px; font-size: 14px; color: var(--g);
}
.gv-custom-row input[type=range] {
  flex: 1; accent-color: var(--ac);
}
.gv-custom-row span {
  flex: 0 0 40px; text-align: right; font-size: 13px; color: var(--g);
}
.gv-custom-preview {
  height: 40px; border-radius: 10px; border: 1px solid #2c2c2e;
}
.gv-custom-btns {
  display: flex; gap: 8px; justify-content: flex-end;
}
.gv-custom-btns button {
  padding: 8px 16px; border-radius: 999px;
  border: 1px solid #2c2c2e; background: #161618;
  color: var(--w); font: inherit; font-size: 13px; cursor: pointer;
}
#gvCustomApply {
  background: var(--ac); color: #000; border: 0; font-weight: 600;
}
