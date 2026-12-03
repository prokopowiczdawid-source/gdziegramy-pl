import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Calendar, Users } from 'lucide-react';
import type { PlayDateFilter, SportId, SquadSettings, UserLocation, Venue } from './core/types';
import { WARSAW_VENUES } from './core/venuesData';
import { fetchLiveOsmVenuesNear } from './core/liveOsmLoader';
import { PRESET_STREETS, calculatePrice, calculateTravel } from './core/geoEngine';
import {
  TIME_OF_DAY_OPTIONS,
  evaluateVenueAvailability,
  formatFullDayName,
  getDefaultWeekendPlayDate
} from './core/scheduleEngine';
import { TopOmnibar } from './components/TopOmnibar';
import { SpatialMap3D } from './components/SpatialMap3D';
import { VenueFeedList } from './components/VenueFeedAndSheet';

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeSport, setActiveSport] = useState<SportId>('kosz');
  const [userOrigin, setUserOrigin] = useState<UserLocation>(PRESET_STREETS[1]); // Marszałkowska 104
  const [playDate, setPlayDate] = useState<PlayDateFilter>(() => getDefaultWeekendPlayDate());
  const [squad, setSquad] = useState<SquadSettings>({
    players: 6,
    sportCards: 3,
    winterIndoorOnly: true,
    maxRadiusKm: null,
    sosOnly: false
  });

  // Start with no pre-opened card so map and feed open 100% clean & unobstructed
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [hoveredVenueId, setHoveredVenueId] = useState<string | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [panTrigger, setPanTrigger] = useState(0);
  const [sportOverviewTrigger, setSportOverviewTrigger] = useState(0);
  const [liveOsmVenues, setLiveOsmVenues] = useState<Venue[]>([]);
  const [fullScreenMap, setFullScreenMap] = useState(false);

  const [bookingModal, setBookingModal] = useState<{ venue: Venue; slot?: string } | null>(null);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-sport', activeSport);
  }, [activeSport]);

  // Silently enrich local coverage per discipline (schools, OSiRs, gyms, boxing clubs across PL)
  useEffect(() => {
    let cancelled = false;
    fetchLiveOsmVenuesNear(userOrigin.lat, userOrigin.lng, activeSport, WARSAW_VENUES)
      .then((res) => {
        if (!cancelled) setLiveOsmVenues(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userOrigin.lat, userOrigin.lng, activeSport]);

  const handleSelectSport = (id: SportId) => {
    setActiveSport(id);
    setSelectedVenueId(null);
    if (id === 'kalistenika') {
      setSquad((s) => ({ ...s, winterIndoorOnly: false }));
    }
    setSportOverviewTrigger((n) => n + 1);
  };

  const allCombinedVenues = useMemo(
    () => [...WARSAW_VENUES, ...liveOsmVenues],
    [liveOsmVenues]
  );

  const hiddenOutdoorCount = useMemo(() => {
    if (!squad.winterIndoorOnly) return 0;
    return allCombinedVenues.filter((v) => {
      if (activeSport !== 'all' && !v.sports.includes(activeSport)) return false;
      if (squad.maxRadiusKm !== null && calculateTravel(userOrigin, v).distanceKm > squad.maxRadiusKm) {
        return false;
      }
      return !v.indoor;
    }).length;
  }, [allCombinedVenues, activeSport, squad.winterIndoorOnly, squad.maxRadiusKm, userOrigin]);

  const filteredVenues = useMemo(() => {
    return allCombinedVenues
      .filter((v) => {
        if (activeSport !== 'all' && !v.sports.includes(activeSport)) return false;
        if (squad.winterIndoorOnly && !v.indoor) return false;
        if (squad.maxRadiusKm !== null) {
          const dist = calculateTravel(userOrigin, v).distanceKm;
          if (dist > squad.maxRadiusKm) return false;
        }
        if (playDate.onlyOpen && !evaluateVenueAvailability(v, playDate).isOpen) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aOpen = evaluateVenueAvailability(a, playDate).isOpen ? 0 : 1;
        const bOpen = evaluateVenueAvailability(b, playDate).isOpen ? 0 : 1;
        if (aOpen !== bOpen) return aOpen - bOpen;

        const aOsm = a.id.startsWith('osm-') ? 1 : 0;
        const bOsm = b.id.startsWith('osm-') ? 1 : 0;
        if (aOsm !== bOsm) return aOsm - bOsm;

        if (activeSport !== 'all') {
          const aPrimary = a.sports[0] === activeSport ? 0 : 1;
          const bPrimary = b.sports[0] === activeSport ? 0 : 1;
          if (aPrimary !== bPrimary) return aPrimary - bPrimary;
        }

        return calculateTravel(userOrigin, a).carMinutes - calculateTravel(userOrigin, b).carMinutes;
      });
  }, [allCombinedVenues, activeSport, squad, userOrigin, playDate]);

  const selectedVenue = useMemo(
    () => (selectedVenueId ? filteredVenues.find((v) => v.id === selectedVenueId) || null : null),
    [filteredVenues, selectedVenueId]
  );

  const handleSelectVenueFromFeed = (id: string | null) => {
    setSelectedVenueId(id);
    if (id) setPanTrigger((n) => n + 1);
  };

  const trigger3DComplexZoom = (id: string) => {
    setSelectedVenueId(id);
    setFocusTrigger((n) => n + 1);
  };

  const periodLabel =
    TIME_OF_DAY_OPTIONS.find((t) => t.id === playDate.timeOfDay)?.rangeLabel || 'Popołudnie';

  return (
    <div className="app-root">
      <TopOmnibar
        activeSport={activeSport}
        onSelectSport={handleSelectSport}
        userOrigin={userOrigin}
        onChangeOrigin={setUserOrigin}
        playDate={playDate}
        onChangePlayDate={setPlayDate}
        squad={squad}
        onChangeSquad={setSquad}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
      />

      <main className={`spatial-stage ${fullScreenMap ? 'fullscreen-map' : ''}`}>
        {!fullScreenMap && (
          <VenueFeedList
            activeSport={activeSport}
            venues={filteredVenues}
            selectedVenueId={selectedVenueId}
            userOrigin={userOrigin}
            playDate={playDate}
            squad={squad}
            hiddenOutdoorCount={hiddenOutdoorCount}
            onShowOutdoor={() => setSquad((s) => ({ ...s, winterIndoorOnly: false }))}
            onSelectVenue={handleSelectVenueFromFeed}
            onHoverVenue={setHoveredVenueId}
            onZoom3DComplex={trigger3DComplexZoom}
            onOpenBookingModal={(venue, slot) => setBookingModal({ venue, slot })}
          />
        )}

        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
          <SpatialMap3D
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
            }}
            onChangeRadius={(km) => setSquad((s) => ({ ...s, maxRadiusKm: km }))}
          />
        </div>
      </main>

      {bookingModal && (
        <div className="modal-backdrop" onClick={() => setBookingModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Termin i Kalkulacja Kosztu
            </div>
            <h3 style={{ margin: '4px 0 6px', fontSize: 18 }}>{bookingModal.venue.name}</h3>
            <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginBottom: 14 }}>
              {bookingModal.venue.address} · Tel: <strong>{bookingModal.venue.phone}</strong>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--line-soft)',
                fontSize: 12.5,
                marginBottom: 14,
                display: 'grid',
                gap: 6
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Calendar size={14} style={{ color: 'var(--accent)' }} />
                <span>
                  Wybrany dzień: <strong>{formatFullDayName(playDate.dateIso)}</strong> ·{' '}
                  <strong>{bookingModal.slot ? `godz. ${bookingModal.slot}` : periodLabel}</strong>
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Users size={14} style={{ color: 'var(--ink-secondary)' }} />
                <span>
                  {squad.players} os. ({squad.sportCards}× MultiSport) →{' '}
                  <strong style={{ color: 'var(--accent)' }}>
                    {calculatePrice(bookingModal.venue, squad).displayLabel}
                  </strong>{' '}
                  (łącznie {calculatePrice(bookingModal.venue, squad).totalPln} zł)
                </span>
              </div>
            </div>

            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
              Wiadomość do obiektu / grupy znajomych:
            </label>
            <textarea
              defaultValue={`Dzień dobry, czy w obiekcie (${bookingModal.venue.name}) jest wolny termin w dniu ${formatFullDayName(playDate.dateIso)} (${bookingModal.slot ? `ok. godz. ${bookingModal.slot}` : periodLabel}) dla grupy ${squad.players} osób?`}
              style={{
                width: '100%',
                height: 76,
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
              <a
                href={bookingModal.venue.officialUrl}
                target="_blank"
                rel="noreferrer"
                className="pill-btn"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={13} /> Strona obiektu
              </a>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="pill-btn" onClick={() => setBookingModal(null)}>
                  Zamknij
                </button>
                <button
                  type="button"
                  className="pill-btn accent"
                  onClick={() => {
                    setCopiedFeedback(true);
                    setTimeout(() => {
                      setCopiedFeedback(false);
                      setBookingModal(null);
                    }, 800);
                  }}
                >
                  {copiedFeedback ? '✓ Skopiowano' : 'Kopiuj zapytanie'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
