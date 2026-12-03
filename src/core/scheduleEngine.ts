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
  const day = now.getDay(); // 0=Sun .. 6=Sat
  // Default to upcoming Saturday (or today if today is Saturday/Sunday)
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
  'we-are-padel-jutrzenki',
  'wts-deski-zaruskiego'
]);

const CLOSED_ON_SUNDAY_IDS = new Set([
  'osir-wola-hala-reduta',
  'osir-praga-hala-siennicka'
]);

const SCHOOL_BLOCKED_WEEKDAY_DAYTIME_IDS = new Set([
  'osir-wola-hala-reduta',
  'osir-praga-hala-siennicka',
  'hala-saska-osir',
  'osir-bemowo-hala',
  'osir-wola-hala-kolo'
]);

function slotsForPeriod(period: TimeOfDayId, custom?: Partial<Record<TimeOfDayId, string[]>>): string[] {
  if (custom?.[period]) return custom[period]!;
  switch (period) {
    case 'morning':
      return ['08:00', '09:30', '11:00'];
    case 'afternoon':
      return ['13:00', '15:00', '16:30'];
    case 'evening':
      return ['17:30', '19:00', '20:30'];
    case 'late':
      return ['21:30', '22:30'];
  }
}

export function evaluateVenueAvailability(venue: Venue, filter: PlayDateFilter): DayAvailabilityResult {
  const dateObj = parseLocalIsoDate(filter.dateIso);
  const dow = dateObj.getDay(); // 0 = Sun, 6 = Sat
  const isSat = dow === 6;
  const isSun = dow === 0;
  const isWeekend = isSat || isSun;
  const mmdd = filter.dateIso.slice(5);
  const isHoliday = PL_PUBLIC_HOLIDAYS_MMDD.has(mmdd);
  const period = filter.timeOfDay;

  // 1. 24/7 Commercial Clubs
  if (OPEN_24H_IDS.has(venue.id)) {
    return {
      isOpen: true,
      statusTone: 'open',
      hoursLabel: 'Czynne 24/7',
      reasonLabel: isHoliday ? 'Otwarte również w święta (24h)' : 'Otwarte całą dobę',
      suggestedSlots: period === 'late' ? ['21:30', '23:00', '00:30'] : slotsForPeriod(period)
    };
  }

  // 2. Public Holidays check for municipal / school venues
  if (isHoliday && venue.categoryType === 'school_osir') {
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Nieczynne (Święto)',
      reasonLabel: 'Obiekt miejski zamknięty w dzień świąteczny',
      suggestedSlots: []
    };
  }

  // 3. Specific Schedule: COS Torwar Ice Rink (Public sessions only Tue/Thu evenings + Sat/Sun)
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

  // 4. School / Municipal Halls closed on Sundays
  if (isSun && CLOSED_ON_SUNDAY_IDS.has(venue.id)) {
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Nieczynne w niedzielę',
      reasonLabel: 'Hala zamknięta dla najmu indywidualnego w niedziele',
      suggestedSlots: []
    };
  }

  // 5. Hala Bemowo Saturday league matches block
  if (venue.id === 'osir-bemowo-hala' && isSat && period === 'afternoon') {
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Mecz ligowy (12:00–19:00)',
      reasonLabel: 'Parkiet zajęty przez rozgrywki ligowe — wolne po 19:30 lub w niedzielę',
      suggestedSlots: []
    };
  }

  // 6. School / OSiR Halls blocked Mon-Fri mornings & afternoons by PE classes
  if (!isWeekend && SCHOOL_BLOCKED_WEEKDAY_DAYTIME_IDS.has(venue.id) && (period === 'morning' || period === 'afternoon')) {
    return {
      isOpen: false,
      statusTone: 'closed',
      hoursLabel: 'Zajęte do 16:30 (Szkoły)',
      reasonLabel: 'W dni powszednie do 16:30 lekcje WF i sekcje młodzieżowe — wolne wieczorem',
      suggestedSlots: []
    };
  }

  // 7. Late-night (21:30+) closures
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
      'monta-beach-volley',
      'wcsm-agrykola',
      'osrodek-szczesliwice-park'
    ]);
    if (isSun || !lateOpenClubs.has(venue.id)) {
      return {
        isOpen: false,
        statusTone: 'closed',
        hoursLabel: isWeekend ? 'Czynne do 20:00/21:00' : 'Zamknięte po 21:30',
        reasonLabel: isSun
          ? 'W niedzielę obiekt zamyka się wcześniej (przed 21:30)'
          : 'Obiekt nieczynny w godzinach nocnych (sprawdź kluby 24/7)',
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

  // 8. Municipal OSiR shorter weekend evening hours (closing at 20:00 on Sunday)
  if (venue.categoryType === 'school_osir' && isWeekend) {
    if (isSun && period === 'evening') {
      return {
        isOpen: true,
        statusTone: 'limited',
        hoursLabel: 'Ndz 08:00–20:00',
        reasonLabel: 'Krótsze godziny niedzielne (do 20:00)',
        suggestedSlots: ['17:00', '18:30']
      };
    }
    return {
      isOpen: true,
      statusTone: venue.availabilityState === 'schedule' ? 'limited' : 'open',
      hoursLabel: isSat ? 'Sob 08:00–21:00' : 'Ndz 08:00–20:00',
      reasonLabel: venue.pricingMode === 'person' ? 'Wejścia indywidualne' : 'Dostępne okienka weekendowe',
      suggestedSlots: venue.pricingMode === 'person' ? ['Wejście bez rezerwacji'] : slotsForPeriod(period)
    };
  }

  // 9. Public free outdoor tracks / street workout
  if (venue.pricingMode === 'free') {
    return {
      isOpen: true,
      statusTone: 'open',
      hoursLabel: 'Otwarte (Wstęp 0 zł)',
      reasonLabel: period === 'evening' ? 'Oświetlenie wieczorne' : 'Ogólnodostępne',
      suggestedSlots: ['Bez rezerwacji']
    };
  }

  // 10. Commercial clubs & pools open on chosen window
  return {
    isOpen: true,
    statusTone: 'open',
    hoursLabel: isWeekend ? 'Weekend 08:00–22:00' : 'Pon–Pt 06:30–22:30',
    reasonLabel: venue.pricingMode === 'person' ? 'Wejście otwarte / Karty sportowe' : 'Rezerwacja online',
    suggestedSlots: venue.pricingMode === 'person' ? ['Wejście płynne'] : slotsForPeriod(period)
  };
}

export function getSportContextualBadge(venue: Venue, activeSport: SportId): string {
  if (activeSport === 'all' || venue.sports[0] === activeSport) {
    return venue.shelterBadge;
  }
  switch (activeSport) {
    case 'kosz':
      return venue.indoor ? 'Hala koszykówki · Parkiet' : 'Boisko zewnętrzne';
    case 'padel':
      return venue.indoor ? 'Korty padla pod dachem' : 'Korty padla';
    case 'pilka':
      return venue.indoor ? 'Hala futsal / Balon' : 'Murawa piłkarska';
    case 'siatka':
      return venue.indoor ? 'Hala siatkówki' : 'Boiska siatkarskie';
    case 'rakiety':
      return 'Korty rakietowe Indoor';
    case 'fitness':
      return 'Strefa siłowa & Fitness';
    case 'wspinaczka':
      return 'Ścianka / Bouldering';
    case 'basen':
      return 'Pływalnia kryta';
    case 'kalistenika':
      return 'Bieżnia & Street Workout';
    case 'sezon':
      return venue.indoor ? 'Kryta tafla lodowa' : 'Lodowisko / Stok';
  }
}
