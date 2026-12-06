/**
 * APEX High-Frequency x402 Loop Client (ESM, Node 20+ / Deno / Bun)
 * Zero required dependencies. Supports:
 *   1. Try-Free mode (/api/free/<slug> — 1 real call/day/IP, zero setup)
 *   2. Prepaid X-APEX-PASS mode (0 gas, <20ms/call, auto-topup via $0.10 Starter Pass)
 *   3. Per-call x402 USDC payment (Base / Solana via @x402/fetch)
 *   4. Automatic loop scheduler honoring server `next_poll_ms`
 *
 * Docs: https://apexfaucet.xyz/x402-kits/
 */

export const DEFAULT_BASE_URL = 'https://apexfaucet.xyz';
export const DEFAULT_USER_AGENT = 'apex-loop-client/1.0';

export class ApexLoopClient {
  constructor(opts = {}) {
    this.baseUrl = String(opts.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, '');
    this.apiPass = opts.apiPass || (typeof process !== 'undefined' && process.env && (process.env.APEX_API_KEY || process.env.APEX_PASS)) || '';
    this.payFetch = opts.payFetch || null; // wrapFetchWithPayment(fetch, x402Client)
    this.fetchImpl = opts.fetch || fetch;
    this.userAgent = opts.userAgent || DEFAULT_USER_AGENT;
    this.tryFreeFirst = opts.tryFreeFirst !== false;
    this.autoTopup = Boolean(opts.autoTopup);
    this.topupThresholdUsd = Number(opts.topupThresholdUsd ?? 0.01);
    this.lastPassBalanceUsd = null;
    this._freeUsed = new Set();
  }

  _buildUrl(prefix, slug, params = {}) {
    const u = new URL(`${this.baseUrl}${prefix}/${slug}`);
    for (const [k, v] of Object.entries(params || {})) {
      if (v === undefined || v === null || v === '') continue;
      u.searchParams.set(k, String(v));
    }
    return u.toString();
  }

  async _topupStarterPass() {
    if (!this.payFetch) return false;
    const headers = { 'content-type': 'application/json', 'user-agent': this.userAgent };
    const bodyObj = {};
    if (this.apiPass) {
      headers['x-apex-topup-key'] = this.apiPass;
      bodyObj.topupKey = this.apiPass;
    }
    const res = await this.payFetch(`${this.baseUrl}/api/x402/api-pass-starter`, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyObj),
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    if (data && data.ok && data.creditKey) {
      this.apiPass = data.creditKey;
      this.lastPassBalanceUsd = Number(data.balanceUsd ?? data.creditUsd ?? 0.12);
      return true;
    }
    return false;
  }

