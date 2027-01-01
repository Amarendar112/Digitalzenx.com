# DigitalZenX Hidden AI Chat Proxy (Cloudflare Worker)

This Worker keeps **every API key completely hidden on the server** — nothing secret is ever bundled into the React frontend or visible in DevTools.

## Auto-Failover Order
1. **Google Gemini** (`GEMINI_API_KEY`, default `gemini-2.5-flash`)
2. **Groq** (`GROQ_API_KEY`, default `openai/gpt-oss-20b`)
3. **OpenRouter** (`OPENROUTER_API_KEY`, default `openrouter/free` auto-router)
4. If all configured providers hit rate limits (`429`) or fail, the frontend silently falls back to its built-in **DigitalZenX Instant Guide** (\$0 forever).

## Deploy Steps (Free Cloudflare Workers Plan — 100,000 req/day)

```powershell
cd worker
npx wrangler login

# Add your rotated secret keys (stored encrypted in Cloudflare, never in Git or frontend)
npx wrangler secret put GEMINI_API_KEY

# Optional backup providers for automatic failover:
npx wrangler secret put GROQ_API_KEY
npx wrangler secret put OPENROUTER_API_KEY

# Deploy
npx wrangler deploy
```

Wrangler outputs your public proxy URL, e.g.:
`https://digitalzenx-chat-proxy.<your-subdomain>.workers.dev`

Add **only that public URL** (no API keys!) to your website's `.env`:

```env
VITE_CHAT_API_URL=https://digitalzenx-chat-proxy.<your-subdomain>.workers.dev
```

Then rebuild the frontend:

```powershell
npm.cmd run build
```

## Optional Secrets for DigitalZenX AI Growth Engine (`/api/growth/*`)
The Growth Engine already works live using your existing `GEMINI_API_KEY` secret and D1 database `digitalzenx-growth-db` (`GROWTH_DB`).

To unlock full **Mobile & Desktop PageSpeed scores + real screenshots** and **Google Safe Browsing threat lookups**, add these free-tier API keys as encrypted Wrangler secrets (never put them in frontend `.env`):

```bat
cd /d c:\Users\LENOVO\Digitalzenx.com\worker
npx -y wrangler secret put PAGESPEED_API_KEY
npx -y wrangler secret put SAFE_BROWSING_API_KEY
```

### Cloudflare R2 (Optional Screenshot/PDF Storage)
R2 is not yet enabled on your Cloudflare account (`code: 10042`). If you want to persist screenshots or generated PDFs in R2 later, enable R2 once in the Cloudflare Dashboard, then create a bucket (`npx -y wrangler r2 bucket create digitalzenx-growth-assets`) and add an `r2_buckets` binding in `wrangler.jsonc`.

## Security Notes
- Never put API keys in any `VITE_*` variable.
- Rotate any API key that was ever pasted into chat or shown in a screenshot.
- `ALLOWED_ORIGINS` in `wrangler.jsonc` restricts requests to `digitalzenx.com`, `www.digitalzenx.com`, and local preview origins.
