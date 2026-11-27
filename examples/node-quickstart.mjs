#!/usr/bin/env node
/**
 * APEX Agent Starter — Zero-dependency Node 20+ quickstart for the 3 core tools:
 *   1. page-extract      ($0.009 paid | 1 free call/day at /api/free/page-extract)
 *   2. workflow-run      ($0.015 paid | 3 free previews/day at /api/studio/preview)
 *   3. ai-readiness-pack ($0.05  paid | free live audit at /api/b2b/audit)
 *
 * Usage:
 *   node examples/node-quickstart.mjs --free
 *   APEX_API_KEY=apx_YOUR_KEY node examples/node-quickstart.mjs
 *   APEX_API_KEY=apx_YOUR_KEY node examples/node-quickstart.mjs --only=page-extract --url=https://example.com
 *
 * Get a $5 Card API Key (zero crypto, credits never expire): https://apexfaucet.xyz/pass/
 */

const BASE_URL = 'https://apexfaucet.xyz';
const args = process.argv.slice(2);

function getFlag(name, fallback) {
  const prefix = `--${name}=`;
  const found = args.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

if (args.includes('-h') || args.includes('--help')) {
  console.log(`APEX Agent Starter (Node 20+, zero dependencies)

Usage:
  node examples/node-quickstart.mjs --free
  APEX_API_KEY=apx_YOUR_KEY node examples/node-quickstart.mjs [options]

Options:
  --free                        Use free daily endpoints (default when APEX_API_KEY is unset)
  --only=<tool>                 Run one tool: page-extract | workflow-run | ai-readiness-pack
  --url=<url>                   Target URL for page-extract (default: https://example.com)
  --domain=<domain>             Target domain for workflow-run & ai-readiness-pack (default: cloudflare.com)
  --blueprint=<name>            Blueprint for workflow-run (default: b2b_enterprise_recon)
`);
  process.exit(0);
}

const apiKey = (process.env.APEX_API_KEY || '').trim();
const freeMode = args.includes('--free') || !apiKey;
const only = getFlag('only', 'all');
const targetUrl = getFlag('url', 'https://example.com');
const targetDomain = getFlag('domain', 'cloudflare.com');
const blueprint = getFlag('blueprint', 'b2b_enterprise_recon');

function buildHeaders(extra = {}) {
  const headers = {
    'user-agent': 'apex-agent-starter/1.0 (+https://github.com/apexfaucet-hub/apex-agent-starter)',
    accept: 'application/json',
    ...extra,
  };
  if (!freeMode && apiKey) {
    headers.authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

async function callJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(45000),
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text.slice(0, 400) };
  }
  return { status: res.status, ok: res.ok, body };
}

async function runPageExtract() {
  console.log('\n=== 1. page-extract (Headless Chrome SPA/docs extractor) ===');
  const endpoint = freeMode
    ? `${BASE_URL}/api/free/page-extract?url=${encodeURIComponent(targetUrl)}`
    : `${BASE_URL}/api/x402/page-extract?url=${encodeURIComponent(targetUrl)}&full=1`;

  const res = await callJson(endpoint, { headers: buildHeaders() });
  if (!res.ok) {
    console.log(`HTTP ${res.status}:`, res.body.error || JSON.stringify(res.body).slice(0, 240));
    if (res.status === 402 || res.status === 429) {
      console.log('Tip: Mint a $5 Card API Key (zero crypto) at https://apexfaucet.xyz/pass/');
    }
    return;
  }
  const d = res.body.data || res.body;
  console.log('Mode:', freeMode ? 'FREE daily sample' : 'PAID ($0.009 via APEX_API_KEY)');
  console.log('Title:', d.title || '(none)');
  console.log('Final URL:', d.finalUrl || d.url || targetUrl);
  const preview = String(d.markdown || d.text || d.description || '').replace(/\s+/g, ' ').slice(0, 200);
  console.log('Excerpt:', preview || '(empty)');
}

async function runWorkflow() {
  console.log('\n=== 2. workflow-run (Parallel 1-6 step atomic DAG + Ed25519 receipt) ===');
  const endpoint = freeMode
    ? `${BASE_URL}/api/studio/preview`
    : `${BASE_URL}/api/x402/workflow-run`;

  const payload = { blueprint, domain: targetDomain };
  const res = await callJson(endpoint, {
    method: 'POST',
    headers: buildHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    console.log(`HTTP ${res.status}:`, res.body.error || JSON.stringify(res.body).slice(0, 240));
    return;
  }
  const d = res.body.data || res.body;
  console.log('Mode:', freeMode ? 'FREE studio preview (3/day)' : 'PAID ($0.015 via APEX_API_KEY)');
  console.log('Workflow ID:', d.workflowId || '(n/a)', '| Blueprint:', d.blueprint || blueprint);
  console.log('Summary:', JSON.stringify(d.summary || {}, null, 2).slice(0, 350));
  if (d.receipt) {
    console.log('Ed25519 Receipt:', d.receipt.id || d.receipt.signature?.slice(0, 32) || 'present');
  }
}

async function runAiReadinessPack() {
  console.log('\n=== 3. ai-readiness-pack (/llms.txt, agent-card.json, DMARC/SPF, headers) ===');
  const endpoint = freeMode
    ? `${BASE_URL}/api/b2b/audit?domain=${encodeURIComponent(targetDomain)}`
    : `${BASE_URL}/api/x402/ai-readiness-pack?domain=${encodeURIComponent(targetDomain)}`;

  const res = await callJson(endpoint, { headers: buildHeaders() });
  if (!res.ok) {
    console.log(`HTTP ${res.status}:`, res.body.error || JSON.stringify(res.body).slice(0, 240));
    return;
  }
  const d = res.body.data || res.body;
  console.log('Mode:', freeMode ? 'FREE live domain audit (/api/b2b/audit)' : 'PAID ($0.05 via APEX_API_KEY)');
  console.log('Domain:', d.domain || targetDomain);
  console.log('Scores:', JSON.stringify(d.scores || {}));
  console.log('Gaps found:', Array.isArray(d.gaps) ? d.gaps.length : 0);
  if (d.pack || d.files) {
    console.log('Generated artifacts:', Object.keys(d.pack || d.files));
  } else if (freeMode) {
    console.log(`Get the generated fix pack via API ($0.05) or full $29 domain kit at https://apexfaucet.xyz/b2b/?domain=${encodeURIComponent(targetDomain)}`);
  }
}

console.log(`APEX Agent Starter | mode=${freeMode ? 'FREE' : 'PAID (APEX_API_KEY)'} | only=${only}`);
if (freeMode && !args.includes('--free')) {
  console.log('No APEX_API_KEY set — running in --free mode. Get a $5 card key at https://apexfaucet.xyz/pass/');
}

const tasks = {
  'page-extract': runPageExtract,
  'workflow-run': runWorkflow,
  'ai-readiness-pack': runAiReadinessPack,
};

if (only !== 'all') {
  if (!tasks[only]) {
    console.error(`Unknown --only value "${only}". Choose: ${Object.keys(tasks).join(', ')}`);
    process.exit(1);
  }
  await tasks[only]();
} else {
  await runPageExtract();
  await runWorkflow();
  await runAiReadinessPack();
}
