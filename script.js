// Dhun — music player
// All UI is driven from the SONGS array (songs.js) and the `state` object below.

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const el = {
    trackList: $('trackList'), emptyState: $('emptyState'), playlistMeta: $('playlistMeta'),
    tabs: document.querySelectorAll('.tab'),
    heroCover: $('heroCover'), heroTitle: $('heroTitle'), heroArtist: $('heroArtist'), heroPlay: $('heroPlay'),
    playerCover: $('playerCover'), playerTitle: $('playerTitle'), playerArtist: $('playerArtist'), playerLike: $('playerLike'),
    playBtn: $('playBtn'), prevBtn: $('prevBtn'), nextBtn: $('nextBtn'),
    shuffleBtn: $('shuffleBtn'), repeatBtn: $('repeatBtn'),
    seek: $('seek'), currentTime: $('currentTime'), totalTime: $('totalTime'),
    toast: $('toast'), shortcutsDialog: $('shortcutsDialog'),
};

// ---------- Saved settings (localStorage) ----------
const STORAGE_KEY = 'dhun:v1';

function loadSaved() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
        return {};
    }
}

const saved = loadSaved();

// ---------- State ----------
const state = {
    index: Number.isInteger(saved.index) && saved.index < SONGS.length ? saved.index : 0,
    shuffle: Boolean(saved.shuffle),
    repeat: ['off', 'all', 'one'].includes(saved.repeat) ? saved.repeat : 'off',
    liked: new Set(saved.liked || []),   // song ids
    filter: 'all',                       // 'all' | 'liked'
    order: [],                           // play order (indexes into SONGS)
    durations: [],                       // seconds, filled in as metadata loads
    isSeeking: false,
};

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            index: state.index,
            time: audio.currentTime || 0,
            shuffle: state.shuffle,
            repeat: state.repeat,
            liked: [...state.liked],
        }));
    } catch { /* storage full or disabled — not critical */ }
}

const audio = new Audio();
audio.preload = 'metadata';

// ---------- Helpers ----------
function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
}

function setRangeFill(input) {
    const max = Number(input.max) || 1;
    input.style.setProperty('--fill', `${(Number(input.value) / max) * 100}%`);
}

let toastTimer;
function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-visible'), 2200);
}

