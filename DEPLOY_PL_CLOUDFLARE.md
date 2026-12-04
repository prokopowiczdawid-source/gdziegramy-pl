# Wdrożenie MoveToday.pl na własną domenę przez GitHub + Cloudflare Workers (Static Assets)

Repozytorium jest skonfigurowane pod markę **MoveToday.pl** oraz automatyczny deployment:
- `public/_headers` — nagłówki bezpieczeństwa (HSTS, `Permissions-Policy: geolocation=(self)`, cache PWA),
- `public/_redirects` — reguły przekierowań,
- `public/robots.txt` i `public/sitemap.xml` — ustawione pod kanoniczny adres `https://movetoday.pl/`,
- `index.html` — tagi OpenGraph i Twitter Card dla **MoveToday.pl**,
- `wrangler.toml` — konfiguracja projektu `movetoday-pl` jako Cloudflare Workers Static Assets (`[assets] directory = "./dist"` i `not_found_handling = "single-page-application"`),
- `.github/workflows/deploy.yml` — automatyczny build po każdym `git push` (publikuje na `gh-pages`, a po dodaniu kluczy Cloudflare także na projekt `movetoday-pl` w Cloudflare Workers).

---

## Co zostaje po Twojej stronie (ok. 10 minut)

### Krok 1 — Rejestracja domeny `movetoday.pl`
1. Kup domenę **`movetoday.pl`** u wybranego rejestratora (np. OVHcloud, CyberFolks, Seohost lub Aftermarket; w NASK RDAP była wolna).
2. *(Ważne)* Jeśli w późniejszym czasie zechcesz też podpiąć ją pod GitHub Pages, dodaj `public/CNAME` dopiero **po** zakupie i ustawieniu DNS, żeby nie przerwać działania podglądu tymczasowego.

### Krok 2 — Podpięcie GitHub → Cloudflare Workers & Pages (0 zł/mies.)
1. Zaloguj się na **[dash.cloudflare.com](https://dash.cloudflare.com)**.
2. Wejdź w **Workers & Pages → Create** i podłącz repozytorium GitHub `prokopowiczdawid-source/gdziegramy-pl`.
3. Nazwij projekt **`movetoday-pl`**, a gałąź produkcyjną (**Production branch**) ustaw na **`feat/mvp-3d`**.
4. Parametry budowania i wdrożenia:
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
5. Kliknij **Save and Deploy** — aplikacja stanie od razu pod adresem tymczasowym `*.workers.dev` i będzie się przebudowywać automatycznie przy każdym `git push`.

### Krok 3 — Podpięcie `movetoday.pl` w Cloudflare
1. Jeśli domeny `movetoday.pl` nie ma jeszcze na Twoim koncie Cloudflare, dodaj ją przez **Domains → Onboard a domain** (plan Free 0 zł), skopiuj 2 serwery nazw (NS) z Cloudflare i wklej je w panelu rejestratora domeny.
2. W projekcie `movetoday-pl` wejdź w zakładkę **Domains → + Add → Custom domain**.
3. Dodaj `movetoday.pl` oraz `www.movetoday.pl` — certyfikat SSL oraz obsługa HTTPS włączą się automatycznie po propagacji DNS.

### Krok 4 — Analityka i Google Search Console
1. W Cloudflare Dashboard włącz **Web Analytics** (bez cookies, zgodne z RODO).
2. Dodaj `https://movetoday.pl` w **Google Search Console** i wskaż `https://movetoday.pl/sitemap.xml`.
