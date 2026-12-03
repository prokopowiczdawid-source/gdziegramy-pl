import React, { useEffect, useRef } from 'react';
import {
  Star,
  Car,
  Box,
  Phone,
  ExternalLink,
  Clock,
  Ban
} from 'lucide-react';
import type { PlayDateFilter, SportId, SquadSettings, UserLocation, Venue } from '../core/types';
import { calculatePrice, calculateTravel } from '../core/geoEngine';
import { evaluateVenueAvailability, getSportContextualBadge } from '../core/scheduleEngine';
import { CourtBlueprintMedia, SportCourtPatternSvg } from './SportAtmosphere';

interface FeedProps {
  activeSport: SportId;
  venues: Venue[];
  selectedVenueId: string | null;
  userOrigin: UserLocation;
  playDate: PlayDateFilter;
  squad: SquadSettings;
  hiddenOutdoorCount: number;
  onShowOutdoor: () => void;
  onSelectVenue: (id: string | null) => void;
  onHoverVenue: (id: string | null) => void;
  onZoom3DComplex: (id: string) => void;
  onOpenBookingModal: (venue: Venue, slot?: string) => void;
}

export const VenueFeedList: React.FC<FeedProps> = ({
  activeSport,
  venues,
  selectedVenueId,
  userOrigin,
  playDate,
  squad,
  hiddenOutdoorCount,
  onShowOutdoor,
  onSelectVenue,
  onHoverVenue,
  onZoom3DComplex,
  onOpenBookingModal
}) => {
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!selectedVenueId) return;
    const node = cardRefs.current[selectedVenueId];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedVenueId]);

  return (
    <aside className="feed-pane" aria-label="Lista obiektów">
      {/* Subtle architectural sport court motif watermark in the background */}
      <div className="feed-ambient-watermark" aria-hidden="true">
        <SportCourtPatternSvg sport={activeSport} />
      </div>

      {venues.length === 0 && (
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            padding: '24px 18px',
            borderRadius: 16,
            background: 'var(--bg-surface)',
            border: '1px solid var(--line-soft)',
            textAlign: 'center',
            fontSize: 13,
            color: 'var(--ink-secondary)'
          }}
        >
          Brak otwartych obiektów krytych dla tych filtrów.
          {hiddenOutdoorCount > 0 && (
            <div style={{ marginTop: 10 }}>
              <button type="button" className="pill-btn accent" onClick={onShowOutdoor}>
                Pokaż obiekty zewnętrzne ({hiddenOutdoorCount})
              </button>
            </div>
          )}
        </div>
      )}

      {venues.map((venue) => {
        const price = calculatePrice(venue, squad);
        const travel = calculateTravel(userOrigin, venue);
        const avail = evaluateVenueAvailability(venue, playDate);
        const isSelected = venue.id === selectedVenueId;
        const contextualBadge = getSportContextualBadge(venue, activeSport);

        return (
          <article
            key={venue.id}
            ref={(el) => {
              cardRefs.current[venue.id] = el;
            }}
            className={`venue-card ${isSelected ? 'selected' : ''} ${!avail.isOpen ? 'is-closed-day' : ''}`}
            onClick={() => onSelectVenue(isSelected ? null : venue.id)}
            onMouseEnter={() => onHoverVenue(venue.id)}
            onMouseLeave={() => onHoverVenue(null)}
          >
            <div className="venue-media">
              {venue.realPhotoUrl &&
              !(
                activeSport !== 'all' &&
                activeSport !== 'basen' &&
                venue.sports[0] === 'basen'
              ) ? (
                <img src={venue.realPhotoUrl} alt={venue.name} loading="lazy" />
              ) : (
                <CourtBlueprintMedia venue={venue} activeSport={activeSport} />
              )}

              <div className="media-top-badges">
                <span className="frosted-chip">{contextualBadge}</span>
                {venue.googleRating !== null && (
                  <span className="frosted-chip" title="Zweryfikowana ocena z Google Maps">
                    <Star size={11} fill="#fbbf24" stroke="#fbbf24" />
                    {venue.googleRating.toFixed(1)}
                    <span style={{ opacity: 0.72, fontWeight: 500 }}>
                      ({venue.googleReviewsCount?.toLocaleString('pl-PL')})
                    </span>
                  </span>
                )}
              </div>

              <div className="media-distance-pill mono">
                <Car size={12} />
                <span>
                  {travel.carMinutes} min · {travel.roadDistanceKm} km
                </span>
              </div>
            </div>

            <div className="venue-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0 }}>
                  <h2 className="venue-title">{venue.shortName === venue.name ? venue.name : venue.name}</h2>
                  <div className="venue-subline">
                    {venue.district} · {venue.address.replace(/,?\s*\d{2}-\d{3}\s*Warszawa/i, '')}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div className="mono venue-price">{price.displayLabel}</div>
                  {venue.pricingMode !== 'free' && (
                    <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                      {price.totalPln} zł łącznie
                    </div>
                  )}
                </div>
              </div>

              {/* Day-Specific Availability Analysis */}
              {avail.isOpen ? (
                <div className="day-avail-row">
                  <span className={`avail-badge ${avail.statusTone === 'limited' ? 'tone-limited' : 'tone-open'}`}>
                    <Clock size={11} />
                    {avail.hoursLabel}
                  </span>

                  <div className="slot-chips-wrap">
                    {avail.suggestedSlots.slice(0, 3).map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        className="slot-chip"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectVenue(venue.id);
                          onOpenBookingModal(venue, slot);
                        }}
                        title="Kliknij, aby zapytać lub zarezerwować ten termin"
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="day-closed-row">
                  <span className="avail-badge tone-closed">
                    <Ban size={11} />
                    {avail.hoursLabel}
                  </span>
                  <span className="closed-reason-text">{avail.reasonLabel}</span>
                </div>
              )}

              {/* Progressive Disclosure: Inline Details ONLY when card is clicked (zero map clutter!) */}
              {isSelected && (
                <div className="venue-inline-drawer" onClick={(e) => e.stopPropagation()}>
                  <div className="drawer-specs-grid">
                    <div>
                      <span className="spec-label">Nawierzchnia</span>
                      <span>{venue.surface}</span>
                    </div>
                    <div>
                      <span className="spec-label">Parking i dojazd</span>
                      <span>{venue.parkingInfo}</span>
                    </div>
                    {venue.phone && (
                      <div>
                        <span className="spec-label">Kontakt</span>
                        <span>
                          <Phone size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                          {venue.phone}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="drawer-actions">
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => onZoom3DComplex(venue.id)}
                    >
                      <Box size={13} style={{ color: 'var(--accent)' }} />
                      <span>Bryła 3D na mapie</span>
                    </button>

                    <button
                      type="button"
                      className="pill-btn accent"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => onOpenBookingModal(venue)}
                    >
                      <span>Rezerwacja / Kontakt</span>
                    </button>

                    <a
                      href={venue.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="pill-btn"
                      style={{ padding: '0 10px', textDecoration: 'none' }}
                      title={`Oficjalna strona · ${venue.photoSourceLabel}`}
                    >
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </article>
        );
      })}

      {venues.length > 0 && hiddenOutdoorCount > 0 && (
        <button
          type="button"
          onClick={onShowOutdoor}
          style={{
            position: 'relative',
            zIndex: 2,
            padding: '10px 14px',
            borderRadius: 12,
            border: '1px dashed var(--court-line)',
            background: 'var(--bg-surface)',
            color: 'var(--ink-secondary)',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          Pokaż również obiekty odkryte ({hiddenOutdoorCount})
        </button>
      )}
    </aside>
  );
};
