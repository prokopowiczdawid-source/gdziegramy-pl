import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  Calendar,
  CreditCard,
  Navigation,
  Snowflake,
  Moon,
  Sun,
  Search,
  Globe
} from 'lucide-react';
import type {
  BenefitCardType,
  LangCode,
  PlayDateFilter,
  SportId,
  SquadSettings,
  UserLocation
} from '../core/types';
import { PRESET_STREETS, searchPolishStreetAutocomplete } from '../core/geoEngine';
import { TOP_20_POLAND_CITIES, cityToUserLocation } from '../core/polandTop20Cities';
import { BENEFIT_CARD_META, SPORT_LABELS_EN, UI_TEXT } from '../core/i18n';
import {
  TIME_OF_DAY_OPTIONS,
  formatSelectedPlayWindow,
  getUpcomingDays
} from '../core/scheduleEngine';
import { SPORT_CATEGORIES } from '../core/venuesData';
import { SportIcon } from './SportIcons';

const CARD_OPTIONS: BenefitCardType[] = [
  'multisport_plus',
  'multisport_classic',
  'medicover',
  'fitprofit',
  'pzu_sport',
  'none'
];

interface Props {
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  activeSport: SportId;
  onSelectSport: (id: SportId) => void;
  userOrigin: UserLocation;
  onChangeOrigin: (loc: UserLocation) => void;
  playDate: PlayDateFilter;
  onChangePlayDate: (next: PlayDateFilter) => void;
  squad: SquadSettings;
  onChangeSquad: (next: SquadSettings) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenAddVenue: () => void;
}

