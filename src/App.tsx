import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Calendar, Users, CreditCard } from 'lucide-react';
import type {
  LangCode,
  PlayDateFilter,
  SportId,
  SquadSettings,
  UserLocation,
  Venue
} from './core/types';
import { WARSAW_VENUES } from './core/venuesData';
import { fetchLiveOsmVenuesNear } from './core/liveOsmLoader';
import { PRESET_STREETS, calculateTravel } from './core/geoEngine';
import { TOP_20_POLAND_CITIES, cityToUserLocation } from './core/polandTop20Cities';
import {
  evaluateCardPricing,
  hasEquipmentRental,
  isEnglishFriendlyVenue,
  isVenueCardAccepted
} from './core/cardValidator';
import { BENEFIT_CARD_META, UI_TEXT } from './core/i18n';
import {
  TIME_OF_DAY_OPTIONS,
  evaluateVenueAvailability,
  formatFullDayName,
  getDefaultTodayPlayDate
} from './core/scheduleEngine';
import { trackEvent } from './core/analytics';
import { parseStoredCustomVenues, sanitizeHttpUrl } from './core/security';
import { getSeoMetaForSelection } from './core/seoData';
import { TopOmnibar } from './components/TopOmnibar';
import { SpatialMap3D } from './components/SpatialMap3D';
import { VenueFeedList } from './components/VenueFeedAndSheet';
import { ErrorBoundary } from './components/ErrorBoundary';

const SubmitVenueModal = lazy(() =>
  import('./components/SubmitVenueModal').then((m) => ({ default: m.SubmitVenueModal }))
);

const CUSTOM_VENUES_STORAGE_KEY = 'movetoday_custom_venues_v1';
const LEGACY_CUSTOM_VENUES_KEYS = ['spoceni_custom_venues_v1', 'gdziegramy_custom_venues_v1'];

const VALID_SPORT_IDS = new Set<SportId>([
  'all',
  'kosz',
  'padel',
  'pilka',
  'siatka',
  'rakiety',
  'walki',
  'fitness',
  'joga',
  'wspinaczka',
  'basen',
  'kalistenika',
  'sezon'
]);

function normCityToken(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .trim();
}

function readInitialQueryParams(): {
  lang: LangCode;
  sport: SportId;
  origin: UserLocation;
  publicOnly: boolean;
} {
  if (typeof window === 'undefined') {
    return { lang: 'pl', sport: 'padel', origin: PRESET_STREETS[1], publicOnly: false };
  }
  const params = new URLSearchParams(window.location.search);
  const langParam = params.get('lang') === 'en' ? 'en' : 'pl';
  const rawCity = params.get('city') || params.get('miasto') || '';
  const rawSport = (params.get('sport') || '').toLowerCase() as SportId;
  const sport: SportId = VALID_SPORT_IDS.has(rawSport)
    ? rawSport
    : rawCity
    ? 'all'
    : 'padel';
  const publicOnly = params.get('public') === '1' || params.get('publiczne') === '1';

  let origin = PRESET_STREETS[1];
  if (rawCity) {
    const targetNorm = normCityToken(rawCity);
    const matched = TOP_20_POLAND_CITIES.find((c) => normCityToken(c.name) === targetNorm);
    if (matched) {
      origin = cityToUserLocation(matched, langParam);
    }
  }
  return { lang: langParam, sport, origin, publicOnly };
}

