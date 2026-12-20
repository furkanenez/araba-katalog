// =========================================================
// Araba Katalog - Ortak JavaScript (tüm sayfalarda çalışır)
// Burada: mobil hamburger menü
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

// 1. olay: click -> hamburger butonuna tıklanınca menü açılır/kapanır
menuToggle.addEventListener("click", toggleMenu);

// 2. olay: keydown -> Escape tuşuna basılınca açık menü kapanır
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeMenu();
  }
});
