function openSettings() {
  var s = document.getElementById("settingsSheet");
  var labelRows = "";
  state.labels.forEach(function (lb) {
    labelRows += '<div class="lm-row">'
      + '<input type="color" class="lm-color" value="' + esc(lb.color) + '" onchange="updateLabelColor(\'' + esc(lb.id) + '\',this.value)">'
      + '<span class="lm-name">' + esc(lb.name) + '</span>'
      + '<button class="lm-del" onclick="deleteLabel(\'' + esc(lb.id) + '\')">Verwijder</button>'
      + '</div>';
  });

  var wlRows = "";
  (state.watchlists || []).forEach(function (wl) {
    wlRows += '<div class="lm-row">'
      + '<input type="color" class="lm-color" value="' + esc(wl.color) + '" onchange="updateWatchlistColor(\'' + esc(wl.id) + '\',this.value)">'
      + '<span class="lm-name">' + esc(wl.name) + ' <span style="color:var(--muted);font-size:12px">(' + (wl.films ? wl.films.length : 0) + ' films)</span></span>'
      + '<button class="lm-del" onclick="deleteWatchlist(\'' + esc(wl.id) + '\')">Verwijder</button>'
      + '</div>';
  });

  var homeItems = homeRowOrder();
  var homeOrderRows = "";
  homeItems.forEach(function (item, i) {
    var isFirst = i === 0, isLast = i === homeItems.length - 1;
    var typeLabel = item.type === "label" ? "Label" : "Watchlist";
    homeOrderRows += '<div class="lm-row' + (item.type === "label" && item.ref.hidden ? " lm-row-hidden" : "") + '">'
      + '<div class="lm-order-btns">'
      + '<button class="lm-arrow"' + (isFirst ? " disabled" : "") + ' onclick="moveHomeRow(\'' + item.type + '\',\'' + esc(item.id) + '\',-1)" title="Naar boven">&#9650;</button>'
      + '<button class="lm-arrow"' + (isLast ? " disabled" : "") + ' onclick="moveHomeRow(\'' + item.type + '\',\'' + esc(item.id) + '\',1)" title="Naar onder">&#9660;</button>'
      + '</div>'
      + '<span class="lm-swatch" style="background:' + esc(item.ref.color) + '"></span>'
      + '<span class="lm-name">' + esc(item.ref.name) + '<span class="lm-type">' + typeLabel + '</span></span>'
      + (item.type === "label"
        ? '<label class="lm-toggle"><input type="checkbox" ' + (item.ref.hidden ? "" : "checked") + ' onchange="toggleLabelHome(\'' + esc(item.id) + '\')"> Toon op homepage</label>'
        : "")
      + '</div>';
  });

  s.innerHTML = '<button class="close-x" onclick="closeOverlay(settingsOverlay)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>'
    + '<div class="set-body">'
    + '<h2>Instellingen</h2><p class="sub">Configureer je CINEDEX.</p>'
    + '<div class="set-group"><h4>TMDB API Key</h4>'
    + '<p class="g-desc">Nodig voor filmdata en posters. Maak gratis aan op <a href="https://www.themoviedb.org/settings/api" target="_blank">themoviedb.org</a>.</p>'
    + '<div class="key-row"><input type="text" id="tmdbKeyInput" value="' + esc(state.settings.tmdbKey) + '" placeholder="Plak je API key...">'
    + '<button class="btn btn-primary btn-sm" onclick="saveKey()">Opslaan</button></div>'
    + '<div class="key-status" id="keyStatus"></div></div>'
    + '<div class="set-group"><h4>Homepage volgorde</h4>'
    + '<p class="g-desc">Bepaal de volgorde van labels en watchlists op de homepage, en welke labels zichtbaar zijn.</p>'
    + '<div class="label-manager"><div class="lm-list">' + (homeOrderRows || '<p class="g-desc">Nog geen labels of watchlists om te ordenen.</p>') + '</div></div></div>'
    + '<div class="set-group"><h4>Labels beheren</h4>'
    + '<p class="g-desc">Maak labels om je collectie te organiseren.</p>'
    + '<div class="label-manager"><div class="lm-list">' + labelRows + '</div>'
    + '<div class="lm-add-row"><input type="color" id="newLabelColor" value="#4a9eff" style="width:44px;padding:4px;background:var(--surface);border:1px solid var(--line);border-radius:8px;cursor:pointer">'
    + '<input type="text" id="newLabelName" placeholder="Nieuw label naam...">'
    + '<button class="btn btn-primary btn-sm" onclick="addLabel()">Toevoegen</button></div></div></div>'
    + '<div class="set-group"><h4>Watchlists beheren</h4>'
    + '<p class="g-desc">Maak watchlists om films te groeperen op de homepage.</p>'
    + '<div class="label-manager"><div class="lm-list">' + wlRows + '</div>'
    + '<div class="lm-add-row"><input type="color" id="newWlColor" value="#46d369" style="width:44px;padding:4px;background:var(--surface);border:1px solid var(--line);border-radius:8px;cursor:pointer">'
    + '<input type="text" id="newWlName" placeholder="Nieuwe watchlist naam...">'
    + '<button class="btn btn-primary btn-sm" onclick="addWatchlist()">Toevoegen</button></div></div></div>'
    + '<div class="set-group"><h4>Importeren</h4>'
    + '<p class="g-desc">Importeer een TMDB-collectie (bijv. Disney Animatie, Pixar, etc.) of een CSV-export uit Letterboxd.</p>'
    + '<div class="btn-row"><button class="btn-outline" onclick="openImportCollection()">TMDB Collectie importeren</button>'
    + '<button class="btn-outline" onclick="openCsvImport()">CSV importeren (Letterboxd)</button></div></div>'
    + '<div class="set-group"><h4>Data</h4>'
    + '<div class="btn-row"><button class="btn-outline" onclick="exportData()">Exporteer collectie</button>'
    + '<button class="btn-outline" onclick="document.getElementById(\'importFileInput\').click()">Importeer collectie</button>'
    + '<input type="file" id="importFileInput" accept=".json" style="display:none" onchange="importData(this)">'
    + '<button class="btn-outline btn-danger" onclick="clearData()">Alles wissen</button></div></div>'
    + '</div>';
  openOverlay("settingsOverlay");
}

