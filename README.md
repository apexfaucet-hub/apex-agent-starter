# APEX Agent Starter Kit & MCP Cookbook

Zero-crypto **30-second starter kit** and MCP cookbook for AI agents using **376 pay-per-call APIs**, **419 hosted MCP tools**, and **351 card-payable API storefronts** at [apexfaucet.xyz](https://apexfaucet.xyz).

Pay by **credit/debit card from $5** (no wallet, no subscription, credits never expire) or **pay-per-call over x402 USDC**.

---

## 30-Second Quickstart

### Path A: Card API Key — Zero Crypto (Recommended)

1. Grab an instant prepaid API key (`apx_...`) at **[apexfaucet.xyz/pass/](https://apexfaucet.xyz/pass/)** or browse 351 individual tool storefronts at **[apexfaucet.xyz/api-tools/](https://apexfaucet.xyz/api-tools/)**.
   - **Starter:** `$5` · **Builder:** `$20` → `$25` credit (+25%) · **Pro:** `$50` → `$65` credit (+30%).
   - Zero crypto wallet, zero monthly subscription, credits never expire, and failed calls / invalid inputs are never charged.
2. Export your key and run your first call:

```bash
export APEX_API_KEY="apx_YOUR_KEY"

curl -sS "https://apexfaucet.xyz/api/x402/page-extract?url=https://docs.anthropic.com" \
  -H "Authorization: Bearer $APEX_API_KEY"
```

*(You can pass your key via `Authorization: Bearer apx_...`, `X-API-Key: apx_...`, or `X-APEX-PASS: apx_...`.)*

### Path B: Pay-Per-Call x402 (USDC / XNT — No Account Required)

Already running an x402 agent wallet? Call the exact same `/api/x402/*` URLs with no API key using `@x402/fetch` (Node) or `x402` (Python) with USDC on Base (`eip155:8453`), Arc (`eip155:5042`), or Solana (or XNT on X1). See the [x402 Client Cookbook Gist](https://gist.github.com/apexfaucet-hub/fca6bb3d694562f6cade8743c83a2a90) and [/.well-known/x402](https://apexfaucet.xyz/.well-known/x402).

---

## 1-Command MCP Setup (Claude Code, Cursor, VS Code, Claude Desktop)

Hosted Streamable HTTP MCP endpoint (all 419 tools): `https://apexfaucet.xyz/api/mcp`

### Claude Code (1 command)

```bash
claude mcp add --transport http apex https://apexfaucet.xyz/api/mcp \
  --header "Authorization: Bearer apx_YOUR_KEY"
```

### Cursor / VS Code / Claude Desktop

Copy [`examples/mcp-config.json`](examples/mcp-config.json):

```json
{
  "mcpServers": {
    "apex": {
      "url": "https://apexfaucet.xyz/api/mcp",
      "headers": {
        "Authorization": "Bearer apx_YOUR_KEY"
      }
    }
  }
}
```

> **Tip (save context window):** Connect to a focused profile instead of all 419 tools: `/api/mcp/web` (42 tools), `/api/mcp/dev` (32), `/api/mcp/ai` (31), `/api/mcp/defi` (37), or `/api/mcp/safety` (25). For local stdio MCP clients, see [apexfaucet-hub/apex-x1-mcp](https://github.com/apexfaucet-hub/apex-x1-mcp).

---

## Three Core Workflows

| Tool | Price | Free Tier | MCP Tool | Storefront / UI |
|---|---:|---|---|---|
| **`page-extract`** | `$0.009` / call | 1 free call/day at `/api/free/page-extract` | `page_extract` | [apexfaucet.xyz/api-tools/page-extract/](https://apexfaucet.xyz/api-tools/page-extract/) |
| **`workflow-run`** | `$0.015` / call | 3 free previews/day at `/studio/` | `workflow_run` | [apexfaucet.xyz/studio/](https://apexfaucet.xyz/studio/) · [storefront](https://apexfaucet.xyz/api-tools/workflow-run/) |
| **`ai-readiness-pack`** | `$0.05` API / `$29` full kit | Free live audit at `/b2b/` | `ai_readiness_pack` | [apexfaucet.xyz/b2b/](https://apexfaucet.xyz/b2b/) · [storefront](https://apexfaucet.xyz/api-tools/ai-readiness-pack/) |

---

### 1. `page-extract` — Headless Chrome SPA & Docs Extractor (`$0.009`)

Renders JavaScript-heavy SPAs, docs, and web apps in real headless Chrome and returns structured title, metadata, headings, clean text/markdown, and links.

**Free daily sample (no key required, 1/day):**

```bash
curl -sS "https://apexfaucet.xyz/api/free/page-extract?url=https://example.com"
```

**Paid call (`$0.009`, card API key):**

```bash
curl -sS "https://apexfaucet.xyz/api/x402/page-extract?url=https://example.com&full=1" \
  -H "Authorization: Bearer $APEX_API_KEY"
```

---

### 2. `workflow-run` — Atomic 1–6 Step Parallel DAG Workflows (`$0.015`)

Execute 1 to 6 APEX tools in parallel dependency waves in a single HTTP/MCP call and receive a unified payload plus an **Ed25519 cryptographic execution receipt**.

Built-in blueprints: `quant_alpha_desk`, `b2b_enterprise_recon`, `agent_due_diligence`, `deep_market_intel`, `security_surface_scan` — or pass your own `steps` DAG.

**Free interactive preview (no key required, 3/day at [apexfaucet.xyz/studio/](https://apexfaucet.xyz/studio/)):**

```bash
curl -sS -X POST "https://apexfaucet.xyz/api/studio/preview" \
  -H "Content-Type: application/json" \
  -d '{"blueprint":"b2b_enterprise_recon","domain":"cloudflare.com"}'
```

**Paid atomic workflow with Ed25519 receipt (`$0.015`):**

```bash
curl -sS -X POST "https://apexfaucet.xyz/api/x402/workflow-run" \
  -H "Authorization: Bearer $APEX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "blueprint": "b2b_enterprise_recon",
    "domain": "cloudflare.com"
  }'
```

**Custom parallel DAG (`steps`):**

```bash
curl -sS -X POST "https://apexfaucet.xyz/api/x402/workflow-run" \
  -H "Authorization: Bearer $APEX_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "steps": [
      {"id": "pulse", "tool": "crypto-pulse"},
      {"id": "arb", "tool": "prediction-arb", "params": {"limit": "5"}}
    ]
  }'
```

---

### 3. `ai-readiness-pack` — Automated AI-Readiness & Security Implementation Pack (`$0.05` API / `$29` Full Kit)

Audits any company domain live and generates ready-to-deploy files & configs:
- `/llms.txt`
- `/.well-known/agent-card.json` (A2A v1)
- Exact DNS `DMARC` / `SPF` records
- HTTP security headers (`HSTS`, `CSP`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`)

Need a human-friendly report and instant zip download for your domain? Get the complete **`$29` full domain kit** (no code required) at **[apexfaucet.xyz/b2b/](https://apexfaucet.xyz/b2b/)**.

**Free live domain audit (no key required):**

```bash
curl -sS "https://apexfaucet.xyz/api/b2b/audit?domain=cloudflare.com"
```

**Paid automated implementation pack (`$0.05` API):**

```bash
curl -sS "https://apexfaucet.xyz/api/x402/ai-readiness-pack?domain=cloudflare.com" \
  -H "Authorization: Bearer $APEX_API_KEY"
```

---

## Runnable Examples

### Node.js 20+ (Zero Dependencies)

```bash
# Try all 3 workflows in free mode (no key needed)
node examples/node-quickstart.mjs --free

# Run all 3 paid endpoints with your Card API Key
APEX_API_KEY=apx_YOUR_KEY node examples/node-quickstart.mjs

# Run a single tool with custom target
APEX_API_KEY=apx_YOUR_KEY node examples/node-quickstart.mjs --only=page-extract --url=https://example.com
```

### Python 3 (`requests`)

```bash
pip install requests

# Free mode (no key needed)
python3 examples/python_quickstart.py --free

# Paid mode with your Card API Key
APEX_API_KEY=apx_YOUR_KEY python3 examples/python_quickstart.py

# Run a single tool
APEX_API_KEY=apx_YOUR_KEY python3 examples/python_quickstart.py --only ai-readiness-pack --domain cloudflare.com
```

---

## Links & Ecosystem

- **Card API Keys ($5+):** [apexfaucet.xyz/pass/](https://apexfaucet.xyz/pass/)
- **351 Card-Payable API Storefronts:** [apexfaucet.xyz/api-tools/](https://apexfaucet.xyz/api-tools/)
- **Workflow Studio (3 free DAG previews/day):** [apexfaucet.xyz/studio/](https://apexfaucet.xyz/studio/)
- **B2B AI-Readiness Audit & $29 Fix Kit:** [apexfaucet.xyz/b2b/](https://apexfaucet.xyz/b2b/)
- **MCP Bridge Repo (stdio + Docker):** [apexfaucet-hub/apex-x1-mcp](https://github.com/apexfaucet-hub/apex-x1-mcp)
- **Free Domain Audit CLI:** [apexfaucet-hub/ai-readiness-audit](https://github.com/apexfaucet-hub/ai-readiness-audit)
- **Discovery:** [`/openapi.json`](https://apexfaucet.xyz/openapi.json) · [`/.well-known/x402`](https://apexfaucet.xyz/.well-known/x402) · [`/llms.txt`](https://apexfaucet.xyz/llms.txt) · [`/pricing/`](https://apexfaucet.xyz/pricing/)

## License

MIT
