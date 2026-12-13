import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { gallery } from '../../data/landingContent.js';
import { SectionHeading } from '../Editorial.jsx';
import { Reveal } from '../Reveal.jsx';
import { SafeImage } from '../SafeImage.jsx';

/**
 * "Bangladesh, Unfiltered."
 *
 * A masonry-style photographic wall built with CSS columns so the layout
 * flows naturally without absolute positioning, plus a lightbox for
 * viewing a single frame full size.
 */
export const GallerySection = ({ lang, t }) => {
    const [active, setActive] = useState(null);
    const closeButtonRef = useRef(null);
    const isBn = lang === 'bn';

    const close = useCallback(() => setActive(null), []);

    /*
     * The lightbox is a modal dialog, so it has to behave like one: Escape
     * closes it and focus moves into it when it opens, then returns to the
     * thumbnail that opened it.
     */
    useEffect(() => {
        if (!active) return undefined;

        const previouslyFocused = document.activeElement;
        closeButtonRef.current?.focus();

        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                close();
            }
        };

        document.addEventListener('keydown', onKeyDown);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
            if (previouslyFocused instanceof HTMLElement) {
                previouslyFocused.focus();
            }
        };
    }, [active, close]);

    return (
        <section id="gallery" className="bg-charcoal-900 py-20 lg:py-28">
            <div className="editorial-shell">
                <Reveal>
                    <SectionHeading
                        eyebrow={t.galleryEyebrow}
                        title={t.galleryTitle}
                        intro={t.galleryIntro}
                        tone="light"
                    />
                </Reveal>

                <Reveal delay={1}>
                    <div className="mt-14 columns-2 gap-4 sm:gap-5 md:columns-3 [&>*]:mb-4 sm:[&>*]:mb-5">
                        {gallery.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setActive(item)}
                                className="group relative block w-full break-inside-avoid overflow-hidden bg-charcoal-800 text-left"
                            >
                                {/*
                                  The masonry has no fixed row height, so the image
                                  keeps its own proportions. Declaring the
                                  intrinsic size lets the browser reserve the
                                  right box before the file arrives, which is
                                  what keeps the columns from jumping.
                                */}
                                <SafeImage
                                    src={item.src}
                                    alt={item.alt}
                                    width={item.width}
                                    height={item.height}
                                    className="block h-auto w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
                                />
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 bg-forest-950/0 transition-colors duration-500 group-hover:bg-forest-950/30"
                                />
                            </button>
                        ))}
                    </div>
                </Reveal>

                <Reveal delay={2}>
                    <p className="mt-10 text-[0.75rem] text-cream-200/45">
                        {t.galleryCredit}
                    </p>
                </Reveal>
            </div>

            {/* Lightbox */}
            {active && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-forest-950/95 p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-label={active.alt}
                    onClick={() => setActive(null)}
                >
                    <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={close}
                        aria-label={t.galleryClose}
                        className="absolute right-4 top-4 z-10 p-2 text-cream-100 transition-colors hover:text-gold-300 cursor-pointer"
                    >
                        <X className="h-6 w-6" />
                    </button>
                    <figure
                        className="max-h-full max-w-4xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <img
                            src={active.src}
                            alt={active.alt}
                            width={active.width}
                            height={active.height}
                            className="max-h-[78vh] w-auto object-contain"
                        />
                        <figcaption className="mt-4 text-center text-xs text-cream-200/60">
                            {isBn ? 'বাংলাদেশ' : 'Bangladesh'} · {t.galleryCredit}
                        </figcaption>
                    </figure>
                </div>
            )}
        </section>
    );
};
