#!/usr/bin/env node
/**
 * APEX 30-Second Autonomous Crypto Trading Guard Loop (Paper / Dry-Run Safe)
 *
 * Pattern:
 *   1. Poll fresh-launches-tick ($0.002) for 1-block exit-verified launches
 *   2. Gate every candidate through token-rug-gate ($0.002) — fail-closed on WARN/BLOCK
 *   3. Cross-check macro perp regime via perp-funding-tick ($0.002) & dex-spread-tick ($0.002)
 *   4. Emit deterministic JSON trade decisions (connect your own execution router only after testing)
 *
 * Quickstart (free daily sample — no wallet required):
 *   node trading-guard-loop.mjs --once
 *
 * Quickstart (24/7 loop with $0.10 Starter Prepaid Pass — 0 gas, <20ms/call):
 *   APEX_API_KEY=apx_... node trading-guard-loop.mjs
 *
 * Optional x402 per-call Base USDC mode (npm install @x402/fetch @x402/evm viem):
 *   EVM_PRIVATE_KEY=0x... node trading-guard-loop.mjs
 */
import { ApexLoopClient } from './apex-loop-client.mjs';

const ONCE = process.argv.includes('--once');
const MIN_LIQ_USD = Number(process.env.MIN_LIQ_USD || 5000);
const CHAIN = process.env.CHAIN || 'all';

async function buildPayFetch() {
  if (!process.env.EVM_PRIVATE_KEY) return null;
  const { x402Client, wrapFetchWithPayment } = await import('@x402/fetch');
  const { ExactEvmScheme } = await import('@x402/evm/exact/client');
  const { privateKeyToAccount } = await import('viem/accounts');
  const signer = privateKeyToAccount(process.env.EVM_PRIVATE_KEY);
  const x402 = new x402Client().register('eip155:*', new ExactEvmScheme(signer));
  return wrapFetchWithPayment(fetch, x402);
}

async function runTick(client) {
  const ts = new Date().toISOString();
  const [launches, perps, spreads] = await Promise.all([
    client.freshLaunchesTick({ chain: CHAIN, safety: 'safe', minLiqUsd: MIN_LIQ_USD, limit: 5 }),
    client.perpFundingTick({ limit: 5 }),
    client.dexSpreadTick({ minSpreadPct: 1.0, limit: 5 }),
  ]);

  if (!launches.ok) {
    console.log(JSON.stringify({ at: ts, status: 'NEEDS_PAYMENT_OR_PASS', detail: launches.error || launches.status, starterPass: 'https://apexfaucet.xyz/api/x402/api-pass-starter' }));
    return 30000;
  }

  const candidates = (launches.launches || []).slice(0, 3);
  const gated = [];
  if (candidates.length) {
    // Batch up to 5 tokens in a single $0.002 rug-gate call!
    const byChain = new Map();
    for (const c of candidates) {
      if (!byChain.has(c.chain)) byChain.set(c.chain, []);
      byChain.get(c.chain).push(c.token);
    }
    for (const [ch, toks] of byChain.entries()) {
      const gate = await client.tokenRugGate({ chain: ch, tokens: toks.join(','), amountUsd: 250 });
      if (gate.ok && Array.isArray(gate.results)) {
        for (const r of gate.results) {
          gated.push({
            chain: r.chain,
            symbol: r.symbol,
            token: r.token,
            gate_action: r.action, // GO | WARN | BLOCK
            risk_score: r.risk_score,
            can_exit: r.can_exit,
            flags: r.flags,
          });
        }
      }
    }
  }

  const decision = {
    at: ts,
    mode: 'PAPER_GUARD',
    perp_action: perps.ok ? perps.action : 'UNAVAILABLE',
    spread_action: spreads.ok ? spreads.action : 'UNAVAILABLE',
    top_funding_arb: perps.ok && perps.funding_arb ? perps.funding_arb[0] || null : null,
    top_dex_spread: spreads.ok && spreads.dex_spreads ? spreads.dex_spreads[0] || null : null,
    cleared_for_swap: gated.filter((g) => g.gate_action === 'GO'),
    blocked_or_warned: gated.filter((g) => g.gate_action !== 'GO'),
    pass_balance_usd: client.lastPassBalanceUsd,
  };
  console.log(JSON.stringify(decision));
  return Math.max(10000, Number(launches.next_poll_ms || 15000));
}

async function main() {
  const payFetch = await buildPayFetch().catch(() => null);
  const client = new ApexLoopClient({
    apiPass: process.env.APEX_API_KEY || '',
    payFetch,
    autoTopup: Boolean(payFetch),
    tryFreeFirst: !process.env.APEX_API_KEY && !payFetch,
  });

  if (ONCE) {
    await runTick(client);
    return;
  }

  const loop = async () => {
    let waitMs = 15000;
    try { waitMs = await runTick(client); } catch (e) { console.error('[loop-err]', e.message); waitMs = 20000; }
    setTimeout(loop, waitMs);
  };
  loop();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
