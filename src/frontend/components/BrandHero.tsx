import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

const SLIDE_MS = 6000;
/**
 * How much slower than the page the photo moves (0 = scrolls with the page, 1 = pinned to the screen).
 * The photo frame is exactly the banner's size, so every image fits the screen width with no extra crop:
 * the strip the shift uncovers at the top is always hidden behind the sticky header, because the
 * shift (progress × h × PARALLAX) never exceeds how far the banner has slid under it (progress × h).
 */
const PARALLAX = 0.35;

interface BrandHeroProps {
  /** Brand name: used for the accessible label and a screen-reader-only page heading */
  brandName: string;
  /** Heading over the images, as typed in the admin; empty = no heading shown */
  title: string;
  /** Short line under the heading, as typed in the admin; empty = not shown */
  tagline: string;
  images: string[];
  /** Background used when the brand has no hero images yet */
  fallbackBackground: string;
}

/**
 * Full-width brand hero, a third as tall as the screen is wide (33.34vw).
 * The photo scrolls slower than the page (parallax) and the heading fades out;
 * several images crossfade as a slideshow.
 */
export const BrandHero = forwardRef<HTMLElement, BrandHeroProps>(({ brandName, title, tagline, images, fallbackBackground }, ref) => {
  const sectionRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => sectionRef.current as HTMLElement);

  const [index, setIndex] = useState(0);
  const count = images.length;
  const hasText = Boolean(title || tagline);

  const imagesKey = images.join("|");
  useEffect(() => setIndex(0), [imagesKey]);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  // Slideshow
  useEffect(() => {
    if (count < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [index, count]);

  // Scroll effect: photo lags behind the page, heading drifts down and fades
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const h = rect.height || 1;
      // 0 while the hero sits right under the header, 1 once it has slid a full height beneath it
      const progress = Math.min(Math.max((headerOffset() - rect.top) / h, 0), 1);
      if (mediaRef.current) {
        mediaRef.current.style.transform = `translate3d(0, ${progress * h * PARALLAX}px, 0)`;
      }
      if (textRef.current) {
        textRef.current.style.transform = `translate3d(0, ${progress * 40}px, 0)`;
        textRef.current.style.opacity = String(Math.max(1 - progress * 1.6, 0));
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      // Phones: 16:9 so the title has room; tablets and up: 3:1 (33.34% of the screen width).
      // Capped at 75% of the screen height on very wide monitors.
      className="relative w-full aspect-[16/9] md:aspect-auto md:h-[33.34vw] max-h-[75vh] overflow-hidden bg-slate-800 flex items-center"
      style={count ? undefined : { background: fallbackBackground }}
      aria-roledescription={count > 1 ? "carousel" : undefined}
      aria-label={`${brandName} banner`}
    >
      {count > 0 && (
        <div
          ref={mediaRef}
          className="absolute inset-0 will-change-transform"
          aria-hidden="true"
        >
          {images.map((src, i) => (
            <img
              key={`${src}-${i}`}
              src={src}
              alt=""
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              decoding="async"
              sizes="100vw"
              draggable={false}
              // Narrow screens crop the sides of a wide photo: keep the right-hand subject in view there
              className={`absolute inset-0 w-full h-full object-cover object-[72%_50%] md:object-center select-none transition-opacity duration-1000 ease-in-out ${
                i === index ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}
        </div>
      )}
      {/* light shade on the left so the text reads; only when there is text (stronger on phones) */}
      {count > 0 && hasText && (
        <div
          className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-black/5 md:from-black/45 md:via-black/15 md:to-transparent"
          aria-hidden="true"
        />
      )}

      {/* Text only appears when the admin has filled it in for this brand */}
      {hasText ? (
        <div ref={textRef} className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full text-white will-change-transform">
          {title ? (
            <h1 className="font-display text-[clamp(1.75rem,4.2vw,4rem)] font-bold uppercase tracking-tight leading-[1.05] drop-shadow-sm break-words max-w-[85%] md:max-w-3xl">
              {title}
            </h1>
          ) : (
            <h1 className="sr-only">{brandName}</h1>
          )}
          {tagline && (
            <p className={`${title ? "mt-2 sm:mt-3 lg:mt-5" : ""} text-[clamp(0.85rem,1.35vw,1.25rem)] text-white/95 max-w-[85%] md:max-w-2xl leading-snug line-clamp-2 drop-shadow-sm`}>
              {tagline}
            </p>
          )}
        </div>
      ) : (
        // Nothing visible, but the page keeps one heading for search engines and screen readers
        <h1 className="sr-only">{brandName}</h1>
      )}

      {count > 1 && (
        <div className="absolute bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-10 flex gap-2">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 ${i === index ? "w-7 bg-white" : "w-2 bg-white/55 hover:bg-white/80"}`}
              aria-label={`Show image ${i + 1} of ${count}`}
              aria-current={i === index}
            />
          ))}
        </div>
      )}
    </section>
  );
});
BrandHero.displayName = "BrandHero";

/** Height of the sticky site header, so the effect starts as soon as the hero meets it */
function headerOffset() {
  return document.querySelector("header")?.getBoundingClientRect().height ?? 0;
}
