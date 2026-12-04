import type { SportId, Venue } from './types';
import { haversineKm } from './geoEngine';
import { sanitizeHttpUrl } from './security';

const cache = new Map<string, Venue[]>();

function mapOsmTagsToSports(tags: Record<string, string>, fallbackSport: SportId): SportId[] {
  const s = (tags.sport || '').toLowerCase();
  const l = (tags.leisure || '').toLowerCase();
  const b = (tags.building || '').toLowerCase();
  const name = `${tags.name || ''} ${tags.operator || ''}`.toLowerCase();
  const out = new Set<SportId>();

  if (s.includes('padel') || name.includes('padel') || name.includes('padlovnia')) out.add('padel');
  if (
    s.includes('boxing') ||
    s.includes('martial_arts') ||
    s.includes('kickboxing') ||
    s.includes('bjj') ||
    s.includes('jiu') ||
    s.includes('muay') ||
    s.includes('karate') ||
    s.includes('judo') ||
    s.includes('taekwondo') ||
    s.includes('wrestling') ||
    s.includes('krav') ||
    name.includes('boks') ||
    name.includes('fight') ||
    name.includes('mma') ||
    name.includes('gorila')
  ) {
    out.add('walki');
  }
  if (s.includes('yoga') || s.includes('pilates') || name.includes('joga') || name.includes('yoga') || name.includes('pilates') || name.includes('reformer')) {
    out.add('joga');
  }
  if (s.includes('basketball') || name.includes('koszyk')) out.add('kosz');
  if (s.includes('soccer') || s.includes('futsal') || name.includes('orlik') || name.includes('piłk')) out.add('pilka');
  if (s.includes('volleyball') || s.includes('beachvolleyball') || name.includes('siatk')) out.add('siatka');
  if (
    s.includes('tennis') ||
    s.includes('squash') ||
    s.includes('badminton') ||
    s.includes('table_tennis') ||
    name.includes('kort') ||
    name.includes('squash') ||
    name.includes('tenis')
  ) {
    out.add('rakiety');
  }
  if (
    s.includes('fitness') ||
    s.includes('gym') ||
    s.includes('crossfit') ||
    s.includes('weightlifting') ||
    l === 'fitness_centre' ||
    name.includes('zdrofit') ||
    name.includes('cityfit') ||
    name.includes('well fitness') ||
    name.includes('just gym') ||
    name.includes('calypso') ||
    name.includes('total fitness') ||
    name.includes('siłownia')
  ) {
    out.add('fitness');
  }
  if (s.includes('climbing') || s.includes('bouldering') || name.includes('boulder') || name.includes('wspin')) {
    out.add('wspinaczka');
  }
  if (s.includes('swimming') || l === 'swimming_pool' || name.includes('pływalnia') || name.includes('basen')) {
    out.add('basen');
  }
  if (s.includes('calisthenics') || s.includes('athletics') || s.includes('running') || l === 'fitness_station' || name.includes('workout') || name.includes('bieżnia')) {
    out.add('kalistenika');
  }
  if (s.includes('ice_skating') || s.includes('ice_hockey') || l === 'ice_rink' || name.includes('lodowisko')) {
    out.add('sezon');
  }

  // School & Municipal Sports Halls (`building=sports_hall`) serve basketball, volleyball & indoor football!
  if (b === 'sports_hall' || name.includes('hala sportowa') || name.includes('sala gimnastyczna')) {
    out.add('kosz');
    out.add('siatka');
    out.add('pilka');
  }

  if (out.size === 0 && (!s || s.includes('multi')) && fallbackSport !== 'all') {
    out.add(fallbackSport);
  }

  return Array.from(out);
}

function buildBboxString(lat: number, lng: number, dLat = 0.09, dLng = 0.14): string {
  return `${(lat - dLat).toFixed(4)},${(lng - dLng).toFixed(4)},${(lat + dLat).toFixed(4)},${(lng + dLng).toFixed(4)}`;
}

