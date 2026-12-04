import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';

const BASE_URL = 'https://movetoday.pl';
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const TODAY_ISO = new Date().toISOString().slice(0, 10);

function renderBaseCss() {
  return `
    :root {
      color-scheme: light;
      --bg: #f8fafc;
      --card: #ffffff;
      --ink: #0f172a;
      --muted: #475569;
      --line: #e2e8f0;
      --accent: #ea580c;
      --accent-dark: #c2410c;
      --green: #15803d;
      --green-bg: #f0fdf4;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.55;
    }
    a { color: inherit; }
    .wrap { max-width: 1120px; margin: 0 auto; padding: 20px 18px 56px; }
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      flex-wrap: wrap; padding-bottom: 16px; border-bottom: 1px solid var(--line);
    }
    .brand {
      display: inline-flex; align-items: center; gap: 10px; text-decoration: none;
      font-weight: 800; font-size: 18px; letter-spacing: -0.02em;
    }
    .brand-dot {
      width: 12px; height: 12px; border-radius: 999px; background: var(--accent);
      box-shadow: 0 0 0 4px rgba(234, 88, 12, 0.16);
    }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13px; color: var(--muted); }
    .nav-links a { text-decoration: none; font-weight: 600; }
    .nav-links a:hover { color: var(--accent); }
    .crumbs { margin: 16px 0 10px; font-size: 12.5px; color: var(--muted); display: flex; flex-wrap: wrap; gap: 6px; }
    .crumbs a { text-decoration: none; color: var(--muted); }
    .crumbs a:hover { color: var(--accent); text-decoration: underline; }
    .hero {
      background: var(--card); border: 1px solid var(--line); border-radius: 18px;
      padding: 24px; margin: 12px 0 22px; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
    }
    h1 { margin: 0 0 10px; font-size: clamp(24px, 3.4vw, 34px); line-height: 1.18; letter-spacing: -0.02em; }
    .lead { margin: 0 0 16px; color: var(--muted); font-size: 15px; max-width: 78ch; }
    .stats { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 18px; }
    .stat-pill {
      padding: 6px 12px; border-radius: 999px; font-size: 12.5px; font-weight: 700;
      background: #f1f5f9; border: 1px solid var(--line);
    }
    .stat-pill.green { background: var(--green-bg); color: var(--green); border-color: #bbf7d0; }
    .cta-row { display: flex; flex-wrap: wrap; gap: 10px; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 11px 18px; border-radius: 12px;
      font-weight: 700; font-size: 14px; text-decoration: none; border: 1px solid var(--line); background: #fff;
    }
    .btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
    .btn.primary:hover { background: var(--accent-dark); }
    h2 { font-size: 20px; margin: 26px 0 12px; letter-spacing: -0.01em; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }
    .card {
      background: var(--card); border: 1px solid var(--line); border-radius: 14px;
      padding: 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 10px;
    }
    .card.is-free { border-color: #86efac; background: linear-gradient(180deg, #ffffff 0%, #f0fdf4 100%); }
    .card-title { margin: 0; font-size: 15.5px; font-weight: 800; line-height: 1.3; }
    .card-meta { font-size: 12.5px; color: var(--muted); }
    .badges { display: flex; flex-wrap: wrap; gap: 6px; font-size: 11.5px; font-weight: 700; }
    .badge { padding: 3px 8px; border-radius: 8px; background: #f1f5f9; color: #334155; }
    .badge.free { background: #dcfce7; color: var(--green); }
    .badge.card-ok { background: #eff6ff; color: #1d4ed8; }
    .card-foot {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding-top: 10px; border-top: 1px solid #f1f5f9; font-size: 12.5px;
    }
    .card-link { color: var(--accent); font-weight: 700; text-decoration: none; }
    .card-link:hover { text-decoration: underline; }
    .chip-grid { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip {
      padding: 7px 12px; border-radius: 10px; background: #fff; border: 1px solid var(--line);
      font-size: 13px; font-weight: 600; text-decoration: none;
    }
    .chip:hover { border-color: var(--accent); color: var(--accent); }
    .chip.active { background: #fff7ed; border-color: var(--accent); color: var(--accent-dark); }
    footer {
      margin-top: 40px; padding-top: 18px; border-top: 1px solid var(--line);
      font-size: 12.5px; color: var(--muted); display: flex; flex-wrap: wrap;
      justify-content: space-between; gap: 12px;
    }
  `;
}

