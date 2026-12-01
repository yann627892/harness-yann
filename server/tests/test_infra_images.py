"""Infra: Docker image references, registry comparison and OVHcloud platform registration."""
from maxxing import config


def test_an_image_reference_gives_its_registry_repository_and_tag():
    from maxxing.infra import images
    assert images.parse("nginx") == ("registry-1.docker.io", "library/nginx", "latest")
    assert images.parse("ghcr.io/acme/app:1.2") == ("ghcr.io", "acme/app", "1.2")
    assert images.parse("registry.example.com:5000/team/app:dev") == ("registry.example.com:5000", "team/app", "dev")
    assert images.parse("postgres@sha256:abc") is None       # pinned by digest: no tag to ask for
    assert images.parse("sha256:abc") is None                # an image id, not a reference


def test_annotate_marks_current_available_and_local_images(tmp_path, monkeypatch):
    from maxxing.infra import images
    monkeypatch.setattr(config, "STATE", tmp_path)
    probes = {"local": {"containers": [
        {"name": "web", "image": "nginx:1.0", "repo_digests": ["nginx@sha256:same"]},
        {"name": "db", "image": "redis:7", "repo_digests": ["redis@sha256:old"]},
        {"name": "mine", "image": "local/app", "repo_digests": []},
    ]}}
    seen = []
    monkeypatch.setattr(images, "remote_digest",
                        lambda host, repo, tag: seen.append((host, repo, tag)) or
                        {"library/nginx": "sha256:same", "library/redis": "sha256:new"}.get(repo))
    images.annotate(probes)
    by_name = {c["name"]: c["update"] for c in probes["local"]["containers"]}
    assert by_name == {"web": "current", "db": "available", "mine": "local"}
    assert ("registry-1.docker.io", "library/nginx", "1.0") in seen


def test_annotate_says_unknown_when_the_registry_cannot_be_asked(tmp_path, monkeypatch):
    from maxxing.infra import images
    monkeypatch.setattr(config, "STATE", tmp_path)

    def boom(*_):
        raise ValueError("bad answer")
    monkeypatch.setattr(images, "remote_digest", boom)
    probes = {"local": {"containers": [{"name": "web", "image": "nginx", "repo_digests": ["nginx@sha256:x"]}]}}
    images.annotate(probes)
    assert probes["local"]["containers"][0]["update"] == "unknown"


def test_repo_digests_reads_the_two_docker_calls(monkeypatch):
    from maxxing.infra import probe

    def fake_run(cmd, timeout=8):
        if cmd[:2] == ["docker", "inspect"]:
            return 0, "aaaaaaaaaaaaaaaa|sha256:image1"
        return 0, 'sha256:image1|["nginx@sha256:aaa"]'
    monkeypatch.setattr(probe, "run", fake_run)
    items = [{"id": "aaaaaaaaaaaa", "name": "web", "image": "nginx"}]
    probe._repo_digests(items)
    assert items[0]["repo_digests"] == ["nginx@sha256:aaa"]


def test_ovhcloud_is_a_registered_platform():
    from maxxing.infra import platforms
    assert platforms.PLATFORMS["ovh"]["label"] == "OVHcloud"
    assert platforms.READERS["ovh"] is platforms.ovh
