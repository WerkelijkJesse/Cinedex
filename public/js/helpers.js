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

function isReadonly() { return document.body.classList.contains("readonly"); }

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

function toggleWatched(uid) {
  var it = state.library[uid];
  if (!it) return;
  it.watched = !it.watched;
  saveFilm(uid);
  render();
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
      if (e.target.closest && e.target.closest('.card[draggable="true"]')) return;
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

function cardHTML(it, draggable, watchedToggle) {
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

  var watchedBtn = "";
  if (watchedToggle) {
    watchedBtn = '<button class="card-watched-btn' + (it.watched ? " checked" : "") + '" onclick="event.stopPropagation();toggleWatched(\'' + esc(it.uid) + '\')" title="' + (it.watched ? "Gezien — klik om te resetten" : "Markeer als gezien") + '">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg></button>';
  }

  var img = it.poster
    ? '<img src="' + poster(it.poster, "w300") + '" alt="' + esc(it.title) + '" loading="lazy">'
    : '<div class="card-noposter"><div class="np-title">' + esc(it.title) + '</div><div class="np-year">' + esc(it.year) + '</div></div>';

  return '<div class="card' + (draggable ? ' card-drag' : '') + (watchedToggle && it.watched ? ' card-watched' : '') + '" onclick="openDetail(\'' + esc(it.uid) + '\')"' + (draggable ? ' draggable="true" data-uid="' + esc(it.uid) + '"' : '') + '>'
    + '<div class="card-poster">' + img + labelsHtml + badge + watchedBtn + '</div>'
    + '<div class="card-foot"><div class="cf-title">' + esc(it.title) + '</div>' + miniStars(it.myRating) + '</div></div>';
}

function buildRow(title, items, countLabel, labelId, onclick, opts) {
  opts = opts || {};
  if (!items.length) return "";
  var countHtml;
  if (onclick) {
    countHtml = '<a class="count count-link" href="#" onclick="' + onclick + 'return false">' + esc(countLabel || items.length + "") + '</a>';
  } else if (labelId && items.length > 0) {
    countHtml = '<a class="count count-link" href="#" onclick="showLabelInCollection(\'' + esc(labelId) + '\');return false">' + esc(countLabel || items.length + "") + '</a>';
  } else {
    countHtml = '<span class="count">' + esc(countLabel || items.length + "") + '</span>';
  }
  var h = '<div class="row"><div class="row-head"><h2>' + esc(title) + '</h2>' + countHtml + (opts.sortHtml || "") + '</div>';
  h += '<div class="row-body"><div class="row-scroll"' + (opts.dragScope ? ' data-drag-scope="' + esc(opts.dragScope) + '"' : '') + '>';
  items.forEach(function (it) { h += cardHTML(it, !!opts.dragScope, !!opts.watchedToggle); });
  h += '</div><button class="row-arrow left">' + arrowSvgL + '</button><button class="row-arrow right">' + arrowSvgR + '</button></div></div>';
  return h;
}

/* Homepage row order (merged labels + watchlists) */
function homeRowOrder() {
  var items = [];
  state.labels.forEach(function (lb, i) {
    items.push({ type: "label", id: lb.id, ref: lb, order: (typeof lb.homeOrder === "number" ? lb.homeOrder : i) });
  });
  (state.watchlists || []).forEach(function (wl, i) {
    items.push({ type: "watchlist", id: wl.id, ref: wl, order: (typeof wl.homeOrder === "number" ? wl.homeOrder : 1000 + i) });
  });
  items.sort(function (a, b) { return a.order - b.order; });
  return items;
}

function nextHomeOrder() {
  var items = homeRowOrder();
  var max = -1;
  items.forEach(function (it) { if (it.order > max) max = it.order; });
  return max + 1;
}

function normalizeHomeRowOrder() {
  var items = homeRowOrder();
  items.forEach(function (it, i) { it.ref.homeOrder = i; });
  return items;
}

function moveHomeRow(type, id, dir) {
  var items = normalizeHomeRowOrder();
  var idx = items.findIndex(function (it) { return it.type === type && it.id === id; });
  var swapWith = idx + dir;
  if (idx === -1 || swapWith < 0 || swapWith >= items.length) return;
  var tmp = items[idx].ref.homeOrder;
  items[idx].ref.homeOrder = items[swapWith].ref.homeOrder;
  items[swapWith].ref.homeOrder = tmp;
  saveLabels();
  saveWatchlists();
  openSettings();
  render();
}

function toggleLabelHome(id) {
  var lb = state.labels.find(function (l) { return l.id === id; });
  if (!lb) return;
  lb.hidden = !lb.hidden;
  saveLabels();
  openSettings();
  render();
}

/* Sorting within labels / watchlists */
var SORT_OPTIONS = [
  ["custom", "Handmatig"],
  ["title", "A-Z"],
  ["title-desc", "Z-A"],
  ["year-desc", "Jaar (nieuw)"],
  ["year", "Jaar (oud)"],
  ["rating", "Rating (hoog)"],
  ["added", "Recent toegevoegd"]
];

function sortItems(items, mode, orderArr) {
  var arr = items.slice();
  var ig = state.settings.ignoreArticles;
  switch (mode) {
    case "title":
      arr.sort(function (a, b) { return sortKey(a.title, ig) < sortKey(b.title, ig) ? -1 : 1; });
      break;
    case "title-desc":
      arr.sort(function (a, b) { return sortKey(a.title, ig) > sortKey(b.title, ig) ? -1 : 1; });
      break;
    case "year-desc":
      arr.sort(function (a, b) { return (b.year || 0) - (a.year || 0); });
      break;
    case "year":
      arr.sort(function (a, b) { return (a.year || 9999) - (b.year || 9999); });
      break;
    case "rating":
      arr.sort(function (a, b) { return (b.myRating || 0) - (a.myRating || 0); });
      break;
    case "added":
      arr.sort(function (a, b) { return (b.addedAt || "") > (a.addedAt || "") ? 1 : -1; });
      break;
    case "custom":
    default:
      if (orderArr && orderArr.length) {
        var idx = {};
        orderArr.forEach(function (u, i) { idx[u] = i; });
        arr.sort(function (a, b) {
          var ia = idx.hasOwnProperty(a.uid) ? idx[a.uid] : Infinity;
          var ib = idx.hasOwnProperty(b.uid) ? idx[b.uid] : Infinity;
          return ia - ib;
        });
      }
      break;
  }
  return arr;
}

function sortSelectHtml(kind, id, current) {
  var val = current || "custom";
  var h = '<select class="col-select" style="margin-left:auto;min-width:150px;padding:6px 10px;font-size:12.5px" onclick="event.stopPropagation()" onchange="setSectionSort(\'' + kind + '\',\'' + esc(id) + '\',this.value)">';
  SORT_OPTIONS.forEach(function (opt) {
    h += '<option value="' + opt[0] + '"' + (val === opt[0] ? " selected" : "") + '>' + opt[1] + '</option>';
  });
  h += '</select>';
  return h;
}

function setSectionSort(kind, id, value) {
  if (kind === "label") {
    var lb = state.labels.find(function (l) { return l.id === id; });
    if (lb) { lb.sort = value; saveLabels(); }
  } else if (kind === "watchlist") {
    var wl = (state.watchlists || []).find(function (w) { return w.id === id; });
    if (wl) { wl.sort = value; saveWatchlists(); }
  }
  render();
}

/* Drag-to-reorder within a label row or watchlist section */
var _dragUid = null, _dragScope = null;

function dragTargetEl(container, x, y) {
  var cards = Array.prototype.slice.call(container.querySelectorAll(".card:not(.dragging-card)"));
  var closest = null, closestDist = Infinity;
  cards.forEach(function (child) {
    var box = child.getBoundingClientRect();
    var cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    var dist = Math.hypot(x - cx, y - cy);
    if (dist < closestDist) { closestDist = dist; closest = { el: child, cx: cx }; }
  });
  if (!closest) return null;
  return x < closest.cx ? closest.el : closest.el.nextSibling;
}

function commitDragOrder(scope) {
  var order = Array.prototype.slice.call(scope.querySelectorAll(".card[data-uid]")).map(function (c) { return c.dataset.uid; });
  var parts = scope.dataset.dragScope.split(":");
  var type = parts[0], id = parts.slice(1).join(":");
  if (type === "label") {
    var lb = state.labels.find(function (l) { return l.id === id; });
    if (lb) { lb.order = order; lb.sort = "custom"; saveLabels(); }
  } else if (type === "watchlist") {
    var wl = (state.watchlists || []).find(function (w) { return w.id === id; });
    if (wl) { wl.films = order; wl.sort = "custom"; saveWatchlists(); }
  }
}

function initDragReorder() {
  document.querySelectorAll("[data-drag-scope]").forEach(function (scope) {
    if (scope._dragInit) return;
    scope._dragInit = true;

    scope.addEventListener("dragstart", function (e) {
      var card = e.target.closest && e.target.closest('.card[draggable="true"]');
      if (!card) return;
      _dragUid = card.dataset.uid;
      _dragScope = scope.dataset.dragScope;
      card.classList.add("dragging-card");
      e.dataTransfer.effectAllowed = "move";
      try { e.dataTransfer.setData("text/plain", _dragUid); } catch (err) {}
    });

    scope.addEventListener("dragend", function () {
      var card = scope.querySelector(".dragging-card");
      if (card) card.classList.remove("dragging-card");
      _dragUid = null; _dragScope = null;
    });

    scope.addEventListener("dragover", function (e) {
      if (!_dragScope || scope.dataset.dragScope !== _dragScope) return;
      e.preventDefault();
      var dragging = scope.querySelector(".dragging-card");
      if (!dragging) return;
      var afterEl = dragTargetEl(scope, e.clientX, e.clientY);
      if (afterEl == null) scope.appendChild(dragging);
      else if (afterEl !== dragging) scope.insertBefore(dragging, afterEl);
    });

    scope.addEventListener("drop", function (e) {
      if (!_dragScope || scope.dataset.dragScope !== _dragScope) return;
      e.preventDefault();
      commitDragOrder(scope);
    });
  });
}
