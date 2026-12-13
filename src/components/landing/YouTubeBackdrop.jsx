import React, { useEffect, useRef, useState } from 'react';

/**
 * A muted, looping YouTube video used as a page backdrop.
 *
 * The YouTube IFrame Player API is used rather than a plain `<iframe>` so the
 * video can be started at a timestamp, muted, looped and autoplayed without
 * showing the player chrome. The player is loaded only when the visitor's
 * device and preferences allow it — small screens, reduced motion and
 * data-saver connections fall back to the poster image.
 *
 * The API script is shared: several backdrops on one page load it once.
 */

let apiPromise = null;

/** Load the IFrame Player API once and resolve when it is ready. */
function loadYouTubeApi() {
    if (apiPromise) return apiPromise;

    apiPromise = new Promise((resolve, reject) => {
        if (window.YT && typeof window.YT.Player === 'function') {
            resolve(window.YT);
            return;
        }

        // The API calls back with a global name, which it sets before this
        // script is appended.
        const previous = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            if (typeof previous === 'function') previous();
            resolve(window.YT);
        };

        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.onerror = () => reject(new Error('YouTube iframe API failed to load'));
        document.head.appendChild(script);
    });

    return apiPromise;
}

export const YouTubeBackdrop = ({
    videoId,
    startAt = 0,
    className = '',
    onReady,
    onError,
}) => {
    const hostRef = useRef(null);
    const playerRef = useRef(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        let cancelled = false;

        loadYouTubeApi()
            .then((YT) => {
                if (cancelled || !hostRef.current) return;

                const player = new YT.Player(hostRef.current, {
                    videoId,
                    playerVars: {
                        // Start a little way in, as requested.
                        start: startAt,
                        autoplay: 1,
                        mute: 1,
                        loop: 1,
                        controls: 0,
                        disablekb: 1,
                        fs: 0,
                        iv_load_policy: 3,
                        modestbranding: 1,
                        playsinline: 1,
                        rel: 0,
                        origin: window.location.origin,
                    },
                    events: {
                        onReady: (event) => {
                            // Mute through the API too — the player is not
                            // always muted by the `mute` playerVar alone.
                            event.target.mute();
                            event.target.setLoop(true);
                            if (cancelled) return;
                            setReady(true);
                            onReady?.();
                        },
                        onError: () => {
                            if (cancelled) return;
                            onError?.();
                        },
                    },
                });

                playerRef.current = player;
            })
            .catch(() => {
                if (!cancelled) onError?.();
            });

        return () => {
            cancelled = true;
            try {
                playerRef.current?.destroy();
            } catch {
                // The player may already be gone if the page is unloading.
            }
            playerRef.current = null;
        };
    }, [videoId, startAt, onReady, onError]);

    return (
        <div
            ref={hostRef}
            className={`yt-backdrop ${className}`}
            aria-hidden="true"
            tabIndex={-1}
            style={{ opacity: ready ? 1 : 0, transition: 'opacity 1200ms ease-out' }}
        />
    );
};
