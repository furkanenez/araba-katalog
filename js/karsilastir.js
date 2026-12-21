// =========================================================
// Araba Katalog - Karşılaştır sayfası (karsilastir.html)
// İki araç kademeli seçimle belirlenir:
// Marka -> Seri -> Kasa -> Motor -> Paket -> Yıl
// =========================================================

const DATA_URL = "data.json";

const statusMessage = document.getElementById("status-message");
const compareResult = document.getElementById("compare-result");

// Seçim adımları (katalogdakiyle aynı sıra). "key" -> data.json alanı
const PICKER_STEPS = [
  { key: "brand", label: "Marka" },
  { key: "series", label: "Seri" },
  { key: "body", label: "Kasa" },
  { key: "engine", label: "Motor" },
  { key: "trim", label: "Paket" },
  { key: "year", label: "Yıl" },
];

let allCars = [];

// İki taraf ("a" ve "b") için seçimler ve seçim kutuları
const pickers = {
  a: { container: document.getElementById("picker-a"), selections: {}, selects: {} },
  b: { container: document.getElementById("picker-b"), selections: {}, selects: {} },
};

// ---------- Durum mesajları ----------
function showLoading() {
  statusMessage.classList.remove("error");
  statusMessage.replaceChildren();
  const spinner = document.createElement("span");
  spinner.className = "spinner";
  spinner.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.textContent = "Araç verileri yükleniyor...";
  statusMessage.append(spinner, text);
}

function showError(message) {
  statusMessage.classList.add("error");
  statusMessage.textContent = message;
}

// ---------- Seçim kutularını oluşturma (createElement) ----------
function buildPicker(side) {
  const picker = pickers[side];

  PICKER_STEPS.forEach(function (step) {
    const field = document.createElement("div");
    field.className = "picker-field";

    const select = document.createElement("select");
    select.id = side + "-" + step.key; // ör. "a-brand"
    select.dataset.side = side;
    select.dataset.key = step.key;

    const label = document.createElement("label");
    label.htmlFor = select.id;
    label.textContent = step.label;

    field.append(label, select);
    picker.container.appendChild(field);
    picker.selects[step.key] = select;
  });
}

// Bir taraftaki seçimlere uyan araçlar (sadece "untilIndex"ten önceki adımlar)
function getMatchingCars(side, untilIndex) {
  const selections = pickers[side].selections;
  return allCars.filter(function (car) {
    return PICKER_STEPS.slice(0, untilIndex).every(function (step) {
      return car[step.key] === selections[step.key];
    });
  });
}

// Bir alanın farklı değerlerini sıralı döndürür (yıl: yeniden eskiye)
function getUniqueValues(cars, key) {
  const values = Array.from(new Set(cars.map(function (car) {
    return car[key];
  })));
  if (key === "year") {
    return values.sort(function (a, b) { return b - a; });
  }
  return values.sort(function (a, b) {
    return String(a).localeCompare(String(b), "tr");
  });
}

// Bir tarafın tüm seçim kutularını mevcut seçimlere göre yeniden doldurur
function renderPicker(side) {
  const picker = pickers[side];

  PICKER_STEPS.forEach(function (step, index) {
    const select = picker.selects[step.key];
    const previousComplete = PICKER_STEPS.slice(0, index).every(function (previous) {
      return picker.selections[previous.key] !== undefined;
    });

    select.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = previousComplete ? step.label + " seç" : "Önce üsttekini seç";
    select.appendChild(placeholder);

    // Önceki adımlar seçilmeden bu kutu kapalı kalır
    select.disabled = !previousComplete;
    if (!previousComplete) {
      return;
    }

    getUniqueValues(getMatchingCars(side, index), step.key).forEach(function (value) {
      const option = document.createElement("option");
      option.value = String(value);
      option.textContent = String(value);
      select.appendChild(option);
    });

    const selected = picker.selections[step.key];
    select.value = selected === undefined ? "" : String(selected);
  });
}

// Seçim değişince: o adımı kaydet, sonraki adımları temizle.
// Sonraki adımda tek seçenek kaldıysa otomatik seçilir.
function handlePickerChange(side, key, rawValue) {
  const picker = pickers[side];
  const stepIndex = PICKER_STEPS.findIndex(function (step) {
    return step.key === key;
  });

  PICKER_STEPS.slice(stepIndex).forEach(function (step) {
    delete picker.selections[step.key];
  });

  if (rawValue !== "") {
    picker.selections[key] = key === "year" ? Number(rawValue) : rawValue;
    autoSelectSingleOptions(side, stepIndex + 1);
  }

  renderPicker(side);
  renderComparison();
}

function autoSelectSingleOptions(side, fromIndex) {
  const picker = pickers[side];
  for (let index = fromIndex; index < PICKER_STEPS.length; index++) {
    const key = PICKER_STEPS[index].key;
    const values = getUniqueValues(getMatchingCars(side, index), key);
    if (values.length !== 1) {
      return;
    }
    picker.selections[key] = values[0];
  }
}

// Tüm adımları seçilmiş tarafın aracını döndürür (yoksa null)
function getSelectedCar(side) {
  const selections = pickers[side].selections;
  const complete = PICKER_STEPS.every(function (step) {
    return selections[step.key] !== undefined;
  });
  return complete ? getMatchingCars(side, PICKER_STEPS.length)[0] || null : null;
}

// ---------- Karşılaştırma alanı ----------
function renderComparison() {
  const carA = getSelectedCar("a");
  const carB = getSelectedCar("b");

  compareResult.replaceChildren();

  if (!carA || !carB) {
    const hint = document.createElement("p");
    hint.className = "status";
    hint.textContent = "Karşılaştırma tablosu için iki aracın da tüm adımlarını seç.";
    compareResult.appendChild(hint);
  }
}

// ---------- Olaylar ----------
// change: herhangi bir seçim kutusu değişince (olay delegasyonu)
Object.keys(pickers).forEach(function (side) {
  pickers[side].container.addEventListener("change", function (event) {
    const select = event.target;
    handlePickerChange(select.dataset.side, select.dataset.key, select.value);
  });
});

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

    statusMessage.textContent = "";
    buildPicker("a");
    buildPicker("b");
    renderPicker("a");
    renderPicker("b");
    renderComparison();
  } catch (error) {
    console.error(error);
    showError("Araç verileri yüklenemedi. Lütfen sayfayı yenileyin veya daha sonra tekrar deneyin.");
  }
}

loadCars();
