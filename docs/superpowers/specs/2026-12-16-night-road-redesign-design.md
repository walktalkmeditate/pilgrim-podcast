# The Night Road: podcast site redesign

**Date:** 2026-12-16
**Status:** Design approved in brainstorming; waiting on spec review
**Mockups:** [`2026-12-16-night-road-redesign/night-road.html`](2026-12-16-night-road-redesign/night-road.html) (home page and Listening Room) and [`identity.html`](2026-12-16-night-road-redesign/identity.html) (tab icon, link cards, episode page). Serve that folder over HTTP to view them; the notes panel in `night-road.html` has preview controls for season, hour, walk weather and the hero's moments. The mockups are the visual reference: where this document and a mockup disagree, this document wins.

## Goal

Rebuild podcast.pilgrimapp.org so it belongs with the landing site and the Returning Road: ink-wash ridges at night, tonight's real moon, vermilion seals, and a path you walk down. Two halves:

- **The Night Road** (home): a living night scene, then the episodes as stations on a brush-stroke path, newest first.
- **The Listening Room**: full-screen playback where the walk itself is the player, with a two-voice read-along.

Around them, three things that make the podcast findable and shareable: a page for every episode, new icons and link cards, and proper SEO.

## Contracts that must keep working

These are relied on by other systems or by people's habits. Each one is a test or a verification step later in this document.

