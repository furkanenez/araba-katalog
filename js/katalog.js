// =========================================================
// Araba Katalog - Katalog sayfası (katalog.html)
// Burada: data.json'dan veri çekme, adım adım seçim
// (Marka -> Seri -> Kasa -> Motor -> Paket -> Yıl), arama
// ve araç kartlarını dinamik oluşturma
// =========================================================

const DATA_URL = "data.json";

const carList = document.getElementById("car-list");
const statusMessage = document.getElementById("status-message");
const searchInput = document.getElementById("search-input");
const stepTitle = document.getElementById("step-title");
const stepOptions = document.getElementById("step-options");
const selectionPath = document.getElementById("selection-path");
const favoritesToggle = document.getElementById("favorites-toggle");

// "Sadece favorilerim" açık mı?
let showOnlyFavorites = false;

// Seçim adımları sırayla. "key" -> data.json'daki alan adı.
// Yıl adımı isteğe bağlı: seçilmezse tüm yıllar gösterilir.
const STEPS = [
  { key: "brand", label: "Marka", title: "Marka seç" },
  { key: "series", label: "Seri", title: "Seri seç" },
  { key: "body", label: "Kasa", title: "Kasa tipi seç" },
  { key: "engine", label: "Motor", title: "Motor seç" },
  { key: "trim", label: "Paket", title: "Paket seç" },
  { key: "year", label: "Yıl", title: "Model yılı seç (seçmezsen tüm yıllar gösterilir)" },
];

// Tüm araçlar, markalar ve kullanıcının yaptığı seçimler
let allCars = [];
let brands = [];

// Çok sayıda kart sayfayı yavaşlatmasın diye bir seferde en fazla bu kadar kart çizilir
const MAX_VISIBLE_CARDS = 24;
let selections = {}; // ör. { brand: "Fiat", series: "Egea", body: "Sedan" }

// ---------- Favoriler (localStorage) ----------
// Favori araçların id'leri bir dizi olarak saklanır: [3, 17, 42]
const FAVORITES_STORAGE_KEY = "araba-katalog-favoriler";
let favoriteIds = loadFavorites();

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return []; // kayıt yoksa veya bozuksa boş liste
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
  } catch (error) {
    // Kaydedilemezse favoriler sadece bu oturumda kalır
  }
}

function isFavorite(carId) {
  return favoriteIds.includes(carId);
}

// Favoriye ekler veya çıkarır, sonra kaydeder
function toggleFavorite(carId) {
  if (isFavorite(carId)) {
    favoriteIds = favoriteIds.filter(function (id) {
      return id !== carId;
    });
  } else {
    favoriteIds.push(carId);
  }
  saveFavorites();
}

// Kalp butonunun görünümünü favori durumuna göre ayarlar (classList)
function updateFavoriteButton(button, car) {
  const favorite = isFavorite(car.id);
  const carName = car.brand + " " + car.series + " " + car.trim + " " + car.year;
  button.classList.toggle("is-favorite", favorite);
  button.textContent = favorite ? "❤️" : "🤍";
  button.setAttribute("aria-pressed", String(favorite));
  button.setAttribute("aria-label", favorite ? carName + " favorilerden çıkar" : carName + " favorilere ekle");
}

// Kasa tipine göre araba çiziminin şekli (img/cars/<şekil>-<renk>.svg)
const BODY_SHAPES = {
  "Sedan": "sedan",
  "Liftback": "sedan",
  "Station Wagon": "wagon",
  "Hatchback": "hatchback",
  "Cross": "hatchback",
  "Stepway": "hatchback",
  "SUV": "suv",
  "Elektrikli Crossover": "suv",
  "MPV": "van",
  "Combi": "van",
  "Panelvan": "van",
};

const CAR_COLORS = ["kirmizi", "mavi", "gumus", "sari", "lacivert", "beyaz"];
const COLOR_NAMES = {
  kirmizi: "kırmızı", mavi: "mavi", gumus: "gümüş",
  sari: "sarı", lacivert: "lacivert", beyaz: "beyaz",
};

// Aynı seri hep aynı renkte görünsün diye renk, seri adından hesaplanır
function getColorForSeries(seriesName) {
  let total = 0;
  for (const letter of seriesName) {
    total += letter.charCodeAt(0);
  }
  return CAR_COLORS[total % CAR_COLORS.length];
}

