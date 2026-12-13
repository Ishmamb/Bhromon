import React, { useEffect, useState, useCallback } from 'react';
import { Search, ArrowDown } from 'lucide-react';
import { heroMedia } from '../../data/landingContent.js';
import { useScrolled } from '../Editorial.jsx';
import { YouTubeBackdrop } from './YouTubeBackdrop.jsx';

/**
 * Cinematic full-bleed hero.
 *
 * Background priority:
 *   1. A muted, looping YouTube video on capable connections.
 *   2. A static poster photograph everywhere else.
 *
 * The video is never loaded on small screens or when the visitor has asked
 * for reduced motion — mobile connections in Bangladesh are often slow and
 * a poster alone is the responsible choice.
 */
export const Hero = ({ lang, t, onNavigate, onQuickSearch }) => {
    const [query, setQuery] = useState('');
    const [canPlayVideo, setCanPlayVideo] = useState(false);
    const [videoReady, setVideoReady] = useState(false);
    const scrolled = useScrolled(60);

    useEffect(() => {
        const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const narrowQuery = window.matchMedia('(max-width: 767px)');

        /**
         * The hero video is a large download, so it is only mounted when the
         * connection and the visitor's preferences both allow it. The checks
         * are re-evaluated on change so a visitor who turns on reduced motion
         * or resizes into a narrow window stops the video immediately.
         */
        const evaluate = () => {
            const reduced = reducedQuery.matches;
            const narrow = narrowQuery.matches;
            const saveData = navigator.connection?.saveData === true;
            const slowLink = /2g/.test(navigator.connection?.effectiveType || '');
            if (reduced || narrow || saveData || slowLink) {
                setCanPlayVideo(false);
                return;
            }
            setCanPlayVideo(true);
        };

        evaluate();

        reducedQuery.addEventListener('change', evaluate);
        narrowQuery.addEventListener('change', evaluate);
        return () => {
            reducedQuery.removeEventListener('change', evaluate);
            narrowQuery.removeEventListener('change', evaluate);
        };
    }, []);

    // The poster is the guaranteed fallback. If the video has not become
    // ready shortly after mounting, drop the video layer entirely rather
    // than leaving a transparent element over the photograph.
    useEffect(() => {
        if (!canPlayVideo) return undefined;
        const timer = setTimeout(() => {
            if (!videoReady) setCanPlayVideo(false);
        }, 8000);
        return () => clearTimeout(timer);
    }, [canPlayVideo, videoReady]);

    const handleVideoReady = useCallback(() => setVideoReady(true), []);
    const handleVideoError = useCallback(() => {
        setCanPlayVideo(false);
        setVideoReady(false);
    }, []);

    const handleSubmit = (event) => {
        event.preventDefault();
        const term = query.trim();
        if (term) onQuickSearch(term);
        else onNavigate('explore');
    };

    return (
        <section
            id="hero"
            aria-label={t.heroEyebrow}
            className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-forest-950"
        >
            {/* Poster photograph — always present, becomes the fallback. */}
            <div className="absolute inset-0 -z-20">
                <img
                    src={heroMedia.poster}
                    alt=""
                    aria-hidden="true"
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover grade-warm"
                />
            </div>

            {/* YouTube backdrop, layered over the poster once it can play. */}
            {canPlayVideo && (
                <div
                    className={`absolute inset-0 -z-10 overflow-hidden transition-opacity duration-[1200ms] ease-out ${
                        videoReady ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    <YouTubeBackdrop
                        videoId={heroMedia.youtubeId}
                        startAt={heroMedia.youtubeStart}
                        onReady={handleVideoReady}
                        onError={handleVideoError}
                        className="pointer-events-none absolute inset-0 h-full w-full"
                    />
                </div>
            )}

            {/* Video credit */}
            {canPlayVideo && videoReady && (
                <a
                    href={heroMedia.creditUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="absolute bottom-3 right-4 z-10 hidden max-w-[46%] text-right text-[0.6rem] leading-snug text-cream-200/45 transition-colors hover:text-cream-200/80 sm:block"
                >
                    {heroMedia.credit}
                </a>
            )}

            {/* Readability scrim: darker at the base, lighter at the top. */}
            <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950 via-forest-950/65 to-forest-950/30"
            />
            <div
                aria-hidden="true"
                className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950/70 via-transparent to-forest-950/20"
            />

            {/* Content */}
            <div className="editorial-shell relative w-full pb-28 pt-32 sm:pb-20 lg:pb-24 lg:pt-40">
                <div className="max-w-4xl">
                    <p className="eyebrow flex items-center gap-3 text-gold-300">
                        <span aria-hidden="true" className="inline-block h-px w-10 bg-gold-500" />
                        {t.heroEyebrow}
                    </p>

                    <h1 className="display-heading heading-hero mt-6 text-cream-100">
                        <span className="block">{t.heroTitleLine1}</span>
                        <span className="block italic text-gold-300">{t.heroTitleLine2}</span>
                    </h1>

                    <p className="mt-7 max-w-2xl text-[1rem] leading-[1.85] text-cream-200/85 sm:text-[1.0625rem]">
                        {t.heroBody}
                    </p>

                    {/* Search */}
                    <form
                        onSubmit={handleSubmit}
                        role="search"
                        className="mt-9 flex w-full max-w-2xl flex-col gap-2 border border-cream-100/25 bg-forest-950/45 p-2 backdrop-blur-md sm:flex-row sm:items-center"
                    >
                        <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                            <Search className="h-4 w-4 shrink-0 text-gold-500" aria-hidden="true" />
                            <input
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                aria-label={t.heroSearchLabel}
                                placeholder={t.searchPlaceholder}
                                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-cream-100 placeholder:text-cream-200/55 focus:outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="btn-editorial btn-editorial--gold justify-center whitespace-nowrap"
                        >
                            {t.exploreBtn}
                        </button>
                    </form>

                    {/* Calls to action */}
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                        <button
                            type="button"
                            onClick={() => onNavigate('explore')}
                            className="btn-editorial btn-editorial--gold justify-center"
                        >
                            {t.heroCtaPrimary}
                        </button>
                        <button
                            type="button"
                            onClick={() => onNavigate('planner')}
                            className="btn-editorial btn-editorial--outline-light justify-center"
                        >
                            {t.heroCtaSecondary}
                        </button>
                    </div>
                </div>

                {/* Scroll indicator */}
                <div
                    className={`mt-14 hidden items-center gap-4 text-cream-200/60 transition-opacity duration-500 lg:flex ${
                        scrolled ? 'opacity-0' : 'opacity-100'
                    }`}
                >
                    <span className="eyebrow">{t.heroScroll}</span>
                    <span aria-hidden="true" className="relative block h-10 w-px bg-cream-100/30">
                        <span className="absolute left-0 top-0 block h-4 w-px animate-[scrollHint_2.4s_ease-in-out_infinite] bg-gold-500" />
                    </span>
                </div>
            </div>
        </section>
    );
};
