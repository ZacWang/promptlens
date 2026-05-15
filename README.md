# PromptLens

A small prompt-chip image generation playground. Type a free-form image prompt,
generate an image, then turn the prompt into clickable phrase chips you can
rewrite and re-generate with one click.

PromptLens is a thin client. It expects:

- An **OpenAI-compatible image generation endpoint** (required)
- An **OpenAI-compatible chat completions endpoint** (optional, used for smarter
  chip parsing — falls back to a built-in rule parser if absent)

Any service that speaks the OpenAI image / chat shape will work — local FLUX
servers, hosted providers, your own gateway, etc.

## Quick start

```bash
npm install
cp .env.example .env.local
# edit .env.local — at minimum set PROMPTLENS_IMAGE_BASE_URL and
# PROMPTLENS_IMAGE_MODEL so the server-side proxy knows where to forward to
npm run dev
```

Then open <http://127.0.0.1:5177>.

If you do not set environment variables, the UI starts with empty defaults and
you can fill in the endpoint, model, and API key from the in-app **Settings**
dialog. Those values are stored in browser `localStorage` only.

## Configuration

All variables are optional; PromptLens just does less when they are missing.
Copy `.env.example` to `.env.local` and edit there.

### Server-side (read by the Vite middleware)

| Variable                          | Purpose                                                            |
| --------------------------------- | ------------------------------------------------------------------ |
| `PROMPTLENS_IMAGE_BASE_URL`       | Base URL for `POST {base}/images/generations`                      |
| `PROMPTLENS_IMAGE_MODEL`          | Model name passed in the request body                              |
| `PROMPTLENS_IMAGE_API_KEY`        | Optional bearer token for the image endpoint                       |
| `PROMPTLENS_IMAGE_TIMEOUT_MS`     | Request timeout, default `120000`                                  |
| `PROMPTLENS_LLM_BASE_URL`         | Base URL for `POST {base}/chat/completions` (chip parser)          |
| `PROMPTLENS_LLM_MODEL`            | Chat model name for the chip parser                                |
| `PROMPTLENS_LLM_API_KEY`          | Optional bearer token for the chat endpoint                        |
| `PROMPTLENS_LLM_TEMPERATURE`      | Default `0.1`                                                      |
| `PROMPTLENS_LLM_TIMEOUT_MS`       | Default `15000`                                                    |
| `PROMPTLENS_LLM_RESPONSE_FORMAT`  | Set to `false` for servers that reject OpenAI JSON mode            |

### Frontend defaults (compiled into the bundle)

These pre-fill the Settings dialog so users do not have to type endpoints by
hand. Anything you put here ends up in the public JS bundle, so do **not** put
secrets here.

| Variable                              | Purpose                              |
| ------------------------------------- | ------------------------------------ |
| `VITE_PROMPTLENS_IMAGE_BASE_URL`      | Default image base URL in the UI     |
| `VITE_PROMPTLENS_IMAGE_MODEL`         | Default image model in the UI        |

## How requests flow

```text
browser ──► /promptlens-api/image  ──► $PROMPTLENS_IMAGE_BASE_URL/images/generations
browser ──► /promptlens-api/chips  ──► $PROMPTLENS_LLM_BASE_URL/chat/completions
```

Routing through the Vite middleware keeps API keys out of the browser when
configured via environment variables. If a user types an API key into the
Settings dialog instead, it travels in the request body and is then attached to
the upstream call by the middleware.

## Chip parser contract

When configured, the chat model is asked to return JSON of the form:

```json
{
  "chips": [
    {
      "kind": "subject",
      "value": "running dog",
      "start": 2,
      "end": 13,
      "options": ["small dog", "golden retriever", "robot dog"]
    }
  ]
}
```

`kind` is one of `subject | action | object | color | text | style | apparel | detail | setting | phrase`.
The frontend re-anchors `start`/`end` if the model returns offsets that do not
match the prompt, and silently falls back to the rule parser on any failure.

## Scripts

```bash
npm run dev     # Vite dev server on 127.0.0.1:5177
npm run build   # tsc + vite build
npm test        # vitest run (chip parser tests)
npm run preview # serve dist/ on 127.0.0.1:4177
```
