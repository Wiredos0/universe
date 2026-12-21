
const $ = (id) => document.getElementById(id);

const pages = ["home", "memories", "garden", "letters", "forever", "admin"];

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

function showPage(name) {
  if (!pages.includes(name)) return;

  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active-page", page.id === name);
  });

  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.page === name);
  });

  $("nav").classList.remove("nav-open");
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (name === "memories") loadPhotos();
  if (name === "admin" && isAdmin) loadAdminPhotos();
}

function showApp() {
  $("loginScreen").classList.add("hidden");
  $("app").classList.remove("hidden");
  showPage("home");
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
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

async function loadPhotos() {
  const grid = $("photoGrid");
  grid.innerHTML = '<p class="empty-gallery">Loading our memories… ♡</p>';

  try {
    photos = await api("/api/photos");

    if (!photos.length) {
      grid.innerHTML = `
        <div class="empty-gallery">
          <span>♡</span>
          <h3>Our story starts here</h3>
          <p>Upload your favourite moments through the Admin Panel.</p>
        </div>`;
      return;
    }

    grid.innerHTML = photos.map(photo => `
      <button class="photo-item" type="button" data-photo="${escapeAttr(photo.id)}">
        <img src="${escapeAttr(photo.url)}" alt="A memory" loading="lazy">
        <span>♡</span>
      </button>
    `).join("");

  } catch (error) {
    grid.innerHTML = `<p class="empty-gallery">${escapeHTML(error.message)}</p>`;
  }
}

async function loadAdminPhotos() {
  const grid = $("adminPhotoGrid");
  grid.innerHTML = '<p>Loading photos…</p>';

  try {
    photos = await api("/api/photos");

    if (!photos.length) {
      grid.innerHTML = "<p>No photos uploaded yet.</p>";
      return;
    }

    grid.innerHTML = photos.map(photo => `
      <div class="admin-photo">
        <img src="${escapeAttr(photo.url)}" alt="Private memory" loading="lazy">
        <button type="button" class="delete-photo" data-delete="${escapeAttr(photo.id)}">
          Delete photo
        </button>
      </div>
    `).join("");

  } catch (error) {
    grid.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
  }
}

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

function openLightbox(url) {
  $("lightboxImage").src = url;
  $("lightbox").classList.remove("hidden");
}

function closeLightbox() {
  $("lightbox").classList.add("hidden");
  $("lightboxImage").src = "";
}

// WEBSITE LOGIN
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
  input.type = input.type === "password" ? "text" : "password";
});

// NAVIGATION
document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

$("menuToggle").addEventListener("click", () => {
  $("nav").classList.toggle("nav-open");
});

// LETTERS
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

// GALLERY LIGHTBOX
$("photoGrid").addEventListener("click", event => {
  const item = event.target.closest("[data-photo]");
  if (!item) return;

  const photo = photos.find(p => p.id === item.dataset.photo);
  if (photo) openLightbox(photo.url);
});

$("closeLightbox").addEventListener("click", closeLightbox);

$("lightbox").addEventListener("click", event => {
  if (event.target === $("lightbox")) closeLightbox();
});

// ADMIN PANEL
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

// UPLOAD PHOTOS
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
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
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

  const uploadButton = $("uploadForm").querySelector("button[type=submit]");
  uploadButton.disabled = true;
  status.textContent = "Uploading your memories… ♡";

  try {
    const result = await api("/api/admin/upload", {
      method: "POST",
      body: formData
    });

    status.textContent = `${result.count} photo(s) uploaded successfully! ♡`;
    $("uploadForm").reset();

    await loadAdminPhotos();

  } catch (error) {
    status.textContent = error.message;
  } finally {
    uploadButton.disabled = false;
  }
});

// DELETE PHOTO
$("adminPhotoGrid").addEventListener("click", async event => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;

  const id = button.dataset.delete;

  if (!confirm("Are you sure you want to delete this photo?")) return;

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

// REFRESH
$("refreshPhotos").addEventListener("click", loadAdminPhotos);

// ADMIN LOGOUT
$("adminLogout").addEventListener("click", async () => {
  try {
    await api("/api/admin/logout", { method: "POST" });
    isAdmin = false;

    $("adminDashboard").classList.add("hidden");
    $("adminLoginBox").classList.remove("hidden");

    showPage("memories");

  } catch (error) {
    alert(error.message);
  }
});

// WEBSITE LOGOUT
$("logout").addEventListener("click", async () => {
  try {
    await api("/api/logout", { method: "POST" });
  } catch (_) {}

  isAdmin = false;
  $("app").classList.add("hidden");
  $("loginScreen").classList.remove("hidden");
  showPage("home");
});

// INITIAL SESSION CHECK
(async function initialize() {
  try {
    const status = await api("/api/session");

    if (status.authenticated) {
      isAdmin = status.isAdmin;
      showApp();

      if (isAdmin) {
        $("adminLoginBox").classList.add("hidden");
        $("adminDashboard").classList.remove("hidden");
      }
    }
  } catch (_) {
    // Remain on password screen.
  }
})();