export const TopOmnibar: React.FC<Props> = ({
  lang,
  onChangeLang,
  activeSport,
  onSelectSport,
  userOrigin,
  onChangeOrigin,
  playDate,
  onChangePlayDate,
  squad,
  onChangeSquad,
  theme,
  onToggleTheme,
  onOpenAddVenue
}) => {
  const [openMenu, setOpenMenu] = useState<'street' | 'date' | 'squad' | null>(null);
  const [streetInput, setStreetInput] = useState('');
  const [suggestions, setSuggestions] = useState<UserLocation[]>(PRESET_STREETS);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const t = UI_TEXT[lang];
  const upcomingDays = getUpcomingDays(7, lang);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      const list = await searchPolishStreetAutocomplete(
        streetInput,
        userOrigin.lat,
        userOrigin.lng
      );
      if (active) setSuggestions(list);
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [streetInput, userOrigin.lat, userOrigin.lng]);

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus(
        lang === 'en'
          ? 'Browser GPS unavailable — pick a city or street below.'
          : 'Brak GPS w przeglądarce — wybierz miasto lub ulicę poniżej.'
      );
      return;
    }
    setGpsStatus(lang === 'en' ? 'Locating GPS...' : 'Namierzanie GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsStatus(null);
        onChangeOrigin({
          label: lang === 'en' ? 'My GPS location' : 'Moja lokalizacja GPS',
          streetDetail: `${pos.coords.latitude.toFixed(4)}°N, ${pos.coords.longitude.toFixed(4)}°E`,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: 'gps'
        });
        setOpenMenu(null);
      },
      () => {
        setGpsStatus(null);
        onChangeOrigin({
          label: lang === 'en' ? 'Chmielna 24 (Near me)' : 'ul. Chmielna 24 (Blisko mnie)',
          streetDetail: 'Śródmieście, Warszawa',
          lat: 52.2323,
          lng: 21.0156,
          source: 'gps',
          cityName: 'Warszawa'
        });
        setOpenMenu(null);
      },
      { timeout: 5000 }
    );
  };

  const activeCardMeta = BENEFIT_CARD_META[squad.activeCard];
  const omnibarCardShortMap: Record<BenefitCardType, string> = {
    none: lang === 'en' ? 'No card' : 'Bez karty',
    multisport_plus: 'MS Plus',
    multisport_classic: 'MS Light',
    medicover: 'Medicover',
    fitprofit: 'FitProfit',
    pzu_sport: 'PZU Sport'
  };

  const squadSummaryValue =
    squad.activeCard === 'none'
      ? `${squad.players} ${lang === 'en' ? 'players' : 'os.'}`
      : `${squad.players} ${lang === 'en' ? 'pl' : 'os.'} · ${squad.sportCards}× ${omnibarCardShortMap[squad.activeCard]}`;

  return (
    <header className="nav-header">
      <div className="nav-top-row">
        {/* Clean Brand Mark — adapts motif to active sport */}
        <a href="#top" className="brand-lockup" onClick={(e) => e.preventDefault()}>
          <div className="brand-badge">
            <SportIcon sport={activeSport === 'all' ? 'kosz' : activeSport} size={19} />
          </div>
          <div>
            <h1 className="brand-name">GdzieGramy</h1>
          </div>
        </a>

        {/* Minimalist 3-Segment Omnibar: GDZIE · KIEDY · KARTA & EKIPA */}
        <div className="omnibar-wrap" ref={wrapRef}>
          <div className="omnibar">
            {/* 1. GDZIE */}
            <button
              type="button"
              id="omnibarStreetTrigger"
              className={`omni-seg ${openMenu === 'street' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'street' ? null : 'street')}
            >
              <MapPin size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <span className="omni-label">{t.where}</span>
                <span className="omni-value">{userOrigin.label}</span>
              </div>
            </button>

            <div className="omni-divider" />

            {/* 2. KIEDY (Date & Day Availability) */}
            <button
              type="button"
              id="omnibarDateTrigger"
              className={`omni-seg ${openMenu === 'date' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'date' ? null : 'date')}
            >
              <Calendar size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <span className="omni-label">{t.when}</span>
                <span className="omni-value">{formatSelectedPlayWindow(playDate, lang)}</span>
              </div>
            </button>

            <div className="omni-divider" />

            {/* 3. KARTA & EKIPA */}
            <button
              type="button"
              id="omnibarSquadTrigger"
              className={`omni-seg ${openMenu === 'squad' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'squad' ? null : 'squad')}
            >
              <CreditCard size={16} style={{ color: 'var(--ink-secondary)', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <span className="omni-label">{t.cardAndSquad}</span>
                <span className="omni-value mono">{squadSummaryValue}</span>
              </div>
            </button>
          </div>

          {/* Popover 1: GDZIE (Top 20 Cities + Street Search + GPS) */}
          {openMenu === 'street' && (
            <div className="floating-popover" style={{ left: 0, width: 'min(450px, 95vw)', maxHeight: '78vh', overflowY: 'auto' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--line-strong)',
                  marginBottom: 10
                }}
              >
                <Search size={15} style={{ color: 'var(--ink-muted)', flexShrink: 0 }} />
                <input
                  id="streetAutocompleteInput"
                  type="text"
                  autoFocus
                  value={streetInput}
                  onChange={(e) => setStreetInput(e.target.value)}
                  placeholder={t.streetPlaceholder}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--ink-primary)',
                    fontSize: 13,
                    width: '100%',
                    outline: 'none'
                  }}
                />
              </div>

              <button
                type="button"
                onClick={handleUseBrowserGps}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 11,
                  border: '1px solid var(--court-line)',
                  background: 'var(--accent-tint)',
                  color: 'var(--accent)',
                  fontWeight: 700,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  marginBottom: 12
                }}
              >
                <Navigation size={14} />
                <span>{t.useGps}</span>
              </button>
              {gpsStatus && (
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 8 }}>{gpsStatus}</div>
              )}

              {/* Top 20 Largest Polish Cities Grid */}
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ink-muted)', marginBottom: 6 }}>
                {t.topCitiesTitle}
              </div>
              <div className="top20-cities-grid">
                {TOP_20_POLAND_CITIES.map((city) => {
                  const isCurrentCity =
                    userOrigin.cityName === city.name ||
                    userOrigin.streetDetail.includes(city.name) ||
                    userOrigin.label.startsWith(city.name);
                  return (
                    <button
                      key={city.name}
                      type="button"
                      className={`city-chip-btn ${isCurrentCity ? 'active' : ''}`}
                      onClick={() => {
                        onChangeOrigin(cityToUserLocation(city, lang));
                        setStreetInput('');
                        setOpenMenu(null);
                      }}
                    >
                      <span>{city.name}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ink-muted)', margin: '12px 0 5px' }}>
                {t.streetsTitle}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {suggestions.map((loc, idx) => (
                  <button
                    key={`${loc.label}-${idx}`}
                    type="button"
                    onClick={() => {
                      onChangeOrigin(loc);
                      setOpenMenu(null);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 10,
                      border: 'none',
                      background: userOrigin.label === loc.label ? 'var(--bg-subtle)' : 'transparent',
                      color: 'var(--ink-primary)',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{loc.label}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{loc.streetDetail}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Popover 2: KIEDY (Day-of-Week, Calendar Date & Time-of-Day) */}
          {openMenu === 'date' && (
            <div className="floating-popover" style={{ left: '50%', transform: 'translateX(-50%)', width: 'min(430px, 94vw)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>{t.chooseDay}</span>
                <input
                  type="date"
                  value={playDate.dateIso}
                  onChange={(e) => {
                    if (e.target.value) {
                      onChangePlayDate({ ...playDate, dateIso: e.target.value });
                    }
                  }}
                  style={{
                    border: '1px solid var(--line-strong)',
                    borderRadius: 8,
                    padding: '4px 8px',
                    fontSize: 12,
                    fontFamily: 'inherit',
                    background: 'var(--bg-subtle)',
                    color: 'var(--ink-primary)',
                    cursor: 'pointer'
                  }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: 5,
                  marginBottom: 14
                }}
              >
                {upcomingDays.map((d) => {
                  const active = d.iso === playDate.dateIso;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => onChangePlayDate({ ...playDate, dateIso: d.iso })}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        padding: '8px 2px',
                        borderRadius: 11,
                        border: active
                          ? '1.5px solid var(--accent)'
                          : d.isWeekend
                          ? '1px solid var(--court-line)'
                          : '1px solid var(--line-soft)',
                        background: active
                          ? 'var(--accent)'
                          : d.isWeekend
                          ? 'var(--accent-tint)'
                          : 'var(--bg-subtle)',
                        color: active ? '#fff' : 'var(--ink-primary)',
                        cursor: 'pointer'
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 700 }}>{d.dayShort}</span>
                      <span
                        style={{
                          fontSize: 10.5,
                          marginTop: 2,
                          opacity: active ? 0.92 : 0.7
                        }}
                      >
                        {d.dateShort}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 7 }}>{t.timeOfDay}</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, marginBottom: 12 }}>
                {TIME_OF_DAY_OPTIONS.map((opt) => {
                  const active = playDate.timeOfDay === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangePlayDate({ ...playDate, timeOfDay: opt.id })}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        border: active ? '1.5px solid var(--accent)' : '1px solid var(--line-soft)',
                        background: active ? 'var(--accent-tint)' : 'transparent',
                        color: active ? 'var(--accent)' : 'var(--ink-primary)',
                        fontSize: 12,
                        fontWeight: active ? 700 : 600,
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <span>{lang === 'en' ? opt.labelEn : opt.label}</span>
                      <span className="mono" style={{ fontSize: 10.5, opacity: 0.75 }}>
                        {opt.shortHours}
                      </span>
                    </button>
                  );
                })}
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 10,
                  borderTop: '1px solid var(--line-soft)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <span>{t.hideClosed}</span>
                <input
                  type="checkbox"
                  checked={playDate.onlyOpen}
                  onChange={(e) => onChangePlayDate({ ...playDate, onlyOpen: e.target.checked })}
                  style={{ accentColor: 'var(--accent)', width: 16, height: 16, cursor: 'pointer' }}
                />
              </label>
            </div>
          )}

          {/* Popover 3: KARTA SPORTOWA, EKIPA & UDOGODNIENIA */}
          {openMenu === 'squad' && (
            <div className="floating-popover" style={{ right: 0, width: 'min(395px, 95vw)', maxHeight: '78vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
                {/* Card Selector */}
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 7 }}>{t.selectCard}</div>
                  <div className="benefit-card-grid">
                    {CARD_OPTIONS.map((cardId) => {
                      const meta = BENEFIT_CARD_META[cardId];
                      const active = squad.activeCard === cardId;
                      return (
                        <button
                          key={cardId}
                          type="button"
                          className={`benefit-card-chip ${active ? 'active' : ''}`}
                          onClick={() => {
                            const nextCards =
                              cardId === 'none'
                                ? 0
                                : squad.sportCards === 0
                                ? Math.min(squad.players, 1)
                                : squad.sportCards;
                            onChangeSquad({
                              ...squad,
                              activeCard: cardId,
                              sportCards: nextCards,
                              onlyCardAccepted: cardId === 'none' ? false : squad.onlyCardAccepted
                            });
                          }}
                        >
                          {lang === 'en' ? meta.shortEn : meta.shortPl}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 6, lineHeight: 1.4 }}>
                    {lang === 'en' ? activeCardMeta.hintEn : activeCardMeta.hintPl}
                  </div>
                </div>

                {squad.activeCard !== 'none' && (
                  <label className="popover-switch-row">
                    <span>{t.onlyCardBtn}</span>
                    <input
                      type="checkbox"
                      checked={squad.onlyCardAccepted}
                      onChange={(e) =>
                        onChangeSquad({ ...squad, onlyCardAccepted: e.target.checked })
                      }
                      style={{ accentColor: 'var(--accent)', width: 16, height: 16, cursor: 'pointer' }}
                    />
                  </label>
                )}

                {/* Players & Cards Count */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--line-soft)' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{t.playersLabel}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      {lang === 'en' ? 'Splits court / hall cost' : 'Dzieli koszt hali / kortu'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ width: 30, height: 30, padding: 0, justifyContent: 'center' }}
                      onClick={() => {
                        const players = Math.max(1, squad.players - 1);
                        onChangeSquad({
                          ...squad,
                          players,
                          sportCards: Math.min(players, squad.sportCards)
                        });
                      }}
                    >
                      −
                    </button>
                    <strong className="mono" style={{ fontSize: 14, minWidth: 22, textAlign: 'center' }}>
                      {squad.players}
                    </strong>
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ width: 30, height: 30, padding: 0, justifyContent: 'center' }}
                      onClick={() => onChangeSquad({ ...squad, players: Math.min(16, squad.players + 1) })}
                    >
                      +
                    </button>
                  </div>
                </div>

                {squad.activeCard !== 'none' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{t.cardsOwnedLabel}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                        {lang === 'en' ? 'Calculates mixed-group split' : 'Liczy zrzutkę z kartą i bez'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        className="pill-btn"
                        style={{ width: 30, height: 30, padding: 0, justifyContent: 'center' }}
                        onClick={() =>
                          onChangeSquad({ ...squad, sportCards: Math.max(0, squad.sportCards - 1) })
                        }
                      >
                        −
                      </button>
                      <strong className="mono" style={{ fontSize: 14, minWidth: 22, textAlign: 'center' }}>
                        {squad.sportCards}
                      </strong>
                      <button
                        type="button"
                        className="pill-btn"
                        style={{ width: 30, height: 30, padding: 0, justifyContent: 'center' }}
                        onClick={() =>
                          onChangeSquad({
                            ...squad,
                            sportCards: Math.min(squad.players, squad.sportCards + 1)
                          })
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                {/* Kowalski & Expat Amenities */}
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--line-soft)', display: 'grid', gap: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ink-muted)' }}>
                    {t.extraFiltersTitle}
                  </div>
                  <label className="popover-switch-row">
                    <span>{t.rentalOnly}</span>
                    <input
                      type="checkbox"
                      checked={!!squad.equipmentRentalOnly}
                      onChange={(e) =>
                        onChangeSquad({ ...squad, equipmentRentalOnly: e.target.checked })
                      }
                      style={{ accentColor: 'var(--accent)', width: 16, height: 16, cursor: 'pointer' }}
                    />
                  </label>
                  <label className="popover-switch-row">
                    <span>{t.englishOnly}</span>
                    <input
                      type="checkbox"
                      checked={!!squad.englishFriendlyOnly}
                      onChange={(e) =>
                        onChangeSquad({ ...squad, englishFriendlyOnly: e.target.checked })
                      }
                      style={{ accentColor: 'var(--accent)', width: 16, height: 16, cursor: 'pointer' }}
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Clean Minimalist Right Controls: +Add + Indoor + PL|EN + Theme */}
        <div className="header-actions">
          <button
            type="button"
            id="addVenueTrigger"
            className="pill-btn"
            onClick={onOpenAddVenue}
            title={lang === 'en' ? 'Add missing sports venue' : 'Dodaj brakujący obiekt'}
          >
            <span>{t.addVenueBtn}</span>
          </button>

          <button
            type="button"
            id="winterQuickToggle"
            className={`pill-btn ${squad.winterIndoorOnly ? 'active' : ''}`}
            onClick={() => onChangeSquad({ ...squad, winterIndoorOnly: !squad.winterIndoorOnly })}
            title={t.indoorTitle}
          >
            <Snowflake size={14} />
            <span>{t.indoor}</span>
          </button>

          <button
            type="button"
            id="langToggleButton"
            className="pill-btn lang-pill"
            onClick={() => onChangeLang(lang === 'pl' ? 'en' : 'pl')}
            title={lang === 'pl' ? 'Switch to English (Expat mode)' : 'Przełącz na polski'}
          >
            <Globe size={13} />
            <span className="mono">{lang === 'pl' ? 'PL' : 'EN'}</span>
          </button>

          <button
            type="button"
            id="themeToggleButton"
            className="pill-btn"
            style={{ width: 34, padding: 0, justifyContent: 'center' }}
            onClick={onToggleTheme}
            aria-label={lang === 'en' ? 'Light / Dark theme' : 'Motyw jasny / ciemny'}
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>
      </div>

      {/* Tactile Sport Motifs Dock */}
      <nav className="categories-dock" aria-label={lang === 'en' ? 'Sports' : 'Dyscypliny sportowe'}>
        {SPORT_CATEGORIES.map((cat) => {
          const isActive = activeSport === cat.id;
          const label = lang === 'en' ? SPORT_LABELS_EN[cat.id].short : cat.shortLabel;
          return (
            <button
              key={cat.id}
              type="button"
              className={`cat-pill ${isActive ? 'active' : ''}`}
              style={{ '--pill-color': cat.accentHex || '#ea580c' } as React.CSSProperties}
              onClick={() => onSelectSport(cat.id)}
            >
              <span className="cat-pill-icon">
                <SportIcon sport={cat.id} size={15} />
              </span>
              <span className="cat-pill-label">{label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
