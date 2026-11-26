# Latvijas Ziņas (GitHub Pages komplekts)

Viegls, ātrs un drošs Latvijas ziņu agregators, kas darbojas kā statiska tīmekļa lapa (PWA) bez servera puses koda.

## Ziņu avoti
- **LSM.lv** (Latvijas Sabiedriskais medijs)
- **MK.gov.lv** (Ministru kabineta oficiālās ziņas)
- **Diena.lv**
- **DB.lv** (Dienas Bizness)
- **Mixnews.lv**

## Iekļautie faili
- `index.html` — pilna aplikācija ar Material Design 3 mobilā skata saskarni, kešatmiņu un CSP/XSS aizsardzību.
- `manifest.json` — PWA konfigurācija, lai lapu varētu pievienot telefona sākuma ekrānam kā lietotni.
- `icon.svg` — vektora ikona sākuma ekrānam un pārlūka cilnei.
- `.nojekyll` — tukšs fails, kas norāda GitHub Pages neizmantot Jekyll apstrādi un pasniegt failus uzreiz.

## Publicēšana GitHub Pages
1. Izpako ZIP arhīvu.
2. Augšupielādē visus 5 failus savā GitHub repozitorijā (aizstājot iepriekšējos).
