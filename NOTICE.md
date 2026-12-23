# Notice

Harness Maxxing
Copyright (C) 2026 Harness Maxxing - FEU and RomainPlus.

SPDX-License-Identifier: AGPL-3.0-only

This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
Public License as published by the Free Software Foundation, **version 3 only** (see [LICENSE](LICENSE)).

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
details.

## Additional terms (section 7 of the GNU AGPL v3)

The following additional terms, permitted by section 7 of the GNU Affero General Public License version 3, apply to
Harness Maxxing and to every work based on it:

1. **Attribution (section 7 b).** Every copy and every modified version must keep this notice, the copyright notice
   above and the "Harness Maxxing" author attribution shown in the About section of the interface (Settings ->
   About), in a reasonable form.
2. **Modified versions (section 7 c).** A modified version must be clearly marked as modified and must not be
   presented as the original Harness Maxxing nor as an official release.
3. **Names and trademarks (section 7 e).** This license grants no right to use the names, trademarks, service marks
   or logos "Harness Maxxing" and "Makushingu", or anything confusingly similar, except as needed to describe
   truthfully the origin of the work. See [TRADEMARKS.md](TRADEMARKS.md).

## Contributions

Contributions are accepted under the [Contributor License Agreement](CLA.md).

## Third-party components

Third-party code and fonts shipped or installed with Harness Maxxing keep their own licenses: see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Harness Yann (modified version)

**Harness Yann** is an unofficial, modified version of Harness Maxxing, based on upstream `2.4.0`
(commit `3e6850f88`), maintained at `yann627892/harness-yann`. It is **not** Harness Maxxing, is not maintained
by the Harness Maxxing authors, and its name is not a claim on theirs. The modifications are listed below; the
application keeps the upstream attribution in About and the Harness Maxxing name for the software it is.

## Changes

Six features are kept on top of upstream, merged with every upstream release (see `FORK.md` for the files,
the invariants and the merge checklist).

**Several LLM gateways at once.** An Anthropic-compatible endpoint can be connected beside a subscription token
or an API key instead of replacing it: OpenCode Zen, OpenCode Go, OpenRouter, or a custom gateway, one of each.
Each session picks its credential with its model, the picker lists every side's models tagged with the gateway's
name, Settings -> Engine -> Claude Code tests and removes each connection on its own, and the default provider
(new sessions, session titles, Team summaries) is one of them. An install that already had the single gateway is
migrated on first start.

- `server/maxxing/gateway.py` (new): presets, base-URL validation, connection state (`config.json` `gateways`,
  `secrets.json` `gateway_key_<id>`), the turn environment (`ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`,
  `ANTHROPIC_API_KEY=""`, the `ANTHROPIC_DEFAULT_{OPUS,SONNET,HAIKU}_MODEL` role pins), the model ids for the
  picker and for background calls.
- `server/maxxing/api/claude.py`: `POST /api/claude/auth` accepts gateways; `GET /api/claude/status` exposes
  them; the test call uses the gateway's cheapest model; the `suggestions` setting.
- `server/maxxing/sessions/{spawn,runner,service}.py`: the `provider` of a session travels from create/patch to
  `public()` and to the `claude` process environment; an Anthropic turn never inherits a gateway set in the
  service environment.
- `web/src/…`: the **Gateway** tab of Settings -> Engine -> Claude Code, the gateway tags in the model picker,
  types and translations.

**Follow-up suggestions above the message box.** `GET /api/sessions/{id}/suggestions` returns a short message
written by the smallest model from the end of the conversation, cached per `(session, turns, log size)`
and locked per session; the UI shows it above the composer in every conversation the owner can type in
(sessions, Jarvis, an agent's conversation and runs) and one click sends it. It can be turned off in
Settings -> Engine -> Claude Code (`config.json` `suggestions`, default `true`).

- `server/maxxing/sessions/suggest.py` (new), `server/maxxing/api/sessions.py`, `web/src/pages/sessions/…`.

**Run a command on a server from the Infra page.** `POST /api/infra/exec` runs a command on a listed server and
returns its exit code, output and duration; `web/src/features/infra/RunCommand.tsx` is the dialog.

**OVHcloud domains in Infra.** Expiry, auto-renew and DNS zone records of the OVHcloud domains of an OVHcloud
account (Settings -> Keys -> OVHcloud); `server/maxxing/infra/platforms.py`, `web/src/features/infra/…`.

**Docker image updates in Infra (read-only).** Per server, the images whose registry has a newer tag than the
running container, or up to date; `server/maxxing/infra/{probe,images,build}.py`, `web/src/features/infra/…`.

**AllModels provider.** AllModels (allmodels.io) is an OpenAI-compatible router of abliterated models, offered as a
key provider for the Maxxing Code and OpenCode engines (`ALLMODELS_API_KEY`, base `https://api.allmodels.io/oai`);
`server/maxxing/providers.py`, `server/maxxing/engines/{maxxing_code,opencode}.py`.

Documentation, tests and the built UI (`web/dist`, committed as upstream does) are updated with them:
`docs/dev/API.md`, `docs/dev/INTERNALS.md`, `docs/user/04-sessions.md`, `docs/user/11-settings-and-keys.md`,
`server/tests/test_gateway.py`, `server/tests/test_sessions.py`, `CHANGELOG.md`, `FORK.md`.

## Installing this fork

```sh
REPO=yann627892/harness-yann BRANCH=stable sh install.sh
```

`maxxing update` then follows this fork's `stable` branch, which is upstream's `stable` plus the changes above.
