var _barcodeStream = null;
var _barcodeInterval = null;

function openBarcode() {
  if (!state.settings.tmdbKey) { toast("Stel eerst een TMDB API key in via Instellingen", "err"); openSettings(); return; }
  if (!("BarcodeDetector" in window)) {
    toast("Barcode scanner niet ondersteund in deze browser. Gebruik Chrome of Edge op je telefoon.", "err");
    return;
  }
  openOverlay("barcodeOverlay");
  document.getElementById("barcodeStatus").style.display = "";
  document.getElementById("barcodeStatus").textContent = "Camera wordt gestart...";
  document.getElementById("barcodeVideo").style.display = "none";
  document.getElementById("barcodeResult").innerHTML = "";
  startBarcodeCamera();
}

function closeBarcode() {
  stopBarcodeCamera();
  closeOverlay("barcodeOverlay");
}

function startBarcodeCamera() {
  navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(function (stream) {
    _barcodeStream = stream;
    var video = document.getElementById("barcodeVideo");
    video.srcObject = stream;
    video.style.display = "block";
    document.getElementById("barcodeStatus").style.display = "none";
    startBarcodeDetection(video);
  }).catch(function (e) {
    document.getElementById("barcodeStatus").textContent = "Camera niet beschikbaar: " + e.message;
  });
}

function stopBarcodeCamera() {
  if (_barcodeInterval) { clearInterval(_barcodeInterval); _barcodeInterval = null; }
  if (_barcodeStream) { _barcodeStream.getTracks().forEach(function (t) { t.stop(); }); _barcodeStream = null; }
  var video = document.getElementById("barcodeVideo");
  if (video) { video.srcObject = null; }
}

function startBarcodeDetection(video) {
  var detector = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] });
  var scanning = true;
  _barcodeInterval = setInterval(function () {
    if (!scanning || video.readyState < 2) return;
    detector.detect(video).then(function (barcodes) {
      if (barcodes.length && scanning) {
        scanning = false;
        var code = barcodes[0].rawValue;
        document.getElementById("barcodeResult").innerHTML = '<div style="text-align:center;padding:12px"><div class="spinner"></div><p style="margin-top:8px;color:var(--muted)">Barcode gevonden: ' + esc(code) + '<br>Film opzoeken...</p></div>';
        lookupBarcode(code);
      }
    }).catch(function () {});
  }, 500);
}

function lookupBarcode(code) {
  // Lookup via server proxy (avoids CORS)
  fetch("/api/barcode/" + code).then(function (r) {
    return r.json();
  }).then(function (data) {
    if (data.title) {
      var title = cleanBarcodeName(data.title);
      if (title) return searchTmdbByTitle(title, code);
    }
    barcodeFallbackManual(code);
  }).catch(function () {
    barcodeFallbackManual(code);
  });
}

function cleanBarcodeName(name) {
  return name
    .replace(/\[.*?\]|\(.*?\)/g, "")
    .replace(/blu.?ray|4k\s*uhd|uhd|4k|dvd|hd.?dvd|steelbook|digital|copy|disc|edition|widescreen|fullscreen|special|collector|ultimate|limited|region\s*\w+|new|sealed/gi, "")
    .replace(/[-–—:,]+\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function searchTmdbByTitle(title, code) {
  tmdbFetch("/search/movie", { query: title }).then(function (res) {
    if (res.results && res.results.length) {
      showBarcodeResults(res.results.slice(0, 5), code);
    } else {
      barcodeFallbackManual(code, title);
    }
  }).catch(function () {
    barcodeFallbackManual(code, title);
  });
}


function showBarcodeResults(results, code) {
  var h = '<p style="color:var(--muted);font-size:13px;margin-bottom:12px">Resultaten voor barcode ' + esc(code) + ':</p>';
  results.forEach(function (m) {
    var yr = m.release_date ? m.release_date.slice(0, 4) : "";
    var img = m.poster_path ? '<img src="' + poster(m.poster_path, "w92") + '" style="width:46px;border-radius:4px">' : '<div style="width:46px;height:69px;background:var(--surface-2);border-radius:4px"></div>';
    h += '<div style="display:flex;gap:12px;align-items:center;padding:10px;border-radius:8px;cursor:pointer;transition:background .15s" onmouseover="this.style.background=\'var(--surface-2)\'" onmouseout="this.style.background=\'none\'" onclick="stopBarcodeCamera();closeOverlay(\'barcodeOverlay\');addFromSearch(' + m.id + ')">'
      + img
      + '<div><div style="font-weight:600">' + esc(m.title) + '</div><div style="color:var(--muted);font-size:13px">' + yr + '</div></div>'
      + '</div>';
  });
  h += '<button class="btn" onclick="stopBarcodeCamera();closeOverlay(\'barcodeOverlay\');openSearch()" style="width:100%;margin-top:12px;background:var(--surface-2)">Handmatig zoeken</button>';
  stopBarcodeCamera();
  document.getElementById("barcodeResult").innerHTML = h;
}

function barcodeFallbackManual(code, title) {
  stopBarcodeCamera();
  var msg = title ? 'Geen film gevonden voor "' + esc(title) + '" (barcode ' + esc(code) + ')' : 'Geen film gevonden voor barcode <strong>' + esc(code) + '</strong>';
  document.getElementById("barcodeResult").innerHTML = '<div style="text-align:center;padding:12px"><p style="color:var(--muted)">' + msg + '</p><button class="btn" onclick="closeBarcode();openSearch()" style="margin-top:12px">Handmatig zoeken</button></div>';
}
