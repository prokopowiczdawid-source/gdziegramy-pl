# MoveToday.pl — Dokumentacja Operacyjna, Koszty ($0/mies.) i Monitoring

Ten plik jest stałym źródłem prawdy o infrastrukturze, zabezpieczeniach, kosztach i planie rozwoju projektu **MoveToday.pl**.

---

## 1. Architektura produkcyjna (stan aktualny)

- **Domena główna**: `https://movetoday.pl/`
- **Rejestrator domeny**: Seohost (`panel.seohost.pl`) — opłacona na 5 lat (04.12.2026 – 04.12.2031)
- **Serwery DNS (NS)**: Cloudflare (`curt.ns.cloudflare.com`, `stevie.ns.cloudflare.com`)
- **Hosting i CI/CD**:
  - Repozytorium GitHub: `prokopowiczdawid-source/gdziegramy-pl` (gałąź produkcyjna: `feat/mvp-3d`)
  - Cloudflare Workers Static Assets (`movetoday-pl`, konfiguracja w `wrangler.toml`: `[assets] directory = "./dist"`, `not_found_handling = "single-page-application"`)
  - Lustrzany podgląd awaryjny: GitHub Pages (`gh-pages`, workflow `.github/workflows/deploy.yml`)
- **Przekierowania i SSL**:
  - `http://movetoday.pl/` → `301` → `https://movetoday.pl/` (Always Use HTTPS)
  - `https://www.movetoday.pl/*` → `301` → `https://movetoday.pl/*` z zachowaniem query string (`Redirect from WWW to root` + `Preserve query string`)

---

## 2. Budżet i kontrola kosztów (zasada `$0 / mies.`)

Projekt jest zaprojektowany tak, aby **stały koszt miesięczny wynosił dokładnie 0 zł / $0**:

| Usługa | Plan / Tryb | Koszt | Limit / Warunek pozostania w 0 zł |
|---|---|---|---|
| Domena `movetoday.pl` | Rejestracja Seohost | Jednorazowo / odnowienie 2031 | Zakup opłacony z góry do 2031 r. |
| Cloudflare Workers Static Assets | Free (`[assets]` bez skryptu `main`) | **$0 / mies.** | Żądania statyczne są darmowe i bez limitu (nie dodawać `run_worker_first` bez potrzeby). |
| Cloudflare DNS + SSL + Redirects | Free Plan | **$0 / mies.** | Nielimitowany ruch statyczny + 10 reguł przekierowań. |
| Cloudflare Web Analytics | Free Plan | **$0 / mies.** | Pomiar bez cookies, automatyczny dla domeny w proxy. |
| GitHub Actions CI/CD & Monitor | Publiczne repozytorium | **$0 / mies.** | Nielimitowane minuty dla publicznych repozytoriów. |
| Mapy / Geokodowanie / Dane | OpenFreeMap, OSM Overpass, Photon, Nominatim | **$0 / mies.** | Otwarte API bez kluczy płatnych; baza Top 20 miast wbudowana statycznie (`top20OsmBaked.json`). |

### Czerwone linie kosztowe (zanim cokolwiek włączysz)
1. **Dynamiczny Worker / API (`main = ...` w `wrangler.toml`)**: wprowadza dzienny limit `100 000` wywołań Workera w planie darmowym — używać wyłącznie z `run_worker_first = ["/api/*"]`, żeby pliki statyczne nadal szły za darmo i bez limitu!
2. **Cloudflare D1 / KV / R2**: mają hojne limity darmowe, ale włączać dopiero przy starcie prawdziwych zgłoszeń B2B/użytkowników.
3. **Zero płatnych API mapowych** (np. Google Maps Places/JS API, Mapbox po przekroczeniu progu) bez wyraźnej decyzji biznesowej.

---

## 3. Bezpieczeństwo i Analityka

- **Nagłówki HTTP (`public/_headers`)**:
  - `Content-Security-Policy` (whitelist: OpenFreeMap, Nominatim, Photon, Overpass, Google Fonts, Wikimedia, Cloudflare Web Analytics)
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `Cross-Origin-Opener-Policy: same-origin`
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `X-Permitted-Cross-Domain-Policies: none`
  - `Permissions-Policy: geolocation=(self), camera=(), microphone=()`
- **Ochrona kodu (`src/core/security.ts`, `src/components/ErrorBoundary.tsx`)**:
  - Sanityzacja URL (`sanitizeHttpUrl`) blokująca `javascript:`/`data:`, escapowanie HTML w markerach (`escapeHtml`), walidacja `localStorage` (`parseStoredCustomVenues`), `ErrorBoundary` na całą aplikację i osobno na mapę 3D.
  - Plik ujawniania luk: `public/.well-known/security.txt`.
- **Ochrona Cloudflare**: `Bot fight mode` włączony, `Cloudflare managed ruleset` aktywny.
- **Analityka (`src/core/analytics.ts` + Cloudflare Web Analytics)**:
  - Bez cookies i bez zapisywania współrzędnych GPS (zgodne z RODO).

---

## 4. Automatyczny Monitoring

Workflow `.github/workflows/monitor-live.yml` uruchamia się **codziennie o 06:00 UTC** (oraz ręcznie) i automatycznie sprawdza:
1. Konfigurację `$0` w `wrangler.toml` (Cost Guard).
2. Dostępność `https://movetoday.pl/` (`200`), `/.well-known/security.txt` i `/sitemap.xml`.
3. Poprawność przekierowań `301` (`http://` → `https://` oraz `www.` → root z query stringiem).
4. Obecność nagłówków `Content-Security-Policy`, `Strict-Transport-Security` i `Cross-Origin-Opener-Policy`.

---

## 5. Jak dać AI jeszcze pełniejszy dostęp w przyszłości (bezpiecznie)

- **Kod, CI/CD, DNS publiczny, testy na żywo**: dostępne od razu przez GitHub + terminal.
- **Jeśli zechcesz zautomatyzować także deployment bezpośrednio z GitHub Actions lub odczyt metryk Cloudflare**: utwórz w Cloudflare token **tylko z wymaganymi uprawnieniami** (np. *Analytics:Read* / *Workers Scripts:Edit*) i zapisz go jako sekret w GitHub (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) lub przez bezpieczną kartę poświadczeń — **nigdy nie wklejaj tokenów w zwykłej wiadomości tekstowej**.

---

## 6. Roadmapa rozwoju (SEO → Dane → Monetyzacja)

1. **Google Search Console**: weryfikacja DNS domeny `movetoday.pl` i zgłoszenie `https://movetoday.pl/sitemap.xml`.
2. **SEO Techniczne + JSON-LD**: dodanie danych strukturalnych `Schema.org` (`WebApplication`, `SportsActivityLocation`), pełny URL `og:image` (`1200×630`) i dynamiczne `<title>`/`canonical`.
3. **Programmatic SEO (`Miasto × Sport`)**: statyczne strony `/warszawa/padel/`, `/krakow/silownie/` itd. generowane przy `npm run build` (0 zł kosztu na Workers Static Assets).
4. **Backend zgłoszeń (Cloudflare D1)**: prawdziwe zapisywanie „Zgłoś / Przejmij obiekt” pod `api/*` (bez wpływu na darmowy ruch statyczny).
5. **Monetyzacja**: wyróżnione wizytówki PRO dla klubów, linki afiliacyjne rezerwacji, raporty popytu dla sieci i gmin.
