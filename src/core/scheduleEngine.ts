import type { DayAvailabilityResult, PlayDateFilter, SportId, TimeOfDayId, Venue } from './types';

export const TIME_OF_DAY_OPTIONS: { id: TimeOfDayId; label: string; shortHours: string; rangeLabel: string }[] = [
  { id: 'morning', label: 'Rano', shortHours: '07:00–12:00', rangeLabel: 'Rano (07–12)' },
  { id: 'afternoon', label: 'Popołudnie', shortHours: '12:00–17:00', rangeLabel: 'Popołudnie (12–17)' },
  { id: 'evening', label: 'Wieczór', shortHours: '17:00–21:30', rangeLabel: 'Wieczór (17–21:30)' },
  { id: 'late', label: 'Późno / 24h', shortHours: '21:30+', rangeLabel: 'Po 21:30' }
];

const PL_DAYS_SHORT = ['Ndz', 'Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob'];
const PL_DAYS_FULL = [
  'Niedziela',
  'Poniedziałek',
  'Wtorek',
  'Środa',
  'Czwartek',
  'Piątek',
  'Sobota'
];
const PL_MONTHS_SHORT = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];

const PL_PUBLIC_HOLIDAYS_MMDD = new Set([
  '01-01',
  '01-06',
  '05-01',
  '05-03',
  '08-15',
  '11-01',
  '11-11',
  '12-25',
  '12-26'
]);

export function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseLocalIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function getDefaultWeekendPlayDate(): PlayDateFilter {
  const now = new Date();
  const day = now.getDay();
  const offsetToSat = day === 6 || day === 0 ? 0 : 6 - day;
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetToSat, 12, 0, 0);
  return {
    dateIso: toLocalIsoDate(target),
    timeOfDay: 'afternoon',
    onlyOpen: false
  };
}

export interface QuickDayOption {
  iso: string;
  dayShort: string;
  dayFull: string;
  dateShort: string;
  isWeekend: boolean;
  isToday: boolean;
}

export function getUpcomingDays(count = 7): QuickDayOption[] {
  const today = new Date();
  const todayIso = toLocalIsoDate(today);
  const out: QuickDayOption[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i, 12, 0, 0);
    const dow = d.getDay();
    const iso = toLocalIsoDate(d);
    out.push({
      iso,
      dayShort: i === 0 ? 'Dziś' : PL_DAYS_SHORT[dow],
      dayFull: PL_DAYS_FULL[dow],
      dateShort: `${d.getDate()} ${PL_MONTHS_SHORT[d.getMonth()]}`,
      isWeekend: dow === 0 || dow === 6,
      isToday: iso === todayIso
    });
  }
  return out;
}

export function formatSelectedPlayWindow(filter: PlayDateFilter): string {
  const d = parseLocalIsoDate(filter.dateIso);
  const dow = d.getDay();
  const period = TIME_OF_DAY_OPTIONS.find((t) => t.id === filter.timeOfDay) || TIME_OF_DAY_OPTIONS[1];
  return `${PL_DAYS_SHORT[dow]}, ${d.getDate()} ${PL_MONTHS_SHORT[d.getMonth()]} · ${period.label}`;
}

export function formatFullDayName(iso: string): string {
  const d = parseLocalIsoDate(iso);
  return `${PL_DAYS_FULL[d.getDay()]}, ${d.getDate()} ${PL_MONTHS_SHORT[d.getMonth()]}`;
}

const OPEN_24H_IDS = new Set([
  'cityfit-rondo-onz',
  'cityfit-reduta-24h',
  'cityfit-targowek-24h',
  'cityfit-wiatraczna-24h',
  'cityfit-wola-mlynarska-24h',
  'zdrofit-ursynow-klobucka-24h',
  'well-fitness-marsa',
  'we-are-padel-jutrzenki',
  'wts-deski-zaruskiego'
]);

const CLOSED_ALL_WEEKEND_IDS = new Set(['fenix-fight-jagiellonska']);

