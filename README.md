# Eryk Ploplis — strona pianisty

Portfolio: **Astro 7.4 + React 19** + Supabase (panel), statyczny HTML pod SEO, ciemny motyw.
Adres: **https://erykploplis.com**

## Uruchomienie

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # -> dist/
npm run preview
```

Node **22.22+** (Astro przypięte do 7.4.1 — nowsze 7.4.x/7.5 wymagają Node ≥ 22.23.4).

## Skąd bierze się treść

Teksty, zdjęcia, filmy i ustawienia są w panelu **https://erykploplis.com/admin/** (Supabase, projekt `eryk-ploplis-cms`).
Szkic → „Opublikuj” → nowa wersja → GitHub Actions buduje statyczne HTML. Goście strony nie łączą się z bazą.
`npm run dev` i `npm run build` najpierw pobierają opublikowaną treść (`tools/fetch-content.mjs` → `src/content/site.json`, `public/m/`).

| Co | Plik |
|---|---|
| Typy treści | `src/content/types.ts` |
| Komponenty strony (te same w podglądzie panelu) | `src/site/` |
| Panel: ekrany, edytor, konwersja plików, zapis | `src/admin/` |
| Baza, uprawnienia, funkcje `users` i `publish` | `supabase/` |
| Strony PL `/`, EN `/en/`, podstrony | `src/pages/`, układ `src/components/Page.astro` |
| Odtwarzacz (YouTube i MP4) | `src/site/Player.tsx`, uruchamia go `src/scripts/players.ts` |
| SEO: meta, OG, JSON-LD | `src/layouts/Base.astro` |
| Style strony / panelu | `src/styles/global.css` / `src/admin/admin.css` |
| Instrukcja PDF dla klienta | `public/admin/instrukcja.pdf`, generator `tools/instrukcja.mjs` |

Zdjęcia, filmy i dźwięk są zmniejszane w przeglądarce, przed wysłaniem (`src/admin/convert.ts`). Limity: 1 GB łącznie, 50 MB na plik.

### Logo i grafiki
- `npm run logo` — ścieżki SVG podpisu „Eryk Ploplis” (Pinyon Script, OFL) → `src/data/logo.json` + `public/favicon.svg`
- `python scripts/hero.py <klatka.jpg>` — zdjęcie hero (B/W)
- `python scripts/og.py` — `public/og.jpg` i `og-en.jpg` (1200×630), `apple-touch-icon.png`

## Deploy (GitHub Pages)

- `deploy.yml`: push do `main` albo publikacja w panelu.
- `sync.yml`: co 15 minut porównuje wersję w panelu z `version.json` na stronie i w razie różnicy uruchamia deploy.
- Szybsza publikacja (2–3 min): token GitHub (fine-grained, tylko to repozytorium, Actions: write) jako sekret `GH_DISPATCH_TOKEN` w funkcjach Supabase.

Settings → Pages → Source: **GitHub Actions**, Custom domain: `erykploplis.com`, Enforce HTTPS.
