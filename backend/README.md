# Backend: chat + customer discovery (AWS Lambda)

Two Lambda functions built from one package (`dist/bayanat-backend.zip`), both using Claude Haiku 5.5 (`claude-haiku-5-5`).

| Function | Handler | Timeout | Memory | Website setting (`site/config.js`) |
|---|---|---|---|---|
| `bayanat-chat` | `src/chat.handler` | 30 sec | 256 MB | `chatApiUrl` |
| `bayanat-discovery` | `src/discovery.handler` | 2 min | 512 MB | `discoveryApiUrl` |

## Build & test
```sh
npm install
npm test          # runs against a fake AI service, no API key needed
sh build.sh       # creates dist/bayanat-backend.zip
```

## Environment variables (Lambda → Configuration → Environment variables)
| Name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | Your key from console.anthropic.com |
| `ALLOWED_ORIGINS` | `https://d1d74cmrfcz80z.cloudfront.net` (add `,https://bayanatcx.com` later) |
| `MODEL` | Optional. Defaults to `claude-haiku-5-5` |

## Notes
- Discovery reads the company website (home page + up to 4 about/contact/FAQ/support pages) and any review links.
  LinkedIn, Instagram, Facebook, X and TikTok are skipped on purpose: their terms forbid automated collection.
- Industry averages live in `src/benchmarks.json` (all empty to start, shown as "-"). Fill them in as you collect data.
- Cost control: set a monthly spend limit in the Anthropic console, and set **reserved concurrency** (e.g. 5) on each
  function so nobody can run up a big bill.
