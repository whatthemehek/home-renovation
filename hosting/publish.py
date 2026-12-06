"""Publish the protected production build, then announce that build on GitHub Pages."""
import fcntl
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
HOSTING = ROOT / "hosting"
STATE = Path.home() / ".local/state/niche-house-publish"
CHECKOUT = STATE / "pages-checkout"
SECRETS = STATE / "secrets.json"
CF = HOSTING / "node_modules/.bin/cf"
URL = "https://niche-house-renovation.overlakedebatemehek.workers.dev"
WORKFLOW = Path(".github/workflows/renovation-pages.yml")
PUBLIC_ENTRY = Path("hosting/pages/index.html")
PUBLIC_RELEASE = Path("hosting/pages/release.json")


def run(args, cwd=ROOT, **options):
    return subprocess.run(args, cwd=cwd, check=True, **options)


def fingerprint():
    digest = hashlib.sha256()
    roots = {ROOT / "assets", ROOT / "src", ROOT / "public", HOSTING}
    roots.update(p.parent for p in ROOT.glob("*/index.html") if p.parent.name != "dist")
    files = list(ROOT.glob("*.html")) + list(ROOT.glob("vite.config.*"))
    files.extend([ROOT / "package.json", ROOT / "package-lock.json", ROOT / WORKFLOW, SECRETS])
    for root in roots:
        for directory, dirs, names in os.walk(root):
            dirs[:] = [d for d in dirs if d not in {"node_modules", ".cloudflare", "dist", "__pycache__"}]
            files.extend(Path(directory) / name for name in names)
    for file in sorted(files):
        stat = file.stat()
        digest.update(f"{file}\0{stat.st_size}\0{stat.st_mtime_ns}\0{stat.st_ctime_ns}\n".encode())
    return digest.hexdigest()


def output_digest(directory):
    digest = hashlib.sha256()
    for file in sorted(p for p in directory.rglob("*") if p.is_file()):
        digest.update(str(file.relative_to(directory)).encode() + b"\0")
        with file.open("rb") as content:
            digest.update(hashlib.file_digest(content, "sha256").digest())
    return digest.hexdigest()


def deny_anonymous():
    for path in ["/", "/cad/home-whole-house.dwg", "/models/floors/kitchen.glb"]:
        try:
            request = urllib.request.Request(URL + path, headers={"User-Agent": "NicheHousePublisher/1.0"})
            urllib.request.urlopen(request, timeout=20).close()
        except urllib.error.HTTPError as error:
            if error.code == 401 and error.headers.get("WWW-Authenticate", "").startswith("Basic "):
                continue
            raise
        raise RuntimeError(f"Anonymous access unexpectedly succeeded at {path}")


def push_entry(release):
    def git(*args, **options):
        return run(["git", *args], cwd=CHECKOUT, **options)

    git("pull", "--rebase", "origin", "main")
    for path in [WORKFLOW, PUBLIC_ENTRY]:
        (CHECKOUT / path).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / path, CHECKOUT / path)
    (CHECKOUT / PUBLIC_RELEASE).write_text(json.dumps({"release": release}, indent=2) + "\n")
    paths = list(map(str, [WORKFLOW, PUBLIC_ENTRY, PUBLIC_RELEASE]))
    git("add", "--", *paths)
    if git("diff", "--cached", "--name-only", capture_output=True).stdout:
        git("-c", "user.name=Niche House Publisher", "-c",
            "user.email=niche-house-publisher@users.noreply.github.com",
            "commit", "--only", "-m", f"Publish protected site {release[:12]}", "--", *paths)
    git("push", "origin", "HEAD:main")


def publish():
    stamp = STATE / "published.json"
    previous = json.loads(stamp.read_text()) if stamp.exists() else {}
    current = fingerprint()
    if previous.get("inputs") == current:
        return
    run(["npm", "run", "build"])
    run([CF, "deploy", "--dry-run"], cwd=HOSTING)
    output = HOSTING / ".cloudflare/output/v1"
    config = json.loads((output / "workers/default/worker.config.json").read_text())
    if (config["name"] != "niche-house-renovation" or config["assets"]["runWorkerFirst"] is not True
            or config["env"]["LOGIN_DIGESTS"]["type"] != "secret"):
        raise RuntimeError("The build must authenticate every asset request")
    if current != fingerprint():
        raise RuntimeError("Inputs changed during the build. The next run will retry.")
    release = output_digest(output)
    secret_revision = SECRETS.stat().st_ctime_ns
    deployed = STATE / "deployed.json"
    checkpoint = {"release": release, "secret_revision": secret_revision}
    if not deployed.exists() or json.loads(deployed.read_text()) != checkpoint:
        env = dict(os.environ, CI="true")
        if "CLOUDFLARE_API_TOKEN" not in env:
            token = run([env.get("RENOVATION_AUTH_CLI", "wrangler"), "auth", "token", "--json"],
                        capture_output=True)
            env["CLOUDFLARE_API_TOKEN"] = json.loads(token.stdout)["token"]
        run([CF, "deploy", "--prebuilt", "--secrets-file", SECRETS], cwd=HOSTING, env=env)
        deny_anonymous()
        save_state(deployed, checkpoint)
    push_entry(release)
    save_state(stamp, {"inputs": current, "release": release})


def save_state(path, data):
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(data))
    temporary.replace(path)


if __name__ == "__main__":
    with (STATE / "publish.lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        publish()
