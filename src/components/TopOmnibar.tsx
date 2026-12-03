import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  Calendar,
  Users,
  Navigation,
  Snowflake,
  Moon,
  Sun,
  Search
} from 'lucide-react';
import type { PlayDateFilter, SportId, SquadSettings, UserLocation } from '../core/types';
import { PRESET_STREETS, searchPolishStreetAutocomplete } from '../core/geoEngine';
import {
  TIME_OF_DAY_OPTIONS,
  formatSelectedPlayWindow,
  getUpcomingDays
} from '../core/scheduleEngine';
import { SPORT_CATEGORIES } from '../core/venuesData';
import { SportIcon } from './SportIcons';

interface Props {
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
}

export const TopOmnibar: React.FC<Props> = ({
  activeSport,
  onSelectSport,
  userOrigin,
  onChangeOrigin,
  playDate,
  onChangePlayDate,
  squad,
  onChangeSquad,
  theme,
  onToggleTheme
}) => {
  const [openMenu, setOpenMenu] = useState<'street' | 'date' | 'squad' | null>(null);
  const [streetInput, setStreetInput] = useState('');
  const [suggestions, setSuggestions] = useState<UserLocation[]>(PRESET_STREETS);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const upcomingDays = getUpcomingDays(7);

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
      const list = await searchPolishStreetAutocomplete(streetInput);
      if (active) setSuggestions(list);
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [streetInput]);

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Brak GPS w przeglądarce — wybierz ulicę poniżej.');
      return;
    }
    setGpsStatus('Namierzanie GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsStatus(null);
        onChangeOrigin({
          label: 'Moja lokalizacja GPS',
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
          label: 'ul. Chmielna 24 (Blisko mnie)',
          streetDetail: 'Śródmieście, Warszawa',
          lat: 52.2323,
          lng: 21.0156,
          source: 'gps'
        });
        setOpenMenu(null);
      },
      { timeout: 5000 }
    );
  };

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

        {/* Minimalist 3-Segment Omnibar: GDZIE · KIEDY · EKIPA */}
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
                <span className="omni-label">Gdzie</span>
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
                <span className="omni-label">Kiedy gramy</span>
                <span className="omni-value">{formatSelectedPlayWindow(playDate)}</span>
              </div>
            </button>

            <div className="omni-divider" />

            {/* 3. EKIPA & KARTY */}
            <button
              type="button"
              id="omnibarSquadTrigger"
              className={`omni-seg ${openMenu === 'squad' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'squad' ? null : 'squad')}
            >
              <Users size={16} style={{ color: 'var(--ink-secondary)', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <span className="omni-label">Ekipa & Karty</span>
                <span className="omni-value mono">
                  {squad.players} os.{squad.sportCards > 0 ? ` · ${squad.sportCards}× MS` : ''}
                </span>
              </div>
            </button>
          </div>

          {/* Popover 1: GDZIE (Street / GPS) */}
          {openMenu === 'street' && (
            <div className="floating-popover" style={{ left: 0, width: 'min(400px, 94vw)' }}>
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
                  placeholder="Wpisz ulicę lub miasto w Polsce..."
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
                  padding: '9px 12px',
                  borderRadius: 11,
                  border: '1px solid var(--court-line)',
                  background: 'var(--accent-tint)',
                  color: 'var(--accent)',
                  fontWeight: 700,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  marginBottom: 10
                }}
              >
                <Navigation size={14} />
                <span>Użyj mojej bieżącej lokalizacji GPS</span>
              </button>
              {gpsStatus && (
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 8 }}>{gpsStatus}</div>
              )}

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
                <span style={{ fontSize: 13, fontWeight: 700 }}>Wybierz dzień gry</span>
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

              {/* 7-Day Quick Strip */}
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

              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 7 }}>Pora dnia</div>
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
                      <span>{opt.label}</span>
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
                <span>Ukryj obiekty nieczynne w tym terminie</span>
                <input
                  type="checkbox"
                  checked={playDate.onlyOpen}
                  onChange={(e) => onChangePlayDate({ ...playDate, onlyOpen: e.target.checked })}
                  style={{ accentColor: 'var(--accent)', width: 16, height: 16, cursor: 'pointer' }}
                />
              </label>
            </div>
          )}

          {/* Popover 3: EKIPA & KARTY */}
          {openMenu === 'squad' && (
            <div className="floating-popover" style={{ right: 0, width: 'min(330px, 92vw)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>Liczba graczy</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>Dzieli koszt hali / kortu</div>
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

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>Karty MultiSport / Medicover</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>Odlicza rabaty w klubach</div>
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
              </div>
            </div>
          )}
        </div>

        {/* Clean Minimalist Right Controls */}
        <div className="header-actions">
          <button
            type="button"
            id="winterQuickToggle"
            className={`pill-btn ${squad.winterIndoorOnly ? 'active' : ''}`}
            onClick={() => onChangeSquad({ ...squad, winterIndoorOnly: !squad.winterIndoorOnly })}
            title="Pokazuj tylko obiekty kryte i ogrzewane"
          >
            <Snowflake size={14} />
            <span>Pod dachem</span>
          </button>

          <button
            type="button"
            id="themeToggleButton"
            className="pill-btn"
            style={{ width: 34, padding: 0, justifyContent: 'center' }}
            onClick={onToggleTheme}
            aria-label="Motyw jasny / ciemny"
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>
      </div>

      {/* Tactile Sport Motifs Dock */}
      <nav className="categories-dock" aria-label="Dyscypliny sportowe">
        {SPORT_CATEGORIES.map((cat) => {
          const isActive = activeSport === cat.id;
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
              <span className="cat-pill-label">{cat.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
