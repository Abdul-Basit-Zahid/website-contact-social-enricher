# Publishing Checklist: website-contact-social-enricher

## 1. Actor Metadata
- **Name:** `website-contact-social-enricher`
- **Title:** `Website Contact & Social Links Enricher`
- **Description:** `Visits business websites to extract public emails, phone numbers, and social links (LinkedIn, X, Instagram, Facebook).`
- **Version:** `0.1.0`
- **Category:** Lead Generation / B2B Outreach / Web Scraping

## 2. Tested Performance
- Unit Tests: 5/5 passed via `node --test "test/*.test.js"`.
- SSRF protection, email validation, phone regex, and contact subpage discovery verified.

## 3. PPE Pricing Setup
- **Primary Event:** `enriched-domain`
  - Title: `Enriched Domain`
  - Price: `$0.005`
  - Description: `Charged for each business domain enriched with public contact emails, phone numbers, and social links.`
- **Start Event:** `apify-actor-start`
  - Title: `Actor Start`
  - Price: `$0.00005`
  - Description: `Charged once per run start.`
- **Minimum Run Limit:** `$0.01`
- Remove default `apify-default-dataset-item` result charge.
