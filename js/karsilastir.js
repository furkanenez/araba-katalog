// =========================================================
// Araba Katalog - Karşılaştır sayfası (karsilastir.html)
// İki araç kademeli seçimle belirlenir:
// Marka -> Seri -> Kasa -> Motor -> Paket -> Yıl
// =========================================================

const DATA_URL = "data.json";

const statusMessage = document.getElementById("status-message");
const compareResult = document.getElementById("compare-result");
const swapButton = document.getElementById("swap-button");
const resetButton = document.getElementById("reset-button");

// Son karşılaştırma localStorage'da saklanır: { a: 12, b: 340 }
const COMPARE_STORAGE_KEY = "araba-katalog-karsilastirma";

// Tablodaki satırlar. "better": hangi değerin daha iyi sayılacağı
const COMPARE_ROWS = [
  { label: "Marka / Seri", getText: function (car) { return car.brand + " " + car.series; } },
  { label: "Kasa", getText: function (car) { return car.body; } },
  { label: "Motor", getText: function (car) { return car.engine; } },
  { label: "Paket", getText: function (car) { return car.trim; } },
  {
    label: "Model yılı",
    getText: function (car) { return String(car.year); },
    getNumber: function (car) { return car.year; },
    better: "higher",
  },
  { label: "Yakıt", getText: function (car) { return car.fuel; } },
  {
    label: "Motor gücü",
    getText: function (car) { return car.horsepower + " HP"; },
    getNumber: function (car) { return car.horsepower; },
    better: "higher",
  },
  { label: "Vites", getText: function (car) { return car.transmission; } },
  {
    label: "Ortalama tüketim",
    getText: function (car) { return car.consumption + " " + car.consumptionUnit; },
    getNumber: function (car) { return car.consumption; },
    better: "lower",
    // Benzin (L/100 km) ile elektrik (kWh/100 km) birbiriyle kıyaslanmaz
    isComparable: function (carA, carB) { return carA.consumptionUnit === carB.consumptionUnit; },
  },
];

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

// ---------- Karşılaştırma tablosu ----------
// Hangi araç daha iyi? "a", "b" veya null (eşit / kıyaslanamaz)
function findBetterSide(row, carA, carB) {
  if (!row.better || (row.isComparable && !row.isComparable(carA, carB))) {
    return null;
  }
  const valueA = row.getNumber(carA);
  const valueB = row.getNumber(carB);
  if (valueA === valueB) {
    return null;
  }
  const aIsHigher = valueA > valueB;
  if (row.better === "higher") {
    return aIsHigher ? "a" : "b";
  }
  return aIsHigher ? "b" : "a";
}

function createCell(tagName, text) {
  const cell = document.createElement(tagName);
  cell.textContent = text;
  return cell;
}

function createValueCell(text, isBetter) {
  const cell = createCell("td", text);
  if (isBetter) {
    cell.classList.add("better");
    // Ekran okuyucular renk göremez, bu yüzden yazıyla da belirtilir
    const note = document.createElement("span");
    note.className = "visually-hidden";
    note.textContent = " (daha iyi)";
    cell.appendChild(note);
  }
  return cell;
}

function buildComparisonTable(carA, carB) {
  const wrapper = document.createElement("div");
  wrapper.className = "table-wrapper";

  const table = document.createElement("table");
  table.className = "compare-table";

  const caption = document.createElement("caption");
  caption.textContent = "Teknik özellik karşılaştırması (daha iyi değerler yeşil)";
  table.appendChild(caption);

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  ["Özellik", "1. Araç", "2. Araç"].forEach(function (title) {
    const th = createCell("th", title);
    th.scope = "col";
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);

  const tbody = document.createElement("tbody");
  const wins = { a: 0, b: 0 };

  COMPARE_ROWS.forEach(function (row) {
    const betterSide = findBetterSide(row, carA, carB);
    if (betterSide) {
      wins[betterSide]++;
    }

    const tr = document.createElement("tr");
    const th = createCell("th", row.label);
    th.scope = "row";
    tr.append(
      th,
      createValueCell(row.getText(carA), betterSide === "a"),
      createValueCell(row.getText(carB), betterSide === "b")
    );
    tbody.appendChild(tr);
  });

  table.append(thead, tbody);
  wrapper.appendChild(table);
  return { element: wrapper, wins: wins };
}

function renderComparison() {
  const carA = getSelectedCar("a");
  const carB = getSelectedCar("b");

  compareResult.replaceChildren();
  saveComparison(carA, carB);

  if (!carA || !carB) {
    const hint = document.createElement("p");
    hint.className = "status";
    hint.textContent = "Karşılaştırma tablosu için iki aracın da tüm adımlarını seç.";
    compareResult.appendChild(hint);
    return;
  }

  const result = buildComparisonTable(carA, carB);

  const summary = document.createElement("p");
  summary.className = "compare-summary";
  if (result.wins.a === result.wins.b) {
    summary.textContent = "Sonuç: iki araç kıyaslanan kalemlerde eşit (" + result.wins.a + " - " + result.wins.b + ").";
  } else {
    const leader = result.wins.a > result.wins.b ? "1. araç" : "2. araç";
    summary.textContent = "Sonuç: " + leader + " öne çıkıyor (" + result.wins.a + " - " + result.wins.b + ").";
  }

  compareResult.append(summary, result.element);
}

// ---------- localStorage: son karşılaştırmayı hatırla ----------
function saveComparison(carA, carB) {
  try {
    localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify({
      a: carA ? carA.id : null,
      b: carB ? carB.id : null,
    }));
  } catch (error) {
    // Kaydedilemezse karşılaştırma sadece bu oturumda kalır
  }
}

function loadSavedComparison() {
  try {
    const saved = JSON.parse(localStorage.getItem(COMPARE_STORAGE_KEY));
    return saved && typeof saved === "object" ? saved : {};
  } catch (error) {
    return {};
  }
}

// Kayıtlı aracın bilgilerini o tarafın seçimlerine yazar
function setSelectionsFromCar(side, carId) {
  const car = allCars.find(function (item) {
    return item.id === carId;
  });
  pickers[side].selections = {};
  if (car) {
    PICKER_STEPS.forEach(function (step) {
      pickers[side].selections[step.key] = car[step.key];
    });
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

// click: iki aracın yerini değiştir
swapButton.addEventListener("click", function () {
  const temporary = pickers.a.selections;
  pickers.a.selections = pickers.b.selections;
  pickers.b.selections = temporary;
  renderPicker("a");
  renderPicker("b");
  renderComparison();
});

// click: tüm seçimleri temizle
resetButton.addEventListener("click", function () {
  pickers.a.selections = {};
  pickers.b.selections = {};
  renderPicker("a");
  renderPicker("b");
  renderComparison();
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

    // Önceki ziyaretten kalan karşılaştırmayı geri yükle
    const saved = loadSavedComparison();
    setSelectionsFromCar("a", saved.a);
    setSelectionsFromCar("b", saved.b);

    renderPicker("a");
    renderPicker("b");
    renderComparison();
  } catch (error) {
    console.error(error);
    showError("Araç verileri yüklenemedi. Lütfen sayfayı yenileyin veya daha sonra tekrar deneyin.");
  }
}

loadCars();
