const express = require("express");
const session = require("express-session");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const SITE_PASSWORD = process.env.SITE_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SITE_PASSWORD || !SESSION_SECRET) {
  console.error("Missing SITE_PASSWORD or SESSION_SECRET environment variable.");
  process.exit(1);
}

app.use(express.json({ limit: "20kb" }));
app.use(session({
  name: "ayesha_universe_session",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 12
  }
}));

app.use(express.static(path.join(__dirname, "public")));

function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated) return next();
  return res.status(401).json({ error: "Please unlock the universe first." });
}

app.post("/api/login", (req, res) => {
  const password = String(req.body?.password || "");
  if (password.length > 200) return res.status(400).json({ error: "Invalid password." });
  if (password !== SITE_PASSWORD) return res.status(401).json({ error: "That password isn't right. Try again, love." });
  req.session.authenticated = true;
  res.json({ ok: true });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/session", (req, res) => {
  res.json({ authenticated: !!req.session?.authenticated });
});

// Photos are deliberately NOT served as public static files.
// Place image files in /private-photos; this endpoint streams them only to logged-in visitors.
app.get("/api/photos", requireAuth, (req, res) => {
  const dir = path.join(__dirname, "private-photos");
  const allowed = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
  const files = fs.readdirSync(dir)
    .filter(name => allowed.has(path.extname(name).toLowerCase()))
    .sort((a,b) => a.localeCompare(b))
    .map(name => ({ name, url: "/api/photo/" + encodeURIComponent(name) }));
  res.json(files);
});

app.get("/api/photo/:name", requireAuth, (req, res) => {
  const name = path.basename(req.params.name);
  const file = path.join(__dirname, "private-photos", name);
  const allowed = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);
  if (!allowed.has(path.extname(name).toLowerCase()) || !fs.existsSync(file)) {
    return res.sendStatus(404);
  }
  res.sendFile(file);
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => console.log(`Ayesha's Little Universe listening on ${PORT}`));
