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

// Source/config documents are never served as static files (the site is HTML + media only).
const BLOCKED_EXT = new Set([
  ".html", ".htm", ".json", ".js", ".mjs", ".cjs", ".md", ".map",
  ".yml", ".yaml", ".toml", ".lock", ".log", ".sh", ".bat"
]);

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
const DEFAULT_WISH_PHOTO_CSS = 'url("image-1.jpeg")';

/**
 * Injects config.json into index.html.
 * Anchors are invisible to the browser, so the raw file stays fully working:
 *   - HTML text/blocks : <!--CFG:key-->default<!--/CFG:key-->
 *   - BIRTHDAY object  : /*CFG:birthday*\/default/*CFG-END:birthday*\/
 *   - videoUrl/wishPhoto: the built-in default string is swapped for config
 * If index.html was saved WITHOUT anchors (e.g. the rendered page was re-uploaded),
 * a structural fallback matches the known elements directly — config still applies.
 */
const CFG_FALLBACK = {
  wishHeadline: /(<h2 class="wish-headline">)[\s\S]*?(<\/h2>)/,
  wishReturns: /(<p class="wish-returns">)[\s\S]*?(<\/p>)/,
  wishDedication: /(<p class="wish-dedication">)[\s\S]*?(<\/p>)/,
  signature: /(<p class="wish-wisher">)[\s\S]*?(<\/p>)/,
  wishBody: /(<div class="wish-body">)[\s\S]*?(<\/div>)/,
  album: /(<div class="album-grid">)[\s\S]*?(<\/div>)/
};

