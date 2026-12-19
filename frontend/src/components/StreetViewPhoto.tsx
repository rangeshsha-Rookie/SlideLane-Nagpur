import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { API_BASE, resolveStreetViewUrl } from "../lib/api";

const _env = (import.meta as unknown as { env?: Record<string, string | boolean> }).env;
const IS_DEV = Boolean(_env?.DEV);

// Cache whichever URL (local /street_view_images vs Supabase CDN) resolves first so repeat taps are 0ms
const resolvedUrlCache = new Map<string, string>();
const preloadedKeys = new Set<string>();

function buildCandidateUrls(path?: string): { primary: string; secondary: string } {
  if (!path) return { primary: "", secondary: "" };
  const clean = path.trim();
  if (!clean) return { primary: "", secondary: "" };
  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return { primary: clean, secondary: "" };
  }
  const cdnSrc = resolveStreetViewUrl(clean);
  const localSrc = `${API_BASE}/${clean.replace(/^\/+/, "")}`;
  // In local dev/Vite proxy, /street_view_images responds in ~5ms vs external CDN roundtrip;
  // in deployed cloud where local path isn't served on frontend origin, CDN is primary.
  return IS_DEV ? { primary: localSrc, secondary: cdnSrc } : { primary: cdnSrc, secondary: localSrc };
}

/** Silently preloads street-view images into browser cache so tapping any lane shows photos instantly. */
export function preloadStreetViewPaths(paths: Array<string | undefined>): void {
  if (typeof window === "undefined") return;
  for (const raw of paths) {
    if (!raw) continue;
    const key = raw.trim();
    if (!key || preloadedKeys.has(key)) continue;
    preloadedKeys.add(key);

    const { primary, secondary } = buildCandidateUrls(key);
    if (!primary) continue;

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      resolvedUrlCache.set(key, primary);
    };
    img.onerror = () => {
      if (secondary && secondary !== primary) {
        const fb = new Image();
        fb.decoding = "async";
        fb.onload = () => {
          resolvedUrlCache.set(key, secondary);
        };
        fb.src = secondary;
      }
    };
    img.src = primary;
  }
}

interface StreetViewPhotoProps {
  path?: string;
  alt: string;
  fallback: ReactNode;
  style?: CSSProperties;
}

/** Displays a preloaded street-view photo with shimmer placeholder and instant dual-source fallback. */
export default function StreetViewPhoto({ path, alt, fallback, style }: StreetViewPhotoProps) {
  const key = path?.trim() || "";
  const { primary, secondary } = buildCandidateUrls(key);
  const cached = key ? resolvedUrlCache.get(key) : undefined;

  const [activeSrc, setActiveSrc] = useState<string>(() => cached || primary);
  const [loaded, setLoaded] = useState<boolean>(() => Boolean(cached));
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    const hit = key ? resolvedUrlCache.get(key) : undefined;
    if (hit) {
      setActiveSrc(hit);
      setLoaded(true);
      setFailed(false);
    } else if (primary) {
      setActiveSrc(primary);
      setLoaded(false);
      setFailed(false);
    } else {
      setActiveSrc("");
      setLoaded(false);
      setFailed(true);
    }
  }, [key, primary]);

  if (!activeSrc || failed) {
    return <>{fallback}</>;
  }

  return (
    <div
      className={loaded ? "sv-frame loaded" : "sv-frame sv-shimmer"}
      style={{ width: "100%", height: "100%", ...style }}
    >
      <img
        src={activeSrc}
        alt={alt}
        loading="eager"
        decoding="async"
        onLoad={() => {
          if (key) resolvedUrlCache.set(key, activeSrc);
          setLoaded(true);
        }}
        onError={() => {
          if (secondary && activeSrc !== secondary) {
            setActiveSrc(secondary);
          } else {
            setFailed(true);
          }
        }}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          objectFit: "cover",
          borderRadius: style?.borderRadius,
          opacity: loaded ? 1 : 0,
          transition: "opacity 160ms var(--ease-out)",
        }}
      />
    </div>
  );
}
