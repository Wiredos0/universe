
const express = require("express");
const session = require("express-session");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const rateLimit = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 3000;

const SITE_PASSWORD = process.env.SITE_PASSWORD;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SITE_PASSWORD || !ADMIN_PASSWORD || !SESSION_SECRET || !process.env.CLOUDINARY_URL) {
  console.error("Missing required environment variables.");
  process.exit(1);
}

cloudinary.config({ secure: true });

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});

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

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  standardHeaders: true,
  legacyHeaders: false
});

function requireAuth(req, res, next) {
  if (req.session?.authenticated) return next();
  return res.status(401).json({ error: "Please unlock the universe first." });
}

function requireAdmin(req, res, next) {
  if (req.session?.authenticated && req.session?.adminAuthenticated) {
    return next();
  }
  return res.status(401).json({ error: "Admin access is required." });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 10
  },
  fileFilter: (req, file, cb) => {
    const allowed = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif"
    ]);

    if (allowed.has(file.mimetype)) return cb(null, true);
    cb(new Error("Only JPG, PNG, WEBP, and GIF images are allowed."));
  }
});

// WEBSITE LOGIN
app.post("/api/login", loginLimiter, (req, res) => {
  const password = String(req.body?.password || "");

  if (password.length > 200) {
    return res.status(400).json({ error: "Invalid password." });
  }

  if (password !== SITE_PASSWORD) {
    return res.status(401).json({
      error: "That password isn't right. Try again, love."
    });
  }

  req.session.authenticated = true;
  res.json({ ok: true });
});

// LOGOUT
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

// SESSION STATUS
app.get("/api/session", (req, res) => {
  res.json({
    authenticated: !!req.session?.authenticated,
    isAdmin: !!req.session?.adminAuthenticated
  });
});

// ADMIN LOGIN
app.post("/api/admin/login", requireAuth, adminLimiter, (req, res) => {
  const password = String(req.body?.password || "");

  if (password.length > 200 || password !== ADMIN_PASSWORD) {
    return res.status(401).json({
      error: "Admin password is incorrect."
    });
  }

  req.session.adminAuthenticated = true;
  res.json({ ok: true });
});

// ADMIN LOGOUT
app.post("/api/admin/logout", requireAuth, (req, res) => {
  req.session.adminAuthenticated = false;
  res.json({ ok: true });
});

// TEMPORARY PRIVATE PHOTO URL
function makeTemporaryUrl(asset) {
  return cloudinary.utils.private_download_url(
    asset.public_id,
    asset.format,
    {
      resource_type: "image",
      type: "authenticated",
      expires_at: Math.floor(Date.now() / 1000) + 120
    }
  );
}

// GET PRIVATE PHOTOS
app.get("/api/photos", requireAuth, async (req, res) => {
  try {
    const result = await cloudinary.api.resources({
      resource_type: "image",
      type: "authenticated",
      prefix: "ayesha-universe/",
      max_results: 100
    });

    const photos = (result.resources || [])
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map(asset => ({
        id: asset.public_id,
        url: makeTemporaryUrl(asset)
      }));

    res.set("Cache-Control", "no-store");
    res.json(photos);

  } catch (err) {
    console.error("Cloudinary photo listing failed:", err.message);
    res.status(503).json({
      error: "Photos are temporarily unavailable."
    });
  }
});

// ADMIN PHOTO UPLOAD
app.post(
  "/api/admin/upload",
  requireAdmin,
  (req, res, next) => {
    upload.array("photos", 10)(req, res, err => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      next();
    });
  },
  async (req, res) => {
    if (!req.files?.length) {
      return res.status(400).json({
        error: "Choose at least one photo."
      });
    }

    try {
      const uploaded = await Promise.all(
        req.files.map(file => new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              resource_type: "image",
              type: "authenticated",
              public_id: `ayesha-universe/${crypto.randomUUID()}`,
              overwrite: false
            },
            (err, result) => {
              if (err) reject(err);
              else resolve(result);
            }
          );

          stream.end(file.buffer);
        }))
      );

      res.json({
        ok: true,
        count: uploaded.length
      });

    } catch (err) {
      console.error("Cloudinary upload failed:", err.message);
      res.status(502).json({
        error: "Upload failed. Please try again."
      });
    }
  }
);

// ADMIN PHOTO DELETE
app.delete("/api/admin/photos", requireAdmin, async (req, res) => {
  const publicId = String(req.body?.id || "");

  if (!publicId.startsWith("ayesha-universe/") || publicId.length > 250) {
    return res.status(400).json({
      error: "Invalid photo reference."
    });
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      type: "authenticated",
      invalidate: true
    });

    if (result.result !== "ok" && result.result !== "not found") {
      return res.status(502).json({
        error: "Could not delete this photo."
      });
    }

    res.json({ ok: true });

  } catch (err) {
    console.error("Cloudinary delete failed:", err.message);
    res.status(502).json({
      error: "Could not delete this photo."
    });
  }
});

// WEBSITE ROUTE
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ERROR HANDLER
app.use((err, req, res, next) => {
  console.error("Request error:", err.message);
  res.status(400).json({
    error: "The request could not be completed."
  });
});

app.listen(PORT, () => {
  console.log(`Ayesha's Little Universe listening on ${PORT}`);
});
