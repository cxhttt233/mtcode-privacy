# Product usage data and diagnostics

T3 Code sends lightweight product usage events and relay connection traces to keep the app reliable and fast. Prompts, responses, file contents, and credentials are never included (unless you explicitly approve an [agent feedback](#agent-feedback) card with conversation text attached).

## Product usage events

The server sends usage events to `ingest.t3.codes` under a hashed random install ID (plus a hashed T3 Connect account ID when signed in, and random client device IDs). Events contain provider, catalog model name (non-catalog models report as custom), reasoning effort, permission mode, turn/request outcome, duration, release channel, and token counts.

## Disable telemetry

This privacy fork opts out of product analytics and relay tracing by default. They are enabled only when you explicitly set `T3CODE_TELEMETRY_ENABLED=true`.

- **Server / CLI / desktop**: Set `T3CODE_TELEMETRY_ENABLED=true` to opt in. To opt out explicitly, set `T3CODE_TELEMETRY_ENABLED=false` or `DO_NOT_TRACK=1` (`DO_NOT_TRACK=1` takes precedence).
- **Managed policy**: Administrators can set `"telemetry": false` in [managed policy](./managed-policy.md#other-capabilities) to enforce opt-out.
- **OpenTelemetry SDK**: `T3CODE_OTEL_SDK_DISABLED=true` or `OTEL_SDK_DISABLED=true` disables exported traces, metrics, and logs, including user-configured exporters.
- **Mobile privacy build**: The Android build leaves the relay and Clerk credentials unset, disables Expo OTA updates, and uses an invalid Observe endpoint. Crash reports and relay traces are therefore unavailable in that build.

## Update checks in this privacy fork

The desktop updater is built to use this fork's GitHub Releases by setting `T3CODE_DESKTOP_UPDATE_REPOSITORY` to the repository name and leaving `T3CODE_DESKTOP_UPDATE_URL` unset. It does not use MT Code's hosted update-counting endpoint.

Update checks no longer inspect Claude's `.claude.json` or Codex's `auth.json`, and they do not send the `x-mtcode-active-user` header. GitHub still receives ordinary release-check requests and may see the request IP address, user agent, and application version.

## Relay connection diagnostics

T3 Connect sends connection timings, request paths, environment/thread IDs, and error types (no addresses, logs, or stack frames) to Axiom. Disabled by the server telemetry opt-outs above or by `T3CODE_OTEL_SDK_DISABLED` / `OTEL_SDK_DISABLED`.

## Agent feedback

Optional tool for agents to report T3 Code bugs or missing capabilities. Configure in **Settings → Labs → Agent feedback**:

- **Off** (default): Feedback tools and `t3 feedback` are disabled.
- **When I ask**: Agents submit a report only when you ask, shown as an interactive approval card before anything leaves your machine.
- **Automatic**: Also sends minimal automated reports (problem kind + tool/command name only—no text or conversation) when an agent hits a T3 tool failure; enables `t3 feedback` CLI reporting (up to 10/hour).

Approval cards show exact payloads (expected/actual/workaround, turn outline with no text, and optional **Include the conversation** up to 16 KB). File paths, usernames, hostnames, git remotes, and secret-like strings are scrubbed before saving, and reports use one-off random IDs. Inspect local reports with `t3 feedback list [--json]`.

## Agent activity for mobile notifications

**Settings → Sharing & access → Publish agent activity** sends project/thread titles, model names, and turn status to the T3 Connect relay for [mobile notifications and live activities](./mobile-notifications.md). This is independent of telemetry—turn it off directly on the host if you don't want it.

## Export diagnostics to your own OpenTelemetry receiver

Open **Settings → Maintenance → Diagnostics** (per environment) and enter OTLP HTTP endpoints (e.g. `http://localhost:4318/v1/traces`), save, and restart the server. Use **Test** to verify connectivity.

`T3CODE_OTLP_*_URL` and standard `OTEL_EXPORTER_OTLP_*` env vars override saved settings (use `T3CODE_OTLP_HEADERS` / `T3CODE_OTLP_PROTOCOL=http/protobuf` or the standard `OTEL_EXPORTER_OTLP_*` equivalents for auth and protobuf). Saved endpoints are sent without headers (neither `T3CODE_OTLP_HEADERS` nor `OTEL_EXPORTER_OTLP_*HEADERS`). For a collector that needs auth headers, set its endpoint with `T3CODE_OTLP_*_URL` plus `T3CODE_OTLP_HEADERS`, or with `OTEL_EXPORTER_OTLP_ENDPOINT` / `OTEL_EXPORTER_OTLP_<SIGNAL>_ENDPOINT` plus the matching `OTEL_EXPORTER_OTLP_[<SIGNAL>_]HEADERS`.
