import { describe, expect, it } from 'vitest';
import {
  isApprovedScrapeUrl,
  isCloudStorageUrl,
  parseExtraScrapeHosts,
} from '../../../supabase/functions/intake-listing-agent/scrape-hosts';

describe('listing intake scrape destination allowlist', () => {
  it('admits approved listing portals and photo-sharing hosts', () => {
    expect(isApprovedScrapeUrl('https://www.airbnb.com/rooms/123')).toBe(true);
    expect(isApprovedScrapeUrl('https://www.airbnb.co.th/rooms/123')).toBe(true);
    expect(isApprovedScrapeUrl('https://www.booking.com/hotel/th/x.html')).toBe(true);
    expect(isApprovedScrapeUrl('https://disk.yandex.ru/d/abc')).toBe(true);
    expect(isCloudStorageUrl('https://drive.google.com/drive/folders/abc')).toBe(true);
  });

  it('rejects arbitrary public sites', () => {
    expect(isApprovedScrapeUrl('https://example.com/listing')).toBe(false);
    expect(isApprovedScrapeUrl('https://evil.example/?next=drive.google.com')).toBe(false);
    expect(isCloudStorageUrl('https://evil.example/drive.google.com/x')).toBe(false);
  });

  it('rejects look-alike hosts, credentials, ports, plain http and private targets', () => {
    expect(isApprovedScrapeUrl('https://airbnb.com.evil.example/rooms/1')).toBe(false);
    expect(isApprovedScrapeUrl('https://notbooking.com/x')).toBe(false);
    expect(isApprovedScrapeUrl('https://booking.com@evil.example/x')).toBe(false);
    expect(isApprovedScrapeUrl('https://booking.com:8443/x')).toBe(false);
    expect(isApprovedScrapeUrl('http://booking.com/x')).toBe(false);
    expect(isApprovedScrapeUrl('https://169.254.169.254/latest')).toBe(false);
    expect(isApprovedScrapeUrl('not a url')).toBe(false);
  });

  it('extends only through operator configuration, dropping malformed entries', () => {
    const extra = parseExtraScrapeHosts(' FazWaz.com, *.bad, https://x.com/y ,, hipflat.co.th ');
    expect(extra).toEqual(['fazwaz.com', 'hipflat.co.th']);
    expect(isApprovedScrapeUrl('https://www.fazwaz.com/p/1', extra)).toBe(true);
    expect(isApprovedScrapeUrl('https://www.fazwaz.com/p/1')).toBe(false);
    expect(parseExtraScrapeHosts(undefined)).toEqual([]);
  });
});
