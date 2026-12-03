export type LangCode = 'pl' | 'en';

export type SportId =
  | 'all'
  | 'kosz'
  | 'padel'
  | 'pilka'
  | 'siatka'
  | 'rakiety'
  | 'walki'
  | 'fitness'
  | 'joga'
  | 'wspinaczka'
  | 'basen'
  | 'kalistenika'
  | 'sezon';

export type BenefitCardType =
  | 'none'
  | 'multisport_plus'
  | 'multisport_classic'
  | 'medicover'
  | 'fitprofit'
  | 'pzu_sport';

export type TimeOfDayId = 'morning' | 'afternoon' | 'evening' | 'late';

export interface PlayDateFilter {
  dateIso: string; // YYYY-MM-DD
  timeOfDay: TimeOfDayId;
  onlyOpen: boolean;
}

export interface DayAvailabilityResult {
  isOpen: boolean;
  statusTone: 'open' | 'limited' | 'closed';
  hoursLabel: string;
  reasonLabel: string;
  suggestedSlots: string[];
}

export interface SportCategory {
  id: SportId;
  label: string;
  labelEn?: string;
  shortLabel: string;
  shortLabelEn?: string;
  courtThemeLabel: string;
  surfaceLabel: string;
  accentHex?: string;
}

export interface VenueSector3D {
  id: string;
  name: string;
  sportLabel: string;
  specs: string;
  status: string;
  heightMeters: number;
  color: string;
  offsetBox: [number, number, number, number];
}

export interface Venue {
  id: string;
  city?: string; // defaults to 'Warszawa'
  name: string;
  shortName: string;
  district: string;
  address: string;
  lat: number;
  lng: number;
  realPhotoUrl: string | null;
  photoSourceLabel: string;
  officialUrl: string;
  sports: SportId[];
  indoor: boolean;
  shelterBadge: string;
  temperatureInfo: string;
  categoryType: 'online' | 'school_osir' | 'public_free';
  categoryLabel: string;
  availabilityState: 'live' | 'schedule' | 'crowd';
  availabilityHeadline: string;
  nextSlots: string[];
  pricingMode: 'court' | 'person' | 'free';
  basePricePln: number;
  priceVerified?: boolean;
  multisportDiscountPln: number;
  acceptedCards?: Exclude<BenefitCardType, 'none'>[];
  equipmentRental?: boolean;
  freeParking?: boolean;
  englishFriendly?: boolean;
  walkInAllowed?: boolean;
  googleRating: number | null;
  googleReviewsCount: number | null;
  surface: string;
  dimensions: string;
  equipmentNote: string;
  parkingInfo: string;
  phone: string;
  email: string;
  highlights: string[];
  openMatchSos?: {
    missingPlayers: number;
    timeLabel: string;
    skillLevel: string;
    costPerPlayer: number;
  };
  sectors3D: VenueSector3D[];
}

export interface UserLocation {
  label: string;
  streetDetail: string;
  lat: number;
  lng: number;
  source: 'preset' | 'search' | 'gps' | 'city';
  cityName?: string;
}

export interface SquadSettings {
  players: number;
  sportCards: number;
  activeCard: BenefitCardType;
  onlyCardAccepted: boolean;
  winterIndoorOnly: boolean;
  maxRadiusKm: number | null;
  sosOnly: boolean;
  equipmentRentalOnly?: boolean;
  englishFriendlyOnly?: boolean;
  publicFreeOnly?: boolean;
}

export interface TravelBreakdown {
  distanceKm: number;
  roadDistanceKm: number;
  carMinutes: number;
  transitMinutes: number;
  walkMinutes: number;
  crossesRiver: boolean;
}

export interface PriceBreakdown {
  perPersonPln: number;
  totalPln: number;
  savedByCardsPln: number;
  displayLabel: string;
  baseDisplayLabel: string;
  baseTotalPln?: number;
  cardDisplayLabel?: string;
  cardBenefitApplied?: boolean;
  priceVerified?: boolean;
  showGroupTotal?: boolean;
  cardStatusBadge?: string;
  cardRuleDetail?: string;
  cardAccepted?: boolean;
}
