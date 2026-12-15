# Adriatic Atelier — Regionalni iskalnik najcenejših letov & Historian cen

Sodobna spletna aplikacija za iskanje in primerjavo najcenejših povratnih letalskih kart iz **7 bližnjih letališč regije Alpe–Jadran**:
- **Ljubljana** (`LJU` – Jože Pučnik)
- **Trst** (`TRS` – Ronchi dei Legionari)
- **Celovec** (`KLU` – Klagenfurt)
- **Zagreb** (`ZAG` – Franjo Tuđman)
- **Gradec** (`GRZ` – Graz)
- **Benetke – Treviso** (`TSF`)
- **Benetke – Marco Polo** (`VCE`)

## Ključne funkcionalnosti

- **Kartografski zemljevid poletov po Evropi**: interaktivni pregled vseh smeri letov, hitra približanja regij (*Cela Evropa*, *Sredozemlje & otoki*, *Zahod & sever*, *Regija Alpe–Jadran*) ter prikaz vseh bližnjih letališč, ki letijo v izbrano mesto.
- **Realni strošek s potjo iz Ljubljane**: enoklikovni vklop ocene stroška prevoza/goriva in časa vožnje do posameznega letališča za realno primerjavo »od vrat do vrat«.
- **12-mesečni Historian cen**: analiza sezonskega povprečja, minimuma in priporočilo *Kupi zdaj / Počakaj* z interaktivnim 12-mesečnim grafikonom.
- **Moj kovček**: shranjevanje priljubljenih vozovnic in vzporedna primerjava izbranih pobegov.
- **Več virov podatkov**:
  1. Samodejna dnevna baza `public/data/price-history.json` (posodobljena vsak dan prek GitHub Actions),
  2. Iskanje v živo prek **Kiwi.com Tequila API** (Ryanair, Wizz Air, easyJet, Volotea, Vueling ...),
  3. **Amadeus Self-Service API** (OAuth2),
  4. Bogat vgrajen **Demo način** za takojšnje raziskovanje brez API ključev.

---

## Lokalni razvoj

```bash
npm install
npm run dev
```

Produkcijski prevod in preverjanje kode:

```bash
npm run lint
npm run build
npm run preview
```

---

## Objava na GitHub & brezplačno gostovanje na GitHub Pages

Projekt je že v celoti nastavljen za samodejno objavo prek **GitHub Actions** (`base: './'` v `vite.config.js` in delovni tok `.github/workflows/deploy-pages.yml`).

### 1. Ustvari nov repozitorij na GitHubu in potisni kodo

Na [github.com/new](https://github.com/new) ustvari nov repozitorij (npr. `iskalnik-letov`), nato v tej mapi zaženi:

```bash
git remote add origin https://github.com/<TVOJE-UPORABNISKO-IME>/iskalnik-letov.git
git push -u origin main
```

### 2. Vklopi GitHub Pages

1. V svojem GitHub repozitoriju odpri **Settings → Pages**.
2. Pod **Build and deployment → Source** izberi **GitHub Actions**.
3. Ob vsakem `git push` (in po vsaki dnevni posodobitvi cen) se stran samodejno prevede in objavi na `https://<uporabnisko-ime>.github.io/iskalnik-letov/`.

### 3. (Neobvezno) Vklopi avtomatski dnevni zajem živih cen

Delovni tok `.github/workflows/daily-flight-tracker.yml` vsako jutro ob **06:00 UTC** preveri cene za vseh 7 letališč in 12 mesecev ter posodobi `public/data/price-history.json`:

Javne cene Ryanair se zbirajo brez ključa. Cene Google Flights za Ljubljano, Zagreb, Trst in Gradec dodaš s **SerpApi**:

1. Registriraj se na [serpapi.com](https://serpapi.com) (brezplačni paket: 250 iskanj na mesec).
2. Ključ shrani v **Settings → Secrets and variables → Actions** kot `SERPAPI_KEY`.

Vsak zagon porabi 6 iskanj, dnevni urnik torej do 186 na mesec. Ročni zagoni se prištejejo. Vikendi se preverijo vsak dan za vsa 4 letališča, enotedenski termini pa izmenično: en dan Ljubljana in Trst, drugi dan Zagreb in Gradec. Google vrne najcenejši termin v naslednjih 6 mesecih.

Če imaš dostop do Kiwi Tequila, lahko dodaš še tega:

1. Pridobi API ključ na [tequila.kiwi.com](https://tequila.kiwi.com/).
2. V GitHub repozitoriju odpri **Settings → Secrets and variables → Actions → New repository secret**.
3. Dodaj skrivnost z imenom `KIWI_TEQUILA_API_KEY` in prilepi svoj ključ.
4. V zavihku **Actions → Daily Flight Price Tracker** lahko klikneš **Run workflow** za takojšnji prvi zajem. Ko se zaključi, spletna stran nove cene samodejno naloži ob obisku!

---

## Alternativna objava (Vercel / Netlify)

Ker gre za standardni Vite projekt (`dist` izhodna mapa), lahko repozitorij z enim klikom povežeš tudi z **Vercel** ali **Netlify**:
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
