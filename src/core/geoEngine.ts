import type { TravelBreakdown, UserLocation, Venue, PriceBreakdown, SquadSettings } from './types';

export const PRESET_STREETS: UserLocation[] = [
  {
    label: 'Rondo Daszyńskiego / ul. Prosta',
    streetDetail: 'Wola, Warszawa',
    lat: 52.2302,
    lng: 20.9842,
    source: 'preset'
  },
  {
    label: 'ul. Marszałkowska 104 (Centrum)',
    streetDetail: 'Śródmieście, Warszawa',
    lat: 52.2309,
    lng: 21.0118,
    source: 'preset'
  },
  {
    label: 'ul. Puławska 99 (Mokotów)',
    streetDetail: 'Stary Mokotów, Warszawa',
    lat: 52.1995,
    lng: 21.0217,
    source: 'preset'
  },
  {
    label: 'ul. Francuska 18 (Saska Kępa)',
    streetDetail: 'Praga-Południe, Warszawa',
    lat: 52.2328,
    lng: 21.0548,
    source: 'preset'
  },
  {
    label: 'al. Komisji Edukacji Narodowej 61',
    streetDetail: 'Ursynów (Imielin), Warszawa',
    lat: 52.1496,
    lng: 21.0458,
    source: 'preset'
  },
  {
    label: 'pl. Wilsona / ul. Mickiewicza',
    streetDetail: 'Żoliborz, Warszawa',
    lat: 52.2692,
    lng: 20.9849,
    source: 'preset'
  }
];

const VISTULA_LNG_AT_WARSAW = 21.032;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateTravel(origin: UserLocation, venue: Venue): TravelBreakdown {
  const straightKm = haversineKm(origin.lat, origin.lng, venue.lat, venue.lng);
  const inWarsaw = Math.abs(origin.lat - 52.23) < 0.25 && Math.abs(origin.lng - 21.01) < 0.35;
  const crossesRiver =
    inWarsaw &&
    ((origin.lng < VISTULA_LNG_AT_WARSAW && venue.lng > VISTULA_LNG_AT_WARSAW) ||
      (origin.lng > VISTULA_LNG_AT_WARSAW && venue.lng < VISTULA_LNG_AT_WARSAW));

  const detourFactor = crossesRiver ? 1.38 : 1.26;
  const roadKm = Math.max(0.2, straightKm * detourFactor);

  const carMinutes = Math.max(3, Math.round(3 + roadKm * 2.15 + (crossesRiver ? 4 : 0)));
  const transitMinutes = Math.max(5, Math.round(6 + roadKm * 3.1 + (crossesRiver ? 3 : 0)));
  const walkMinutes = Math.max(3, Math.round(roadKm * 12));

  return {
    distanceKm: Number(straightKm.toFixed(1)),
    roadDistanceKm: Number(roadKm.toFixed(1)),
    carMinutes,
    transitMinutes,
    walkMinutes,
    crossesRiver
  };
}

export function calculatePrice(venue: Venue, squad: SquadSettings): PriceBreakdown {
  if (venue.pricingMode === 'free') {
    return { perPersonPln: 0, totalPln: 0, savedByCardsPln: 0, displayLabel: 'Bezpłatnie', baseDisplayLabel: 'Bezpłatnie' };
  }
  const players = Math.max(1, squad.players);
  const cards = squad.activeCard === 'none' ? 0 : Math.min(players, squad.sportCards);

  if (venue.pricingMode === 'person') {
    const cardEntryCost = Math.max(0, venue.basePricePln - venue.multisportDiscountPln);
    const totalPln = (players - cards) * venue.basePricePln + cards * cardEntryCost;
    const savedByCardsPln = players * venue.basePricePln - totalPln;
    const perPersonPln = cards > 0 ? cardEntryCost : venue.basePricePln;
    return {
      perPersonPln,
      totalPln,
      savedByCardsPln,
      displayLabel: perPersonPln === 0 ? '0 zł z kartą' : `${perPersonPln} zł`,
      baseDisplayLabel: `${venue.basePricePln} zł`,
      cardDisplayLabel: cards > 0 && cardEntryCost < venue.basePricePln ? `${cardEntryCost} zł` : undefined,
      cardBenefitApplied: cards > 0 && cardEntryCost < venue.basePricePln
    };
  }

  const savedByCardsPln = cards * venue.multisportDiscountPln;
  const totalPln = Math.max(0, venue.basePricePln - savedByCardsPln);
  const perPersonPln = Math.round(totalPln / players);
  const rawPerPerson = Math.round(venue.basePricePln / players);
  return {
    perPersonPln,
    totalPln,
    savedByCardsPln,
    displayLabel: `${perPersonPln} zł / os.`,
    baseDisplayLabel: `${rawPerPerson} zł / os.`
  };
}

export function createGeoCirclePolygon(
  centerLng: number,
  centerLat: number,
  radiusKm: number,
  points = 64
): [number, number][] {
  const coords: [number, number][] = [];
  const distanceX = radiusKm / (111.32 * Math.cos((centerLat * Math.PI) / 180));
  const distanceY = radiusKm / 110.574;

  for (let i = 0; i <= points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    const x = distanceX * Math.cos(theta);
    const y = distanceY * Math.sin(theta);
    coords.push([centerLng + x, centerLat + y]);
  }
  return coords;
}