// ---------- Marka rozeti / logosu ----------
// Logo dosyası tanımlıysa logo, değilse kısaltmalı rozet (ör. "RE") gösterilir.
// İkisi de CSS'te aynı boyuttadır.
function createBrandBadge(brandName) {
  const brand = brands.find(function (item) {
    return item.name === brandName;
  });

  if (brand && brand.logo) {
    const logo = document.createElement("img");
    logo.className = "brand-badge brand-logo";
    logo.src = brand.logo;
    logo.alt = ""; // marka adı zaten yanında yazılı, ekran okuyucu iki kez okumasın
    return logo;
  }

  const badge = document.createElement("span");
  badge.className = "brand-badge";
  badge.setAttribute("aria-hidden", "true");
  badge.textContent = brand ? brand.shortName : String(brandName).slice(0, 2).toUpperCase();
  return badge;
}

// ---------- Durum mesajları (yükleniyor / hata) ----------
function showLoading() {
  statusMessage.classList.remove("error");
  statusMessage.replaceChildren(); // önceki içeriği temizle

  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("aria-hidden", "true");

  const text = document.createElement("span");
  text.textContent = "Araçlar yükleniyor...";

  statusMessage.append(spinner, text);
}

function showError(message) {
  statusMessage.classList.add("error");
  statusMessage.textContent = message;
}

// ---------- Yardımcı fonksiyonlar ----------
// Kaç adım seçildi? Yıl hariç ilk boş adıma kadar sayar.
function getCurrentStepIndex() {
  let index = 0;
  while (index < STEPS.length - 1 && selections[STEPS[index].key] !== undefined) {
    index++;
  }
  return index;
}

// Şu ana kadarki seçimlere uyan araçlar
function getMatchingCars() {
  return allCars.filter(function (car) {
    return STEPS.every(function (step) {
      const selected = selections[step.key];
      return selected === undefined || car[step.key] === selected;
    });
  });
}

// Türkçe karakterlerle doğru küçük harf: "İ" -> "i"
function normalizeText(text) {
  return String(text).trim().toLocaleLowerCase("tr");
}

// Bir alanın farklı değerlerini ve her birinin kaç araçta geçtiğini döndürür
function countValues(cars, key) {
  const counts = new Map();
  cars.forEach(function (car) {
    counts.set(car[key], (counts.get(car[key]) || 0) + 1);
  });
  const values = Array.from(counts.keys());
  if (key === "year") {
    values.sort(function (a, b) { return b - a; }); // yeni yıl önce
  } else {
    values.sort(function (a, b) { return String(a).localeCompare(String(b), "tr"); });
  }
  return values.map(function (value) {
    return { value: value, count: counts.get(value) };
  });
}

// ---------- Seçim yolu (sol panel, sahibinden tarzı) ----------
function renderSelectionPath() {
  selectionPath.replaceChildren();

  // En üstte "Tüm Araçlar": tıklayınca tüm seçimler sıfırlanır
  selectionPath.appendChild(createPathItem("Tüm Araçlar", -1, 0));

  STEPS.forEach(function (step, index) {
    const value = selections[step.key];
    if (value !== undefined) {
      selectionPath.appendChild(createPathItem(value, index, index + 1));
    }
  });
}

function createPathItem(text, stepIndex, level) {
  const item = document.createElement("li");
  // Girinti seviyesi CSS sınıfı ile verilir (level-0 ... level-6)
  item.className = "level-" + level;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "path-btn";
  button.textContent = String(text);
  button.dataset.stepIndex = stepIndex;
  item.appendChild(button);
  return item;
}

// Seçim yolunda bir öğeye tıklanınca o adımdan sonraki seçimleri siler
function goBackToStep(stepIndex) {
  STEPS.forEach(function (step, index) {
    if (index > stepIndex) {
      delete selections[step.key];
    }
  });
  searchInput.value = "";
  renderAll();
}

