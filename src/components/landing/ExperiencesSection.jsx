import React from 'react';
import { experiences } from '../../data/landingContent.js';
import { SectionHeading, EditorialLink } from '../Editorial.jsx';
import { Reveal } from '../Reveal.jsx';
import { SafeImage } from '../SafeImage.jsx';

/**
 * "Experiences You Can Only Find Here."
 *
 * A numbered editorial gallery: the first experience runs full width as a
 * lead story, the rest alternate in an asymmetric two-column rhythm.
 */
export const ExperiencesSection = ({ lang, t, onNavigate }) => {
    const isBn = lang === 'bn';
    const [lead, ...rest] = experiences;

    return (
        <section id="experiences" className="bg-forest-950 py-20 lg:py-28">
            <div className="editorial-shell">
                <Reveal>
                    <SectionHeading
                        eyebrow={t.experiencesEyebrow}
                        title={t.experiencesTitle}
                        intro={t.experiencesIntro}
                        tone="light"
                    />
                </Reveal>

                {/* Lead experience */}
                <Reveal delay={1} className="mt-14">
                    <article className="group grid grid-cols-1 items-stretch lg:grid-cols-12">
                        <button
                            type="button"
                            onClick={() => onNavigate('explore')}
                            className="relative block h-[240px] w-full overflow-hidden bg-forest-800 text-left sm:h-[320px] lg:col-span-7 lg:h-[440px]"
                        >
                            <SafeImage
                                src={lead.image}
                                alt={isBn ? lead.titleBn : lead.title}
                                className="frame-img frame-img--slow"
                            />
                            <span
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-forest-950/80 via-forest-950/15 to-transparent"
                            />
                            <span className="absolute bottom-5 left-5 font-mono-tabular text-[0.7rem] tracking-[0.2em] text-gold-300 sm:bottom-7 sm:left-7">
                                {lead.number}
                            </span>
                        </button>

                        <div className="flex flex-col justify-center border-t border-cream-100/12 pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
                            <p className="eyebrow text-gold-300">
                                {isBn ? lead.placeBn : lead.place}
                            </p>
                            <h3 className="display-heading heading-feature mt-4 text-cream-100">
                                {isBn ? lead.titleBn : lead.title}
                            </h3>
                            <p className="mt-5 max-w-lg text-[0.95rem] leading-[1.9] text-cream-200/80">
                                {isBn ? lead.descriptionBn : lead.description}
                            </p>
                            <div className="mt-7">
                                <EditorialLink tone="light" onClick={() => onNavigate('explore')}>
                                    {t.experiencesRead}
                                </EditorialLink>
                            </div>
                        </div>
                    </article>
                </Reveal>

                {/* Remaining experiences */}
                <div className="mt-16 grid grid-cols-1 gap-x-10 gap-y-14 sm:grid-cols-2 lg:gap-x-14 lg:gap-y-20">
                    {rest.map((item, index) => (
                        <Reveal
                            key={item.id}
                            delay={(index % 2) + 1}
                            className={`group ${index % 2 === 1 ? 'sm:mt-16' : ''}`}
                        >
                            <article>
                                <button
                                    type="button"
                                    onClick={() => onNavigate('explore')}
                                    className="relative block h-[220px] w-full overflow-hidden bg-forest-800 text-left sm:h-[260px]"
                                >
                                    <SafeImage
                                        src={item.image}
                                        alt={isBn ? item.titleBn : item.title}
                                        className="frame-img frame-img--slow"
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-0 bg-gradient-to-t from-forest-950/75 via-transparent to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-100"
                                    />
                                    <span className="absolute bottom-4 left-4 font-mono-tabular text-[0.7rem] tracking-[0.2em] text-gold-300">
                                        {item.number}
                                    </span>
                                </button>

                                <div className="pt-5">
                                    <p className="eyebrow text-cream-200/45">
                                        {isBn ? item.placeBn : item.place}
                                    </p>
                                    <h3 className="display-heading heading-card mt-2.5 text-cream-100">
                                        {isBn ? item.titleBn : item.title}
                                    </h3>
                                    <p className="mt-3 text-[0.9rem] leading-[1.85] text-cream-200/70">
                                        {isBn ? item.descriptionBn : item.description}
                                    </p>
                                    <div className="mt-5">
                                        <EditorialLink tone="light" onClick={() => onNavigate('explore')}>
                                            {t.experiencesRead}
                                        </EditorialLink>
                                    </div>
                                </div>
                            </article>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
};
