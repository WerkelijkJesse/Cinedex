// Read-only mode via ?readonly query param
var READONLY = location.search.indexOf("readonly") !== -1;
if (READONLY) document.body.classList.add("readonly");

// Topbar solid on scroll
window.addEventListener("scroll", function () {
  document.getElementById("topbar").classList.toggle("solid", window.scrollY > 40);
});

// Keyboard shortcuts
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    var overlays = document.querySelectorAll(".overlay.open");
    if (overlays.length) closeOverlay(overlays[overlays.length - 1]);
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); openSearch(); }
});

// Auth UI
function updateAuthUI() {
  var btn = document.getElementById("authBtn");
  if (!btn) return;
  if (_loggedIn) {
    btn.title = "Uitloggen";
    btn.setAttribute("aria-label", "Uitloggen");
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>';
  } else if (_hasPassword) {
    btn.title = "Inloggen";
    btn.setAttribute("aria-label", "Inloggen");
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  } else {
    btn.title = "Wachtwoord instellen";
    btn.setAttribute("aria-label", "Wachtwoord instellen");
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="var(--muted)" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
  }
}

function openLoginOverlay() {
  var c = document.getElementById("loginContent");
  if (_loggedIn && _hasPassword) {
    logout();
    return;
  }
  if (_loggedIn && !_hasPassword) {
    c.innerHTML = '<h2 style="margin-bottom:8px">Wachtwoord instellen</h2>'
      + '<p style="color:var(--muted);margin-bottom:16px;font-size:14px">Stel een wachtwoord in om je collectie te beschermen. Zonder wachtwoord kan iedereen bewerken.</p>'
      + '<input type="password" id="loginPw" placeholder="Nieuw wachtwoord" style="width:100%;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:8px;color:var(--text);font-size:14px;margin-bottom:12px">'
      + '<input type="password" id="loginPw2" placeholder="Bevestig wachtwoord" style="width:100%;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:8px;color:var(--text);font-size:14px;margin-bottom:16px">'
      + '<button class="btn" onclick="doSetPassword()" style="width:100%">Wachtwoord instellen</button>';
  } else if (_hasPassword && !_loggedIn) {
    c.innerHTML = '<h2 style="margin-bottom:8px">Inloggen</h2>'
      + '<p style="color:var(--muted);margin-bottom:16px;font-size:14px">Log in om je collectie te bewerken.</p>'
      + '<input type="password" id="loginPw" placeholder="Wachtwoord" style="width:100%;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:8px;color:var(--text);font-size:14px;margin-bottom:16px">'
      + '<button class="btn" onclick="doLogin()" style="width:100%">Inloggen</button>';
  } else {
    c.innerHTML = '<h2 style="margin-bottom:8px">Wachtwoord instellen</h2>'
      + '<p style="color:var(--muted);margin-bottom:16px;font-size:14px">Stel een wachtwoord in om je collectie te beschermen.</p>'
      + '<input type="password" id="loginPw" placeholder="Nieuw wachtwoord" style="width:100%;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:8px;color:var(--text);font-size:14px;margin-bottom:12px">'
      + '<input type="password" id="loginPw2" placeholder="Bevestig wachtwoord" style="width:100%;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:8px;color:var(--text);font-size:14px;margin-bottom:16px">'
      + '<button class="btn" onclick="doSetPassword()" style="width:100%">Wachtwoord instellen</button>';
  }
  openOverlay("loginOverlay");
  setTimeout(function () { document.getElementById("loginPw").focus(); }, 60);
}

function doLogin() {
  var pw = document.getElementById("loginPw").value;
  if (!pw) { toast("Vul een wachtwoord in", "err"); return; }
  login(pw).then(function (ok) {
    if (ok) closeOverlay("loginOverlay");
  });
}

function doSetPassword() {
  var pw = document.getElementById("loginPw").value;
  var pw2 = document.getElementById("loginPw2").value;
  if (!pw) { toast("Vul een wachtwoord in", "err"); return; }
  if (pw !== pw2) { toast("Wachtwoorden komen niet overeen", "err"); return; }
  if (pw.length < 4) { toast("Wachtwoord moet minimaal 4 tekens zijn", "err"); return; }
  setPassword(pw).then(function (ok) {
    if (ok) closeOverlay("loginOverlay");
  });
}

// Enter key on password fields
document.addEventListener("keydown", function (e) {
  if (e.key === "Enter" && document.getElementById("loginOverlay").classList.contains("open")) {
    if (_hasPassword) doLogin();
    else doSetPassword();
  }
});

// Init: load state + check auth, then render
loadState().then(function () {
  return checkAuth();
}).then(function () {
  render();
}).catch(function (e) {
  console.error("Failed to load state:", e);
  toast("Kon data niet laden van server", "err");
});
