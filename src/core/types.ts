export type SportId =
  | 'all'
  | 'kosz'
  | 'pilka'
  | 'siatka'
  | 'padel'
  | 'rakiety'
  | 'fitness'
  | 'wspinaczka'
  | 'basen'
  | 'kalistenika'
  | 'sezon';

export interface SportCategory {
  id: SportId;
  label: string;
  shortLabel: string;
  courtThemeLabel: string;
  surfaceLabel: string;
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
  multisportDiscountPln: number;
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
  source: 'preset' | 'search' | 'gps';
}

export interface SquadSettings {
  players: number;
  sportCards: number;
  winterIndoorOnly: boolean;
  maxRadiusKm: number | null;
  sosOnly: boolean;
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
}
