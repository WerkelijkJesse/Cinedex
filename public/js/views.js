/* Navigation */
var current = "home";
var pinnedBillboard = null;

function shuffleBillboard() {
  pinnedBillboard = null;
  renderHome();
}

function openRandomPicker() {
  var allGenres = {};
  all().forEach(function (f) { (f.genres || []).forEach(function (g) { allGenres[g] = true; }); });
  var genreList = Object.keys(allGenres).sort();

  var h = '<button class="close-x" onclick="closeOverlay(importOverlay)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>'
    + '<div class="set-body">'
    + '<h2>Random Film Picker</h2>'
    + '<p class="sub">Laat het lot beslissen wat je kijkt!</p>'
    + '<div class="picker-filters">'
    + '<div class="set-group"><h4>Genre</h4><select id="pickerGenre" class="col-select" style="width:100%"><option value="">Alle genres</option>';
  genreList.forEach(function (g) { h += '<option value="' + esc(g) + '">' + esc(g) + '</option>'; });
  h += '</select></div>'
    + '<div class="set-group"><h4>Label</h4><select id="pickerLabel" class="col-select" style="width:100%"><option value="">Alle labels</option>';
  state.labels.forEach(function (lb) { h += '<option value="' + esc(lb.id) + '">' + esc(lb.name) + '</option>'; });
  h += '</select></div>'
    + '<div class="set-group"><h4>Watchlist</h4><select id="pickerWatchlist" class="col-select" style="width:100%"><option value="">Alle watchlists</option>';
  (state.watchlists || []).forEach(function (wl) { h += '<option value="' + esc(wl.id) + '">' + esc(wl.name) + '</option>'; });
  h += '</select></div>'
    + '<div class="set-group"><h4>Minimale rating</h4><select id="pickerRating" class="col-select" style="width:100%">'
    + '<option value="0">Geen minimum</option><option value="3">3+ sterren</option><option value="4">4+ sterren</option><option value="4.5">4.5+ sterren</option></select></div>'
    + '<div class="set-group"><h4>Bron</h4><select id="pickerSource" class="col-select" style="width:100%">'
    + '<option value="owned">Collectie</option><option value="wishlist">Wishlist</option><option value="all">Alles</option></select></div>'
    + '</div>'
    + '<div style="text-align:center;margin:24px 0"><button class="btn btn-primary btn-lg" onclick="spinPicker()" style="font-size:16px;padding:14px 40px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:20px;height:20px;vertical-align:-4px;margin-right:8px"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>Draai!</button></div>'
    + '<div id="pickerResult"></div></div>';

  document.getElementById("importSheet").innerHTML = h;
  openOverlay("importOverlay");
}

function spinPicker() {
  var genre = document.getElementById("pickerGenre").value;
  var label = document.getElementById("pickerLabel").value;
  var wlFilter = document.getElementById("pickerWatchlist").value;
  var minRating = parseFloat(document.getElementById("pickerRating").value);
  var source = document.getElementById("pickerSource").value;

  var pool;
  if (wlFilter) {
    var wl = (state.watchlists || []).find(function (w) { return w.id === wlFilter; });
    pool = wl && wl.films ? wl.films.map(function (uid) { return state.library[uid]; }).filter(Boolean) : [];
  } else {
    pool = all();
    if (source === "owned") pool = pool.filter(function (f) { return f.status === "owned"; });
    else if (source === "wishlist") pool = pool.filter(function (f) { return f.status === "wishlist"; });
  }
  if (genre) pool = pool.filter(function (f) { return f.genres && f.genres.indexOf(genre) !== -1; });
  if (label) pool = pool.filter(function (f) { return f.labels && f.labels.indexOf(label) !== -1; });
  if (minRating) pool = pool.filter(function (f) { return f.myRating >= minRating; });

  var res = document.getElementById("pickerResult");
  if (!pool.length) {
    res.innerHTML = '<div class="search-hint">Geen films gevonden met deze filters. Probeer bredere criteria.</div>';
    return;
  }

  // True random using crypto API
  var idx = crypto.getRandomValues(new Uint32Array(1))[0] % pool.length;
  var pick = pool[idx];
  var img = pick.poster ? '<img src="' + poster(pick.poster, "w300") + '" alt="" style="width:150px;border-radius:8px">' : '';
  res.innerHTML = '<div class="picker-card">'
    + '<div class="picker-poster">' + img + '</div>'
    + '<div class="picker-info">'
    + '<div class="picker-title">' + esc(pick.title) + '</div>'
    + '<div class="picker-meta">' + esc(pick.year || '') + (pick.director ? ' · ' + esc(pick.director) : '') + (pick.runtime ? ' · ' + esc(fmtRuntime(pick.runtime)) : '') + '</div>'
    + (pick.overview ? '<div class="picker-desc">' + esc(pick.overview).slice(0, 200) + (pick.overview.length > 200 ? '...' : '') + '</div>' : '')
    + miniStars(pick.myRating)
    + '<div style="margin-top:12px"><button class="btn btn-primary btn-sm" onclick="closeOverlay(importOverlay);openDetail(\'' + esc(pick.uid) + '\')">Bekijk details</button>'
    + '<button class="btn btn-ghost btn-sm" onclick="spinPicker()" style="margin-left:8px">Opnieuw draaien</button></div>'
    + '</div></div>';
  res.querySelector('.picker-card').classList.add('picker-reveal');
}