function buildTargetedOverpassQuery(lat: number, lng: number, sport: SportId): string {
  const bbox = buildBboxString(lat, lng);
  switch (sport) {
    case 'walki':
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["sport"="boxing"];nwr["sport"="martial_arts"];nwr["sport"="kickboxing"];nwr["name"~"Boks|Boxing|Fight|MMA|Muay|Judo",i];);out center tags 200;`;

    case 'fitness':
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["leisure"="fitness_centre"]["name"];nwr["sport"="fitness"]["name"];nwr["sport"="crossfit"];);out center tags 260;`;

    case 'joga':
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["sport"="yoga"];nwr["sport"="pilates"];nwr["name"~"Joga|Yoga|Pilates|Reformer",i];);out center tags 200;`;

    case 'kosz':
    case 'pilka':
    case 'siatka': {
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["building"="sports_hall"];nwr["leisure"="sports_centre"]["name"];nwr["name"~"OSiR|MOSiR|Orlik|Syrenka|Hala Sportowa",i];);out center tags 260;`;
    }

    case 'padel':
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["sport"="padel"];nwr["name"~"Padel|Padlovnia",i];);out center tags 180;`;

    case 'rakiety':
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["sport"="squash"];nwr["sport"="badminton"];nwr["sport"="tennis"]["name"];);out center tags 220;`;

    case 'basen':
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["leisure"="swimming_pool"]["name"];nwr["sport"="swimming"]["name"];nwr["name"~"Pływalnia|Basen|Aquapark",i];);out center tags 220;`;

    case 'wspinaczka':
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["sport"="climbing"];nwr["sport"="bouldering"];nwr["name"~"Boulder|Wspin|Crux|Murall",i];);out center tags 160;`;

    case 'kalistenika':
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["leisure"="fitness_station"];nwr["sport"="athletics"]["name"];);out center tags 180;`;

    case 'sezon':
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["leisure"="ice_rink"];nwr["sport"="ice_skating"];);out center tags 160;`;

    default:
      return `[out:json][timeout:18][bbox:${bbox}];(nwr["leisure"="fitness_centre"]["name"];nwr["leisure"="sports_centre"]["name"];nwr["leisure"="swimming_pool"]["name"];nwr["building"="sports_hall"];nwr["sport"="padel"];nwr["sport"="boxing"];nwr["sport"="climbing"];nwr["sport"="squash"];);out center tags 260;`;
  }
}

const OVERPASS_MIRRORS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter'
];

