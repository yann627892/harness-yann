"""Docker images with a newer version in their registry (read-only indicator, nothing is pulled or restarted).

The probe gives each container's `repo_digests` (the digests the image was pulled with). Here the digest of the same
tag is asked to its registry (a HEAD on /v2/<repo>/manifests/<tag>, anonymous pull token when the registry asks for
one: Docker Hub, ghcr.io, quay.io...) and compared: `update` is set on each container to "available", "current",
"unknown" (registry unreachable) or "local" (built here or private: no such image in its registry). Answers are cached
(CACHE_S, errors retried after RETRY_S) and at most MAX_LOOKUPS images are asked per refresh.
"""
from __future__ import annotations

import ipaddress
import re
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse

import httpx

from .. import config

CACHE_S = 6 * 3600
RETRY_S = 3600
MAX_LOOKUPS = 40
TIMEOUT = 10
ACCEPT = ", ".join(("application/vnd.oci.image.index.v1+json", "application/vnd.docker.distribution.manifest.list.v2+json",
                    "application/vnd.oci.image.manifest.v1+json", "application/vnd.docker.distribution.manifest.v2+json"))


def parse(ref: str) -> tuple[str, str, str] | None:
    """(registry host, repository, tag) of an image reference; None for an id or an image pinned by digest."""
    if not ref or "@" in ref or ref.startswith("sha256:"):
        return None
    tag = "latest"
    last = ref.rsplit("/", 1)[-1]
    if ":" in last:
        ref, tag = ref.rsplit(":", 1)
    first, _, rest = ref.partition("/")
    if rest and ("." in first or ":" in first or first == "localhost"):
        host, repo = first, rest
    else:
        host, repo = "docker.io", ref
    if host == "docker.io":
        host = "registry-1.docker.io"
        if "/" not in repo:
            repo = "library/" + repo
    return host, repo, tag


def _safe_realm(url: str) -> bool:
    u = urlparse(url)
    if u.scheme != "https" or not u.hostname or u.hostname == "localhost":
        return False
    try:
        ipaddress.ip_address(u.hostname)
        return False
    except ValueError:
        return True


def remote_digest(host: str, repo: str, tag: str) -> str | None:
    """The digest of the tag; None when the registry does not have it (private or built here); httpx errors rise."""
    base = f"https://{host}/v2/{repo}/manifests/{tag}"
    with httpx.Client(timeout=TIMEOUT, headers={"User-Agent": "harness-maxxing"}, follow_redirects=False) as c:
        r = c.head(base, headers={"Accept": ACCEPT})
        if r.status_code == 401:
            m = dict(re.findall(r'(\w+)="([^"]*)"', r.headers.get("www-authenticate", "")))
            if not m.get("realm") or not _safe_realm(m["realm"]):
                return None
            tok = c.get(m["realm"], params={"service": m.get("service", ""), "scope": f"repository:{repo}:pull"})
            if tok.status_code != 200:
                return None
            t = tok.json().get("token") or tok.json().get("access_token")
            if not t:
                return None
            r = c.head(base, headers={"Accept": ACCEPT, "Authorization": f"Bearer {t}"})
        if r.status_code != 200:
            return None
        d = r.headers.get("docker-content-digest", "")
        return d if d.startswith("sha256:") else None


def annotate(probes: dict[str, dict]) -> None:
    """Set `update` on every container of the probes, from the registries (cached)."""
    path = config.STATE / "infra" / "images.json"
    cache = config.read_json(path, {}) or {}
    now = time.time()
    todo: dict[str, tuple[str, str, str]] = {}
    for p in probes.values():
        for c in p.get("containers") or []:
            if c.get("repo_digests") and (pr := parse(c.get("image", ""))):
                key = c["image"]
                e = cache.get(key) or {}
                if now - e.get("checked", 0) > (RETRY_S if e.get("error") else CACHE_S):
                    todo[key] = pr
    todo = dict(list(todo.items())[:MAX_LOOKUPS])

    def one(item):
        try:
            return item[0], remote_digest(*item[1]), False
        except (httpx.HTTPError, ValueError, KeyError):
            return item[0], None, True
    if todo:
        with ThreadPoolExecutor(max_workers=6) as ex:
            for key, d, err in ex.map(one, todo.items()):
                cache[key] = {"digest": d, "checked": now, "error": err}
        config.write_json(path, cache)
    for p in probes.values():
        for c in p.get("containers") or []:
            digs = {d.split("@", 1)[-1] for d in c.get("repo_digests") or []}
            e = cache.get(c.get("image", "")) or {}
            remote = e.get("digest")
            if not digs or not parse(c.get("image", "")):
                c["update"] = "local"
            elif not remote:
                c["update"] = "unknown" if e.get("error") or not e else "local"
            else:
                c["update"] = "current" if remote in digs else "available"
