/**
 * Server-owned destination allowlist for listing-intake scraping.
 *
 * The caller chooses the URL, so the paid scraping provider is only ever
 * pointed at listing portals and photo-sharing hosts named here (or added by
 * operators through the INTAKE_SCRAPE_ALLOWED_HOSTS secret). Request input can
 * never extend this list.
 */
import { validateExternalUrlForSSRF } from "../_shared/ssrf-guard.ts";

/** Photo/album sharing hosts admins paste alongside listing text. */
export const CLOUD_STORAGE_HOSTS: readonly string[] = [
  "disk.yandex.ru",
  "disk.yandex.com",
  "yadi.sk",
  "drive.google.com",
  "photos.google.com",
  "photos.app.goo.gl",
  "dropbox.com",
  "cloud.mail.ru",
];

/** Listing portals already supported by the platform's import tools. */
export const LISTING_PORTAL_HOSTS: readonly string[] = [
  "airbnb.com",
  "booking.com",
  "agoda.com",
  "vrbo.com",
  "expedia.com",
  "tripadvisor.com",
  "trip.com",
  "ostrovok.ru",
  "sutochno.ru",
  "avito.ru",
  "cian.ru",
];

const HOST_PATTERN = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
const AIRBNB_COUNTRY_HOST = /^([a-z0-9-]+\.)*airbnb\.(com?\.)?[a-z]{2,3}$/;

/** Parses the operator-managed secret; malformed entries are dropped, never widened. */
export function parseExtraScrapeHosts(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,]+/)
    .map((entry) => entry.trim().toLowerCase().replace(/^\.+/, ""))
    .filter((entry) => HOST_PATTERN.test(entry));
}

function matchesHost(hostname: string, allowed: readonly string[]): boolean {
  return allowed.some((host) => hostname === host || hostname.endsWith(`.${host}`));
}

function safeHostname(rawUrl: string): string | null {
  if (typeof rawUrl !== "string" || rawUrl.length > 2048) return null;
  if (!validateExternalUrlForSSRF(rawUrl).allowed) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password || parsed.port) return null;
    return parsed.hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return null;
  }
}

/** True only for an https URL whose hostname is a known photo-sharing host. */
export function isCloudStorageUrl(rawUrl: string): boolean {
  const hostname = safeHostname(rawUrl);
  return hostname !== null && matchesHost(hostname, CLOUD_STORAGE_HOSTS);
}

/** True only for an https URL on a server-approved scraping destination. */
export function isApprovedScrapeUrl(rawUrl: string, extraHosts: readonly string[] = []): boolean {
  const hostname = safeHostname(rawUrl);
  if (hostname === null) return false;
  return (
    matchesHost(hostname, CLOUD_STORAGE_HOSTS) ||
    matchesHost(hostname, LISTING_PORTAL_HOSTS) ||
    AIRBNB_COUNTRY_HOST.test(hostname) ||
    matchesHost(hostname, extraHosts)
  );
}
