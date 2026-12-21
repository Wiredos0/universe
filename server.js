const express = require("express");
const session = require("express-session");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const rateLimit = require("express-rate-limit");
const { Readable } = require("node:stream");

const app = express();
const PORT = process.env.PORT || 3000;

const SITE_PASSWORD = process.env.SITE_PASSWORD;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (
  !SITE_PASSWORD ||
  !ADMIN_PASSWORD ||
  !SESSION_SECRET ||
  !process.env.CLOUDINARY_URL
) {
  console.error("Missing required environment variables.");
  process.exit(1);
}

cloudinary.config({ secure: true });

app.set("trust proxy", 1);
app.disable("x-powered-by");

// SECURITY HEADERS
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");

  if (req.path === "/" || req.path.endsWith(".html")) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
  }

  next();
});

app.use(express.json({ limit: "20kb" }));

// SESSION
app.use(session({
  name: "ayesha_universe_session",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  proxy: true,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production"
  }
}));

// FRESH PAGE LOAD LOCK
app.post("/api/lock", (req, res) => {
  const origin = req.get("origin");

  if (!origin || new URL(origin).host !== req.get("host")) {
    return res.status(403).json({
      error: "Invalid request origin."
    });
  }

  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({
        error: "Could not lock the website."
      });
    }

    res.clearCookie("ayesha_universe_session", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    });

    res.set("Cache-Control", "no-store");
    res.json({ ok: true });
  });
});

// STATIC WEBSITE
app.use(express.static(path.join(__dirname, "public"), {
  etag: false,
  maxAge: 0
}));

// RATE LIMITERS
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

// AUTHENTICATION
function requireAuth(req, res, next) {
  if (req.session?.authenticated) {
    return next();
  }

  return res.status(401).json({
    error: "Please unlock the universe first."
  });
}

function requireAdmin(req, res, next) {
  if (
    req.session?.authenticated &&
    req.session?.adminAuthenticated
  ) {
    return next();
  }

  return res.status(401).json({
    error: "Admin access is required."
  });
}

// SAME ORIGIN PROTECTION
function sameOrigin(req, res, next) {
  const origin = req.get("origin");

  if (!origin) {
    return res.status(403).json({
      error: "Request origin is missing."
    });
  }

  try {
    if (new URL(origin).host !== req.get("host")) {
      return res.status(403).json({
        error: "Invalid request origin."
      });
    }
  } catch {
    return res.status(403).json({
      error: "Invalid request origin."
    });
  }

  next();
}

// IMAGE SIGNATURE VALIDATION
function isAllowedImage(buffer) {
  if (!buffer || buffer.length < 12) return false;

  const jpeg =
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const png = buffer.subarray(0, 8).equals(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  );

  const gif =
    buffer.toString("ascii", 0, 6) === "GIF87a" ||
    buffer.toString("ascii", 0, 6) === "GIF89a";

  const webp =
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";

  return jpeg || png || gif || webp;
}

// UPLOAD CONFIGURATION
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

    if (allowed.has(file.mimetype)) {
      return cb(null, true);
    }

    cb(new Error("Only JPG, PNG, WEBP, and GIF images are allowed."));
  }
});

// WEBSITE LOGIN
app.post(
  "/api/login",
  sameOrigin,
  loginLimiter,
  (req, res) => {
    const password = String(req.body?.password || "");

    if (password.length > 200) {
      return res.status(400).json({
        error: "Invalid password."
      });
    }

    if (password !== SITE_PASSWORD) {
      return res.status(401).json({
        error: "That password isn't right. Try again, love."
      });
    }

    req.session.regenerate(err => {
      if (err) {
        return res.status(500).json({
          error: "Login could not be completed."
        });
      }

      req.session.authenticated = true;

      req.session.save(saveError => {
        if (saveError) {
          return res.status(500).json({
            error: "Login could not be completed."
          });
        }

        res.set("Cache-Control", "no-store");
        res.json({ ok: true });
      });
    });
  }
);

// WEBSITE LOGOUT
app.post("/api/logout", sameOrigin, (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({
        error: "Logout failed."
      });
    }

    res.clearCookie("ayesha_universe_session");

    res.json({ ok: true });
  });
});

