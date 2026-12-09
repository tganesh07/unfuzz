const DEFAULT_SITE_URL = "https://bytebeauty.dev";

function normalizeSiteUrl(rawUrl: string | undefined): string {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return DEFAULT_SITE_URL;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const SITE_CONFIG = {
  name: "Byte Beauty",
  packageName: "byte-beauty",
  tagline: "Precision formatting & encoding in your browser.",
  description:
    "Fast, privacy-first developer utilities for SQL, JSON, XML, and URLs. 100% client-side execution with zero backend, zero tracking, and zero payload storage.",
  url: SITE_URL,
  author: "Byte Beauty",
} as const;

export function buildCanonicalUrl(path = "/"): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const withTrailingSlash = normalizedPath.endsWith("/")
    ? normalizedPath
    : `${normalizedPath}/`;
  return `${SITE_CONFIG.url}${withTrailingSlash}`;
}
