# Latvijas Ziņas (GitHub Pages komplekts v3)

Viegls, ātrs un drošs Latvijas ziņu agregators, kas darbojas kā statiska tīmekļa lapa (PWA) bez servera puses koda.

## Ziņu avoti
- **LVportals.lv** (galvenais avots — likumdošana, valsts pārvaldes lēmumi, oficiālie skaidrojumi)
- **LSM.lv** (Latvijas Sabiedriskais medijs — ziņas un ekonomika)
- **DB.lv** (Dienas Bizness — ekonomika un uzņēmējdarbība)

## Iekļautie faili
- `index.html` — pilna aplikācija ar 3 rezerves starpniekserveriem (`rss2json`, `allorigins`, `corsproxy.io`), kešatmiņu un CSP/XSS aizsardzību.
- `manifest.json` — PWA konfigurācija telefona sākuma ekrānam.
- `icon.svg` — vektora ikona.
- `.nojekyll` — GitHub Pages konfigurācijas fails.

## Publicēšana GitHub Pages
1. Izpako ZIP arhīvu.
2. Augšupielādē visus 5 failus savā GitHub repozitorijā (aizstājot iepriekšējos).
