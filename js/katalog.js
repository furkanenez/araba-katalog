// =========================================================
// Araba Katalog - Katalog sayfası (katalog.html)
// Burada: data.json'dan veri çekme, kartları dinamik oluşturma
// =========================================================

const DATA_URL = "data.json";

const carList = document.getElementById("car-list");
const statusMessage = document.getElementById("status-message");
const searchInput = document.getElementById("search-input");
const fuelFilter = document.getElementById("fuel-filter");
const bodyFilter = document.getElementById("body-filter");

// Tüm arabalar burada tutulur (arama/filtre bu listeden çalışacak)
let allCars = [];

// Fiyatı Türk lirası biçiminde yazar: 1150000 -> "₺1.150.000"
const priceFormatter = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

// ---------- Durum mesajları (yükleniyor / hata) ----------
function showLoading() {
  statusMessage.classList.remove("error");
  statusMessage.replaceChildren(); // önceki içeriği temizle

  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("aria-hidden", "true");

  const text = document.createElement("span");
  text.textContent = "Arabalar yükleniyor...";

  statusMessage.append(spinner, text);
}

function showError(message) {
  statusMessage.classList.add("error");
  statusMessage.textContent = message;
}

function clearStatus() {
  statusMessage.classList.remove("error");
  statusMessage.textContent = "";
}

// ---------- Tek bir araba kartı oluşturma ----------
// Güvenlik: tüm metinler textContent ile yazılır, innerHTML kullanılmaz.
function createCarCard(car) {
  const card = document.createElement("article");
  card.className = "car-card";

  // Görsel: kasa tipine göre (sedan.svg, hatchback.svg, suv.svg)
  const image = document.createElement("img");
  image.src = "img/" + car.body.toLowerCase() + ".svg";
  image.alt = car.brand + " " + car.model + " için " + car.body + " kasa çizimi";
  image.loading = "lazy";

  // Favori butonu (4. gün localStorage ile çalışır hâle gelecek)
  const favButton = document.createElement("button");
  favButton.type = "button";
  favButton.className = "fav-btn";
  favButton.dataset.id = car.id;
  favButton.setAttribute("aria-label", car.brand + " " + car.model + " favorilere ekle");
  favButton.textContent = "🤍";

  const body = document.createElement("div");
  body.className = "car-card-body";

  const title = document.createElement("h3");
  title.textContent = car.brand + " " + car.model;

  const year = document.createElement("p");
  year.textContent = car.year + " · " + car.body;

  // Özellik etiketleri
  const specs = document.createElement("ul");
  specs.className = "car-specs";
  const specTexts = [
    car.fuel,
    car.horsepower + " HP",
    car.transmission,
    car.consumption + " " + car.consumptionUnit,
  ];
  specTexts.forEach(function (text) {
    const item = document.createElement("li");
    item.textContent = text;
    specs.appendChild(item);
  });

  const price = document.createElement("p");
  price.className = "car-price";
  price.textContent = priceFormatter.format(car.price);

  body.append(title, year, specs, price);
  card.append(image, favButton, body);
  return card;
}

// ---------- Listeyi ekrana basma ----------
function renderCars(cars) {
  carList.replaceChildren(); // eski kartları temizle

  if (cars.length === 0) {
    statusMessage.classList.remove("error");
    statusMessage.textContent = "Aramana uygun araba bulunamadı.";
    return;
  }

  clearStatus();
  cars.forEach(function (car) {
    carList.appendChild(createCarCard(car));
  });
}

// ---------- Veriyi çekme: fetch + async/await ----------
async function loadCars() {
  showLoading();
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error("Sunucu hatası: " + response.status);
    }
    allCars = await response.json();
    renderCars(allCars);
  } catch (error) {
    console.error(error);
    showError("Arabalar yüklenemedi. Lütfen sayfayı yenileyin veya daha sonra tekrar deneyin.");
  }
}

// ---------- Arama ve filtreleme ----------
// Üç koşulun üçü de sağlanan arabalar listelenir:
// 1) isim aramaya uyuyor  2) yakıt uyuyor  3) kasa uyuyor
function applyFilters() {
  // Türkçe karakterlerle doğru küçük harf: "İ" -> "i"
  const searchText = searchInput.value.trim().toLocaleLowerCase("tr");
  const selectedFuel = fuelFilter.value;
  const selectedBody = bodyFilter.value;

  const filteredCars = allCars.filter(function (car) {
    const fullName = (car.brand + " " + car.model).toLocaleLowerCase("tr");
    const matchesSearch = fullName.includes(searchText);
    const matchesFuel = selectedFuel === "all" || car.fuel === selectedFuel;
    const matchesBody = selectedBody === "all" || car.body === selectedBody;
    return matchesSearch && matchesFuel && matchesBody;
  });

  renderCars(filteredCars);
}

// 3. olay: input -> her harf yazıldığında liste anında güncellenir
searchInput.addEventListener("input", applyFilters);

// 4. olay: change -> açılır listede seçim değişince filtre uygulanır
fuelFilter.addEventListener("change", applyFilters);
bodyFilter.addEventListener("change", applyFilters);

loadCars();