const CLOSED_ON_SUNDAY_IDS = new Set([
  'osir-wola-hala-reduta',
  'osir-praga-hala-siennicka',
  'wsb-ochota-bitwy',
  'akademia-boksu-landowski',
  'lo7-slowacki-wawelska',
  'lo25-wawer-halna'
]);

// Combat & boutique clubs that close at 15:00–16:00 on Saturdays/Sundays
const WEEKEND_CLOSES_AT_16_IDS = new Set([
  'wsb-mokotow-dolna',
  'wsb-ochota-bitwy',
  'wsb-zoliborz-potocka',
  'warszawski-boks-piaskowa',
  'academia-gorila-kopernika',
  'kb-legia-waldorffa',
  'akademia-boksu-landowski'
]);

const SCHOOL_BLOCKED_WEEKDAY_DAYTIME_IDS = new Set([
  'osir-wola-hala-reduta',
  'osir-praga-hala-siennicka',
  'hala-saska-osir',
  'osir-bemowo-hala',
  'osir-wola-hala-kolo',
  'lo7-slowacki-wawelska',
  'sp350-bemowo-irzykowskiego',
  'sp385-wesola-klimatyczna',
  'lo25-wawer-halna',
  'hala-pw-riviera-warynskiego',
  'csir-uw-banacha',
  'awf-warszawa-marymoncka',
  'bos-bialoleka-strumykowa'
]);

function isOsmSchoolHall(venue: Venue): boolean {
  if (!venue.id.startsWith('osm-')) return false;
  const n = venue.name.toLowerCase();
  return (
    n.includes('szkoł') ||
    n.includes('liceum') ||
    /\b(sp|lo|zs)\b/.test(n) ||
    venue.categoryLabel.includes('Hala szkolna')
  );
}

function slotsForPeriod(period: TimeOfDayId): string[] {
  switch (period) {
    case 'morning':
      return ['08:00', '09:30', '11:00'];
    case 'afternoon':
      return ['13:00', '14:30', '16:00'];
    case 'evening':
      return ['17:30', '19:00', '20:30'];
    case 'late':
      return ['21:30', '22:30'];
  }
}

