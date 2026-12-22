// =========================================================
// Araba Katalog - Marka Keşfet (markalar.html)
// Bir marka seçilince iki bölüm gösterilir:
// 1) Katalogdaki seriler: data.json'dan, tıklayınca katalog açılır
// 2) ABD'deki diğer modeller: NHTSA vPIC API'sinden canlı gelir
//    (ücretsiz, anahtarsız)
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
const catalogSection = document.getElementById("catalog-section");
const catalogStatus = document.getElementById("catalog-status");
const catalogList = document.getElementById("catalog-list");
const apiSection = document.getElementById("api-section");
const apiStatus = document.getElementById("api-status");
const apiList = document.getElementById("api-list");

let allCars = [];        // data.json'daki bütün araçlar
let catalogModels = [];  // [{ name: "Clio", details: "Hatchback", count: 80, url: "katalog.html?..." }]
let apiModels = [];      // [{ name: "Camry", details: "Otomobil" }]
let lastRequestId = 0;   // hızlı marka değişiminde eski cevap yenisini ezmesin

// ---------- Durum mesajları (yükleniyor / hata) ----------
function showLoading(statusElement, message) {
  statusElement.classList.remove("error");
  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.textContent = message;
  statusElement.replaceChildren(spinner, text);
}

function showMessage(statusElement, message) {
  statusElement.classList.remove("error");
  statusElement.textContent = message;
}

function showError(statusElement, message) {
  statusElement.classList.add("error");
  statusElement.textContent = message;
}

// ---------- Yardımcı fonksiyonlar ----------
// "Citroën" -> "citroen", "C-HR" -> "chr": iki kaynaktaki adlar karşılaştırılabilsin
function simplifyName(name) {
  return name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
}

function sortByName(models) {
  return models.sort(function (a, b) {
    return a.name.localeCompare(b.name, "tr", { numeric: true });
  });
}

// ---------- 1. bölüm: data.json'daki seriler ----------
function getCatalogModels(brandName) {
  const seriesMap = new Map();
  allCars.forEach(function (car) {
    if (car.brand !== brandName) {
      return;
    }
    const series = seriesMap.get(car.series) || { bodies: new Set(), count: 0 };
    series.bodies.add(car.body);
    series.count++;
    seriesMap.set(car.series, series);
  });

  return sortByName(Array.from(seriesMap, function (entry) {
    return {
      name: entry[0],
      details: Array.from(entry[1].bodies).join(", "),
      count: entry[1].count,
      url: "katalog.html?marka=" + encodeURIComponent(brandName) + "&seri=" + encodeURIComponent(entry[0]),
    };
  }));
}

// ---------- 2. bölüm: API'den modeller (fetch + async/await) ----------
// Bir markanın tek bir türdeki modelleri
async function fetchModelsOfType(brandName, typeCode) {
  const make = brandName.toLowerCase().replace("ë", "e");
  const url = API_URL + "/make/" + encodeURIComponent(make) + "/vehicletype/" + typeCode + "?format=json";
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error("API hatası: " + response.status);
  }
  const data = await response.json();

  // API "ford" için adında ford geçen başka firmaları da döndürür, onları ele
  return data.Results.filter(function (result) {
    return simplifyName(result.Make_Name) === simplifyName(brandName);
  }).map(function (result) {
    return result.Model_Name.trim();
  });
}

// Üç tür aynı anda istenir, aynı adlı modeller tek kayıtta birleştirilir
async function fetchApiModels(brandName) {
  const namesByType = await Promise.all(VEHICLE_TYPES.map(function (type) {
    return fetchModelsOfType(brandName, type.code);
  }));

  const typesByName = new Map();
  namesByType.forEach(function (names, index) {
    names.forEach(function (name) {
      const types = typesByName.get(name) || new Set();
      types.add(VEHICLE_TYPES[index].label);
      typesByName.set(name, types);
    });
  });

  return sortByName(Array.from(typesByName, function (entry) {
    return { name: entry[0], details: Array.from(entry[1]).join(", ") };
  }));
}

