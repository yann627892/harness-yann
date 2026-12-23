"""AllModels (https://allmodels.io): an OpenAI-compatible router of abliterated models, offered as a key provider
for the engines that speak the OpenAI API (Maxxing Code and OpenCode). It has no Anthropic Messages API, so it is
not a Claude Code gateway; its provider block is written in the agent's own settings for the turns that use it."""
from __future__ import annotations

import io
import json
from types import SimpleNamespace

from maxxing import config, providers, vault
from maxxing.engines import contract, maxxing_code, opencode


def test_allmodels_is_a_key_provider_of_the_openai_engines():
    p = providers.get("allmodels")
    assert p["kind"] == "key" and p["label"] == "AllModels"
    assert p["env"] == "ALLMODELS_API_KEY" and "ALLMODELS_API_KEY" in providers.credentials()
    assert p["openai"] == "https://api.allmodels.io/oai"
    assert p["catalog"] == "https://api.allmodels.io/oai/models"
    assert set(p["engines"]) == {"maxxing-code", "opencode"}
    assert "api.allmodels.io" in maxxing_code.API_DOMAINS and "api.allmodels.io" in opencode.API_DOMAINS
    assert "allmodels" in maxxing_code.PROVIDERS and "allmodels" in opencode.PROVIDERS
    assert opencode.PROVIDER_KEYS["allmodels"] == ["ALLMODELS_API_KEY"]


def test_its_catalogue_comes_from_its_openai_model_list(monkeypatch):
    body = json.dumps({"object": "list", "data": [
        {"id": "deepseek/deepseek-v4.1-flash-abliterated", "context_length": 1048576, "max_completion_tokens": 1000000},
        {"id": "qwen/qwen3.8-27b-abliterated", "context_length": 524288},
        {"id": "odd"},
    ]}).encode()
    monkeypatch.setattr(providers.urllib.request, "urlopen", lambda *a, **k: io.BytesIO(body))
    providers._cache.pop("catalog:allmodels", None)      # noqa: SLF001
    providers._cache.pop("allmodels-failed", None)       # noqa: SLF001
    providers._allmodels.update(at=0.0, models={})      # noqa: SLF001
    got = providers.catalog("allmodels")
    assert [m["id"] for m in got] == ["allmodels/deepseek/deepseek-v4.1-flash-abliterated",
                                      "allmodels/qwen/qwen3.8-27b-abliterated", "allmodels/odd"]
    models = providers.allmodels_models()
    assert models["deepseek/deepseek-v4.1-flash-abliterated"] == {"context": 1048576, "output": 1000000}
    assert models["qwen/qwen3.8-27b-abliterated"] == {"context": 524288}
    assert models["odd"] == {}


def _spec(model: str, cwd):
    return SimpleNamespace(model=model, cwd=str(cwd), tools_off=[], tools_free=[],
                           policy=contract.Policy(), mode="default", ephemeral=False)


def test_maxxing_code_gets_its_provider_block(mx, tmp_path):
    spec = _spec("allmodels/deepseek/deepseek-v4.1-flash-abliterated", tmp_path)
    out = maxxing_code.settings_of(spec)
    assert out["providers"]["allmodels"] == {
        "name": "AllModels", "protocol": "openai-chat", "baseURL": "https://api.allmodels.io/oai",
        "models": ["deepseek/deepseek-v4.1-flash-abliterated"], "context": 524_288,
        "apiKeyEnv": "ALLMODELS_API_KEY"}
    # another provider's model: no AllModels block while no AllModels key is selected
    plain = maxxing_code.settings_of(_spec("openrouter/anthropic/claude-sonnet-4.5", tmp_path))
    assert "providers" not in plain


def test_opencode_gets_its_provider_block():
    block = opencode.allmodels_provider("allmodels/qwen/qwen3.8-27b-abliterated")
    assert block["npm"] == "@ai-sdk/openai-compatible" and block["name"] == "AllModels"
    assert block["options"] == {"baseURL": "https://api.allmodels.io/oai", "apiKey": "{env:ALLMODELS_API_KEY}"}
    assert block["models"] == {"qwen/qwen3.8-27b-abliterated": {"limit": {"context": 524_288, "output": 32_768}}}


def test_a_turn_on_allmodels_gets_its_key(mx):
    vault.put("ALLMODELS_API_KEY", "am-test-0123456789")
    config.update_config(providers={"allmodels": {"key": "ALLMODELS_API_KEY"}})
    cfg = config.load_config()
    model = "allmodels/deepseek/deepseek-v4.1-flash-abliterated"
    env = providers.engine_env(cfg, "maxxing-code", model)
    assert env["ALLMODELS_API_KEY"] == "am-test-0123456789"
    assert providers.billing(cfg, "maxxing-code", model) == "allmodels"
    assert env.get("OPENROUTER_API_KEY") in (None, "")


def test_maxxing_code_lists_the_allmodels_models_once_its_key_is_selected(mx, monkeypatch):
    vault.put("ALLMODELS_API_KEY", "am-test-0123456789")
    config.update_config(providers={"allmodels": {"key": "ALLMODELS_API_KEY"}})
    monkeypatch.setattr(providers, "catalog", lambda pid, max_age_s=3600: (
        [{"id": "allmodels/deepseek/deepseek-v4.1-flash-abliterated", "name": "d", "free": False}]
        if pid == "allmodels" else []))
    got = maxxing_code.models()
    assert "allmodels/deepseek/deepseek-v4.1-flash-abliterated" in got
