import React, { useEffect, useRef, useState } from 'react';

/**
 * Reveals its children once they scroll into view.
 *
 * Uses a single IntersectionObserver per instance and disconnects after the
 * first reveal, so long pages do not keep observing offscreen nodes.
 * Respects `prefers-reduced-motion` by showing content immediately.
 */
export const Reveal = ({ children, delay = 0, as: Tag = 'div', className = '', ...rest }) => {
    const ref = useRef(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const node = ref.current;
        if (!node) return undefined;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setVisible(true);
            return undefined;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
        );

        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    return (
        <Tag
            ref={ref}
            className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
            data-delay={delay || undefined}
            {...rest}
        >
            {children}
        </Tag>
    );
};
