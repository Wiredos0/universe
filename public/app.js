const $ = (id) => document.getElementById(id);

const pages = [
  "home",
  "memories",
  "garden",
  "letters",
  "forever",
  "admin"
];

const letters = {
  one: {
    title: "To the girl who feels like home",
    body: "Ayesha, somewhere between ordinary conversations and little moments, you became my favourite part of every day. You feel like a place my heart can rest. I hope you always know how deeply you are cherished."
  },
  two: {
    title: "A promise, in quiet words",
    body: "I cannot promise that every day will be perfect. But I can promise honesty, effort, patience, and a heart that keeps choosing you. I want to grow beside you, not just dream beside you."
  },
  three: {
    title: "On ordinary days, too",
    body: "I don't need every moment to be extraordinary. A simple hello, a random laugh, a quiet evening, or hearing about your day — even the smallest things feel special when they include you."
  }
};

let photos = [];
let isAdmin = false;
let lockInProgress = false;

// --------------------------------------------------
// ROMANTIC MEMORY GALLERY DESIGN
// --------------------------------------------------

function installMemoryStyles() {
  if ($("memoryDesignStyles")) return;

  const style = document.createElement("style");
  style.id = "memoryDesignStyles";

  style.textContent = `
    #photoGrid.memory-wall {
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: clamp(17px, 3vw, 34px);
      align-items: start;
      padding: 24px 8px 38px;
      background:
        radial-gradient(ellipse at 10% 10%, rgba(250,220,226,.35), transparent 45%),
        radial-gradient(ellipse at 90% 85%, rgba(241,225,207,.35), transparent 45%);
      border-radius: 24px;
      overflow: visible;
    }

    .memory-card {
      position: relative;
      display: block;
      width: 100%;
      min-width: 0;
      padding: 9px 9px 32px;
      border: 1px solid rgba(120,85,80,.12);
      border-radius: 3px;
      background: #fffdf9;
      box-shadow:
        0 5px 12px rgba(75,48,43,.07),
        0 18px 32px rgba(75,48,43,.10);
      transform: rotate(var(--tilt, 0deg));
      animation: memory-arrive .65s ease both;
      animation-delay: var(--delay, 0ms);
      transition:
        transform .35s ease,
        box-shadow .35s ease;
      cursor: pointer;
      text-align: left;
      overflow: visible;
    }

    .memory-card:nth-child(4n+2) {
      margin-top: 25px;
    }

    .memory-card:nth-child(4n+3) {
      margin-top: -5px;
    }

    .memory-card:nth-child(4n) {
      margin-top: 30px;
    }

    .memory-card:hover {
      z-index: 3;
      transform: translateY(-7px) rotate(0deg) scale(1.035);
      box-shadow: 0 20px 42px rgba(75,48,43,.18);
    }

    .memory-card img {
      display: block;
      width: 100%;
      aspect-ratio: var(--photo-ratio, .82);
      object-fit: cover;
      border-radius: 2px;
      background: #f2e8e4;
    }

    .memory-card::before {
      content: "";
      position: absolute;
      width: 54px;
      height: 17px;
      top: -8px;
      left: 50%;
      transform: translateX(-50%) rotate(-4deg);
      background: rgba(231,201,194,.58);
      box-shadow: 0 2px 4px rgba(80,50,45,.05);
      z-index: 2;
    }

    .memory-card:nth-child(3n)::before {
      background: rgba(226,216,185,.63);
      transform: translateX(-50%) rotate(3deg);
    }

    .memory-card:nth-child(4n)::before {
      background: rgba(218,211,224,.65);
    }

    .memory-card .memory-caption {
      position: absolute;
      left: 7px;
      right: 7px;
      bottom: 7px;
      color: #8b6967;
      font-family: Georgia, serif;
      font-size: 12px;
      font-style: italic;
      text-align: center;
      letter-spacing: .35px;
    }

    .memory-card .memory-heart {
      position: absolute;
      right: 13px;
      top: 13px;
      color: white;
      font-size: 17px;
      text-shadow: 0 1px 8px rgba(0,0,0,.5);
      pointer-events: none;
    }

    .memory-card:nth-child(5n+1) {
      --photo-ratio: .78;
    }

    .memory-card:nth-child(5n+2) {
      --photo-ratio: 1;
    }

    .memory-card:nth-child(5n+3) {
      --photo-ratio: .9;
    }

    .memory-card:nth-child(5n+4) {
      --photo-ratio: 1.12;
    }

    .memory-card:nth-child(5n) {
      --photo-ratio: .72;
    }

    .memory-card:nth-child(7n+3) {
      grid-column: span 2;
      width: 76%;
      justify-self: center;
    }

    .memory-card:nth-child(7n+3) img {
      aspect-ratio: 1.35;
    }

    .memory-card:nth-child(7n+3)::before {
      width: 70px;
    }

    @keyframes memory-arrive {
      from {
        opacity: 0;
        transform: translateY(18px) rotate(var(--tilt, 0deg));
      }
      to {
        opacity: 1;
        transform: translateY(0) rotate(var(--tilt, 0deg));
      }
    }

    .memory-empty {
      grid-column: 1 / -1;
      padding: 48px 20px;
      text-align: center;
      color: #987b78;
    }

    .memory-empty .memory-symbol {
      display: block;
      font-size: 35px;
      margin-bottom: 12px;
    }

    .memory-empty h3 {
      font-family: Georgia, serif;
      font-weight: normal;
      font-size: 22px;
      margin: 0 0 10px;
    }

    .memory-empty p {
      font-size: 13px;
      line-height: 1.7;
    }

    @media (max-width: 430px) {
      #photoGrid.memory-wall {
        gap: 16px;
        padding-left: 4px;
        padding-right: 4px;
      }

      .memory-card {
        padding: 7px 7px 27px;
      }

      .memory-card .memory-caption {
        font-size: 10px;
      }
    }

    @media (min-width: 760px) {
      #photoGrid.memory-wall {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 32px;
      }
    }

    @media (min-width: 1100px) {
      #photoGrid.memory-wall {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 35px;
      }
    }
  `;

  document.head.appendChild(style);
}

