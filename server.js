const path = require("path");
const express = require("express");
const cheerio = require("cheerio");

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_BODY_BYTES = 2_000_000; // simple guard against huge pages
const FETCH_TIMEOUT_MS = 10_000;

app.use(express.json({ limit: "256kb" }));
app.use(express.static(path.join(__dirname, "public")));

const isValidHttpsUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

const fetchHtml = async (url) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "html-ingest/1.0 (+https://example.com)" },
    });

    if (!response.ok) {
      throw new Error(`Upstream responded with ${response.status}`);
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      throw new Error("URL did not return HTML content");
    }

    // Use arrayBuffer to avoid streaming complexity; trim if overly large.
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > MAX_BODY_BYTES) {
      return buffer.subarray(0, MAX_BODY_BYTES).toString("utf8");
    }
    return buffer.toString("utf8");
  } finally {
    clearTimeout(timeout);
  }
};

const extractDigest = (html, url) => {
  const $ = cheerio.load(html);

  const title = ($("title").first().text() || "Untitled").trim();

  // Drop noisy elements to focus on readable text.
  $("script, style, noscript, iframe, svg, canvas, template").remove();

  const bodyText = $("body").text().replace(/\s+/g, " ").trim();

  return [
    `URL: ${url}`,
    `Title: ${title}`,
    "",
    "Extracted Text:",
    bodyText || "(No readable text found)",
  ].join("\n");
};

app.post("/api/digest", async (req, res) => {
  const { url } = req.body || {};

  if (!url || !isValidHttpsUrl(url)) {
    return res
      .status(400)
      .json({ error: "Provide a valid http(s) URL in the request body." });
  }

  try {
    const html = await fetchHtml(url);
    const digest = extractDigest(html, url);

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="digest.txt"');
    return res.send(digest);
  } catch (error) {
    const message =
      error.name === "AbortError"
        ? "Fetching the URL took too long."
        : error.message;
    return res
      .status(500)
      .json({ error: "Unable to fetch or parse that URL.", detail: message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

