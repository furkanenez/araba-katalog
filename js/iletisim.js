// =========================================================
// Araba Katalog - İletişim formu (iletisim.html)
// Burada: gönderimde doğrulama, hatanın alanın altında
// gösterilmesi, başarı mesajı ve form taslağının saklanması
// =========================================================

const DRAFT_STORAGE_KEY = "araba-katalog-form-taslagi";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/; // ornek@site.com

const contactForm = document.getElementById("contact-form");
const formSuccess = document.getElementById("form-success");

// Her alanın kendi kontrolü vardır: sorun varsa hata metni, yoksa "" döner
const VALIDATORS = {
  name: function (value) {
    if (value === "") {
      return "Adını ve soyadını yaz.";
    }
    return value.length < 3 ? "Ad soyad en az 3 karakter olmalı." : "";
  },
  email: function (value) {
    if (value === "") {
      return "E-posta adresini yaz.";
    }
    return EMAIL_PATTERN.test(value) ? "" : "E-posta adresi ornek@site.com biçiminde olmalı.";
  },
  subject: function (value) {
    return value === "" ? "Listeden bir konu seç." : "";
  },
  message: function (value) {
    if (value === "") {
      return "Mesajını yaz.";
    }
    return value.length < 10 ? "Mesaj en az 10 karakter olmalı (şu an " + value.length + ")." : "";
  },
};

const fields = Object.keys(VALIDATORS).map(function (fieldName) {
  return document.getElementById(fieldName);
});

// ---------- Doğrulama ----------
// Hata metnini alanın hemen altındaki kutuya yazar (textContent)
function showFieldError(field, errorText) {
  const hasError = errorText !== "";
  field.classList.toggle("invalid", hasError);
  field.setAttribute("aria-invalid", String(hasError));
  document.getElementById(field.id + "-error").textContent = errorText;
}

// Alanı kontrol eder, hatayı gösterir; alan geçerliyse true döner
function validateField(field) {
  const errorText = VALIDATORS[field.id](field.value.trim());
  showFieldError(field, errorText);
  return errorText === "";
}

// ---------- Taslak (localStorage) ----------
function saveDraft() {
  const draft = {};
  fields.forEach(function (field) {
    draft[field.id] = field.value;
  });
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch (error) {
    // Kaydedilemezse form yine de çalışır
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch (error) {
    // Silinecek kayıt yoksa sorun değil
  }
}

// Sayfa yarım bırakılıp geri dönülürse yazılanlar yerine konur
function restoreDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY));
    if (draft === null) {
      return;
    }
    fields.forEach(function (field) {
      if (typeof draft[field.id] === "string") {
        field.value = draft[field.id];
      }
    });
  } catch (error) {
    // Kayıt bozuksa form boş açılır
  }
}

// ---------- Olaylar ----------
// submit: sayfa yenilenmez, önce bütün alanlar kontrol edilir
contactForm.addEventListener("submit", function (event) {
  event.preventDefault();
  formSuccess.textContent = "";

  const invalidFields = fields.filter(function (field) {
    return !validateField(field);
  });

  if (invalidFields.length > 0) {
    invalidFields[0].focus(); // kullanıcıyı ilk hatalı alana götür
    return;
  }

  const senderName = document.getElementById("name").value.trim();
  contactForm.reset();
  clearDraft();
  formSuccess.textContent = "Teşekkürler " + senderName + ", formu eksiksiz doldurdun! " +
    "Bu bir ders projesi olduğu için mesaj bir sunucuya gönderilmez.";
  formSuccess.scrollIntoView({ block: "nearest" }); // küçük ekranda mesaj görünür kalsın
});

// input: yazdıkça taslak saklanır, hatalı alan düzelince hatası kalkar
contactForm.addEventListener("input", function (event) {
  formSuccess.textContent = "";
  saveDraft();
  if (event.target.classList.contains("invalid")) {
    validateField(event.target);
  }
});

// focusout: doldurulan alandan çıkılınca o alan hemen kontrol edilir
contactForm.addEventListener("focusout", function (event) {
  if (fields.includes(event.target) && event.target.value.trim() !== "") {
    validateField(event.target);
  }
});

restoreDraft();