function go(v) {
  current = v;
  ["home", "collection", "wishlistview", "watchlists", "stats"].forEach(function (x) {
    document.getElementById("view-" + x).classList.toggle("hidden", x !== v);
  });
  document.querySelectorAll("#nav button, #mobileBar .mb-btn").forEach(function (b) {
    b.classList.toggle("active", b.dataset.view === v);
  });
  window.scrollTo(0, 0);
  render();
}

function render() {
  if (current === "home") renderHome();
  else if (current === "collection") renderCollection();
  else if (current === "wishlistview") renderWishlistView();
  else if (current === "watchlists") renderWatchlists();
  else if (current === "stats") renderStats();
}

/* HOME */
function renderHome() {
  var ownedList = owned().sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });
  var wishlistList = wishlist().sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });

  var bb = document.getElementById("bbBg");
  var inner = document.getElementById("bbInner");

  if (ownedList.length) {
    var withBackdrop = ownedList.filter(function (f) { return f.backdrop; });
    var bpool = withBackdrop.length ? withBackdrop : ownedList;
    var idx = crypto.getRandomValues(new Uint32Array(1))[0] % bpool.length;
    var feat = pinnedBillboard || bpool[idx];
    bb.style.backgroundImage = feat.backdrop ? "url(" + poster(feat.backdrop, "w1280") + ")" : "none";
    var labelsHtml = "";
    if (feat.labels && feat.labels.length) {
      feat.labels.forEach(function (lid) {
        var lb = state.labels.find(function (l) { return l.id === lid; });
        if (lb) labelsHtml += '<span class="tag" style="border-color:' + lb.color + ';color:' + lb.color + '">' + esc(lb.name) + '</span>';
      });
    }
    inner.innerHTML = '<div class="bb-eyebrow"><span class="dot"></span> In je collectie</div>'
      + '<div class="bb-title">' + esc(feat.title) + '</div>'
      + '<div class="bb-meta">' + (feat.year ? esc(feat.year) : "") + (feat.director ? ' <span style="color:var(--muted-2)">·</span> ' + esc(feat.director) : "") + (feat.runtime ? ' <span style="color:var(--muted-2)">·</span> ' + esc(fmtRuntime(feat.runtime)) : "") + " " + labelsHtml + '</div>'
      + (feat.overview ? '<div class="bb-overview">' + esc(feat.overview) + '</div>' : '')
      + '<div class="bb-actions"><button class="btn btn-primary" onclick="openDetail(\'' + esc(feat.uid) + '\')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> Details</button>'
      + '<button class="btn btn-ghost" onclick="shuffleBillboard()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg> Shuffle</button>'
      + '<button class="btn btn-ghost" onclick="openRandomPicker()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> Random picker</button></div>';
  } else {
    bb.style.backgroundImage = "none";
    inner.innerHTML = '<div class="bb-eyebrow"><span class="dot"></span> Welkom</div>'
      + '<div class="bb-title">Jouw Film­collectie</div>'
      + '<div class="bb-overview">Voeg je eerste film toe via het zoekicoon rechtsboven. Stel eerst je TMDB API key in via Instellingen.</div>'
      + '<div class="bb-actions"><button class="btn btn-primary" onclick="openSettings()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06"/></svg> Instellingen</button>'
      + '<button class="btn btn-ghost" onclick="openSearch()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg> Film toevoegen</button></div>';
  }

  var rows = "";

  // Label & watchlist rows, in user-defined homepage order
  homeRowOrder().forEach(function (row) {
    let items;
	  if (row.type === "label") {
      var lb = row.ref;
      if (lb.hidden) return;
		  items = ownedList.filter(function (it) {
			  return it.labels && it.labels.indexOf(lb.id) !== -1;
		  });
		  if (!items.length) return;
      items = sortItems(items, lb.sort || "custom", lb.order);
      rows += buildRow(lb.name, items, items.length + " films", lb.id, null, isReadonly() ? {} : {
        dragScope: "label:" + lb.id,
        sortHtml: sortSelectHtml("label", lb.id, lb.sort)
      });
    } else if (row.type === "watchlist") {
		  const wl = row.ref;
		  if (!wl.films || !wl.films.length) return;
		  items = wl.films.map(function (uid) {
			  return state.library[uid];
		  }).filter(Boolean);
		  if (!items.length) return;
      items = sortItems(items, wl.sort || "custom", wl.films);
      items = items.filter(function (it) { return !it.watched; });
      if (!items.length) return;
      rows += buildRow(wl.name, items, items.length + " nog te kijken", null, null, { watchedToggle: true });
    }
  });

  // Top rated
  var topRated = ownedList.filter(function (f) { return f.myRating >= 4; })
    .sort(function (a, b) { return b.myRating - a.myRating; });
  if (topRated.length) rows += buildRow("Topfilms", topRated, topRated.length + " films met 4+ sterren", null, "showTopFilms()");

  // Wishlist
  if (wishlistList.length) {
    rows += buildRow("Wishlist", wishlistList, wishlistList.length + " films");
  }

  // Recently added at bottom
  if (ownedList.length) rows += buildRow("Recent toegevoegd", ownedList.slice(0, 20), ownedList.length + " films in collectie");

  if (!all().length) {
    rows = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M12 8v8M8 12h8"/></svg>'
      + '<h3>Nog geen films</h3><p>Gebruik het zoekicoon om films toe te voegen aan je collectie.</p></div>';
  }

  document.getElementById("homeRows").innerHTML = rows;
  setTimeout(initRowArrows, 50);
  setTimeout(initDragReorder, 50);
}