function saveKey() {
  var v = document.getElementById("tmdbKeyInput").value.trim();
  state.settings.tmdbKey = v;
  saveSettings();
  var ks = document.getElementById("keyStatus");
  if (!v) { ks.className = "key-status err"; ks.textContent = "Geen key ingesteld"; return; }
  ks.className = "key-status"; ks.textContent = "Controleren...";
  tmdbFetch("/configuration").then(function () {
    ks.className = "key-status ok"; ks.textContent = "Key is geldig!";
  }).catch(function () {
    ks.className = "key-status err"; ks.textContent = "Key is ongeldig of TMDB niet bereikbaar.";
  });
}

function addLabel() {
  var name = document.getElementById("newLabelName").value.trim();
  var color = document.getElementById("newLabelColor").value;
  if (!name) { toast("Vul een naam in", "err"); return; }
  if (state.labels.some(function (l) { return l.name.toLowerCase() === name.toLowerCase(); })) { toast("Label bestaat al", "err"); return; }
  var id = "lbl_" + (state.nextLabelId++);
  state.labels.push({ id: id, name: name, color: color, homeOrder: nextHomeOrder() });
  saveLabels();
  openSettings();
  render();
  toast("Label '" + name + "' aangemaakt", "ok");
}

function deleteLabel(id) {
  if (!confirm("Label verwijderen? Het wordt ook van alle films verwijderd.")) return;
  state.labels = state.labels.filter(function (l) { return l.id !== id; });
  Object.keys(state.library).forEach(function (k) {
    var it = state.library[k];
    if (it.labels) it.labels = it.labels.filter(function (lid) { return lid !== id; });
  });
  saveLabels();
  save();
  openSettings();
  render();
  toast("Label verwijderd", "ok");
}

