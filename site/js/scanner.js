// Html5Qrcode wrapper: back camera, continuous scan, same text ignored until out of view for 3 s.
// onText gets the raw decoded text; the caller parses it.
function createScanner(elId, onText) {
  var qr = null, last = {}, running = false;
  var api_ = {
    paused: false,
    start: function () {
      if (running) return Promise.resolve();
      qr = qr || new Html5Qrcode(elId, { formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE], experimentalFeatures: { useBarCodeDetectorIfSupported: true }, verbose: false });
      running = true;
      return qr.start({ facingMode: 'environment' }, { fps: 10, qrbox: function (w, h) { var s = Math.floor(Math.min(w, h) * 0.68); return { width: s, height: s }; } }, function (text) { // qrbox matches .vf inset:16%
        var t = String(text).trim(), now = Date.now();
        if (!t) return;
        var seen = last[t]; last[t] = now; // sliding: a card held in view (e.g. during a modal) never re-fires
        if (api_.paused || (seen && now - seen < 3000)) return;
        onText(t);
      }, function () {}).catch(function (e) { running = false; throw e; });
    },
    stop: function () {
      if (!running) return Promise.resolve();
      running = false;
      return qr.stop().then(function () { qr.clear(); }, function () {});
    },
    isRunning: function () { return running; }
  };
  return api_;
}
