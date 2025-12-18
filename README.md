# HTML Ingest

Tiny web app that fetches a web page, strips readable text on the server, and returns a `digest.txt` you can feed to an LLM.

## Features
- Form UI: paste an http(s) link and download the digest.
- Server-side fetch with 10s timeout and 2 MB fetch cap to avoid runaway pages.
- Removes common noisy elements (script/style/iframes/svg/canvas/template).
- Full-text output (no truncation).

## Requirements
- Node.js 18+ (tested with 22). Uses built-in `fetch`.

## Setup
```bash
cd /Users/ciwrl/Documents/GitHub/html-ingest
npm install            # if permissions issue, use: npm install --cache .npm-cache
npm start              # server on http://localhost:3000
```

## Usage
1) Open `http://localhost:3000`.
2) Paste an http(s) URL and click **Get digest**.
3) Preview shows the first ~1200 chars; click **Download digest.txt** for the full text.

API directly (optional):
```bash
curl -X POST http://localhost:3000/api/digest \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com"}' \
  -o digest.txt
```

## Adjustments
- Timeout: change `FETCH_TIMEOUT_MS` in `server.js`.
- Body size cap: change `MAX_BODY_BYTES` in `server.js` if you need larger pages.
- Port: set `PORT=4000 npm start` (defaults to 3000).

## Notes
- Some sites may block bots or require JS; this fetches raw HTML only.
- Output size grows with page size; LLM context costs scale accordingly.

