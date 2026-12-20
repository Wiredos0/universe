const loginScreen = document.getElementById("loginScreen");
const app = document.getElementById("app");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const passwordInput = document.getElementById("password");

async function checkSession() {
  try {
    const r = await fetch("/api/session");
    const data = await r.json();
    if (data.authenticated) showApp();
  } catch (_) {}
}
function showApp() {
  loginScreen.classList.add("hidden");
  app.classList.remove("hidden");
  loadPhotos();
}
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.textContent = "";
  const button = loginForm.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "Opening...";
  try {
    const r = await fetch("/api/login", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({password:passwordInput.value}) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Unable to unlock.");
    passwordInput.value = "";
    showApp();
  } catch (err) {
    loginError.textContent = err.message;
  } finally {
    button.disabled = false;
    button.innerHTML = 'Open our universe <span>↗</span>';
  }
});
document.getElementById("togglePassword").addEventListener("click", () => {
  passwordInput.type = passwordInput.type === "password" ? "text" : "password";
});
document.getElementById("menuToggle").addEventListener("click", () => document.getElementById("nav").classList.toggle("open"));

function goPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active-page", p.id === id));
  document.querySelectorAll(".nav-link").forEach(b => b.classList.toggle("active", b.dataset.page === id));
  document.getElementById("nav").classList.remove("open");
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll("[data-page]").forEach(b => b.addEventListener("click", () => goPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => goPage(b.dataset.go)));

async function loadPhotos() {
  const grid = document.getElementById("photoGrid");
  try {
    const r = await fetch("/api/photos");
    if (!r.ok) throw new Error("Photos are currently unavailable.");
    const photos = await r.json();
    if (!photos.length) return;
    grid.innerHTML = "";
    photos.forEach((photo, i) => {
      const card = document.createElement("button");
      card.className = "photo-card";
      card.style.setProperty("--tilt", `${(i % 2 ? 1 : -1) * (i % 3 + 1)}deg`);
      const img = document.createElement("img");
      img.src = photo.url;
      img.alt = "A memory of Ayesha";
      const caption = document.createElement("p");
      caption.textContent = `A little memory ${String(i+1).padStart(2,"0")} ♡`;
      card.append(img, caption);
      card.addEventListener("click", () => {
        document.getElementById("lightboxImage").src = photo.url;
        document.getElementById("lightbox").classList.remove("hidden");
      });
      grid.append(card);
    });
  } catch (_) {
    grid.innerHTML = '<div class="empty-gallery"><span>♡</span><h3>Our memories are waiting</h3><p>Add photo files to the private-photos folder and redeploy the project.</p></div>';
  }
}

const letters = {
  one: ["To the girl who feels like home", "Ayesha,\n\nSomehow, in the middle of an ordinary day, you became my favourite thought. You make the little things feel softer and the hard days feel less lonely. I don't need every moment to be perfect. I just hope we keep finding our way back to each other, with kindness and honesty.\n\nYou are not just someone I love. You are someone I want to keep learning, understanding, and choosing."],
  two: ["A promise, in quiet words", "I cannot promise that every day will be easy, but I can promise to listen when words are difficult, to respect your heart, and to never treat your love like something ordinary. I want to build something real with you—slowly, sincerely, and with care.\n\nWhatever tomorrow brings, I want my actions to keep saying what my words mean."],
  three: ["On ordinary days, too", "I hope you know that you don't have to do anything extraordinary to be loved by me. You can be quiet, tired, messy, silly, or simply yourself. I want to celebrate your brightest days and sit beside you through the quieter ones.\n\nIf love is made of little things, then I hope I get to give you a million of them."]
};
document.querySelectorAll("[data-letter]").forEach(btn => btn.addEventListener("click", () => {
  const [title, body] = letters[btn.dataset.letter];
  document.getElementById("letterTitle").textContent = title;
  document.getElementById("letterBody").textContent = body;
  document.getElementById("letterModal").classList.remove("hidden");
}));
document.getElementById("closeLetter").addEventListener("click", () => document.getElementById("letterModal").classList.add("hidden"));
document.getElementById("letterModal").addEventListener("click", e => { if (e.target.id === "letterModal") e.currentTarget.classList.add("hidden"); });
document.getElementById("closeLightbox").addEventListener("click", () => document.getElementById("lightbox").classList.add("hidden"));
document.getElementById("lightbox").addEventListener("click", e => { if (e.target.id === "lightbox") e.currentTarget.classList.add("hidden"); });
document.getElementById("logout").addEventListener("click", async () => {
  await fetch("/api/logout", {method:"POST"});
  app.classList.add("hidden");
  loginScreen.classList.remove("hidden");
  goPage("home");
});
checkSession();