// ---------- Kartlar ----------
// Güvenlik: API'den gelen metinler de textContent ile yazılır
function createModelCard(model) {
  const card = document.createElement("article");
  card.className = "model-card";

  const title = document.createElement("h3");
  if (model.url) {
    // Katalogdaki seri: ad, katalogda o seriyi açan bağlantıdır
    const link = document.createElement("a");
    link.href = model.url;
    link.textContent = model.name;
    title.appendChild(link);
    card.classList.add("in-catalog");
  } else {
    title.textContent = model.name;
  }

  const details = document.createElement("p");
  details.textContent = model.details;
  card.append(title, details);

  if (model.count) {
    const count = document.createElement("p");
    count.className = "model-count";
    count.textContent = model.count + " paket";
    card.appendChild(count);
  }
  return card;
}

// Arama metnine uyan modelleri listeye çizer, kaç tane olduğunu döndürür
function renderList(listElement, models) {
  const searchText = simplifyName(modelSearch.value);
  const visibleModels = models.filter(function (model) {
    return simplifyName(model.name).includes(searchText);
  });
  listElement.replaceChildren(...visibleModels.map(createModelCard));
  return visibleModels.length;
}

function renderCatalogModels() {
  const count = renderList(catalogList, catalogModels);
  showMessage(catalogStatus, count === 0
    ? "Aramana uyan seri katalogda yok."
    : count + " seri. Katalogda açmak için birine tıkla.");
}

function renderApiModels() {
  const count = renderList(apiList, apiModels);
  if (apiModels.length === 0) {
    showMessage(apiStatus, "Canlı serviste bu markanın ABD'de kayıtlı başka modeli yok.");
  } else if (count === 0) {
    showMessage(apiStatus, "Aramana uyan model burada yok.");
  } else {
    showMessage(apiStatus, count + " model. Kaynak: NHTSA vPIC. Teknik değerleri olmadığı için katalogda yer almazlar.");
  }
}

// ---------- Marka seçimi ----------
async function loadBrand(brandName) {
  lastRequestId++;
  const requestId = lastRequestId;
  const hasBrand = brandName !== "";

  modelSearch.value = "";
  modelSearch.disabled = !hasBrand;
  catalogSection.hidden = !hasBrand;
  apiSection.hidden = !hasBrand;
  if (!hasBrand) {
    return;
  }

  catalogModels = getCatalogModels(brandName);
  renderCatalogModels();

  apiModels = [];
  apiList.replaceChildren();
  showLoading(apiStatus, "Canlı servisten " + brandName + " modelleri yükleniyor...");

  try {
    const loadedModels = await fetchApiModels(brandName);
    // Bu sırada başka marka seçildiyse bu cevabı kullanma
    if (requestId !== lastRequestId) {
      return;
    }
    // Katalogda olan modeller ikinci bölümde tekrar yazılmasın
    const catalogNames = catalogModels.map(function (model) {
      return simplifyName(model.name);
    });
    apiModels = loadedModels.filter(function (model) {
      return !catalogNames.includes(simplifyName(model.name));
    });
    renderApiModels();
  } catch (error) {
    console.error(error);
    if (requestId === lastRequestId) {
      showError(apiStatus, "Canlı servise ulaşılamadı. Yukarıdaki katalog serilerini inceleyebilir veya markayı yeniden seçebilirsin.");
    }
  }
}

// ---------- Olaylar ----------
// change: marka seçilince iki bölüm yüklenir
brandSelect.addEventListener("change", function () {
  loadBrand(brandSelect.value);
});

// input: arama kutusuna yazdıkça iki liste birlikte süzülür
modelSearch.addEventListener("input", function () {
  renderCatalogModels();
  // Canlı liste henüz gelmediyse yükleniyor veya hata mesajı kalsın
  if (apiModels.length > 0) {
    renderApiModels();
  }
});

// ---------- Başlangıç: marka listesi data.json'dan oluşturulur ----------
async function loadBrands() {
  const pageStatus = document.getElementById("page-status");
  showLoading(pageStatus, "Markalar yükleniyor...");
  try {
    const response = await fetch(LOCAL_DATA_URL);
    if (!response.ok) {
      throw new Error("Dosya hatası: " + response.status);
    }
    const data = await response.json();
    allCars = data.vehicles;
    data.brands.forEach(function (brand) {
      const option = document.createElement("option");
      option.value = brand.name;
      option.textContent = brand.name;
      brandSelect.appendChild(option);
    });
    brandSelect.disabled = false;
    showMessage(pageStatus, "");
  } catch (error) {
    console.error(error);
    showError(pageStatus, "Marka listesi yüklenemedi. Sayfayı yenileyip tekrar dene.");
  }
}

loadBrands();