// ---------- Adım seçenekleri (butonlar) ----------
function renderStepOptions(matchingCars) {
  const stepIndex = getCurrentStepIndex();
  const step = STEPS[stepIndex];
  const searchText = normalizeText(searchInput.value);

  stepTitle.textContent = (stepIndex + 1) + ". " + step.title;
  stepOptions.replaceChildren();

  // Yıl adımında ekstra "Tüm yıllar" butonu
  if (step.key === "year") {
    stepOptions.appendChild(
      createOptionButton("Tüm yıllar", matchingCarsIgnoringYear().length, "", selections.year === undefined)
    );
  }

  const carsForOptions = step.key === "year" ? matchingCarsIgnoringYear() : matchingCars;

  countValues(carsForOptions, step.key)
    .filter(function (option) {
      return normalizeText(option.value).includes(searchText);
    })
    .forEach(function (option) {
      const isActive = selections[step.key] === option.value;
      stepOptions.appendChild(createOptionButton(option.value, option.count, option.value, isActive, step.key));
    });
}

// Yıl seçilmişken diğer yıl seçeneklerini de gösterebilmek için
function matchingCarsIgnoringYear() {
  const selectedYear = selections.year;
  delete selections.year;
  const cars = getMatchingCars();
  if (selectedYear !== undefined) {
    selections.year = selectedYear;
  }
  return cars;
}

function createOptionButton(text, count, value, isActive, stepKey) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "option-btn";
  if (isActive) {
    button.classList.add("active");
  }
  button.dataset.value = String(value);

  const label = document.createElement("span");
  label.textContent = String(text);

  const badge = document.createElement("span");
  badge.className = "option-count";
  badge.textContent = "(" + count + ")";

  // Marka adımında seçeneğin başına marka rozeti/logosu eklenir
  if (stepKey === "brand") {
    button.appendChild(createBrandBadge(text));
  }

  button.append(label, badge);
  return button;
}

// Bir seçenek butonuna tıklanınca seçimi kaydet ve sonraki adıma geç
function selectOption(rawValue) {
  const step = STEPS[getCurrentStepIndex()];

  if (step.key === "year") {
    if (rawValue === "") {
      delete selections.year; // "Tüm yıllar"
    } else {
      selections.year = Number(rawValue);
    }
  } else {
    selections[step.key] = rawValue;
  }

  searchInput.value = "";
  renderAll();
}

// ---------- Araç kartları ----------
// Güvenlik: tüm metinler textContent ile yazılır.
function createCarCard(car) {
  const card = document.createElement("article");
  card.className = "car-card";

  const shape = BODY_SHAPES[car.body] || "sedan";
  const color = getColorForSeries(car.brand + car.series);
  const image = document.createElement("img");
  image.src = "img/cars/" + shape + "-" + color + ".svg";
  image.alt = car.brand + " " + car.series + " " + car.body + " için " + COLOR_NAMES[color] + " temsilî araba çizimi";
  image.loading = "lazy";

  // Favori butonu: durumu localStorage'daki listeye göre
  const favButton = document.createElement("button");
  favButton.type = "button";
  favButton.className = "fav-btn";
  favButton.dataset.id = car.id;
  updateFavoriteButton(favButton, car);

  const body = document.createElement("div");
  body.className = "car-card-body";

  const title = document.createElement("h3");
  title.className = "car-title";
  const titleText = document.createElement("span");
  titleText.textContent = car.brand + " " + car.series;
  title.append(createBrandBadge(car.brand), titleText);

  const subtitle = document.createElement("p");
  subtitle.className = "car-trim";
  subtitle.textContent = car.body + " · " + car.trim + " · " + car.year;

  const specs = document.createElement("ul");
  specs.className = "car-specs";
  [
    car.fuel,
    car.horsepower + " HP",
    car.transmission,
    car.consumption + " " + car.consumptionUnit,
  ].forEach(function (text) {
    const item = document.createElement("li");
    item.textContent = text;
    specs.appendChild(item);
  });

  const engine = document.createElement("p");
  engine.className = "car-engine";
  engine.textContent = "Motor: " + car.engine;

  body.append(title, subtitle, specs, engine);
  card.append(image, favButton, body);
  return card;
}