function updateLabelColor(id, color) {
  var lb = state.labels.find(function (l) { return l.id === id; });
  if (lb) { lb.color = color; saveLabels(); render(); }
}

function addWatchlist() {
  var name = document.getElementById("newWlName").value.trim();
  var color = document.getElementById("newWlColor").value;
  if (!name) { toast("Vul een naam in", "err"); return; }
  if (!state.watchlists) state.watchlists = [];
  if (state.watchlists.some(function (w) { return w.name.toLowerCase() === name.toLowerCase(); })) { toast("Watchlist bestaat al", "err"); return; }
  var id = "wl_" + Date.now();
  state.watchlists.push({ id: id, name: name, color: color, films: [], homeOrder: nextHomeOrder() });
  saveWatchlists();
  openSettings();
  render();
  toast("Watchlist '" + name + "' aangemaakt", "ok");
}

function deleteWatchlist(id) {
  if (!confirm("Watchlist verwijderen?")) return;
  state.watchlists = state.watchlists.filter(function (w) { return w.id !== id; });
  saveWatchlists();
  openSettings();
  render();
  toast("Watchlist verwijderd", "ok");
}

function updateWatchlistColor(id, color) {
  var wl = state.watchlists.find(function (w) { return w.id === id; });
  if (wl) { wl.color = color; saveWatchlists(); render(); }
}

function exportData() {
  var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "cinedex-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  toast("Export gedownload", "ok");
}

function importData(input) {
  var file = input.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function (e) {
    try {
      var data = JSON.parse(e.target.result);
      if (data.library) {
        state = data;
        save();
        render();
        toast("Collectie geïmporteerd (" + Object.keys(state.library).length + " films)", "ok");
        closeOverlay("settingsOverlay");
      } else { toast("Ongeldig bestand", "err"); }
    } catch (ex) { toast("Fout bij lezen: " + ex.message, "err"); }
  };
  reader.readAsText(file);
}

function clearData() {
  if (!confirm("ALLES wissen? Dit kan niet ongedaan worden!")) return;
  if (!confirm("Weet je het zeker?")) return;
  state.library = {};
  state.nextLabelId = 10;
  state.labels = [
    { id: "3d", name: "3D Bluray", color: "#4a9eff" },
    { id: "4k", name: "4K Bluray", color: "#a855f7" },
    { id: "collectors", name: "Collectors Edition", color: "#f97316" },
    { id: "bestpicture", name: "Best Picture", color: "#f5c518" },
    { id: "criterion", name: "Criterion Collection", color: "#22d3ee" }
  ];
  save();
  closeOverlay("settingsOverlay");
  render();
  toast("Alles gewist", "ok");
}

/* TMDB Collection Import */
function openImportCollection() {
  closeOverlay("settingsOverlay");
  var s = document.getElementById("importSheet");
  s.innerHTML = '<button class="close-x" onclick="closeOverlay(importOverlay)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>'
    + '<div class="set-body">'
    + '<h2>TMDB Collectie importeren</h2>'
    + '<p class="sub">Zoek een TMDB-collectie (bijv. "Walt Disney Animation" of "Pixar") en importeer alle films.</p>'
    + '<div class="key-row" style="margin-bottom:14px"><input type="text" id="tmdbColSearchInput" placeholder="Zoek collectie..." onkeydown="if(event.key===\'Enter\')searchCollections()">'
    + '<button class="btn btn-primary btn-sm" onclick="searchCollections()">Zoeken</button></div>'
    + '<div id="colSearchResults"></div></div>';
  openOverlay("importOverlay");
}

