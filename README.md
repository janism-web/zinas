# Latvijas Ziņas (GitHub Pages komplekts)

Viegls, ātrs un drošs Latvijas ziņu agregators, kas darbojas kā statiska tīmekļa lapa (PWA) bez servera puses koda.

## Iekļautie faili
- `index.html` — pilna aplikācija ar Material Design 3 mobilā skata saskarni, kešatmiņu un CSP/XSS aizsardzību.
- `manifest.json` — PWA konfigurācija, lai lapu varētu pievienot telefona sākuma ekrānam kā lietotni.
- `icon.svg` — vektora ikona sākuma ekrānam un pārlūka cilnei.
- `.nojekyll` — tukšs fails, kas norāda GitHub Pages neizmantot Jekyll apstrādi un pasniegt failus uzreiz.

## Publicēšana GitHub Pages (3 soļi)
1. Izveido jaunu publisku repozitoriju vietnē **GitHub.com** (piemēram, `latvijas-zinas`).
2. Augšupielādē visus četrus failus (`index.html`, `manifest.json`, `icon.svg`, `.nojekyll`) repozitorija saknes mapē.
3. Atver repozitorija **Settings → Pages**, sadaļā **Branch** izvēlies `main` (un `/ (root)`) un spied **Save**. Pēc ~1 minūtes lapa būs pieejama adresē `https://<tavs-lietotajvards>.github.io/latvijas-zinas/`.
