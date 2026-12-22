// =========================================================
// Araba Katalog - Marka Keşfet (markalar.html)
// Seçilen markanın modellerini NHTSA vPIC API'sinden çeker
// (ücretsiz, anahtarsız). API'ye ulaşılamazsa yedek olarak
// data.json'daki seriler gösterilir.
// =========================================================

const API_URL = "https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear";
const LOCAL_DATA_URL = "data.json";
const REQUEST_TIMEOUT_MS = 10000;

// API'deki araç türleri. Motosiklet ve römorklar bilerek alınmaz.
const VEHICLE_TYPES = [
  { code: "car", label: "Otomobil" },
  { code: "mpv", label: "SUV / MPV" },
  { code: "truck", label: "Kamyonet / kamyon" },
];

const brandSelect = document.getElementById("brand-select");
const modelSearch = document.getElementById("model-search");
const apiStatus = document.getElementById("api-status");
const catalogLink = document.getElementById("catalog-link");
const modelList = document.getElementById("model-list");

let models = [];        // [{ name: "Corolla", types: ["Otomobil"] }]
let sourceNote = "";    // sayının yanında yazan kaynak bilgisi
let lastRequestId = 0;  // hızlı marka değişiminde eski cevap yenisini ezmesin

// ---------- Durum mesajları (yükleniyor / hata) ----------
function showLoading(brandName) {
  apiStatus.classList.remove("error");
  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.textContent = brandName + " modelleri yükleniyor...";
  apiStatus.replaceChildren(spinner, text);
}

function showError(message) {
  apiStatus.classList.add("error");
  apiStatus.textContent = message;
}

// ---------- Veri çekme: fetch + async/await ----------
// Bir markanın tek bir türdeki modelleri
async function fetchModelsOfType(brand, typeCode) {
  const url = API_URL + "/make/" + encodeURIComponent(brand) + "/vehicletype/" + typeCode + "?format=json";
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error("API hatası: " + response.status);
  }
  const data = await response.json();

  // API "ford" için adında ford geçen başka firmaları da döndürür, onları ele
  return data.Results.filter(function (result) {
    return result.Make_Name.trim().toLowerCase() === brand;
  }).map(function (result) {
    return result.Model_Name.trim();
  });
}

// Üç tür aynı anda istenir, aynı adlı modeller tek kayıtta birleştirilir
async function fetchModels(brand) {
  const namesByType = await Promise.all(VEHICLE_TYPES.map(function (type) {
    return fetchModelsOfType(brand, type.code);
  }));

  const typesByName = new Map();
  namesByType.forEach(function (names, index) {
    names.forEach(function (name) {
      const types = typesByName.get(name) || new Set();
      types.add(VEHICLE_TYPES[index].label);
      typesByName.set(name, types);
    });
  });

  return Array.from(typesByName, function (entry) {
    return { name: entry[0], types: Array.from(entry[1]) };
  });
}

// Yedek: aynı markanın data.json'daki serileri ve kasa tipleri
async function fetchLocalModels(brandName) {
  const response = await fetch(LOCAL_DATA_URL);
  if (!response.ok) {
    throw new Error("Dosya hatası: " + response.status);
  }
  const data = await response.json();

  const bodiesBySeries = new Map();
  data.vehicles.forEach(function (car) {
    if (car.brand === brandName) {
      const bodies = bodiesBySeries.get(car.series) || new Set();
      bodies.add(car.body);
      bodiesBySeries.set(car.series, bodies);
    }
  });

  return Array.from(bodiesBySeries, function (entry) {
    return { name: entry[0], types: Array.from(entry[1]) };
  });
}

// ---------- Kartlar ----------
// Güvenlik: API'den gelen metinler de textContent ile yazılır
function createModelCard(model) {
  const card = document.createElement("article");
  card.className = "model-card";
  const title = document.createElement("h2");
  title.textContent = model.name;
  const types = document.createElement("p");
  types.textContent = model.types.join(", ");
  card.append(title, types);
  return card;
}

function renderModels() {
  const searchText = modelSearch.value.trim().toLocaleLowerCase("tr");
  const visibleModels = models.filter(function (model) {
    return model.name.toLocaleLowerCase("tr").includes(searchText);
  });

  modelList.replaceChildren(...visibleModels.map(createModelCard));
  apiStatus.classList.remove("error");
  apiStatus.textContent = visibleModels.length === 0
    ? "Bu aramaya uyan model yok. Daha kısa bir kelime dene."
    : visibleModels.length + " model bulundu. " + sourceNote;
}

// Sayfayı marka seçilmemiş hâline getirir
function resetPage() {
  models = [];
  modelList.replaceChildren();
  modelSearch.value = "";
  modelSearch.disabled = true;
  catalogLink.hidden = true;
  apiStatus.classList.remove("error");
  apiStatus.textContent = "Modelleri görmek için bir marka seç.";
}

async function loadBrand(brand, brandName) {
  lastRequestId++;
  const requestId = lastRequestId;

  resetPage();
  if (brand === "") {
    return;
  }

  catalogLink.hidden = false;
  catalogLink.href = "katalog.html?marka=" + encodeURIComponent(brandName);
  catalogLink.textContent = brandName + " araçlarını katalogda aç";
  showLoading(brandName);

  let loadedModels = [];
  let loadedNote = "";
  try {
    loadedModels = await fetchModels(brand);
    loadedNote = "Kaynak: NHTSA vPIC, ABD'de kayıtlı modeller.";
  } catch (apiError) {
    console.error(apiError);
    try {
      loadedModels = await fetchLocalModels(brandName);
      loadedNote = "Canlı servise ulaşılamadı, sitenin kendi kataloğundaki seriler gösteriliyor.";
    } catch (localError) {
      console.error(localError);
    }
  }

  // Bu sırada başka marka seçildiyse bu cevabı kullanma
  if (requestId !== lastRequestId) {
    return;
  }

  if (loadedModels.length === 0) {
    showError("Modeller yüklenemedi. İnternet bağlantını kontrol edip markayı yeniden seç.");
    return;
  }

  models = loadedModels.sort(function (a, b) {
    return a.name.localeCompare(b.name, "tr", { numeric: true });
  });
  sourceNote = loadedNote;
  modelSearch.disabled = false;
  renderModels();
}

// ---------- Olaylar ----------
// change: marka seçilince modeller yüklenir
brandSelect.addEventListener("change", function () {
  loadBrand(brandSelect.value, brandSelect.selectedOptions[0].textContent);
});

// input: arama kutusuna yazdıkça modeller süzülür
modelSearch.addEventListener("input", renderModels);

resetPage();