function renderCars(matchingCars) {
  const searchText = normalizeText(searchInput.value);

  // Arama kutusu kartları da süzer (marka, seri, kasa, motor, paket, yıl)
  const visibleCars = matchingCars.filter(function (car) {
    const fullText = normalizeText(
      [car.brand, car.series, car.body, car.engine, car.trim, car.year].join(" ")
    );
    const matchesSearch = fullText.includes(searchText);
    const matchesFavorite = !showOnlyFavorites || isFavorite(car.id);
    return matchesSearch && matchesFavorite;
  });

  carList.replaceChildren();
  statusMessage.classList.remove("error");

  if (visibleCars.length === 0) {
    statusMessage.textContent = showOnlyFavorites && favoriteIds.length === 0
      ? "Henüz favori eklemedin. Kartlardaki 🤍 butonuna basarak ekleyebilirsin."
      : "Aramana uygun araç bulunamadı.";
    return;
  }

  if (visibleCars.length > MAX_VISIBLE_CARDS) {
    statusMessage.textContent = visibleCars.length + " araç bulundu. İlk " + MAX_VISIBLE_CARDS +
      " tanesi gösteriliyor; seçim yaparak veya arayarak listeyi daralt.";
  } else {
    statusMessage.textContent = visibleCars.length + " araç bulundu.";
  }

  visibleCars.slice(0, MAX_VISIBLE_CARDS).forEach(function (car) {
    carList.appendChild(createCarCard(car));
  });
}

// ---------- Hepsini yeniden çiz ----------
function renderAll() {
  const matchingCars = getMatchingCars();
  renderSelectionPath();
  renderStepOptions(matchingCars);
  renderCars(matchingCars);
}

// ---------- Olaylar ----------
// click: seçenek butonuna tıklanınca (olay delegasyonu: tek dinleyici)
stepOptions.addEventListener("click", function (event) {
  const button = event.target.closest(".option-btn");
  if (button) {
    selectOption(button.dataset.value);
  }
});

// click: seçim yolundaki bir öğeye tıklanınca o adıma geri dön
selectionPath.addEventListener("click", function (event) {
  const button = event.target.closest(".path-btn");
  if (button) {
    goBackToStep(Number(button.dataset.stepIndex));
  }
});

// click: karttaki kalp butonuna basınca favoriye ekle/çıkar
carList.addEventListener("click", function (event) {
  const button = event.target.closest(".fav-btn");
  if (!button) {
    return;
  }
  const carId = Number(button.dataset.id);
  const car = allCars.find(function (item) {
    return item.id === carId;
  });
  toggleFavorite(carId);
  updateFavoriteButton(button, car);

  // Favori filtresi açıksa, favoriden çıkarılan kart listeden kalksın
  if (showOnlyFavorites) {
    renderCars(getMatchingCars());
  }
});

// click: "Sadece favorilerim" butonu filtreyi açar/kapatır (classList)
favoritesToggle.addEventListener("click", function () {
  showOnlyFavorites = !showOnlyFavorites;
  favoritesToggle.classList.toggle("active", showOnlyFavorites);
  favoritesToggle.setAttribute("aria-pressed", String(showOnlyFavorites));
  renderCars(getMatchingCars());
});

// input: arama kutusuna her harf yazıldığında seçenekler ve kartlar süzülür
searchInput.addEventListener("input", function () {
  const matchingCars = getMatchingCars();
  renderStepOptions(matchingCars);
  renderCars(matchingCars);
});

// ---------- Adresten ön seçim ----------
// Ana sayfadaki model kutuları katalog.html?marka=Renault&seri=Megane adresine gider.
// Sadece veride gerçekten bulunan marka/seri kabul edilir.
function applyUrlSelections() {
  const params = new URLSearchParams(window.location.search);
  const brand = params.get("marka");
  const series = params.get("seri");

  const brandExists = allCars.some(function (car) {
    return car.brand === brand;
  });
  if (!brandExists) {
    return;
  }
  selections.brand = brand;

  const seriesExists = allCars.some(function (car) {
    return car.brand === brand && car.series === series;
  });
  if (seriesExists) {
    selections.series = series;
  }
}

// ---------- Veriyi çekme: fetch + async/await ----------
async function loadCars() {
  showLoading();
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error("Sunucu hatası: " + response.status);
    }
    const data = await response.json();
    allCars = data.vehicles;
    brands = data.brands;
    applyUrlSelections();
    renderAll();
  } catch (error) {
    console.error(error);
    showError("Araç verileri yüklenemedi. Lütfen sayfayı yenileyin veya daha sonra tekrar deneyin.");
  }
}

loadCars();
