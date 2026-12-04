import type { BenefitCardType, LangCode, PriceBreakdown, SquadSettings, Venue } from './types';

type RealCardType = Exclude<BenefitCardType, 'none'>;

export function getAcceptedCardsForVenue(venue: Venue): RealCardType[] {
  if (venue.acceptedCards) return venue.acceptedCards;
  if (venue.pricingMode === 'free') return [];

  const text = `${venue.name} ${venue.categoryLabel} ${venue.equipmentNote}`.toLowerCase();

  if (text.includes('well fitness') || text.includes('mcfit')) {
    return ['medicover', 'pzu_sport'];
  }
  if (
    text.includes('cityfit') ||
    text.includes('just gym') ||
    text.includes('calypso') ||
    text.includes('fabryka formy') ||
    text.includes('smart gym') ||
    text.includes('fitness academy') ||
    text.includes('my fitness') ||
    text.includes('xtreme') ||
    text.includes('fit fabric') ||
    text.includes('total fitness') ||
    text.includes('stepone')
  ) {
    return ['multisport_plus', 'multisport_classic', 'medicover', 'fitprofit', 'pzu_sport'];
  }
  if (text.includes('zdrofit')) {
    return ['multisport_plus', 'multisport_classic', 'medicover', 'fitprofit'];
  }
  if (venue.sports.includes('basen') && (text.includes('basen') || text.includes('pływalnia') || text.includes('aquapark') || text.includes('mosir') || text.includes('posir') || text.includes('osir'))) {
    return ['multisport_plus', 'multisport_classic', 'medicover', 'fitprofit', 'pzu_sport'];
  }
  if (venue.sports.includes('padel')) {
    if (text.includes('padlovnia') || text.includes('interpadel') || text.includes('rakiety') || text.includes('warsaw padel')) {
      return ['multisport_plus', 'multisport_classic', 'medicover', 'fitprofit'];
    }
    return ['multisport_plus', 'multisport_classic', 'medicover', 'fitprofit'];
  }
  if (venue.id.includes('pilates-cave')) {
    return ['multisport_plus', 'multisport_classic'];
  }
  if (venue.id.includes('voyaform')) {
    return [];
  }
  if (venue.id.includes('akademia-boksu-landowski') || venue.id.includes('kb-legia')) {
    return ['multisport_plus', 'medicover', 'fitprofit'];
  }
  if (venue.multisportDiscountPln > 0) {
    return ['multisport_plus', 'multisport_classic', 'medicover', 'fitprofit', 'pzu_sport'];
  }
  // School / OSiR full court rentals usually follow municipal flat hourly tariff (no individual card discounts)
  if (venue.categoryType === 'school_osir' && venue.pricingMode === 'court') {
    return [];
  }
  return ['multisport_plus', 'medicover'];
}

export function isVenueCardAccepted(venue: Venue, activeCard: BenefitCardType): boolean {
  if (activeCard === 'none') return true;
  if (venue.pricingMode === 'free') return true; // Open public courts are always 0 zl!
  const accepted = getAcceptedCardsForVenue(venue);
  return accepted.includes(activeCard);
}