export const App: React.FC = () => {
  const initialQuery = useMemo(() => readInitialQueryParams(), []);
  const [lang, setLang] = useState<LangCode>(initialQuery.lang);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeSport, setActiveSport] = useState<SportId>(initialQuery.sport);
  const [userOrigin, setUserOrigin] = useState<UserLocation>(initialQuery.origin);
  const [playDate, setPlayDate] = useState<PlayDateFilter>(() => getDefaultTodayPlayDate());
  const [squad, setSquad] = useState<SquadSettings>({
    players: 6,
    sportCards: 3,
    activeCard: 'multisport_plus',
    onlyCardAccepted: false,
    winterIndoorOnly: initialQuery.publicOnly || initialQuery.sport === 'kalistenika' ? false : true,
    maxRadiusKm: null,
    sosOnly: false,
    equipmentRentalOnly: false,
    englishFriendlyOnly: false,
    publicFreeOnly: initialQuery.publicOnly
  });
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);

  // Start with no pre-opened card so map and feed open 100% clean & unobstructed
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [hoveredVenueId, setHoveredVenueId] = useState<string | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [panTrigger, setPanTrigger] = useState(0);
  const [sportOverviewTrigger, setSportOverviewTrigger] = useState(0);
  const [bakedTop20Venues, setBakedTop20Venues] = useState<Venue[]>([]);
  const [liveOsmVenues, setLiveOsmVenues] = useState<Venue[]>([]);
  const [customVenues, setCustomVenues] = useState<Venue[]>(() => {
    try {
      const raw =
        localStorage.getItem(CUSTOM_VENUES_STORAGE_KEY) ||
        LEGACY_CUSTOM_VENUES_KEYS.map((k) => localStorage.getItem(k)).find(Boolean) ||
        null;
      return parseStoredCustomVenues(raw);
    } catch {
      return [];
    }
  });
  const [fullScreenMap, setFullScreenMap] = useState(false);
  const [map3dUnavailable, setMap3dUnavailable] = useState(false);
  const [mapCollapsed, setMapCollapsed] = useState(false);

  const [bookingModal, setBookingModal] = useState<{ venue: Venue; slot?: string } | null>(null);
  const [submitModal, setSubmitModal] = useState<{ targetVenue?: Venue } | null>(null);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const inquiryRef = useRef<HTMLTextAreaElement | null>(null);

  const t = UI_TEXT[lang];

  useEffect(() => {
    trackEvent('app_view', {
      lang: initialQuery.lang,
      sport: initialQuery.sport,
      city: initialQuery.origin.cityName || 'Warszawa',
      publicFreeOnly: initialQuery.publicOnly
    });
  }, [initialQuery]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-sport', activeSport);
  }, [activeSport]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isDefaultLanding =
      activeSport === 'padel' &&
      (!userOrigin.cityName || userOrigin.cityName === 'Warszawa') &&
      userOrigin.source !== 'city' &&
      !squad.publicFreeOnly &&
      lang === 'pl';
    const seo = getSeoMetaForSelection(
      userOrigin.cityName,
      activeSport,
      lang,
      Boolean(squad.publicFreeOnly)
    );
    document.title = isDefaultLanding
      ? 'MoveToday.pl — Przestrzenna Mapa 3D Obiektów Sportowych w Polsce'
      : seo.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', seo.description);
    const canonEl = document.querySelector('link[rel="canonical"]');
    if (canonEl) {
      canonEl.setAttribute('href', isDefaultLanding ? 'https://movetoday.pl/' : seo.canonicalUrl);
    }
  }, [userOrigin.cityName, userOrigin.source, activeSport, lang, squad.publicFreeOnly]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (userOrigin.cityName && userOrigin.cityName !== 'Warszawa') {
      params.set('city', userOrigin.cityName);
    } else if (userOrigin.source === 'city' && userOrigin.cityName === 'Warszawa') {
      params.set('city', 'Warszawa');
    }
    if (activeSport !== 'padel') params.set('sport', activeSport);
    if (squad.publicFreeOnly) params.set('public', '1');
    if (lang === 'en') params.set('lang', 'en');
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    try {
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // Ignore sandbox history restrictions
    }
  }, [userOrigin.cityName, userOrigin.source, activeSport, squad.publicFreeOnly, lang]);

  // Load instant offline Geofabrik OSM database (1,712 verified venues across Top 20 Polish cities)
  useEffect(() => {
    let active = true;
    import('./core/polandBakedVenues')
      .then((mod) => {
        if (active) setBakedTop20Venues(mod.loadBakedTop20Venues(WARSAW_VENUES));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Only query live external Overpass when user searches a location outside Top 20 cities & Warsaw presets
  useEffect(() => {
    if (userOrigin.cityName || userOrigin.source === 'preset') {
      setLiveOsmVenues([]);
      return;
    }
    let cancelled = false;
    fetchLiveOsmVenuesNear(userOrigin.lat, userOrigin.lng, activeSport, [
      ...WARSAW_VENUES,
      ...bakedTop20Venues
    ])
      .then((res) => {
        if (!cancelled) setLiveOsmVenues(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userOrigin.lat, userOrigin.lng, userOrigin.cityName, userOrigin.source, activeSport, bakedTop20Venues]);

  const handleSelectSport = (id: SportId) => {
    trackEvent('sport_select', { sport: id });
    setActiveSport(id);
    setSelectedVenueId(null);
    if (id === 'kalistenika') {
      setSquad((s) => ({ ...s, winterIndoorOnly: false }));
    }
    setSportOverviewTrigger((n) => n + 1);
  };

  const handleSaveCustomVenue = (venue: Venue) => {
    const isClaim = customVenues.every((p) => p.id !== venue.id) && allCombinedVenues.some((v) => v.id === venue.id);
    trackEvent(isClaim ? 'venue_claim' : 'venue_submit', {
      sport: venue.sports[0],
      city: venue.city
    });
    setCustomVenues((prev) => {
      const next = [venue, ...prev.filter((p) => p.id !== venue.id)];
      try {
        localStorage.setItem(CUSTOM_VENUES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota
      }
      return next;
    });
    setSelectedVenueId(venue.id);
    setPanTrigger((n) => n + 1);
  };

  const handleDeleteCustomVenue = (id: string) => {
    setCustomVenues((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem(CUSTOM_VENUES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota
      }
      return next;
    });
    if (selectedVenueId === id) {
      setSelectedVenueId(null);
    }
  };

  const allCombinedVenues = useMemo(() => {
    const overriddenIds = new Set(customVenues.map((c) => c.id));
    return [
      ...customVenues,
      ...WARSAW_VENUES.filter((v) => !overriddenIds.has(v.id)),
      ...bakedTop20Venues.filter((v) => !overriddenIds.has(v.id)),
      ...liveOsmVenues.filter((v) => !overriddenIds.has(v.id))
    ];
  }, [customVenues, bakedTop20Venues, liveOsmVenues]);

  // Metro cap keeps regional views crisp (<= 35 km shows active metro cluster & neighbors like Trójmiasto/GZM)
  const effectiveMaxKm = squad.maxRadiusKm ?? 35;

  const hiddenOutdoorCount = useMemo(() => {
    if (!squad.winterIndoorOnly) return 0;
    return allCombinedVenues.filter((v) => {
      if (activeSport !== 'all' && !v.sports.includes(activeSport)) return false;
      if (calculateTravel(userOrigin, v).distanceKm > effectiveMaxKm) return false;
      return !v.indoor;
    }).length;
  }, [allCombinedVenues, activeSport, squad.winterIndoorOnly, effectiveMaxKm, userOrigin]);

  const hiddenByCardCount = useMemo(() => {
    if (!squad.onlyCardAccepted || squad.activeCard === 'none') return 0;
    return allCombinedVenues.filter((v) => {
      if (activeSport !== 'all' && !v.sports.includes(activeSport)) return false;
      if (squad.winterIndoorOnly && !v.indoor) return false;
      if (squad.publicFreeOnly && v.pricingMode !== 'free' && v.categoryType !== 'public_free') return false;
      if (calculateTravel(userOrigin, v).distanceKm > effectiveMaxKm) return false;
      if (playDate.onlyOpen && !evaluateVenueAvailability(v, playDate, lang).isOpen) return false;
      if (squad.equipmentRentalOnly && !hasEquipmentRental(v)) return false;
      if (squad.englishFriendlyOnly && !isEnglishFriendlyVenue(v)) return false;
      return !isVenueCardAccepted(v, squad.activeCard);
    }).length;
  }, [allCombinedVenues, activeSport, squad, effectiveMaxKm, userOrigin, playDate, lang]);

  const filteredVenues = useMemo(() => {
    return allCombinedVenues
      .filter((v) => {
        if (activeSport !== 'all' && !v.sports.includes(activeSport)) return false;
        if (squad.winterIndoorOnly && !v.indoor) return false;
        if (squad.publicFreeOnly && v.pricingMode !== 'free' && v.categoryType !== 'public_free') return false;
        if (calculateTravel(userOrigin, v).distanceKm > effectiveMaxKm) return false;
        if (playDate.onlyOpen && !evaluateVenueAvailability(v, playDate, lang).isOpen) return false;
        if (
          squad.onlyCardAccepted &&
          squad.activeCard !== 'none' &&
          !isVenueCardAccepted(v, squad.activeCard)
        ) {
          return false;
        }
        if (squad.equipmentRentalOnly && !hasEquipmentRental(v)) return false;
        if (squad.englishFriendlyOnly && !isEnglishFriendlyVenue(v)) return false;
        return true;
      })
      .sort((a, b) => {
        const aOpen = evaluateVenueAvailability(a, playDate, lang).isOpen ? 0 : 1;
        const bOpen = evaluateVenueAvailability(b, playDate, lang).isOpen ? 0 : 1;
        if (aOpen !== bOpen) return aOpen - bOpen;

        if (activeSport !== 'all') {
          const aPrimary = a.sports[0] === activeSport ? 0 : 1;
          const bPrimary = b.sports[0] === activeSport ? 0 : 1;
          if (aPrimary !== bPrimary) return aPrimary - bPrimary;
        }

        const da = calculateTravel(userOrigin, a).distanceKm;
        const db = calculateTravel(userOrigin, b).distanceKm;
        if (Math.abs(da - db) > 0.15) return da - db;

        const aVerified = a.priceVerified !== false ? 0 : 1;
        const bVerified = b.priceVerified !== false ? 0 : 1;
        if (aVerified !== bVerified) return aVerified - bVerified;

        const aOsm = a.id.startsWith('osm-') ? 1 : 0;
        const bOsm = b.id.startsWith('osm-') ? 1 : 0;
        return aOsm - bOsm;
      });
  }, [allCombinedVenues, activeSport, squad, effectiveMaxKm, userOrigin, playDate, lang]);

  const selectedVenue = useMemo(
    () => (selectedVenueId ? filteredVenues.find((v) => v.id === selectedVenueId) || null : null),
    [filteredVenues, selectedVenueId]
  );

  const handleSelectVenueFromFeed = (id: string | null) => {
    setSelectedVenueId(id);
    if (id) {
      setPanTrigger((n) => n + 1);
      const target = filteredVenues.find((v) => v.id === id);
      trackEvent('venue_select', {
        venueId: id,
        sport: target?.sports[0] || activeSport,
        isPublicFree: target?.pricingMode === 'free' || target?.categoryType === 'public_free'
      });
    }
  };

  const trigger3DComplexZoom = (id: string) => {
    setSelectedVenueId(id);
    setFocusTrigger((n) => n + 1);
  };

  const timeOpt = TIME_OF_DAY_OPTIONS.find((opt) => opt.id === playDate.timeOfDay);
  const periodLabel =
    lang === 'en'
      ? timeOpt?.rangeLabelEn || 'Afternoon'
      : timeOpt?.rangeLabel || 'Popołudnie';

  const modalPrice = bookingModal ? evaluateCardPricing(bookingModal.venue, squad, lang) : null;
  const activeCardLabel =
    lang === 'en'
      ? BENEFIT_CARD_META[squad.activeCard].shortEn
      : BENEFIT_CARD_META[squad.activeCard].shortPl;

  const buildInquiryText = (venue: Venue, slot?: string) => {
    const dayPl = formatFullDayName(playDate.dateIso, 'pl');
    const slotPl = slot ? `ok. godz. ${slot}` : timeOpt?.rangeLabel || 'Popołudnie';
    const plLine = `Dzień dobry, czy w obiekcie ${venue.name} jest wolny termin (${dayPl}, ${slotPl}) dla ${squad.players} os.?${
      squad.activeCard !== 'none' && squad.sportCards > 0
        ? ` (${squad.sportCards} os. z kartą ${BENEFIT_CARD_META[squad.activeCard].shortPl})`
        : ''
    }`;
    if (lang === 'en') {
      return `${plLine}\n---\nEN: Hi! Do you have availability on ${formatFullDayName(
        playDate.dateIso,
        'en'
      )} (${slot || timeOpt?.rangeLabelEn}) for ${squad.players} people?`;
    }
    return plLine;
  };

  return (
    <div className="app-root">
      <TopOmnibar
        lang={lang}
        onChangeLang={setLang}
        activeSport={activeSport}
        onSelectSport={handleSelectSport}
        userOrigin={userOrigin}
        onChangeOrigin={(loc) => {
          trackEvent('city_switch', { city: loc.cityName || loc.source });
          setSelectedVenueId(null);
          setUserOrigin(loc);
          if (activeSport !== 'all') {
            const hasMatches = allCombinedVenues.some(
              (v) => v.sports.includes(activeSport) && calculateTravel(loc, v).distanceKm <= effectiveMaxKm
            );
            if (!hasMatches) {
              setActiveSport('all');
            }
          }
        }}
        playDate={playDate}
        onChangePlayDate={setPlayDate}
        squad={squad}
        onChangeSquad={(s) => {
          const next = s.winterIndoorOnly ? { ...s, publicFreeOnly: false } : s;
          trackEvent('filter_change', {
            activeCard: next.activeCard,
            onlyCardAccepted: next.onlyCardAccepted,
            publicFreeOnly: next.publicFreeOnly,
            winterIndoorOnly: next.winterIndoorOnly
          });
          setSquad(next);
        }}
        theme={theme}
        onToggleTheme={() => setTheme((cur) => (cur === 'light' ? 'dark' : 'light'))}
        onOpenAddVenue={() => setSubmitModal({})}
      />

      <main className={`spatial-stage ${fullScreenMap ? 'fullscreen-map' : ''} ${mapCollapsed ? 'map-collapsed' : ''}`}>
        {!fullScreenMap && (
          <VenueFeedList
            lang={lang}
            activeSport={activeSport}
            venues={filteredVenues}
            selectedVenueId={selectedVenueId}
            userOrigin={userOrigin}
            playDate={playDate}
            squad={squad}
            hiddenOutdoorCount={hiddenOutdoorCount}
            hiddenByCardCount={hiddenByCardCount}
            map3dUnavailable={map3dUnavailable}
            mapCollapsed={mapCollapsed}
            onShowMap={() => setMapCollapsed(false)}
            onShowAllSports={() => handleSelectSport('all')}
            onShowOutdoor={() => setSquad((s) => ({ ...s, winterIndoorOnly: false }))}
            onResetCardFilter={() => setSquad((s) => ({ ...s, onlyCardAccepted: false }))}
            onSelectVenue={handleSelectVenueFromFeed}
            onHoverVenue={setHoveredVenueId}
            onZoom3DComplex={trigger3DComplexZoom}
            onOpenBookingModal={(venue, slot) => {
              trackEvent('booking_modal_open', {
                venueId: venue.id,
                sport: venue.sports[0]
              });
              setBookingModal({ venue, slot });
            }}
            onOpenSubmitModal={(venue) => setSubmitModal({ targetVenue: venue })}
            onDeleteCustomVenue={handleDeleteCustomVenue}
            onOpenPrivacyModal={() => setPrivacyModalOpen(true)}
          />
        )}

        {!mapCollapsed && (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <ErrorBoundary scope="map">
              <SpatialMap3D
                lang={lang}
                venues={filteredVenues}
                selectedVenue={selectedVenue}
                hoveredVenueId={hoveredVenueId}
                userOrigin={userOrigin}
                playDate={playDate}
                squad={squad}
                theme={theme}
                focusTrigger={focusTrigger}
                panTrigger={panTrigger}
                sportOverviewTrigger={sportOverviewTrigger}
                fullScreenMap={fullScreenMap}
                onToggleFullScreenMap={() => setFullScreenMap((f) => !f)}
                onSelectVenue={(id) => {
                  if (fullScreenMap) setFullScreenMap(false);
                  setSelectedVenueId(id);
                  if (id) {
                    const target = filteredVenues.find((v) => v.id === id);
                    trackEvent('venue_select', {
                      venueId: id,
                      sport: target?.sports[0] || activeSport,
                      isPublicFree: target?.pricingMode === 'free' || target?.categoryType === 'public_free'
                    });
                  }
                }}
                onChangeRadius={(km) => setSquad((s) => ({ ...s, maxRadiusKm: km }))}
                onTogglePublicFree={() =>
                  setSquad((s) => {
                    const next = !s.publicFreeOnly;
                    trackEvent('filter_change', { publicFreeOnly: next });
                    return {
                      ...s,
                      publicFreeOnly: next,
                      winterIndoorOnly: next ? false : s.winterIndoorOnly
                    };
                  })
                }
                onMapAvailabilityChange={setMap3dUnavailable}
                onCollapseMap={() => setMapCollapsed(true)}
              />
            </ErrorBoundary>
          </div>
        )}
      </main>

      {bookingModal && modalPrice && (
        <div className="modal-backdrop" onClick={() => setBookingModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {t.modalEyebrow}
            </div>
            <h3 style={{ margin: '4px 0 6px', fontSize: 18 }}>{bookingModal.venue.name}</h3>
            <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginBottom: 14 }}>
              {bookingModal.venue.address} · Tel: <strong>{bookingModal.venue.phone || '—'}</strong>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--line-soft)',
                fontSize: 12.5,
                marginBottom: 12,
                display: 'grid',
                gap: 7
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Calendar size={14} style={{ color: 'var(--accent)' }} />
                <span>
                  {t.chosenDay}: <strong>{formatFullDayName(playDate.dateIso, lang)}</strong> ·{' '}
                  <strong>
                    {bookingModal.slot
                      ? /^[0-9]/.test(bookingModal.slot) && lang !== 'en'
                        ? `godz. ${bookingModal.slot}`
                        : bookingModal.slot
                      : periodLabel}
                  </strong>
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Users size={14} style={{ color: 'var(--ink-secondary)' }} />
                <span>
                  {t.squadSummary}: <strong>{squad.players}</strong>{' '}
                  {squad.activeCard !== 'none' ? `(${squad.sportCards}× ${activeCardLabel})` : ''} →{' '}
                  {modalPrice.showGroupTotal && modalPrice.baseTotalPln ? (
                    <>
                      <strong>{modalPrice.totalPln} zł {t.totalPrice}</strong>
                      {modalPrice.cardBenefitApplied && modalPrice.savedByCardsPln > 0 ? (
                        <>
                          {' '}
                          <span style={{ color: 'var(--ink-muted)' }}>
                            ({lang === 'en' ? `was ${modalPrice.baseTotalPln} zł` : `przed rabatem ${modalPrice.baseTotalPln} zł`})
                          </span>
                        </>
                      ) : null}
                      {modalPrice.cardBenefitApplied && modalPrice.cardDisplayLabel ? (
                        <>
                          {' '}
                          · <strong style={{ color: '#15803d' }}>{modalPrice.cardDisplayLabel}</strong>
                        </>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <strong>{modalPrice.baseDisplayLabel}</strong>
                      {modalPrice.cardBenefitApplied && modalPrice.cardDisplayLabel ? (
                        <>
                          {' '}
                          · <strong style={{ color: '#15803d' }}>{modalPrice.cardDisplayLabel} ({lang === 'en' ? 'w/ card' : 'z kartą'})</strong>
                        </>
                      ) : null}
                    </>
                  )}
                </span>
              </div>
              {modalPrice.cardStatusBadge && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12 }}>
                  <CreditCard size={14} style={{ color: modalPrice.cardAccepted ? '#15803d' : 'var(--ink-muted)' }} />
                  <span>{modalPrice.cardStatusBadge}</span>
                </div>
              )}
            </div>

            {/* Mixed Group BLIK Split Preview (With Card vs Without Card) */}
            {squad.activeCard !== 'none' &&
              bookingModal.venue.pricingMode !== 'free' &&
              modalPrice.priceVerified !== false && (
              <div className="split-cost-grid">
                <div className="split-cost-box is-card">
                  <span>{t.costWithCard} ({squad.sportCards})</span>
                  <strong className="mono">{modalPrice.withCardPerPersonPln} zł / {lang === 'en' ? 'pp' : 'os.'}</strong>
                </div>
                <div className="split-cost-box">
                  <span>{t.costWithoutCard} ({Math.max(0, squad.players - squad.sportCards)})</span>
                  <strong className="mono">{modalPrice.withoutCardPerPersonPln} zł / {lang === 'en' ? 'pp' : 'os.'}</strong>
                </div>
              </div>
            )}

            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
              {t.messageLabel}
            </label>
            <textarea
              ref={inquiryRef}
              key={`${bookingModal.venue.id}-${lang}-${bookingModal.slot || ''}-${squad.players}-${squad.activeCard}`}
              defaultValue={buildInquiryText(bookingModal.venue, bookingModal.slot)}
              style={{
                width: '100%',
                height: lang === 'en' ? 92 : 76,
                borderRadius: 10,
                border: '1px solid var(--line-strong)',
                background: 'var(--bg-canvas)',
                color: 'var(--ink-primary)',
                padding: 10,
                fontFamily: 'inherit',
                fontSize: 12.5
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 14 }}>
              {(() => {
                const safeBookingUrl = sanitizeHttpUrl(bookingModal.venue.officialUrl);
                return safeBookingUrl && !safeBookingUrl.includes('openstreetmap.org') ? (
                  <a
                    href={safeBookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent('outbound_website_click', {
                        venueId: bookingModal.venue.id,
                        sport: bookingModal.venue.sports[0]
                      })
                    }
                    className="pill-btn"
                    style={{ textDecoration: 'none' }}
                  >
                    <ExternalLink size={13} /> {t.visitWebsite}
                  </a>
                ) : (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${bookingModal.venue.name} ${bookingModal.venue.address}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      trackEvent('outbound_maps_click', {
                        venueId: bookingModal.venue.id,
                        sport: bookingModal.venue.sports[0]
                      })
                    }
                    className="pill-btn"
                    style={{ textDecoration: 'none' }}
                  >
                    <ExternalLink size={13} /> {t.googlePhotosBtn}
                  </a>
                );
              })()}
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="pill-btn" onClick={() => setBookingModal(null)}>
                  {t.close}
                </button>
                <button
                  type="button"
                  className="pill-btn accent"
                  onClick={() => {
                    if (inquiryRef.current && navigator.clipboard) {
                      navigator.clipboard.writeText(inquiryRef.current.value).catch(() => {});
                    }
                    trackEvent('booking_inquiry_copy', {
                      venueId: bookingModal.venue.id,
                      sport: bookingModal.venue.sports[0]
                    });
                    setCopiedFeedback(true);
                    setTimeout(() => {
                      setCopiedFeedback(false);
                      setBookingModal(null);
                    }, 800);
                  }}
                >
                  {copiedFeedback ? t.copied : t.copyMessage}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {submitModal && (
        <Suspense fallback={null}>
          <SubmitVenueModal
            lang={lang}
            userOrigin={userOrigin}
            activeSport={activeSport}
            targetVenue={submitModal.targetVenue}
            onClose={() => setSubmitModal(null)}
            onAddOrUpdateVenue={handleSaveCustomVenue}
          />
        </Suspense>
      )}

      {privacyModalOpen && (
        <div className="modal-backdrop" onClick={() => setPrivacyModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {lang === 'en' ? 'Privacy & Data Sources' : 'Prywatność, RODO i Źródła Danych'}
            </div>
            <h3 style={{ margin: '6px 0 10px', fontSize: 18 }}>
              {lang === 'en' ? 'How MoveToday.pl works' : 'Jak działają dane na MoveToday.pl'}
            </h3>
            <div style={{ fontSize: 13, color: 'var(--ink-secondary)', display: 'grid', gap: 10, lineHeight: 1.55 }}>
              <p style={{ margin: 0 }}>
                {lang === 'en'
                  ? '1. Your location & GPS stay strictly in your browser — we do not log or track your coordinates on any backend server, and we use zero cookies (privacy-first Cloudflare analytics measures anonymous visits only).'
                  : '1. Twoja lokalizacja GPS i wpisany adres są przetwarzane wyłącznie lokalnie w Twojej przeglądarce. Nie zapisujemy ich na żadnym serwerze i nie używamy żadnych ciasteczek (analityka ruchu mierzy wyłącznie anonimowe wyświetlenia bez cookies).'}
              </p>
              <p style={{ margin: 0 }}>
                {lang === 'en'
                  ? '2. Map tiles and street search use OpenFreeMap, OpenStreetMap (ODbL), Photon, and Nominatim.'
                  : '2. Podkłady mapowe oraz wyszukiwarka ulic korzystają z OpenFreeMap, OpenStreetMap (licencja ODbL), Photon i Nominatim.'}
              </p>
              <p style={{ margin: 0 }}>
                {lang === 'en'
                  ? '3. Chain entry prices (Zdrofit, CityFit, Well Fitness, Energy Fitness) come from official public rate sheets; venues marked "See rates" link directly to club listings. Public parks & outdoor courts marked in green are free municipal spaces.'
                  : '3. Ceny sieci (np. Zdrofit, CityFit, Well Fitness, Energy Fitness) oraz obiektów katalogowych pochodzą z oficjalnych cenników, a pozostałe obiekty z OSM pokazują „Wg cennika”. Obiekty zielone („Publiczne · 0 zł”) to ogólnodostępne boiska parkowe i siłownie pod chmurką.'}
              </p>
              <p style={{ margin: 0 }}>
                {lang === 'en'
                  ? '4. Venues added via "+ Add venue" are stored locally in your browser (localStorage).'
                  : '4. Obiekty dodane przez „+ Dodaj obiekt” zapisują się lokalnie w pamięci Twojej przeglądarki (localStorage).'}
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14, fontSize: 12 }}>
              <a href="./warszawa/" style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none' }}>
                {lang === 'en' ? 'Cities & Sports Directory' : 'Katalog Miast i Sportów'}
              </a>
              <a href="./o-projekcie/" style={{ color: 'var(--ink-secondary)', fontWeight: 600, textDecoration: 'none' }}>
                {lang === 'en' ? 'About' : 'O projekcie'}
              </a>
              <a href="./dla-obiektow/" style={{ color: 'var(--ink-secondary)', fontWeight: 600, textDecoration: 'none' }}>
                {lang === 'en' ? 'For Venues' : 'Dla obiektów'}
              </a>
              <a href="./polityka-prywatnosci/" style={{ color: 'var(--ink-secondary)', fontWeight: 600, textDecoration: 'none' }}>
                {lang === 'en' ? 'Privacy Policy' : 'Polityka prywatności'}
              </a>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
              <button type="button" className="pill-btn accent" onClick={() => setPrivacyModalOpen(false)}>
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
