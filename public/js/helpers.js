function esc(s) {
  return (s == null ? "" : String(s)).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function sortKey(t, ig) {
  var s = (t || "").toLowerCase().trim();
  if (ig) s = s.replace(/^(the|a|an|de|het|een)\s+/, "");
  return s.replace(/[^a-z0-9 ]/g, "").trim();
}

function fmtRuntime(min) {
  if (!min || min < 1) return "";
  var h = Math.floor(min / 60), m = min % 60;
  return h > 0 ? h + "u" + (m > 0 ? (m < 10 ? "0" + m : m) + "m" : "") : m + "m";
}

function all() { return Object.keys(state.library).map(function (k) { return state.library[k]; }); }
function owned() { return all().filter(function (i) { return i.status === "owned"; }); }
function wishlist() { return all().filter(function (i) { return i.status === "wishlist"; }); }

function miniStars(v) {
  if (!v) return "";
  var h = '<div class="mini-stars">';
  for (var i = 1; i <= 5; i++) {
    var fill = Math.max(0, Math.min(1, v - (i - 1))) * 100;
    h += '<span style="position:relative;display:inline-block;width:12px;height:12px">'
      + '<svg viewBox="0 0 24 24" fill="var(--surface-3)"><path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 18.3 5.9 21.4l1.4-6.8L2.2 9.9l6.9-.7z"/></svg>'
      + '<span style="position:absolute;inset:0;width:' + fill + '%;overflow:hidden"><svg viewBox="0 0 24 24" fill="var(--gold)" style="width:12px;height:12px"><path d="M12 2l2.9 6.3 6.9.7-5.1 4.6 1.4 6.8L12 18.3 5.9 21.4l1.4-6.8L2.2 9.9l6.9-.7z"/></svg></span></span>';
  }
  return h + '</div>';
}

function toast(msg, type) {
  var ic = type === "ok"
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/></svg>';
  var d = document.createElement("div");
  d.className = "toast " + (type || "");
  d.innerHTML = ic + esc(msg);
  document.getElementById("toastWrap").appendChild(d);
  setTimeout(function () { d.style.opacity = "0"; d.style.transition = "opacity .3s"; setTimeout(function () { d.remove(); }, 300); }, 3000);
}

function openOverlay(id) { document.getElementById(id).classList.add("open"); document.body.style.overflow = "hidden"; }
function closeOverlay(el) { if (typeof el === "string") el = document.getElementById(el); el.classList.remove("open"); document.body.style.overflow = ""; }

var arrowSvgL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>';
var arrowSvgR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>';

function initRowArrows() {
  document.querySelectorAll(".row-body").forEach(function (rb) {
    var sc = rb.querySelector(".row-scroll");
    if (!sc || sc._initDone) return;
    sc._initDone = true;
    function upd() {
      rb.classList.toggle("at-start", sc.scrollLeft < 10);
      rb.classList.toggle("at-end", sc.scrollLeft >= sc.scrollWidth - sc.clientWidth - 10);
    }
    sc.addEventListener("scroll", upd);
    upd();
    rb.querySelectorAll(".row-arrow").forEach(function (a) {
      a.addEventListener("click", function () {
        sc.scrollBy({ left: a.classList.contains("left") ? -sc.clientWidth * 0.75 : sc.clientWidth * 0.75, behavior: "smooth" });
      });
    });

    var dragging = false, startX = 0, scrollStart = 0, moved = false;
    sc.addEventListener("mousedown", function (e) {
      dragging = true; moved = false;
      startX = e.pageX; scrollStart = sc.scrollLeft;
      sc.style.cursor = "grabbing";
      sc.style.scrollBehavior = "auto";
      e.preventDefault();
    });
    window.addEventListener("mousemove", function (e) {
      if (!dragging) return;
      var dx = e.pageX - startX;
      if (Math.abs(dx) > 5) moved = true;
      sc.scrollLeft = scrollStart - dx;
    });
    window.addEventListener("mouseup", function () {
      if (!dragging) return;
      dragging = false;
      sc.style.cursor = "";
      sc.style.scrollBehavior = "";
      if (moved) {
        sc.addEventListener("click", function block(ev) { ev.stopPropagation(); ev.preventDefault(); sc.removeEventListener("click", block, true); }, true);
      }
    });
  });
}

function cardHTML(it) {
  var labelsHtml = "";
  if (it.labels && it.labels.length) {
    labelsHtml = '<div class="card-labels">';
    it.labels.forEach(function (lid) {
      var lb = state.labels.find(function (l) { return l.id === lid; });
      if (lb) labelsHtml += '<span class="card-label-tag" style="background:' + lb.color + '">' + esc(lb.name) + '</span>';
    });
    labelsHtml += '</div>';
  }
  var badge = "";
  if (it.status === "wishlist") badge = '<div class="badge-wishlist">WISHLIST</div>';

  var img = it.poster
    ? '<img src="' + poster(it.poster, "w300") + '" alt="' + esc(it.title) + '" loading="lazy">'
    : '<div class="card-noposter"><div class="np-title">' + esc(it.title) + '</div><div class="np-year">' + esc(it.year) + '</div></div>';

  return '<div class="card" onclick="openDetail(\'' + esc(it.uid) + '\')">'
    + '<div class="card-poster">' + img + labelsHtml + badge + '</div>'
    + '<div class="card-foot"><div class="cf-title">' + esc(it.title) + '</div>' + miniStars(it.myRating) + '</div></div>';
}

function buildRow(title, items, countLabel, labelId, onclick) {
  if (!items.length) return "";
  var countHtml;
  if (onclick) {
    countHtml = '<a class="count count-link" href="#" onclick="' + onclick + ';return false">' + esc(countLabel || items.length + "") + '</a>';
  } else if (labelId && items.length > 0) {
    countHtml = '<a class="count count-link" href="#" onclick="showLabelInCollection(\'' + esc(labelId) + '\');return false">' + esc(countLabel || items.length + "") + '</a>';
  } else {
    countHtml = '<span class="count">' + esc(countLabel || items.length + "") + '</span>';
  }
  var h = '<div class="row"><div class="row-head"><h2>' + esc(title) + '</h2>' + countHtml + '</div>';
  h += '<div class="row-body"><div class="row-scroll">';
  items.forEach(function (it) { h += cardHTML(it); });
  h += '</div><button class="row-arrow left">' + arrowSvgL + '</button><button class="row-arrow right">' + arrowSvgR + '</button></div></div>';
  return h;
}
