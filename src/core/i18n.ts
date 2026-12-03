import type { BenefitCardType, SportId } from './types';

export const SPORT_LABELS_EN: Record<SportId, { short: string; full: string }> = {
  all: { short: 'All', full: 'All sports & venues' },
  kosz: { short: 'Basketball', full: 'Basketball 5v5 & 3v3' },
  padel: { short: 'Padel', full: 'Padel Indoor' },
  pilka: { short: 'Football', full: 'Football & Futsal' },
  siatka: { short: 'Volleyball', full: 'Volleyball & Beach' },
  rakiety: { short: 'Rackets', full: 'Tennis, Squash & Badminton' },
  walki: { short: 'Boxing & MMA', full: 'Boxing & Combat Sports' },
  fitness: { short: 'Gym', full: '24/7 Gyms & CrossFit' },
  joga: { short: 'Yoga & Pilates', full: 'Yoga & Reformer Pilates' },
  wspinaczka: { short: 'Climbing', full: 'Bouldering & Climbing' },
  basen: { short: 'Pool & Sauna', full: 'Swimming Pools & Sauna' },
  kalistenika: { short: 'Track & Outdoor', full: 'Running Tracks & Calisthenics' },
  sezon: { short: 'Ice & Ski', full: 'Ice Rinks & Ski Slopes' }
};

export const BENEFIT_CARD_META: Record<
  BenefitCardType,
  {
    shortPl: string;
    shortEn: string;
    fullPl: string;
    fullEn: string;
    hintPl: string;
    hintEn: string;
  }
> = {
  none: {
    shortPl: 'Bez karty',
    shortEn: 'No card',
    fullPl: 'Bez karty benefitowej (cena regularna)',
    fullEn: 'No benefit card (standard price)',
    hintPl: 'Pokazuje pełne ceny biletów i wynajmu obiektu',
    hintEn: 'Shows standard walk-in and court rental prices'
  },
  multisport_plus: {
    shortPl: 'MultiSport Plus',
    shortEn: 'MultiSport Plus',
    fullPl: 'MultiSport Plus / Student',
    fullEn: 'MultiSport Plus / Student',
    hintPl: 'Kilka wejść dziennie · 0 zł siłownia/basen · -15 zł na korty',
    hintEn: 'Multiple entries/day · 0 zł gym/pool · -15 zł off per court'
  },
  multisport_classic: {
    shortPl: 'MultiSport Classic/Light',
    shortEn: 'MultiSport Light',
    fullPl: 'MultiSport Classic / Light',
    fullEn: 'MultiSport Classic / Light',
    hintPl: '1 wejście dziennie · wybrane kluby · -15 zł na korty',
    hintEn: '1 entry/day · selected clubs · -15 zł off per court'
  },
  medicover: {
    shortPl: 'Medicover Sport',
    shortEn: 'Medicover Sport',
    fullPl: 'Medicover Sport (goFIT / FIT&more)',
    fullEn: 'Medicover Sport (goFIT / FIT&more)',
    hintPl: 'Wszystkie CityFit i Well Fitness + większość OSiR i basenów',
    hintEn: 'All CityFit & Well Fitness clubs + most municipal pools'
  },
  fitprofit: {
    shortPl: 'FitProfit',
    shortEn: 'FitProfit',
    fullPl: 'FitProfit / FitSport',
    fullEn: 'FitProfit / FitSport',
    hintPl: 'Mocna sieć w klubach walki, studiach jogi i na kortach (-15 zł)',
    hintEn: 'Strong coverage in boxing/combat gyms, yoga & courts (-15 zł)'
  },
  pzu_sport: {
    shortPl: 'PZU Sport',
    shortEn: 'PZU Sport',
    fullPl: 'PZU Sport (także prywatnie)',
    fullEn: 'PZU Sport (also personal plans)',
    hintPl: 'Wybrane siłownie, baseny i kluby rakietowe (uwaga: część padla bez PZU)',
    hintEn: 'Selected gyms, pools & squash clubs (fewer padel clubs)'
  }
};

