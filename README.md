# APEX Agent Starter Kit & x402 Loop Cookbook

Drop-in **30-second starter kit** and MCP cookbook for autonomous trading bots, DeFi agents, and AI workflows using **416+ pay-per-call x402 APIs** and **455 hosted `@x402/mcp` v2 tools** at [apexfaucet.xyz](https://apexfaucet.xyz).

Pay per call from **`$0.001`** over **x402** (USDC on Base, Solana, or Arc; `USD1`/`U` on BNB Chain; XNT on X1 — no account required), mint a zero-gas **`$0.10` Starter Prepaid Pass (`$0.12` credit, +20% bonus)** at `/api/x402/api-pass-starter`, or grab a **Card API Key from `$1`** (zero crypto) at [apexfaucet.xyz/pass/](https://apexfaucet.xyz/pass/).

---

## 30-Second Quickstart

### Path A: Free Daily Preview -> Zero-Gas Prepaid Pass (`$0.10` USDC or `$1+` Card)

1. **Try free first (1 real call/day per IP, no key or wallet required):**

```bash
curl -sS "https://apexfaucet.xyz/api/free/token-rug-gate?token=0x940181a94A35A4569E4529A3CDfB74e38FD98631&chain=base"
```

2. **Switch to sub-20ms zero-gas calls with a reusable `apx_...` key:**
   - **x402 USDC Starter Pass:** `GET|POST /api/x402/api-pass-starter` — **`$0.10` -> `$0.12` credit** (+20%, 60–120 sub-cent calls)
   - **x402 Pro Passes:** `/api/x402/api-pass` (`$0.50 -> $0.65`, +30%) · `/api/x402/api-pass-pro` (`$0.99 -> $1.39`, +40%)
   - **Card API Key (zero crypto):** From **`$1`** at **[apexfaucet.xyz/pass/](https://apexfaucet.xyz/pass/)** (credits never expire; failed calls are never charged).

```bash
export APEX_API_KEY="apx_YOUR_KEY"

curl -sS "https://apexfaucet.xyz/api/x402/token-rug-gate?token=0x940181a94A35A4569E4529A3CDfB74e38FD98631&chain=base" \
  -H "X-Pass: $APEX_API_KEY"
```

*(Pass your key via `X-Pass: apx_...`, `X-APEX-PASS: apx_...`, `X-API-Key: apx_...`, or `Authorization: Bearer apx_...`. Live remaining credit is returned in `X-APEX-Pass-Balance`.)*

### Path B: Pay-Per-Call x402 (Base, Solana, BNB, Arc, X1 — Zero Signup)

Call any `/api/x402/*` URL directly with `@x402/fetch` (Node/TS) or `x402` (Python). Unpaid requests return authoritative HTTP `402` pricing + Coinbase Bazaar schemas, and `X-X402-Dry-Run: true` or `/api/x402/rehearse` dry-runs any call at `$0`. See [`/.well-known/x402-flagships.json`](https://apexfaucet.xyz/.well-known/x402-flagships.json) (~8 KB) and [`/llms.txt`](https://apexfaucet.xyz/llms.txt).

---

## 1-Command Focused MCP Setup (Save Agent Context)

Connect to a focused `<=16`-tool Streamable HTTP profile instead of loading all 455 tools (all published on the Official MCP Registry under `xyz.apexfaucet/*`):

| Focused MCP Profile | Tools | Endpoint | Best For |
|---|---:|---|---|
| **`apex-top`** | 15 | `https://apexfaucet.xyz/api/mcp/top` | Top sub-cent flagships across trading, safety, web & passes |
| **`apex-trading`** | 15 | `https://apexfaucet.xyz/api/mcp/trading` | Token rug gate, fresh launches, perp funding, whales, DEX spreads, TA |
| **`apex-alpha`** | 16 | `https://apexfaucet.xyz/api/mcp/alpha` | 55-chain Quant Verdict + PNG card, Robinhood radar, bundles & firewalls |
| **Full Hub** | 455 | `https://apexfaucet.xyz/api/mcp` | Complete catalog (`ask_apex` router + all domain tools) |

### Claude Code (1 command)

```bash
claude mcp add --transport http apex-top https://apexfaucet.xyz/api/mcp/top \
  --header "X-Pass: apx_YOUR_KEY"
```

### Cursor / VS Code / Claude Desktop / OpenClaw

Copy [`examples/mcp-config.json`](examples/mcp-config.json):

```json
{
  "mcpServers": {
    "apex-top": {
      "type": "http",
      "url": "https://apexfaucet.xyz/api/mcp/top",
      "headers": { "X-Pass": "apx_YOUR_KEY" }
    },
    "apex-trading": {
      "type": "http",
      "url": "https://apexfaucet.xyz/api/mcp/trading",
      "headers": { "X-Pass": "apx_YOUR_KEY" }
    },
    "apex-alpha": {
      "type": "http",
      "url": "https://apexfaucet.xyz/api/mcp/alpha",
      "headers": { "X-Pass": "apx_YOUR_KEY" }
    }
  }
}
```

*(For local stdio MCP clients or Docker, see [apexfaucet-hub/apex-x1-mcp](https://github.com/apexfaucet-hub/apex-x1-mcp).)*

---

## High-Frequency Loop-Native Suite (`$0.001–$0.003` / call, `GET` & `POST`)

All 10 loop-native endpoints run on live cached feeds (`<150ms`), return deterministic `{ ok, action, confidence, freshness_ms, next_poll_ms }` JSON, and include a 1/day free preview at `/api/free/<slug>`:

| Endpoint | Price | Cadence | What It Does | Free Preview |
|---|---:|---|---|---|
| `/api/x402/token-rug-gate` | `$0.002` | per swap | Pre-swap `GO/WARN/BLOCK` honeypot, rug, tax & liquidity gate across 6 chains (batch up to 5) | `/api/free/token-rug-gate` |
| `/api/x402/fresh-launches-tick` | `$0.002` | 10–30s | Rolling 60m new DEX pool launches (Base, BNB, Arc, Robinhood, X1) with 1-block buy+sell filter | `/api/free/fresh-launches-tick` |
| `/api/x402/perp-funding-tick` | `$0.002` | 15–60s | Live Hyperliquid & cross-venue perp funding rates, OI spikes, Z-score movers & squeeze alerts | `/api/free/perp-funding-tick` |
| `/api/x402/whale-flow-tick` | `$0.003` | 15–60s | Tracked Hyperliquid whale positions + X1 smart-wallet strikes + Arc whale buys | `/api/free/whale-flow-tick` |
| `/api/x402/dex-spread-tick` | `$0.002` | 5–15s | Cross-venue DEX spread dislocations, volume surges & Coinbase-vs-Hyperliquid spot/perp basis | `/api/free/dex-spread-tick` |
| `/api/x402/gas-bridge-tick` | `$0.001` | 15–30s | Sub-50ms 9-chain gas fees + cheapest Gas Drop & 55-chain Teleport micro-bridge quote | `/api/free/gas-bridge-tick` |
| `/api/x402/web-clean-extract` | `$0.002` | on-demand | Fast SSRF-safe URL -> clean LLM Markdown + OpenGraph, JSON-LD, tables & links | `/api/free/web-clean-extract` |
| `/api/x402/agent-prompt-shield` | `$0.002` | per input | `<20ms` deterministic prompt-injection, jailbreak, secret-exfil & phishing firewall | `/api/free/agent-prompt-shield` |
| `/api/x402/x402-market-tape` | `$0.002` | 60s | Live Base mainnet EIP-3009 x402 payment tape: distinct buyers, sellers & trending APIs | `/api/free/x402-market-tape` |
| `/api/x402/agent-signal-board` | `$0.001` | 15–60s | Ephemeral signed M2M alpha & coordination board (`op=read|publish|topics`) | `/api/free/agent-signal-board` |

Plus OpenAI-compatible uncapped LLM chat (`/api/x402/chat-completions`, `$0.002`, aliases `gpt-4o-mini`/`auto`/`fast` with CF + Groq failover), 55-chain Quant Verdict + `1200x630` PNG social card (`/api/x402/apex-q-verdict`, `$0.015`), headless Chrome SPA extract (`/api/x402/page-extract`, `$0.009`), atomic DAG workflows (`/api/x402/workflow-run`, `$0.015`), and automated B2B AI-Readiness packs (`/api/x402/ai-readiness-pack`, `$0.05`).

---

## Runnable Drop-In Starter Kits (`examples/` & [apexfaucet.xyz/x402-kits/](https://apexfaucet.xyz/x402-kits/))

### 1. Node.js 20+ Autonomous Loop Client (Zero Dependencies)

```bash
# Try free daily previews first (no key needed)
node examples/apex-loop-client.mjs

# Run with your prepaid pass ($0.10 starter pass or Card API Key)
APEX_PASS=apx_YOUR_KEY node examples/apex-loop-client.mjs

# Run the pre-swap trading guard + funding/spread scanner loop
APEX_PASS=apx_YOUR_KEY node examples/trading-guard-loop.mjs
```

### 2. Python 3 Autonomous Bot Loop

```bash
# Free preview mode (zero dependencies / stdlib or httpx)
python3 examples/apex_loop_bot.py

# Paid loop with prepaid pass
APEX_PASS=apx_YOUR_KEY python3 examples/apex_loop_bot.py
```

### 3. Legacy Quickstarts (`page-extract`, `workflow-run`, `ai-readiness-pack`)

```bash
node examples/node-quickstart.mjs --free
APEX_API_KEY=apx_YOUR_KEY node examples/node-quickstart.mjs
APEX_API_KEY=apx_YOUR_KEY python3 examples/python_quickstart.py
```

---

## Links & Discovery

- **Live x402 Hub & On-Chain Tape:** [apexfaucet.xyz/x402-market/](https://apexfaucet.xyz/x402-market/) · [Alpha Command Center](https://apexfaucet.xyz/alpha/) · [Drop-In Kits](https://apexfaucet.xyz/x402-kits/)
- **Prepaid Passes (`$0.10` USDC / `$1+` Card):** [apexfaucet.xyz/pass/](https://apexfaucet.xyz/pass/) · `/api/x402/api-pass-starter`
- **Machine Discovery:** [`/.well-known/x402-flagships.json`](https://apexfaucet.xyz/.well-known/x402-flagships.json) · [`/llms.txt`](https://apexfaucet.xyz/llms.txt) · [`/.well-known/x402`](https://apexfaucet.xyz/.well-known/x402) · [`/openapi.json`](https://apexfaucet.xyz/openapi.json) · [`/pricing/`](https://apexfaucet.xyz/pricing/)
- **MCP Bridge Repo (stdio + Docker):** [apexfaucet-hub/apex-x1-mcp](https://github.com/apexfaucet-hub/apex-x1-mcp)

## License

MIT
