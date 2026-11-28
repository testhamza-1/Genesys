# Bayanat CX website: architecture & roadmap

## What's live now (static, on S3 + CloudFront)
| Page | File | Needs a backend? |
|---|---|---|
| Home, Services, Contact | `index.html`, `services.html`, `contact.html` | No |
| CX Calculator (NPS, CSAT, CES, FCR, retention/churn, CLV, abandonment/AHT, service level) | `cx-calculator.html` | No |
| Genesys pricing calculator | `pricing.html` | No |
| Chat widget (every page) | `chat.js` | Optional: FAQ answers work without one |
| Customer Discovery | `discovery.html` | **Yes** |

Backend URLs go in `site/config.js` (`chatApiUrl`, `discoveryApiUrl`). While they are empty, the
pages still work: chat answers from a built-in FAQ, and Discovery shows a "not connected yet" notice.

## Phase 2: backend (AWS, same account as the S3 bucket)

```
Browser ──► CloudFront ──► S3 (static pages)
   │
   └──► API Gateway ──► Lambda "chat"       ──► LLM
                   └──► Lambda "discovery"  ──► fetch website + review/social sources
                                             ──► LLM: extract feedback themes & sentiment
                                             ──► compare with benchmark table (DynamoDB / S3 JSON)
                                             ──► save report (DynamoDB) for Phase 3 stats
```

### Discovery flow
1. **Collect**: fetch the customer's website pages (home, about, contact, FAQ), plus public review pages.
2. **Social media, done legally**: LinkedIn, Instagram, Facebook and X **forbid scraping** in their terms.
   Use their official APIs, a licensed data provider, or public review sources that allow access
   (Google Places API for Google reviews, Trustpilot's API, app-store reviews).
3. **Analyse with an LLM**: summary, strengths, pain points, sentiment split, recommendations, as JSON.
4. **Benchmark**: look up the vertical's averages (NPS, CSAT, response time, rating) from a curated
   benchmark table you maintain, and put them next to the customer's values.
5. **Store** every run (inputs, extracted themes, scores) so Phase 3 has data to model.

Response JSON expected by `discovery.js`:
```json
{
  "summary": "string",
  "sentiment": { "positive": 62, "neutral": 23, "negative": 15 },
  "strengths": ["..."], "painPoints": ["..."], "recommendations": ["..."],
  "benchmarks": [{ "metric": "Google rating", "customer": 3.9, "verticalAvg": 4.2, "unit": "" }],
  "sources": ["https://..."]
}
```
Chat API: `POST {messages:[{role, content}]}` returns `{reply: "..."}`.

### LLM choice
**Decision: start with Claude Haiku 5.5 (`claude-haiku-5-5`) for both chat and discovery.** Code is in `backend/` (see `backend/README.md`).
To switch a function to another model later, set its `MODEL` environment variable.

| Option | Cost | Notes |
|---|---|---|
| Claude Opus 5.5 (`claude-opus-5-5`) | $4 / $20 per million input/output tokens | Best quality for nuanced feedback analysis |
| Claude Haiku 5.5 (`claude-haiku-5-5`) | $0.10 / $0.50 per million tokens | Very cheap; good for chat and simple extraction |
| Self-hosted open model (e.g. on EC2) | No per-token fee, but you pay for the server | More setup and maintenance; usually lower quality |

There is no truly free hosted option at production quality. A small hosted model costs very little per report.

## Phase 3: statistical analysis (recommended models)

**Main recommendation: a Bayesian hierarchical (multilevel) model**, with customers grouped inside verticals.
- Why: each customer has only a small, noisy sample (a handful of reviews and posts). A hierarchical model
  *borrows strength* from the vertical, so it doesn't over-react to 5 angry reviews. It also directly answers
  "is this customer really above or below its industry?" with a probability, not just a difference.
- Example: `rating_ij ~ Ordinal(μ + vertical_j + customer_ij)` (reviews are 1-5 stars, so ordinal),
  or a binomial model for the share of negative mentions.
- Tools: Python `PyMC` or `bambi`, or R `brms`.

**Supporting models, by question:**
| Question | Model |
|---|---|
| How does the customer compare with its vertical? | Hierarchical model above; simpler version: percentile rank / z-score vs. the vertical's distribution |
| What drives NPS or CSAT? (key-driver analysis) | **Ordinal logistic regression** (scores are ordered 0-10 / 1-5), plus **Shapley / relative-weights** importance to rank drivers |
| Which themes appear in feedback? | LLM theme tagging, or BERTopic; then compare theme frequency vs. vertical with a chi-square / two-proportion test |
| Is sentiment changing over time? | Interrupted time series / regression on monthly sentiment |
| Which customers are likely to churn? | Logistic regression (start here), then gradient boosting; survival (Cox) model if you have dates |

Start simple (percentiles + ordinal regression) once you have ~30+ customers per vertical, and move to the
hierarchical model as data grows. Every Discovery run must be stored in a consistent format for this to work.
