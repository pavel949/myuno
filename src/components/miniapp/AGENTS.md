# src/components/miniapp

- Marketplace catalogues take intro, category chips, sort, results toolbar and gutters from `MiniAppLayout` props, list with `MARKETPLACE_CARD_GRID` and the bordered `CatalogCard`, and keep search/category/filters/sort in the URL; page-local copies of these drift apart and lose state on Back. Routes and each vertical's request/booking/payment logic stay untouched.