1. **Anchors** `#ep-N` and `#ep-N-<slug>` on the home page scroll to that episode's station. Reels link to `p.plgr.im/#ep-N-<slug>` and `feed.xml` items link to `/#ep-N`.
2. **Theme cookie** `theme=light|dark|star` scoped to `.pilgrimapp.org` (shared with the landing), with the localStorage fallback and the legacy `pilgrim-theme` migration in `js/main.js`. With no saved theme, the site follows `prefers-color-scheme`.
3. **localStorage keys:** `whisper-received-N`, `visited-ep-N`, `returned-ep-N`, `scroll-sound`.
4. **Analytics events** (umami) keep their names and properties (`number`, `title`, plus the extras shown below). Each one fires at the moment that matches its meaning today:

   | Event | Fires when |
   |---|---|
   | `episode_play` | playback starts for an episode |
   | `episode_pause` / `episode_resume` | play is paused or resumed, from the room, the dock or the lock screen |
   | `episode_progress` | at 25, 50 and 75% (`percent`), once each per play |
   | `episode_ended` | the audio ends |
   | `episode_play_failed` | `audio.play()` rejects or the media errors |
   | `whisper_played` | a whisper starts (`category`) |
   | `share_copied` | a copy-link action succeeds |
   | `transcript_open` | the transcript for an episode loads for the first time in a session (the room's read-along, or a time button on an episode page) |
   | `seal_click` | a station seal is clicked (`guide`) |
5. **Data files are written by dhyama, read by the site:** `episodes/episodes.json`, `episodes/transcripts/epN.json` and `feed.xml` keep their paths and schemas. The site adds no required fields.
6. **Static URLs:** `/feed.xml`, `/artwork.png` (the channel artwork in the feed), `/CNAME`.
7. **Transcript display rules:** diarized transcripts show anonymous *Pilgrim A* and *Pilgrim B* (never names); the highlight runs 0.25 s behind the word timestamps (the site's tuned value); transcript time + `audioOffset` = audio time.

## Visual language

### Palettes

The theme toggle cycles **day → night → star** (`light`, `dark`, `star`), like the landing. `theme-color` follows the theme.

| Token | Day (`light`) | Night (`dark`) | Star (`star`) |
|---|---|---|---|
| `--paper` | `#F3F1EB` | `#12161D` | `#0A0A12` |
| `--ink` | `#2C241E` | `#EEE9DF` | `#E6E1F2` |
| `--mtn-rgb` / `--mtn-k` | `44,36,30` / 1 | `206,214,226` / .6 | `206,214,226` / .3 |
| `--vermilion` | `#B5442E` | `#C24E36` | `#C24E36` |
| `--seal-cut` | `#F7EEE4` | `#F6E7DA` | `#F6E7DA` |
| `--lantern-rgb` | `222,146,58` | `244,172,86` | `244,172,86` |
| `--voice-a` / `--voice-b` | `#A86B1F` / `#2F6390` | `#E2A65A` / `#8DB6E4` | as night |
| solo voice | `#8A5A2B` | the episode's guide color | as night |
| `--snow-rgb` | `130,142,162` | `246,246,252` | as night |
| `--petal-rgb` | `214,140,160` | `232,176,188` | as night |
| `--firefly-rgb` | `196,160,80` | `214,236,120` | as night |

Star is the night scene with the ridges dimmed to faint silhouettes (`--mtn-k` .3), about twice as many stars, and the sky of walks drawn larger and brighter. It replaces `js/universe.js`, which is removed: its starfield, parallax, meteors and click ripples are all part of the new scene.

**Guide colors** come from `PilgrimSeal.guideColor`. Breeze (`#1B3A4B`) is nearly invisible on night and star backgrounds, so on those themes it is lifted to `#7FA6BA` wherever a guide color is drawn: seals, solo voice, constellation star, meta text.

### Type

Cormorant Garamond (300, 400, 500, italics) for reading text, Lato (300, 400, 700) for labels and meta, served from Google Fonts as today. CJK text (the season watermarks 春 夏 秋 冬) falls back through `'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif CJK JP', serif`.

The 聴 on the hanko is **not** set in a font. It ships as an outlined SVG path taken once from Noto Serif JP Bold (OFL), so the seal looks identical in browsers, in the icons and in link cards rendered on Linux.

### Ink techniques

Ported from the Returning Road and refined in the mockup:

- Ridges: midpoint displacement plus gaussian peaks (`ridgePoints`), drawn as layered ink-wash SVG (`rangeSvg`) with wash, fold and edge strokes and tree clusters.
- Filters: `rough`, `brush-edge`, `soft-1`, `soft-2`, `wash-blur`, `sealtex`.
- The square vermilion hanko with a hand-cut edge (`hankoSvg`).
- The moon from the synodic month (`moonPhase`, `moonPath`), drawn with a halo and rim.
- The henro pilgrim figure (kasa hat, staff, lantern).
- Brush paths drawn as variable-width ribbons (`catmull`, `ribbon`, `pressure`).
- A paper-grain overlay.

## Home page: the Night Road

### The hero

Height `min(100svh, 1000px)`, at least 640 px. Left: the 聴 hanko over the vertical title **Pilgrim on the Path** (the page's `h1`). Beside it: the kicker *Newest on the path*, the newest title and meta, a hairline, the statement **Real voices from the path.** followed by a quieter sentence that counts the walks in words ("Fourteen walks so far…"), and the listen button. Right: tonight's moon with its caption. Below: three ridge layers (58% of the hero) and the brush path descending from a saddle.

| # | Behavior |
|---|---|
| H1 | **Arrival.** Ridges rise far to near, the moon fades up, the hanko stamps down with a vermilion bloom, the brush path draws itself from the saddle, the statement writes itself in, then the rest fades up (about 5 s). Skipped under reduced motion and when the page opens on an `#ep-…` or `#listen-…` hash. |
| H2 | **Mist and depth.** Mist bands drift between ridge layers; layers shift with pointer and scroll by depth (far .12, mid .3, near .55). The near layer does not move vertically, so the brush path stays attached to it. |
| H3 | **Your season and hour.** Particles follow the visitor's season: spring cherry petals, summer fireflies (pollen motes in day theme), autumn tumbling leaves, winter soft snow. A glow follows the hour: dawn 5–7, day 8–16, dusk 17–19, night 20–4. During a meteor shower (table below) the moon caption adds "the *Name* are falling" and a meteor crosses every 20–40 s at dusk and night. |
| H4 | **Birds.** A flock crosses every 25–60 s: a V of geese in autumn and winter, swallows in spring and summer. |
| H5 | **The sky of walks.** One star per episode in its guide color, climbing toward the moon along a faint dotted line. Hover or focus shows the title and date; click opens that walk in the Listening Room. When the newest episode is under 7 days old and this visitor hasn't seen it (`seen-newest` in localStorage holds the last seen number), a shooting star streaks in and settles as its star. |
| H6 | **The pilgrim walks down.** A small pilgrim at the saddle walks the brush path as you scroll, growing from 30% to full size, flipping with direction, and stopping just above the newest station's seal. |
| H7 | **Voices on the wind.** Lines from real episodes drift slowly through the valley one at a time. Atmosphere only: not focusable, `aria-hidden`. They come from `episodes/voices.json` (below), never picked automatically. |
| H8 | **Tap the sky.** A click or tap leaves a spreading ink ring, scatters nearby particles and brightens nearby stars. |
| H9 | **The listen button breathes** (a slow ring pulse) and shows a small vermilion corona on hover. It opens the newest walk in the Listening Room. |

H10 (lanterns for people listening right now) needs a presence counter in pilgrim-worker and gets its own spec. Until that exists the site shows no lanterns.

**Meteor showers** (inclusive, month-day; the first wraps the new year): Quadrantids 12-28 to 01-12, Lyrids 04-14 to 04-30, Eta Aquariids 04-19 to 05-28, Perseids 07-17 to 08-24, Orionids 10-02 to 11-07, Leonids 11-06 to 11-30, Geminids 12-04 to 12-20, Ursids 12-17 to 12-26. Where two overlap, the first in this list wins.

**`episodes/voices.json`** is a hand-curated array of `{ "ep": N, "text": "…" }`, one or two short lines per episode (4 to 12 words, no names of people or places beyond a city), edited in this repo when an episode is published. It starts from the mockup's lines for eps 1, 2, 3, 5, 11, 12, 13 and 14; phase 1 adds one line each for eps 4, 6, 7, 8, 9 and 10, chosen from their transcripts and approved before merging. A test checks that every episode has at least one line and that every line appears word for word in its episode's transcript.

### The road

The brush path continues from the hero and links the stations top to bottom, newest first.

**The next walk (idea 12)** sits at the top: an unstamped, misty seal numbered N+1, still snowing or blooming in the current season, with *The next walk · Not yet walked*, the line "The path keeps going. Walk with Pilgrim, share the walk, and the next voice on it could be yours." and a link to Pilgrim on the App Store.

**Each station** has:

- The seal (`PilgrimSeal.generate`), drawing itself in when scrolled into view unless `visited-ep-N` is set. Click opens the Listening Room and tracks `seal_click`. On hover-capable devices the current hover preview stays: after a 2 s hover and a prior user gesture, play from a third of the way in at 15% volume for 5 s, then fade.
- A moon glyph with the walk date and phase name, *Episode N*, and a *newest* badge on the first station.
- The title. From Release 2 it links to the episode page; in Release 1 it is plain text.
- The guide's summary.
- A meta line: duration, number of recordings, guide name in its color, place, weather.
- Actions:
  - **listen**, which opens the room.
  - **a whisper of *category***, which plays the whisper as today (`whisper_played`, `whisper-received-N`).
  - **the walk ↗**, linking to `walkPage`. Once `walkPageExpires` has passed it becomes the line "This walk has returned to the trail." The first time a visitor sees that line, the link fades out and the line fades in; `returned-ep-N` records that it has been seen. Under reduced motion the line simply shows.
  - **copy link**, which tracks `share_copied`. In Release 1 it copies `https://p.plgr.im/#ep-N-<slug>`, as the title does today; from Release 2 it copies the episode page URL, so the shared link unfolds that episode's card.
- **Seasonal scenery:** particles of the season it was walked in (spring 11 petals, summer 12 fireflies, autumn 9 leaves, winter 18 flakes; an episode whose weather says snow counts as winter), and the season's kanji as a faint watermark on the first station of each season.
- **Resume (idea 2):** if `resume-ep-N` is saved, the henro pilgrim waits by the seal with a lit lantern and the line "You stopped at 22:46. The pilgrim is waiting there." plus a *continue from 22:46* button.

**Gap captions** sit between stations, in italics: "the same day", "a day passed", "*n* days passed" (up to six), "a week passed", "*n* weeks passed", "a month passed", "*n* months passed", "a year passed", "*n* years passed". Numbers are words, and the caption is capitalized. When the season changes it adds ", and *season* arrived". Example: "Four weeks passed, and autumn arrived."

**The road's end:** *where the path began* with episode 1; the cumulative line "Together, pilgrims have walked X km and talked for Y"; and the reflection (koan) line with its cycle button, as today.

**Opt-in scroll sound** stays, restyled to the new palette. The footer keeps its links (Pilgrim, App Store, GitHub, RSS). The footer's season-cycle button is removed, because seasons are now automatic.

## The Listening Room

A full-screen dialog over the current page (home or episode page).

**Layout.**
- Top left: the hanko, *Episode N · Guide*, the title, and "place · long date · weather".
- Top right: *back to the path ↓* and, under it, the moon of that day with its phase name.
- Center: the seal at 240 px inside an amplitude corona, with a transport row under it: −15, play/pause, +30, speed (1×, 1.25×, 1.5×, 0.75×).
- Below center: the read-along line.
- Bottom: ridges, grass, and the walk band with the time.
- On screens 760 px wide and narrower, the moon is hidden, the close button shows only its arrow, and the read-along base is 150 px.

**Opening and history.** Opening pushes a history entry with the hash `#listen-N`, so Back closes the room. `#listen-N` and `#listen-N@seconds` open the room on load, paused at that time because autoplay is blocked; any tap starts it. Escape closes the room. Focus moves into the room and is trapped there while it's open, then returns to the control that opened it.

**Playback.** One `<audio>` element plays the CDN m4a directly. It is never routed through Web Audio, so lock-screen and background playback keep working on iOS. Closing the room while playing shows the **dock**: a mini-player with the seal, title, play/pause and progress. The dock reopens the room. Navigating to another page stops playback; resume covers it.

| Idea | Behavior |
|---|---|
| Read-along (B) | The current line shows word by word, lit 0.25 s behind the timestamps. Pilgrim A is amber, Pilgrim B blue; a solo walk uses the solo voice color. Before the first word and after the last, the line reads *on the path* or *on the path · recording k of n* in italics. |
| 1 | **The walk is the player.** The band runs left to right: a dotted intro (the guide, 0 to `audioOffset`), the walk (to the last word's end), and a dotted outro (the guide's closing). Pilgrims walk it as progress. Dragging a pilgrim, or tapping the band, scrubs. Keyboard: Space toggles play, ← and → seek 15 s and 30 s. |
| 2 | **Resume.** `resume-ep-N` is saved every 5 s while playing and on pause, and cleared at the ending. |
| 3 | **Torii gates** stand on the band where one recording ends and the next begins. Crossing one sends an ink ripple through the scene. Gates need `recordingStarts` (the audio time of each recording's start) in `episodes.json`, which dhyama does not write yet. Until it does, no gates are drawn. Gate positions are never estimated. |
| 4 | **The voice is the wind.** A speech envelope built from the word timings (attack on each word, slow decay, bounded 0 to 1) drives the corona, the mist drift and the lean of the grass. |
| 5 | **That day's sky.** The moon of the walk date. Particles and tint of the walk's season. Weather from the `weather` string: partly cloudy (stars .55, three clouds), overcast (stars .2, six clouds, the moon veiled and its caption saying "behind cloud"), wind (stronger, gusting lean), rain (fine ink streaks, the moon veiled), snow (winter particles, the moon veiled), clear (full stars). |
| 6 | **Two lanterns.** A duet walk has two walkers, A with an amber lantern and B with a blue one, B 30 px behind; the speaker's lantern glows while they talk. A solo walk has one walker. |
| 9 | **The gift.** On `ended`, the scene dims and the episode's whisper glyph drifts down. Tapping it plays the whisper (`whisper_played`, `whisper-received-N`), then the echo-chime (`/audio/bell/echo-chime.aac`) at 38% volume. |
| 10 | **Keep walking.** After the gift, a card shows the gap caption to the next newer walk ("Two months passed…"), its title, and *keep walking* / *rest here*. Keep walking walks the pilgrims off the right edge, drifts the caption across the sky, and opens the newer walk. At the newest walk the card says the next one hasn't been walked yet and offers *back to the path*. |
| 11 | **Lock screen.** Media Session metadata: the title; the artist "Pilgrim on the Path"; the album "Episode N · Guide"; the episode's `artworkUrl`. Actions: play, pause, seek back 15 s, seek forward 30 s, seek to a position, and next track (keep walking, when there is a newer walk). |

## Episode pages

`/ep/N-<slug>/`. The slug comes from the current `slugify`: lowercase, runs of non-alphanumerics become `-`, and leading and trailing dashes are trimmed. The page is static HTML generated at build time, then enhanced by the same scripts as the home page.

1. **Nav:** the hanko and *Pilgrim on the Path* (home), *← back to the path* (to `/#ep-N-<slug>`), and the theme toggle.
2. **The scene:** that walk's sky, made of the same ridges as its Listening Room (seeded `room-N`), the moon of the walk date, and season particles.
3. **The header:**
   - The seal on a paper disc.
   - *Episode N · Guide* (with *· two voices* for a diarized duet).
   - The title as the `h1`.
   - A meta line: date, place, weather, distance.
   - The breathing *Listen to this walk* button (runtime, "opens the Listening Room").
   - The whisper and *the walk ↗* actions.
4. **The guide's summary** in large type.
5. **In their words:** the whole transcript printed as text.
   - Each turn has a time button that opens the room at that moment.
   - Diarized episodes show the Pilgrim A and B legend and a label on each speaker change.
   - An episode without a rich transcript prints the plain `transcript` paragraphs, split as `splitTranscript` does today.
6. **Neighbors:** the walk before and the walk after, each with its seal and date.
7. **The footer.**

The home road stays the front door: station titles link here, the hero and the stations open the room in place, and the anchors keep working.

## Tab icon, link cards and SEO

### Icons (option A)

One vermilion 聴 hanko for every theme, rendered from the outlined glyph:

- `favicon-16.png` and `favicon-32.png`: the hanko with no frame or texture, and the glyph enlarged to fill the seal at 16 px.
- `favicon.ico` containing both.
- `favicon-48.png`.
- The scene icons `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` and `icon-maskable-512.png`: the hanko with frame over the night ridges under a crescent moon.

`manifest.webmanifest`: name *Pilgrim on the Path*, short name *On the Path*, `start_url` `/`, display `standalone`, background and theme color `#12161D`. A `<meta name="theme-color">` is set at load and updated on every theme change.

Icons are generated once by `scripts/build-icons.sh` and committed to `assets/icons/`. They do not change per episode.

### Link cards

1200×630 PNGs, always in the night palette.

- **Podcast card** `/og/site.png`:
  - the hanko;
  - *Pilgrim on the Path*;
  - *Real voices from the path.*;
  - "A podcast of walks · *n* so far";
  - the episodes as stars in guide colors climbing toward the moon of the newest walk;
  - night ridges.
- **Episode cards** `/og/ep-N.png`:
  - the hanko and *Pilgrim on the Path*;
  - the episode's seal on a dark disc;
  - *Episode N · Guide*;
  - the title;
  - place and long date;
  - runtime and weather;
  - the moon of that day with its phase name;
  - the walk's season particles;
  - its Listening Room ridges.

Cards are drawn by `scripts/render-og.html` (with `?card=site` or `?card=ep&n=N`) using the site's own scene code, then captured with headless Chrome and cropped to exactly 1200×630 with ImageMagick, the way the landing builds its cards. They are regenerated on every deploy.

**Alt text** (`og:image:alt`, `twitter:image:alt`):
- Podcast card: "Pilgrim on the Path, under a vermilion 聴 seal: ink-wash ridges at night and *n* stars, one for each walk, climbing toward the moon."
- Episode card: "Episode N of Pilgrim on the Path, *Title*: its seal drawn in *Guide*'s color over ink-wash ridges at night, under the *phase* of *long date*."

### Head metadata

**Home page:**
- `<title>Pilgrim on the Path</title>`, with the meta description unchanged.
- Canonical URL.
- Open Graph and Twitter tags (`summary_large_image`) pointing at the podcast card with its width, height and alt.
- The RSS alternate link.
- The manifest and theme-color.
- JSON-LD `PodcastSeries`: name, description, url, `webFeed`, `image` (`/artwork.png`), `inLanguage` `en`, and `publisher` (Organization *Pilgrim*, url `https://pilgrimapp.org`).

**Episode page:**
- `<title>Title · Episode N · Pilgrim on the Path</title>`.
- A meta description: the longest run of whole sentences from the summary that fits in 160 characters. If the first sentence alone is longer, cut it at a word boundary and end with "…".
- Canonical URL.
- `og:type` `website`, `og:audio` (the m4a) with `og:audio:type` `audio/mp4`, and the episode card with its alt.
- JSON-LD `PodcastEpisode`: `url`, `name`, `episodeNumber`, `datePublished`, `description`, `duration` (ISO 8601), `image` (the card), `partOfSeries` (the series name and url), and `associatedMedia` (an `AudioObject` with `contentUrl`, `encodingFormat` `audio/mp4` and `duration`).

**Generated files:**
- `sitemap.xml`: the home page (`lastmod` is the newest episode's date) and every episode page (`lastmod` is its own date).
- `robots.txt`: unchanged; it already names the sitemap.
- `llms.txt`: a short description of the podcast, then one line per episode with its title, page URL and the first sentence of its summary.
- `404.html`: a small night scene with "This part of the path hasn't been walked." and a link home.

## Architecture

### Files

The layout after Release 2. Through Release 1 the home page stays `index.html` at the repo root, served as is; phase 3 moves it to `templates/index.html`.

```
templates/
  index.html          home page shell; the build injects head metadata and station markup
  episode.html        episode page template
  404.html
css/
  tokens.css          palettes, fonts, theme switching
  scene.css           ridges, moon, hanko, particles, pilgrim
  home.css            hero, road, stations, footer
  room.css            Listening Room and dock
  episode.css
js/
  astro.js            moonPhase, phaseName, seasonOf, hourOf, activeShower
  captions.js         gapCaption, number words, walk counts
  weather.js          weatherKind
  slug.js             slugify, episodePath
  speech.js           speechAt, line grouping, speech envelope, transcript time mapping
  resume.js           resume and seen-newest storage helpers
  theme.js            cookie and localStorage theme, cycle, theme-color
  scene.js            ridges, moon, hanko, particles, birds, ink rings, starfield (DOM, canvas, SVG)
  hero.js             arrival, sky of walks, trail walker, voices on the wind, listen button
  road.js             stations, road line, gaps, next walk, resume pilgrim, hover preview, whispers, scroll sound, koan
  room.js             Listening Room, player, read-along, walk band, gates, ending, keep walking, dock, Media Session
  site.js             page bootstrap, analytics `track`, anchor handling
  glyph.js            the outlined 聴 path data, used by the hanko, the icons and the cards
  seal.js             unchanged
  moon.js             removed; its math moves to astro.js
  universe.js         removed
  main.js             removed; its behavior moves into the modules above
scripts/
  build.mjs           generates the site into _site/
  render-og.html      draws a link card
  build-og.sh         renders all cards with headless Chrome and ImageMagick
  build-icons.sh      renders the icon set once
episodes/voices.json  curated lines for H7
.github/workflows/pages.yml
```

The browser files follow the landing's pattern: plain scripts that attach to one `window.Pilgrim` namespace. The pure ones (`astro`, `captions`, `weather`, `slug`, `speech`, `resume`) also export through `module.exports` when loaded by Node, so tests and `build.mjs` use the same code the browser runs. There are no npm dependencies, no bundler and no framework.

### Data flow

**Home page:**
1. Fetch `episodes.json`.
2. `road.js` enhances the station markup the build already wrote, or writes it if absent (local runs straight from the repo).
3. `hero.js` builds the sky of walks from the same data.
4. Opening the room fetches `transcripts/epN.json` once and keeps it.

**Episode page:** the transcript text is already in the HTML. Opening the room fetches the same JSON for word timings.

**Times:** word audio time = transcript time + `audioOffset`. The room converts between audio time and position on the walk band with the segment bounds `[0, audioOffset]`, `[audioOffset, lastWordEnd]` and `[lastWordEnd, duration]`.

### Build and deploy

`node scripts/build.mjs`, using only Node 20 built-ins:

1. Copy the static files (`css/`, `js/`, `assets/`, `episodes/`, `feed.xml`, `artwork.png`, `CNAME`, `robots.txt`) into `_site/`.
2. Render `templates/index.html` with head metadata and pre-rendered station markup, so the road's text and links exist without JavaScript.
3. Render one `ep/N-<slug>/index.html` per episode.
4. Write `sitemap.xml`, `llms.txt` and `404.html`.
5. Fail with a message naming the episode and field if an episode is missing `number`, `title`, `date`, `guide`, `duration`, `summary` or `audioUrl`.

`bash scripts/build-og.sh` then renders the cards into `_site/og/`.

`.github/workflows/pages.yml` runs on every push to `main` and on manual dispatch:
1. Check out the repo and set up Node 20.
2. `node --test`.
3. Build and render the cards. The workflow first checks that Chrome and ImageMagick are present on the Ubuntu runner.
4. Upload `_site/` as the Pages artifact and deploy.

dhyama keeps pushing data only; nothing generated is committed. `_site/` is gitignored.

The repo's Pages source must be switched from the branch to GitHub Actions once, in settings or with `gh api`, when Release 2 ships. Local preview: build, then `python3 -m http.server -d _site`.

### Error handling

- **`episodes.json` fails to load:** the home hero still draws its scene and shows "The path is resting. Try again in a moment." where the road would be. Pre-rendered stations stay usable.
- **A transcript fails to load:** the room still plays. The read-along shows *on the path* and the band has no speech segments.
- **Audio fails to play:** a quiet line in the room, "This walk couldn't load. Try again.", with a retry button; `episode_play_failed` is tracked.
- **Missing optional fields** (`whisper`, `walkPage`, `recordingStarts`, `artworkUrl`): the matching feature is left out. Nothing is guessed.
- **Storage unavailable** (private mode): features degrade to session-only. Storage access is wrapped in try/catch, as today.
- **Build errors** fail the workflow with the episode number and field. A failed deploy leaves the previous site live.

### Accessibility, motion and performance

- **Reduced motion:** no arrival, parallax, particles, birds, voices, meteors, breathing or walker motion. The scene is drawn once, still. Read-along still highlights words, without transitions.
- **Interaction:** every interactive element is a real button or link with a label. The sky of walks stars are focusable buttons. The room is `role="dialog"` with `aria-modal`. Body text meets WCAG AA contrast in all three themes.
- **Rendering cost:** the frame loop runs only while the hero or the room is visible and the tab is visible. Canvas resolution is capped at 2× DPR. Particle counts halve below 760 px. Ridges repaint only on a debounced resize.
- **Targets on Lighthouse mobile** for the home page and an episode page: LCP under 2.5 s, CLS under 0.1, no long task over 50 ms from the frame loop after load.

## Testing

**Unit tests** (`node --test`, files next to their sources as `*.test.js`, the landing's pattern):

- `astro`:
  - 2026-11-28 is a waning gibbous and 2026-12-16 a first quarter.
  - Season boundaries are Mar–May, Jun–Aug, Sep–Nov, Dec–Feb.
  - The hour buckets come out right.
  - On 2026-12-16 the Geminids are active.
  - On 2027-01-05 the Quadrantids are active (wrap-around).
  - On 2027-03-01 no shower is active.
- `captions`:
  - 0, 1, 3, 9, 20, 45 and 70 days produce the expected phrases.
  - A season change adds the clause.
  - Over a year reads "a year passed".
  - Numbers stay words.
- `weather`: every weather string in `episodes.json` (`clear`, `partlyCloudy`, `overcast`, `wind`), plus rain, drizzle, snow and fog, maps to its kind.
- `slug`: every title in `episodes.json` produces the same slug as the current `slugify`, and `episodePath(14)` is `/ep/14-warmth-of-analog/`.
- `speech`:
  - `speechAt` finds the right word at, just before and just after word bounds.
  - Line grouping stops at speaker changes.
  - The envelope stays within [0, 1].
  - Band position and audio time convert both ways.
- `resume`: save, read and clear, and storage that throws.
- `build`, using fixture episodes:
  - Pages are generated at the right paths with the expected title, canonical, description length and neighbors.
  - The JSON-LD parses.
  - The transcript turns appear, with A/B labels only when diarized.
  - The sitemap lists every page.
  - A missing required field fails with the episode and field named.
  - Every `voices.json` line appears in its episode's transcript.

**Browser verification**, before each release:
- Headless Chrome screenshots of home, room and an episode page in day, night and star at 1280 px and 390 px.
- Every contract in this document checked by hand: anchors, cookie theme carried over from the landing, localStorage keys, analytics events seen in the umami debug log, feed links.
- Real audio: play, seek, scrub, resume, ending, keep walking, and the lock screen on an iPhone.
- Reduced motion.
- Lighthouse targets.
- Link cards checked with a social-card validator after deploy.

## Phases and releases

1. **The Night Road.**
   - Tokens and three themes, the pure modules with their tests, the scene module.
   - The hero H1–H9, the road with all of its station features, the road's end and the footer.
   - The listen buttons, seals and sky-of-walks stars get wired to the room in phase 2.
2. **The Listening Room.**
   - The room and everything in its table, the dock, Media Session and resume.
   - **Release 1** ships after this phase and replaces the current journey page. It still serves from the branch with no build step: `index.html` stays a static shell and the road renders from `episodes.json` in the browser.
3. **Episode pages, icons, cards and SEO.**
   - Templates, `build.mjs`, the Pages workflow, `render-og.html` and `build-og.sh`, the icon set, the manifest, head metadata, the sitemap, `llms.txt`, the 404 page.
   - Pre-rendered stations on the home page, and the copy-link action switching to episode page URLs.
   - **Release 2.**

Each phase gets its own implementation plan. Phases 1 and 2 are built on one branch and merged together.

## Out of scope, and follow-ups elsewhere

- **H10, listening-now lanterns:** a separate spec for a presence endpoint in pilgrim-worker. When it exists, the hero shows one lantern on the ridges per current listener.
- **dhyama** (separate changes in that repo):
  - write `recordingStarts` into each episode entry, which turns on the torii gates;
  - point `feed.xml` item links at episode pages;
  - after a push, wait for the Pages deploy workflow to finish before purging the Cloudflare cache, so the purge doesn't re-cache the old site.
- **Unchanged:** the podcast cover art (`artwork.png`) and per-episode artwork on the CDN.
- **Excluded in brainstorming:** the reel-passage epigraph ("the moment") and share-a-moment links.
