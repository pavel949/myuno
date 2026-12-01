# Rollback: listing-intake scrape allowlist

Change: `intake-listing-agent` forwards only https URLs on the server-owned
allowlist (`supabase/functions/intake-listing-agent/scrape-hosts.ts`) to the
scraping provider.

Security-preserving rollback: do not remove the allowlist. If a legitimate
source is blocked, add its hostname to the `INTAKE_SCRAPE_ALLOWED_HOSTS`
secret (comma-separated hostnames, subdomains included) or to
`LISTING_PORTAL_HOSTS` and redeploy the function. No data or schema changed.
