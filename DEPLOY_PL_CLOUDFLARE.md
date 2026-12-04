# Wdrożenie MoveToday.pl na własną domenę przez GitHub + Cloudflare Pages

Repozytorium jest skonfigurowane pod markę **MoveToday.pl** oraz automatyczny deployment:
- `public/_headers` — nagłówki bezpieczeństwa (HSTS, `Permissions-Policy: geolocation=(self)`, cache PWA),
- `public/_redirects` — fallback SPA dla Cloudflare Pages,
- `public/robots.txt` i `public/sitemap.xml` — ustawione pod kanoniczny adres `https://movetoday.pl/`,
- `index.html` — tagi OpenGraph i Twitter Card dla **MoveToday.pl**,
- `wrangler.toml` — konfiguracja projektu `movetoday-pl`,
- `.github/workflows/deploy.yml` — automatyczny build po każdym `git push` (publikuje na `gh-pages`, a po dodaniu kluczy Cloudflare także na projekt `movetoday-pl` w Cloudflare Pages).

---

## Co zostaje po Twojej stronie (ok. 10 minut)

### Krok 1 — Rejestracja domeny `movetoday.pl`
1. Kup domenę **`movetoday.pl`** u wybranego rejestratora (np. OVHcloud, CyberFolks, Seohost lub Aftermarket; w NASK RDAP była wolna).
2. *(Ważne)* Jeśli w późniejszym czasie zechcesz też podpiąć ją pod GitHub Pages, dodaj `public/CNAME` dopiero **po** zakupie i ustawieniu DNS, żeby nie przerwać działania podglądu tymczasowego.

### Krok 2 — Podpięcie GitHub → Cloudflare Pages (0 zł/mies.)
1. Zaloguj się na **[dash.cloudflare.com](https://dash.cloudflare.com)**.
2. Wejdź w **Workers & Pages → Create → Pages → Connect to Git**.
3. Wybierz repozytorium `prokopowiczdawid-source/gdziegramy-pl`, projekt nazwij **`movetoday-pl`**, a gałąź produkcyjną ustaw na **`feat/mvp-3d`**.
4. Parametry budowania:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. Kliknij **Save and Deploy** — aplikacja stanie od razu na `https://movetoday-pl.pages.dev/` i będzie się przebudowywać przy każdym `git push`.

### Krok 3 — Podpięcie `movetoday.pl` w Cloudflare
1. W projekcie `movetoday-pl` na Cloudflare Pages otwórz **Custom domains → Set up a custom domain**.
2. Wpisz `movetoday.pl` oraz `www.movetoday.pl`.
3. Po skierowaniu serwerów nazw (NS) domeny `movetoday.pl` na Cloudflare, certyfikat SSL oraz przekierowanie `www.movetoday.pl` → `movetoday.pl` włączą się automatycznie.

### Krok 4 — Analityka i Google Search Console
1. W Cloudflare Dashboard włącz **Web Analytics** (bez cookies, zgodne z RODO).
2. Dodaj `https://movetoday.pl` w **Google Search Console** i wskaż `https://movetoday.pl/sitemap.xml`.
