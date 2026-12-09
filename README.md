# 🎂 Birthday Surprise — Reusable & Deploy-Ready

A complete birthday surprise website (welcome gift box → music → calendar, wish,
video, album, cake scene) that anyone can personalize **by editing only
`config.json`** — no HTML/JS changes needed.

## Files

| File | Purpose |
|------|---------|
| `index.js` | Node.js server — serves the site and injects `config.json` into the page |
| `index.html` | The complete website (design, animations, music, video player) |
| `config.json` | **All personal content**: name, birthday date, wish texts, video link, photo links |
| `package.json` | Run scripts (`npm start`) — zero dependencies |
| `background-music.mp3` | Background music (looped, first-tap autoplay) |
| `image-1.jpeg` | Default wish-section background photo |

## Run locally

```bash
npm start
# → open http://localhost:3000
```

Requires Node.js 18+. No `npm install` needed (no dependencies).

## Customize — edit only `config.json`

```jsonc
{
  "birthday":   { "name": "Maya", "month": 11, "day": 28, "year": 2026 },
  //               month is 0-indexed: 0 = January … 11 = December

  "wishHeadline":  "Happy Birthday, Maya!",        // big wish headline
  "wishReturns":   "Many Many Happy Returns of the Day!",
  "wishDedication":"My Dear Sister + Friend",
  "wishMessage":   ["First paragraph…", "Second paragraph…"],
  "signature":     "Your Favorite Sahu",

  "videoUrl":  "https://example.com/video.mp4",    // video player source
  "wishPhoto": "image-1.jpeg",                     // wish bg — local file or full image URL

  "album": [
    { "src": "https://…/1.jpg", "caption": "Sweet Memory ♡" },
    { "src": "https://…/2.jpg", "caption": "Beautiful Day" }
    // … six photos recommended (tilt pattern is automatic)
  ]
}
```

Save the file → refresh the browser. The server re-reads `config.json` on every
request, so changes appear immediately (no restart).

To use your own background photo, drop the file next to `index.html` and set
`"wishPhoto": "your-file.jpg"` (or use a full `https://` URL).

## Deploy on Render (free)

1. Put this folder in a **GitHub repository** (all files above, including the
   `.mp3` and `.jpeg`).
2. On [render.com](https://render.com) → **New → Web Service** → connect the repo.
3. Settings:
   - **Runtime:** Node
   - **Build Command:** *(leave empty)*
   - **Start Command:** `npm start`
4. Click **Create Web Service**. In ~1 minute you get a public link like
   `https://birthday-surprise-xxxx.onrender.com` — share it as your birthday surprise. 🎁

Any other Node host works the same way (Railway, Fly.io, Cyclic, a VPS…):
the server reads `process.env.PORT` automatically.

## Notes

- `index.html` also works when you double-click it directly (file://) — it shows
  the built-in default content. Run `npm start` when you want `config.json` to apply.
- Only the main page and media assets are served over HTTP; `config.json`,
  `index.js` and `package.json` are not exposed, and there is no directory listing.
- The welcome page shows only the gift box (surprise stays hidden).
- First tap starts the background music; the ♪/♫ button toggles it any time.
- Playing the video auto-pauses the music; it never resumes on its own —
  the visitor can restart it with the button.
