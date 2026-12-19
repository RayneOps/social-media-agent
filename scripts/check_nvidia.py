"""Verify NVIDIA configuration.

    python scripts/check_nvidia.py            # catalog check only (no key needed, no billable call)
    python scripts/check_nvidia.py --live     # ALSO sends ONE small chat completion using NVIDIA_API_KEY

Reads settings from .env like the API does. Never prints the API key.
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "apps" / "api"))

import httpx  # noqa: E402

from config import Settings  # noqa: E402


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles default to cp1252
    ap = argparse.ArgumentParser()
    ap.add_argument("--live", action="store_true", help="send one real chat completion (uses your NVIDIA quota)")
    ap.add_argument("--model", help="override NVIDIA_MODEL for this check")
    args = ap.parse_args()

    # Build settings without the provider guard so a half-configured .env can still be inspected.
    s = Settings(DEFAULT_AI_PROVIDER="mock")
    model = args.model or s.NVIDIA_MODEL
    base = s.NVIDIA_BASE_URL.rstrip("/")

    print(f"Base URL       : {base}")
    print(f"NVIDIA_MODEL   : {model or '(not set)'}")
    print(f"Key configured : {s.nvidia_key_configured}")

    r = httpx.get(f"{base}/models", timeout=20)
    r.raise_for_status()
    ids = sorted(m["id"] for m in r.json().get("data", []))
    print(f"Catalog        : {len(ids)} models at {base}/models")
    if not model:
        print("\nChoose one of these and set NVIDIA_MODEL in .env:")
        print("\n".join(f"  {i}" for i in ids))
        return 1
    if model not in ids:
        print(f"\nFAIL: '{model}' is NOT in the catalog. Closest matches:")
        stem = model.split("/")[-1].split("-")[0]
        print("\n".join(f"  {i}" for i in ids if stem in i) or "  (none)")
        return 1
    print(f"OK: '{model}' is listed in the catalog.")

    if not args.live:
        print("\nCatalog check only. Re-run with --live to send one real request.")
        return 0
    if not s.nvidia_key_configured:
        print("FAIL: --live requires a real NVIDIA_API_KEY in .env")
        return 1

    from services.ai_service import GenerationRequest, NvidiaProvider

    live = Settings(DEFAULT_AI_PROVIDER="nvidia", NVIDIA_API_KEY=s.NVIDIA_API_KEY, NVIDIA_MODEL=model,
                    NVIDIA_BASE_URL=base, NVIDIA_MAX_TOKENS=s.NVIDIA_MAX_TOKENS)
    res = NvidiaProvider(live).generate(
        GenerationRequest("x", "Educational", "text", "RayneOps Connectivity Check", "Software", "Friendly")
    )
    print(f"LIVE OK: provider={res.provider} model={res.model}")
    print(f"Caption: {res.caption[:280]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
