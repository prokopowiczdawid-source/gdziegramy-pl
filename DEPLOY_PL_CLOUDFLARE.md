# Wdrożenie GdzieGramy.pl na własną domenę przez GitHub + Cloudflare Pages

Repozytorium ma już przygotowaną całą konfigurację techniczną:
- `public/_headers` — nagłówki bezpieczeństwa (HSTS, `Permissions-Policy: geolocation=(self)`, cache PWA),
- `public/_redirects` — fallback SPA dla Cloudflare Pages,
- `public/robots.txt` i `public/sitemap.xml` — gotowe pod Google Search Console,
- `index.html` — tagi OpenGraph i Twitter Card (podgląd linku na WhatsApp / Messengerze / LinkedIn),
- `wrangler.toml` — konfiguracja projektu `gdziegramy-pl`,
- `.github/workflows/deploy.yml` — automatyczny build po każdym `git push` (publikuje na `gh-pages`, a po dodaniu kluczy Cloudflare także na Cloudflare Pages).

---

## Co zostaje do zrobienia po Twojej stronie (ok. 10 minut)

### Krok 1 — Rejestracja domeny
> Uwaga: domena `gdziegramy.pl` jest już zajęta w NASK (zarejestrowana do 24.05.2027, zaparkowana na `dns-parking.com`).
1. Wybierz i zarejestruj dostępną domenę (np. u rejestratora typu OVH, CyberFolks, Seohost lub odkup `gdziegramy.pl` przez Aftermarket; przy planach na DE/UK rozważ też `.com` / `.eu`).
2. W `public/sitemap.xml` podmień domenę `gdziegramy-pl.pages.dev` na swoją docelową domenę.

### Krok 2 — Podpięcie GitHub → Cloudflare Pages (0 zł/mies.)
1. Załóż bezpłatne konto na [dash.cloudflare.com](https://dash.cloudflare.com).
2. Wejdź w **Workers & Pages → Create → Pages → Connect to Git**.
3. Wybierz repozytorium `prokopowiczdawid-source/gdziegramy-pl` oraz gałąź produkcyjną **`feat/mvp-3d`**.
4. Ustaw parametry budowania:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. Kliknij **Save and Deploy** — od tej pory strona działa na `https://gdziegramy-pl.pages.dev/` i odświeża się automatycznie po każdym `git push`.

### Krok 3 — Podpięcie Twojej domeny w Cloudflare
1. W projekcie Cloudflare Pages otwórz zakładkę **Custom domains → Set up a custom domain**.
2. Wpisz swoją domenę (np. `twojadomena.pl` oraz `www.twojadomena.pl`).
3. Jeśli przeniesiesz DNS domeny na serwery nazw Cloudflare (zalecane, 0 zł), Cloudflare sam ustawi rekordy `CNAME`, certyfikat SSL i przekierowanie `www` → bez `www`.

### Krok 4 — Analityka i Google (po uruchomieniu domeny)
1. W Cloudflare Dashboard włącz **Web Analytics** (bez cookies, zgodne z RODO) i wklej podany snippet do `index.html` lub włącz auto-iniekcję w Cloudflare.
2. Dodaj domenę w **Google Search Console** i prześlij `/sitemap.xml`.

---

## Opcjonalny deploy automatyczny z GitHub Actions do Cloudflare
Jeśli wolisz wypychać build z GitHub Actions (`.github/workflows/deploy.yml` już ma ten krok gotowy):
1. W GitHub repo → **Settings → Secrets and variables → Actions** dodaj:
   - `CLOUDFLARE_API_TOKEN` (uprawnienie: *Cloudflare Pages: Edit*)
   - `CLOUDFLARE_ACCOUNT_ID` (ID konta widoczne w URL panelu Cloudflare)
2. Każdy kolejny push automatycznie zaktualizuje zarówno GitHub Pages, jak i Cloudflare Pages.