/* COLLECTION */
var colFilter = "all";
var colLabelFilter = null;
var colDirectorFilter = null;
var colGenreFilter = null;
var colSort = "title";
var colSearch = "";
var _colSearchTimer;

function renderCollection() {
  var allFilms = all();
  var directors = {};
  var genreSet = {};
  allFilms.forEach(function (f) {
    if (f.director) directors[f.director] = (directors[f.director] || 0) + 1;
    (f.genres || []).forEach(function (g) { genreSet[g] = (genreSet[g] || 0) + 1; });
  });
  // Sort directors by film count descending
  var dirList = Object.keys(directors).sort(function (a, b) { return directors[b] - directors[a]; });
  var genreList = Object.keys(genreSet).sort();

  var tb = document.getElementById("colToolbar");
  var h = '<div class="toolbar-row">'
    + '<button class="chip' + (colFilter === "all" ? " active" : "") + '" onclick="setColFilter(\'all\')">Alles</button>'
    + '<button class="chip' + (colFilter === "owned" ? " active" : "") + '" onclick="setColFilter(\'owned\')">In collectie</button>'
    + '<button class="chip' + (colFilter === "wishlist" ? " active" : "") + '" onclick="setColFilter(\'wishlist\')">Wishlist</button>'
    + '<span style="color:var(--line-2)">|</span>';
  state.labels.forEach(function (lb) {
    h += '<button class="chip' + (colLabelFilter === lb.id ? " active" : "") + '" onclick="setLabelFilter(\'' + esc(lb.id) + '\')" style="' + (colLabelFilter === lb.id ? "background:" + lb.color + ";border-color:" + lb.color + ";color:#fff" : "") + '">' + esc(lb.name) + '</button>';
  });
  h += '</div>';
  h += '<div class="toolbar-row">'
    + '<select class="col-select" onchange="colDirectorFilter=this.value||null;renderCollection()">'
    + '<option value="">Regisseur</option>';
  dirList.forEach(function (d) {
    h += '<option value="' + esc(d) + '"' + (colDirectorFilter === d ? ' selected' : '') + '>' + esc(d) + ' (' + directors[d] + ')</option>';
  });
  h += '</select>'
    + '<select class="col-select" onchange="colGenreFilter=this.value||null;renderCollection()">'
    + '<option value="">Genre</option>';
  genreList.forEach(function (g) {
    h += '<option value="' + esc(g) + '"' + (colGenreFilter === g ? ' selected' : '') + '>' + esc(g) + ' (' + genreSet[g] + ')</option>';
  });
  h += '</select>';
  if (colDirectorFilter || colGenreFilter || colLabelFilter) {
    h += '<button class="chip" onclick="colDirectorFilter=null;colGenreFilter=null;colLabelFilter=null;renderCollection()" style="font-size:12px">✕ Wis filters</button>';
  }
  h += '<select class="col-select" onchange="colSort=this.value;renderColGrid()">'
    + '<option value="title"' + (colSort === "title" ? ' selected' : '') + '>A-Z</option>'
    + '<option value="title-desc"' + (colSort === "title-desc" ? ' selected' : '') + '>Z-A</option>'
    + '<option value="year-desc"' + (colSort === "year-desc" ? ' selected' : '') + '>Jaar (nieuw)</option>'
    + '<option value="year"' + (colSort === "year" ? ' selected' : '') + '>Jaar (oud)</option>'
    + '<option value="rating"' + (colSort === "rating" ? ' selected' : '') + '>Rating (hoog)</option>'
    + '<option value="runtime"' + (colSort === "runtime" ? ' selected' : '') + '>Duur (lang)</option>'
    + '<option value="added"' + (colSort === "added" ? ' selected' : '') + '>Recent toegevoegd</option>'
    + '</select>';
  h += '<span style="flex:1"></span><input type="text" id="colSearchInput" placeholder="Zoek in collectie..." value="' + esc(colSearch) + '" style="background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:8px 14px;color:var(--text);width:200px;font-size:13px">';
  h += '</div>';
  tb.innerHTML = h;

  // Debounced search input
  var si = document.getElementById("colSearchInput");
  si.addEventListener("input", function () {
    var val = this.value;
    clearTimeout(_colSearchTimer);
    _colSearchTimer = setTimeout(function () { colSearch = val; renderColGrid(); }, 200);
  });

  renderColGrid();
}

