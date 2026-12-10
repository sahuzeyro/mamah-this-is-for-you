#!/usr/bin/env node
/**
 * Birthday Surprise — reusable, deploy-ready Node.js server.
 *
 * - Serves index.html with config.json injected on every request
 *   (edit config.json → refresh the browser; no HTML/JS edits needed).
 * - Serves static assets (background music, photos) with HTTP Range
 *   support so audio seeking works.
 * - Zero dependencies — runs anywhere Node.js >= 18 runs (Render, Railway,
 *   Fly.io, VPS, or locally with `npm start`).
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = __dirname;
const INDEX_HTML = path.join(ROOT, "index.html");
const CONFIG_JSON = path.join(ROOT, "config.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8"
};

const MEDIA_EXT = new Set([".mp3", ".m4a", ".wav", ".ogg", ".mp4", ".webm"]);

/* ------------------------------------------------------------------ config */

function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_JSON, "utf8"));
  } catch (err) {
    console.error("[config] could not read config.json: " + err.message);
    return null;
  }
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* Built-in defaults living inside index.html — swapped for config.json values.
   Keeping them as plain text/valid JS means index.html also works when it is
   opened directly (file://) with the built-in defaults. */
const DEFAULT_VIDEO_URL = "https://i.imgur.com/gH0iw88.mp4";

/**
 * Injects config.json into index.html.
 * Anchors are invisible to the browser, so the raw file stays fully working:
 *   - HTML text/blocks : <!--CFG:key-->default<!--/CFG:key-->
 *   - BIRTHDAY object  : /*CFG:birthday*\/default/*CFG-END:birthday*\/
 *   - videoUrl: the built-in default string is swapped for config
 */
function applyConfig(html, cfg) {
  const putHtml = (key, value) => {
    const re = new RegExp("<!--CFG:" + key + "-->[\\s\\S]*?<!--/CFG:" + key + "-->", "g");
    html = html.replace(re, () => String(value));
  };
  const putText = (key, value) => {
    if (typeof value === "string") putHtml(key, escapeHtml(value));
  };
  if (!cfg || typeof cfg !== "object") return html;

  if (cfg.birthday && typeof cfg.birthday === "object") {
    html = html.replace(/\/\*CFG:birthday\*\/[\s\S]*?\/\*CFG-END:birthday\*\//g,
      () => JSON.stringify(cfg.birthday));
  }
  if (cfg.cakeAnimation && typeof cfg.cakeAnimation === "object") {
    html = html.replace(/\/\*CFG:cakeAnimation\*\/[\s\S]*?\/\*CFG-END:cakeAnimation\*\//g,
      () => JSON.stringify(cfg.cakeAnimation));
  }
  [
    "welcomeAria","calendarHeading","calendarSubheading","calendarCaption",
    "wishHeadline","wishReturns","wishDedication","wishFriendshipHeading",
    "wishFriendshipText","signature","videoHeading","albumHeading",
    "albumFooter","cakeHeading"
  ].forEach(key => putText(key, cfg[key]));
  if (typeof cfg.wishFriendshipText === "string") {
    putHtml("wishFriendshipText", escapeHtml(cfg.wishFriendshipText).replace(/\\r?\\n/g, "<br>"));
  }

  if (Array.isArray(cfg.wishMessage) && cfg.wishMessage.length) {
    const body = cfg.wishMessage.filter(p => typeof p === "string")
      .map(p => "<p>" + escapeHtml(p) + "</p>").join("\\n     ");
    if (body) putHtml("wishBody", body);
  }
  if (Array.isArray(cfg.album)) {
    const tilts = [-2, 2, 1.5, -2, -1, 2];
    const figures = cfg.album.filter(item => item && typeof item === "object").map((item, i) => {
      const src = escapeHtml(item.src || "");
      const alt = escapeHtml(item.alt || "Photo memory " + (i + 1));
      const caption = escapeHtml(item.caption || "");
      return '    <figure class="polaroid" style="--tilt:' + tilts[i % tilts.length] +
        'deg"><img src="' + src + '" alt="' + alt +
        '" loading="lazy"><figcaption>' + caption + '</figcaption></figure>';
    });
    putHtml("album", figures.join("\\n"));
  }
  if (typeof cfg.videoUrl === "string" && cfg.videoUrl.trim()) putText("videoUrl", cfg.videoUrl.trim());
  if (typeof cfg.musicUrl === "string" && cfg.musicUrl.trim()) putText("musicUrl", cfg.musicUrl.trim());
  const volume = Number(cfg.musicVolume);
  if (Number.isFinite(volume)) html = html.replace(/\/\*CFG:musicVolume\*\/[\s\S]*?\/\*CFG-END:musicVolume\*\//g,
    () => String(Math.max(0, Math.min(1, volume))));
  return html;
}

function buildIndexHtml() {
  const html = fs.readFileSync(INDEX_HTML, "utf8");
  const cfg = readConfig();
  if (!cfg) return html; // config missing → serve built-in defaults
  try {
    return applyConfig(html, cfg);
  } catch (err) {
    console.error("[config] injection failed, serving defaults: " + err.message);
    return html;
  }
}

/* --------------------------------------------------------------- static fs */

function resolveStatic(urlPath) {
  let rel;
  try {
    rel = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  } catch (err) {
    return null;
  }
  rel = rel.replace(/^\/+/, "");
  if (!rel) return null;
  const abs = path.normalize(path.join(ROOT, rel));
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return null; // no traversal
  return abs;
}

function sendFile(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
      return;
    }
    const ext = path.extname(file).toLowerCase();
    const type = MIME[ext] || "application/octet-stream";
    const range = MEDIA_EXT.has(ext) ? req.headers.range : null;

    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
      if (m) {
        let start = m[1] === "" ? 0 : Number(m[1]);
        let end = m[2] === "" ? st.size - 1 : Number(m[2]);
        if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= st.size) {
          res.writeHead(416, { "Content-Range": "bytes */" + st.size });
          res.end();
          return;
        }
        end = Math.min(end, st.size - 1);
        res.writeHead(206, {
          "Content-Type": type,
          "Content-Length": end - start + 1,
          "Content-Range": "bytes " + start + "-" + end + "/" + st.size,
          "Accept-Ranges": "bytes",
          "Cache-Control": "public, max-age=3600"
        });
        if (req.method === "HEAD") { res.end(); return; }
        fs.createReadStream(file, { start, end }).pipe(res);
        return;
      }
    }

    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": st.size,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600"
    });
    if (req.method === "HEAD") { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
}

/* ----------------------------------------------------------------- server */

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Allow": "GET, HEAD" });
    res.end();
    return;
  }

  const urlPath = req.url || "/";

  // The page itself is always rendered fresh from index.html + config.json
  if (urlPath === "/" || urlPath.startsWith("/index.html")) {
    try {
      const html = buildIndexHtml();
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Length": Buffer.byteLength(html),
        "Cache-Control": "no-store"
      });
      res.end(req.method === "HEAD" ? undefined : html);
    } catch (err) {
      console.error(err);
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("500 Internal Server Error");
    }
    return;
  }

  const file = resolveStatic(urlPath);
  if (!file) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("403 Forbidden");
    return;
  }
  // source/config files are not part of the site — only index.html + assets are public
  const base = path.basename(file);
  if (base === "config.json" || base === "index.js" || base === "package.json") {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found");
    return;
  }
  sendFile(req, res, file);
});

server.listen(PORT, HOST, () => {
  console.log("🎂 Birthday Surprise is running on http://localhost:" + PORT);
  console.log("   Config: " + CONFIG_JSON + " (edit + refresh, no rebuild needed)");
});
