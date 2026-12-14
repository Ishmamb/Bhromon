import React, { useEffect, useRef, useState } from 'react';

/**
 * A muted YouTube video used as a page backdrop.
 *
 * The YouTube IFrame Player API is used rather than a plain `<iframe>` so the
 * video can be started at a timestamp, muted, looped and autoplayed without
 * showing the player chrome.
 *
 * The player is mounted into an inner element that React does not manage.
 * `new YT.Player(element)` replaces the element it is given with an iframe of
 * its own, so pointing it at a React-rendered node would leave React holding
 * a reference to a node that is no longer in the document. The container
 * below is React-owned, the target inside it is not, and the player swaps
 * only the target.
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

        // The API calls back through this global, which it sets before the
        // script finishes loading.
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
    // The container is React-owned; the target inside it is handed to the
    // API and replaced by the player's iframe.
    const containerRef = useRef(null);
    const targetRef = useRef(null);
    const playerRef = useRef(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        let cancelled = false;

        /*
         * The target is created imperatively rather than rendered by React.
         * The API replaces this node with its own iframe, and React would
         * otherwise try to reconcile a child that no longer exists — which
         * pulls the iframe back out of the document.
         */
        const container = containerRef.current;
        if (!container) return undefined;

        const target = document.createElement('div');
        target.className = 'yt-backdrop__target';
        container.appendChild(target);
        targetRef.current = target;

        loadYouTubeApi()
            .then((YT) => {
                if (cancelled || !target.isConnected) return;

                const player = new YT.Player(target, {
                    videoId,
                    playerVars: {
                        // Start a little way in, as requested.
                        start: startAt,
                        autoplay: 1,
                        mute: 1,
                        loop: 1,
                        /*
                         * The player chrome is switched off entirely. The
                         * value is a string because the player reads these
                         * as query-string flags, and `0` is what the
                         * underlying `controls` flag expects.
                         */
                        controls: '0',
                        disablekb: 1,
                        fs: 0,
                        iv_load_policy: 3,
                        modestbranding: 1,
                        playsinline: 1,
                        rel: 0,
                        /*
                         * Keeps the player in the embedded experience,
                         * which is what suppresses the floating
                         * play/pause affordance YouTube shows over an
                         * embedded player on hover.
                         */
                        enablejsapi: 1,
                        origin: window.location.origin,
                    },
                    events: {
                        onReady: (event) => {
                            // Mute through the API too — the player is not
                            // always muted by the `mute` playerVar alone.
                            event.target.mute();
                            event.target.setLoop(true);

                            /*
                             * Autoplay can be refused by the browser. Asking
                             * for playback again once the player is live is
                             * what actually starts the video.
                             */
                            try {
                                event.target.playVideo();
                            } catch {
                                // Fall through — the watchdog will retry.
                            }

                            if (cancelled) return;
                            setReady(true);
                            onReady?.();
                        },
                        onError: () => {
                            if (cancelled) return;
                            onError?.();
                        },
                        onStateChange: (event) => {
                            /*
                             * Browsers pause the embed when the tab is
                             * backgrounded or when autoplay is declined.
                             * This keeps the video playing for the whole
                             * session rather than stopping at the first
                             * interruption.
                             */
                            const states = window.YT?.PlayerState;
                            if (!states) return;

                            // Already playing, or busy loading — nothing to do.
                            if (event.data === states.PLAYING) return;
                            if (event.data === states.BUFFERING) return;

                            // The player has not started yet; the ready
                            // handler will kick it off.
                            if (event.data === states.UNSTARTED) return;

                            try {
                                event.target.playVideo();
                            } catch {
                                // The player may be mid-teardown.
                            }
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
            /*
             * The player is deliberately left running. It is a background
             * element for the whole session, and destroying it on unmount
             * would stop the video and reload it from the network the next
             * time it mounts. `destroy()` is called only when the page is
             * actually being torn down.
             */
            const player = playerRef.current;
            if (player) {
                window.addEventListener('pagehide', () => {
                    try {
                        player.destroy();
                    } catch {
                        // Already gone.
                    }
                }, { once: true });
            }
        };
    }, [videoId, startAt, onReady, onError]);

    /*
     * A watchdog restarts playback if the embed stops on its own — for
     * example after a memory reclaim or a dropped connection. This runs for
     * the life of the session.
     */
    useEffect(() => {
        if (!ready) return undefined;

        const tick = setInterval(() => {
            const player = playerRef.current;
            if (!player || typeof player.getPlayerState !== 'function') return;
            const state = player.getPlayerState();
            if (state === window.YT?.PlayerState?.PLAYING) return;
            try {
                player.playVideo();
            } catch {
                // The player may be mid-teardown.
            }
        }, 3000);

        return () => clearInterval(tick);
    }, [ready]);

    return (
        <div
            ref={containerRef}
            className={`yt-backdrop ${className}`}
            aria-hidden="true"
            tabIndex={-1}
            style={{ opacity: ready ? 1 : 0, transition: 'opacity 1200ms ease-out' }}
        />
    );
};