// --------------------------------------------------
// NAVIGATION
// --------------------------------------------------

function showPage(name) {
  if (!pages.includes(name)) return;

  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active-page", page.id === name);
  });

  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.page === name);
  });

  $("nav").classList.remove("nav-open");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  if (name === "memories") loadPhotos();

  if (name === "admin" && isAdmin) {
    loadAdminPhotos();
  }
}

function showApp() {
  $("loginScreen").classList.add("hidden");
  $("app").classList.remove("hidden");
  showPage("home");
}

// --------------------------------------------------
// API HELPER
// --------------------------------------------------

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...options.headers
    }
  });

  let data = {};

  try {
    data = await response.json();
  } catch (_) {}

  if (!response.ok) {
    throw new Error(data.error || "Something went wrong.");
  }

  return data;
}

// --------------------------------------------------
// PHOTO GALLERY
// --------------------------------------------------

async function loadPhotos() {
  const grid = $("photoGrid");

  installMemoryStyles();
  grid.classList.add("memory-wall");

  grid.innerHTML = `
    <div class="memory-empty">
      <span class="memory-symbol">♡</span>
      <p>Gathering our little memories…</p>
    </div>
  `;

  try {
    photos = await api("/api/photos");

    if (!photos.length) {
      grid.innerHTML = `
        <div class="memory-empty">
          <span class="memory-symbol">♡</span>
          <h3>Our story starts here</h3>
          <p>Every beautiful memory deserves a little place of its own.</p>
        </div>
      `;
      return;
    }

    const shuffled = [...photos];

    // RANDOM PHOTO ORDER
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    grid.innerHTML = shuffled.map((photo, index) => {
      const tilt = (Math.random() * 8 - 4).toFixed(2);
      const delay = Math.min(index * 65, 700);

      return `
        <button
          class="memory-card"
          type="button"
          data-photo="${escapeAttr(photo.id)}"
          style="--tilt:${tilt}deg;--delay:${delay}ms"
          aria-label="Open a memory"
        >
          <img
            src="${escapeAttr(photo.url)}"
            alt="A beautiful memory"
            loading="lazy"
          >
          <span class="memory-heart">♡</span>
          <span class="memory-caption">a little piece of us</span>
        </button>
      `;
    }).join("");

  } catch (error) {
    grid.innerHTML = `
      <div class="memory-empty">
        <span class="memory-symbol">♡</span>
        <p>${escapeHTML(error.message)}</p>
      </div>
    `;
  }
}

