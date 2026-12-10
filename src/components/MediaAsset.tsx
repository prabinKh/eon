import type { ImgHTMLAttributes } from "react";

export const MEDIA_ACCEPT =
  "image/*,video/mp4,video/webm,video/ogg,video/quicktime,video/*";

const VIDEO_EXT_RE = /\.(mp4|webm|ogg|ogv|mov|m4v)(?:$|[?#])/i;

/**
 * Returns true if the given media URL points to a video asset.
 */
export function isVideoUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("data:video/")) return true;
  if (VIDEO_EXT_RE.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed, "http://localhost");
    return VIDEO_EXT_RE.test(parsed.pathname);
  } catch {
    return false;
  }
}

interface MediaAssetProps {
  src?: string | null;
  alt?: string;
  className?: string;
  fallbackSrc?: string;
  controls?: boolean;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  playsInline?: boolean;
  loading?: ImgHTMLAttributes<HTMLImageElement>["loading"];
}

/**
 * Renders either an auto-playing muted looping `<video>` or an `<img loading="lazy" decoding="async">`
 * while preserving layout classes such as `w-full h-full object-cover`.
 */
export const MediaAsset = ({
  src,
  alt = "",
  className = "w-full h-full object-cover",
  fallbackSrc,
  controls = false,
  autoPlay = true,
  muted = true,
  loop = true,
  playsInline = true,
  loading,
}: MediaAssetProps) => {
  const resolvedSrc = src || fallbackSrc || "";

  if (isVideoUrl(resolvedSrc)) {
    return (
      <video
        src={resolvedSrc}
        autoPlay={autoPlay}
        muted={muted}
        loop={loop}
        playsInline={playsInline}
        controls={controls}
        className={className}
      />
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading={loading}
      className={className}
      onError={(e) => {
        if (fallbackSrc && e.currentTarget.src !== fallbackSrc) {
          e.currentTarget.src = fallbackSrc;
        }
      }}
    />
  );
};