function renderHtmlPage({
  title,
  description,
  canonicalUrl,
  breadcrumbs,
  jsonLd,
  bodyHtml
}) {
  return `<!doctype html>
<html lang="pl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${canonicalUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="pl_PL" />
    <meta property="og:site_name" content="MoveToday.pl" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${BASE_URL}/icon-512.png" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${BASE_URL}/icon-512.png" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
    <style>${renderBaseCss()}</style>
    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  </head>
  <body>
    <div class="wrap">
      <header class="topbar">
        <a class="brand" href="/">
          <span class="brand-dot" aria-hidden="true"></span>
          <span>MoveToday.pl</span>
        </a>
        <nav class="nav-links" aria-label="Nawigacja główna">
          <a href="/">Mapa 3D</a>
          <a href="/warszawa/">Warszawa</a>
          <a href="/krakow/">Kraków</a>
          <a href="/wroclaw/">Wrocław</a>
          <a href="/dla-obiektow/">Dla obiektów</a>
          <a href="/o-projekcie/">O projekcie</a>
        </nav>
      </header>
      <nav class="crumbs" aria-label="Breadcrumb">
        ${breadcrumbs
          .map((b, idx) =>
            idx < breadcrumbs.length - 1
              ? `<a href="${b.path}">${b.name}</a><span aria-hidden="true">/</span>`
              : `<span>${b.name}</span>`
          )
          .join('')}
      </nav>
      ${bodyHtml}
      <footer>
        <span>© ${new Date().getFullYear()} MoveToday.pl — Przestrzenna Mapa 3D Obiektów Sportowych w Polsce</span>
        <div class="nav-links">
          <a href="/o-projekcie/">O projekcie</a>
          <a href="/dla-obiektow/">Dla obiektów</a>
          <a href="/polityka-prywatnosci/">Prywatność i RODO</a>
        </div>
      </footer>
    </div>
  </body>
</html>
`;
}

async function writePage(relPath, html) {
  const fullPath = path.join(DIST_DIR, relPath, 'index.html');
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, html, 'utf8');
}

function formatPriceBadge(v, escapeHtml) {
  if (v.pricingMode === 'free' || v.categoryType === 'public_free') {
    return '<span class="badge free">Publiczne · 0 zł</span>';
  }
  if (v.priceVerified !== false && v.basePricePln > 0) {
    const unit = v.pricingMode === 'court' ? 'zł/h' : 'zł/wejście';
    return `<span class="badge">${v.basePricePln} ${unit}</span>`;
  }
  return '<span class="badge">Wg cennika obiektu</span>';
}

function formatCardsBadge(v, escapeHtml) {
  const cards = v.acceptedCards || [];
  if (!cards.length) return '';
  const labels = cards
    .slice(0, 3)
    .map((c) => {
      if (c === 'multisport_plus' || c === 'multisport_classic') return 'MultiSport';
      if (c === 'medicover') return 'Medicover';
      if (c === 'fitprofit') return 'FitProfit';
      if (c === 'pzu_sport') return 'PZU Sport';
      return c;
    })
    .filter((val, idx, arr) => arr.indexOf(val) === idx);
  return `<span class="badge card-ok">${escapeHtml(labels.join(' · '))}</span>`;
}

