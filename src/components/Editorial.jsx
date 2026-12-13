import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';

/**
 * Section heading used across the landing page.
 *
 * `tone` controls the palette so the same component works on cream,
 * forest and photographic backgrounds without duplicating markup.
 */
export const SectionHeading = ({
    eyebrow,
    title,
    intro,
    tone = 'dark',
    align = 'left',
    className = '',
    action,
}) => {
    const isLight = tone === 'light';
    const isGold = tone === 'gold';

    const eyebrowColor = isLight
        ? 'text-gold-300'
        : isGold
            ? 'text-gold-700'
            : 'text-forest-700';

    const titleColor = isLight ? 'text-cream-100' : 'text-charcoal-900';
    const introColor = isLight ? 'text-cream-200/75' : 'text-charcoal-600';

    return (
        <div
            className={`${align === 'center' ? 'text-center max-w-3xl mx-auto' : 'max-w-2xl'} ${className}`}
        >
            {eyebrow && (
                <p className={`eyebrow ${eyebrowColor} flex items-center gap-3 ${align === 'center' ? 'justify-center' : ''}`}>
                    <span aria-hidden="true" className="inline-block h-px w-8 bg-current opacity-60" />
                    {eyebrow}
                </p>
            )}
            <h2 className={`display-heading heading-section mt-4 ${titleColor}`}>
                {title}
            </h2>
            {intro && (
                <p className={`mt-5 text-[0.975rem] leading-[1.85] ${introColor}`}>
                    {intro}
                </p>
            )}
            {action && <div className="mt-8">{action}</div>}
        </div>
    );
};

/**
 * The editorial "read more" affordance: a rule that draws in on hover.
 */
export const EditorialLink = ({ children, onClick, href, tone = 'dark', className = '' }) => {
    const isLight = tone === 'light';
    const color = isLight ? 'text-cream-100' : 'text-forest-800';

    const content = (
        <>
            <span className="link-rule">{children}</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </>
    );

    if (href) {
        return (
            <a
                href={href}
                className={`group inline-flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] ${color} ${className}`}
            >
                {content}
            </a>
        );
    }

    return (
        <button
            type="button"
            onClick={onClick}
            className={`group inline-flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] ${color} ${className} cursor-pointer`}
        >
            {content}
        </button>
    );
};

/**
 * Counts a section's number in the editorial margin.
 */
export const SectionIndex = ({ children, tone = 'dark' }) => (
    <span
        aria-hidden="true"
        className={`font-mono-tabular text-[0.7rem] tracking-[0.2em] ${tone === 'light' ? 'text-cream-200/50' : 'text-charcoal-400'}`}
    >
        {children}
    </span>
);

/**
 * A thin horizontal rule used between editorial columns.
 */
export const Rule = ({ tone = 'dark', className = '' }) => (
    <hr
        className={`border-0 h-px ${tone === 'light' ? 'bg-cream-100/20' : 'bg-charcoal-800/12'} ${className}`}
    />
);

/**
 * Scrolls to an in-page anchor without fighting the fixed masthead.
 */
export const useAnchorScroll = () => {
    return useCallback((target) => {
        const node = typeof target === 'string' ? document.querySelector(target) : target;
        if (!node) return;
        const offset = 96;
        const top = node.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
    }, []);
};

/**
 * Tracks whether the page has scrolled past a threshold, for the masthead.
 */
export const useScrolled = (threshold = 40) => {
    const [scrolled, setScrolled] = useState(false);
    const frame = useRef(null);

    useEffect(() => {
        const onScroll = () => {
            if (frame.current) return;
            frame.current = window.requestAnimationFrame(() => {
                setScrolled(window.scrollY > threshold);
                frame.current = null;
            });
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (frame.current) window.cancelAnimationFrame(frame.current);
        };
    }, [threshold]);

    return scrolled;
};