function searchCollections() {
  var q = document.getElementById("tmdbColSearchInput").value.trim();
  if (!q) return;
  var res = document.getElementById("colSearchResults");
  res.innerHTML = '<div style="padding:20px;text-align:center"><div class="spinner"></div></div>';
  tmdbFetch("/search/collection", { query: q }).then(function (data) {
    var r = data.results || [];
    if (!r.length) { res.innerHTML = '<div class="search-hint">Geen collecties gevonden</div>'; return; }
    var h = "";
    r.slice(0, 10).forEach(function (c) {
      var img = c.poster_path ? '<img class="sr-poster" src="' + poster(c.poster_path, "w92") + '" alt="">' : '<div class="sr-poster"></div>';
      h += '<div class="sr-item" onclick="importTmdbCollection(' + c.id + ',\'' + esc(c.name).replace(/'/g, "\\'") + '\')">' + img
        + '<div class="sr-body"><div class="sr-title">' + esc(c.name) + '</div></div>'
        + '<div class="sr-add"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg></div></div>';
    });
    res.innerHTML = h;
  }).catch(function (e) { res.innerHTML = '<div class="search-hint">Fout: ' + esc(String(e)) + '</div>'; });
}

function importTmdbCollection(colId, name) {
  var res = document.getElementById("colSearchResults");
  res.innerHTML = '<div class="import-progress"><div class="import-text">Collectie ophalen: ' + esc(name) + '...</div><div class="import-bar"><span style="width:10%"></span></div></div>';

  tmdbFetch("/collection/" + colId).then(function (data) {
    var parts = data.parts || [];
    if (!parts.length) { res.innerHTML = '<div class="search-hint">Geen films gevonden</div>'; return; }
    var total = parts.length, done = 0, added = 0;

    function next() {
      if (done >= total) {
        res.innerHTML = '<div class="search-hint" style="color:var(--green)">Klaar! ' + added + ' nieuwe films toegevoegd van ' + total + ' totaal.</div>';
        render();
        return;
      }
      var m = parts[done];
      var uid = "m:" + m.id;
      var pct = Math.round((done / total) * 100);
      res.querySelector(".import-text").textContent = "Film " + (done + 1) + " van " + total + ": " + (m.title || "...");
      res.querySelector(".import-bar span").style.width = pct + "%";

      if (state.library[uid]) { done++; setTimeout(next, 50); return; }

      tmdbFetch("/movie/" + m.id, { append_to_response: "credits" }).then(function (detail) {
        var cast = (detail.credits && detail.credits.cast || []).slice(0, 20).map(function (c) {
          return { id: c.id, name: c.name, character: c.character, profile: c.profile_path };
        });
        var genres = (detail.genres || []).map(function (g) { return g.name; });
        var director = "";
        if (detail.credits && detail.credits.crew) {
          var d = detail.credits.crew.find(function (c) { return c.job === "Director"; });
          if (d) director = d.name;
        }
        state.library[uid] = {
          uid: uid, tmdbId: m.id, type: "movie",
          title: detail.title || detail.original_title, year: detail.release_date ? detail.release_date.slice(0, 4) : "",
          poster: detail.poster_path, backdrop: detail.backdrop_path,
          overview: detail.overview || "", genres: genres, runtime: detail.runtime,
          director: director, cast: cast,
          status: "owned", labels: [], myRating: 0, notes: "",
          addedAt: new Date().toISOString()
        };
        added++;
        saveFilm(uid);
        done++; setTimeout(next, 250);
      }).catch(function () { done++; setTimeout(next, 250); });
    }
    next();
  }).catch(function (e) { res.innerHTML = '<div class="search-hint">Fout: ' + esc(String(e)) + '</div>'; });
}

/* CSV import (Letterboxd exports: watched.csv, diary.csv, watchlist.csv, list exports) */
function parseCsv(text) {
  text = text.replace(/^﻿/, "");
  var allRows = [], row = [], field = "", inQuotes = false;
  for (var i = 0; i < text.length; i++) {
    var c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else { inQuotes = false; }
      } else { field += c; }
      continue;
    }
    if (c === '"') { inQuotes = true; continue; }
    if (c === ",") { row.push(field); field = ""; continue; }
    if (c === "\r") continue;
    if (c === "\n") { row.push(field); allRows.push(row); row = []; field = ""; continue; }
    field += c;
  }
  if (field.length || row.length) { row.push(field); allRows.push(row); }

  function isBlank(r) { return !r.some(function (v) { return v.trim() !== ""; }); }

  // Letterboxd's "export this list" CSV isn't one flat table: it starts with a
  // title line, then a 1-row list-metadata table, then (after a blank line) the
  // actual film table. Split on blank lines into blocks and pick the block that
  // looks like a film table (has a Name/Title header) with the most rows — the
  // simple flat exports (watched.csv, diary.csv, watchlist.csv) are just one block.
  var blocks = [], current = [];
  allRows.forEach(function (r) {
    if (isBlank(r)) { if (current.length) { blocks.push(current); current = []; } }
    else current.push(r);
  });
  if (current.length) blocks.push(current);

  var candidates = blocks.filter(function (b) {
    if (b.length < 2) return false;
    var headers = b[0].map(function (h) { return h.trim(); });
    return headers.some(function (h) { return /^(name|title)$/i.test(h); });
  });
  if (!candidates.length) return { headers: [], rows: [], listName: "" };
  candidates.sort(function (a, b) { return b.length - a.length; });
  var chosen = candidates[0];

  // The 1-row list-metadata block (if present) carries the list's own name —
  // use it to suggest a watchlist name when importing as a Letterboxd list export
  var listName = "";
  var metaBlock = candidates[1];
  if (metaBlock) {
    var metaHeaders = metaBlock[0].map(function (h) { return h.trim(); });
    var nameIdx = -1;
    metaHeaders.forEach(function (h, idx) { if (/^(name|title)$/i.test(h)) nameIdx = idx; });
    if (nameIdx !== -1 && metaBlock[1] && metaBlock[1][nameIdx]) listName = metaBlock[1][nameIdx].trim();
  }

  var headers = chosen[0].map(function (h) { return h.trim(); });
  var dataRows = chosen.slice(1).map(function (r) {
    var obj = {};
    headers.forEach(function (h, idx) { obj[h] = r[idx] !== undefined ? r[idx].trim() : ""; });
    return obj;
  });
  return { headers: headers, rows: dataRows, listName: listName };
}

