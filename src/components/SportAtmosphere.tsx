import React from 'react';
import type { SportId, Venue } from '../core/types';
import { SPORT_CATEGORIES } from '../core/venuesData';

export const SportCourtPatternSvg: React.FC<{ sport: SportId; className?: string }> = ({
  sport,
  className
}) => {
  const stroke = 'currentColor';
  switch (sport) {
    case 'kosz':
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="12" width="368" height="236" stroke={stroke} strokeWidth="2" />
          {/* Paint Key ("Trumna" FIBA) */}
          <rect x="136" y="12" width="128" height="118" stroke={stroke} strokeWidth="2" />
          <circle cx="200" cy="130" r="42" stroke={stroke} strokeWidth="1.8" strokeDasharray="6 5" />
          <path d="M 158 130 A 42 42 0 0 0 242 130" stroke={stroke} strokeWidth="2" />
          {/* 3-Point Arc (6.75m) */}
          <path d="M 48 12 L 48 64 A 156 156 0 0 0 352 64 L 352 12" stroke={stroke} strokeWidth="2.2" />
          {/* Rim & Backboard */}
          <line x1="176" y1="28" x2="224" y2="28" stroke={stroke} strokeWidth="2.5" />
          <circle cx="200" cy="37" r="7" stroke={stroke} strokeWidth="2" />
          {/* Lane Hash Ticks */}
          <line x1="128" y1="56" x2="136" y2="56" stroke={stroke} strokeWidth="2" />
          <line x1="264" y1="56" x2="272" y2="56" stroke={stroke} strokeWidth="2" />
          <line x1="128" y1="88" x2="136" y2="88" stroke={stroke} strokeWidth="2" />
          <line x1="264" y1="88" x2="272" y2="88" stroke={stroke} strokeWidth="2" />
        </svg>
      );

    case 'padel':
    case 'rakiety':
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="16" width="352" height="228" stroke={stroke} strokeWidth="2.2" />
          {/* Net Mesh Line */}
          <line x1="200" y1="12" x2="200" y2="248" stroke={stroke} strokeWidth="2.6" strokeDasharray="4 3" />
          {/* Service Lines & T-Line */}
          <line x1="84" y1="16" x2="84" y2="244" stroke={stroke} strokeWidth="1.8" />
          <line x1="316" y1="16" x2="316" y2="244" stroke={stroke} strokeWidth="1.8" />
          <line x1="84" y1="130" x2="316" y2="130" stroke={stroke} strokeWidth="1.8" />
          {/* Glass Panel Marks */}
          <rect x="24" y="16" width="36" height="228" stroke={stroke} strokeWidth="1" opacity="0.5" />
          <rect x="340" y="16" width="36" height="228" stroke={stroke} strokeWidth="1" opacity="0.5" />
        </svg>
      );

    case 'pilka':
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="14" width="368" height="232" stroke={stroke} strokeWidth="2" />
          <line x1="200" y1="14" x2="200" y2="246" stroke={stroke} strokeWidth="1.8" />
          <circle cx="200" cy="130" r="42" stroke={stroke} strokeWidth="2" />
          <circle cx="200" cy="130" r="3" fill={stroke} />
          {/* Penalty Boxes */}
          <rect x="16" y="64" width="66" height="132" stroke={stroke} strokeWidth="2" />
          <rect x="318" y="64" width="66" height="132" stroke={stroke} strokeWidth="2" />
          <path d="M 82 102 A 34 34 0 0 1 82 158" stroke={stroke} strokeWidth="1.8" />
          <path d="M 318 102 A 34 34 0 0 0 318 158" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );

    case 'siatka':
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          <rect x="28" y="20" width="344" height="220" stroke={stroke} strokeWidth="2.2" />
          {/* Center Net Mesh */}
          <rect x="195" y="14" width="10" height="232" stroke={stroke} strokeWidth="1.6" />
          <line x1="200" y1="14" x2="200" y2="246" stroke={stroke} strokeWidth="1.2" strokeDasharray="3 3" />
          {/* 3m Attack Lines */}
          <line x1="140" y1="20" x2="140" y2="240" stroke={stroke} strokeWidth="1.8" strokeDasharray="7 5" />
          <line x1="260" y1="20" x2="260" y2="240" stroke={stroke} strokeWidth="1.8" strokeDasharray="7 5" />
        </svg>
      );

    case 'basen':
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          <rect x="18" y="18" width="364" height="224" stroke={stroke} strokeWidth="2" />
          {[55, 92, 130, 168, 205].map((y, idx) => (
            <g key={y}>
              <line x1="18" y1={y} x2="382" y2={y} stroke={stroke} strokeWidth="1.4" strokeDasharray="8 4" opacity="0.65" />
              {idx < 4 && (
                <>
                  <line x1="38" y1={y + 18} x2="352" y2={y + 18} stroke={stroke} strokeWidth="2.2" />
                  <line x1="38" y1={y + 11} x2="38" y2={y + 25} stroke={stroke} strokeWidth="2.2" />
                  <line x1="352" y1={y + 11} x2="352" y2={y + 25} stroke={stroke} strokeWidth="2.2" />
                </>
              )}
            </g>
          ))}
        </svg>
      );

    case 'fitness':
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          <rect x="20" y="18" width="360" height="224" stroke={stroke} strokeWidth="2" />
          {[74, 130, 186].map((y) => (
            <line key={y} x1="20" y1={y} x2="380" y2={y} stroke={stroke} strokeWidth="1.8" />
          ))}
          {[80, 140, 200, 260, 320].map((x) => (
            <line key={x} x1={x} y1="18" x2={x} y2="242" stroke={stroke} strokeWidth="1.2" strokeDasharray="4 6" />
          ))}
        </svg>
      );

    case 'wspinaczka':
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          <polygon points="20,240 95,30 210,85 150,240" stroke={stroke} strokeWidth="1.8" />
          <polygon points="95,30 290,22 210,85" stroke={stroke} strokeWidth="1.8" />
          <polygon points="210,85 290,22 380,145 275,240 150,240" stroke={stroke} strokeWidth="1.8" />
          <polygon points="290,22 382,35 380,145" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );

    case 'kalistenika':
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          {[36, 56, 76, 96, 114].map((r) => (
            <rect
              key={r}
              x={140 - r}
              y={130 - r}
              width={120 + r * 2}
              height={r * 2}
              rx={r}
              stroke={stroke}
              strokeWidth="1.6"
            />
          ))}
        </svg>
      );

    case 'sezon':
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          <rect x="20" y="18" width="360" height="224" rx="38" stroke={stroke} strokeWidth="2.2" />
          <line x1="145" y1="18" x2="145" y2="242" stroke={stroke} strokeWidth="2.2" />
          <line x1="255" y1="18" x2="255" y2="242" stroke={stroke} strokeWidth="2.2" />
          <line x1="200" y1="18" x2="200" y2="242" stroke={stroke} strokeWidth="1.6" strokeDasharray="6 4" />
          <circle cx="200" cy="130" r="34" stroke={stroke} strokeWidth="1.8" />
          <circle cx="88" cy="78" r="24" stroke={stroke} strokeWidth="1.6" />
          <circle cx="312" cy="78" r="24" stroke={stroke} strokeWidth="1.6" />
          <circle cx="88" cy="182" r="24" stroke={stroke} strokeWidth="1.6" />
          <circle cx="312" cy="182" r="24" stroke={stroke} strokeWidth="1.6" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 400 260" fill="none" className={className} aria-hidden="true">
          <rect x="20" y="18" width="360" height="224" stroke={stroke} strokeWidth="1.8" />
          <circle cx="200" cy="130" r="52" stroke={stroke} strokeWidth="1.8" />
          <line x1="200" y1="18" x2="200" y2="242" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
  }
};

