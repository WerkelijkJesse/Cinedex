var searchTimer;

function openSearch() {
  if (!state.settings.tmdbKey) { toast("Stel eerst een TMDB API key in via Instellingen", "err"); openSettings(); return; }
  openOverlay("searchOverlay");
  setTimeout(function () { document.getElementById("searchInput").focus(); }, 60);
}

document.getElementById("searchInput").addEventListener("input", function () {
  clearTimeout(searchTimer);
  var q = this.value.trim();
  if (q.length < 2) { document.getElementById("searchResults").innerHTML = '<div class="search-hint">Begin te typen om films te zoeken</div>'; return; }
  document.getElementById("searchResults").innerHTML = '<div style="padding:30px;text-align:center"><div class="spinner"></div></div>';
  searchTimer = setTimeout(function () { doSearch(q); }, 400);
});

function doSearch(q) {
  tmdbFetch("/search/movie", { query: q }).then(function (data) {
    var res = data.results || [];
    if (!res.length) { document.getElementById("searchResults").innerHTML = '<div class="search-hint">Geen resultaten voor "' + esc(q) + '"</div>'; return; }
    var h = "";
    res.slice(0, 15).forEach(function (m) {
      var yr = m.release_date ? m.release_date.slice(0, 4) : "";
      var inLib = !!state.library["m:" + m.id];
      var img = m.poster_path ? '<img class="sr-poster" src="' + poster(m.poster_path, "w92") + '" alt="">' : '<div class="sr-poster"></div>';
      h += '<div class="sr-item" onclick="addFromSearch(' + m.id + ')">'
        + img
        + '<div class="sr-body"><div class="sr-title">' + esc(m.title) + '</div><div class="sr-sub">' + esc(yr) + '</div></div>'
        + '<div class="sr-add' + (inLib ? " added" : "") + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' + (inLib ? '<path d="M20 6 9 17l-5-5"/>' : '<path d="M12 5v14M5 12h14"/>') + '</svg></div>'
        + '</div>';
    });
    document.getElementById("searchResults").innerHTML = h;
  }).catch(function (e) {
    document.getElementById("searchResults").innerHTML = '<div class="search-hint">Fout bij zoeken: ' + esc(String(e)) + '</div>';
  });
}

function addFromSearch(tmdbId) {
  var uid = "m:" + tmdbId;
  if (state.library[uid]) { toast(state.library[uid].title + " zit al in je collectie", "err"); openDetail(uid); closeOverlay("searchOverlay"); return; }
  tmdbFetch("/movie/" + tmdbId, { append_to_response: "credits" }).then(function (m) {
    var cast = (m.credits && m.credits.cast || []).slice(0, 20).map(function (c) {
      return { id: c.id, name: c.name, character: c.character, profile: c.profile_path };
    });
    var genres = (m.genres || []).map(function (g) { return g.name; });
    var director = "";
    if (m.credits && m.credits.crew) {
      var d = m.credits.crew.find(function (c) { return c.job === "Director"; });
      if (d) director = d.name;
    }
    state.library[uid] = {
      uid: uid, tmdbId: tmdbId, type: "movie",
      title: m.title || m.original_title, year: m.release_date ? m.release_date.slice(0, 4) : "",
      poster: m.poster_path, backdrop: m.backdrop_path,
      overview: m.overview || "", genres: genres, runtime: m.runtime,
      director: director, cast: cast,
      status: "owned", labels: [], myRating: 0, notes: "",
      addedAt: new Date().toISOString()
    };
    saveFilm(uid);
    toast(m.title + " toegevoegd", "ok");
    doSearch(document.getElementById("searchInput").value.trim());
    render();
  }).catch(function (e) { toast("Kon film niet ophalen: " + e, "err"); });
}