async function main() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent'
  });

  try {
    const [
      { WARSAW_VENUES },
      { loadBakedTop20Venues },
      { TOP_20_POLAND_CITIES, cityToUserLocation },
      { calculateTravel },
      { SPORT_SEO_LIST, slugifyPl, getCityLocative },
      { escapeHtml, sanitizeHttpUrl }
    ] = await Promise.all([
      vite.ssrLoadModule('/src/core/venuesData.ts'),
      vite.ssrLoadModule('/src/core/polandBakedVenues.ts'),
      vite.ssrLoadModule('/src/core/polandTop20Cities.ts'),
      vite.ssrLoadModule('/src/core/geoEngine.ts'),
      vite.ssrLoadModule('/src/core/seoData.ts'),
      vite.ssrLoadModule('/src/core/security.ts')
    ]);

    const bakedTop20 = loadBakedTop20Venues(WARSAW_VENUES);
    const allVenues = [...WARSAW_VENUES, ...bakedTop20];

    const sitemapUrls = [
      { loc: `${BASE_URL}/`, priority: '1.0', changefreq: 'weekly' }
    ];

    const cityChipsHtml = TOP_20_POLAND_CITIES.map(
      (c) => `<a class="chip" href="/${slugifyPl(c.name)}/">${escapeHtml(c.name)}</a>`
    ).join('');

    let pageCount = 0;

    for (const city of TOP_20_POLAND_CITIES) {
      const citySlug = slugifyPl(city.name);
      const inCity = getCityLocative(city.name);
      const origin = cityToUserLocation(city, 'pl');

      const cityVenues = allVenues
        .map((v) => ({ venue: v, travel: calculateTravel(origin, v) }))
        .filter((item) => item.travel.distanceKm <= 25)
        .sort((a, b) => a.travel.distanceKm - b.travel.distanceKm);

      const freeCount = cityVenues.filter(
        ({ venue }) => venue.pricingMode === 'free' || venue.categoryType === 'public_free'
      ).length;
      const cardCount = cityVenues.filter(
        ({ venue }) => (venue.acceptedCards || []).length > 0
      ).length;

      const availableSportsInCity = SPORT_SEO_LIST.filter((sp) =>
        cityVenues.some(({ venue }) => venue.sports.includes(sp.id))
      );

      const sportChipsForCity = availableSportsInCity
        .map(
          (sp) =>
            `<a class="chip" href="/${citySlug}/${sp.slug}/">${escapeHtml(sp.shortPl)}</a>`
        )
        .join('');

      const cityCanon = `${BASE_URL}/${citySlug}/`;
      const cityTitle = `Obiekty sportowe ${inCity} — Siłownie, Hale, Korty i Baseny | MoveToday.pl`;
      const cityDesc = `Odkryj ${cityVenues.length} obiektów sportowych ${inCity}: siłownie, hale koszykarskie, korty padel, pływalnie oraz ${freeCount} darmowych miejsc publicznych (0 zł).`;

      const cityTopCards = cityVenues
        .slice(0, 36)
        .map(({ venue, travel }) => {
          const isFree = venue.pricingMode === 'free' || venue.categoryType === 'public_free';
          const safeUrl = sanitizeHttpUrl(venue.officialUrl) || `${BASE_URL}/?city=${encodeURIComponent(city.name)}`;
          return `
            <article class="card ${isFree ? 'is-free' : ''}">
              <div>
                <h3 class="card-title">${escapeHtml(venue.name)}</h3>
                <div class="card-meta">${escapeHtml(venue.address)} · ok. ${travel.distanceKm.toFixed(1)} km od centrum</div>
              </div>
              <div class="badges">
                ${formatPriceBadge(venue, escapeHtml)}
                ${formatCardsBadge(venue, escapeHtml)}
                <span class="badge">${venue.indoor ? 'Obiekt kryty' : 'Na zewnątrz'}</span>
              </div>
              <div class="card-foot">
                <a class="card-link" href="/?city=${encodeURIComponent(city.name)}&sport=${encodeURIComponent(venue.sports[0])}">Pokaż na mapie 3D →</a>
                <a class="card-link" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">Strona / info ↗</a>
              </div>
            </article>`;
        })
        .join('');

      const cityJsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'MoveToday.pl', item: `${BASE_URL}/` },
              { '@type': 'ListItem', position: 2, name: city.name, item: cityCanon }
            ]
          },
          {
            '@type': 'ItemList',
            name: `Obiekty sportowe ${inCity}`,
            numberOfItems: cityVenues.length,
            itemListElement: cityVenues.slice(0, 20).map(({ venue }, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              item: {
                '@type': 'SportsActivityLocation',
                name: venue.name,
                address: venue.address,
                geo: { '@type': 'GeoCoordinates', latitude: venue.lat, longitude: venue.lng },
                url: sanitizeHttpUrl(venue.officialUrl) || cityCanon
              }
            }))
          }
        ]
      };

      const cityHtml = renderHtmlPage({
        title: escapeHtml(cityTitle),
        description: escapeHtml(cityDesc),
        canonicalUrl: cityCanon,
        breadcrumbs: [
          { name: 'Polska', path: '/' },
          { name: city.name, path: `/${citySlug}/` }
        ],
        jsonLd: cityJsonLd,
        bodyHtml: `
          <section class="hero">
            <h1>Obiekty sportowe ${escapeHtml(inCity)}</h1>
            <p class="lead">${escapeHtml(cityDesc)} Porównaj cennik standardowy z wejściem na karty MultiSport, Medicover, FitProfit oraz PZU Sport.</p>
            <div class="stats">
              <span class="stat-pill">${cityVenues.length} obiektów w promieniu 25 km</span>
              <span class="stat-pill green">${freeCount} darmowych miejsc publicznych (0 zł)</span>
              <span class="stat-pill">${cardCount} obiektów z kartą sportową</span>
            </div>
            <div class="cta-row">
              <a class="btn primary" href="/?city=${encodeURIComponent(city.name)}">Otwórz mapę 3D ${escapeHtml(inCity)} →</a>
              <a class="btn" href="/?city=${encodeURIComponent(city.name)}&public=1">Pokaż tylko darmowe (0 zł)</a>
            </div>
          </section>
          <h2>Dyscypliny sportowe ${escapeHtml(inCity)}</h2>
          <div class="chip-grid">${sportChipsForCity}</div>
          <h2>Wybrane obiekty sportowe ${escapeHtml(inCity)}</h2>
          <div class="grid">${cityTopCards}</div>
          <h2>Inne miasta w Polsce</h2>
          <div class="chip-grid">${cityChipsHtml}</div>
        `
      });

      await writePage(citySlug, cityHtml);
      sitemapUrls.push({ loc: cityCanon, priority: '0.9', changefreq: 'weekly' });
      pageCount++;

      // City x Sport pages
      for (const sp of availableSportsInCity) {
        const spVenues = cityVenues.filter(({ venue }) => venue.sports.includes(sp.id));
        if (spVenues.length === 0) continue;

        const spFreeCount = spVenues.filter(
          ({ venue }) => venue.pricingMode === 'free' || venue.categoryType === 'public_free'
        ).length;

        const spCanon = `${BASE_URL}/${citySlug}/${sp.slug}/`;
        const spTitle = `${sp.shortPl} ${inCity} — ${spVenues.length} Obiektów, Cennik i MultiSport | MoveToday.pl`;
        const spDesc = `Sprawdź ${sp.descNounPl} ${inCity}. ${spVenues.length} miejsc na mapie MoveToday.pl (${spFreeCount} bezpłatnych 0 zł).`;

        const spCards = spVenues
          .slice(0, 45)
          .map(({ venue, travel }) => {
            const isFree = venue.pricingMode === 'free' || venue.categoryType === 'public_free';
            const safeUrl =
              sanitizeHttpUrl(venue.officialUrl) ||
              `${BASE_URL}/?city=${encodeURIComponent(city.name)}&sport=${encodeURIComponent(sp.id)}`;
            return `
              <article class="card ${isFree ? 'is-free' : ''}">
                <div>
                  <h3 class="card-title">${escapeHtml(venue.name)}</h3>
                  <div class="card-meta">${escapeHtml(venue.address)} · ${travel.distanceKm.toFixed(1)} km od centrum</div>
                </div>
                <div class="badges">
                  ${formatPriceBadge(venue, escapeHtml)}
                  ${formatCardsBadge(venue, escapeHtml)}
                  <span class="badge">${escapeHtml(venue.surface || (venue.indoor ? 'Obiekt kryty' : 'Plener'))}</span>
                </div>
                <div class="card-foot">
                  <a class="card-link" href="/?city=${encodeURIComponent(city.name)}&sport=${encodeURIComponent(sp.id)}">Pokaż na mapie 3D →</a>
                  <a class="card-link" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">Cennik / info ↗</a>
                </div>
              </article>`;
          })
          .join('');

        const otherSportChips = availableSportsInCity
          .map(
            (other) =>
              `<a class="chip ${other.id === sp.id ? 'active' : ''}" href="/${citySlug}/${other.slug}/">${escapeHtml(other.shortPl)}</a>`
          )
          .join('');

        const spJsonLd = {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'MoveToday.pl', item: `${BASE_URL}/` },
                { '@type': 'ListItem', position: 2, name: city.name, item: cityCanon },
                { '@type': 'ListItem', position: 3, name: sp.shortPl, item: spCanon }
              ]
            },
            {
              '@type': 'ItemList',
              name: `${sp.shortPl} ${inCity}`,
              numberOfItems: spVenues.length,
              itemListElement: spVenues.slice(0, 25).map(({ venue }, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                item: {
                  '@type': 'SportsActivityLocation',
                  name: venue.name,
                  address: venue.address,
                  geo: { '@type': 'GeoCoordinates', latitude: venue.lat, longitude: venue.lng },
                  priceRange:
                    venue.pricingMode === 'free'
                      ? '0 PLN'
                      : venue.basePricePln > 0
                      ? `${venue.basePricePln} PLN`
                      : 'Wg cennika',
                  url: sanitizeHttpUrl(venue.officialUrl) || spCanon
                }
              }))
            }
          ]
        };

        const spHtml = renderHtmlPage({
          title: escapeHtml(spTitle),
          description: escapeHtml(spDesc),
          canonicalUrl: spCanon,
          breadcrumbs: [
            { name: 'Polska', path: '/' },
            { name: city.name, path: `/${citySlug}/` },
            { name: sp.shortPl, path: `/${citySlug}/${sp.slug}/` }
          ],
          jsonLd: spJsonLd,
          bodyHtml: `
            <section class="hero">
              <h1>${escapeHtml(sp.titlePl)} ${escapeHtml(inCity)}</h1>
              <p class="lead">${escapeHtml(spDesc)} Zobacz najbliższe obiekty, godziny otwarcia oraz wsparcie kart MultiSport, Medicover Sport, FitProfit i PZU Sport.</p>
              <div class="stats">
                <span class="stat-pill">${spVenues.length} obiektów na mapie</span>
                ${spFreeCount > 0 ? `<span class="stat-pill green">${spFreeCount} miejsc publicznych · 0 zł</span>` : ''}
              </div>
              <div class="cta-row">
                <a class="btn primary" href="/?city=${encodeURIComponent(city.name)}&sport=${encodeURIComponent(sp.id)}">Otwórz na mapie 3D →</a>
                <a class="btn" href="/${citySlug}/">Wszystkie sporty ${escapeHtml(inCity)}</a>
              </div>
            </section>
            <h2>Lista obiektów — ${escapeHtml(sp.shortPl)} (${escapeHtml(city.name)})</h2>
            <div class="grid">${spCards}</div>
            <h2>Pozostałe sporty ${escapeHtml(inCity)}</h2>
            <div class="chip-grid">${otherSportChips}</div>
          `
        });

        await writePage(path.join(citySlug, sp.slug), spHtml);
        sitemapUrls.push({ loc: spCanon, priority: '0.8', changefreq: 'weekly' });
        pageCount++;
      }
    }

    // E-E-A-T trust pages
    const infoPages = [
      {
        slug: 'o-projekcie',
        title: 'O projekcie MoveToday.pl — Mapa 3D obiektów sportowych w Polsce',
        desc: 'Dowiedz się, jak powstaje MoveToday.pl, skąd czerpiemy dane o obiektach sportowych, cennikach i bezpłatnych boiskach publicznych w Polsce.',
        h1: 'O projekcie MoveToday.pl',
        body: `
          <p class="lead">MoveToday.pl to bezpłatny, przestrzenny atlas obiektów sportowych i rekreacyjnych w 20 największych miastach Polski.</p>
          <h2>Jak dbamy o jakość danych</h2>
          <p>Łączymy zweryfikowane obiekty miejskie OSiR/MOSiR, oficjalne cenniki sieci klubów (m.in. Zdrofit, CityFit, Well Fitness, Energy Fitness) oraz otwarte dane przestrzenne OpenStreetMap (licencja ODbL). Bezpłatne obiekty parkowe i siłownie plenerowe są wyraźnie oznaczane jako „Publiczne · 0 zł”.</p>
          <h2>Obsługiwane karty benefitowe</h2>
          <p>Dla każdego obiektu sprawdzamy obsługę najpopularniejszych programów w Polsce: MultiSport Plus/Light, Medicover Sport, FitProfit i PZU Sport, pokazując zarówno cenę podstawową, jak i stawkę z kartą.</p>
        `
      },
      {
        slug: 'dla-obiektow',
        title: 'Dla właścicieli obiektów sportowych i klubów | MoveToday.pl',
        desc: 'Prowadzisz siłownię, halę, kort do padla lub studio jogi? Zaktualizuj godziny, cennik i obsługiwane karty sportowe na MoveToday.pl.',
        h1: 'Dla właścicieli klubów, hal i kortów',
        body: `
          <p class="lead">Chcesz zaktualizować cennik, dodać zdjęcie obiektu, link do rezerwacji albo zgłosić nowe miejsce na mapie MoveToday.pl?</p>
          <h2>Bezpłatna aktualizacja wizytówki</h2>
          <p>Otwórz swój obiekt na interaktywnej mapie 3D i użyj przycisku „Przejmij / zaktualizuj obiekt” lub prześlij zgłoszenie bezpieczeństwa/kontaktu przez repozytorium projektu.</p>
          <div class="cta-row"><a class="btn primary" href="/">Przejdź do mapy 3D i wyszukaj obiekt →</a></div>
        `
      },
      {
        slug: 'polityka-prywatnosci',
        title: 'Polityka prywatności i RODO | MoveToday.pl',
        desc: 'Zasady przetwarzania danych na MoveToday.pl: zero ciasteczek reklamowych, lokalizacja GPS wyłącznie po stronie przeglądarki.',
        h1: 'Polityka prywatności i RODO',
        body: `
          <p class="lead">Szanujemy Twoją prywatność. MoveToday.pl działa zgodnie z RODO w modelu Privacy-by-Design.</p>
          <h2>1. Lokalizacja GPS i adres wyszukiwania</h2>
          <p>Twoje współrzędne GPS oraz wpisane adresy ulic są przetwarzane wyłącznie lokalnie w Twojej przeglądarce w celu obliczenia odległości od najbliższych obiektów sportowych. Nie zapisujemy ich na żadnym serwerze.</p>
          <h2>2. Analityka bez ciasteczek (0 cookies)</h2>
          <p>Ruch na stronie jest mierzony wyłącznie anonimowo przez Cloudflare Web Analytics bez użycia plików cookie, profilowania ani śledzenia między stronami.</p>
          <h2>3. Zewnętrzne źródła map</h2>
          <p>Kafelki mapy i geokodowanie ulic korzystają z OpenFreeMap, OpenStreetMap (ODbL), Photon i Nominatim.</p>
        `
      }
    ];

    for (const pg of infoPages) {
      const canon = `${BASE_URL}/${pg.slug}/`;
      const html = renderHtmlPage({
        title: escapeHtml(pg.title),
        description: escapeHtml(pg.desc),
        canonicalUrl: canon,
        breadcrumbs: [
          { name: 'MoveToday.pl', path: '/' },
          { name: pg.h1, path: `/${pg.slug}/` }
        ],
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: pg.title,
          url: canon,
          description: pg.desc
        },
        bodyHtml: `<section class="hero"><h1>${escapeHtml(pg.h1)}</h1>${pg.body}</section>`
      });
      await writePage(pg.slug, html);
      sitemapUrls.push({ loc: canon, priority: '0.6', changefreq: 'monthly' });
      pageCount++;
    }

    // Write full sitemap.xml directly to dist/
    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap.xml" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
${sitemapUrls
  .map(
    (u) =>
      `  <url><loc>${u.loc}</loc><lastmod>${TODAY_ISO}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}
</urlset>
`.replace('xmlns="http://www.sitemaps.org/schemas/sitemap.xml" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"', 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');

    await fs.writeFile(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
    console.log(`Generated ${pageCount} static SEO pages and ${sitemapUrls.length} sitemap URLs in dist/`);
  } finally {
    await vite.close();
  }
}

main().catch((err) => {
  console.error('SEO generation failed:', err);
  process.exit(1);
});
