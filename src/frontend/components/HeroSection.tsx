import { useState, useEffect, useRef, useCallback } from "react";
import { Play, Pause, ChevronLeft, ChevronRight } from "lucide-react";
import { heroService, type HeroContent } from "@/api/heroService";
import { isVideoUrl } from "@/components/MediaAsset";

const FALLBACK_SLIDES: HeroContent[] = [
  {
    id: "fallback-1",
    title: "",
    subtitle: "",
    image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=2000&q=80",
    background_image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=2000&q=80",
    media_type: "image",
    order: 1,
    is_active: true,
    specs: []
  },
  {
    id: "fallback-2",
    title: "",
    subtitle: "",
    image: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=2000&q=80",
    background_image: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=2000&q=80",
    media_type: "image",
    order: 2,
    is_active: true,
    specs: []
  },
  {
    id: "fallback-3",
    title: "",
    subtitle: "",
    image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=2000&q=80",
    background_image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=2000&q=80",
    media_type: "image",
    order: 3,
    is_active: true,
    specs: []
  },
  {
    id: "fallback-4",
    title: "",
    subtitle: "",
    image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=2000&q=80",
    background_image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=2000&q=80",
    media_type: "image",
    order: 4,
    is_active: true,
    specs: []
  }
];

const getSlideMedia = (s: HeroContent) => {
  const imgSrc = s.background_image || s.image || s.card_image || FALLBACK_SLIDES[0].image;
  const videoSrc =
    s.media_type === "video" && s.video_url
      ? s.video_url
      : isVideoUrl(s.video_url)
      ? s.video_url
      : isVideoUrl(imgSrc)
      ? imgSrc
      : null;
  return { imgSrc, videoSrc };
};

export const HeroSection = () => {
  const [slides, setSlides] = useState<HeroContent[]>(FALLBACK_SLIDES);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoRefs = useRef<Record<number, HTMLVideoElement | null>>({});
  const prevSlideIdxRef = useRef<number>(0);

  const SLIDE_DURATION = 4500;
  const VIDEO_END_DELAY_MS = 800; // Wait 0.30s after video finishes before playing next slide

  const loadSlides = useCallback(() => {
    let mounted = true;
    heroService.getAllSlides().then((data) => {
      if (mounted && Array.isArray(data) && data.length > 0) {
        const active = data
          .filter((s) => s.is_active !== false && Boolean(s.background_image || s.image || s.card_image || s.video_url))
          .sort((a, b) => (a.order || 0) - (b.order || 0));
        if (active.length > 0) {
          setSlides(active);
          setCurrentSlide((prev) => (prev >= active.length ? 0 : prev));
        }
      }
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const cleanup = loadSlides();
    const handleUpdate = () => loadSlides();
    window.addEventListener("hero-settings-updated", handleUpdate);
    return () => {
      cleanup();
      window.removeEventListener("hero-settings-updated", handleUpdate);
    };
  }, [loadSlides]);

  const total = slides.length;

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % total);
  }, [total]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + total) % total);
  }, [total]);

  const activeSlide = slides[currentSlide];
  const activeIsVideo = Boolean(activeSlide && getSlideMedia(activeSlide).videoSrc);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (endDelayRef.current) clearTimeout(endDelayRef.current);

    const slideChanged = prevSlideIdxRef.current !== currentSlide;
    prevSlideIdxRef.current = currentSlide;

    // Pause inactive videos, and start/pause the active slide video cleanly
    slides.forEach((_, idx) => {
      const vid = videoRefs.current[idx];
      if (!vid) return;
      if (idx === currentSlide) {
        if (isPlaying) {
          if (slideChanged || vid.ended) {
            vid.currentTime = 0;
          }
          void vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      } else {
        vid.pause();
        vid.currentTime = 0;
      }
    });

    // Only use fixed timer for image slides; video slides advance via onEnded + 300ms delay
    if (isPlaying && total > 1 && !activeIsVideo) {
      timerRef.current = setTimeout(() => {
        nextSlide();
      }, SLIDE_DURATION);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (endDelayRef.current) clearTimeout(endDelayRef.current);
    };
  }, [isPlaying, currentSlide, total, activeIsVideo, slides, nextSlide]);

  const handleVideoEnded = (idx: number) => {
    if (idx !== currentSlide || !isPlaying) return;
    if (endDelayRef.current) clearTimeout(endDelayRef.current);

    endDelayRef.current = setTimeout(() => {
      if (total > 1) {
        nextSlide();
      } else {
        const vid = videoRefs.current[idx];
        if (vid) {
          vid.currentTime = 0;
          void vid.play().catch(() => {});
        }
      }
    }, VIDEO_END_DELAY_MS);
  };

  return (
    <section className="relative w-full overflow-hidden bg-white h-[320px] sm:h-[440px] lg:h-[560px] border-b border-border/60">
      {slides.map((s, idx) => {
        const { imgSrc, videoSrc } = getSlideMedia(s);
        return (
          <div
            key={s.id || idx}
            className={`absolute inset-0 transition-opacity duration-700 ${
              idx === currentSlide ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            {videoSrc ? (
              <video
                ref={(el) => {
                  videoRefs.current[idx] = el;
                }}
                src={videoSrc}
                autoPlay={idx === currentSlide && isPlaying}
                muted
                playsInline
                onEnded={() => handleVideoEnded(idx)}
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={imgSrc}
                alt={s.title || `Slide ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            )}
          </div>
        );
      })}

      {/* Slide Navigation Controls */}
      {total > 1 && (
        <div className="absolute z-20 bottom-6 right-6 sm:bottom-10 sm:right-10 flex items-center gap-3 bg-white/90 backdrop-blur-md border border-border px-4 py-2.5 rounded-2xl shadow-md">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="text-slate-700 hover:text-[#CB792C] p-1 transition-colors"
            aria-label={isPlaying ? "Pause autoplay" : "Play autoplay"}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>

          {/* Indicators */}
          <div className="flex items-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentSlide(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === currentSlide ? "w-6 bg-[#CB792C]" : "w-1.5 bg-slate-300 hover:bg-slate-400"
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>

          <div className="h-4 w-[1px] bg-border mx-1" />

          {/* Arrows */}
          <button
            onClick={prevSlide}
            className="text-slate-700 hover:text-[#CB792C] p-1 transition-colors"
            aria-label="Previous slide"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={nextSlide}
            className="text-slate-700 hover:text-[#CB792C] p-1 transition-colors"
            aria-label="Next slide"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
};