function renderColGrid() {
  var items = all();
  if (colFilter === "owned") items = items.filter(function (i) { return i.status === "owned"; });
  else if (colFilter === "wishlist") items = items.filter(function (i) { return i.status === "wishlist"; });
  if (colLabelFilter) items = items.filter(function (i) { return i.labels && i.labels.indexOf(colLabelFilter) !== -1; });
  if (colDirectorFilter) items = items.filter(function (i) { return i.director === colDirectorFilter; });
  if (colGenreFilter) items = items.filter(function (i) { return i.genres && i.genres.indexOf(colGenreFilter) !== -1; });
  if (colSearch) {
    var q = colSearch.toLowerCase();
    items = items.filter(function (i) { return (i.title || "").toLowerCase().indexOf(q) !== -1 || (i.director || "").toLowerCase().indexOf(q) !== -1; });
  }
  switch (colSort) {
    case "title": items.sort(function (a, b) { return sortKey(a.title, state.settings.ignoreArticles) < sortKey(b.title, state.settings.ignoreArticles) ? -1 : 1; }); break;
    case "title-desc": items.sort(function (a, b) { return sortKey(a.title, state.settings.ignoreArticles) > sortKey(b.title, state.settings.ignoreArticles) ? -1 : 1; }); break;
    case "year-desc": items.sort(function (a, b) { return (b.year || 0) - (a.year || 0); }); break;
    case "year": items.sort(function (a, b) { return (a.year || 9999) - (b.year || 9999); }); break;
    case "rating": items.sort(function (a, b) { return (b.myRating || 0) - (a.myRating || 0); }); break;
    case "runtime": items.sort(function (a, b) { return (b.runtime || 0) - (a.runtime || 0); }); break;
    case "added": items.sort(function (a, b) { return (b.addedAt || "") > (a.addedAt || "") ? 1 : -1; }); break;
    default: items.sort(function (a, b) { return sortKey(a.title, state.settings.ignoreArticles) < sortKey(b.title, state.settings.ignoreArticles) ? -1 : 1; });
  }

  var grid = document.getElementById("colGrid");
  if (!items.length) {
    grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><h3>Geen films gevonden</h3><p>Pas je filters aan of voeg films toe.</p></div>';
    return;
  }
  grid.innerHTML = items.map(cardHTML).join("");
}