// --------------------------------------------------
// ADMIN PHOTO GALLERY
// --------------------------------------------------

async function loadAdminPhotos() {
  const grid = $("adminPhotoGrid");

  grid.innerHTML = "<p>Loading photos…</p>";

  try {
    photos = await api("/api/photos");

    if (!photos.length) {
      grid.innerHTML = "<p>No photos uploaded yet.</p>";
      return;
    }

    grid.innerHTML = photos.map(photo => `
      <div class="admin-photo">
        <img
          src="${escapeAttr(photo.url)}"
          alt="Private memory"
          loading="lazy"
        >

        <button
          type="button"
          class="delete-photo"
          data-delete="${escapeAttr(photo.id)}"
        >
          Delete photo
        </button>
      </div>
    `).join("");

  } catch (error) {
    grid.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
  }
}

// --------------------------------------------------
// HTML SAFETY
// --------------------------------------------------

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function escapeAttr(value) {
  return escapeHTML(value);
}

// --------------------------------------------------
// LIGHTBOX
// --------------------------------------------------

function openLightbox(url) {
  $("lightboxImage").src = url;
  $("lightbox").classList.remove("hidden");
}

function closeLightbox() {
  $("lightbox").classList.add("hidden");
  $("lightboxImage").src = "";
}

// --------------------------------------------------
// WEBSITE LOGIN
// --------------------------------------------------

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  $("loginError").textContent = "";

  try {
    await api("/api/login", {
      method: "POST",
      body: JSON.stringify({
        password: $("password").value
      })
    });

    $("password").value = "";

    showApp();

  } catch (error) {
    $("loginError").textContent = error.message;
  }
});

// PASSWORD VISIBILITY
$("togglePassword").addEventListener("click", () => {
  const input = $("password");

  input.type =
    input.type === "password" ? "text" : "password";
});

// --------------------------------------------------
// NAVIGATION EVENTS
// --------------------------------------------------

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

$("menuToggle").addEventListener("click", () => {
  $("nav").classList.toggle("nav-open");
});

// --------------------------------------------------
// LOVE LETTERS
// --------------------------------------------------

document.querySelectorAll("[data-letter]").forEach(button => {
  button.addEventListener("click", () => {
    const letter = letters[button.dataset.letter];

    if (!letter) return;

    $("letterTitle").textContent = letter.title;
    $("letterBody").textContent = letter.body;

    $("letterModal").classList.remove("hidden");
  });
});

$("closeLetter").addEventListener("click", () => {
  $("letterModal").classList.add("hidden");
});

// --------------------------------------------------
// GALLERY LIGHTBOX EVENTS
// --------------------------------------------------

$("photoGrid").addEventListener("click", event => {
  const item = event.target.closest("[data-photo]");

  if (!item) return;

  const photo = photos.find(
    p => p.id === item.dataset.photo
  );

  if (photo) openLightbox(photo.url);
});

$("closeLightbox").addEventListener("click", closeLightbox);

$("lightbox").addEventListener("click", event => {
  if (event.target === $("lightbox")) {
    closeLightbox();
  }
});

// --------------------------------------------------
// ADMIN PANEL
// --------------------------------------------------

$("adminOpen").addEventListener("click", () => {
  showPage("admin");

  $("adminLoginError").textContent = "";
  $("adminPassword").value = "";

  $("adminLoginBox").classList.toggle("hidden", isAdmin);
  $("adminDashboard").classList.toggle("hidden", !isAdmin);
});

