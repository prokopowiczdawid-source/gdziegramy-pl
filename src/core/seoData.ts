import type { LangCode, SportId } from './types';

export interface SportSeoMeta {
  id: Exclude<SportId, 'all'>;
  slug: string;
  titlePl: string;
  shortPl: string;
  descNounPl: string;
}

export const SPORT_SEO_LIST: SportSeoMeta[] = [
  {
    id: 'kosz',
    slug: 'koszykowka',
    titlePl: 'Koszykówka — hale sportowe i boiska 3x3',
    shortPl: 'Koszykówka',
    descNounPl: 'hale koszykarskie, boiska szkolne OSiR i otwarte boiska 3x3'
  },
  {
    id: 'padel',
    slug: 'padel',
    titlePl: 'Padel — korty kryte i otwarte',
    shortPl: 'Padel',
    descNounPl: 'korty do padla (indoor i outdoor), ceny wynajmu i dostępność kart sportowych'
  },
  {
    id: 'pilka',
    slug: 'pilka-nozna',
    titlePl: 'Piłka nożna — orliki, hale i boiska',
    shortPl: 'Piłka nożna',
    descNounPl: 'orliki, balony piłkarskie, hale futsalowe i boiska publiczne'
  },
  {
    id: 'siatka',
    slug: 'siatkowka',
    titlePl: 'Siatkówka — hale i boiska plażowe',
    shortPl: 'Siatkówka',
    descNounPl: 'hale do siatkówki, boiska szkolne i korty do siatkówki plażowej'
  },
  {
    id: 'rakiety',
    slug: 'tenis-squash-badminton',
    titlePl: 'Tenis, Squash, Badminton i Ping-Pong',
    shortPl: 'Tenis i Squash',
    descNounPl: 'korty tenisowe, kluby squasha, badmintona oraz stoły do tenisa stołowego'
  },
  {
    id: 'walki',
    slug: 'boks-sztuki-walki',
    titlePl: 'Boks, MMA i sztuki walki',
    shortPl: 'Boks i Walki',
    descNounPl: 'kluby bokserskie, sale MMA, BJJ, muay thai i zapasy'
  },
  {
    id: 'fitness',
    slug: 'silownie-fitness',
    titlePl: 'Siłownie 24/7, kluby fitness i CrossFit',
    shortPl: 'Siłownie i Fitness',
    descNounPl: 'siłownie całodobowe, kluby sieciowe (Zdrofit, CityFit, Well Fitness), boxy CrossFit i cenniki kart'
  },
  {
    id: 'joga',
    slug: 'joga-pilates',
    titlePl: 'Joga i Pilates Reformer',
    shortPl: 'Joga i Pilates',
    descNounPl: 'studia jogi, zajęcia pilates na reformerach i szkoły ruchu'
  },
  {
    id: 'wspinaczka',
    slug: 'wspinaczka-bouldering',
    titlePl: 'Ścianki wspinaczkowe i bouldering',
    shortPl: 'Wspinaczka',
    descNounPl: 'boulderownie, ścianki wspinaczkowe z liną oraz cenniki wejść'
  },
  {
    id: 'basen',
    slug: 'baseny-plywalnie',
    titlePl: 'Baseny, pływalnie i saunaria',
    shortPl: 'Baseny',
    descNounPl: 'pływalnie miejskie OSiR/MOSiR, baseny olimpijskie i strefy saun'
  },
  {
    id: 'kalistenika',
    slug: 'kalistenika-bieznie',
    titlePl: 'Siłownie plenerowe, kalistenika i bieżnie LA',
    shortPl: 'Kalistenika i Bieżnie',
    descNounPl: 'darmowe siłownie pod chmurką, parki street workout i ogólnodostępne bieżnie tartanowe'
  },
  {
    id: 'sezon',
    slug: 'lodowiska-sporty-zimowe',
    titlePl: 'Lodowiska i sporty zimowe',
    shortPl: 'Lodowiska',
    descNounPl: 'kryte i odkryte lodowiska, ślizgawki oraz obiekty sezonowe'
  }
];

