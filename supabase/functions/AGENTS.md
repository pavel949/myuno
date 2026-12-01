# supabase/functions rules
- Listing-intake scraping sends only https URLs on the server-owned host allowlist (`intake-listing-agent/scrape-hosts.ts`, operator-extended via the `INTAKE_SCRAPE_ALLOWED_HOSTS` secret) to the paid scraper; request input never extends it, so admin-chosen URLs cannot become arbitrary outbound fetches.
