// =========================================================
// Araba Katalog - Tema başlangıcı (tüm sayfalarda, ilk çalışan dosya)
// "defer" olmadan yüklenir: tema, sayfa çizilmeden önce belli olur,
// böylece sayfa açılırken yanlış renk bir an bile görünmez.
// =========================================================

const THEME_STORAGE_KEY = "araba-katalog-tema";

// localStorage bazı tarayıcı ayarlarında hata verebilir, bu yüzden try/catch
function readSavedTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch (error) {
    return null;
  }
}

// Kayıtlı tercih yoksa site koyu temayla açılır.
// <html> etiketine "dark" sınıfı eklenir; renkler CSS değişkenleriyle değişir.
document.documentElement.classList.toggle("dark", readSavedTheme() !== "light");
