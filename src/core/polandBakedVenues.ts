import type { SportId, Venue } from './types';
import { haversineKm } from './geoEngine';
import rawBaked from './top20OsmBaked.json';

interface CompactBakedOsm {
  id: string;
  c: string; // city
  n: string; // name
  d: string; // district
  a: string; // address
  lat: number;
  lng: number;
  sp: string[]; // sports
  in: number; // indoor (1/0)
  sch: number; // school or OSiR (1/0)
  fr: number; // public free (1/0)
  h24: number; // 24/7 (1/0)
  oh: string; // opening_hours
  sf: string; // surface
  ph: string; // phone
  u: string; // url
  pv?: number; // verified real price available (1/0)
  pr?: number; // verified real price PLN
}

function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-ząćęłńóśźż0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hydrateRecord(r: CompactBakedOsm): Venue {
  const sports = r.sp as SportId[];
  const isIndoor = r.in === 1;
  const isSchoolOrOsir = r.sch === 1;
  const isPublicFree = r.fr === 1;
  const is24h = r.h24 === 1;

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

  // Only expose real PLN rates when verified (`r.pv === 1`) or free public court (`isPublicFree`)
  const hasVerifiedPrice = isPublicFree || (r.pv === 1 && typeof r.pr === 'number' && r.pr > 0);
  const verifiedPricePln = isPublicFree ? 0 : hasVerifiedPrice ? Number(r.pr) : 0;

  const shelterBadge = is24h && !isPublicFree
    ? 'Czynne 24/7'
    : isPublicFree
    ? sports.includes('kalistenika')
      ? 'Siłownia pod chmurką · 0 zł'
      : 'Park / Boisko publiczne · 0 zł'
    : isSchoolOrOsir
    ? 'Hala Szkolna / OSiR · Wynajem'
    : isIndoor
    ? 'Obiekt kryty · Wejście / Grafik'
    : 'Obiekt zewnętrzny';

  return {
    id: r.id,
    city: r.c,
    name: r.n,
    shortName: r.n.slice(0, 30),
    district: r.d,
    address: r.a,
    lat: r.lat,
    lng: r.lng,
    realPhotoUrl: null,
    photoSourceLabel: `OpenStreetMap · ${r.a}`,
    officialUrl: r.u,
    sports,
    indoor: isIndoor,
    shelterBadge,
    temperatureInfo: isPublicFree
      ? 'Dostępne cały rok · teren publiczny'
      : is24h
      ? 'Czynne 24/7'
      : r.oh
      ? r.oh
      : isSchoolOrOsir
      ? 'Po lekcjach i w weekendy'
      : 'Sprawdź godziny',
    categoryType: isPublicFree ? 'public_free' : isSchoolOrOsir ? 'school_osir' : 'online',
    categoryLabel: isPublicFree
      ? 'Miejsce publiczne · bez opłat'
      : isSchoolOrOsir
      ? 'Hala szkolna / MOSiR / OSiR'
      : 'Zweryfikowany obiekt OSM',
    availabilityState: isSchoolOrOsir ? 'schedule' : isPublicFree ? 'crowd' : 'live',
    availabilityHeadline: isPublicFree
      ? 'Obiekt publiczny / parkowy — bez właściciela komercyjnego, wstęp bezpłatny'
      : isSchoolOrOsir
      ? 'Wynajem sali / hali poza godzinami lekcyjnymi'
      : 'Obiekt lokalny na mapie miasta',
    nextSlots: ['Sprawdź dostępność'],
    pricingMode: mode,
    basePricePln: verifiedPricePln,
    priceVerified: hasVerifiedPrice,
    multisportDiscountPln: mode === 'person' && !isPublicFree ? verifiedPricePln : 0,
    googleRating: null,
    googleReviewsCount: null,
    surface: r.sf ? (r.sf.startsWith('Strefa') || r.sf.startsWith('Pełny') || r.sf.startsWith('11') || r.sf.startsWith('Siłownia') ? r.sf : `Nawierzchnia: ${r.sf}`) : shelterBadge,
    dimensions: shelterBadge,
    equipmentNote: `Dane z rejestru OpenStreetMap (${r.c})`,
    parkingInfo: r.a,
    phone: r.ph,
    email: '',
    highlights: [shelterBadge],
    sectors3D: [
      {
        id: 's1',
        name: r.n.slice(0, 34),
        sportLabel: shelterBadge,
        specs: r.a,
        status: 'Zmapowano 3D',
        heightMeters: isIndoor ? 10 : 3,
        color: '#0284c7',
        offsetBox: [0, 0, 36, 22]
      }
    ]
  };
}

export function loadBakedTop20Venues(curatedVenues: Venue[]): Venue[] {
  const rows = rawBaked as CompactBakedOsm[];
  const out: Venue[] = [];

  for (const r of rows) {
    const candNorm = normalizeName(r.n);
    const duplicate = curatedVenues.some((ex) => {
      const dist = haversineKm(r.lat, r.lng, ex.lat, ex.lng);
      if (dist < 0.16 && ex.sports.some((sp) => (r.sp as SportId[]).includes(sp))) {
        return true;
      }
      if (dist < 0.6) {
        const exNorm = normalizeName(ex.shortName);
        if (exNorm.length > 4 && (candNorm.includes(exNorm) || exNorm.includes(candNorm))) {
          return true;
        }
      }
      return false;
    });
    if (!duplicate) {
      out.push(hydrateRecord(r));
    }
  }

  return out;
}