export const CITY_LOCATIVE_PL: Record<string, string> = {
  Warszawa: 'w Warszawie',
  Kraków: 'w Krakowie',
  Wrocław: 'we Wrocławiu',
  Łódź: 'w Łodzi',
  Poznań: 'w Poznaniu',
  Gdańsk: 'w Gdańsku',
  Szczecin: 'w Szczecinie',
  Lublin: 'w Lublinie',
  Bydgoszcz: 'w Bydgoszczy',
  Białystok: 'w Białymstoku',
  Katowice: 'w Katowicach',
  Gdynia: 'w Gdyni',
  Częstochowa: 'w Częstochowie',
  Rzeszów: 'w Rzeszowie',
  Radom: 'w Radomiu',
  Toruń: 'w Toruniu',
  Sosnowiec: 'w Sosnowcu',
  Kielce: 'w Kielcach',
  Gliwice: 'w Gliwicach',
  Olsztyn: 'w Olsztynie'
};

export function slugifyPl(input: string): string {
  return input
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getSportSeoMeta(sport: SportId): SportSeoMeta | undefined {
  return SPORT_SEO_LIST.find((s) => s.id === sport);
}

export function getCityLocative(cityName: string): string {
  return CITY_LOCATIVE_PL[cityName] || `w mieście ${cityName}`;
}

export function getSeoMetaForSelection(
  cityName: string | undefined,
  sport: SportId,
  lang: LangCode,
  publicOnly: boolean
): { title: string; description: string; canonicalUrl: string } {
  if (lang === 'en') {
    const cityLabel = cityName || 'Poland';
    const sportMeta = getSportSeoMeta(sport);
    return {
      title: sportMeta
        ? `${sportMeta.shortPl} in ${cityLabel} — Map, Prices & MultiSport | MoveToday.pl`
        : `Sports Venues in ${cityLabel} — 3D Map & Rates | MoveToday.pl`,
      description: `Discover gyms, indoor courts, padel clubs, pools, and free public outdoor spots in ${cityLabel} with MultiSport, Medicover, FitProfit, and PZU Sport support.`,
      canonicalUrl: 'https://movetoday.pl/'
    };
  }

  const normalizedCity = cityName && CITY_LOCATIVE_PL[cityName] ? cityName : undefined;
  const sportMeta = getSportSeoMeta(sport);

  if (publicOnly && normalizedCity) {
    const citySlug = slugifyPl(normalizedCity);
    return {
      title: `Darmowe obiekty sportowe ${getCityLocative(normalizedCity)} (0 zł) | MoveToday.pl`,
      description: `Bezpłatne boiska publiczne, siłownie plenerowe i parki street workout ${getCityLocative(normalizedCity)}. Mapa 3D i odległość od Twojej ulicy.`,
      canonicalUrl: `https://movetoday.pl/${citySlug}/`
    };
  }

  if (normalizedCity && sportMeta) {
    const citySlug = slugifyPl(normalizedCity);
    const inCity = getCityLocative(normalizedCity);
    return {
      title: `${sportMeta.shortPl} ${inCity} — Obiekty, Ceny i Karty Sportowe | MoveToday.pl`,
      description: `Sprawdź ${sportMeta.descNounPl} ${inCity}. Porównaj cennik standardowy, zniżki MultiSport / Medicover / FitProfit / PZU Sport i obiekty publiczne 0 zł.`,
      canonicalUrl: `https://movetoday.pl/${citySlug}/${sportMeta.slug}/`
    };
  }

  if (normalizedCity) {
    const citySlug = slugifyPl(normalizedCity);
    const inCity = getCityLocative(normalizedCity);
    return {
      title: `Obiekty sportowe ${inCity} — Siłownie, Hale, Korty i Baseny | MoveToday.pl`,
      description: `Mapa 3D obiektów sportowych ${inCity}: siłownie, hale koszykarskie, korty padel, pływalnie i bezpłatne miejsca publiczne 0 zł.`,
      canonicalUrl: `https://movetoday.pl/${citySlug}/`
    };
  }

  return {
    title: 'MoveToday.pl — Przestrzenna Mapa 3D Obiektów Sportowych w Polsce',
    description:
      'Odkryj hale koszykarskie, korty padlowe, siłownie, kluby bokserskie, pływalnie i bezpłatne miejsca publiczne w Top 20 miastach Polski z walidacją kart MultiSport, Medicover, FitProfit i PZU Sport.',
    canonicalUrl: 'https://movetoday.pl/'
  };
}
