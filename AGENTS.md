# Web18 — Sewing & Quilting Independent Site

## Project Overview
- **Category**: Sewing & Quilting (缝纫兴趣)
- **Positioning**: Tools For Creative Makers
- **Target Users**: Women aged 40-70, high repurchase rate
- **Jurisdiction**: Colorado, USA
- **Return Policy**: 7 days (NOT 30 days)
- **Tech Stack**: Static HTML/CSS/JS, API-ready (fetch layer pre-built)

## Design System
### Color Palette — Warm Handcraft
- Primary: `#6B4F3F` (warm brown - thread spool)
- Accent: `#C84B31` (terracotta red - scissors/tools)
- Highlight: `#E8B86D` (honey gold - measuring/wood)
- Background: `#FAF6F0` (cream white - fabric base)
- Text: `#2D1810` (dark coffee)
- Card: `#FFFFFF`

### Design Style — Handcraft Workshop
- Fabric texture backgrounds (CSS patterns)
- Stitch/dashed decorative elements
- Rounded cards + soft shadows
- Rich CSS animations (hover scale, scroll fade-in, parallax)
- Hero fabric flutter effect
- Product card hover lift

## Project Structure
```
web18/
├── index.html              # Homepage
├── shop.html               # All products
├── category.html           # Category page (dynamic by ?cat=)
├── product.html            # Product detail (dynamic by ?id=)
├── cart.html               # Shopping cart
├── checkout.html           # Checkout
├── login.html              # Login
├── register.html           # Register
├── account.html            # User account
├── about.html              # About us
├── contact.html            # Contact us
├── policies.html           # Policies (privacy/terms/returns/shipping/cookies)
├── assets/
│   ├── css/ (style.css, animations.css, responsive.css)
│   ├── js/ (app.js, api.js, cart.js, auth.js, products.js, animations.js, scraper-data.js)
│   ├── images/ (products/, hero/, icons/)
│   └── data/ (products.json)
└── AGENTS.md
```

## Product Categories
1. Sewing Tools → Scissors, Measuring Tools, Thread Organizer
2. Quilting → Cutting Mats, Rulers, Storage
3. Embroidery → Hoops, Thread Kits, Accessories

## API Layer (api.js)
All data calls go through api.js module. Static mode uses localStorage + products.json fallback. Backend integration: change `baseURL` to `/api/v1`.

## Payment Icons
SVG brand icons (no text): Visa, Mastercard, Amex, Discover, PayPal, Apple Pay, Google Pay, Shop Pay

## Compliance
- CCPA compliant privacy policy
- Colorado state sales tax (2.9% + local)
- ADA accessibility statement
- 7-day return policy (explicitly stated, NOT 30 days)
- PCI DSS payment security statement
- Cookie policy
- COPPA compliant