// ADMIN LOGIN
$("adminLoginForm").addEventListener("submit", async event => {
  event.preventDefault();

  $("adminLoginError").textContent = "";

  try {
    await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({
        password: $("adminPassword").value
      })
    });

    $("adminPassword").value = "";
    isAdmin = true;

    $("adminLoginBox").classList.add("hidden");
    $("adminDashboard").classList.remove("hidden");

    await loadAdminPhotos();

  } catch (error) {
    $("adminLoginError").textContent = error.message;
  }
});

// --------------------------------------------------
// UPLOAD PHOTOS
// --------------------------------------------------

$("uploadForm").addEventListener("submit", async event => {
  event.preventDefault();

  const files = $("photoFiles").files;
  const status = $("uploadStatus");

  if (!files.length) {
    status.textContent = "Please select photos first.";
    return;
  }

  if (files.length > 10) {
    status.textContent = "Maximum 10 photos per upload.";
    return;
  }

  for (const file of files) {
    if (![
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif"
    ].includes(file.type)) {
      status.textContent = "Only JPG, PNG, WEBP, and GIF are allowed.";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      status.textContent = "Each photo must be 10 MB or smaller.";
      return;
    }
  }

  const formData = new FormData();

  for (const file of files) {
    formData.append("photos", file);
  }

  const uploadButton = $("uploadForm").querySelector(
    'button[type="submit"]'
  );

  uploadButton.disabled = true;
  status.textContent = "Uploading your memories… ♡";

  try {
    const result = await api("/api/admin/upload", {
      method: "POST",
      body: formData
    });

    status.textContent =
      `${result.count} photo(s) uploaded successfully! ♡`;

    $("uploadForm").reset();

    await loadAdminPhotos();

  } catch (error) {
    status.textContent = error.message;

  } finally {
    uploadButton.disabled = false;
  }
});

// --------------------------------------------------
// DELETE PHOTO
// --------------------------------------------------

$("adminPhotoGrid").addEventListener("click", async event => {
  const button = event.target.closest("[data-delete]");

  if (!button) return;

  const id = button.dataset.delete;

  if (!confirm("Are you sure you want to delete this photo?")) {
    return;
  }

  button.disabled = true;

  try {
    await api("/api/admin/photos", {
      method: "DELETE",
      body: JSON.stringify({ id })
    });

    await loadAdminPhotos();

  } catch (error) {
    alert(error.message);
    button.disabled = false;
  }
});

// REFRESH PHOTOS
$("refreshPhotos").addEventListener("click", loadAdminPhotos);

// --------------------------------------------------
// ADMIN LOGOUT
// --------------------------------------------------

$("adminLogout").addEventListener("click", async () => {
  try {
    await api("/api/admin/logout", {
      method: "POST"
    });

    isAdmin = false;

    $("adminDashboard").classList.add("hidden");
    $("adminLoginBox").classList.remove("hidden");

    showPage("memories");

  } catch (error) {
    alert(error.message);
  }
});

// --------------------------------------------------
// WEBSITE LOGOUT
// --------------------------------------------------

$("logout").addEventListener("click", async () => {
  try {
    await api("/api/logout", {
      method: "POST"
    });
  } catch (_) {}

  isAdmin = false;

  $("app").classList.add("hidden");
  $("loginScreen").classList.remove("hidden");

  showPage("home");
});

// --------------------------------------------------
// LOCK ON EVERY FRESH PAGE LOAD
// --------------------------------------------------

async function lockWebsite() {
  if (lockInProgress) return;

  lockInProgress = true;

  $("app").classList.add("hidden");
  $("loginScreen").classList.remove("hidden");

  $("password").value = "";
  $("loginError").textContent = "";

  isAdmin = false;

  $("adminDashboard").classList.add("hidden");
  $("adminLoginBox").classList.remove("hidden");

  try {
    await api("/api/lock", {
      method: "POST"
    });
  } catch (error) {
    console.error("Website lock failed:", error);
    $("loginError").textContent =
      "Please refresh the page to secure your session.";
  } finally {
    lockInProgress = false;
  }
}

// INITIAL LOAD
lockWebsite();

// BROWSER BACK/FORWARD CACHE PROTECTION
window.addEventListener("pageshow", event => {
  if (event.persisted) {
    lockWebsite();
  }
});
