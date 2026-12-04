import React, { useEffect, useRef } from 'react';
import {
  Star,
  Car,
  Box,
  Phone,
  ExternalLink,
  Clock,
  Ban,
  CreditCard,
  Trash2,
  Map as MapIcon,
  Sparkles
} from 'lucide-react';
import type {
  LangCode,
  PlayDateFilter,
  SportId,
  SquadSettings,
  UserLocation,
  Venue
} from '../core/types';
import { calculateTravel } from '../core/geoEngine';
import {
  evaluateCardPricing,
  hasEquipmentRental,
  isEnglishFriendlyVenue
} from '../core/cardValidator';
import { UI_TEXT } from '../core/i18n';
import { evaluateVenueAvailability, getSportContextualBadge } from '../core/scheduleEngine';
import { sanitizeHttpUrl } from '../core/security';
import { trackEvent } from '../core/analytics';
import { SportCourtPatternSvg } from './SportAtmosphere';
import { SportIcon } from './SportIcons';

interface FeedProps {
  lang: LangCode;
  activeSport: SportId;
  venues: Venue[];
  selectedVenueId: string | null;
  userOrigin: UserLocation;
  playDate: PlayDateFilter;
  squad: SquadSettings;
  hiddenOutdoorCount: number;
  hiddenByCardCount: number;
  map3dUnavailable?: boolean;
  mapCollapsed?: boolean;
  onShowMap?: () => void;
  onShowAllSports?: () => void;
  onShowOutdoor: () => void;
  onResetCardFilter: () => void;
  onSelectVenue: (id: string | null) => void;
  onHoverVenue: (id: string | null) => void;
  onZoom3DComplex: (id: string) => void;
  onOpenBookingModal: (venue: Venue, slot?: string) => void;
  onOpenSubmitModal: (venue?: Venue) => void;
  onDeleteCustomVenue?: (id: string) => void;
  onOpenPrivacyModal?: () => void;
}

