import React, { useState } from 'react';
import { Compass } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  compact?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({ src, alt, className = '', compact = false }) => {
  // Track the failed URL rather than a permanent error state.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#006A4E]/15 via-emerald-50 to-[#F42A41]/10 text-[#006A4E] p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Compass className="w-8 h-8 mb-1.5 opacity-70" />
        <span className="text-xs font-medium line-clamp-2 opacity-80">{alt}</span>
        <span className="text-[10px] text-slate-600 mt-1">Photo unavailable</span>
      </div>
    );
  }

  // A contextual district image is useful, but must never be presented as
  // a verified picture of a different destination.
  const context = src.includes('photoContext=district') ? 'District photo'
    : src.includes('photoContext=region') ? 'Regional photo'
    : src.includes('photoContext=map') ? 'District map'
    : src.includes('photoContext=item') ? 'Representative item photo'
    : src.includes('photoContext=related') ? 'Related photo'
    : null;
  if (context) {
    const label = context === 'Representative item photo' ? context
      : context === 'Related photo' ? 'Related photo · exact item unavailable'
      : `${context} · exact place photo unavailable`;

    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img src={src} alt={`${alt} — ${label}`} title={label}
          loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedSrc(src)}
          className={`w-full h-full ${context === 'District map' ? 'object-contain' : 'object-cover'}`} />
        {!compact && <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] rounded-md bg-slate-900/85 px-2 py-1 text-[10px] leading-tight font-medium text-white shadow-sm">
          {label}
        </span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
};