function shuffled(array) {
    const a = [...array];
    for (let i = a.length - 1; i > 0; i--) {          // Fisher–Yates
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// Play order: normal = 0..n-1, shuffle = random order starting with the current song
function buildOrder() {
    const all = SONGS.map((_, i) => i);
    state.order = state.shuffle
        ? [state.index, ...shuffled(all.filter((i) => i !== state.index))]
        : all;
}

const currentSong = () => SONGS[state.index];
const currentPos = () => state.order.indexOf(state.index);

// ---------- Rendering ----------
function renderTrackList() {
    el.trackList.innerHTML = '';
    SONGS.forEach((song, i) => {
        const li = document.createElement('li');
        li.className = 'track';
        li.dataset.index = i;
        li.innerHTML = `
            <button class="track-main" aria-label="Play ${song.title} by ${song.artist}">
                <span class="track-num">
                    <span class="num">${i + 1}</span>
                    <span class="eq" aria-hidden="true"><span></span><span></span><span></span></span>
                </span>
                <img src="${song.cover}" alt="" loading="lazy">
                <span class="track-text">
                    <span class="track-title"></span>
                    <span class="track-artist"></span>
                </span>
            </button>
            <button class="icon-btn like-btn" aria-pressed="false" aria-label="Like ${song.title}">
                <i class="fa-regular fa-heart"></i>
            </button>
            <span class="track-duration">--:--</span>`;
        // textContent (not innerHTML) so song names can never inject HTML
        li.querySelector('.track-title').textContent = song.title;
        li.querySelector('.track-artist').textContent = song.artist;
        el.trackList.appendChild(li);
    });
}

function updateLikeButton(button, liked) {
    button.setAttribute('aria-pressed', liked);
    const icon = button.querySelector('i');
    icon.classList.toggle('fa-solid', liked);
    icon.classList.toggle('fa-regular', !liked);
}

function updateLikes() {
    el.trackList.querySelectorAll('.track').forEach((li) => {
        updateLikeButton(li.querySelector('.like-btn'), state.liked.has(SONGS[li.dataset.index].id));
    });
    updateLikeButton(el.playerLike, state.liked.has(currentSong().id));
}

function applyFilter() {
    let visible = 0;
    el.trackList.querySelectorAll('.track').forEach((li) => {
        const song = SONGS[li.dataset.index];
        li.hidden = !(state.filter === 'all' || state.liked.has(song.id));
        if (!li.hidden) visible++;
    });

    el.emptyState.hidden = visible > 0;
    el.emptyState.textContent = 'No liked songs yet. Tap the ♥ next to a song to add it here.';
}

function updatePlaylistMeta() {
    const known = state.durations.filter(Number.isFinite);
    let text = `${SONGS.length} songs`;
    if (known.length === SONGS.length) {
        const minutes = Math.round(known.reduce((a, b) => a + b, 0) / 60);
        text += ` · ${minutes} min`;
    }
    el.playlistMeta.textContent = text;
}

function updateNowPlaying() {
    const song = currentSong();
    for (const img of [el.heroCover, el.playerCover]) {
        img.src = song.cover;
        img.alt = `${song.title} cover art`;
    }
    el.heroTitle.textContent = el.playerTitle.textContent = song.title;
    el.heroArtist.textContent = el.playerArtist.textContent = song.artist;

    el.trackList.querySelectorAll('.track').forEach((li) => {
        li.classList.toggle('is-active', Number(li.dataset.index) === state.index);
    });
    updateLikes();
    updateMediaSession();
}

// Called from the audio 'play' / 'pause' events, so every button stays in sync
function updatePlayState() {
    const playing = !audio.paused;
    document.body.classList.toggle('is-playing', playing);

    el.playBtn.innerHTML = `<i class="fa-solid ${playing ? 'fa-pause' : 'fa-play'}"></i>`;
    el.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    el.heroPlay.innerHTML = `<i class="fa-solid ${playing ? 'fa-pause' : 'fa-play'}"></i><span>${playing ? 'Pause' : 'Play'}</span>`;

    const song = currentSong();
    document.title = playing ? `▶ ${song.title} · ${song.artist} — Dhun` : 'Dhun — Music Player';
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
}

function updateShuffleRepeat() {
    el.shuffleBtn.setAttribute('aria-pressed', state.shuffle);
    el.repeatBtn.setAttribute('aria-pressed', state.repeat !== 'off');
    el.repeatBtn.dataset.mode = state.repeat;
    el.repeatBtn.setAttribute('aria-label', `Repeat: ${state.repeat}`);
}

// ---------- Playback ----------
function loadTrack(index, { startAt = 0 } = {}) {
    state.index = index;
    audio.src = SONGS[index].file;
    if (startAt > 0) {
        audio.addEventListener('loadedmetadata', () => { audio.currentTime = startAt; }, { once: true });
    }
    el.seek.value = 0;
    el.seek.max = 0;
    setRangeFill(el.seek);
    el.currentTime.textContent = '0:00';
    el.totalTime.textContent = formatTime(state.durations[index]);
    updateNowPlaying();
    save();
}

function play() {
    audio.play().catch((err) => {
        // AbortError just means another song was loaded before this one started — harmless
        if (err.name !== 'AbortError') showToast(`Couldn't play "${currentSong().title}"`);
    });
}

function togglePlay() {
    audio.paused ? play() : audio.pause();
}

function playIndex(index) {
    if (index === state.index && audio.src) {
        togglePlay();
        return;
    }
    loadTrack(index);
    play();
}

function next({ auto = false } = {}) {
    if (auto && state.repeat === 'one') {
        audio.currentTime = 0;
        play();
        return;
    }
    let pos = currentPos() + 1;
    if (pos >= state.order.length) {
        if (auto && state.repeat === 'off') {
            // End of playlist: go back to the start, but stay paused
            loadTrack(state.order[0]);
            return;
        }
        pos = 0;
    }
    loadTrack(state.order[pos]);
    play();
}

function previous() {
    // Like most players: if you're more than 3s in, "previous" restarts the song
    if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
    }
    const pos = (currentPos() - 1 + state.order.length) % state.order.length;
    loadTrack(state.order[pos]);
    play();
}

function seekBy(seconds) {
    if (!Number.isFinite(audio.duration)) return;
    audio.currentTime = Math.min(Math.max(audio.currentTime + seconds, 0), audio.duration);
}

function toggleShuffle() {
    state.shuffle = !state.shuffle;
    buildOrder();
    updateShuffleRepeat();
    showToast(state.shuffle ? 'Shuffle on' : 'Shuffle off');
    save();
}

function cycleRepeat() {
    const modes = ['off', 'all', 'one'];
    state.repeat = modes[(modes.indexOf(state.repeat) + 1) % modes.length];
    updateShuffleRepeat();
    showToast({ off: 'Repeat off', all: 'Repeat playlist', one: 'Repeat this song' }[state.repeat]);
    save();
}

function toggleLike(id) {
    const song = SONGS.find((s) => s.id === id);
    if (state.liked.has(id)) {
        state.liked.delete(id);
        showToast(`Removed "${song.title}" from Liked`);
    } else {
        state.liked.add(id);
        showToast(`Added "${song.title}" to Liked`);
    }
    updateLikes();
    applyFilter();
    save();
}

// Read one file's duration. Resolves with NaN on error or after a timeout,
// so one bad file can't stop the rest from loading.
function probeDuration(file, timeoutMs = 10000) {
    return new Promise((resolve) => {
        const probe = new Audio();
        probe.preload = 'metadata';
        const finish = (value) => {
            clearTimeout(timer);
            probe.removeAttribute('src');                // free the connection
            probe.load();
            resolve(value);
        };
        const timer = setTimeout(() => finish(NaN), timeoutMs);
        probe.addEventListener('loadedmetadata', () => finish(probe.duration), { once: true });
        probe.addEventListener('error', () => finish(NaN), { once: true });
        probe.src = file;
    });
}

// Load durations one at a time: browsers limit how many audio files a page
// can load at once, and loading all of them together can leave some stuck.
async function loadDurations() {
    for (const [i, song] of SONGS.entries()) {
        const duration = await probeDuration(song.file);
        if (!Number.isFinite(duration)) continue;
        state.durations[i] = duration;
        const row = el.trackList.querySelector(`.track[data-index="${i}"] .track-duration`);
        if (row) row.textContent = formatTime(duration);
        if (i === state.index) el.totalTime.textContent = formatTime(duration);
        updatePlaylistMeta();
    }
}

// Lock-screen / media keys / notification controls
function updateMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const song = currentSong();
    navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title,
        artist: song.artist,
        album: 'Dhun',
        artwork: [{ src: new URL(song.cover, location.href).href, sizes: '500x500', type: 'image/jpeg' }],
    });
}

function setupMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const handlers = {
        play: play,
        pause: () => audio.pause(),
        previoustrack: previous,
        nexttrack: () => next(),
        seekto: (d) => { audio.currentTime = d.seekTime; },
    };
    for (const [action, handler] of Object.entries(handlers)) {
        try { navigator.mediaSession.setActionHandler(action, handler); } catch { /* unsupported action */ }
    }
}

// ---------- Events ----------
audio.addEventListener('play', updatePlayState);
audio.addEventListener('pause', updatePlayState);
audio.addEventListener('ended', () => next({ auto: true }));

audio.addEventListener('loadedmetadata', () => {
    el.seek.max = audio.duration;
    el.totalTime.textContent = formatTime(audio.duration);
    state.durations[state.index] = audio.duration;
});

audio.addEventListener('timeupdate', () => {
    if (state.isSeeking) return;      // don't fight the user while they drag
    el.seek.value = audio.currentTime;
    el.currentTime.textContent = formatTime(audio.currentTime);
    setRangeFill(el.seek);
});

audio.addEventListener('error', () => {
    if (!audio.getAttribute('src')) return;
    showToast(`Couldn't load "${currentSong().title}"`);
});

// Seek bar: preview the time while dragging, jump when released
el.seek.addEventListener('input', () => {
    state.isSeeking = true;
    el.currentTime.textContent = formatTime(Number(el.seek.value));
    setRangeFill(el.seek);
});
el.seek.addEventListener('change', () => {
    audio.currentTime = Number(el.seek.value);
    state.isSeeking = false;
});

el.playBtn.addEventListener('click', togglePlay);
el.heroPlay.addEventListener('click', togglePlay);
el.nextBtn.addEventListener('click', () => next());
el.prevBtn.addEventListener('click', previous);
el.shuffleBtn.addEventListener('click', toggleShuffle);
el.repeatBtn.addEventListener('click', cycleRepeat);
el.playerLike.addEventListener('click', () => toggleLike(currentSong().id));

// One listener for the whole list (event delegation) instead of one per row
el.trackList.addEventListener('click', (e) => {
    const li = e.target.closest('.track');
    if (!li) return;
    const index = Number(li.dataset.index);
    if (e.target.closest('.like-btn')) toggleLike(SONGS[index].id);
    else if (e.target.closest('.track-main')) playIndex(index);
});

el.tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
        state.filter = tab.dataset.filter;
        el.tabs.forEach((t) => {
            const selected = t === tab;
            t.classList.toggle('is-selected', selected);
            t.setAttribute('aria-selected', selected);
        });
        applyFilter();
    });
});

document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (el.shortcutsDialog.open) return;

    // Let a focused slider handle its own arrow keys
    const onSlider = e.target.matches('input[type="range"]');

    switch (e.key) {
        case ' ':
            e.preventDefault();           // stop page scroll / button click
            togglePlay();
            break;
        case 'ArrowRight': if (!onSlider) { e.preventDefault(); seekBy(5); } break;
        case 'ArrowLeft':  if (!onSlider) { e.preventDefault(); seekBy(-5); } break;
        case 'n': case 'N': next(); break;
        case 'p': case 'P': previous(); break;
        case 's': case 'S': toggleShuffle(); break;
        case 'r': case 'R': cycleRepeat(); break;
        case 'l': case 'L': toggleLike(currentSong().id); break;
        case '?': el.shortcutsDialog.showModal(); break;
    }
});

// Space on a focused button would also "click" it on keyup — block that so
// Space only ever means play/pause
document.addEventListener('keyup', (e) => {
    if (e.key === ' ' && e.target.matches('button')) e.preventDefault();
});

window.addEventListener('pagehide', save);

// ---------- Start ----------
renderTrackList();
buildOrder();
loadTrack(state.index, { startAt: saved.time || 0 });
updateShuffleRepeat();
updatePlayState();
updatePlaylistMeta();
applyFilter();
setupMediaSession();
loadDurations();