export const VenueFeedList: React.FC<FeedProps> = ({
  lang,
  activeSport,
  venues,
  selectedVenueId,
  userOrigin,
  playDate,
  squad,
  hiddenOutdoorCount,
  hiddenByCardCount,
  map3dUnavailable = false,
  mapCollapsed = false,
  onShowMap,
  onShowAllSports,
  onShowOutdoor,
  onResetCardFilter,
  onSelectVenue,
  onHoverVenue,
  onZoom3DComplex,
  onOpenBookingModal,
  onOpenSubmitModal,
  onDeleteCustomVenue,
  onOpenPrivacyModal
}) => {
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const [visibleCount, setVisibleCount] = React.useState(45);
  const t = UI_TEXT[lang];

  useEffect(() => {
    setVisibleCount(45);
  }, [activeSport, userOrigin.lat, userOrigin.lng]);

  useEffect(() => {
    if (!selectedVenueId) return;
    const idx = venues.findIndex((v) => v.id === selectedVenueId);
    if (idx >= visibleCount) {
      setVisibleCount(idx + 10);
    }
    const node = cardRefs.current[selectedVenueId];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedVenueId, venues, visibleCount]);

  const displayedVenues = venues.slice(0, visibleCount);
  const remainingCount = Math.max(0, venues.length - displayedVenues.length);
  const activeCityLabel = userOrigin.cityName || 'Warszawa';

  return (
    <aside className="feed-pane" aria-label={lang === 'en' ? 'Venues list' : 'Lista obiektów'}>
      {/* Subtle architectural sport court motif watermark in the background */}
      <div className="feed-ambient-watermark" aria-hidden="true">
        <SportCourtPatternSvg sport={activeSport} />
      </div>

      {/* Tactile sheet header separating list from framed map on mobile */}
      <div className="feed-sheet-bar">
        <span className="sheet-drag-pill" aria-hidden="true" />
        <div className="feed-sheet-meta">
          <span>
            {venues.length}{' '}
            {lang === 'en'
              ? venues.length === 1
                ? 'venue'
                : 'venues'
              : venues.length === 1
              ? 'obiekt'
              : venues.length >= 2 && venues.length <= 4
              ? 'obiekty'
              : 'obiektów'}{' '}
            · {activeCityLabel}
          </span>
          {activeSport !== 'all' && onShowAllSports && (
            <button
              type="button"
              onClick={onShowAllSports}
              style={{
                border: 'none',
                background: 'transparent',
                padding: 0,
                fontSize: 11.5,
                fontWeight: 700,
                color: 'var(--accent)',
                cursor: 'pointer'
              }}
            >
              {lang === 'en' ? 'Show all sports' : 'Pokaż wszystkie sporty'}
            </button>
          )}
        </div>
      </div>

      {mapCollapsed && onShowMap && (
        <div style={{ position: 'relative', zIndex: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 12, background: 'var(--bg-surface)', border: '1px solid var(--line-soft)', fontSize: 12 }}>
          <span style={{ color: 'var(--ink-secondary)', fontWeight: 600 }}>
            {lang === 'en' ? 'Map hidden (2D unavailable/collapsed)' : 'Mapa zwinięta — pełny widok listy'}
          </span>
          <button type="button" className="pill-btn" style={{ height: 28, padding: '0 10px' }} onClick={onShowMap}>
            <MapIcon size={13} />
            <span>{lang === 'en' ? 'Show map' : 'Pokaż mapę'}</span>
          </button>
        </div>
      )}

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
          {t.noVenues}
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
            {activeSport !== 'all' && onShowAllSports && (
              <button type="button" className="pill-btn accent" onClick={onShowAllSports}>
                {lang === 'en' ? 'Show all sports nearby' : 'Pokaż wszystkie sporty w okolicy'}
              </button>
            )}
            {hiddenByCardCount > 0 && (
              <button type="button" className="pill-btn accent" onClick={onResetCardFilter}>
                {t.resetCardFilter} ({hiddenByCardCount})
              </button>
            )}
            {hiddenOutdoorCount > 0 && (
              <button type="button" className="pill-btn" onClick={onShowOutdoor}>
                {t.showOutdoor} ({hiddenOutdoorCount})
              </button>
            )}
          </div>
        </div>
      )}

      {displayedVenues.map((venue, idx) => {
        const price = evaluateCardPricing(venue, squad, lang);
        const travel = calculateTravel(userOrigin, venue);
        const avail = evaluateVenueAvailability(venue, playDate, lang);
        const isSelected = venue.id === selectedVenueId;
        const contextualBadge = getSportContextualBadge(venue, activeSport, lang);
        const rentalOk = hasEquipmentRental(venue);
        const englishOk = isEnglishFriendlyVenue(venue);

        const cityEscaped = (venue.city || 'Warszawa').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const cleanAddress = venue.address
          .replace(new RegExp(`,?\\s*(?:\\d{2}-\\d{3}\\s+)?${cityEscaped}$`, 'i'), '')
          .replace(/,?\s*\d{2}-\d{3}\s+[A-ZĄĆĘŁŃÓŚŹŻa-ząćęłńóśźż-]+$/i, '')
          .trim();

        const isCustomLocal = venue.id.startsWith('custom-');
        const hasRealPhoto = Boolean(
          venue.realPhotoUrl &&
            !(activeSport !== 'all' && activeSport !== 'basen' && venue.sports[0] === 'basen')
        );
        const kickerText = isCustomLocal
          ? lang === 'en'
            ? 'Local entry'
            : 'Wpis lokalny'
          : contextualBadge;

        const topPickVerdict =
          idx === 0 && avail.isOpen
            ? venue.pricingMode === 'free'
              ? lang === 'en'
                ? `Top pick today · Closest free spot (${travel.carMinutes} min), open ${avail.hoursLabel}`
                : `Polecane na dziś · Najbliższe bezpłatne miejsce (${travel.carMinutes} min), ${avail.hoursLabel}`
              : price.cardBenefitApplied && price.savedByCardsPln > 0
              ? lang === 'en'
                ? `Top pick today · Saves ${price.savedByCardsPln} zł with card · ${travel.carMinutes} min away`
                : `Polecane na dziś · Z kartą oszczędzasz ${price.savedByCardsPln} zł · ${travel.carMinutes} min drogi`
              : lang === 'en'
              ? `Top pick today · Closest open venue (${travel.carMinutes} min · ${travel.roadDistanceKm} km)`
              : `Polecane na dziś · Najbliżej Ciebie (${travel.carMinutes} min · ${travel.roadDistanceKm} km), otwarte`
            : null;

        return (
          <article
            key={venue.id}
            ref={(el) => {
              cardRefs.current[venue.id] = el;
            }}
            tabIndex={0}
            aria-expanded={isSelected}
            className={`venue-card ${isSelected ? 'selected' : ''} ${!avail.isOpen ? 'is-closed-day' : ''}`}
            onClick={() => onSelectVenue(isSelected ? null : venue.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectVenue(isSelected ? null : venue.id);
              }
            }}
            onMouseEnter={() => onHoverVenue(venue.id)}
            onMouseLeave={() => onHoverVenue(null)}
          >
            {hasRealPhoto && venue.realPhotoUrl ? (
              <div className="venue-media">
                <img src={venue.realPhotoUrl} alt={venue.name} loading="lazy" />

                <div className="media-top-badges">
                  <span className={`frosted-chip ${venue.pricingMode === 'free' ? 'is-public-free' : ''}`}>
                    {kickerText}
                  </span>
                  {venue.googleRating !== null && (
                    <span
                      className="frosted-chip"
                      title={lang === 'en' ? 'Verified Google Maps rating' : 'Zweryfikowana ocena z Google Maps'}
                    >
                      <Star size={11} fill="#fbbf24" stroke="#fbbf24" />
                      {venue.googleRating.toFixed(1)}
                      <span style={{ opacity: 0.72, fontWeight: 500 }}>
                        ({venue.googleReviewsCount?.toLocaleString(lang === 'en' ? 'en-US' : 'pl-PL')})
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
            ) : (
              <div className="venue-compact-header">
                <div className="venue-compact-left">
                  <span
                    className={`venue-compact-emblem ${
                      venue.pricingMode === 'free' ? 'is-free' : ''
                    }`}
                  >
                    <SportIcon sport={venue.sports[0] || activeSport} size={17} />
                  </span>
                  <span className="venue-compact-kicker">{kickerText}</span>
                </div>
                <div className="venue-compact-right">
                  {venue.googleRating !== null && (
                    <span className="compact-rating-pill mono">
                      <Star size={10} fill="#eab308" stroke="#eab308" />
                      {venue.googleRating.toFixed(1)}
                    </span>
                  )}
                  <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Car size={11} />
                    {travel.carMinutes} min · {travel.roadDistanceKm} km
                  </span>
                </div>
              </div>
            )}

            <div className="venue-body">
              {topPickVerdict && (
                <div className="ai-verdict-strip">
                  <Sparkles size={13} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 1 }} />
                  <span>{topPickVerdict}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                <div style={{ minWidth: 0 }}>
                  <h2 className="venue-title">{venue.name}</h2>
                  <div className="venue-subline">
                    {venue.city && venue.city !== 'Warszawa' && venue.city !== venue.district
                      ? `${venue.city} · `
                      : ''}
                    {venue.district} · {cleanAddress}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <div
                    className="mono venue-price"
                    style={venue.pricingMode === 'free' ? { color: '#15803d' } : undefined}
                  >
                    {price.baseDisplayLabel}
                  </div>
                  {price.showGroupTotal && price.baseTotalPln ? (
                    <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                      {price.baseTotalPln} zł {t.totalPrice}
                    </div>
                  ) : null}
                  {price.cardBenefitApplied && price.cardDisplayLabel && (
                    <span
                      className="card-price-chip mono"
                      title={
                        venue.pricingMode === 'court'
                          ? lang === 'en'
                            ? 'Group average per person after card discount'
                            : 'Średnio na osobę po rabacie karty na kort/halę'
                          : lang === 'en'
                          ? 'Price with your active card'
                          : 'Cena z Twoją kartą'
                      }
                    >
                      <CreditCard size={10} />
                      <span>
                        {venue.pricingMode === 'court'
                          ? price.cardDisplayLabel
                          : `${price.cardDisplayLabel} ${lang === 'en' ? 'card' : 'z kartą'}`}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {/* Benefit card status & compact EN / Rental signal */}
              {(price.cardStatusBadge || (lang === 'en' && englishOk) || rentalOk) && (
                <div className="card-benefit-row">
                  {price.cardStatusBadge && (
                    <span
                      className={`benefit-status-pill ${
                        price.cardAccepted ? 'is-accepted' : 'is-excluded'
                      }`}
                    >
                      <CreditCard size={11} />
                      <span>{price.cardStatusBadge}</span>
                    </span>
                  )}
                  {lang === 'en' && englishOk && (
                    <span className="utility-micro-pill is-en">{t.enBadge}</span>
                  )}
                  {rentalOk && squad.equipmentRentalOnly && (
                    <span className="utility-micro-pill">{t.rentalBadge}</span>
                  )}
                </div>
              )}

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
                        title={
                          lang === 'en'
                            ? 'Click to inquire or split cost for this slot'
                            : 'Kliknij, aby zapytać lub policzyć zrzutkę na ten termin'
                        }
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

              {/* Progressive Disclosure: Inline Details ONLY when card is clicked */}
              {isSelected && (
                <div className="venue-inline-drawer" onClick={(e) => e.stopPropagation()}>
                  {price.cardRuleDetail && (
                    <div
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: 'var(--ink-primary)',
                        padding: '6px 10px',
                        borderRadius: 9,
                        background: 'var(--bg-subtle)'
                      }}
                    >
                      {price.cardRuleDetail}
                    </div>
                  )}

                  <div className="drawer-specs-grid">
                    <div>
                      <span className="spec-label">{t.surface}</span>
                      <span>{venue.surface}</span>
                    </div>
                    <div>
                      <span className="spec-label">{t.parking}</span>
                      <span>{venue.parkingInfo}</span>
                    </div>
                    {venue.phone && (
                      <div>
                        <span className="spec-label">{t.contact}</span>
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
                      disabled={map3dUnavailable}
                      title={
                        map3dUnavailable
                          ? lang === 'en'
                            ? '3D building view requires WebGL in your browser (2D map is active)'
                            : 'Widok bryły 3D wymaga WebGL (aktywna jest mapa 2D)'
                          : t.zoom3d
                      }
                      style={{
                        flex: 1,
                        justifyContent: 'center',
                        opacity: map3dUnavailable ? 0.58 : 1,
                        cursor: map3dUnavailable ? 'not-allowed' : 'pointer'
                      }}
                      onClick={() => !map3dUnavailable && onZoom3DComplex(venue.id)}
                    >
                      <Box size={13} style={{ color: 'var(--accent)' }} />
                      <span>
                        {map3dUnavailable
                          ? lang === 'en'
                            ? '3D needs WebGL'
                            : '3D wymaga WebGL'
                          : t.zoom3d}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="pill-btn accent"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => onOpenBookingModal(venue)}
                    >
                      <span>{t.reserveOrContact}</span>
                    </button>

                    {(() => {
                      const safeOfficialUrl = sanitizeHttpUrl(venue.officialUrl);
                      return safeOfficialUrl && !safeOfficialUrl.includes('openstreetmap.org') ? (
                        <a
                          href={safeOfficialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackEvent('outbound_website_click', {
                              venueId: venue.id,
                              sport: venue.sports[0]
                            })
                          }
                          className="pill-btn"
                          style={{ padding: '0 10px', textDecoration: 'none' }}
                          title={`${t.openWebsite} · ${venue.photoSourceLabel}`}
                        >
                          <ExternalLink size={13} />
                        </a>
                      ) : (
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            `${venue.name} ${venue.address}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackEvent('outbound_maps_click', {
                              venueId: venue.id,
                              sport: venue.sports[0]
                            })
                          }
                          className="pill-btn"
                          style={{ padding: '0 10px', textDecoration: 'none' }}
                          title={t.googlePhotosBtn}
                        >
                          <ExternalLink size={13} />
                          <span style={{ fontSize: 11 }}>{t.googlePhotosShort}</span>
                        </a>
                      );
                    })()}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: 11 }}>
                    {!venue.officialUrl.includes('openstreetmap.org') && !venue.realPhotoUrl ? (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          `${venue.name} ${venue.address}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent('outbound_maps_click', {
                            venueId: venue.id,
                            sport: venue.sports[0]
                          })
                        }
                        style={{ color: 'var(--accent)', fontWeight: 600, textDecoration: 'none' }}
                      >
                        {t.googlePhotosBtn} ↗
                      </a>
                    ) : (
                      <span />
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {isCustomLocal && onDeleteCustomVenue && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomVenue(venue.id)}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            padding: 0,
                            fontSize: 11,
                            fontWeight: 700,
                            color: 'var(--rose)',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          <Trash2 size={11} />
                          <span>{lang === 'en' ? 'Delete local' : 'Usuń lokalny wpis'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenSubmitModal(venue)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          fontSize: 11,
                          fontWeight: 600,
                          color: 'var(--ink-muted)',
                          cursor: 'pointer',
                          textDecoration: 'underline'
                        }}
                      >
                        {t.claimVenueLink}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </article>
        );
      })}

      {remainingCount > 0 && (
        <button
          type="button"
          onClick={() => setVisibleCount((c) => c + 50)}
          style={{
            position: 'relative',
            zIndex: 2,
            padding: '10px 14px',
            borderRadius: 12,
            border: '1px solid var(--line-strong)',
            background: 'var(--bg-surface)',
            color: 'var(--ink-primary)',
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          {lang === 'en'
            ? `Show more venues (+${remainingCount})`
            : `Pokaż więcej obiektów (+${remainingCount})`}
        </button>
      )}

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
          {t.showOutdoor} ({hiddenOutdoorCount})
        </button>
      )}

      {onOpenPrivacyModal && (
        <footer
          style={{
            position: 'relative',
            zIndex: 2,
            padding: '10px 4px 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            fontSize: 11,
            color: 'var(--ink-muted)'
          }}
        >
          <span>© MoveToday.pl · Dane mapowe © OpenStreetMap</span>
          <button
            type="button"
            onClick={onOpenPrivacyModal}
            style={{
              border: 'none',
              background: 'transparent',
              padding: 0,
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--ink-secondary)',
              textDecoration: 'underline',
              cursor: 'pointer'
            }}
          >
            {lang === 'en' ? 'Privacy & Data' : 'Prywatność i RODO'}
          </button>
        </footer>
      )}
    </aside>
  );
};
