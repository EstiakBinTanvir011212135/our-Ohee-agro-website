import React, { useState } from 'react';
import { Sprout } from 'lucide-react';

export default function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle = '',
}) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1B4332]/10 via-[#FAF9F6] to-[#D4A373]/20 text-[#1B4332] p-6 text-center ${className}`}
      >
        <Sprout className="w-8 h-8 mb-2 text-[#1B4332]/70" aria-hidden="true" />
        {fallbackTitle ? (
          <span className="text-sm font-semibold text-[#1B4332]/85">{fallbackTitle}</span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