export const SportCharacterBanner: React.FC<{
  sport: SportId;
  count: number;
  verifiedCount: number;
  osmCount: number;
  osmLoading?: boolean;
  includeOsmLive: boolean;
  onToggleOsmLive: () => void;
  hiddenOutdoorCount?: number;
  onShowOutdoor?: () => void;
  originLabel: string;
}> = ({
  sport,
  count,
  verifiedCount,
  osmCount,
  osmLoading,
  includeOsmLive,
  onToggleOsmLive,
  hiddenOutdoorCount = 0,
  onShowOutdoor,
  originLabel
}) => {
  const meta = SPORT_CATEGORIES.find((c) => c.id === sport) || SPORT_CATEGORIES[0];
  return (
    <div className="court-character-banner">
      <div className="court-banner-watermark">
        <SportCourtPatternSvg sport={sport} />
      </div>
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div>
            <div className="court-banner-eyebrow">{meta.courtThemeLabel}</div>
            <div style={{ fontSize: 14, fontWeight: 800, marginTop: 1 }}>
              {meta.label} · <span style={{ color: 'var(--accent)' }}>{count} obiektów</span>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
              Od: <strong>{originLabel}</strong> · {verifiedCount} flagowych z cennikiem
              {includeOsmLive && osmCount > 0 ? ` + ${osmCount} z OpenStreetMap` : ''}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            onClick={onToggleOsmLive}
            style={{
              border: `1px solid ${includeOsmLive ? 'var(--accent)' : 'var(--line-strong)'}`,
              background: includeOsmLive ? 'var(--accent-soft)' : 'var(--bg-surface)',
              color: includeOsmLive ? 'var(--accent)' : 'var(--ink-secondary)',
              borderRadius: 999,
              padding: '3px 9px',
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer'
            }}
            title="Automatycznie dociąga lokalne boiska, Orliki, baseny i kluby z bazy OpenStreetMap wokół wybranej ulicy w całej Polsce"
          >
            {osmLoading
              ? '⟳ Pobieranie bazy OSM Polska...'
              : includeOsmLive
              ? `✓ Baza OSM Polska Live (${osmCount > 0 ? `+${osmCount}` : 'aktywna'})`
              : '+ Włącz bazę OSM Polska Live'}
          </button>

          {hiddenOutdoorCount > 0 && onShowOutdoor && (
            <button
              type="button"
              onClick={onShowOutdoor}
              style={{
                border: '1px dashed var(--court-line)',
                background: 'var(--bg-surface)',
                color: 'var(--ink-secondary)',
                borderRadius: 999,
                padding: '3px 9px',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              + {hiddenOutdoorCount} odkrytych (wyłącz „Pod dachem”)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const CourtBlueprintMedia: React.FC<{ venue: Venue; activeSport: SportId }> = ({
  venue,
  activeSport
}) => {
  const sportToDraw = activeSport !== 'all' ? activeSport : venue.sports[0];
  return (
    <div className="blueprint-media-fallback">
      <SportCourtPatternSvg sport={sportToDraw} className="blueprint-svg-lines" />
    </div>
  );
};
