This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Release 2.1

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for live patient inventory. Apply [the city requests migration](supabase/migrations/20261213_city_requests.sql) to the existing Supabase database before deploying the city request form. Requests record only the selected city and submission time.

Live location requires HTTPS or localhost. My Medicine List compares each pack’s listed price with its stored DRAP ceiling. Missing prices are left for the pharmacy to confirm.

## Release 2.2

Apply [the Release 2.2 migration](supabase/migrations/20261213120000_release_2_2.sql) to the existing Supabase database before deploying the app. Keep `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_PIN` on the server. The founder signs in at `/admin`; approved pharmacies use their Partner Token or magic link from `/partner`.

Stock uploads use the first worksheet and accept Excel, CSV, and pasted spreadsheet rows. Each batch can contain up to 500 entries. Use `Medicine Name, Price, In Stock` or one medicine name per line. A name without a price preserves the store price and marks it in stock. Include the pack size when the same brand has multiple packs. Publishing updates matched rows and leaves unlisted medicines in place.

Reference photos use HTTPS pack-photo URLs. Patient review ratings summarize submitted reports. Recent review tags cover the last 30 days.

## Release 2.2.1

Apply [the Release 2.2.1 migration](supabase/migrations/20261213130000_release_2_2_1.sql) to enable nationwide city votes and issue missing partner tokens for already active pharmacies. The support desk links to `/partner` and `abyanuddin92@gmail.com` by default. Set the optional `NEXT_PUBLIC_SUPPORT_WHATSAPP_NUMBER` to the official international number before building to switch the onboarding link to WhatsApp.

The patient catalog shows reported in-stock packs first. Packs without a stock report display “Call to Confirm”. The founder's seed action marks three catalog packs in stock for the selected active pharmacy. Use it only for confirmed stock.

## Release 2.2.2

Public pharmacy profiles open from patient search results. They use the public pharmacy ID and a name-derived slug, so no database migration is needed beyond the existing releases. The profile shows medicines the pharmacy has published, including those reported out of stock.

## Release 2.2.3

Search for multiple medicines with commas or newlines. Best Single-Store Matches counts each confirmed catalog item once per pharmacy. My Medicine List uses select and remove only, with per-medicine prices and call or WhatsApp actions to confirm counter availability before travel. Hospital filters use a 2 km straight-line radius when the store has confirmed coordinates and matched area descriptions otherwise.

## Release 2.3.0

The sitemap includes active pharmacies and uses the public home, partner, and privacy pages as its fallback. Set `NEXT_PUBLIC_SITE_URL` when deploying to a different public origin. `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` is optional.

Landmark searches show open exact matches and then open stores in the broader area. The bottom toggle reveals closed stores and those without scheduled hours. The Radar Assistant uses local matching and browser storage. Microphone and playback support depend on the browser and its speech services.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
