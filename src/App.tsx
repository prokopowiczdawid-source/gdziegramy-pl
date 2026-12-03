import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Compass, Share2, Users, Box, Car, ExternalLink } from 'lucide-react';
import type { SportId, SquadSettings, UserLocation, Venue } from './core/types';
import { WARSAW_VENUES } from './core/venuesData';
import { fetchLiveOsmVenuesNear } from './core/liveOsmLoader';
import { PRESET_STREETS, calculatePrice, calculateTravel } from './core/geoEngine';
import { TopOmnibar } from './components/TopOmnibar';
import { SpatialMap3D } from './components/SpatialMap3D';
import { FloatingVenueInspector, VenueFeedList } from './components/VenueFeedAndSheet';

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeSport, setActiveSport] = useState<SportId>('kosz');
  const [userOrigin, setUserOrigin] = useState<UserLocation>(PRESET_STREETS[1]); // Marszałkowska 104
  const [squad, setSquad] = useState<SquadSettings>({
    players: 6,
    sportCards: 3,
    winterIndoorOnly: true,
    maxRadiusKm: null,
    sosOnly: false
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVenueId, setSelectedVenueId] = useState<string>('osir-wola-hala-kolo');
  const [hoveredVenueId, setHoveredVenueId] = useState<string | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [panTrigger, setPanTrigger] = useState(0);
  const [sportOverviewTrigger, setSportOverviewTrigger] = useState(0);
  const [liveOsmVenues, setLiveOsmVenues] = useState<Venue[]>([]);
  const [osmLoading, setOsmLoading] = useState(false);
  const [includeOsmLive, setIncludeOsmLive] = useState(true);
  const [pollIds, setPollIds] = useState<string[]>(['osir-wola-hala-kolo', 'osir-mokotow-niegocinska']);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [fullScreenMap, setFullScreenMap] = useState(false);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const [modalMode, setModalMode] = useState<'booking' | 'poll' | null>(null);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-sport', activeSport);
  }, [activeSport]);

  useEffect(() => {
    let cancelled = false;
    setOsmLoading(true);
    fetchLiveOsmVenuesNear(userOrigin.lat, userOrigin.lng, WARSAW_VENUES)
      .then((res) => {
        if (!cancelled) {
          setLiveOsmVenues(res);
          setOsmLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setOsmLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userOrigin.lat, userOrigin.lng]);

  const applyNaturalQuery = () => {
    const q = searchQuery.toLowerCase();
    if (!q.trim()) return;
    if (q.includes('kosz') || q.includes('3x3') || q.includes('basket')) setActiveSport('kosz');
    else if (q.includes('padel') || q.includes('padla')) setActiveSport('padel');
    else if (q.includes('piłk') || q.includes('futsal') || q.includes('balon') || q.includes('orlik')) setActiveSport('pilka');
    else if (q.includes('siatk') || q.includes('plaż')) setActiveSport('siatka');
    else if (q.includes('squash') || q.includes('tenis') || q.includes('badm') || q.includes('kahuna')) setActiveSport('rakiety');
    else if (q.includes('siłown') || q.includes('hyrox') || q.includes('fitness')) setActiveSport('fitness');
    else if (q.includes('boulder') || q.includes('wspin') || q.includes('crux') || q.includes('murall')) setActiveSport('wspinaczka');
    else if (q.includes('basen') || q.includes('saun') || q.includes('pływ')) setActiveSport('basen');
    else if (q.includes('kalist') || q.includes('bieżn') || q.includes('darm') || q.includes('agrykol')) {
      setActiveSport('kalistenika');
      setSquad((s) => ({ ...s, winterIndoorOnly: false }));
      setSportOverviewTrigger((n) => n + 1);
      return;
    } else if (q.includes('lodow') || q.includes('łyżw') || q.includes('torwar') || q.includes('stegn')) setActiveSport('sezon');
    else setActiveSport('all');

    if (q.includes('zim') || q.includes('dach') || q.includes('hal')) {
      setSquad((s) => ({ ...s, winterIndoorOnly: true }));
    } else if (q.includes('zewn') || q.includes('plaż')) {
      setSquad((s) => ({ ...s, winterIndoorOnly: false }));
    }
    setSportOverviewTrigger((n) => n + 1);
  };

  const handleSelectSport = (id: SportId) => {
    setActiveSport(id);
    if (id === 'kalistenika') {
      setSquad((s) => ({ ...s, winterIndoorOnly: false }));
    }
    setSportOverviewTrigger((n) => n + 1);
  };

  const allCombinedVenues = useMemo(() => {
    return includeOsmLive ? [...WARSAW_VENUES, ...liveOsmVenues] : WARSAW_VENUES;
  }, [includeOsmLive, liveOsmVenues]);

  const hiddenOutdoorCount = useMemo(() => {
    if (!squad.winterIndoorOnly) return 0;
    return allCombinedVenues.filter((v) => {
      if (activeSport !== 'all' && !v.sports.includes(activeSport)) return false;
      if (squad.sosOnly && !v.openMatchSos) return false;
      if (squad.maxRadiusKm !== null && calculateTravel(userOrigin, v).distanceKm > squad.maxRadiusKm) return false;
      return !v.indoor;
    }).length;
  }, [allCombinedVenues, activeSport, squad, userOrigin]);

  const filteredVenues = useMemo(() => {
    return allCombinedVenues
      .filter((v) => {
        if (activeSport !== 'all' && !v.sports.includes(activeSport)) return false;
        if (squad.winterIndoorOnly && !v.indoor) return false;
        if (squad.sosOnly && !v.openMatchSos) return false;
        if (squad.maxRadiusKm !== null) {
          const dist = calculateTravel(userOrigin, v).distanceKm;
          if (dist > squad.maxRadiusKm) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aOsm = a.id.startsWith('osm-') ? 1 : 0;
        const bOsm = b.id.startsWith('osm-') ? 1 : 0;
        // Show verified flagship complexes first, sorted by travel time, followed by live OSM local venues sorted by travel time
        if (aOsm !== bOsm) return aOsm - bOsm;
        return calculateTravel(userOrigin, a).carMinutes - calculateTravel(userOrigin, b).carMinutes;
      });
  }, [allCombinedVenues, activeSport, squad, userOrigin]);

  const verifiedCount = useMemo(
    () => filteredVenues.filter((v) => !v.id.startsWith('osm-')).length,
    [filteredVenues]
  );
  const osmCount = filteredVenues.length - verifiedCount;

  useEffect(() => {
    if (filteredVenues.length > 0 && !filteredVenues.some((v) => v.id === selectedVenueId)) {
      setSelectedVenueId(filteredVenues[0].id);
    }
  }, [filteredVenues, selectedVenueId]);

  const selectedVenue =
    filteredVenues.find((v) => v.id === selectedVenueId) || filteredVenues[0] || null;

  const handleSelectVenueFromFeed = (id: string) => {
    setSelectedVenueId(id);
    setPanTrigger((n) => n + 1);
  };

  const togglePollVenue = (id: string) => {
    setPollIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const trigger3DComplexZoom = (id?: string) => {
    if (id) setSelectedVenueId(id);
    setFocusTrigger((n) => n + 1);
  };

  return (
    <div className="app-root">
      <TopOmnibar
        activeSport={activeSport}
        onSelectSport={handleSelectSport}
        userOrigin={userOrigin}
        onChangeOrigin={setUserOrigin}
        squad={squad}
        onChangeSquad={setSquad}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSubmitNaturalQuery={applyNaturalQuery}
        mobilePreview={mobilePreview}
        onToggleMobilePreview={() => setMobilePreview((m) => !m)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        pollCount={pollIds.length}
        onOpenPollModal={() => setModalMode('poll')}
      />

      {!mobilePreview ? (
        <main className={`spatial-stage ${fullScreenMap ? 'fullscreen-map' : ''}`}>
          {!fullScreenMap && (
            <VenueFeedList
              activeSport={activeSport}
              venues={filteredVenues}
              verifiedCount={verifiedCount}
              osmCount={osmCount}
              osmLoading={osmLoading}
              includeOsmLive={includeOsmLive}
              onToggleOsmLive={() => setIncludeOsmLive((v) => !v)}
              hiddenOutdoorCount={hiddenOutdoorCount}
              onShowOutdoor={() => setSquad((s) => ({ ...s, winterIndoorOnly: false }))}
              selectedVenueId={selectedVenue?.id || null}
              userOrigin={userOrigin}
              squad={squad}
              pollIds={pollIds}
              onSelectVenue={handleSelectVenueFromFeed}
              onHoverVenue={setHoveredVenueId}
              onZoom3DComplex={trigger3DComplexZoom}
              onTogglePoll={togglePollVenue}
            />
          )}

          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <SpatialMap3D
              venues={filteredVenues}
              selectedVenue={selectedVenue}
              hoveredVenueId={hoveredVenueId}
              userOrigin={userOrigin}
              squad={squad}
              theme={theme}
              focusTrigger={focusTrigger}
              panTrigger={panTrigger}
              sportOverviewTrigger={sportOverviewTrigger}
              fullScreenMap={fullScreenMap}
              onToggleFullScreenMap={() => setFullScreenMap((f) => !f)}
              onSelectVenue={setSelectedVenueId}
              onChangeRadius={(km) => setSquad((s) => ({ ...s, maxRadiusKm: km }))}
            />

            {selectedVenue && (
              <FloatingVenueInspector
                venue={selectedVenue}
                userOrigin={userOrigin}
                squad={squad}
                onZoom3D={() => trigger3DComplexZoom(selectedVenue.id)}
                onOpenBookingModal={() => setModalMode('booking')}
              />
            )}
          </div>
        </main>
      ) : (
        <main className="spatial-stage mobile-preview-mode">
          <div className="mobile-device-shell" aria-label="Podgląd natywnej aplikacji mobilnej">
            <div
              style={{
                position: 'absolute',
                top: 12,
                left: 12,
                right: 58,
                zIndex: 35,
                padding: '6px 12px',
                borderRadius: 999,
                background: 'var(--bg-glass)',
                backdropFilter: 'blur(16px)',
                border: '1px solid var(--line-strong)',
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: 'var(--shadow-card)'
              }}
            >
              <MapPin size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {userOrigin.label}
              </span>
            </div>

            <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
              <SpatialMap3D
                venues={filteredVenues}
                selectedVenue={selectedVenue}
                hoveredVenueId={hoveredVenueId}
                userOrigin={userOrigin}
                squad={squad}
                theme={theme}
                focusTrigger={focusTrigger}
                panTrigger={panTrigger}
                sportOverviewTrigger={sportOverviewTrigger}
                onSelectVenue={setSelectedVenueId}
                onChangeRadius={(km) => setSquad((s) => ({ ...s, maxRadiusKm: km }))}
              />
            </div>

            <div
              style={{
                height: mobileSheetExpanded ? '56%' : '220px',
                transition: 'height 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                background: 'var(--bg-surface)',
                borderTop: '1.5px solid var(--court-line)',
                borderTopLeftRadius: 22,
                borderTopRightRadius: 22,
                padding: '8px 14px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                boxShadow: '0 -8px 28px rgba(0,0,0,0.14)',
                zIndex: 35
              }}
            >
              <button
                type="button"
                onClick={() => setMobileSheetExpanded((e) => !e)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  padding: '3px 0',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <span style={{ width: 36, height: 4, borderRadius: 99, background: 'var(--line-strong)' }} />
                <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-secondary)' }}>
                  {mobileSheetExpanded ? 'Zwiń listę ↓' : `Rozwiń ${filteredVenues.length} obiektów blisko Ciebie ↑`}
                </span>
              </button>

              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {selectedVenue && !mobileSheetExpanded ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 14 }}>{selectedVenue.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                          <Car size={12} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                          {calculateTravel(userOrigin, selectedVenue).roadDistanceKm} km ·{' '}
                          {calculateTravel(userOrigin, selectedVenue).carMinutes} min
                        </div>
                      </div>
                      <strong className="mono" style={{ color: 'var(--accent)', fontSize: 14.5 }}>
                        {calculatePrice(selectedVenue, squad).displayLabel}
                      </strong>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--emerald)', fontWeight: 600 }}>
                      ● {selectedVenue.availabilityHeadline}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="pill-btn"
                        style={{ flex: 1, justifyContent: 'center', height: 33 }}
                        onClick={() => trigger3DComplexZoom(selectedVenue.id)}
                      >
                        <Box size={14} style={{ color: 'var(--accent)' }} /> 3D Ośrodek
                      </button>
                      <button
                        type="button"
                        className="pill-btn accent"
                        style={{ flex: 1, justifyContent: 'center', height: 33 }}
                        onClick={() => setModalMode('booking')}
                      >
                        Kontakt / BLIK
                      </button>
                    </div>
                  </div>
                ) : (
                  filteredVenues.map((v) => (
                    <div
                      key={v.id}
                      onClick={() => {
                        setSelectedVenueId(v.id);
                        setMobileSheetExpanded(false);
                      }}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 12,
                        border: `1.5px solid ${v.id === selectedVenue?.id ? 'var(--accent)' : 'var(--court-line)'}`,
                        background: 'var(--bg-subtle)',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 700 }}>{v.shortName}</div>
                        <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                          {calculateTravel(userOrigin, v).roadDistanceKm} km · Google {v.googleRating ?? '—'}
                        </div>
                      </div>
                      <strong className="mono" style={{ fontSize: 12.5, color: 'var(--accent)' }}>
                        {calculatePrice(v, squad).displayLabel}
                      </strong>
                    </div>
                  ))
                )}
              </div>
            </div>

            <nav
              style={{
                height: 54,
                background: 'var(--bg-surface)',
                borderTop: '1px solid var(--line-soft)',
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                zIndex: 36
              }}
            >
              {[
                { icon: <Compass size={16} />, label: 'Mapa 3D', act: () => setMobileSheetExpanded(false) },
                { icon: <MapPin size={16} />, label: 'Lista', act: () => setMobileSheetExpanded(true) },
                { icon: <Share2 size={16} />, label: `Ankieta (${pollIds.length})`, act: () => setModalMode('poll') },
                { icon: <Users size={16} />, label: `${squad.players} os.`, act: () => setModalMode('booking') }
              ].map((t, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={t.act}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: i === 0 && !mobileSheetExpanded ? 'var(--accent)' : 'var(--ink-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                    fontSize: 10.5,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </main>
      )}

      {modalMode && (
        <div className="modal-backdrop" onClick={() => setModalMode(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            {modalMode === 'booking' && selectedVenue && (
              <>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase' }}>
                  {selectedVenue.availabilityState === 'schedule'
                    ? 'Oficjalny Kontakt & Zapytanie (OSiR / Placówka)'
                    : 'Rezerwacja & Podział Zrzutki BLIK'}
                </div>
                <h3 style={{ margin: '4px 0 6px', fontSize: 17.5 }}>{selectedVenue.name}</h3>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginBottom: 12 }}>
                  {selectedVenue.address} · Tel: <strong>{selectedVenue.phone}</strong> · {selectedVenue.email}
                </div>

                <div
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: 'var(--bg-subtle)',
                    border: '1px dashed var(--court-line)',
                    fontSize: 12,
                    marginBottom: 12,
                    display: 'grid',
                    gap: 4
                  }}
                >
                  <div>
                    Skład: <strong>{squad.players} osób</strong> · Karty MultiSport/Medicover:{' '}
                    <strong>{squad.sportCards} szt.</strong>
                  </div>
                  <div>
                    Szacowany koszt łączny: <strong>{calculatePrice(selectedVenue, squad).totalPln} zł</strong> → Zrzutka po{' '}
                    <strong style={{ color: 'var(--accent)' }}>{calculatePrice(selectedVenue, squad).displayLabel}</strong>
                  </div>
                </div>

                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                  Gotowa wiadomość potwierdzająca wolny termin:
                </label>
                <textarea
                  defaultValue={`Dzień dobry, czy w obiekcie (${selectedVenue.name}) dostępny jest wolny termin w najbliższy weekend w godzinach popołudniowych dla grupy ${squad.players} osób? Proszę o informację zwrotną.`}
                  style={{
                    width: '100%',
                    height: 78,
                    borderRadius: 10,
                    border: '1px solid var(--line-strong)',
                    background: 'var(--bg-canvas)',
                    color: 'var(--ink-primary)',
                    padding: 9,
                    fontFamily: 'inherit',
                    fontSize: 12
                  }}
                />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 14 }}>
                  <a
                    href={selectedVenue.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="pill-btn"
                    style={{ textDecoration: 'none' }}
                  >
                    <ExternalLink size={13} /> Oficjalna strona i cennik
                  </a>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="pill-btn" onClick={() => setModalMode(null)}>
                      Zamknij
                    </button>
                    <button
                      type="button"
                      className="pill-btn accent"
                      onClick={() => {
                        setCopiedFeedback(true);
                        setTimeout(() => {
                          setCopiedFeedback(false);
                          setModalMode(null);
                        }, 900);
                      }}
                    >
                      {copiedFeedback ? '✓ Skopiowano!' : 'Kopiuj zapytanie'}
                    </button>
                  </div>
                </div>
              </>
            )}

            {modalMode === 'poll' && (
              <>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Ankieta dla paczki znajomych
                </div>
                <h3 style={{ margin: '4px 0 6px', fontSize: 17.5 }}>
                  Wyślij głosowanie na WhatsApp / Messenger
                </h3>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginBottom: 12 }}>
                  Znajomi otwierają link bez logowania, widzą rzeczywisty adres, ocenę Google i głosują:
                </div>

                <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
                  {allCombinedVenues.filter((v) => pollIds.includes(v.id)).map((v, idx) => (
                    <div
                      key={v.id}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 11,
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--court-line)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: 12
                      }}
                    >
                      <div>
                        <strong>
                          {idx + 1}. {v.name}
                        </strong>
                        <div style={{ color: 'var(--ink-muted)', fontSize: 11 }}>
                          {v.address} · {calculateTravel(userOrigin, v).carMinutes} min autem
                        </div>
                      </div>
                      <strong className="mono" style={{ color: 'var(--accent)' }}>
                        {calculatePrice(v, squad).displayLabel}
                      </strong>
                    </div>
                  ))}
                </div>

                <div
                  className="mono"
                  style={{
                    padding: '8px 11px',
                    borderRadius: 9,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--line-soft)',
                    fontSize: 11.5,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  https://gdziegramy.pl/g/sobota-{activeSport}-{squad.players}os
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
                  <button type="button" className="pill-btn" onClick={() => setModalMode(null)}>
                    Zamknij
                  </button>
                  <button
                    type="button"
                    className="pill-btn accent"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `https://gdziegramy.pl/g/sobota-${activeSport}-{squad.players}os`
                      );
                      setCopiedFeedback(true);
                      setTimeout(() => {
                        setCopiedFeedback(false);
                        setModalMode(null);
                      }, 900);
                    }}
                  >
                    {copiedFeedback ? '✓ Skopiowano link!' : 'Kopiuj link do grupy'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
