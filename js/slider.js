// =========================================================
// Araba Katalog - Ana sayfa slayt gösterisi (index.html)
// Kütüphane kullanılmadan: oklar, ışık çubukları, klavye ve
// otomatik geçiş. Görünüm classList ile değiştirilir.
// =========================================================

const slider = document.getElementById("hero-slider");
const slides = Array.from(slider.querySelectorAll(".slide"));
const prevButton = document.getElementById("slider-prev");
const nextButton = document.getElementById("slider-next");
const dotsContainer = document.getElementById("slider-dots");

const AUTOPLAY_DELAY_MS = 6000;
let currentSlideIndex = 0;
let autoplayTimer = null;

// Hareket azaltma tercihi açık kullanıcılar için otomatik geçiş yapılmaz
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Her slayt için bir ışık çubuğu butonu oluştur (createElement)
slides.forEach(function (slide, index) {
  const dot = document.createElement("button");
  dot.type = "button";
  dot.className = "slider-dot";
  dot.dataset.index = index;
  dot.setAttribute("aria-label", (index + 1) + ". slayta git");
  dotsContainer.appendChild(dot);
});
const dots = Array.from(dotsContainer.querySelectorAll(".slider-dot"));

// İstenen slaytı göster, diğerlerini gizle
function showSlide(index) {
  // Sondan başa / baştan sona döngü
  currentSlideIndex = (index + slides.length) % slides.length;

  slides.forEach(function (slide, slideIndex) {
    const isActive = slideIndex === currentSlideIndex;
    slide.classList.toggle("is-active", isActive);
    // Gizli slaytlardaki linklere Tab ile gidilemesin
    slide.inert = !isActive;
  });

  dots.forEach(function (dot, dotIndex) {
    const isActive = dotIndex === currentSlideIndex;
    dot.classList.toggle("active", isActive);
    dot.setAttribute("aria-current", String(isActive));
  });
}

function startAutoplay() {
  if (prefersReducedMotion || autoplayTimer !== null) {
    return;
  }
  autoplayTimer = setInterval(function () {
    showSlide(currentSlideIndex + 1);
  }, AUTOPLAY_DELAY_MS);
}

function stopAutoplay() {
  clearInterval(autoplayTimer);
  autoplayTimer = null;
}

// click: oklar
prevButton.addEventListener("click", function () {
  showSlide(currentSlideIndex - 1);
});

nextButton.addEventListener("click", function () {
  showSlide(currentSlideIndex + 1);
});

// click: ışık çubukları (olay delegasyonu)
dotsContainer.addEventListener("click", function (event) {
  const dot = event.target.closest(".slider-dot");
  if (dot) {
    showSlide(Number(dot.dataset.index));
  }
});

// keydown: odak slaytın içindeyken sol/sağ ok tuşları
slider.addEventListener("keydown", function (event) {
  if (event.key === "ArrowLeft") {
    showSlide(currentSlideIndex - 1);
  } else if (event.key === "ArrowRight") {
    showSlide(currentSlideIndex + 1);
  }
});

// mouseenter / mouseleave: fare üstündeyken otomatik geçiş durur
slider.addEventListener("mouseenter", stopAutoplay);
slider.addEventListener("mouseleave", startAutoplay);

// focusin / focusout: klavyeyle içerideyken de durur
slider.addEventListener("focusin", stopAutoplay);
slider.addEventListener("focusout", startAutoplay);

// scroll: sayfa kayınca görselin üstündeki saydam başlık koyu zemine döner
const siteHeader = document.getElementById("site-header");

function updateHeaderBackground() {
  siteHeader.classList.toggle("is-scrolled", window.scrollY > 40);
}

window.addEventListener("scroll", updateHeaderBackground, { passive: true });
updateHeaderBackground();

showSlide(0);
startAutoplay();
