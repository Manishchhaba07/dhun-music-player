# Dhun — Music Player

A responsive web music player built with **vanilla HTML, CSS and JavaScript**: no frameworks and no build step.

**Live demo:** _add your GitHub Pages / Netlify link here_

![Screenshot](screenshot.png) <!-- add a screenshot named screenshot.png -->

## Features

- **Data-driven playlist.** The whole song list is generated from one array in `songs.js`, so adding a song is a one-line change.
- **Real durations.** Each song's length is read from its audio metadata, along with the playlist's total running time.
- **Full playback controls:** play/pause, next/previous, and a seek bar with live time.
- **Shuffle** (Fisher–Yates) and **repeat**, which cycles through off → whole playlist → one song.
- **Liked songs** filter.
- **Remembers you.** Liked songs, shuffle/repeat, and the last song and position are saved in `localStorage`.
- **Keyboard shortcuts.** Press `?` in the app to see them: Space, ←/→, N, P, S, R, L.
- **Media Session API.** Lock-screen, notification and hardware media-key controls work.
- **Responsive** layout for desktop, tablet and phone.
- **Accessible.** Real `<button>`s, ARIA labels and states, visible focus rings, and announcements for screen readers.

## What I learned / technical notes

- **A single source of truth.** Playback state lives in one `state` object. The play/pause icons update only from the `<audio>` element's `play`/`pause` events, so no button can get out of sync.
- **Event delegation.** One click listener on the list handles every row's play and like buttons.
- **Using the `ended` event** to move to the next song, instead of polling the progress bar.
- **Safe rendering.** Song names are inserted with `textContent`, never `innerHTML`.
- **Seeking.** While you drag the seek bar, the `timeupdate` handler pauses its updates so it doesn't jump around.

## Project structure

```
index.html   page structure
style.css    theme (CSS variables), layout, responsive breakpoints
songs.js     the playlist data
script.js    player logic
songs/       audio files
covers/      cover art
logo.svg     app logo
```

## Run locally

Open `index.html` in a browser. Or, for a local server:

```bash
npx serve .
```

## Adding songs

Put the `.mp3` in `songs/` and the cover image in `covers/`. Then add an entry to `songs.js`:

```js
{ id: 11, title: "My Song", artist: "Some Artist", file: "songs/11.mp3", cover: "covers/cover11.jpg" },
```

## Music & licensing

Before deploying publicly, **replace the audio and cover art with royalty-free tracks**, for example from [Pixabay Music](https://pixabay.com/music/), [Free Music Archive](https://freemusicarchive.org/) or [NCS](https://ncs.io/). Then credit the artists here.

## Ideas for next steps

- Load songs from a public API, such as Jamendo, with loading and error states
- Multiple playlists, plus creating your own
- An audio visualizer using the Web Audio API
- Installable PWA with offline playback