function csvGet(row, headers, names) {
  for (var i = 0; i < names.length; i++) {
    var target = names[i].toLowerCase();
    for (var j = 0; j < headers.length; j++) {
      if (headers[j].toLowerCase() === target) return row[headers[j]];
    }
  }
  return "";
}

var _csvParsed = null;

function openCsvImport() {
  closeOverlay("settingsOverlay");
  var s = document.getElementById("importSheet");
  s.innerHTML = '<button class="close-x" onclick="closeOverlay(importOverlay)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>'
    + '<div class="set-body">'
    + '<h2>CSV importeren</h2>'
    + '<p class="sub">Importeer een CSV-export uit Letterboxd (watched.csv, diary.csv, watchlist.csv of een lijst-export). Verwacht kolommen "Name" en optioneel "Year" en "Rating".</p>'
    + '<div class="set-group"><h4>Bestand</h4>'
    + '<div class="btn-row"><button class="btn-outline" onclick="document.getElementById(\'csvFileInput\').click()">Kies CSV-bestand...</button>'
    + '<input type="file" id="csvFileInput" accept=".csv" style="display:none" onchange="handleCsvFile(this)">'
    + '<span id="csvFileName" style="color:var(--muted);font-size:13px;align-self:center"></span></div></div>'
    + '<div class="set-group"><h4>Importeren als</h4>'
    + '<p class="g-desc">Kies "Wishlist" voor een watchlist.csv, "Collectie" voor watched.csv/diary.csv/een lijst die je al hebt gezien, of "Watchlist" om de lijst als eigen watchlist te bewaren, los van je collectie.</p>'
    + '<select id="csvImportTarget" class="col-select" style="width:100%" onchange="onCsvTargetChange()">'
    + '<option value="owned">Collectie (in bezit / gezien)</option>'
    + '<option value="wishlist">Wishlist</option>'
    + '<option value="watchlist">Watchlist (nieuw of bestaand)</option>'
    + '</select>'
    + '<div id="csvWatchlistPicker" style="display:none;margin-top:10px">' + csvWatchlistPickerHtml() + '</div>'
    + '</div>'
    + '<div id="csvImportBody"></div>'
    + '</div>';
  openOverlay("importOverlay");
}

