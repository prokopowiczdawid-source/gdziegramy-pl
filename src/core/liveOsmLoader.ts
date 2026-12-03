import type { SportId, Venue } from './types';
import { haversineKm } from './geoEngine';

const cache = new Map<string, Venue[]>();

function mapOsmTagsToSports(tags: Record<string, string>): SportId[] {
  const s = (tags.sport || '').toLowerCase();
  const l = (tags.leisure || '').toLowerCase();
  const name = (tags.name || '').toLowerCase();
  const out = new Set<SportId>();

  if (s.includes('padel') || name.includes('padel') || name.includes('padlovnia')) out.add('padel');
  if (s.includes('basketball') || name.includes('koszyk')) out.add('kosz');
  if (s.includes('soccer') || s.includes('futsal') || name.includes('orlik') || name.includes('piłk')) out.add('pilka');
  if (s.includes('volleyball') || s.includes('beachvolleyball') || name.includes('siatk')) out.add('siatka');
  if (s.includes('tennis') || s.includes('squash') || s.includes('badminton') || name.includes('kort') || name.includes('squash')) out.add('rakiety');
  if (s.includes('fitness') || s.includes('gym') || l === 'fitness_centre' || name.includes('zdrofit') || name.includes('cityfit') || name.includes('mcfit')) out.add('fitness');
  if (s.includes('climbing') || s.includes('bouldering') || name.includes('boulder') || name.includes('wspin')) out.add('wspinaczka');
  if (s.includes('swimming') || l === 'swimming_pool' || name.includes('pływalnia') || name.includes('basen')) out.add('basen');
  if (s.includes('calisthenics') || s.includes('athletics') || s.includes('running') || name.includes('workout') || name.includes('bieżnia')) out.add('kalistenika');
  if (s.includes('ice_skating') || s.includes('ice_hockey') || l === 'ice_rink' || name.includes('lodowisko')) out.add('sezon');

  return Array.from(out);
}

export async function fetchLiveOsmVenuesNear(
  lat: number,
  lng: number,
  existingVenues: Venue[]
): Promise<Venue[]> {
  const gridKey = `${lat.toFixed(2)}_${lng.toFixed(2)}`;
  if (cache.has(gridKey)) {
    return deduplicateAgainstExisting(cache.get(gridKey)!, existingVenues);
  }

  const query = `
[out:json][timeout:18];
(
  nwr["sport"~"padel|swimming|climbing|basketball|volleyball|squash|badminton|tennis|ice_skating"](around:12000,${lat},${lng})["name"];
  nwr["leisure"~"swimming_pool|ice_rink|fitness_centre|sports_centre"](around:10000,${lat},${lng})["name"];
);
out center tags 220;
`;

  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: `data=${encodeURIComponent(query)}`
    });
    if (!res.ok) return [];
    const data = await res.json();
    const elements: any[] = data.elements || [];

    const parsed: Venue[] = [];
    for (const el of elements) {
      const tags = el.tags || {};
      const name = tags.name?.trim();
      if (!name) continue;
      const vLat = el.lat ?? el.center?.lat;
      const vLng = el.lon ?? el.center?.lon;
      if (typeof vLat !== 'number' || typeof vLng !== 'number') continue;

      const sports = mapOsmTagsToSports(tags);
      if (sports.length === 0) continue;

      const isIndoor =
        tags.indoor === 'yes' ||
        tags.covered === 'yes' ||
        tags.building !== undefined ||
        tags.leisure === 'fitness_centre' ||
        sports.includes('basen') ||
        sports.includes('wspinaczka') ||
        name.toLowerCase().includes('hala') ||
        name.toLowerCase().includes('pływalnia') ||
        name.toLowerCase().includes('klub');

      const isPublicFree =
        tags.access === 'yes' ||
        tags.fee === 'no' ||
        name.toLowerCase().includes('orlik') ||
        name.toLowerCase().includes('street workout');

      const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
      const city = tags['addr:city'] || 'Dane z OpenStreetMap';
      const address = street ? `${street}, ${city}` : `Współrzędne OSM: ${vLat.toFixed(4)}, ${vLng.toFixed(4)}`;
      const website = tags.website || tags['contact:website'] || `https://www.openstreetmap.org/${el.type}/${el.id}`;
      const phone = tags.phone || tags['contact:phone'] || 'Sprawdź na stronie obiektu';

      const estPrice = isPublicFree
        ? 0
        : sports.includes('padel')
        ? 160
        : sports.includes('basen')
        ? 30
        : sports.includes('fitness') || sports.includes('wspinaczka')
        ? 45
        : 150;

      const mode: Venue['pricingMode'] = isPublicFree
        ? 'free'
        : sports.includes('basen') || sports.includes('fitness') || sports.includes('wspinaczka') || sports.includes('sezon')
        ? 'person'
        : 'court';

      parsed.push({
        id: `osm-${el.type}-${el.id}`,
        name,
        shortName: name.slice(0, 28),
        district: tags['addr:suburb'] || city,
        address,
        lat: vLat,
        lng: vLng,
        realPhotoUrl: null,
        photoSourceLabel: 'Rzut boiska · Obiekt z bazy OpenStreetMap Live',
        officialUrl: website,
        sports,
        indoor: isIndoor,
        shelterBadge: isIndoor ? 'Obiekt kryty (OSM)' : 'Obiekt zewnętrzny (OSM)',
        temperatureInfo: tags.opening_hours ? `Godziny: ${tags.opening_hours.slice(0, 28)}` : 'Dane przestrzenne OSM Live',
        categoryType: isPublicFree ? 'public_free' : 'school_osir',
        categoryLabel: 'OpenStreetMap Polska Live',
        availabilityState: isPublicFree ? 'crowd' : 'schedule',
        availabilityHeadline: tags.opening_hours
          ? `Wg OSM: ${tags.opening_hours.slice(0, 44)}`
          : 'Obiekt zmapowany w OpenStreetMap — sprawdź termin',
        nextSlots: ['Sprawdź grafik na WWW'],
        pricingMode: mode,
        basePricePln: estPrice,
        multisportDiscountPln: 0,
        googleRating: null,
        googleReviewsCount: null,
        surface: tags.surface ? `Nawierzchnia OSM: ${tags.surface}` : 'Zmapowany obiekt sportowy OpenStreetMap',
        dimensions: tags.lit === 'yes' ? 'Oświetlenie wieczorne: TAK (OSM)' : 'Obiekt lokalny w promieniu 9 km',
        equipmentNote: 'Dane pobrane automatycznie na żywo z rejestru OpenStreetMap',
        parkingInfo: 'Sprawdź dojazd na mapie 3D',
        phone,
        email: tags.email || tags['contact:email'] || 'brak w OSM',
        highlights: ['Pobrano na żywo z bazy OpenStreetMap', 'Dokładna lokalizacja GPS na siatce 3D'],
        sectors3D: [
          {
            id: 's1',
            name: `Strefa główna: ${name}`,
            sportLabel: sports.join(', ').toUpperCase(),
            specs: address,
            status: 'Zmapowano w OSM',
            heightMeters: isIndoor ? 10 : 3,
            color: '#0284c7',
            offsetBox: [0, 0, 34, 22]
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
        if (d < 0.24) return true;
        if (d < 0.65) {
          const exNorm = normalizeName(ex.shortName);
          if (candNorm.includes(exNorm) || exNorm.includes(candNorm)) return true;
        }
        return false;
      }) || accepted.some((ac) => haversineKm(cand.lat, cand.lng, ac.lat, ac.lng) < 0.14);
    if (!tooClose) {
      accepted.push(cand);
    }
  }
  return accepted;
}
