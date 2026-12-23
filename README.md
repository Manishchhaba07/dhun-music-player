<div align="center">

<img src="logo.svg" alt="Dhun logo" width="80">

# Dhun — Music Player

A responsive web music player built with **vanilla HTML, CSS and JavaScript**: no frameworks, no libraries for the logic, and no build step.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)

### [▶ Live demo](https://manishchhaba07.github.io/dhun-music-player/)

</div>

---

## Screenshots

<p align="center">
  <img src="screenshots/desktop.jpg" alt="Dhun on desktop" width="72%">
  &nbsp;
  <img src="screenshots/mobile.jpg" alt="Dhun on mobile" width="22%">
</p>

## Features

| Feature | Details |
|---|---|
| 🎵 **Playback controls** | Play/pause, next/previous, and a seek bar with the current and total time |
| 🔀 **Shuffle** | Random play order using the Fisher–Yates algorithm, starting from the current song |
| 🔁 **Repeat** | Cycles through off → whole playlist → one song |
| ❤️ **Liked songs** | Like any song and filter the list to show only liked songs |
| 💾 **Remembers you** | Liked songs, shuffle/repeat, and the last song and position are saved in `localStorage` |
| ⏱️ **Real durations** | Each song's length is read from its audio file, along with the playlist's total time |
| ⌨️ **Keyboard shortcuts** | Control the whole player without a mouse (see below) |
| 📱 **Media Session API** | Play, pause and skip from the lock screen, notifications or keyboard media keys |
| 📐 **Responsive** | Layouts for desktop, tablet and phone |
| ♿ **Accessible** | Real `<button>` elements, ARIA labels and states, visible focus outlines |

### Keyboard shortcuts

| Key | Action |
|---|---|
| <kbd>Space</kbd> | Play / pause |
| <kbd>N</kbd> / <kbd>P</kbd> | Next / previous song |
| <kbd>→</kbd> / <kbd>←</kbd> | Forward / back 5 seconds |
| <kbd>S</kbd> | Shuffle on / off |
| <kbd>R</kbd> | Change repeat mode |
| <kbd>L</kbd> | Like / unlike the current song |
| <kbd>?</kbd> | Show the shortcuts in the app |

## How it works

```
songs.js ──► SONGS array ──► renderTrackList() ──► the song list on the page
                                     │
user clicks / keys ──► state object ─┴──► <audio> element
                                              │
               play / pause / timeupdate / ended events
                                              │
                                              ▼
                          UI updates (icons, seek bar, title)
```

- **The playlist is data.** `songs.js` holds one array of songs, and the page builds the list from it. Adding a song is a one-line change, with no HTML to edit.
- **One `state` object** keeps track of the current song, play order, shuffle/repeat mode and liked songs.
- **The audio element is the source of truth.** The play/pause icons change only when the `<audio>` element fires its `play` and `pause` events, so the buttons can never show the wrong state.
- **Event delegation.** One click listener on the list handles every song's play and like buttons, instead of one listener per button.

## What I learned

- Using the **HTML5 Audio API**: `play()`, `pause()`, `currentTime`, `duration`, and the `loadedmetadata`, `timeupdate` and `ended` events
- **Building the page from data** with JavaScript instead of writing repeated HTML
- Keeping the UI in sync with **one source of truth**
- **Fisher–Yates shuffle** for a fair random play order
- Saving user data with **`localStorage`**
- Making a layout **responsive** with CSS Grid, Flexbox and media queries
- Theming with **CSS custom properties** (variables)
- **Accessibility** basics: ARIA attributes, keyboard support and focus styles
- Avoiding **XSS** by inserting text with `textContent` instead of `innerHTML`

### Challenges I solved

- **The seek bar jumped while dragging.** The `timeupdate` event kept moving it back to the current time. I added an `isSeeking` flag so the bar ignores updates until you let go.
- **Hidden songs still showed in the Liked filter.** The CSS `display: flex` on each row overrode the `hidden` attribute. One global rule, `[hidden] { display: none !important; }`, fixed it.
- **Space bar did two things at once.** When a button had focus, Space both clicked it and toggled play/pause. I made Space always mean play/pause.
- **Some song durations never appeared on the live site.** The app loaded all 10 files' metadata at once, but browsers limit how many audio files a page can load at the same time, so some requests got stuck. Loading them one after another, with a timeout, fixed it.
- **Moving to the next song reliably.** Using the `ended` event instead of checking whether the progress reached 100%.

## Project structure

```
├── index.html      page layout
├── style.css       theme, layout and responsive styles
├── songs.js        playlist data
├── script.js       player logic
├── logo.svg        app logo
├── songs/          audio files
├── covers/         cover art
└── screenshots/    images for this README
```

## Run locally

```bash
git clone https://github.com/Manishchhaba07/dhun-music-player.git
cd dhun-music-player
npx serve .
```

Then open the address it prints. You can also open `index.html` directly in a browser.

> **Note:** Seeking within a song needs a server that supports HTTP range requests, such as `npx serve`, GitHub Pages or Netlify. Python's `http.server` doesn't support them, so the seek bar won't work there.

## Adding a song

1. Put the `.mp3` file in `songs/` and its cover image in `covers/`.
2. Add one line to `songs.js`:

```js
{ id: 11, title: "My Song", artist: "Some Artist", file: "songs/11.mp3", cover: "covers/cover11.jpg" },
```

## Future improvements

- Load songs from a public music API, such as Jamendo, with loading and error states
- Create and save your own playlists
- Search and sort the song list
- An audio visualizer using the Web Audio API
- Make it an installable PWA that works offline

## Disclaimer

This is a student project made for learning purposes only. All songs and cover art belong to their respective artists and labels. No copyright infringement is intended, and nothing here is used commercially.

## Author

[@Manishchhaba07](https://github.com/Manishchhaba07)
