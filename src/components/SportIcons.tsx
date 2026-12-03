import React from 'react';
import type { SportId } from '../core/types';

export const SportIcon: React.FC<{ sport: SportId; size?: number }> = ({ sport, size = 17 }) => {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const
  };

  switch (sport) {
    case 'kosz':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3v18M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8" />
        </svg>
      );

    case 'padel':
      // Distinct perforated Padel Pala (solid teardrop head + 4 holes + handle)
      return (
        <svg {...props}>
          <path d="M12 2.8c4.2 0 7.2 3.1 7.2 7.2 0 3.3-2.1 5.9-5 6.8L13 21.2h-2l-1.2-4.4c-2.9-.9-5-3.5-5-6.8 0-4.1 3-7.2 7.2-7.2z" />
          <circle cx="10.2" cy="8.5" r="0.7" fill="currentColor" />
          <circle cx="13.8" cy="8.5" r="0.7" fill="currentColor" />
          <circle cx="10.2" cy="11.6" r="0.7" fill="currentColor" />
          <circle cx="13.8" cy="11.6" r="0.7" fill="currentColor" />
        </svg>
      );

    case 'rakiety':
      // Strung Tennis / Squash Racket with string mesh + ball
      return (
        <svg {...props}>
          <ellipse cx="9.8" cy="9.8" rx="6.2" ry="7.2" transform="rotate(-45 9.8 9.8)" />
          <path d="M14.3 14.3L20.5 20.5M6.8 9.8l6-6M7.8 12.8l6-6" />
          <circle cx="19" cy="6.5" r="2.1" />
        </svg>
      );

    case 'pilka':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="12 7.6 15.4 10.1 14.1 14.1 9.9 14.1 8.6 10.1" />
          <path d="M12 3v4.6M19.8 9.3l-4.4.8M16.9 19.3l-2.8-5.2M7.1 19.3l2.8-5.2M4.2 9.3l4.4.8" />
        </svg>
      );

    case 'siatka':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3c4.2 3.2 5.4 8.5 3 13.5M3.5 15C7.8 16.2 13 14.8 16.5 11M7.5 4.2C6.8 9 8.8 13.5 13.5 16" />
        </svg>
      );

    case 'walki':
      // Boxing Glove silhouette (padded fist + thumb + wrist cuff)
      return (
        <svg {...props}>
          <path d="M8 15V9.5a4.5 4.5 0 0 1 9 0V13a3 3 0 0 1-3 3H8z" />
          <path d="M8 10.5H6.5a2 2 0 0 0-2 2v1a2.5 2.5 0 0 0 2.5 2.5H8" />
          <rect x="7.5" y="16" width="7.5" height="4" rx="1" />
        </svg>
      );

    case 'fitness':
      return (
        <svg {...props}>
          <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
        </svg>
      );

    case 'joga':
      // Lotus / Mindful Balance emblem
      return (
        <svg {...props}>
          <path d="M12 4.5c2.4 3.2 3.2 6.8 0 10.5-3.2-3.7-2.4-7.3 0-10.5z" />
          <path d="M12 15c3.2-2.8 6.4-2.8 8.2-.5-1.2 3.3-4.3 5-8.2 5s-7-1.7-8.2-5c1.8-2.3 5-2.3 8.2.5z" />
        </svg>
      );

    case 'wspinaczka':
      return (
        <svg {...props}>
          <path d="M3.5 20L10.2 5.5l4.6 8 2.9-4.5L21 20H3.5z" />
          <circle cx="15.5" cy="5.5" r="1.6" />
        </svg>
      );

    case 'basen':
      return (
        <svg {...props}>
          <path d="M2.5 15.5c1.5 1.3 3.2 1.3 4.7 0 1.6-1.3 3.2-1.3 4.8 0 1.6 1.3 3.2 1.3 4.8 0 1.5-1.3 3.1-1.3 4.7 0" />
          <path d="M2.5 19.5c1.5 1.3 3.2 1.3 4.7 0 1.6-1.3 3.2-1.3 4.8 0 1.6 1.3 3.2 1.3 4.8 0 1.5-1.3 3.1-1.3 4.7 0" />
          <circle cx="9" cy="7" r="2" />
          <path d="M5.5 12l4.2-2.6 4.8 2.1" />
        </svg>
      );

    case 'kalistenika':
      // Pull-up bar & gymnastic rings
      return (
        <svg {...props}>
          <path d="M3 5h18M5 5v15M19 5v15M9.5 5v5.5M14.5 5v5.5" />
          <circle cx="9.5" cy="12.5" r="2" />
          <circle cx="14.5" cy="12.5" r="2" />
        </svg>
      );

    case 'sezon':
      // Ice skate boot + steel blade
      return (
        <svg {...props}>
          <path d="M6 4h5v5.5l5.5 2.5c1.5.7 2.5 2 2.5 3.5V17H6V4z" />
          <path d="M3.5 20.5h15.5c1.2 0 2-.8 2-2" />
          <path d="M8 17v3.5M15 17v3.5" />
        </svg>
      );

    default:
      // Clean 4-tile sport overview emblem
      return (
        <svg {...props}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
        </svg>
      );
  }
};
