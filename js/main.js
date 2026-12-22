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

// Kayıtlı temayı okuma ve ilk uygulama js/tema.js dosyasındadır.
const rootElement = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    // Kaydedilemezse tema yine de bu sayfada çalışır
  }
}

// Temayı uygular: <html> etiketine "dark" sınıfını ekler veya çıkarır (classList)
function applyTheme(theme) {
  const isDark = theme === "dark";
  rootElement.classList.toggle("dark", isDark);
  themeToggle.textContent = isDark ? "Açık" : "Koyu";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", isDark ? "Açık temaya geç" : "Karanlık temaya geç");
}

// click: tema butonuna basınca açık/koyu arasında geçiş yapılır
themeToggle.addEventListener("click", function () {
  const newTheme = rootElement.classList.contains("dark") ? "light" : "dark";
  applyTheme(newTheme);
  saveTheme(newTheme);
});

// storage: site başka bir sekmede de açıksa tema orada da aynı anda değişir
window.addEventListener("storage", function (event) {
  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue === "light" ? "light" : "dark");
  }
});

// Sayfa açılınca buton yazısını geçerli temaya göre ayarla
applyTheme(rootElement.classList.contains("dark") ? "dark" : "light");
