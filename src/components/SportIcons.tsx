import React from 'react';
import type { SportId } from '../core/types';

export const SportIcon: React.FC<{ sport: SportId; size?: number }> = ({ sport, size = 16 }) => {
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
    case 'rakiety':
      return (
        <svg {...props}>
          <ellipse cx="10" cy="10" rx="6" ry="7" transform="rotate(-35 10 10)" />
          <path d="M14.5 14.5L20 20M8.5 8.5h.01M11.5 8.5h.01M10 11h.01" />
        </svg>
      );
    case 'pilka':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="12 7.5 15.5 10 14.2 14 9.8 14 8.5 10" />
          <path d="M12 3v4.5M19.8 9.2l-4.3.8M17 19.2l-2.8-5.2M7 19.2l2.8-5.2M4.2 9.2l4.3.8" />
        </svg>
      );
    case 'siatka':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3c4.2 3.2 5.4 8.5 3 13.5M3.5 15C7.8 16.2 13 14.8 16.5 11M7.5 4.2C6.8 9 8.8 13.5 13.5 16" />
        </svg>
      );
    case 'fitness':
      return (
        <svg {...props}>
          <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
        </svg>
      );
    case 'wspinaczka':
      return (
        <svg {...props}>
          <path d="M4 20L10.5 6l4.5 7.5L17.5 10 21 20H4z" />
        </svg>
      );
    case 'basen':
      return (
        <svg {...props}>
          <path d="M2 16c1.5 1.2 3.2 1.2 4.8 0 1.6-1.2 3.2-1.2 4.8 0 1.6 1.2 3.2 1.2 4.8 0 1.6-1.2 3.2-1.2 5.6 0" />
          <path d="M2 20c1.5 1.2 3.2 1.2 4.8 0 1.6-1.2 3.2-1.2 4.8 0 1.6 1.2 3.2 1.2 4.8 0 1.6-1.2 3.2-1.2 5.6 0" />
          <circle cx="9" cy="7" r="2" />
          <path d="M6 12l4-2.5 4.5 2" />
        </svg>
      );
    case 'kalistenika':
      return (
        <svg {...props}>
          <path d="M4 5h16M6 5v15M18 5v15M9.5 10.5L12 8l2.5 2.5M12 8v6" />
        </svg>
      );
    case 'sezon':
      return (
        <svg {...props}>
          <path d="M12 2v20M4.9 4.9l14.2 14.2M2 12h20M4.9 19.1L19.1 4.9" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
  }
};
