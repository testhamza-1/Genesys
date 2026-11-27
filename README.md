# Genesys — S3 test website

Static site in `site/`: replica of bayanatcx.com plus CX calculator, customer discovery, Genesys pricing and a chat widget. Deployed to the `hms-s3-vibecoding` S3 bucket via CloudFront. See `docs/ARCHITECTURE.md` for the backend and statistics roadmap.

## Deploy
Pushing changes under `site/` to `main` (or `claude/s3-testing-website-wrill5`) runs
`.github/workflows/deploy.yml`, which syncs `site/` to S3 and invalidates CloudFront.
It can also be run manually from the Actions tab ("Run workflow").

## One-time setup
Add these **repository variables** (Settings → Secrets and variables → Actions → Variables):

| Variable | Example |
|---|---|
| `AWS_ROLE_ARN` | `arn:aws:iam::123456789012:role/github-deploy-genesys` |
| `AWS_REGION` | `us-east-1` |
| `CLOUDFRONT_DISTRIBUTION_ID` | `E1ABCD2EFGHIJK` |

The IAM role must trust GitHub OIDC (`token.actions.githubusercontent.com`) for this repo and allow
`s3:ListBucket` on the bucket, `s3:PutObject`/`s3:DeleteObject`/`s3:GetObject` on `bucket/*`, and
`cloudfront:CreateInvalidation` on the distribution.

In CloudFront, set the **default root object** to `index.html`. For a private bucket (OAC),
also map 403/404 errors to `/error.html` under *Error pages*.