export function evaluateCardPricing(
  venue: Venue,
  squad: SquadSettings,
  lang: LangCode
): PriceBreakdown & { withCardPerPersonPln: number; withoutCardPerPersonPln: number } {
  const players = Math.max(1, squad.players);

  if (venue.pricingMode === 'free') {
    const freeLabel = lang === 'en' ? 'Free (0 zł)' : 'Bezpłatnie';
    return {
      perPersonPln: 0,
      totalPln: 0,
      savedByCardsPln: 0,
      displayLabel: freeLabel,
      baseDisplayLabel: freeLabel,
      cardBenefitApplied: false,
      cardStatusBadge: lang === 'en' ? 'Public access · no fee' : 'Ogólnodostępny · bez rezerwacji',
      cardRuleDetail: lang === 'en' ? 'No card needed · Public municipal space' : 'Bez karty benefitowej · teren miejski',
      cardAccepted: true,
      priceVerified: true,
      showGroupTotal: false,
      withCardPerPersonPln: 0,
      withoutCardPerPersonPln: 0
    };
  }

  const activeCard = squad.activeCard;
  const accepted = isVenueCardAccepted(venue, activeCard);
  const effectiveCards = activeCard === 'none' || !accepted ? 0 : Math.min(players, squad.sportCards);

  if (venue.priceVerified === false) {
    let cardStatusBadge: string | undefined;
    let cardRuleDetail: string | undefined;

    if (activeCard !== 'none') {
      if (!accepted) {
        cardStatusBadge = lang === 'en' ? 'Card not accepted' : 'Karta nieobsługiwana';
        cardRuleDetail =
          lang === 'en'
            ? 'Check standard rate on venue website'
            : 'Sprawdź cennik bezpośrednio na stronie obiektu';
      } else if (venue.pricingMode === 'person') {
        cardStatusBadge = lang === 'en' ? 'Accepted (0 zł base entry)' : 'Honoruje kartę (wejście 0 zł)';
        cardRuleDetail =
          lang === 'en'
            ? 'Included with card · non-card rate per venue tariff'
            : 'Wejście w cenie karty · bez karty wg cennika obiektu';
      } else {
        cardStatusBadge =
          lang === 'en' ? 'Card discount per venue tariff' : 'Zniżka karty wg cennika obiektu';
        cardRuleDetail =
          lang === 'en'
            ? 'Check exact hall/court fee on venue booking page'
            : 'Sprawdź dokładną stawkę hali/kortu w cenniku obiektu';
      }
    }

    const freeWithCard = effectiveCards > 0 && accepted && venue.pricingMode === 'person';
    const ratesLabel = lang === 'en' ? 'See rates' : 'Wg cennika';

    return {
      perPersonPln: 0,
      totalPln: 0,
      savedByCardsPln: 0,
      displayLabel: freeWithCard
        ? lang === 'en'
          ? '0 zł w/ card'
          : '0 zł z kartą'
        : ratesLabel,
      baseDisplayLabel: ratesLabel,
      cardDisplayLabel: freeWithCard ? '0 zł' : undefined,
      cardBenefitApplied: freeWithCard,
      cardStatusBadge,
      cardRuleDetail,
      cardAccepted: accepted,
      priceVerified: false,
      showGroupTotal: false,
      withCardPerPersonPln: 0,
      withoutCardPerPersonPln: 0
    };
  }

  let discountPerCard = venue.multisportDiscountPln;
  if (activeCard !== 'none' && accepted && discountPerCard === 0 && venue.pricingMode === 'person') {
    discountPerCard = venue.basePricePln;
  }
  if (activeCard === 'pzu_sport' && venue.sports.includes('rakiety') && venue.pricingMode === 'court') {
    discountPerCard = Math.max(discountPerCard, 15);
  }

  if (venue.pricingMode === 'person') {
    const cardEntryCost = Math.max(0, venue.basePricePln - discountPerCard);
    const totalPln = (players - effectiveCards) * venue.basePricePln + effectiveCards * cardEntryCost;
    const savedByCardsPln = players * venue.basePricePln - totalPln;
    const cardBenefitApplied = effectiveCards > 0 && cardEntryCost < venue.basePricePln;
    const perPersonPln = cardBenefitApplied ? cardEntryCost : venue.basePricePln;

    let cardStatusBadge: string | undefined;
    let cardRuleDetail: string | undefined;

    if (activeCard !== 'none') {
      if (!accepted) {
        cardStatusBadge = lang === 'en' ? 'Card not accepted' : 'Karta nieobsługiwana';
        cardRuleDetail =
          lang === 'en'
            ? `Standard entry: ${venue.basePricePln} zł`
            : `Wejście regularne ${venue.basePricePln} zł (brak zniżki dla wybranej karty)`;
      } else if (cardEntryCost === 0) {
        cardStatusBadge =
          activeCard === 'multisport_plus'
            ? lang === 'en'
              ? 'Included (multiple entries/day)'
              : 'W cenie karty (wiele wejść)'
            : lang === 'en'
            ? 'Included (1 entry/day)'
            : 'W cenie karty (1 wejście/dzień)';
        cardRuleDetail =
          lang === 'en'
            ? `Standard entry without card: ${venue.basePricePln} zł · 0 zł with active card`
            : `Cena wyjściowa: ${venue.basePricePln} zł · Z aktywną kartą: 0 zł`;
      } else {
        cardStatusBadge =
          lang === 'en'
            ? `Card subsidy -${discountPerCard} zł`
            : `Zniżka z kartą -${discountPerCard} zł`;
        cardRuleDetail =
          lang === 'en'
            ? `Standard entry: ${venue.basePricePln} zł · With card: ${cardEntryCost} zł`
            : `Cena wyjściowa: ${venue.basePricePln} zł · Dopłata z kartą: ${cardEntryCost} zł`;
      }
    }

    return {
      perPersonPln,
      totalPln,
      savedByCardsPln,
      displayLabel:
        cardBenefitApplied
          ? cardEntryCost === 0
            ? lang === 'en'
              ? '0 zł w/ card'
              : '0 zł z kartą'
            : lang === 'en'
            ? `${cardEntryCost} zł w/ card`
            : `${cardEntryCost} zł z kartą`
          : `${venue.basePricePln} zł`,
      baseDisplayLabel: `${venue.basePricePln} zł`,
      cardDisplayLabel: cardBenefitApplied ? `${cardEntryCost} zł` : undefined,
      cardBenefitApplied,
      cardStatusBadge,
      cardRuleDetail,
      cardAccepted: accepted,
      priceVerified: true,
      showGroupTotal: false,
      withCardPerPersonPln: accepted ? cardEntryCost : venue.basePricePln,
      withoutCardPerPersonPln: venue.basePricePln
    };
  }

  // Court / Hall pricing
  const savedByCardsPln = effectiveCards * discountPerCard;
  const totalPln = Math.max(0, venue.basePricePln - savedByCardsPln);
  const perPersonPln = Math.round(totalPln / players);
  const rawPerPerson = Math.round(venue.basePricePln / players);
  const exactBasePerPerson = venue.basePricePln / players;
  const withCardPerPerson =
    accepted && discountPerCard > 0 ? Math.max(0, Math.round(exactBasePerPerson - discountPerCard)) : rawPerPerson;
  const cardBenefitApplied = accepted && discountPerCard > 0 && effectiveCards > 0;

  let cardStatusBadge: string | undefined;
  let cardRuleDetail: string | undefined;

  if (activeCard !== 'none') {
    if (!accepted || discountPerCard === 0) {
      cardStatusBadge =
        venue.categoryType === 'school_osir'
          ? lang === 'en'
            ? 'Flat hall tariff (no card discount)'
            : 'Stała stawka hali (bez zniżek kart)'
          : lang === 'en'
          ? 'Card not accepted'
          : 'Nie honoruje wybranej karty';
      cardRuleDetail =
        lang === 'en'
          ? `Split ${venue.basePricePln} zł equally (${rawPerPerson} zł/pp)`
          : `Koszt dzielony równo (${venue.basePricePln} zł / ${players} os.)`;
    } else {
      cardStatusBadge =
        lang === 'en'
          ? `-${discountPerCard} zł/card · total ${totalPln} zł (-${savedByCardsPln} zł)`
          : `-${discountPerCard} zł/karta · po rabacie ${totalPln} zł (-${savedByCardsPln} zł)`;
      cardRuleDetail =
        lang === 'en'
          ? `Per person: ${withCardPerPerson} zł (w/ card) · ${rawPerPerson} zł (no card) · avg ${perPersonPln} zł`
          : `Rozliczenie: ${withCardPerPerson} zł (z kartą) · ${rawPerPerson} zł (bez karty) · śr. ${perPersonPln} zł`;
    }
  }

  return {
    perPersonPln,
    totalPln,
    savedByCardsPln,
    displayLabel: `${perPersonPln} zł / ${lang === 'en' ? 'pp' : 'os.'}`,
    baseDisplayLabel: `${rawPerPerson} zł / ${lang === 'en' ? 'pp' : 'os.'}`,
    baseTotalPln: venue.basePricePln,
    cardDisplayLabel: cardBenefitApplied
      ? `${lang === 'en' ? 'avg ' : 'śr. '}${perPersonPln} zł / ${lang === 'en' ? 'pp' : 'os.'}`
      : undefined,
    cardBenefitApplied,
    cardStatusBadge,
    cardRuleDetail,
    cardAccepted: accepted && discountPerCard > 0,
    priceVerified: true,
    showGroupTotal: true,
    withCardPerPersonPln: withCardPerPerson,
    withoutCardPerPersonPln: rawPerPerson
  };
}

export function isEnglishFriendlyVenue(venue: Venue): boolean {
  if (venue.englishFriendly !== undefined) return venue.englishFriendly;
  if (venue.city && venue.city !== 'Warszawa') {
    return venue.categoryType === 'online';
  }
  const n = venue.name.toLowerCase();
  return (
    venue.categoryType === 'online' ||
    venue.sports.includes('padel') ||
    venue.sports.includes('wspinaczka') ||
    n.includes('cityfit') ||
    n.includes('zdrofit') ||
    n.includes('voyaform') ||
    n.includes('pilates') ||
    n.includes('gorila')
  );
}

export function hasEquipmentRental(venue: Venue): boolean {
  if (venue.equipmentRental !== undefined) return venue.equipmentRental;
  const txt = `${venue.surface} ${venue.equipmentNote} ${venue.shelterBadge}`.toLowerCase();
  return (
    venue.sports.includes('padel') ||
    venue.sports.includes('rakiety') ||
    venue.sports.includes('wspinaczka') ||
    venue.sports.includes('sezon') ||
    txt.includes('wypożyczalnia') ||
    txt.includes('babolat') ||
    txt.includes('worki')
  );
}