export async function fetchLiveOsmVenuesNear(
  lat: number,
  lng: number,
  activeSport: SportId,
  existingVenues: Venue[]
): Promise<Venue[]> {
  const gridKey = `${lat.toFixed(2)}_${lng.toFixed(2)}_${activeSport}`;
  if (cache.has(gridKey)) {
    return deduplicateAgainstExisting(cache.get(gridKey)!, existingVenues);
  }

  const query = buildTargetedOverpassQuery(lat, lng, activeSport);

  try {
    let data: any = null;
    for (const mirror of OVERPASS_MIRRORS) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      try {
        const res = await fetch(mirror, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body: `data=${encodeURIComponent(query)}`,
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const txt = await res.text();
        if (txt.startsWith('{')) {
          data = JSON.parse(txt);
          break;
        }
      } catch {
        clearTimeout(timer);
      }
    }
    if (!data) return [];
    const elements: any[] = data.elements || [];

    const parsed: Venue[] = [];
    for (const el of elements) {
      const tags = el.tags || {};
      const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
      const operator = tags.operator?.trim() || '';
      const rawName = tags.name?.trim() || '';

      // Construct an informative Polish venue name even for school sports halls (`building=sports_hall`)
      let name = rawName;
      if (!name) {
        if (tags.building === 'sports_hall' && (operator || street)) {
          name = `Hala Sportowa — ${operator || street}`;
        } else if (tags.leisure === 'fitness_station' && street) {
          name = `Strefa Street Workout — ${street}`;
        } else {
          continue;
        }
      }

      const vLat = el.lat ?? el.center?.lat;
      const vLng = el.lon ?? el.center?.lon;
      if (typeof vLat !== 'number' || typeof vLng !== 'number') continue;

      const sports = mapOsmTagsToSports(tags, activeSport);
      if (sports.length === 0) continue;

      const lowerFull = `${name} ${operator}`.toLowerCase();
      if (
        /(karting|gokart|kartnig|kartodrom|racing|pitstop|pit stop|autodrom|automobilklub|strzelnic|shooting|snajper|top shot|paintball|\basg\b|laser|bowling|kręgiel|kregiel|\bbowl\b|bilard|billboard|snooker|\bgolf\b|trampolin|linowy|escape|wrotkow|roller park|stadnin|hipodrom|kajak|żegl|marina|yacht|szach|brydż|aeroklub|rehabilit|fizjoterap|solarium|multisolar|decathlon|martes|intersport|gosport|go sport|\b4f\b|sklep sportowy|studio figura|beauty derm|^spa$|^balety$)/i.test(
          lowerFull
        ) ||
        (tags.sport && /(karting|bowling|billiards|golf|shooting|chess|bridge|archery|equestrian)/i.test(tags.sport))
      ) {
        continue;
      }
      const isSchoolOrOsir =
        tags.building === 'sports_hall' ||
        lowerFull.includes('szkoł') ||
        lowerFull.includes('liceum') ||
        lowerFull.includes('osir') ||
        lowerFull.includes('ucsir') ||
        lowerFull.includes('crs') ||
        /\b(sp|lo|zs)\b/.test(lowerFull);

      const isIndoor =
        tags.indoor === 'yes' ||
        tags.covered === 'yes' ||
        tags.building !== undefined ||
        tags.leisure === 'fitness_centre' ||
        sports.includes('walki') ||
        sports.includes('joga') ||
        sports.includes('fitness') ||
        sports.includes('basen') ||
        sports.includes('wspinaczka') ||
        lowerFull.includes('hala') ||
        lowerFull.includes('sala') ||
        lowerFull.includes('pływalnia') ||
        lowerFull.includes('klub') ||
        lowerFull.includes('studio');

      const isPublicFree =
        tags.fee === 'no' ||
        tags.leisure === 'fitness_station' ||
        lowerFull.includes('orlik') ||
        lowerFull.includes('syrenka') ||
        lowerFull.includes('street workout');

      const is24h = (tags.opening_hours || '').includes('24/7');

      const city = tags['addr:city'] || tags['addr:suburb'] || 'Polska';
      const address = street ? `ul. ${street}` : operator || `${city} · obiekt sportowy`;
      const chainMatch = [
        ['well fitness', 'https://www.wellfitness.pl/'],
        ['cityfit', 'https://cityfit.pl/'],
        ['zdrofit', 'https://zdrofit.pl/'],
        ['just gym', 'https://justgym.pl/'],
        ['calypso', 'https://www.calypso.com.pl/'],
        ['fabryka formy', 'https://fabryka-formy.pl/'],
        ['smart gym', 'https://smartgym.club/'],
        ['my fitness', 'https://www.myfitnessplace.pl/'],
        ['fitness academy', 'https://fitness-academy.com.pl/'],
        ['xtreme', 'https://xtremefitness.pl/'],
        ['mcfit', 'https://www.mcfit.com/pl/']
      ].find(([k]) => lowerFull.includes(k));
      const rawSite = (
        tags.website ||
        tags['contact:website'] ||
        chainMatch?.[1] ||
        `https://www.openstreetmap.org/${el.type}/${el.id}`
      ).trim();
      const website =
        sanitizeHttpUrl(rawSite) || `https://www.openstreetmap.org/${el.type}/${el.id}`;
      const phone = tags.phone || tags['contact:phone'] || '';

      const mode: Venue['pricingMode'] = isPublicFree
        ? 'free'
        : sports.includes('walki') ||
          sports.includes('fitness') ||
          sports.includes('joga') ||
          sports.includes('basen') ||
          sports.includes('wspinaczka') ||
          sports.includes('sezon')
        ? 'person'
        : 'court';

      let verifiedPrice = 0;
      let priceVerified = isPublicFree;
      if (!isPublicFree) {
        if (lowerFull.includes('zdrofit') || lowerFull.includes('well fitness')) {
          verifiedPrice = 49;
          priceVerified = true;
        } else if (lowerFull.includes('energy fitness')) {
          verifiedPrice = 35;
          priceVerified = true;
        } else if (lowerFull.includes('cityfit') && (city.toLowerCase().includes('warszaw') || city.toLowerCase().includes('kraków'))) {
          verifiedPrice = 60;
          priceVerified = true;
        }
      }

      const shelterBadge = is24h
        ? 'Czynne 24/7'
        : isSchoolOrOsir
        ? 'Hala Szkolna / OSiR · Wynajem'
        : isPublicFree
        ? 'Boisko / Strefa publiczna (0 zł)'
        : isIndoor
        ? 'Obiekt kryty · Wejście / Grafik'
        : 'Obiekt zewnętrzny';

      parsed.push({
        id: `osm-${el.type}-${el.id}`,
        name,
        shortName: name.slice(0, 30),
        district: tags['addr:suburb'] || city,
        address,
        lat: vLat,
        lng: vLng,
        realPhotoUrl: null,
        photoSourceLabel: `Rejestr OpenStreetMap · ${address}`,
        officialUrl: website,
        sports,
        indoor: isIndoor,
        shelterBadge,
        temperatureInfo: is24h
          ? 'Czynne 24/7'
          : tags.opening_hours
          ? tags.opening_hours.slice(0, 34)
          : isSchoolOrOsir
          ? 'Po lekcjach i w weekendy'
          : 'Sprawdź godziny',
        categoryType: isPublicFree ? 'public_free' : isSchoolOrOsir ? 'school_osir' : 'online',
        categoryLabel: isSchoolOrOsir ? 'Hala szkolna / OSiR' : 'Obiekt lokalny',
        availabilityState: isSchoolOrOsir ? 'schedule' : 'live',
        availabilityHeadline: isSchoolOrOsir
          ? 'Wynajem sali / boiska poza godzinami lekcyjnymi'
          : 'Dostępny obiekt lokalny w Twojej okolicy',
        nextSlots: ['Sprawdź dostępność'],
        pricingMode: mode,
        basePricePln: verifiedPrice,
        priceVerified,
        multisportDiscountPln: mode === 'person' && !isPublicFree ? verifiedPrice : 0,
        googleRating: null,
        googleReviewsCount: null,
        surface: tags.surface ? `Nawierzchnia: ${tags.surface}` : shelterBadge,
        dimensions: operator || shelterBadge,
        equipmentNote: 'Zmapowany obiekt sportowy z rejestru miejskiego / OpenStreetMap',
        parkingInfo: street ? `Dojazd od ul. ${street}` : 'Sprawdź dojazd na mapie 3D',
        phone,
        email: tags.email || tags['contact:email'] || '',
        highlights: [shelterBadge],
        sectors3D: [
          {
            id: 's1',
            name: name.slice(0, 34),
            sportLabel: shelterBadge,
            specs: address,
            status: 'Zmapowano 3D',
            heightMeters: isIndoor ? 10 : 3,
            color: '#0284c7',
            offsetBox: [0, 0, 36, 22]
          }
        ]
      });
    }

    cache.set(gridKey, parsed);
    return deduplicateAgainstExisting(parsed, existingVenues);
  } catch {
    return [];
  }
}

function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-ząćęłńóśźż0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function deduplicateAgainstExisting(candidates: Venue[], existing: Venue[]): Venue[] {
  const accepted: Venue[] = [];
  for (const cand of candidates) {
    const candNorm = normalizeName(cand.name);
    const tooClose =
      existing.some((ex) => {
        const d = haversineKm(cand.lat, cand.lng, ex.lat, ex.lng);
        if (d < 0.16 && ex.sports.some((sp) => cand.sports.includes(sp))) return true;
        if (d < 0.55) {
          const exNorm = normalizeName(ex.shortName);
          if (exNorm.length > 4 && (candNorm.includes(exNorm) || exNorm.includes(candNorm))) {
            return true;
          }
        }
        return false;
      }) || accepted.some((ac) => haversineKm(cand.lat, cand.lng, ac.lat, ac.lng) < 0.09);
    if (!tooClose) {
      accepted.push(cand);
    }
  }
  return accepted;
}
