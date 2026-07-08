const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");

app.set("trust proxy", 1);
app.use(express.json({ limit: "10mb" }));

// Rate limiting
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 100,
  message: { error: "Too many requests, try again later" },
  standardHeaders: true, legacyHeaders: false
});
const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 300,
  message: { error: "Too many requests, try again later" },
  standardHeaders: true, legacyHeaders: false
});

// Static files
const isDev = process.env.NODE_ENV !== "production";
app.use(express.static(path.join(__dirname, "public"), {
  etag: !isDev, maxAge: isDev ? 0 : "1h",
  setHeaders: function (res) { if (isDev) res.set("Cache-Control", "no-store"); }
}));

// --- Data layer ---
function dataFile(collection) {
  const safe = (collection || "library").replace(/[^a-z0-9_-]/gi, "");
  return path.join(DATA_DIR, safe + ".json");
}

function readData(collection) {
  try {
    return JSON.parse(fs.readFileSync(dataFile(collection), "utf8"));
  } catch {
    return { settings: { tmdbKey: "", ignoreArticles: true }, labels: [], library: {}, watchlists: [], nextLabelId: 10 };
  }
}

function writeData(collection, data) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(dataFile(collection), JSON.stringify(data, null, 2), "utf8");
}

function col(req) { return req.query.col || "library"; }

// --- Auth ---
function hashPassword(pw) {
  return crypto.createHash("sha256").update(pw).digest("hex");
}

// Active tokens: { token: { collection, expires } }
const tokens = {};

function requireAuth(req, res, next) {
  const collection = col(req);
  const data = readData(collection);
  if (!data.passwordHash) return next();

  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token || !tokens[token] || tokens[token].collection !== collection) {
    return res.status(401).json({ error: "Niet ingelogd" });
  }
  if (tokens[token].expires < Date.now()) {
    delete tokens[token];
    return res.status(401).json({ error: "Sessie verlopen" });
  }
  next();
}

// Set password for a collection
app.post("/api/auth/set-password", writeLimiter, (req, res) => {
  const collection = col(req);
  const data = readData(collection);
  const { password, currentPassword } = req.body;

  if (data.passwordHash && hashPassword(currentPassword || "") !== data.passwordHash) {
    return res.status(403).json({ error: "Huidig wachtwoord onjuist" });
  }
  if (!password || password.length < 4) {
    return res.status(400).json({ error: "Wachtwoord moet minimaal 4 tekens zijn" });
  }

  data.passwordHash = hashPassword(password);
  writeData(collection, data);

  const token = crypto.randomBytes(32).toString("hex");
  tokens[token] = { collection, expires: Date.now() + 7 * 24 * 60 * 60 * 1000 };
  res.json({ ok: true, token });
});

// Login
app.post("/api/auth/login", writeLimiter, (req, res) => {
  const collection = col(req);
  const data = readData(collection);

  if (!data.passwordHash) {
    return res.json({ ok: true, token: null, noPassword: true });
  }

  if (hashPassword(req.body.password || "") !== data.passwordHash) {
    return res.status(401).json({ error: "Wachtwoord onjuist" });
  }

  const token = crypto.randomBytes(32).toString("hex");
  tokens[token] = { collection, expires: Date.now() + 7 * 24 * 60 * 60 * 1000 };
  res.json({ ok: true, token });
});

// Check auth status
app.get("/api/auth/status", readLimiter, (req, res) => {
  const collection = col(req);
  const data = readData(collection);
  const hasPassword = !!data.passwordHash;

  const token = req.headers.authorization?.replace("Bearer ", "");
  const loggedIn = !hasPassword || (token && tokens[token]?.collection === collection && tokens[token]?.expires > Date.now());

  res.json({ hasPassword, loggedIn: !!loggedIn });
});

// --- API routes ---

app.get("/api/collections", readLimiter, (_req, res) => {
  const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith(".json"));
  res.json(files.map(f => f.replace(".json", "")));
});

app.get("/api/state", readLimiter, (req, res) => {
  const data = readData(col(req));
  delete data.passwordHash;
  res.json(data);
});

