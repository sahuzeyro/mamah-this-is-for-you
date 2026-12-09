# 🎂 Birthday Surprise — Reusable & Deploy-Ready

A complete birthday surprise website (welcome gift box → music → calendar, wish,
video, album, cake scene) that anyone can personalize **by editing only
`config.json`** — no HTML/JS changes needed.

## Files

| File | Purpose |
|------|---------|
| `index.js` | Node.js server — serves the site and injects `config.json` into the page |
| `index.html` | The complete website (design, animations, music, video player, auto-fit engine) |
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
    { "src": "https://…/1.jpg", "alt": "Photo one", "caption": "Sweet Memory ♡" },
    { "src": "https://…/2.jpg", "alt": "Photo two", "caption": "Beautiful Day" }
    // … any number of photos (tilt pattern is automatic)
  ]
}
```

Save the file → refresh the browser. The server re-reads `config.json` on every
request, so changes appear immediately (no restart). Invalid JSON is reported in
the server log and the page falls back to its built-in defaults.

To use your own background photo, drop the file next to `index.html` and set
`"wishPhoto": "your-file.jpg"` (or use a full `https://` URL).

## Dynamic text auto-fit

Every important text box (wish headline/returns/dedication/message/signature,
calendar heading & caption, section headings, photo captions, cake-scene text…)
is sized by a built-in auto-fit engine:

- **short text grows** up to that element's own maximum size — the box does not
  get taller than it needs to be;
- **long text shrinks** down to that element's own minimum size;
- if the minimum still needs more lines, **the container grows naturally** —
  text is never clipped, hidden, ellipsised or pushed out of its box;
- each element has its own min/max and line limit (nothing shares one global
  font size), and Bengali + English both wrap correctly (long English words /
  URLs break inside instead of stretching the layout);
- re-fitting happens automatically after **font load, viewport resize,
  orientation change, element width changes (ResizeObserver)** and after any
  text change (calendar month navigation, cake celebration message).

## Layout notes

- Sections use their natural content height — no forced viewport heights, so
  there are no empty gaps under the calendar or cake cards.
- The wish card keeps its text in the upper (sky) area of the photo; the photo
  framing keeps the person below the text block on every screen size.
- Failed album images show a soft ♡ placeholder inside the polaroid without
  shifting the grid; `alt` text is always present.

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
- Only the page and media assets are served over HTTP: `config.json`,
  `index.js`, `package.json`, `README.md`, dotfiles (`.git` …) and path-traversal
  attempts are refused, there is no directory listing, and media supports HTTP
  Range requests (seeking works).
- The welcome page shows only the gift box (surprise stays hidden); click, Enter
  or Space opens it once — no double triggers.
- First tap starts the background music; the ♪/♫ button toggles it any time.
- Playing the video auto-pauses the music; it never resumes on its own —
  the visitor can restart it with the button after the video stops.
- Scroll animations reveal safely even on fast flings; decorative cake-scene
  animations pause while off-screen, and `prefers-reduced-motion` is respected.