export function buildVenue3DSectorsGeoJSON(venues: Venue[]) {
  const features = venues.flatMap((venue) => {
    const mToLng = 1 / (111320 * Math.cos((venue.lat * Math.PI) / 180));
    const mToLat = 1 / 110574;

    return venue.sectors3D.map((sec) => {
      const [dxM, dyM, wM, dM] = sec.offsetBox;
      const minLng = venue.lng + (dxM - wM / 2) * mToLng;
      const maxLng = venue.lng + (dxM + wM / 2) * mToLng;
      const minLat = venue.lat + (dyM - dM / 2) * mToLat;
      const maxLat = venue.lat + (dyM + dM / 2) * mToLat;

      return {
        type: 'Feature' as const,
        properties: {
          venueId: venue.id,
          sectorId: sec.id,
          name: sec.name,
          sportLabel: sec.sportLabel,
          specs: sec.specs,
          status: sec.status,
          height: sec.heightMeters,
          color: sec.color
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [[
            [minLng, minLat],
            [maxLng, minLat],
            [maxLng, maxLat],
            [minLng, maxLat],
            [minLng, minLat]
          ]]
        }
      };
    });
  });

  return {
    type: 'FeatureCollection' as const,
    features
  };
}

import { TOP_20_POLAND_CITIES, cityToUserLocation } from './polandTop20Cities';

function findNearestCityName(lat: number, lng: number): string | undefined {
  let best: { name: string; d: number } | null = null;
  for (const c of TOP_20_POLAND_CITIES) {
    const d = haversineKm(lat, lng, c.lat, c.lng);
    if (d <= 35 && (!best || d < best.d)) {
      best = { name: c.name, d };
    }
  }
  return best?.name;
}

export async function reverseGeocodePolishLocation(
  lat: number,
  lng: number,
  lang: 'pl' | 'en' = 'pl'
): Promise<UserLocation> {
  const nearestCity = findNearestCityName(lat, lng);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=${lang}&lat=${lat.toFixed(6)}&lon=${lng.toFixed(6)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const road = addr.road || addr.pedestrian || addr.footway || '';
      const house = addr.house_number || '';
      const city = addr.city || addr.town || addr.village || nearestCity || 'Polska';
      const district = addr.suburb || addr.quarter || addr.city_district || '';
      const streetLine = road
        ? `${road}${house ? ' ' + house : ''}`
        : data.name || (lang === 'en' ? 'My GPS location' : 'Moja lokalizacja GPS');
      return {
        label: `${streetLine} (GPS)`,
        streetDetail: [district, city].filter(Boolean).join(', '),
        lat,
        lng,
        source: 'gps',
        cityName: city
      };
    }
  } catch {
    // Fallback cleanly to exact GPS coordinates without teleporting anywhere else
  }
  return {
    label: lang === 'en' ? 'My GPS location' : 'Moja lokalizacja GPS',
    streetDetail: `${nearestCity ? `${nearestCity} · ` : ''}${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`,
    lat,
    lng,
    source: 'gps',
    cityName: nearestCity
  };
}

export async function searchPolishStreetAutocomplete(
  query: string,
  biasLat = 52.2297,
  biasLng = 21.0122,
  biasCityName?: string
): Promise<UserLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    if (biasCityName && biasCityName !== 'Warszawa') {
      return PRESET_STREETS.filter((p) => p.cityName === biasCityName);
    }
    return PRESET_STREETS;
  }

  const qLower = trimmed.toLowerCase();
  const cityMatches = TOP_20_POLAND_CITIES.filter((c) =>
    c.name.toLowerCase().includes(qLower)
  ).map((c) => cityToUserLocation(c));

  const localMatches = PRESET_STREETS.filter(
    (p) =>
      p.label.toLowerCase().includes(qLower) ||
      p.streetDetail.toLowerCase().includes(qLower)
  );

  // If query does not mention a Polish city explicitly, bias search with active city name when helpful
  const mentionsCity = TOP_20_POLAND_CITIES.some((c) =>
    qLower.includes(c.name.toLowerCase())
  );
  const searchStr =
    !mentionsCity && biasCityName ? `${trimmed}, ${biasCityName}` : trimmed;

  try {
    const viewbox = `${(biasLng - 0.25).toFixed(3)},${(biasLat + 0.18).toFixed(3)},${(biasLng + 0.25).toFixed(3)},${(biasLat - 0.18).toFixed(3)}`;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=pl&accept-language=pl&limit=7&viewbox=${viewbox}&q=${encodeURIComponent(
      searchStr
    )}`;
    const res = await fetch(url);
    if (!res.ok) return [...cityMatches, ...localMatches].slice(0, 7);
    const data = await res.json();
    const remote: UserLocation[] = (Array.isArray(data) ? data : []).map((item: any) => {
      const addr = item.address || {};
      const road = addr.road || addr.pedestrian || addr.square || '';
      const house = addr.house_number || '';
      const streetLine = road
        ? `${road}${house ? ' ' + house : ''}`
        : String(item.name || item.display_name || trimmed).split(',')[0];
      const city = addr.city || addr.town || addr.village || findNearestCityName(Number(item.lat), Number(item.lon)) || 'Polska';
      const district = addr.suburb || addr.quarter || addr.city_district || '';
      return {
        label: streetLine,
        streetDetail: [district, city].filter(Boolean).join(', '),
        lat: Number(item.lat),
        lng: Number(item.lon),
        source: 'search' as const,
        cityName: city
      };
    });

    const seen = new Set<string>();
    return [...cityMatches, ...localMatches, ...remote]
      .filter((item) => {
        if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) return false;
        const key = `${item.label.toLowerCase()}|${item.streetDetail.toLowerCase()}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 7);
  } catch {
    return [...cityMatches, ...localMatches].slice(0, 7);
  }
}

