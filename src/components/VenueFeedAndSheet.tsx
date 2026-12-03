import React, { useState } from 'react';
import {
  Star,
  Car,
  TrainFront,
  Box,
  Phone,
  Check,
  Plus,
  Flame,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import type { SportId, SquadSettings, UserLocation, Venue } from '../core/types';
import { calculatePrice, calculateTravel } from '../core/geoEngine';
import { CourtBlueprintMedia, SportCharacterBanner } from './SportAtmosphere';

interface FeedProps {
  activeSport: SportId;
  venues: Venue[];
  verifiedCount: number;
  osmCount: number;
  osmLoading: boolean;
  includeOsmLive: boolean;
  onToggleOsmLive: () => void;
  hiddenOutdoorCount: number;
  onShowOutdoor: () => void;
  selectedVenueId: string | null;
  userOrigin: UserLocation;
  squad: SquadSettings;
  pollIds: string[];
  onSelectVenue: (id: string) => void;
  onHoverVenue: (id: string | null) => void;
  onZoom3DComplex: (id: string) => void;
  onTogglePoll: (id: string) => void;
}

export const VenueFeedList: React.FC<FeedProps> = ({
  activeSport,
  venues,
  verifiedCount,
  osmCount,
  osmLoading,
  includeOsmLive,
  onToggleOsmLive,
  hiddenOutdoorCount,
  onShowOutdoor,
  selectedVenueId,
  userOrigin,
  squad,
  pollIds,
  onSelectVenue,
  onHoverVenue,
  onZoom3DComplex,
  onTogglePoll
}) => {
  return (
    <aside className="feed-pane" aria-label="Lista zweryfikowanych obiektów">
      <SportCharacterBanner
        sport={activeSport}
        count={venues.length}
        verifiedCount={verifiedCount}
        osmCount={osmCount}
        osmLoading={osmLoading}
        includeOsmLive={includeOsmLive}
        onToggleOsmLive={onToggleOsmLive}
        hiddenOutdoorCount={hiddenOutdoorCount}
        onShowOutdoor={onShowOutdoor}
        originLabel={userOrigin.label}
      />

      {venues.length === 0 && (
        <div
          style={{
            padding: 22,
            borderRadius: 16,
            background: 'var(--bg-surface)',
            border: '1.5px dashed var(--court-line)',
            textAlign: 'center',
            fontSize: 12.5,
            color: 'var(--ink-secondary)'
          }}
        >
          Brak obiektów spełniających kryteria w tym promieniu. Kliknij na mapie <strong>do 12 km</strong> lub <strong>Cała Warszawa</strong>, albo wyłącz filtr „Pod dachem”.
        </div>
      )}

      {venues.map((venue) => {
        const price = calculatePrice(venue, squad);
        const travel = calculateTravel(userOrigin, venue);
        const isSelected = venue.id === selectedVenueId;
        const inPoll = pollIds.includes(venue.id);

        const statusClass =
          venue.availabilityState === 'live'
            ? 'status-live'
            : venue.availabilityState === 'schedule'
            ? 'status-schedule'
            : 'status-crowd';

        return (
          <article
            key={venue.id}
            className={`venue-card ${isSelected ? 'selected' : ''}`}
            onClick={() => onSelectVenue(venue.id)}
            onMouseEnter={() => onHoverVenue(venue.id)}
            onMouseLeave={() => onHoverVenue(null)}
          >
            <div className="venue-media">
              {venue.realPhotoUrl ? (
                <img src={venue.realPhotoUrl} alt={venue.name} loading="lazy" />
              ) : (
                <CourtBlueprintMedia venue={venue} activeSport={activeSport} />
              )}

              <div className="media-top-badges">
                <span className="frosted-chip">{venue.shelterBadge}</span>
                {venue.googleRating !== null && (
                  <span className="frosted-chip" title="Ocena i liczba opinii z Google Maps">
                    <Star size={11} fill="#fbbf24" stroke="#fbbf24" />
                    {venue.googleRating.toFixed(1)}
                    <span style={{ opacity: 0.78, fontWeight: 500 }}>
                      ({venue.googleReviewsCount?.toLocaleString('pl-PL')} Google)
                    </span>
                  </span>
                )}
              </div>

              <div className="media-distance-pill mono">
                <Car size={12} />
                <span>
                  {travel.roadDistanceKm} km · {travel.carMinutes} min
                </span>
              </div>

              <div className="photo-source-tag" title={venue.photoSourceLabel}>
                {venue.photoSourceLabel}
              </div>
            </div>

            <div className="venue-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 800, lineHeight: 1.25 }}>
                    {venue.name}
                  </h2>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                    {venue.address} · {venue.temperatureInfo}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="mono" style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--accent)' }}>
                    {price.displayLabel}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    {venue.pricingMode === 'free'
                      ? 'wstęp 0 zł'
                      : `łącznie ${price.totalPln} zł`}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                <span className={`status-pill ${statusClass}`}>● {venue.availabilityHeadline}</span>
                {venue.openMatchSos && (
                  <span className="status-pill status-schedule">
                    <Flame size={11} /> +{venue.openMatchSos.missingPlayers} do gry ({venue.openMatchSos.timeLabel})
                  </span>
                )}
              </div>

              <div
                className="court-dashed-divider"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="pill-btn"
                    style={{ height: 29, padding: '0 9px', fontSize: 11.5 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectVenue(venue.id);
                      onZoom3DComplex(venue.id);
                    }}
                  >
                    <Box size={12} style={{ color: 'var(--accent)' }} />
                    <span>Bryły 3D</span>
                  </button>

                  <a
                    href={venue.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="pill-btn"
                    style={{ height: 29, padding: '0 9px', fontSize: 11.5, textDecoration: 'none' }}
                    onClick={(e) => e.stopPropagation()}
                    title="Otwórz oficjalną stronę i cennik placówki"
                  >
                    <ExternalLink size={11} />
                    <span>WWW obiektu</span>
                  </a>
                </div>

                <button
                  type="button"
                  className={`pill-btn ${inPoll ? 'active' : ''}`}
                  style={{ height: 29, padding: '0 9px', fontSize: 11.5 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePoll(venue.id);
                  }}
                >
                  {inPoll ? <Check size={12} /> : <Plus size={12} />}
                  <span>{inPoll ? 'W ankiecie' : 'Ankieta'}</span>
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </aside>
  );
};

interface InspectorProps {
  venue: Venue;
  userOrigin: UserLocation;
  squad: SquadSettings;
  onZoom3D: () => void;
  onOpenBookingModal: () => void;
}

export const FloatingVenueInspector: React.FC<InspectorProps> = ({
  venue,
  userOrigin,
  squad,
  onZoom3D,
  onOpenBookingModal
}) => {
  const [expanded, setExpanded] = useState(false);
  const price = calculatePrice(venue, squad);
  const travel = calculateTravel(userOrigin, venue);

  return (
    <div className="venue-detail-card-float" role="region" aria-label="Wybrany ośrodek na mapie">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {venue.categoryLabel}
          </div>
          <h3 style={{ margin: '1px 0 3px', fontSize: 15, fontWeight: 800, lineHeight: 1.25 }}>
            {venue.name}
          </h3>
          <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span>
              <Car size={12} style={{ verticalAlign: '-2px', marginRight: 3 }} />
              <strong>{travel.roadDistanceKm} km</strong> ({travel.carMinutes} min)
            </span>
            <span>
              <TrainFront size={12} style={{ verticalAlign: '-2px', marginRight: 3 }} />
              {travel.transitMinutes} min komunikacją
            </span>
            <span>
              <Phone size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
              {venue.phone}
            </span>
          </div>
        </div>

        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div className="mono" style={{ fontSize: 16.5, fontWeight: 800, color: 'var(--accent)' }}>
            {price.displayLabel}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--ink-secondary)',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
              padding: '2px 0',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3
            }}
          >
            {expanded ? (
              <>
                Mniej <ChevronDown size={13} />
              </>
            ) : (
              <>
                Parametry <ChevronUp size={13} />
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div
          style={{
            margin: '9px 0 4px',
            padding: '8px 10px',
            borderRadius: 10,
            background: 'var(--bg-subtle)',
            border: '1px dashed var(--court-line)',
            fontSize: 11.5,
            display: 'grid',
            gap: 3
          }}
        >
          <div>
            <strong>Nawierzchnia:</strong> {venue.surface}
          </div>
          <div>
            <strong>Infrastruktura:</strong> {venue.equipmentNote}
          </div>
          <div>
            <strong>Parking:</strong> {venue.parkingInfo}
          </div>
        </div>
      )}

      <div
        className="court-dashed-divider"
        style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 9 }}
      >
        <button type="button" className="pill-btn" onClick={onZoom3D} style={{ flex: 1, justifyContent: 'center', height: 32 }}>
          <Box size={14} style={{ color: 'var(--accent)' }} />
          <span>Zbliż 3D ({venue.sectors3D.length} bryły)</span>
        </button>

        <button
          type="button"
          className="pill-btn accent"
          onClick={onOpenBookingModal}
          style={{ flex: 1, justifyContent: 'center', height: 32 }}
        >
          <span>
            {venue.availabilityState === 'schedule'
              ? 'Zapytaj OSiR 1-klik'
              : 'Rezerwuj & Zrzutka'}
          </span>
        </button>
      </div>
    </div>
  );
};
