Bu klasöre markaların resmi logo dosyalarını koyabilirsin (ör. renault.svg veya renault.png).
Sonra data.json içindeki "brands" listesinde ilgili markanın "logo" alanına dosya yolunu yaz:
  { "name": "Renault", "shortName": "RE", "logo": "img/logos/renault.svg" }
Logo yoksa (logo: null) marka rozeti (ör. "RE") gösterilir. İkisi de aynı boyutta görünür.
Logoları markaların resmi basın/medya sayfalarından al ve README'de kaynağını belirt.