export function evaluateVenueAvailability(venue: Venue, filter: PlayDateFilter): DayAvailabilityResult {
  const dateObj = parseLocalIsoDate(filter.dateIso);
  const dow = dateObj.getDay();
  const isSat = dow === 6;
  const isSun = dow === 0;
  const isWeekend = isSat || isSun;
  const mmdd = filter.dateIso.slice(5);
  const isHoliday = PL_PUBLIC_HOLIDAYS_MMDD.has(mmdd);
  const period = filter.timeOfDay;

  // 1. 24/7 Commercial Gyms & Padel Clubs
  if (OPEN_24H_IDS.has(venue.id)) {
    return {
      isOpen: true,
      statusTone: 'open',
      hoursLabel: 'Czynne 24/7',
      reasonLabel: 'Wejście o dowolnej porze doby',
      suggestedSlots: period === 'late' ? ['Wejście 24h', '22:30', '00:00'] : ['Wejście z ulicy 24/7']
    };
  }

  // 2. Public Holidays check for municipal / school venues
  if (isHoliday && venue.categoryType === 'school_osir') {
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Nieczynne (Święto)',
      reasonLabel: 'Placówka publiczna zamknięta w dzień świąteczny',
      suggestedSlots: []
    };
  }

  // 3. Clubs closed all weekend (e.g. Fenix Fight Club)
  if (isWeekend && CLOSED_ALL_WEEKEND_IDS.has(venue.id)) {
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Nieczynne w weekend',
      reasonLabel: 'Klub prowadzi treningi od poniedziałku do piątku',
      suggestedSlots: []
    };
  }

  // 4. Venues closed on Sundays (e.g. WSB Ochota, Landowski, VII LO, Hala Reduta, Hala Siennicka)
  if (isSun && CLOSED_ON_SUNDAY_IDS.has(venue.id)) {
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Nieczynne w niedzielę',
      reasonLabel: venue.sports.includes('walki')
        ? 'Ta lokalizacja jest zamknięta w niedziele (sprawdź WSB Mokotów lub Żoliborz)'
        : 'Obiekt zamknięty w niedziele — dostępny w dni powszednie i soboty',
      suggestedSlots: []
    };
  }

  // 5. Boxing & Combat Gyms closing at 15:00–16:00 on weekends
  if (isWeekend && WEEKEND_CLOSES_AT_16_IDS.has(venue.id)) {
    if (period === 'evening' || period === 'late') {
      return {
        isOpen: false,
        statusTone: 'closed',
        hoursLabel: 'W weekend do 16:00',
        reasonLabel: 'W soboty i niedziele sala bokserska czynna w godz. 08:00–16:00',
        suggestedSlots: []
      };
    }
    return {
      isOpen: true,
      statusTone: 'open',
      hoursLabel: 'Weekend 08:00–16:00',
      reasonLabel: 'Wejście z ulicy bez zapisów',
      suggestedSlots: period === 'morning' ? ['09:00', '10:30', 'Wejście z ulicy'] : ['12:30', '14:00', 'Wejście z ulicy']
    };
  }

  // 6. Specific Schedule: COS Torwar Ice Rink
  if (venue.id === 'cos-torwar-lodowisko') {
    if (isWeekend) {
      if (period === 'morning' || period === 'late') {
        return {
          isOpen: false,
          statusTone: 'closed',
          hoursLabel: 'Tury 11:30–20:00',
          reasonLabel: period === 'morning' ? 'Pierwsza ślizgawka weekendowa od 11:30' : 'Ostatnia tura kończy się o 20:00',
          suggestedSlots: []
        };
      }
      return {
        isOpen: true,
        statusTone: 'open',
        hoursLabel: 'Ślizgawki weekendowe',
        reasonLabel: 'Tury ogólnodostępne',
        suggestedSlots: period === 'afternoon' ? ['11:30', '15:00'] : ['18:30']
      };
    }
    if ((dow === 2 || dow === 4) && period === 'evening') {
      return {
        isOpen: true,
        statusTone: 'open',
        hoursLabel: 'Ślizgawka 18:30–20:00',
        reasonLabel: 'Wieczorna tura ogólnodostępna',
        suggestedSlots: ['18:30']
      };
    }
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Brak ślizgawek',
      reasonLabel: 'Ślizgawki tylko we Wt/Czw (18:30) oraz Sob–Ndz',
      suggestedSlots: []
    };
  }

  // 7. Hala Bemowo Saturday league matches block
  if (venue.id === 'osir-bemowo-hala' && isSat && period === 'afternoon') {
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Mecze ligowe (12–19)',
      reasonLabel: 'Parkiet zajęty przez rozgrywki ligowe — wolne wieczorem lub w niedzielę',
      suggestedSlots: []
    };
  }

  // 8. School / University / OSiR Halls blocked Mon-Fri 08:00–16:30 by PE lessons
  if (
    !isWeekend &&
    (SCHOOL_BLOCKED_WEEKDAY_DAYTIME_IDS.has(venue.id) || isOsmSchoolHall(venue)) &&
    (period === 'morning' || period === 'afternoon')
  ) {
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Lekcje WF do 16:30',
      reasonLabel: 'Wynajem komercyjny sal szkolnych i uczelnianych rusza po godz. 16:30 oraz w weekendy',
      suggestedSlots: []
    };
  }

  // 9. Late-night (21:30+) closures
  if (period === 'late') {
    const lateOpenClubs = new Set([
      'interpadel-jutrzenki',
      'warsaw-padel-club',
      'padlovnia-warszawa',
      'rakiety-pge-narodowy',
      'kahuna-squash-badminton',
      'murall-annopol',
      'boulderownia-crux',
      'camp4-ursynow',
      'volt-boulderownia',
      'zdrofit-warsaw-spire',
      'academia-gorila-kopernika',
      'monta-beach-volley',
      'wcsm-agrykola',
      'osrodek-szczesliwice-park'
    ]);
    if (isSun || !lateOpenClubs.has(venue.id)) {
      return {
        isOpen: false,
        statusTone: 'closed',
        hoursLabel: isWeekend ? 'Czynne do 20:00/21:00' : 'Zamknięte po 21:30',
        reasonLabel: 'W godzinach nocnych otwarte są kluby 24/7 (np. CityFit, Well Fitness, We Are Padel)',
        suggestedSlots: []
      };
    }
    return {
      isOpen: true,
      statusTone: 'limited',
      hoursLabel: 'Czynne do 23:00',
      reasonLabel: 'Ostatnie wejścia wieczorne',
      suggestedSlots: ['21:30', '22:00']
    };
  }

  // 10. Municipal OSiR & School Rentals on evenings & weekends
  if (venue.categoryType === 'school_osir') {
    if (isSun && period === 'evening') {
      return {
        isOpen: true,
        statusTone: 'limited',
        hoursLabel: 'Ndz 08:00–20:00',
        reasonLabel: 'Krótsze godziny niedzielne',
        suggestedSlots: venue.pricingMode === 'person' ? ['Wejście do 20:00'] : ['17:00', '18:30']
      };
    }
    return {
      isOpen: true,
      statusTone: venue.availabilityState === 'schedule' ? 'limited' : 'open',
      hoursLabel: isWeekend ? (isSat ? 'Sob 08:00–21:00' : 'Ndz 08:00–20:00') : 'Pon–Pt po lekcjach',
      reasonLabel: venue.pricingMode === 'person' ? 'Wejście otwarte' : 'Wynajem hali / sektora',
      suggestedSlots: venue.pricingMode === 'person' ? ['Wejście bez zapisów'] : slotsForPeriod(period)
    };
  }

  // 11. Public free outdoor tracks / school open courts
  if (venue.pricingMode === 'free') {
    return {
      isOpen: true,
      statusTone: 'open',
      hoursLabel: 'Otwarte (0 zł)',
      reasonLabel: 'Wstęp wolny',
      suggestedSlots: ['Bez rezerwacji']
    };
  }

  // 12. Walk-in gyms, combat clubs, yoga studios & racket clubs
  const isWalkInPerson = venue.pricingMode === 'person';
  return {
    isOpen: true,
    statusTone: 'open',
    hoursLabel: isWeekend ? 'Weekend 08:00–21:00' : 'Pon–Pt 06:30–22:00',
    reasonLabel: isWalkInPerson ? 'Wejście z ulicy / Karty' : 'Rezerwacja online',
    suggestedSlots: isWalkInPerson ? ['Wejście z ulicy'] : slotsForPeriod(period)
  };
}

