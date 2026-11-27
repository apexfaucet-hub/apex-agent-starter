#!/usr/bin/env python3
"""APEX Agent Starter — Python quickstart (requests) for the 3 core tools:
  1. page-extract      ($0.009 paid | 1 free call/day at /api/free/page-extract)
  2. workflow-run      ($0.015 paid | 3 free previews/day at /api/studio/preview)
  3. ai-readiness-pack ($0.05  paid | free live audit at /api/b2b/audit)

Usage:
  pip install requests
  python3 examples/python_quickstart.py --free
  APEX_API_KEY=apx_YOUR_KEY python3 examples/python_quickstart.py
  APEX_API_KEY=apx_YOUR_KEY python3 examples/python_quickstart.py --only ai-readiness-pack --domain cloudflare.com

Get a $5 Card API Key (zero crypto, credits never expire): https://apexfaucet.xyz/pass/
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from typing import Any

import requests

BASE_URL = "https://apexfaucet.xyz"
USER_AGENT = "apex-agent-starter-py/1.0 (+https://github.com/apexfaucet-hub/apex-agent-starter)"


def make_headers(api_key: str, free_mode: bool, extra: dict[str, str] | None = None) -> dict[str, str]:
    headers = {
        "User-Agent": USER_AGENT,
        "Accept": "application/json",
    }
    if not free_mode and api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    if extra:
        headers.update(extra)
    return headers


def safe_json(resp: requests.Response) -> dict[str, Any]:
    try:
        data = resp.json()
        return data if isinstance(data, dict) else {"data": data}
    except ValueError:
        return {"raw": resp.text[:400]}


def run_page_extract(api_key: str, free_mode: bool, url: str) -> None:
    print("\n=== 1. page-extract (Headless Chrome SPA/docs extractor) ===")
    if free_mode:
        endpoint = f"{BASE_URL}/api/free/page-extract"
        params = {"url": url}
    else:
        endpoint = f"{BASE_URL}/api/x402/page-extract"
        params = {"url": url, "full": "1"}

    resp = requests.get(endpoint, params=params, headers=make_headers(api_key, free_mode), timeout=45)
    body = safe_json(resp)
    if not resp.ok:
        print(f"HTTP {resp.status_code}: {body.get('error') or str(body)[:240]}")
        if resp.status_code in (402, 429):
            print("Tip: Mint a $5 Card API Key (zero crypto) at https://apexfaucet.xyz/pass/")
        return

    data = body.get("data", body)
    print("Mode:", "FREE daily sample" if free_mode else "PAID ($0.009 via APEX_API_KEY)")
    print("Title:", data.get("title") or "(none)")
    print("Final URL:", data.get("finalUrl") or data.get("url") or url)
    excerpt = " ".join(str(data.get("markdown") or data.get("text") or data.get("description") or "").split())[:200]
    print("Excerpt:", excerpt or "(empty)")


def run_workflow(api_key: str, free_mode: bool, blueprint: str, domain: str) -> None:
    print("\n=== 2. workflow-run (Parallel 1-6 step atomic DAG + Ed25519 receipt) ===")
    endpoint = f"{BASE_URL}/api/studio/preview" if free_mode else f"{BASE_URL}/api/x402/workflow-run"
    payload = {"blueprint": blueprint, "domain": domain}

    resp = requests.post(
        endpoint,
        json=payload,
        headers=make_headers(api_key, free_mode, {"Content-Type": "application/json"}),
        timeout=45,
    )
    body = safe_json(resp)
    if not resp.ok:
        print(f"HTTP {resp.status_code}: {body.get('error') or str(body)[:240]}")
        return

    data = body.get("data", body)
    print("Mode:", "FREE studio preview (3/day)" if free_mode else "PAID ($0.015 via APEX_API_KEY)")
    print("Workflow ID:", data.get("workflowId") or "(n/a)", "| Blueprint:", data.get("blueprint") or blueprint)
    print("Summary:", json.dumps(data.get("summary") or {}, indent=2)[:350])
    if data.get("receipt"):
        receipt = data["receipt"]
        print("Ed25519 Receipt:", receipt.get("id") or str(receipt.get("signature", ""))[:32] or "present")


def run_ai_readiness_pack(api_key: str, free_mode: bool, domain: str) -> None:
    print("\n=== 3. ai-readiness-pack (/llms.txt, agent-card.json, DMARC/SPF, headers) ===")
    endpoint = f"{BASE_URL}/api/b2b/audit" if free_mode else f"{BASE_URL}/api/x402/ai-readiness-pack"

    resp = requests.get(
        endpoint,
        params={"domain": domain},
        headers=make_headers(api_key, free_mode),
        timeout=45,
    )
    body = safe_json(resp)
    if not resp.ok:
        print(f"HTTP {resp.status_code}: {body.get('error') or str(body)[:240]}")
        return

    data = body.get("data", body)
    print("Mode:", "FREE live domain audit (/api/b2b/audit)" if free_mode else "PAID ($0.05 via APEX_API_KEY)")
    print("Domain:", data.get("domain") or domain)
    print("Scores:", json.dumps(data.get("scores") or {}))
    gaps = data.get("gaps") or []
    print("Gaps found:", len(gaps) if isinstance(gaps, list) else 0)
    artifacts = data.get("pack") or data.get("files")
    if isinstance(artifacts, dict):
        print("Generated artifacts:", list(artifacts.keys()))
    elif free_mode:
        print(
            f"Get the generated fix pack via API ($0.05) or full $29 domain kit at "
            f"https://apexfaucet.xyz/b2b/?domain={domain}"
        )


def main() -> int:
    parser = argparse.ArgumentParser(description="APEX Agent Starter Python quickstart")
    parser.add_argument("--free", action="store_true", help="Use free daily endpoints (default if APEX_API_KEY unset)")
    parser.add_argument(
        "--only",
        choices=["all", "page-extract", "workflow-run", "ai-readiness-pack"],
        default="all",
        help="Run a single tool or all three",
    )
    parser.add_argument("--url", default="https://example.com", help="Target URL for page-extract")
    parser.add_argument("--domain", default="cloudflare.com", help="Target domain for workflow-run & ai-readiness-pack")
    parser.add_argument("--blueprint", default="b2b_enterprise_recon", help="Blueprint for workflow-run")
    args = parser.parse_args()

    api_key = os.environ.get("APEX_API_KEY", "").strip()
    free_mode = args.free or not api_key

    print(f"APEX Agent Starter (Python) | mode={'FREE' if free_mode else 'PAID (APEX_API_KEY)'} | only={args.only}")
    if free_mode and not args.free:
        print("No APEX_API_KEY set — running in --free mode. Get a $5 card key at https://apexfaucet.xyz/pass/")

    if args.only in ("all", "page-extract"):
        run_page_extract(api_key, free_mode, args.url)
    if args.only in ("all", "workflow-run"):
        run_workflow(api_key, free_mode, args.blueprint, args.domain)
    if args.only in ("all", "ai-readiness-pack"):
        run_ai_readiness_pack(api_key, free_mode, args.domain)
    return 0


if __name__ == "__main__":
    sys.exit(main())