  /**
   * Call any APEX high-frequency endpoint using Try-Free -> X-APEX-PASS -> x402 payFetch.
   */
  async call(slug, params = {}, opts = {}) {
    const method = (opts.method || 'GET').toUpperCase();
    const headers = { 'user-agent': this.userAgent, accept: 'application/json' };

    // 1. Optional 1-call/day free real sample (skip if pass is already configured or already tried today)
    if (this.tryFreeFirst && !this.apiPass && !this._freeUsed.has(slug) && opts.forcePaid !== true) {
      const freeUrl = this._buildUrl('/api/free', slug, method === 'GET' ? params : {});
      const fr = await this.fetchImpl(freeUrl, {
        method,
        headers: method === 'POST' ? Object.assign({ 'content-type': 'application/json' }, headers) : headers,
        body: method === 'POST' ? JSON.stringify(params || {}) : undefined,
      });
      if (fr.ok) {
        this._freeUsed.add(slug);
        return fr.json();
      }
      if (fr.status === 429 || fr.status === 404 || fr.status === 402) {
        this._freeUsed.add(slug);
      }
    }

    const paidUrl = this._buildUrl('/api/x402', slug, method === 'GET' ? params : {});
    const reqInit = {
      method,
      headers: Object.assign(
        {},
        headers,
        method === 'POST' ? { 'content-type': 'application/json' } : {},
        this.apiPass ? { 'x-apex-pass': this.apiPass } : {}
      ),
      body: method === 'POST' ? JSON.stringify(params || {}) : undefined,
    };

    // 2. Prepaid X-APEX-PASS fast path (zero gas, <20ms)
    if (this.apiPass) {
      const pr = await this.fetchImpl(paidUrl, reqInit);
      const balHdr = pr.headers.get('x-apex-pass-balance');
      if (balHdr != null && Number.isFinite(Number(balHdr))) {
        this.lastPassBalanceUsd = Number(balHdr);
      }
      if (pr.ok) {
        if (this.autoTopup && this.payFetch && this.lastPassBalanceUsd != null && this.lastPassBalanceUsd < this.topupThresholdUsd) {
          this._topupStarterPass().catch(() => {});
        }
        return pr.json();
      }
      if (pr.status === 402 && this.autoTopup && this.payFetch) {
        const topped = await this._topupStarterPass();
        if (topped) {
          reqInit.headers['x-apex-pass'] = this.apiPass;
          const retry = await this.fetchImpl(paidUrl, reqInit);
          const retryBal = retry.headers.get('x-apex-pass-balance');
          if (retryBal != null && Number.isFinite(Number(retryBal))) {
            this.lastPassBalanceUsd = Number(retryBal);
          }
          if (retry.ok) return retry.json();
        }
      }
      if (pr.status !== 402) {
        const errBody = await pr.json().catch(() => ({ ok: false, error: `HTTP ${pr.status}` }));
        throw new Error(errBody.error || `APEX HTTP ${pr.status}`);
      }
    }

    // 3. Per-call x402 USDC payment (Base / Solana)
    if (this.payFetch) {
      const xr = await this.payFetch(paidUrl, {
        method,
        headers: method === 'POST' ? Object.assign({ 'content-type': 'application/json' }, headers) : headers,
        body: method === 'POST' ? JSON.stringify(params || {}) : undefined,
      });
      if (!xr.ok) {
        const errBody = await xr.json().catch(() => ({ ok: false, error: `HTTP ${xr.status}` }));
        throw new Error(errBody.error || `APEX x402 HTTP ${xr.status}`);
      }
      return xr.json();
    }

    // 4. Return structured 402 terms if caller has neither pass nor x402 signer configured
    const probe = await this.fetchImpl(paidUrl, reqInit);
    const body = await probe.json().catch(() => ({ ok: false, status: probe.status }));
    return Object.assign({ ok: false, paymentRequired: probe.status === 402, status: probe.status }, body);
  }

  /**
   * Run a continuous autonomous polling loop respecting server `next_poll_ms`.
   * Returns a stop() function.
   */
  runLoop(slug, params, onTick, opts = {}) {
    let stopped = false;
    let timer = null;
    const minMs = Number(opts.minIntervalMs || 3000);
    const maxMs = Number(opts.maxIntervalMs || 120000);
    const defaultMs = Number(opts.defaultIntervalMs || 15000);

    const step = async () => {
      if (stopped) return;
      let delayMs = defaultMs;
      try {
        const tick = await this.call(slug, typeof params === 'function' ? params() : params, opts);
        if (tick && typeof tick.next_poll_ms === 'number' && tick.next_poll_ms > 0) {
          delayMs = Math.max(minMs, Math.min(maxMs, tick.next_poll_ms));
        }
        await onTick(tick, null);
      } catch (err) {
        delayMs = Math.min(maxMs, defaultMs * 2);
        await onTick(null, err);
      }
      if (!stopped) timer = setTimeout(step, delayMs);
    };

    step();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }

  // Convenience methods for all 10 high-frequency loop endpoints
  tokenRugGate(params) { return this.call('token-rug-gate', params); }
  freshLaunchesTick(params) { return this.call('fresh-launches-tick', params); }
  perpFundingTick(params) { return this.call('perp-funding-tick', params); }
  whaleFlowTick(params) { return this.call('whale-flow-tick', params); }
  dexSpreadTick(params) { return this.call('dex-spread-tick', params); }
  gasBridgeTick(params) { return this.call('gas-bridge-tick', params); }
  webCleanExtract(params) { return this.call('web-clean-extract', params, { method: 'POST' }); }
  agentPromptShield(params) { return this.call('agent-prompt-shield', params, { method: 'POST' }); }
  x402MarketTape(params) { return this.call('x402-market-tape', params); }
  agentSignalBoard(params) { return this.call('agent-signal-board', params, { method: params && params.op === 'publish' ? 'POST' : 'GET' }); }
}