// SESSION STATUS
app.get("/api/session", (req, res) => {
  res.set("Cache-Control", "no-store");

  res.json({
    authenticated: !!req.session?.authenticated,
    isAdmin: !!req.session?.adminAuthenticated
  });
});

// ADMIN LOGIN
app.post(
  "/api/admin/login",
  sameOrigin,
  requireAuth,
  adminLimiter,
  (req, res) => {
    const password = String(req.body?.password || "");

    if (
      password.length > 200 ||
      password !== ADMIN_PASSWORD
    ) {
      return res.status(401).json({
        error: "Admin password is incorrect."
      });
    }

    req.session.adminAuthenticated = true;

    req.session.save(err => {
      if (err) {
        return res.status(500).json({
          error: "Admin login could not be completed."
        });
      }

      res.json({ ok: true });
    });
  }
);

// ADMIN LOGOUT
app.post(
  "/api/admin/logout",
  sameOrigin,
  requireAuth,
  (req, res) => {
    req.session.adminAuthenticated = false;

    req.session.save(err => {
      if (err) {
        return res.status(500).json({
          error: "Could not log out of admin."
        });
      }

      res.json({ ok: true });
    });
  }
);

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
      .sort((a, b) =>
        a.created_at.localeCompare(b.created_at)
      )
      .map(asset => ({
        id: asset.public_id,
        url: `/api/photo/${encodeURIComponent(asset.public_id)}`
      }));

    res.set("Cache-Control", "private, no-store");
    res.json(photos);

  } catch (err) {
    console.error("Cloudinary photo listing failed:", err.message);

    res.status(503).json({
      error: "Photos are temporarily unavailable."
    });
  }
});

// PRIVATE PHOTO DELIVERY
app.get("/api/photo/:id(*)", requireAuth, async (req, res) => {
  const publicId = req.params.id;

  if (
    !publicId ||
    !publicId.startsWith("ayesha-universe/") ||
    publicId.length > 250 ||
    publicId.includes("..")
  ) {
    return res.status(400).end();
  }

  try {
    const signedUrl = cloudinary.url(publicId, {
      secure: true,
      resource_type: "image",
      type: "authenticated",
      sign_url: true
    });

    const upstream = await fetch(signedUrl);

    if (!upstream.ok || !upstream.body) {
      return res.status(404).end();
    }

    res.set({
      "Content-Type":
        upstream.headers.get("content-type") ||
        "application/octet-stream",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff"
    });

    Readable.fromWeb(upstream.body).pipe(res);

  } catch (err) {
    console.error("Private photo delivery failed:", err.message);

    if (!res.headersSent) {
      res.status(502).end();
    }
  }
});

// ADMIN PHOTO UPLOAD
app.post(
  "/api/admin/upload",
  sameOrigin,
  requireAdmin,
  (req, res, next) => {
    upload.array("photos", 10)(req, res, err => {
      if (err) {
        return res.status(400).json({
          error: err.message
        });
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

    if (req.files.some(file => !isAllowedImage(file.buffer))) {
      return res.status(400).json({
        error: "One or more files are not valid images."
      });
    }

    try {
      const uploaded = await Promise.all(
        req.files.map(file =>
          new Promise((resolve, reject) => {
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
          })
        )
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
app.delete(
  "/api/admin/photos",
  sameOrigin,
  requireAdmin,
  async (req, res) => {
    const publicId = String(req.body?.id || "");

    if (
      !publicId.startsWith("ayesha-universe/") ||
      publicId.length > 250 ||
      publicId.includes("..")
    ) {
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

      if (
        result.result !== "ok" &&
        result.result !== "not found"
      ) {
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
  }
);

// WEBSITE ROUTE
app.get("*", (req, res) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate");

  res.sendFile(
    path.join(__dirname, "public", "index.html")
  );
});

// ERROR HANDLER
app.use((err, req, res, next) => {
  console.error("Request error:", err.message);

  res.status(400).json({
    error: "The request could not be completed."
  });
});

// START SERVER
app.listen(PORT, () => {
  console.log(`Ayesha's Little Universe listening on ${PORT}`);
});
