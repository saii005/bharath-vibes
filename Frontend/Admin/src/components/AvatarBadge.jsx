import React, { useState } from 'react';
import { resolveMediaUrl } from '../api/axiosClient';

/**
 * AvatarBadge - Renders a resolved user avatar with a Tiranga-themed initials fallback.
 */
export default function AvatarBadge({ src, name = 'U', className = 'w-10 h-10 rounded-2xl', textSize = 'text-sm' }) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(src);
  const isDefaultMissing = !resolved || resolved === '/avatars/default.png';
  const initial = (name || 'U').trim().charAt(0).toUpperCase();

  if (isDefaultMissing || failed) {
    return (
      <div
        className={`${className} text-white font-black flex items-center justify-center shrink-0 select-none ${textSize}`}
        style={{ background: 'linear-gradient(135deg, #D96B38 0%, #1B2440 55%, #2F6F48 100%)' }}
      >
        {initial}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={name}
      onError={() => setFailed(true)}
      className={`${className} object-cover shrink-0`}
    />
  );
}
