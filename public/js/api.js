var API_BASE = "";
var TMDB_IMG = "https://image.tmdb.org/t/p/";
var TMDB_API = "https://api.themoviedb.org/3";

var _colParam = "";
var _colName = "";
(function () {
  var p = location.pathname.replace(/^\/+|\/+$/g, "");
  if (p && p !== "index.html") {
    _colParam = "?col=" + encodeURIComponent(p);
    _colName = p;
  }
})();

var state = {
  settings: { tmdbKey: "", ignoreArticles: true },
  labels: [],
  library: {},
  watchlists: [],
  nextLabelId: 10
};

// Auth
var _authToken = sessionStorage.getItem("cinedex_token_" + _colName) || "";
var _loggedIn = false;
var _hasPassword = false;

function _authHeaders() {
  var h = { "Content-Type": "application/json" };
  if (_authToken) h["Authorization"] = "Bearer " + _authToken;
  return h;
}

function _handleAuthError(r) {
  if (r.status === 401) {
    _loggedIn = false;
    _authToken = "";
    sessionStorage.removeItem("cinedex_token_" + _colName);
    document.body.classList.add("readonly");
    toast("Sessie verlopen, log opnieuw in", "err");
    updateAuthUI();
  }
  return r;
}

var _saveTimer;

function _apiUrl(path) {
  var sep = path.indexOf("?") === -1 ? "?" : "&";
  return API_BASE + path + (_colParam ? sep + _colParam.slice(1) : "");
}

function apiGet(path) {
  return fetch(_apiUrl(path)).then(function (r) { return r.json(); });
}

function apiPut(path, body) {
  return fetch(_apiUrl(path), {
    method: "PUT",
    headers: _authHeaders(),
    body: JSON.stringify(body)
  }).then(_handleAuthError).then(function (r) { return r.json(); });
}

function apiPost(path, body) {
  return fetch(_apiUrl(path), {
    method: "POST",
    headers: _authHeaders(),
    body: JSON.stringify(body)
  }).then(_handleAuthError).then(function (r) { return r.json(); });
}

function apiDelete(path) {
  return fetch(_apiUrl(path), {
    method: "DELETE",
    headers: _authHeaders()
  }).then(_handleAuthError).then(function (r) { return r.json(); });
}

function loadState() {
  return apiGet("/api/state").then(function (data) {
    state.settings = data.settings || state.settings;
    state.labels = data.labels || [];
    state.library = data.library || {};
    state.watchlists = data.watchlists || [];
    state.nextLabelId = data.nextLabelId || 10;
    return state;
  });
}

function checkAuth() {
  return fetch(_apiUrl("/api/auth/status"), {
    headers: _authToken ? { "Authorization": "Bearer " + _authToken } : {}
  }).then(function (r) { return r.json(); }).then(function (data) {
    _hasPassword = data.hasPassword;
    _loggedIn = data.loggedIn;
    if (_hasPassword && !_loggedIn) {
      document.body.classList.add("readonly");
    } else {
      document.body.classList.remove("readonly");
    }
    updateAuthUI();
  });
}

function login(password) {
  return fetch(_apiUrl("/api/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: password })
  }).then(function (r) { return r.json().then(function (d) { return { status: r.status, data: d }; }); })
    .then(function (res) {
      if (res.status !== 200) {
        toast(res.data.error || "Login mislukt", "err");
        return false;
      }
      if (res.data.noPassword) {
        _loggedIn = true;
        _hasPassword = false;
        document.body.classList.remove("readonly");
        updateAuthUI();
        return true;
      }
      _authToken = res.data.token;
      _loggedIn = true;
      sessionStorage.setItem("cinedex_token_" + _colName, _authToken);
      document.body.classList.remove("readonly");
      updateAuthUI();
      render();
      toast("Ingelogd!", "ok");
      return true;
    });
}

function logout() {
  _authToken = "";
  _loggedIn = false;
  sessionStorage.removeItem("cinedex_token_" + _colName);
  if (_hasPassword) document.body.classList.add("readonly");
  updateAuthUI();
  render();
  toast("Uitgelogd", "ok");
}

function setPassword(password, currentPassword) {
  return fetch(_apiUrl("/api/auth/set-password"), {
    method: "POST",
    headers: _authHeaders(),
    body: JSON.stringify({ password: password, currentPassword: currentPassword })
  }).then(function (r) { return r.json().then(function (d) { return { status: r.status, data: d }; }); })
    .then(function (res) {
      if (res.status !== 200) {
        toast(res.data.error || "Kon wachtwoord niet instellen", "err");
        return false;
      }
      _authToken = res.data.token;
      _loggedIn = true;
      _hasPassword = true;
      sessionStorage.setItem("cinedex_token_" + _colName, _authToken);
      document.body.classList.remove("readonly");
      updateAuthUI();
      toast("Wachtwoord ingesteld!", "ok");
      return true;
    });
}

function save() {
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(function () {
    apiPut("/api/state", state);
  }, 300);
}

function saveFilm(uid) {
  var it = state.library[uid];
  if (it) apiPut("/api/films/" + encodeURIComponent(uid), it);
}

function deleteFilmFromServer(uid) {
  return apiDelete("/api/films/" + encodeURIComponent(uid));
}

function saveLabels() {
  apiPut("/api/labels", { labels: state.labels, nextLabelId: state.nextLabelId });
}

function saveSettings() {
  apiPut("/api/settings", state.settings);
}

function saveWatchlists() {
  apiPut("/api/watchlists", { watchlists: state.watchlists });
}

function tmdbFetch(path, params) {
  var key = state.settings.tmdbKey;
  if (!key) return Promise.reject("Geen API key");
  var url = TMDB_API + path + "?api_key=" + encodeURIComponent(key) + "&language=en-US";
  if (params) Object.keys(params).forEach(function (k) { url += "&" + k + "=" + encodeURIComponent(params[k]); });
  return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
}

function poster(path, size) {
  return path ? TMDB_IMG + (size || "w500") + path : null;
}
