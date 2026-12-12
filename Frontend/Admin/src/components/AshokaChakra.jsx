import React from 'react';

/**
 * Animated 24-spoke Ashoka Chakra SVG in official Ashoka Navy (#1B2440) or custom color.
 */
export default function AshokaChakra({ size = 36, color = '#1B2440', className = '', fast = false }) {
  const spokes = Array.from({ length: 24 }, (_, i) => (i * 360) / 24);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={`${fast ? 'chakra-spin-fast' : 'chakra-spin'} ${className}`}
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="44" stroke={color} strokeWidth="4.5" />
      <circle cx="50" cy="50" r="8" fill={color} />
      {spokes.map((deg) => (
        <line
          key={deg}
          x1="50"
          y1="50"
          x2="50"
          y2="8"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
    </svg>
  );
}
