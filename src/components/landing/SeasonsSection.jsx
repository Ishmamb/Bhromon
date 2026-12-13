import React, { useRef, useState } from 'react';
import { seasons } from '../../data/landingContent.js';
import { SectionHeading, EditorialLink } from '../Editorial.jsx';
import { Reveal } from '../Reveal.jsx';
import { SafeImage } from '../SafeImage.jsx';

/**
 * Six Seasons of Bangladesh — Bhromon's signature section.
 *
 * One large featured season at a time, switched from a vertical rail of
 * six seasons. The rail doubles as a progress indicator so the visitor can
 * see how much of the year they have moved through.
 */
export const SeasonsSection = ({ lang, t, onNavigate }) => {
    const [activeIndex, setActiveIndex] = useState(1); // Monsoon leads — it is the defining season.
    const isBn = lang === 'bn';
    const active = seasons[activeIndex];
    const railRef = useRef(null);

    const selectSeason = (index) => {
        setActiveIndex(index);
        const node = railRef.current?.querySelectorAll('button')[index];
        node?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    };

    return (
        <section id="seasons" className="bg-forest-900 py-20 text-cream-100 lg:py-28">
            <div className="editorial-shell">
                <Reveal>
                    <SectionHeading
                        eyebrow={t.seasonsEyebrow}
                        title={t.seasonsTitle}
                        intro={t.seasonsIntro}
                        tone="light"
                    />
                </Reveal>

                {/* Season rail */}
                <Reveal delay={1}>
                    <div
                        ref={railRef}
                        role="tablist"
                        aria-label={t.seasonsSwitch}
                        className="no-scrollbar mt-14 flex gap-2 overflow-x-auto pb-2"
                    >
                        {seasons.map((season, index) => {
                            const selected = index === activeIndex;
                            return (
                                <button
                                    key={season.id}
                                    type="button"
                                    role="tab"
                                    id={`season-tab-${season.id}`}
                                    aria-selected={selected}
                                    aria-controls={`season-panel-${season.id}`}
                                    onClick={() => selectSeason(index)}
                                    className={`group flex shrink-0 items-center gap-3 border px-4 py-3 transition-colors duration-300 cursor-pointer ${
                                        selected
                                            ? 'border-gold-500 bg-gold-500 text-forest-950'
                                            : 'border-cream-100/20 text-cream-200/70 hover:border-cream-100/45 hover:text-cream-100'
                                    }`}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={`font-mono-tabular text-[0.65rem] tracking-[0.15em] ${
                                            selected ? 'text-forest-900/60' : 'text-cream-200/40'
                                        }`}
                                    >
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <span className="text-sm font-medium">
                                        {isBn ? season.nameBn : season.name}
                                    </span>
                                    <span
                                        aria-hidden="true"
                                        className={`text-[0.7rem] ${
                                            selected ? 'text-forest-900/55' : 'text-cream-200/35'
                                        }`}
                                    >
                                        {isBn ? season.name : season.nameBn}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </Reveal>

                {/* Featured season */}
                <div
                    role="tabpanel"
                    id={`season-panel-${active.id}`}
                    aria-labelledby={`season-tab-${active.id}`}
                    className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14"
                >
                    {/* Photograph */}
                    <Reveal key={`${active.id}-media`} className="lg:col-span-7">
                        <div className="relative h-[280px] overflow-hidden bg-forest-800 sm:h-[380px] lg:h-full lg:min-h-[480px]">
                            <SafeImage
                                src={active.image}
                                alt={`${isBn ? active.nameBn : active.name} — ${isBn ? active.bestInBn : active.bestIn}`}
                                className="frame-img"
                            />
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-forest-950/70 via-transparent to-transparent"
                            />
                            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
                                <p className="eyebrow text-gold-300">{t.seasonsOfLabel}</p>
                                <p className="display-heading heading-feature mt-2 text-cream-100">
                                    {isBn ? active.nameBn : active.name}
                                </p>
                            </div>
                        </div>
                    </Reveal>

                    {/* Editorial detail */}
                    <Reveal key={`${active.id}-detail`} delay={1} className="lg:col-span-5">
                        <div className="flex h-full flex-col">
                            <dl className="grid grid-cols-2 gap-6 border-b border-cream-100/15 pb-7">
                                <div>
                                    <dt className="eyebrow text-cream-200/45">{t.seasonsMonths}</dt>
                                    <dd className="mt-2 text-sm text-cream-100">
                                        {isBn ? active.monthsBn : active.months}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="eyebrow text-cream-200/45">{t.seasonsBestIn}</dt>
                                    <dd className="mt-2 text-sm text-cream-100">
                                        {isBn ? active.bestInBn : active.bestIn}
                                    </dd>
                                </div>
                            </dl>

                            <p className="mt-7 text-[0.975rem] leading-[1.9] text-cream-200/85">
                                {isBn ? active.descriptionBn : active.description}
                            </p>

                            <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2">
                                <div>
                                    <h4 className="eyebrow text-gold-300">{t.seasonsDestinations}</h4>
                                    <ul className="mt-3 space-y-2">
                                        {(isBn ? active.destinationsBn : active.destinations).map((place) => (
                                            <li key={place} className="text-sm text-cream-200/80">
                                                {place}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div>
                                    <h4 className="eyebrow text-gold-300">{t.seasonsActivities}</h4>
                                    <ul className="mt-3 space-y-2">
                                        {(isBn ? active.activitiesBn : active.activities).map((thing) => (
                                            <li key={thing} className="text-sm text-cream-200/80">
                                                {thing}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            <div className="mt-9">
                                <button
                                    type="button"
                                    onClick={() => onNavigate('explore')}
                                    className="btn-editorial btn-editorial--gold"
                                >
                                    {t.seasonsCta}
                                </button>
                            </div>
                        </div>
                    </Reveal>
                </div>

                {/* Progress rule */}
                <div className="mt-14 flex items-center gap-1.5" aria-hidden="true">
                    {seasons.map((season, index) => (
                        <span
                            key={season.id}
                            className={`h-px flex-1 transition-colors duration-500 ${
                                index === activeIndex ? 'bg-gold-500' : 'bg-cream-100/18'
                            }`}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
};
