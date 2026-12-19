# Shopify Shiprocket EDD Checker

A lightweight, dependency-free **Estimated Delivery Date (EDD) & PIN code checker** for Shopify stores powered by the **Shiprocket API** and a free **Cloudflare Worker** proxy.

Built for Indian D2C stores that want fast, theme-native delivery estimates without bloated third-party apps or monthly fees.

## Features
- **Secure API Proxy:** Keeps your Shiprocket API credentials off the storefront using a Cloudflare Worker.
- **Token Caching:** Automatically caches Shiprocket JWT tokens (refreshed every 9 days, ahead of the 10-day expiry).
- **Drop-in Shopify Section:** Works with any Online Store 2.0 theme (Dawn, Sahara, etc.) with full Theme Editor settings.
- **COD Availability:** Displays whether Cash on Delivery is available alongside the estimated delivery date.
- **Remembered PIN Code:** Saves the shopper's last checked PIN code in `localStorage`.

## Repo Structure
```text
shopify-shiprocket-edd/
├── worker/
│   ├── index.js               # Cloudflare Worker proxy (Shiprocket auth + serviceability)
│   └── wrangler.toml          # Wrangler configuration
├── sections/
│   └── shiprocket-edd.liquid  # Drop-in Shopify product page section
├── LICENSE
└── README.md
