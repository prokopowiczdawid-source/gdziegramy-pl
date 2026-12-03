import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  Search,
  Users,
  Navigation,
  Snowflake,
  Smartphone,
  Monitor,
  Moon,
  Sun,
  Share2,
  Flame
} from 'lucide-react';
import type { SportId, SquadSettings, UserLocation } from '../core/types';
import { PRESET_STREETS, searchPolishStreetAutocomplete } from '../core/geoEngine';
import { SPORT_CATEGORIES } from '../core/venuesData';
import { SportIcon } from './SportIcons';

interface Props {
  activeSport: SportId;
  onSelectSport: (id: SportId) => void;
  userOrigin: UserLocation;
  onChangeOrigin: (loc: UserLocation) => void;
  squad: SquadSettings;
  onChangeSquad: (next: SquadSettings) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onSubmitNaturalQuery: () => void;
  mobilePreview: boolean;
  onToggleMobilePreview: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  pollCount: number;
  onOpenPollModal: () => void;
}

export const TopOmnibar: React.FC<Props> = ({
  activeSport,
  onSelectSport,
  userOrigin,
  onChangeOrigin,
  squad,
  onChangeSquad,
  searchQuery,
  onSearchQueryChange,
  onSubmitNaturalQuery,
  mobilePreview,
  onToggleMobilePreview,
  theme,
  onToggleTheme,
  pollCount,
  onOpenPollModal
}) => {
  const [openMenu, setOpenMenu] = useState<'street' | 'squad' | null>(null);
  const [streetInput, setStreetInput] = useState('');
  const [suggestions, setSuggestions] = useState<UserLocation[]>(PRESET_STREETS);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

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
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [streetInput]);

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Brak dostępu do GPS w przeglądarce — wybierz ulicę poniżej.');
      return;
    }
    setGpsStatus('Namierzanie GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsStatus(null);
        onChangeOrigin({
          label: 'Moja bieżąca pozycja GPS',
          streetDetail: `${pos.coords.latitude.toFixed(4)}°N, ${pos.coords.longitude.toFixed(4)}°E`,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          source: 'gps'
        });
        setOpenMenu(null);
      },
      () => {
        // Graceful fallback to central Warsaw if browser blocks geolocation in iframe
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
        {/* Brand */}
        <a href="#top" className="brand-lockup" onClick={(e) => e.preventDefault()}>
          <div className="brand-badge">
            <SportIcon sport="kosz" size={19} />
          </div>
          <div>
            <h1 className="brand-name">GdzieGramy</h1>
            <span className="brand-tagline">Polska · Przestrzenny Atlas 3D</span>
          </div>
        </a>

        {/* Unified 3-Segment Omnibar */}
        <div className="omnibar-wrap" ref={wrapRef}>
          <div className="omnibar">
            {/* Segment 1: Blisko mnie / Street Address */}
            <button
              type="button"
              id="omnibarStreetTrigger"
              className={`omni-seg ${openMenu === 'street' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'street' ? null : 'street')}
            >
              <MapPin size={17} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <span className="omni-label">Blisko mnie · Ulica</span>
                <span className="omni-value">{userOrigin.label}</span>
              </div>
            </button>

            <div className="omni-divider" />

            {/* Segment 2: Natural Intent Search */}
            <div className="omni-seg" style={{ flex: 1, cursor: 'text' }}>
              <div style={{ width: '100%' }}>
                <span className="omni-label">Szukaj aktywności</span>
                <input
                  id="omnibarIntentInput"
                  type="text"
                  className="omni-search-input"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onSubmitNaturalQuery();
                  }}
                  placeholder="np. kosz zimą, padel, sauna..."
                />
              </div>
            </div>

            <div className="omni-divider" />

            {/* Segment 3: Squad & Sport Cards Calculator */}
            <button
              type="button"
              id="omnibarSquadTrigger"
              className={`omni-seg ${openMenu === 'squad' ? 'active' : ''}`}
              onClick={() => setOpenMenu(openMenu === 'squad' ? null : 'squad')}
            >
              <Users size={16} style={{ color: 'var(--ink-secondary)', flexShrink: 0 }} />
              <div>
                <span className="omni-label">Zrzutka & Karty</span>
                <span className="omni-value mono">
                  {squad.players} os. · {squad.sportCards}× MS
                </span>
              </div>
            </button>

            <button
              type="button"
              id="omnibarSearchSubmit"
              className="omni-go-btn"
              onClick={onSubmitNaturalQuery}
              aria-label="Szukaj"
            >
              <Search size={16} />
            </button>
          </div>

          {/* Popover 1: Street / Address Search ("Blisko mnie") */}
          {openMenu === 'street' && (
            <div className="floating-popover" style={{ left: 0, width: 'min(420px, 94vw)' }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                Wpisz ulicę lub adres, na którym jesteś
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--line-strong)',
                  marginBottom: 10
                }}
              >
                <Search size={15} style={{ color: 'var(--ink-muted)' }} />
                <input
                  id="streetAutocompleteInput"
                  type="text"
                  autoFocus
                  value={streetInput}
                  onChange={(e) => setStreetInput(e.target.value)}
                  placeholder="np. Marszałkowska 80, Puławska, Chmielna..."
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
                id="useMyGpsButton"
                onClick={handleUseBrowserGps}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '9px 12px',
                  borderRadius: 11,
                  border: '1px solid var(--line-strong)',
                  background: 'var(--accent-tint)',
                  color: 'var(--accent)',
                  fontWeight: 700,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  marginBottom: 10
                }}
              >
                <Navigation size={15} />
                <span>Użyj mojej lokalizacji GPS („Blisko mnie”)</span>
              </button>
              {gpsStatus && (
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 8 }}>{gpsStatus}</div>
              )}

              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                Podpowiedzi ulic i punktów
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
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
                      background:
                        userOrigin.label === loc.label ? 'var(--bg-subtle)' : 'transparent',
                      color: 'var(--ink-primary)',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{loc.label}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{loc.streetDetail}</div>
                    </div>
                    <span style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600 }}>Wybierz →</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Popover 2: Squad Size, MultiSport/Medicover Cards & Winter Filter */}
          {openMenu === 'squad' && (
            <div className="floating-popover" style={{ right: 0, width: 'min(360px, 92vw)' }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4 }}>
                Kalkulator Zrzutki & Warunków Gry
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginBottom: 14 }}>
                Ceny na mapie 3D automatycznie przeliczają koszt na osobę po odjęciu kart sportowych.
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>Liczba osób w ekipie</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>Podział wynajmu hali / kortu</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ width: 32, padding: 0, justifyContent: 'center' }}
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
                    <strong className="mono" style={{ fontSize: 14, minWidth: 26, textAlign: 'center' }}>
                      {squad.players}
                    </strong>
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ width: 32, padding: 0, justifyContent: 'center' }}
                      onClick={() => onChangeSquad({ ...squad, players: Math.min(16, squad.players + 1) })}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>Karty MultiSport / Medicover</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>Uwzględnia zniżki w klubach</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ width: 32, padding: 0, justifyContent: 'center' }}
                      onClick={() =>
                        onChangeSquad({ ...squad, sportCards: Math.max(0, squad.sportCards - 1) })
                      }
                    >
                      −
                    </button>
                    <strong className="mono" style={{ fontSize: 14, minWidth: 26, textAlign: 'center' }}>
                      {squad.sportCards}
                    </strong>
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ width: 32, padding: 0, justifyContent: 'center' }}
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

                <div style={{ height: 1, background: 'var(--line-soft)', margin: '2px 0' }} />

                <button
                  type="button"
                  className={`pill-btn ${squad.winterIndoorOnly ? 'active' : ''}`}
                  style={{ width: '100%', justifyContent: 'space-between' }}
                  onClick={() =>
                    onChangeSquad({ ...squad, winterIndoorOnly: !squad.winterIndoorOnly })
                  }
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <Snowflake size={14} /> Tylko pod dachem / balonem (Zima)
                  </span>
                  <span>{squad.winterIndoorOnly ? 'WŁ.' : 'WYŁ.'}</span>
                </button>

                <button
                  type="button"
                  className={`pill-btn ${squad.sosOnly ? 'active' : ''}`}
                  style={{ width: '100%', justifyContent: 'space-between' }}
                  onClick={() => onChangeSquad({ ...squad, sosOnly: !squad.sosOnly })}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <Flame size={14} /> Otwarte mecze („Szukają do gry”)
                  </span>
                  <span>{squad.sosOnly ? 'WŁ.' : 'WYŁ.'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Quick Actions (Mobile App Preview Switcher, Poll, Theme) */}
        <div className="header-actions">
          <button
            type="button"
            id="winterQuickToggle"
            className={`pill-btn ${squad.winterIndoorOnly ? 'active' : ''}`}
            onClick={() => onChangeSquad({ ...squad, winterIndoorOnly: !squad.winterIndoorOnly })}
            title="Filtr zimowy: tylko hale ogrzewane i balony"
          >
            <Snowflake size={14} />
            <span>Pod dachem</span>
          </button>

          <button
            type="button"
            id="mobileAppPreviewToggle"
            className={`pill-btn ${mobilePreview ? 'active' : ''}`}
            onClick={onToggleMobilePreview}
            title="Przełącz podgląd: Pełny Web vs Aplikacja Mobilna (Krok 2)"
          >
            {mobilePreview ? <Monitor size={14} /> : <Smartphone size={14} />}
            <span>{mobilePreview ? 'Widok Web' : 'Widok App'}</span>
          </button>

          <button
            type="button"
            id="squadPollButton"
            className="pill-btn accent"
            onClick={onOpenPollModal}
          >
            <Share2 size={14} />
            <span>Ankieta ({pollCount})</span>
          </button>

          <button
            type="button"
            id="themeToggleButton"
            className="pill-btn"
            style={{ width: 36, padding: 0, justifyContent: 'center' }}
            onClick={onToggleTheme}
            aria-label="Przełącz motyw jasny / ciemny"
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>
      </div>

      {/* Horizontal 10 Sports Dock */}
      <nav className="categories-dock" aria-label="10 kategorii sportowych">
        {SPORT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`cat-tab ${activeSport === cat.id ? 'active' : ''}`}
            onClick={() => onSelectSport(cat.id)}
          >
            <SportIcon sport={cat.id} size={16} />
            <span>{cat.shortLabel}</span>
          </button>
        ))}
      </nav>
    </header>
  );
};
