// =========================================================
// Araba Katalog - Ortak JavaScript (tüm sayfalarda çalışır)
// Burada: mobil açılır menü ve karanlık mod
// =========================================================

const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

// Menüyü aç/kapat: "open" sınıfını ekler veya çıkarır (classList)
function toggleMenu() {
  const isOpen = navLinks.classList.toggle("open");
  // Ekran okuyucular için menünün açık/kapalı olduğunu bildir
  menuToggle.setAttribute("aria-expanded", String(isOpen));
}

function closeMenu() {
  navLinks.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}

// 1. olay: click -> Menü butonuna tıklanınca menü açılır/kapanır
menuToggle.addEventListener("click", toggleMenu);

// 2. olay: keydown -> Escape tuşuna basılınca açık menü kapanır
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeMenu();
  }
});

// =========================================================
// Karanlık mod (tüm sayfalarda)
// Tercih localStorage'da saklanır, sayfa açılınca hatırlanır.
// =========================================================

const THEME_STORAGE_KEY = "araba-katalog-tema";
const themeToggle = document.getElementById("theme-toggle");

// localStorage bazı tarayıcı ayarlarında hata verebilir, bu yüzden try/catch
function readSavedTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch (error) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    // Kaydedilemezse tema yine de bu sayfada çalışır
  }
}

// Temayı uygular: body'ye "dark" sınıfını ekler veya çıkarır (classList)
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark", isDark);
  themeToggle.textContent = isDark ? "Açık" : "Koyu";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", isDark ? "Açık temaya geç" : "Karanlık temaya geç");
}

// click: tema butonuna basınca açık/koyu arasında geçiş yapılır
themeToggle.addEventListener("click", function () {
  const newTheme = document.body.classList.contains("dark") ? "light" : "dark";
  applyTheme(newTheme);
  saveTheme(newTheme);
});

// Sayfa açılınca kayıtlı temayı uygula (kayıt yoksa açık tema)
applyTheme(readSavedTheme() === "dark" ? "dark" : "light");
