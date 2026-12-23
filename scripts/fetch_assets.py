"""Download the offline translation engine and models into app/ and verify them.

Usage (from the project folder):
    python scripts/fetch_assets.py

What it fetches (about 58 MB):
  * Bergamot translator 0.4.9 (MPL-2.0), npm package @browsermt/bergamot-translator,
    served by cdn.jsdelivr.net -> app/vendor/bergamot/
  * English->French and French->English models listed in the Bergamot registry
    https://bergamot.s3.amazonaws.com/models/index.json -> app/models/
    (licence: see app/models/NOTICE.md)

Model files are checked against the SHA-256 hashes published in that registry,
engine files against the hashes pinned below. Files that are already present
and correct are not downloaded again. It also writes app/models/registry.json,
the local registry the app's translator reads.
"""
import gzip
import hashlib
import json
import pathlib
import shutil
import subprocess
import sys
import urllib.request

APP = pathlib.Path(__file__).resolve().parent.parent / "app"

ENGINE_BASE = "https://cdn.jsdelivr.net/npm/@browsermt/bergamot-translator@0.4.9/"
# path inside the package -> sha256 pinned at first download (2026-12-22)
ENGINE_FILES = {
    "translator.js": "b46f0ccf834392caf097cf4eed968d72e3ec8a855faaabe1b57bcc5f661994a5",
    "worker/translator-worker.js": "90257af9ee0758983501bdce77ca7ec168cd7360d4689298c20a81b0251d6b62",
    "worker/bergamot-translator-worker.js": "748b2418418a2ffc6e70721aeb10098d8e6fb589ea156b91f4ae8bc3490d8f7a",
    "worker/bergamot-translator-worker.wasm": "95a2b58dd6773bf1b3f345d71f9149928b9f75f4ec9c9064c0b3e42c298671b2",
}

S3 = "https://bergamot.s3.amazonaws.com/models/"
# pair -> part -> (file name in the registry, size in bytes, sha256)
MODELS = {
    "enfr": {
        "model": ("model.intgemm.alphas.bin", 17140961, "0678019c4d74c8c81d2de17e3e58d3aba5f5eb48f5595d9240c17f69d30461de"),
        "lex": ("lex.s2t.bin", 7886500, "38fb44bad1fd5f1e6bfdcf15cc8baa09d61aad2a4f9c587914e24e7b5c25c32c"),
        "vocab": ("vocab.fren.spm", 831382, "4c84b95b62c930f0791466d73eb996841eef474c96d0c2f0e6c6d80640f2005a"),
    },
    "fren": {
        "model": ("model.intgemm.alphas.bin", 17140961, "185f76d24c2d400fe4ea0cb2487df77722641b97a3ef10633872e8a7fdf40e09"),
        "lex": ("lex.s2t.bin", 8818768, "3148abf21ea98a4d69d0e4504e0d68a6c060204a9b9a39b76855aee1d5b2c8ea"),
        "vocab": ("vocab.fren.spm", 831382, "4c84b95b62c930f0791466d73eb996841eef474c96d0c2f0e6c6d80640f2005a"),
    },
}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def download(url: str) -> bytes:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "offline-translator-setup"})
        with urllib.request.urlopen(req, timeout=120) as r:
            data = r.read()
    except OSError as err:
        # Some networks reset Python's TLS connections; curl usually gets through.
        curl = shutil.which("curl")
        if not curl:
            raise
        print(f"    python download failed ({err}); retrying with curl")
        data = subprocess.run([curl, "-sSfL", "--retry", "3", url], check=True, capture_output=True).stdout
    # Some files on the bucket are stored gzip-encoded; unwrap them.
    if data[:2] == b"\x1f\x8b":
        data = gzip.decompress(data)
    return data


def fetch(url: str, dest: pathlib.Path, size=None, digest=None) -> str:
    if dest.exists():
        data = dest.read_bytes()
        if (size is None or len(data) == size) and (digest is None or sha256(data) == digest):
            print(f"  ok (already there)  {dest.relative_to(APP)}")
            return sha256(data)
    print(f"  downloading         {url}")
    data = download(url)
    if size is not None and len(data) != size:
        sys.exit(f"Size mismatch for {url}: got {len(data)} bytes, expected {size}")
    got = sha256(data)
    if digest is not None and got != digest:
        sys.exit(f"SHA-256 mismatch for {url}: got {got}, expected {digest}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)
    print(f"  saved {len(data)/1e6:6.2f} MB    {dest.relative_to(APP)}")
    return got


def main() -> None:
    print("Engine (Bergamot translator 0.4.9, MPL-2.0)")
    for path, digest in ENGINE_FILES.items():
        got = fetch(ENGINE_BASE + path, APP / "vendor" / "bergamot" / path, digest=digest)
        if digest is None:
            print(f"    sha256 {got}")

    print("Models (Bergamot registry; licence: see app/models/NOTICE.md)")
    registry = {}
    for pair, parts in MODELS.items():
        registry[pair] = {}
        for part, (name, size, digest) in parts.items():
            fetch(S3 + f"{pair}/{name}", APP / "models" / pair / name, size, digest)
            registry[pair][part] = {
                "name": f"models/{pair}/{name}",
                "size": size,
                "expectedSha256Hash": digest,
            }

    # The app reads the pack list from this module (same layout as Bergamot's registry).
    out = APP / "js" / "packs.js"
    out.write_text(
        "// Generated by scripts/fetch_assets.py — the offline translation packs.\n"
        "// Bergamot model packs (licence: see models/NOTICE.md). Paths are relative to the app folder.\n"
        f"export const PACKS = {json.dumps(registry, indent=2)};\n",
        encoding="utf-8",
    )
    print(f"Wrote {out.relative_to(APP)}")


if __name__ == "__main__":
    main()