function setColFilter(f) { colFilter = f; colLabelFilter = null; colDirectorFilter = null; colGenreFilter = null; renderCollection(); }
function setLabelFilter(id) { colLabelFilter = colLabelFilter === id ? null : id; renderCollection(); }

function showLabelInCollection(labelId) {
  colFilter = "all";
  colLabelFilter = labelId;
  colDirectorFilter = null;
  colGenreFilter = null;
  colSearch = "";
  go("collection");
}

function showTopFilms() {
  colFilter = "owned";
  colLabelFilter = null;
  colDirectorFilter = null;
  colGenreFilter = null;
  colSearch = "";
  colSort = "rating";
  go("collection");
}

/* WISHLIST VIEW */
function renderWishlistView() {
  var wrap = document.getElementById("wlViewContent");
  var wlFilms = wishlist().sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });

  if (!wlFilms.length) {
    wrap.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M12 8v8M8 12h8"/></svg>'
      + '<h3>Je wishlist is leeg</h3><p>Zoek films en zet ze op je wishlist via de filmdetails.</p></div>';
    return;
  }

  var h = '<div style="padding:0 var(--gutter)">';

  // Label sub-sections
  state.labels.forEach(function (lb) {
    var items = wlFilms.filter(function (f) { return f.labels && f.labels.indexOf(lb.id) !== -1; });
    if (!items.length) return;
    h += '<div class="wl-section"><div class="wl-header"><div class="wl-dot" style="background:' + lb.color + '"></div><h2>' + esc(lb.name) + '</h2><span class="count">' + items.length + ' films</span></div>';
    h += '<div class="grid" style="padding:0 0 32px">';
    items.forEach(function (f) { h += cardHTML(f); });
    h += '</div></div>';
  });

  // Unlabeled wishlist films
  var unlabeled = wlFilms.filter(function (f) { return !f.labels || !f.labels.length; });
  if (unlabeled.length) {
    h += '<div class="wl-section"><div class="wl-header"><h2>Overig</h2><span class="count">' + unlabeled.length + ' films</span></div>';
    h += '<div class="grid" style="padding:0 0 32px">';
    unlabeled.forEach(function (f) { h += cardHTML(f); });
    h += '</div></div>';
  }

  // All wishlist
  h += '<div class="wl-section"><div class="wl-header"><h2>Alle wishlist films</h2><span class="count">' + wlFilms.length + ' films</span></div>';
  h += '<div class="grid" style="padding:0 0 32px">';
  wlFilms.forEach(function (f) { h += cardHTML(f); });
  h += '</div></div>';

  h += '</div>';
  wrap.innerHTML = h;
}

/* WATCHLISTS */
var _wlExpanded = {};

function toggleWlCollapse(id) {
  _wlExpanded[id] = !_wlExpanded[id];
  renderWatchlists();
}

