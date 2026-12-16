// MedLens — barcode scanning for the drug guide.
// Uses the browser's own BarcodeDetector (Chrome and Edge on Android, Chrome on desktop).
// The camera stream stays on the device: nothing is uploaded, nothing is stored.
// If the browser has no detector or no camera, canScan() is false and the caller offers
// typing the number instead, so the feature never leaves a dead button on screen.

export const canScan = () =>
  typeof window.BarcodeDetector === 'function' &&
  !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'codabar', 'qr_code'];

function pickFormats() {
  try {
    const supported = window.BarcodeDetector.getSupportedFormats ? window.BarcodeDetector.getSupportedFormats() : null;
    if (supported && supported.length) return FORMATS.filter(f => supported.includes(f));
  } catch {}
  return undefined; /* let the browser use its defaults */
}

export function scanBarcode({ onCode, onClose } = {}) {
  if (!canScan()) return false;
  const wrap = document.createElement('div');
  wrap.className = 'scan-wrap';
  wrap.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'scan-box';
  const video = document.createElement('video');
  video.setAttribute('playsinline', '');
  video.muted = true;
  const frame = document.createElement('div');
  frame.className = 'scan-frame';
  const tip = document.createElement('div');
  tip.className = 'scan-tip';
  tip.textContent = 'Hold the barcode inside the frame';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn btn-ghost btn-block';
  cancel.textContent = 'Cancel';
  box.append(video, frame, tip, cancel);
  wrap.append(box);
  document.body.append(wrap);

  let stream = null, timer = null, stopped = false;
  const stop = () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    if (stream) for (const t of stream.getTracks()) t.stop();
    wrap.remove();
    if (onClose) onClose();
  };
  cancel.addEventListener('click', stop);

  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    } catch (e) {
      tip.textContent = 'The camera is blocked. Allow camera access for this page, or type the barcode in the search box.';
      return;
    }
    video.srcObject = stream;
    try { await video.play(); } catch {}
    let detector;
    try { detector = new window.BarcodeDetector({ formats: pickFormats() }); } catch { detector = new window.BarcodeDetector(); }
    const tick = async () => {
      if (stopped) return;
      try {
        const found = await detector.detect(video);
        const code = found && found.length ? String(found[0].rawValue || '').trim() : '';
        if (code) {
          const cb = onCode;
          stop();
          if (cb) cb(code);
          return;
        }
      } catch {}
      timer = setTimeout(tick, 260);
    };
    tick();
  })();

  return true;
}