export function getSportContextualBadge(venue: Venue, activeSport: SportId): string {
  if (activeSport === 'all' || venue.sports[0] === activeSport) {
    return venue.shelterBadge;
  }
  switch (activeSport) {
    case 'kosz':
      return venue.categoryType === 'school_osir' ? 'Hala OSiR / Szkolna · Parkiet' : 'Boisko koszykówki';
    case 'padel':
      return 'Korty padla pod dachem';
    case 'pilka':
      return venue.indoor ? 'Hala futsal / Balon' : 'Murawa piłkarska / Orlik';
    case 'siatka':
      return venue.indoor ? 'Hala siatkówki · Wynajem' : 'Boiska siatkarskie';
    case 'rakiety':
      return 'Korty rakietowe & Ping-Pong';
    case 'walki':
      return 'Sala sportów walki · Worki & Mata';
    case 'fitness':
      return 'Siłownia & Strefa mocy';
    case 'joga':
      return 'Joga & Pilates';
    case 'wspinaczka':
      return 'Ścianka wspinaczkowa';
    case 'basen':
      return 'Pływalnia kryta';
    case 'kalistenika':
      return 'Bieżnia LA & Street Workout';
    case 'sezon':
      return venue.indoor ? 'Kryta tafla lodowa' : 'Lodowisko / Stok';
  }
}