app.put("/api/state", writeLimiter, requireAuth, (req, res) => {
  const data = readData(col(req));
  const pw = data.passwordHash;
  const newData = req.body;
  if (pw) newData.passwordHash = pw;
  writeData(col(req), newData);
  res.json({ ok: true });
});

app.get("/api/films", readLimiter, (req, res) => {
  res.json(readData(col(req)).library);
});

app.put("/api/films/:uid", writeLimiter, requireAuth, (req, res) => {
  const data = readData(col(req));
  data.library[req.params.uid] = req.body;
  writeData(col(req), data);
  res.json({ ok: true });
});

app.delete("/api/films/:uid", writeLimiter, requireAuth, (req, res) => {
  const data = readData(col(req));
  delete data.library[req.params.uid];
  writeData(col(req), data);
  res.json({ ok: true });
});

app.post("/api/films/bulk", writeLimiter, requireAuth, (req, res) => {
  const data = readData(col(req));
  const films = req.body.films || {};
  let added = 0;
  for (const [uid, film] of Object.entries(films)) {
    if (!data.library[uid]) { data.library[uid] = film; added++; }
  }
  writeData(col(req), data);
  res.json({ ok: true, added, total: Object.keys(data.library).length });
});

app.put("/api/settings", writeLimiter, requireAuth, (req, res) => {
  const data = readData(col(req));
  data.settings = { ...data.settings, ...req.body };
  writeData(col(req), data);
  res.json({ ok: true });
});

app.get("/api/labels", readLimiter, (req, res) => {
  res.json(readData(col(req)).labels);
});

app.put("/api/labels", writeLimiter, requireAuth, (req, res) => {
  const data = readData(col(req));
  data.labels = req.body.labels;
  if (req.body.nextLabelId) data.nextLabelId = req.body.nextLabelId;
  writeData(col(req), data);
  res.json({ ok: true });
});

app.get("/api/watchlists", readLimiter, (req, res) => {
  res.json(readData(col(req)).watchlists || []);
});

app.put("/api/watchlists", writeLimiter, requireAuth, (req, res) => {
  const data = readData(col(req));
  data.watchlists = req.body.watchlists;
  writeData(col(req), data);
  res.json({ ok: true });
});

app.post("/api/films/bulk-label", writeLimiter, requireAuth, (req, res) => {
  const data = readData(col(req));
  const { uids, labelId, action } = req.body;
  let updated = 0;
  for (const uid of uids) {
    const film = data.library[uid];
    if (!film) continue;
    if (!film.labels) film.labels = [];
    const idx = film.labels.indexOf(labelId);
    if (action === "add" && idx === -1) { film.labels.push(labelId); updated++; }
    else if (action === "remove" && idx !== -1) { film.labels.splice(idx, 1); updated++; }
  }
  writeData(col(req), data);
  res.json({ ok: true, updated });
});

// Barcode lookup proxy (avoids CORS, tries multiple sources)
app.get("/api/barcode/:code", readLimiter, async (req, res) => {
  const code = req.params.code.replace(/[^0-9]/g, "");
  if (!code) return res.json({ title: null });

  // Source 1: UPC ItemDB
  try {
    const r = await fetch("https://api.upcitemdb.com/prod/trial/lookup?upc=" + code);
    const data = await r.json();
    if (data.items && data.items.length && data.items[0].title) {
      return res.json({ title: data.items[0].title });
    }
  } catch {}

  // Source 2: Open Food Facts (sometimes has media)
  try {
    const r = await fetch("https://world.openfoodfacts.org/api/v0/product/" + code + ".json");
    const data = await r.json();
    if (data.status === 1 && data.product?.product_name) {
      return res.json({ title: data.product.product_name });
    }
  } catch {}

  res.json({ title: null });
});

// Named collection route
app.get("/:collection", (req, res) => {
  const c = req.params.collection;
  if (c.includes(".") || c === "api") return res.status(404).end();
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`CINEDEX server running on http://localhost:${PORT}`);
  console.log(`Collections:`);
  try {
    fs.readdirSync(DATA_DIR).filter(f => f.endsWith(".json") && f !== "library.json").forEach(f => {
      console.log(`  http://localhost:${PORT}/${f.replace(".json", "")}`);
    });
  } catch {}
});
