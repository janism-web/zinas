# Latvijas Ziņas (GitHub Pages komplekts v4)

Viegls, ātrs un drošs Latvijas ziņu agregators, kas darbojas kā PWA bez servera puses koda.

## Uzlabojumi (v4)
- **Natīvie `<dialog>` modālie logi:** Raksta lasītājs un automātisko filtru logs pārveidoti par natīviem HTML `<dialog>` elementiem ar iebūvētu `Esc` taustiņa aizvēršanu, klikšķi uz fona (`::backdrop`) un fokusa pārvaldību.
- **Semantiska cilņu josla (`role="tablist"`):** Ziņu avotu pārslēgšana atbalsta tastatūras bultiņas (`←` / `→`) un ekrānlasītāju statusus (`aria-selected`, `aria-live`).
- **Tūlītēja ielāde (`Stale-While-Revalidate`):** Kešotās ziņas tiek parādītas uzreiz pie atvēršanas, kamēr fonā bez mirgošanas tiek ielādētas jaunākās RSS ziņas.
- **Pieejamība un SEO:** Pievienoti Open Graph (`og:*`) meta tagi, `:focus-visible` fokusa rāmji, `aria-label` pogām un Service Worker (`sw.js`) bezsaistes atbalstam.

## Iekļautie faili
- `index.html` — pilna aplikācija ar 3 rezerves starpniekserveriem (`rss2json`, `allorigins`, `corsproxy.io`), Stale-While-Revalidate kešatmiņu un CSP/XSS aizsardzību.
- `manifest.json` — PWA konfigurācija telefona sākuma ekrānam.
- `sw.js` — Service Worker kešošanai un bezsaistes darbam.
- `icon.svg` — vektora ikona.
- `.nojekyll` — GitHub Pages konfigurācijas fails.
