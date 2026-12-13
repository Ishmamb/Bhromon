import React, { useState } from 'react';
import { Compass } from 'lucide-react';
import { getImageDimensions } from '../data/imageDimensions.js';

/**
 * An image that fails gracefully.
 *
 * If the source cannot load, a labelled placeholder is shown instead of a
 * broken image icon. Images carrying a `photoContext` marker are labelled so
 * a representative photograph is never presented as a verified picture of a
 * different destination.
 *
 * `width` and `height` are optional but strongly recommended: they let the
 * browser reserve space, which keeps the page from shifting as images load.
 */
export const SafeImage = ({
    src,
    alt,
    className = '',
    compact = false,
    width,
    height,
    loading = 'lazy',
    fetchPriority,
}) => {
    // Track the failed URL rather than a permanent error state.
    const [failedSrc, setFailedSrc] = useState(null);

    /*
     * Falling back to the measured size of the file on disk means every
     * call site reserves the right box, even the ones that do not pass
     * dimensions explicitly. Without this the page shifts each time a
     * photograph arrives.
     */
    const measured = getImageDimensions(src);
    const intrinsicWidth = width ?? measured?.width;
    const intrinsicHeight = height ?? measured?.height;

    if (failedSrc === src || !src) {
        return (
            <div
                className={`flex flex-col items-center justify-center bg-forest-50 text-forest-700 p-4 text-center ${className}`}
                role="img"
                aria-label={alt}
            >
                <Compass className="w-8 h-8 mb-1.5 opacity-70" />
                <span className="text-xs font-medium line-clamp-2 opacity-80">{alt}</span>
                <span className="text-[10px] text-charcoal-400 mt-1">Photo unavailable</span>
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
            <div className={`relative overflow-hidden bg-cream-100 ${className}`}>
                <img
                    src={src}
                    alt={`${alt} — ${label}`}
                    title={label}
                    width={intrinsicWidth}
                    height={intrinsicHeight}
                    loading={loading}
                    fetchPriority={fetchPriority}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedSrc(src)}
                    className={`h-full w-full ${context === 'District map' ? 'object-contain' : 'object-cover'}`}
                />
                {!compact && (
                    <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] rounded-md bg-charcoal-900/85 px-2 py-1 text-[10px] leading-tight font-medium text-white shadow-sm">
                        {label}
                    </span>
                )}
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            width={intrinsicWidth}
            height={intrinsicHeight}
            loading={loading}
            fetchPriority={fetchPriority}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(src)}
            className={className}
        />
    );
};
