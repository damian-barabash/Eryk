# Eryk Ploplis — strona pianisty

Jednostronicowe portfolio: **Astro 7.4 + React 19** (wyspa odtwarzacza), statyczny HTML pod SEO, ciemny motyw.
Adres roboczy: **https://eryk.barabashflow.pl**

## Uruchomienie

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # -> dist/
npm run preview
```

Node **22.22+** (Astro przypięte do 7.4.1 — nowsze 7.4.x/7.5 wymagają Node ≥ 22.23.4).

## Gdzie co jest

| Co | Plik |
|---|---|
| Wszystkie teksty PL + EN, nagrania, nagrody, kontakt | `src/data/site.ts` (`content(lang)`) |
| Życiorys PL + EN, rekomendacje i opinie (`OPINIONS`) | `src/data/bio.ts` |
| Zdjęcia galerii | `src/assets/gallery/` + lista `GALLERY` w `site.ts` (B/W: `scripts/gallery.py`) |
| Muzyka w tle (SP!T 0:23–1:25, pętla) | `public/audio/spit.m4a`, `AMBIENT` w `src/data/eiric.ts` |
| Strony: PL `/`, EN `/en/` | `src/pages/`, wspólny układ `src/components/Page.astro` |
| Sekcje strony | `src/components/sections/*.astro` |
| Własny odtwarzacz YouTube (lista, pasek, przewijanie) | `src/islands/Player.tsx` |
| Preloader — podpis pisany piórem | `src/components/Preloader.astro` + `src/data/signature.json` (`scripts/signature.py`) |
| Style | `src/styles/global.css` |
| Animacje przy przewijaniu, menu | `src/scripts/site.ts` |
| SEO: meta, OG, JSON-LD (Person + VideoObject) | `src/layouts/Base.astro` |

### Zmiana kontaktu
`src/data/site.ts` → `CONTACT` (e-mail, Instagram, Facebook). Puste pole = element się nie pokazuje.

### Nowe nagranie
Dodaj wpis do `VIDEOS` (id z YouTube, kompozytor, utwór, czas w sekundach, data publikacji, `poster`).
Kadr na okładkę: `scripts/grade.py` (kadrowanie + jednolity grading B/W) → `src/assets/photos/<klucz>.jpg`.

### Logo i grafiki
- `npm run logo` — ścieżki SVG podpisu „Eryk Ploplis” (Pinyon Script, OFL) → `src/data/logo.json` + `public/favicon.svg`
- `python scripts/hero.py <klatka.jpg>` — zdjęcie hero (B/W)
- `python scripts/og.py` — `public/og.jpg` i `og-en.jpg` (1200×630), `apple-touch-icon.png`

## Deploy (GitHub Pages)

Push do `main` → `.github/workflows/deploy.yml` buduje i publikuje `dist/`.
Jednorazowo:
1. Settings → Pages → Source: **GitHub Actions**; Custom domain: `eryk.barabashflow.pl`, Enforce HTTPS.
2. DNS barabashflow.pl: `CNAME eryk → damian-barabash.github.io`.
