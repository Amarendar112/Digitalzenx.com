# Digitalzenx.com

Enterprise website homepage for **DigitalZenX** — Digital Marketing | Software Development | AI Automation.

## Tagline

> Innovate. Automate. Accelerate.

## Tech Stack

- React 19 + TypeScript
- Vite 6
- `lucide-react`
- Custom CSS design tokens & responsive layouts

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Configuration

Update editable company placeholders before production launch in `src/data/siteData.ts`:

- `BRAND_CONFIG.contact` — verified business email, phone number, and address
- `BRAND_CONFIG.social` — official social profile URLs
- `IMPACT_METRICS` — verified company metrics
- `PORTFOLIO_ITEMS` — verified client case studies and live links

Connect the inquiry form in `src/components/ContactDialog.tsx` to your preferred email API or CRM webhook.