export const UI_TEXT = {
  pl: {
    where: 'Gdzie · Miasto / Ulica',
    when: 'Kiedy gramy',
    cardAndSquad: 'Karta & Ekipa',
    indoor: 'Pod dachem',
    indoorTitle: 'Pokazuj tylko obiekty kryte i ogrzewane',
    streetPlaceholder: 'Wpisz ulicę lub miasto w Polsce...',
    useGps: 'Użyj mojej bieżącej lokalizacji GPS',
    topCitiesTitle: 'Top 20 największych miast w Polsce',
    streetsTitle: 'Przykładowe punkty startowe',
    chooseDay: 'Wybierz dzień gry',
    timeOfDay: 'Pora dnia',
    hideClosed: 'Ukryj obiekty nieczynne w tym terminie',
    selectCard: 'Twoja karta sportowa',
    onlyCardBtn: 'Pokazuj tylko miejsca honorujące moją kartę',
    playersLabel: 'Liczba osób w ekipie',
    cardsOwnedLabel: 'Ile osób ma tę kartę',
    extraFiltersTitle: 'Udogodnienia i język',
    rentalOnly: 'Wypożyczenie sprzętu na miejscu',
    englishOnly: 'English-friendly (obsługa / zajęcia EN)',
    allCity: 'Całe miasto',
    within5km: 'do 5 km',
    within10km: 'do 10 km',
    noVenues: 'Brak obiektów spełniających kryteria w tym widoku.',
    showOutdoor: 'Pokaż obiekty zewnętrzne',
    resetCardFilter: 'Pokaż też miejsca bez obsługi wybranej karty',
    totalPrice: 'łącznie',
    surface: 'Nawierzchnia',
    parking: 'Parking i dojazd',
    contact: 'Kontakt',
    zoom3d: 'Bryła 3D na mapie',
    reserveOrContact: 'Rezerwacja / Zrzutka',
    openWebsite: 'Oficjalna strona obiektu',
    modalEyebrow: 'Termin, Karta & Zrzutka BLIK',
    chosenDay: 'Wybrany dzień',
    squadSummary: 'Skład i karty',
    costWithCard: 'Osoba z kartą',
    costWithoutCard: 'Osoba bez karty',
    messageLabel: 'Gotowa wiadomość (PL + EN do recepcji / na grupę):',
    copyMessage: 'Kopiuj zapytanie',
    copied: '✓ Skopiowano',
    close: 'Zamknij',
    visitWebsite: 'Strona obiektu',
    walkInBadge: 'Wejście z ulicy',
    rentalBadge: 'Sprzęt na miejscu',
    enBadge: 'EN OK',
    freeParkingBadge: 'Darmowy parking'
  },
  en: {
    where: 'Where · City / Street',
    when: 'When to play',
    cardAndSquad: 'Card & Squad',
    indoor: 'Indoor only',
    indoorTitle: 'Show heated indoor halls and covered courts only',
    streetPlaceholder: 'Type a street or Polish city...',
    useGps: 'Use my current GPS location',
    topCitiesTitle: 'Top 20 Polish Cities',
    streetsTitle: 'Quick starting points',
    chooseDay: 'Pick play date',
    timeOfDay: 'Time of day',
    hideClosed: 'Hide venues closed on this date',
    selectCard: 'Your sport benefit card',
    onlyCardBtn: 'Show only venues accepting my card',
    playersLabel: 'Players in group',
    cardsOwnedLabel: 'People with this card',
    extraFiltersTitle: 'Amenities & Language',
    rentalOnly: 'Gear / racket rental on-site',
    englishOnly: 'English-friendly staff / classes',
    allCity: 'Full city',
    within5km: 'within 5 km',
    within10km: 'within 10 km',
    noVenues: 'No open venues match your filters in this area.',
    showOutdoor: 'Include outdoor courts',
    resetCardFilter: 'Show venues without this card too',
    totalPrice: 'total',
    surface: 'Surface & Setup',
    parking: 'Parking & Transit',
    contact: 'Phone',
    zoom3d: '3D Venue Model',
    reserveOrContact: 'Book / Split Cost',
    openWebsite: 'Official website',
    modalEyebrow: 'Schedule, Benefit Card & Cost Split',
    chosenDay: 'Selected date',
    squadSummary: 'Group & Cards',
    costWithCard: 'With card',
    costWithoutCard: 'Without card',
    messageLabel: 'Ready-to-send inquiry (Polish for local reception + English):',
    copyMessage: 'Copy inquiry',
    copied: '✓ Copied!',
    close: 'Close',
    visitWebsite: 'Venue website',
    walkInBadge: 'Walk-in OK',
    rentalBadge: 'Gear rental',
    enBadge: 'EN spoken',
    freeParkingBadge: 'Free parking'
  }
} as const;
