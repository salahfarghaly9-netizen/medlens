# MedLens OCR proxy

Keeps the Gemini key on the server so the app can work with no key on the device.

- `GET /health` → `{ok, model, keyConfigured, tokenRequired}`
- `POST /ocr` → `{imageBase64, mimeType, prompt, model?}` → `{json, raw, model, usage}`

Environment variables:
- `GEMINI_API_KEY` (required) — the AI Studio key
- `GEMINI_MODEL` (optional, default `gemini-3.8-flash`)
- `ALLOWED_ORIGIN` (optional, default `https://salahfarghaly9-netizen.github.io`)
- `MEDLENS_TOKEN` (optional shared token; when set, the app must send `X-MedLens-Token`)
