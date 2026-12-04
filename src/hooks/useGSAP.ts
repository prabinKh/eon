import { useEffect, useLayoutEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

// Register plugins globally
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText);
}

export const useGSAPReveal = (
  scope: React.RefObject<HTMLElement | null>,
  selector: string,
  vars: gsap.TweenVars = { opacity: 0, y: 50, duration: 1, ease: 'power3.out' },
  scrollTriggerOptions: Partial<ScrollTrigger.Vars> = {}
) => {
  // Use stringified versions for stable dependencies
  const varsString = JSON.stringify(vars);
  const optionsString = JSON.stringify(scrollTriggerOptions);

  useLayoutEffect(() => {
    if (!scope.current || !ScrollTrigger) return;

    const ctx = gsap.context(() => {
      // Ensure the selector exists within the scope
      const elements = scope.current?.querySelectorAll(selector);
      if (!elements || elements.length === 0) return;

      gsap.from(selector, {
        ...vars,
        scrollTrigger: {
          trigger: selector,
          start: 'top 85%',
          toggleActions: 'play none none none',
          ...scrollTriggerOptions,
        },
      });
    }, scope.current);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, selector, varsString, optionsString]);
};

export const useGSAPParallax = (
  scope: React.RefObject<HTMLElement | null>,
  selector: string,
  yPercent: number = 20,
  scrollTriggerOptions: Partial<ScrollTrigger.Vars> = {}
) => {
  const optionsString = JSON.stringify(scrollTriggerOptions);

  useLayoutEffect(() => {
    if (!scope.current || !ScrollTrigger) return;

    const ctx = gsap.context(() => {
      // Ensure the selector exists within the scope
      const elements = scope.current?.querySelectorAll(selector);
      if (!elements || elements.length === 0) return;

      gsap.to(selector, {
        yPercent: yPercent,
        ease: 'none',
        scrollTrigger: {
          trigger: selector,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          ...scrollTriggerOptions,
        },
      });
    }, scope.current);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, selector, yPercent, optionsString]);
};

export const useGSAPScrollProgress = (
  progressBarSelector: string
) => {
  useLayoutEffect(() => {
    if (!ScrollTrigger) return;

    const ctx = gsap.context(() => {
      gsap.to(progressBarSelector, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: 'body',
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.3,
        },
      });
    });

    return () => ctx.revert();
  }, [progressBarSelector]);
};

export interface SplitTextRevealOptions {
  containerRef: React.RefObject<HTMLElement | null>;
  titleRef: React.RefObject<HTMLElement | null>;
  descRef?: React.RefObject<HTMLElement | null>;
  badgeRef?: React.RefObject<HTMLElement | null>;
  ctaRef?: React.RefObject<HTMLElement | null>;
  threshold?: number;
  deps?: unknown[];
}

/**
 * Animates a heading (split into chars) and optional description (split into 3D lines)
 * once when the container enters the viewport, respecting prefers-reduced-motion.
 */
export const useSplitTextReveal = ({
  containerRef,
  titleRef,
  descRef,
  badgeRef,
  ctaRef,
  threshold = 0.22,
  deps = [],
}: SplitTextRevealOptions): boolean => {
  const prefersReducedMotion =
    typeof window === 'undefined' ||
    typeof IntersectionObserver === 'undefined' ||
    !window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  const [isVisible, setIsVisible] = useState(() => prefersReducedMotion);

  useEffect(() => {
    if (isVisible) return;
    const target = containerRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(target);
        }
      },
      { threshold }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [isVisible, containerRef, threshold]);

  useLayoutEffect(() => {
    if (!isVisible || prefersReducedMotion) return;
    if (!containerRef.current || !titleRef.current) return;

    let titleSplit: SplitText | null = null;
    let descSplit: SplitText | null = null;

    const ctx = gsap.context(() => {
      titleSplit = SplitText.create(titleRef.current!, {
        type: 'chars,words',
        tag: 'span',
        aria: 'auto',
      });

      if (descRef?.current) {
        descSplit = SplitText.create(descRef.current, {
          type: 'lines,words',
          aria: 'auto',
        });
      }

      const tl = gsap.timeline({
        onComplete: () => {
          if (titleSplit?.isSplit) titleSplit.revert();
          if (descSplit?.isSplit) descSplit.revert();
        },
      });

      if (badgeRef?.current) {
        tl.from(
          badgeRef.current,
          { y: -14, opacity: 0, duration: 0.45, ease: 'power3.out' },
          0
        );
      }

      if (titleSplit.chars.length > 0) {
        tl.from(
          titleSplit.chars,
          {
            x: 150,
            opacity: 0,
            duration: 0.7,
            ease: 'power4.out',
            stagger: 0.03,
          },
          badgeRef?.current ? 0.05 : 0
        );
      }

      if (descSplit && descSplit.lines.length > 0) {
        tl.from(
          descSplit.lines,
          {
            rotationX: -100,
            transformOrigin: '50% 50% -160px',
            opacity: 0,
            duration: 0.8,
            ease: 'power3.out',
            stagger: 0.2,
          },
          0.25
        );
      }

      if (ctaRef?.current) {
        tl.from(
          ctaRef.current,
          { y: 18, opacity: 0, duration: 0.55, ease: 'power3.out' },
          0.55
        );
      }
    }, containerRef);

    return () => {
      ctx.revert();
      if (titleSplit?.isSplit) titleSplit.revert();
      if (descSplit?.isSplit) descSplit.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, prefersReducedMotion, ...deps]);

  return isVisible;
};

export { ScrollTrigger, SplitText };
export default gsap;
