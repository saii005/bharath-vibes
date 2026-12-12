import React from 'react';
import logoImg from '../assets/bharath-vibes-logo.jpg';

/**
 * Displays the official Bharath Vibes infinity logo cleanly framed on warm cream or dark surfaces.
 */
export default function BrandLogo({ variant = 'header', className = '' }) {
  if (variant === 'showcase') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-2xl bg-white p-2 border border-[#1B2440]/12 shadow-md ${className}`}
      >
        <img
          src={logoImg}
          alt="Bharath Vibes Official Logo"
          className="h-20 sm:h-24 w-auto object-contain rounded-xl"
        />
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl bg-white px-2 py-1 border border-[#1B2440]/12 shadow-xs shrink-0 ${className}`}
    >
      <img
        src={logoImg}
        alt="Bharath Vibes"
        className="h-8 sm:h-9 w-auto object-contain rounded-lg"
      />
    </div>
  );
}