function csvWatchlistPickerHtml(suggestedName) {
  var existing = state.watchlists || [];
  var h = '<select id="csvWatchlistSelect" class="col-select" style="width:100%" onchange="onCsvWatchlistSelectChange()">';
  existing.forEach(function (wl) { h += '<option value="' + esc(wl.id) + '">' + esc(wl.name) + '</option>'; });
  h += '<option value="__new__">+ Nieuwe watchlist...</option>'
    + '</select>'
    + '<input type="text" id="csvNewWatchlistName" placeholder="Naam nieuwe watchlist..." value="' + esc(suggestedName || "") + '" style="margin-top:8px;width:100%;background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:10px 13px;color:var(--text);font-size:13.5px' + (existing.length ? ';display:none' : '') + '">';
  return h;
}

function onCsvTargetChange() {
  var target = document.getElementById("csvImportTarget").value;
  document.getElementById("csvWatchlistPicker").style.display = target === "watchlist" ? "" : "none";
}

function onCsvWatchlistSelectChange() {
  var sel = document.getElementById("csvWatchlistSelect");
  document.getElementById("csvNewWatchlistName").style.display = sel.value === "__new__" ? "" : "none";
}

function handleCsvFile(input) {
  var file = input.files[0];
  if (!file) return;
  document.getElementById("csvFileName").textContent = file.name;
  var body = document.getElementById("csvImportBody");
  var reader = new FileReader();
  reader.onload = function (e) {
    var parsed = parseCsv(e.target.result);
    if (!parsed.rows.length) {
      body.innerHTML = '<div class="search-hint">Geen geldige CSV gevonden. Verwacht minimaal een "Name" kolom (Letterboxd-formaat).</div>';
      _csvParsed = null;
      return;
    }
    _csvParsed = parsed;
    if (parsed.listName) {
      var nameInput = document.getElementById("csvNewWatchlistName");
      if (nameInput && !nameInput.value) nameInput.value = parsed.listName;
      if (!(state.watchlists || []).length) document.getElementById("csvImportTarget").value = "watchlist";
      onCsvTargetChange();
    }
    body.innerHTML = '<p class="g-desc">' + parsed.rows.length + ' films gevonden in het bestand' + (parsed.listName ? ' ("' + esc(parsed.listName) + '")' : '') + '.</p>'
      + '<div style="text-align:center;margin:16px 0"><button class="btn btn-primary" onclick="startCsvImport()">Importeer ' + parsed.rows.length + ' films</button></div>';
  };
  reader.readAsText(file);
}

