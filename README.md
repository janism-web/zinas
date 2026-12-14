# Latvijas Ziņas (GitHub Pages komplekts v7)

Viegls, ātrs un drošs Latvijas ziņu agregators, kas darbojas kā PWA bez servera puses koda.

## Uzlabojumi (v7 — Solis 2–5)
- **Solis 2 (MD3 Dizainers):** Material Design 3 krāsu marķieri (`--md-sys-color-primary`, `--md-sys-color-surface-container`, `--md-sys-color-secondary-container`), dinamisks `<meta name="theme-color">` gaišajam/tumšajam režīmam, MD3 kapsulu pogas un interaktīvie *State Layers*.
- **Solis 3 (UI Audits):** Visi pieskāriena laukumi palielināti līdz `48×48dp` (galvenes ikonas, grāmatzīmes, meklēšanas dzēšana, avotu čipi ar `✓` atzīmi), pievienots *MD3 Snackbar* apstiprinājumiem un peldošā poga **„Uz augšu”**.
- **Solis 4 (Koda Drošība):** CSS un JS izdalīti atsevišķos failos (`style.css`, `app.js`), kas ļāva izņemt `'unsafe-inline'` no `Content-Security-Policy`; pilnībā novērsta `innerHTML` izmantošana dinamiskajam saturam.
- **Solis 5 (ZIP Pakotājs):** Gatavs publicēšanai statiskā serverī (piem., GitHub Pages).

## Iekļautie faili
- `index.html`, `style.css`, `app.js` — lietotnes struktūra, MD3 dizains un RSS agregatora loģika.
- `manifest.json` — PWA konfigurācija ar vektora un PNG ikonām.
- `sw.js` — Service Worker bezsaistes kešošanai (`lv-zinas-v7`).
- `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` — ikonas visām ierīcēm.
- `.nojekyll` — GitHub Pages konfigurācijas fails.
