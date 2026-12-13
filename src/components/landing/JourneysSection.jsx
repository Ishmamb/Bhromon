import React from 'react';
import { journeys } from '../../data/landingContent.js';
import { SectionHeading, EditorialLink } from '../Editorial.jsx';
import { Reveal } from '../Reveal.jsx';
import { SafeImage } from '../SafeImage.jsx';

/**
 * "Your Next Journey Starts Here."
 *
 * Sample editorial itineraries. Each one hands the visitor off to the
 * existing trip planner, which is where a route becomes a real plan.
 */
export const JourneysSection = ({ lang, t, onNavigate }) => {
    const isBn = lang === 'bn';

    return (
        <section id="journeys" className="bg-cream-100 py-20 lg:py-28">
            <div className="editorial-shell">
                <Reveal>
                    <SectionHeading
                        eyebrow={t.journeysEyebrow}
                        title={t.journeysTitle}
                        intro={t.journeysIntro}
                    />
                </Reveal>

                <div className="mt-14 grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-3">
                    {journeys.map((journey, index) => (
                        <Reveal key={journey.id} delay={(index % 3) + 1} className="group">
                            <article className="flex h-full flex-col">
                                <button
                                    type="button"
                                    onClick={() => onNavigate('planner')}
                                    className="relative block aspect-[16/11] w-full overflow-hidden bg-cream-200 text-left"
                                >
                                    <SafeImage
                                        src={journey.cover}
                                        alt={isBn ? journey.titleBn : journey.title}
                                        className="frame-img frame-img--slow"
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-0 bg-gradient-to-t from-forest-950/70 via-forest-950/10 to-transparent"
                                    />
                                    <span className="absolute left-4 top-4 bg-cream-100/92 px-2.5 py-1.5 font-mono-tabular text-[0.7rem] tracking-[0.12em] text-forest-900">
                                        {journey.days} {t.journeysDays}
                                    </span>
                                </button>

                                <div className="flex flex-1 flex-col pt-5">
                                    <p className="eyebrow text-gold-700">
                                        {String(index + 1).padStart(2, '0')} / {String(journeys.length).padStart(2, '0')}
                                    </p>
                                    <h3 className="display-heading heading-card mt-2.5 text-charcoal-900">
                                        {isBn ? journey.titleBn : journey.title}
                                    </h3>
                                    <p className="mt-2 text-[0.75rem] uppercase tracking-[0.1em] text-charcoal-400">
                                        {isBn ? journey.placesBn : journey.places}
                                    </p>
                                    <p className="mt-4 flex-1 text-[0.9rem] leading-[1.85] text-charcoal-600">
                                        {isBn ? journey.descriptionBn : journey.description}
                                    </p>

                                    <ul className="mt-5 space-y-1.5 border-t border-charcoal-800/10 pt-4">
                                        {(isBn ? journey.highlightsBn : journey.highlights).map((highlight) => (
                                            <li key={highlight} className="flex items-start gap-2.5 text-[0.82rem] text-charcoal-600">
                                                <span aria-hidden="true" className="mt-2 h-px w-3 shrink-0 bg-gold-500" />
                                                {highlight}
                                            </li>
                                        ))}
                                    </ul>

                                    <div className="mt-6">
                                        <EditorialLink onClick={() => onNavigate('planner')}>
                                            {t.journeysCta}
                                        </EditorialLink>
                                    </div>
                                </div>
                            </article>
                        </Reveal>
                    ))}
                </div>

                <Reveal delay={2}>
                    <div className="mt-14 flex flex-col items-start gap-4 border-t border-charcoal-800/12 pt-8 sm:flex-row sm:items-center sm:justify-between">
                        <p className="max-w-xl text-[0.8rem] leading-relaxed text-charcoal-400">
                            {t.journeysNote}
                        </p>
                        <button
                            type="button"
                            onClick={() => onNavigate('planner')}
                            className="btn-editorial btn-editorial--outline-dark shrink-0"
                        >
                            {t.journeysPlanOwn}
                        </button>
                    </div>
                </Reveal>
            </div>
        </section>
    );
};
