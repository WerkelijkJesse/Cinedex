var detailUid = null;

function openDetail(uid) {
  var it = state.library[uid];
  if (!it) return;
  detailUid = uid;
  var s = document.getElementById("detailSheet");
  var heroStyle = it.backdrop ? 'background-image:url(' + poster(it.backdrop, "w1280") + ')' : '';
  var heroClass = it.backdrop ? "det-hero" : "det-hero noimg";
  var posterImg = it.poster ? '<img class="det-poster" src="' + poster(it.poster, "w300") + '" alt="">' : '<div class="det-poster"></div>';
  var metaBits = [];
  if (it.year) metaBits.push(esc(it.year));
  if (it.director) metaBits.push(esc(it.director));
  if (it.genres && it.genres.length) metaBits.push(it.genres.slice(0, 3).map(function (g) { return '<span class="tag">' + esc(g) + '</span>'; }).join(" "));
  if (it.runtime) metaBits.push(esc(fmtRuntime(it.runtime)));

  var labelHtml = '<div class="label-pills">';
  state.labels.forEach(function (lb) {
    var isOn = it.labels && it.labels.indexOf(lb.id) !== -1;
    labelHtml += '<button class="label-pill' + (isOn ? " on" : "") + '" style="' + (isOn ? "background:" + lb.color : "") + '" onclick="toggleLabel(\'' + esc(uid) + '\',\'' + esc(lb.id) + '\')">'
      + esc(lb.name) + '</button>';
  });
  labelHtml += '</div>';

  var castHtml = "";
  if (it.cast && it.cast.length) {
    castHtml = '<div class="det-section"><h4>Cast</h4><div class="cast-scroll">';
    it.cast.slice(0, 12).forEach(function (c) {
      var img = c.profile ? '<img src="' + poster(c.profile, "w185") + '" alt="' + esc(c.name) + '">' : '<div class="cast-ph">' + esc((c.name || "?")[0]) + '</div>';
      castHtml += '<div class="cast-card">' + img + '<div class="cast-name">' + esc(c.name) + '</div><div class="cast-role">' + esc(c.character) + '</div></div>';
    });
    castHtml += '</div></div>';
  }

  s.innerHTML = '<button class="close-x" onclick="closeOverlay(detailOverlay)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>'
    + '<div class="' + heroClass + '" style="' + heroStyle + '"><div class="grad"></div></div>'
    + '<div class="det-body">'
    + '<div class="det-top">' + posterImg + '<div class="det-headings"><div class="det-title">' + esc(it.title) + '</div><div class="det-meta">' + metaBits.join(' <span style="color:var(--muted-2)">·</span> ') + '</div></div></div>'
    + (it.overview ? '<div class="det-section"><h4>Overzicht</h4><div class="det-overview">' + esc(it.overview) + '</div></div>' : '')
    + '<div class="det-section"><h4>Status</h4><div class="seg">'
    + '<button class="' + (it.status === "owned" ? "on owned" : "") + '" onclick="setStatus(\'' + esc(uid) + '\',\'owned\')">In collectie</button>'
    + '<button class="' + (it.status === "wishlist" ? "on wishlist" : "") + '" onclick="setStatus(\'' + esc(uid) + '\',\'wishlist\')">Wishlist</button>'
    + '</div></div>'
    + '<div class="det-section"><h4>Labels</h4>' + labelHtml + '</div>'
    + '<div class="det-section"><h4>Watchlists</h4>' + buildWatchlistPills(uid) + '</div>'
    + '<div class="det-section"><h4>Beoordeling</h4>' + buildStars(uid) + '</div>'
    + '<div class="det-section"><h4>Notities</h4><textarea class="notes" placeholder="Persoonlijke notities..." onchange="saveNotes(\'' + esc(uid) + '\',this.value)">' + esc(it.notes || "") + '</textarea></div>'
    + castHtml
    + '<div class="det-foot">'
    + '<button class="txt-btn" onclick="removeFilm(\'' + esc(uid) + '\')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg> Verwijderen</button>'
    + '</div></div>';
  openOverlay("detailOverlay");
}

function setStatus(uid, s) {
  var it = state.library[uid];
  if (!it) return;
  it.status = it.status === s ? "none" : s;
  saveFilm(uid);
  openDetail(uid);
  render();
}

function toggleLabel(uid, labelId) {
  var it = state.library[uid];
  if (!it) return;
  if (!it.labels) it.labels = [];
  var idx = it.labels.indexOf(labelId);
  if (idx === -1) it.labels.push(labelId);
  else it.labels.splice(idx, 1);
  saveFilm(uid);
  openDetail(uid);
}

function saveNotes(uid, val) {
  var it = state.library[uid];
  if (it) { it.notes = val; saveFilm(uid); }
}

function removeFilm(uid) {
  if (!confirm("Weet je zeker dat je deze film wilt verwijderen?")) return;
  delete state.library[uid];
  deleteFilmFromServer(uid);
  closeOverlay("detailOverlay");
  render();
  toast("Film verwijderd", "ok");
}

function buildStars(uid) {
  var it = state.library[uid];
  var v = it ? it.myRating : 0;
  var h = '<div class="stars">';
  for (var i = 1; i <= 5; i++) {
    var fill = Math.max(0, Math.min(1, v - (i - 1))) * 100;
    h += '<div class="star-slot">'
      + '<svg class="base" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 18.3 5.9 21.4l1.4-6.8L2.2 9.9l6.9-.7z"/></svg>'
      + '<div class="sh" style="width:' + fill + '%"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 18.3 5.9 21.4l1.4-6.8L2.2 9.9l6.9-.7z"/></svg></div>'
      + '<div class="star-half l" onclick="rateStar(\'' + esc(uid) + '\',' + i + ',0.5)"></div>'
      + '<div class="star-half r" onclick="rateStar(\'' + esc(uid) + '\',' + i + ',1)"></div>'
      + '</div>';
  }
  h += (v ? '<span class="rate-val">' + v.toFixed(1) + '</span><span class="rate-clear" onclick="rateStar(\'' + esc(uid) + '\',0,0)">Wis</span>' : '') + '</div>';
  return h;
}

function rateStar(uid, star, half) {
  var it = state.library[uid];
  if (!it) return;
  it.myRating = star === 0 ? 0 : (star - 1 + half);
  saveFilm(uid);
  openDetail(uid);
}

function buildWatchlistPills(uid) {
  if (!state.watchlists.length) return '<div class="label-pills"><span style="color:var(--muted);font-size:13px">Maak watchlists aan via Instellingen</span></div>';
  var h = '<div class="label-pills">';
  state.watchlists.forEach(function (wl) {
    var isOn = wl.films && wl.films.indexOf(uid) !== -1;
    h += '<button class="label-pill' + (isOn ? " on" : "") + '" style="' + (isOn ? "background:" + wl.color : "") + '" onclick="toggleWatchlist(\'' + esc(uid) + '\',\'' + esc(wl.id) + '\')">'
      + esc(wl.name) + '</button>';
  });
  h += '</div>';
  return h;
}

function toggleWatchlist(uid, wlId) {
  var wl = state.watchlists.find(function (w) { return w.id === wlId; });
  if (!wl) return;
  if (!wl.films) wl.films = [];
  var idx = wl.films.indexOf(uid);
  if (idx === -1) wl.films.push(uid);
  else wl.films.splice(idx, 1);
  saveWatchlists();
  openDetail(uid);
  render();
}
