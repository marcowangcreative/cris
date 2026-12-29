# Flow.etc Listing Studio

Internal listing desk for Flow.etc / flowe.etc. The team photographs a garment, records what is actually known, drafts marketplace copy for Vinted US, Depop, Poshmark, and eBay, and prices from sold comps entered by hand.

This is a shared studio, not a browser-only toy: drafts live in SQLite so phones and laptops see the same garments.

## What it does

1. Upload front, back, and label/tag photos, plus optional detail shots.
2. Optional server-side vision drafts category, colors, pattern, silhouette, and related terms. Brand, fabric %, MSRP, and original product name stay **UNKNOWN** unless a label is readable or a person types them.
3. Every field is tagged **VERIFIED**, **ESTIMATE**, or **UNKNOWN**.
4. Searchable fashion terminology library used by the vision prompt.
5. One master fact sheet generates per-marketplace title, description, and tags, clipped to the limits in `config/marketplaces.json`.
6. Sold comps (platform, price, condition, link) produce median, 25th percentile, a quick-sale price, a max-profit price, and net after platform fee.
7. Garment list with status `draft` / `ready` / `listed`, plus copy-to-clipboard buttons.
8. Shared password gate.

No marketplace scraping.

## Setup

From this folder:

```bash
cd flowe-listing-studio
cp .env.example .env
```

Edit `.env`:

- `STUDIO_PASSWORD` — required. Shared team password.
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` — optional. If both are empty, the app still runs and facts are entered by hand.
- If both keys are set, OpenAI is used unless `VISION_PROVIDER=anthropic`.

Never commit `.env` or paste keys into the repo.

```bash
npm install
npm test
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Sign in with `STUDIO_PASSWORD`. Use **Try an example** to open the seeded olive work shirt.

On a phone, use the same machine’s LAN address, for example `http://192.168.x.x:3000`. Photo inputs accept the camera.

### Production-style local run

```bash
npm run build
npm start
```

## Vision keys

The vision step runs on the server and reads keys only from the environment:

| Variable | Role |
| --- | --- |
| `OPENAI_API_KEY` | OpenAI vision (`OPENAI_VISION_MODEL`, default `gpt-4o-mini`) |
| `ANTHROPIC_API_KEY` | Anthropic vision (`ANTHROPIC_VISION_MODEL`, default `claude-3-5-sonnet-latest`) |
| `VISION_PROVIDER` | Optional: `openai` or `anthropic` |

Without a key, **Draft facts from photos** explains the fallback and the team fills the fact sheet by hand.

Vision needs JPEG, PNG, WEBP, or GIF. The seeded example uses SVG placeholders, so it is meant for walking the UI, not for a live vision call.

## Provenance rules

| Tag | Meaning |
| --- | --- |
| VERIFIED | Read from a label/tag photo, or typed by a teammate |
| ESTIMATE | Inferred from garment photos |
| UNKNOWN | Not known. Shown empty |

The studio never fabricates brand, fabric percentages, MSRP, or original product name. Listing copy omits those fields unless they are VERIFIED.

## Marketplace limits and fees

`config/marketplaces.json` holds title/description/tag limits and seller-fee formulas. **Check these against current platform docs and the live listing form before a listing day.** Platforms change limits and fees, and some limits are unpublished.

Working defaults used here (29 Dec 2026):

- **Vinted US:** title 100 / description 2000 from Vinted Pro API docs. Consumer help pages publish no length. Seller fee treated as $0.
- **Depop:** no title field; first line of the description is the title. 80 / 1000 are studio budgets, not published Depop caps. Up to 5 hashtags. US fee default: 3.3% + $0.45.
- **Poshmark:** title 80, description 1500, up to 3 style tags. Fee default: $2.95 under $15, otherwise 20%.
- **eBay:** title 80. Description budget 4000 in this studio. Fee default: 13.6% + $0.30 at $10 or less, otherwise + $0.40. Most-categories rate; bags and athletic shoes differ.

Fees are editable in **Fees & limits**. Net math uses item price only and ignores shipping, tax, and ads.

## Pricing method

Comps are typed in. The app does not fetch sold listings.

- Median and 25th percentile use linear interpolation on the sorted sold prices.
- Quick-sale = 25th percentile.
- Max-profit = median when there are fewer than 4 comps; 75th percentile when there are 4 or more.

## Data

SQLite file: `data/studio.db`. Photos: `data/uploads/`. Both stay on the machine that runs the server. For a later hosted setup, the schema is small enough to move to Postgres.

## Tests

```bash
npm test
```

Covers listing length limits, provenance carried into copy, and pricing/fee math.

## What still needs Marco

- A real `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` if the team wants photo drafts.
- A team `STUDIO_PASSWORD`.
- Verification of current Vinted / Depop / Poshmark / eBay title rules and seller fees.
- Real garment photos; the example uses placeholder art and sample comps.