function applyConfig(html, cfg) {
  const hadAnchors = html.indexOf("<!--CFG:") !== -1 || html.indexOf("/*CFG:birthday*/") !== -1;
  let usedFallback = false;
  const putHtml = (key, value) => {
    const re = new RegExp("<!--CFG:" + key + "-->[\\s\\S]*?<!--/CFG:" + key + "-->", "g");
    // function replacer so "$", "'" etc. in values stay literal
    let hit = false;
    html = html.replace(re, () => { hit = true; return String(value); });
    if (hit) return;
    // no anchor → inject between the element's own tags
    const fb = CFG_FALLBACK[key];
    if (fb) {
      const m = fb.exec(html);
      if (m) {
        usedFallback = true;
        html = html.slice(0, m.index) + m[1] + String(value) + m[2] + html.slice(m.index + m[0].length);
      } else {
        console.warn('[config] could not find a place to inject "' + key + '" in index.html');
      }
    }
  };

  if (cfg && typeof cfg === "object") {
    if (cfg.birthday && typeof cfg.birthday === "object") {
      let hit = false;
      html = html.replace(
        /\/\*CFG:birthday\*\/[\s\S]*?\/\*CFG-END:birthday\*\//g,
        () => { hit = true; return JSON.stringify(cfg.birthday); }
      );
      if (!hit) {
        // rendered page style: const BIRTHDAY = {...};
        const m = /(const BIRTHDAY\s*=\s*)[^\n]*;/.exec(html);
        if (m) {
          usedFallback = true;
          html = html.slice(0, m.index) + m[1] + JSON.stringify(cfg.birthday) + ";" +
            html.slice(m.index + m[0].length);
        } else {
          console.warn('[config] could not find a place to inject "birthday" in index.html');
        }
      }
    }
    if (typeof cfg.wishHeadline === "string") putHtml("wishHeadline", escapeHtml(cfg.wishHeadline));
    if (typeof cfg.wishReturns === "string") putHtml("wishReturns", escapeHtml(cfg.wishReturns));
    if (typeof cfg.wishDedication === "string") putHtml("wishDedication", escapeHtml(cfg.wishDedication));
    if (typeof cfg.signature === "string") putHtml("signature", escapeHtml(cfg.signature));
    if (typeof cfg.videoUrl === "string" && cfg.videoUrl) {
      const url = escapeHtml(cfg.videoUrl);
      const before = html;
      html = html.split(DEFAULT_VIDEO_URL).join(url);
      if (html === before) {
        // anchor-less/rendered file: swap the actual <source> tag instead
        const m = /(<source src=")[^"]*(" type="video\/mp4">)/.exec(html);
        if (m) {
          usedFallback = true;
          html = html.slice(0, m.index) + m[1] + url + m[2] + html.slice(m.index + m[0].length);
        }
      }
    }
    if (typeof cfg.wishPhoto === "string" && cfg.wishPhoto) {
      // inside url("...") — a double quote would break out of the CSS string
      const photo = cfg.wishPhoto.replace(/["\\]/g, "");
      const css = 'url("' + photo + '")';
      const before = html;
      html = html.split(DEFAULT_WISH_PHOTO_CSS).join(css);
      if (html === before && /url\("[^"]*"\)/.test(html)) {
        // anchor-less/rendered file: replace the quoted background url(s) directly
        usedFallback = true;
        html = html.replace(/url\("[^"]*"\)/g, css);
      }
    }
    if (Array.isArray(cfg.wishMessage) && cfg.wishMessage.length) {
      const body = cfg.wishMessage
        .filter((p) => typeof p === "string")
        .map((p) => "<p>" + escapeHtml(p) + "</p>")
        .join("\n     ");
      if (body) putHtml("wishBody", body);
    }
    if (Array.isArray(cfg.album) && cfg.album.length) {
      const tilts = [-2, 2, 1.5, -2, -1, 2]; // original design tilt pattern
      const figures = cfg.album.map((item, i) => {
        const src = escapeHtml((item && item.src) || "");
        const alt = escapeHtml((item && item.alt) || "Photo memory " + (i + 1));
        const caption = escapeHtml((item && item.caption) || "");
        return (
          '    <figure class="polaroid" style="--tilt:' +
          tilts[i % tilts.length] +
          'deg"><img src="' +
          src +
          '" alt="' +
          alt +
          '" loading="lazy"><figcaption>' +
          caption +
          "</figcaption></figure>"
        );
      });
      putHtml("album", figures.join("\n"));
    }
  }
  if (usedFallback && !hadAnchors) {
    console.log("[config] index.html has no CFG anchors — injected config by matching elements instead");
  }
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
  // hidden files/folders (.git, .env, dotfiles …) are never served
  const parts = abs === ROOT ? [] : abs.slice(ROOT.length + 1).split(path.sep);
  if (parts.some((p) => p.startsWith("."))) return null;
  // source/config documents are never served as static files
  if (BLOCKED_EXT.has(path.extname(abs).toLowerCase())) return null;
  return abs;
}

function sendFile(req, res, file) {
  // lstat (not stat): symbolic links are rejected, so nothing can point outside the project
  fs.lstat(file, (err, st) => {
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
        let start, end;
        if (m[1] === "" && m[2] === "") {
          start = 0;
          end = st.size - 1;
        } else if (m[1] === "") {
          // suffix form: bytes=-500 → last 500 bytes
          const suffix = Number(m[2]);
          if (!Number.isFinite(suffix) || suffix <= 0) {
            res.writeHead(416, { "Content-Range": "bytes */" + st.size });
            res.end();
            return;
          }
          start = Math.max(0, st.size - suffix);
          end = st.size - 1;
        } else {
          start = Number(m[1]);
          end = m[2] === "" ? st.size - 1 : Number(m[2]);
        }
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
          "Cache-Control": "public, max-age=3600",
          "X-Content-Type-Options": "nosniff"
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
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff"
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
  // pathname without query string / fragment: "/", "/?utm=1", "/index.html?v=2" all serve the page
  const pathname = urlPath.split("?")[0].split("#")[0];

  // The page itself is always rendered fresh from index.html + config.json
  if (pathname === "/" || pathname === "/index.html") {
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

  // source/config files are not part of the site — only the page + media assets are public
  const base = path.basename(pathname);
  if (base === "config.json" || base === "index.js" || base === "package.json" || base === "README.md") {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("404 Not Found");
    return;
  }
  const file = resolveStatic(urlPath);
  if (!file) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("403 Forbidden");
    return;
  }
  sendFile(req, res, file);
});

server.listen(PORT, HOST, () => {
  console.log("🎂 Birthday Surprise is running on http://localhost:" + PORT);
  console.log("   Config: " + CONFIG_JSON + " (edit + refresh, no rebuild needed)");
});