function startCsvImport() {
  if (!state.settings.tmdbKey) { toast("Stel eerst een TMDB API key in via Instellingen", "err"); return; }
  if (!_csvParsed || !_csvParsed.rows.length) return;
  var target = document.getElementById("csvImportTarget").value;
  var headers = _csvParsed.headers;
  var rows = _csvParsed.rows;
  var body = document.getElementById("csvImportBody");
  var total = rows.length, done = 0, added = 0, skipped = 0, notFound = [];

  var watchlist = null;
  if (target === "watchlist") {
    var wlSel = document.getElementById("csvWatchlistSelect").value;
    if (wlSel === "__new__") {
      var newName = document.getElementById("csvNewWatchlistName").value.trim();
      if (!newName) { toast("Vul een naam in voor de nieuwe watchlist", "err"); return; }
      if ((state.watchlists || []).some(function (w) { return w.name.toLowerCase() === newName.toLowerCase(); })) {
        toast("Watchlist bestaat al", "err"); return;
      }
      if (!state.watchlists) state.watchlists = [];
      watchlist = { id: "wl_" + Date.now(), name: newName, color: "#46d369", films: [], homeOrder: nextHomeOrder() };
      state.watchlists.push(watchlist);
    } else {
      watchlist = (state.watchlists || []).find(function (w) { return w.id === wlSel; });
      if (!watchlist) { toast("Watchlist niet gevonden", "err"); return; }
    }
  }
  // Films added via a watchlist import don't need an owned/wishlist status at all —
  // watchlist membership is what the user asked for, not a tag on every imported film.
  var filmStatus = target === "watchlist" ? "none" : target;

  body.innerHTML = '<div class="import-progress"><div class="import-text">Bezig...</div><div class="import-bar"><span style="width:0%"></span></div></div>';

  function next() {
    if (done >= total) {
      var summary;
      if (watchlist) {
        summary = "Klaar! " + watchlist.films.length + " films in watchlist '" + watchlist.name + "' (" + added + " nieuw opgehaald, " + skipped + " zaten al in je bibliotheek).";
      } else {
        summary = "Klaar! " + added + " films toegevoegd, " + skipped + " overgeslagen (al in collectie).";
      }
      if (notFound.length) summary += " " + notFound.length + " niet gevonden op TMDB.";
      body.innerHTML = '<div class="search-hint" style="color:var(--green)">' + esc(summary) + '</div>'
        + (notFound.length ? '<div class="g-desc" style="margin-top:10px">Niet gevonden: ' + esc(notFound.slice(0, 25).join(", ")) + (notFound.length > 25 ? "…" : "") + '</div>' : "");
      if (watchlist) saveWatchlists();
      render();
      return;
    }
    var row = rows[done];
    var name = (csvGet(row, headers, ["Name", "Title"]) || "").trim();
    var yearStr = (csvGet(row, headers, ["Year"]) || "").trim();
    var ratingStr = (csvGet(row, headers, ["Rating"]) || "").trim();
    var pct = Math.round((done / total) * 100);
    body.querySelector(".import-text").textContent = "Film " + (done + 1) + " van " + total + ": " + (name || "...");
    body.querySelector(".import-bar span").style.width = pct + "%";

    if (!name) { done++; setTimeout(next, 10); return; }

    tmdbFetch("/search/movie", { query: name }).then(function (data) {
      var results = data.results || [];
      var match = null;
      if (yearStr) {
        match = results.find(function (m) { return m.release_date && m.release_date.slice(0, 4) === yearStr; });
      }
      if (!match) match = results[0];
      if (!match) { notFound.push(name + (yearStr ? " (" + yearStr + ")" : "")); done++; setTimeout(next, 150); return; }

      var uid = "m:" + match.id;
      if (state.library[uid]) {
        if (watchlist && watchlist.films.indexOf(uid) === -1) watchlist.films.push(uid);
        skipped++; done++; setTimeout(next, 50); return;
      }

      tmdbFetch("/movie/" + match.id, { append_to_response: "credits" }).then(function (detail) {
        var cast = (detail.credits && detail.credits.cast || []).slice(0, 20).map(function (c) {
          return { id: c.id, name: c.name, character: c.character, profile: c.profile_path };
        });
        var genres = (detail.genres || []).map(function (g) { return g.name; });
        var director = "";
        if (detail.credits && detail.credits.crew) {
          var d = detail.credits.crew.find(function (c) { return c.job === "Director"; });
          if (d) director = d.name;
        }
        var myRating = 0;
        if (target === "owned" && ratingStr) {
          var r = parseFloat(ratingStr);
          if (!isNaN(r)) myRating = Math.max(0, Math.min(5, r));
        }
        state.library[uid] = {
          uid: uid, tmdbId: match.id, type: "movie",
          title: detail.title || detail.original_title, year: detail.release_date ? detail.release_date.slice(0, 4) : "",
          poster: detail.poster_path, backdrop: detail.backdrop_path,
          overview: detail.overview || "", genres: genres, runtime: detail.runtime,
          director: director, cast: cast,
          status: filmStatus, labels: [], myRating: myRating, notes: "",
          addedAt: new Date().toISOString()
        };
        if (watchlist) watchlist.films.push(uid);
        added++;
        saveFilm(uid);
        done++; setTimeout(next, 250);
      }).catch(function () { notFound.push(name); done++; setTimeout(next, 250); });
    }).catch(function () { notFound.push(name); done++; setTimeout(next, 250); });
  }
  next();
}