function renderWatchlists() {
  var wrap = document.getElementById("wlContent");
  var wls = state.watchlists || [];

  if (!wls.length) {
    wrap.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M12 8v8M8 12h8"/></svg>'
      + '<h3>Nog geen watchlists</h3><p>Maak een watchlist aan via <a href="#" onclick="openSettings();return false" style="color:var(--red-2)">Instellingen</a>.</p></div>';
    return;
  }

  var h = '<div style="padding:0 var(--gutter)">';
  wls.forEach(function (wl) {
    var films = (wl.films || []).map(function (uid) { return state.library[uid]; }).filter(Boolean);
    films = sortItems(films, wl.sort || "custom", wl.films);
    var ro = isReadonly();
    var todo = films.filter(function (f) { return !f.watched; }).length;
    var expanded = !!_wlExpanded[wl.id];
    h += '<div class="wl-section">'
      + '<div class="wl-header wl-header-toggle" onclick="toggleWlCollapse(\'' + esc(wl.id) + '\')">'
      + '<svg class="wl-chevron' + (expanded ? ' open' : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m9 6 6 6-6 6"/></svg>'
      + '<div class="wl-dot" style="background:' + wl.color + '"></div>'
      + '<h2>' + esc(wl.name) + '</h2>'
      + '<span class="count">' + films.length + ' films' + (films.length ? ' · ' + todo + ' nog te kijken' : '') + '</span>'
      + (!ro && expanded ? sortSelectHtml("watchlist", wl.id, wl.sort) : "")
      + '</div>';
    if (expanded) {
      if (films.length) {
        h += '<div class="grid"' + (ro ? "" : ' data-drag-scope="watchlist:' + esc(wl.id) + '"') + ' style="padding:0 0 32px">';
        films.forEach(function (f) { h += cardHTML(f, !ro, true); });
        h += '</div>';
      } else {
        h += '<div style="color:var(--muted);padding:16px 0 32px;font-size:14px">Nog geen films in deze watchlist. Voeg films toe via de filmdetails.</div>';
      }
    }
    h += '</div>';
  });
  h += '</div>';
  wrap.innerHTML = h;
  setTimeout(initDragReorder, 50);
}

/* STATS */
function renderStats() {
  var w = document.getElementById("statsWrap");
  var lib = all();
  var ow = owned();
  var wl = wishlist();
  var rated = ow.filter(function (i) { return i.myRating > 0; });
  var avgRating = rated.length ? rated.reduce(function (s, i) { return s + i.myRating; }, 0) / rated.length : 0;

  var h = '<h1 class="stats-title">Statistieken</h1>';
  h += '<div class="stat-band">';
  h += '<div class="stat-big"><div class="sb-num">' + lib.length + '</div><div class="sb-lbl">Totaal films</div></div>';
  h += '<div class="stat-big"><div class="sb-num">' + ow.length + '</div><div class="sb-lbl">In collectie</div></div>';
  h += '<div class="stat-big"><div class="sb-num">' + wl.length + '</div><div class="sb-lbl">Wishlist</div></div>';
  h += '<div class="stat-big"><div class="sb-num">' + (avgRating ? avgRating.toFixed(1) : "—") + '</div><div class="sb-lbl">Gem. beoordeling</div></div>';
  h += '</div>';

  h += '<div class="stat-section"><h2>Per label</h2><div class="stat-band" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">';
  state.labels.forEach(function (lb) {
    var c = ow.filter(function (i) { return i.labels && i.labels.indexOf(lb.id) !== -1; }).length;
    h += '<div class="stat-big" style="border-color:' + lb.color + '30"><div class="sb-num" style="color:' + lb.color + '">' + c + '</div><div class="sb-lbl">' + esc(lb.name) + '</div></div>';
  });
  h += '</div></div>';

  // Average runtime
  var withRuntime = ow.filter(function (i) { return i.runtime > 0; });
  var avgRuntime = withRuntime.length ? Math.round(withRuntime.reduce(function (s, i) { return s + i.runtime; }, 0) / withRuntime.length) : 0;
  var totalHours = withRuntime.length ? Math.round(withRuntime.reduce(function (s, i) { return s + i.runtime; }, 0) / 60) : 0;
  h += '<div class="stat-band" style="margin-top:-8px">';
  h += '<div class="stat-big"><div class="sb-num">' + (avgRuntime || "—") + '</div><div class="sb-lbl">Gem. duur (min)</div></div>';
  h += '<div class="stat-big"><div class="sb-num">' + totalHours + '</div><div class="sb-lbl">Totaal uren</div></div>';
  h += '<div class="stat-big"><div class="sb-num">' + rated.length + '</div><div class="sb-lbl">Beoordeeld</div></div>';
  h += '</div>';

  // Decade distribution
  var decadeMap = {};
  ow.forEach(function (i) {
    var yr = parseInt(i.year);
    if (yr) { var dec = Math.floor(yr / 10) * 10; decadeMap[dec] = (decadeMap[dec] || 0) + 1; }
  });
  var decades = Object.keys(decadeMap).sort().map(function (d) { return { name: d + "s", count: decadeMap[d] }; });
  if (decades.length) {
    var maxD = Math.max.apply(null, decades.map(function (d) { return d.count; }));
    h += '<div class="stat-section"><h2>Decennia</h2><div class="genre-bars">';
    decades.forEach(function (d) {
      h += '<div class="gb-row"><div class="gb-name">' + d.name + '</div><div class="gb-track"><div class="gb-fill" style="width:' + Math.round(d.count / maxD * 100) + '%;background:var(--cyan)"></div></div><div class="gb-count">' + d.count + '</div></div>';
    });
    h += '</div></div>';
  }

  // Top directors
  var dirMap = {};
  ow.forEach(function (i) { if (i.director) dirMap[i.director] = (dirMap[i.director] || 0) + 1; });
  var directors = Object.keys(dirMap).map(function (d) { return { name: d, count: dirMap[d] }; }).sort(function (a, b) { return b.count - a.count; });
  if (directors.length) {
    var maxDir = directors[0].count;
    h += '<div class="stat-section"><h2>Top regisseurs</h2><div class="genre-bars">';
    directors.slice(0, 15).forEach(function (d) {
      h += '<div class="gb-row"><div class="gb-name">' + esc(d.name) + '</div><div class="gb-track"><div class="gb-fill" style="width:' + Math.round(d.count / maxDir * 100) + '%;background:var(--purple)"></div></div><div class="gb-count">' + d.count + '</div></div>';
    });
    h += '</div></div>';
  }

  // Genres
  var genreMap = {};
  ow.forEach(function (i) { (i.genres || []).forEach(function (g) { genreMap[g] = (genreMap[g] || 0) + 1; }); });
  var genres = Object.keys(genreMap).map(function (g) { return { name: g, count: genreMap[g] }; }).sort(function (a, b) { return b.count - a.count; });
  if (genres.length) {
    var maxG = genres[0].count;
    h += '<div class="stat-section"><h2>Genres</h2><div class="genre-bars">';
    genres.slice(0, 15).forEach(function (g) {
      h += '<div class="gb-row"><div class="gb-name">' + esc(g.name) + '</div><div class="gb-track"><div class="gb-fill" style="width:' + Math.round(g.count / maxG * 100) + '%"></div></div><div class="gb-count">' + g.count + '</div></div>';
    });
    h += '</div></div>';
  }

  // Rating distribution
  var ratingDist = [0, 0, 0, 0, 0];
  rated.forEach(function (i) { var b = Math.min(Math.ceil(i.myRating) - 1, 4); if (b >= 0) ratingDist[b]++; });
  var maxR = Math.max.apply(null, ratingDist);
  if (maxR) {
    h += '<div class="stat-section"><h2>Beoordelingen verdeling</h2><div class="genre-bars">';
    ["1 ster", "2 sterren", "3 sterren", "4 sterren", "5 sterren"].forEach(function (lbl, i) {
      h += '<div class="gb-row"><div class="gb-name">' + lbl + '</div><div class="gb-track"><div class="gb-fill" style="width:' + Math.round(ratingDist[i] / maxR * 100) + '%;background:var(--gold)"></div></div><div class="gb-count">' + ratingDist[i] + '</div></div>';
    });
    h += '</div></div>';
  }

  w.innerHTML = h;
}
