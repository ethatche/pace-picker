// ---------- Settings ----------

const MATCH_RANGE = 5; // How far a song's BPM can be from the chosen one.
const SLOWEST_BPM = 80;
const FASTEST_BPM = 200;
const BPM_STEP = 5;
const GET_READY_SECONDS = 5; // Silent countdown before the first work interval.
// Work intervals up to this long start with a fresh song if the current one would
// run out partway. Longer ones change song mid-interval anyway, so they skip the check.
const FRESH_SONG_LIMIT_SECONDS = 90;

// ---------- Parts of the page ----------

const settingsForm = document.querySelector("#settings");
const bpmSlider = document.querySelector("#bpm");
const bpmValue = document.querySelector("#bpm-value");
const genreSelect = document.querySelector("#genre");
const hideExplicitBox = document.querySelector("#hide-explicit");
const intervalSettings = document.querySelector("#interval-settings");
const restInput = document.querySelector("#rest-length");
const workInput = document.querySelector("#work-length");
const setsInput = document.querySelector("#set-count");
const totalTimeText = document.querySelector("#total-time");
const findButton = document.querySelector("#find");
const statusText = document.querySelector("#status");
const nearestButton = document.querySelector("#nearest");
const sessionSection = document.querySelector("#session");
const phaseText = document.querySelector("#phase");
const countdownText = document.querySelector("#countdown");
const setNumberText = document.querySelector("#set-number");
const startButton = document.querySelector("#start");
const pauseButton = document.querySelector("#pause");
const skipButton = document.querySelector("#skip");
const stopButton = document.querySelector("#stop");
const sessionControls = document.querySelector("#session-controls");
const nextSongButton = document.querySelector("#next-song");
const forwardButton = document.querySelector("#forward");
const resultsSection = document.querySelector("#results");
const resultsHeading = document.querySelector("#results-heading");
const songList = document.querySelector("#song-list");
const chartNotes = document.querySelector("#chart-notes");
const updatedText = document.querySelector("#updated");

// ---------- What the page remembers ----------

let songData = null; // Everything in songs.json.
let results = []; // The songs that fit the visitor's choices.
let currentIndex = 0; // Which of the results is chosen.

let spotifyApi = null;
let player = null;
let creatingPlayer = false;
let wantMusic = false; // Should there be sound right now?
let songReady = false; // Has Spotify finished loading the current song?
let songStarted = false; // Has the current song begun playing?
let songFinished = false;
let songTimeLeft = null; // Milliseconds left in the current song, or null if unknown.
let songPosition = 0; // Milliseconds into the current song.

// The running interval session, or null when there isn't one.
let session = null;
let wakeLock = null; // The browser's promise to keep the screen on, or null.
let songPlaying = false; // Is a song playing in Continuous Play?

// ---------- Choosing songs ----------

// Says how a song fits the pace: "direct", "half", "double", or null for no match.
// "distance" is how far off it is, which is used to put the closest songs first.
function matchSong(song, targetBpm) {
  const ways = [
    { kind: "direct", distance: Math.abs(song.bpm - targetBpm) },
    { kind: "half", distance: Math.abs(song.bpm * 2 - targetBpm) },
    { kind: "double", distance: Math.abs(song.bpm / 2 - targetBpm) },
  ];
  for (const way of ways) {
    if (way.distance <= MATCH_RANGE) {
      return way;
    }
  }
  return null;
}

function findSongs(targetBpm) {
  const matches = [];
  for (const song of songData.genres[genreSelect.value].songs) {
    if (hideExplicitBox.checked && song.explicit) {
      continue;
    }
    const match = matchSong(song, targetBpm);
    if (match !== null) {
      // "...song" copies everything in song, like {**song} in Python.
      matches.push({ ...song, kind: match.kind, distance: match.distance });
    }
  }

  // sort() wants a function that returns a negative number when a goes before b.
  matches.sort((a, b) => {
    const aIsDirect = a.kind === "direct";
    const bIsDirect = b.kind === "direct";
    if (aIsDirect !== bIsDirect) {
      return aIsDirect ? -1 : 1;
    }
    if (a.distance !== b.distance) {
      return a.distance - b.distance;
    }
    // Equally close: higher in the chart goes first. Classics have no position, so
    // they stay in the order of classics.txt.
    return (a.position ?? 1000) - (b.position ?? 1000);
  });
  return matches;
}

// Returns the closest BPM that has songs, or null if the category has none at all.
function findNearestBpm(targetBpm) {
  let nearest = null;
  for (let bpm = SLOWEST_BPM; bpm <= FASTEST_BPM; bpm += BPM_STEP) {
    const isCloser = nearest === null
      || Math.abs(bpm - targetBpm) < Math.abs(nearest - targetBpm);
    if (isCloser && findSongs(bpm).length > 0) {
      nearest = bpm;
    }
  }
  return nearest;
}

// ---------- Showing the list ----------

function describeSong(song) {
  const labels = [];
  if (song.kind === "half") labels.push("Half-time");
  if (song.kind === "double") labels.push("Double-time");
  if (song.explicit) labels.push("Explicit");
  return labels.join(" · ");
}

function makeSpan(text, className) {
  const span = document.createElement("span");
  // textContent shows text exactly as written, so a title can't act as HTML.
  span.textContent = text;
  span.className = className;
  return span;
}

// Phones only get previews here, so this offers the whole song in Spotify itself.
// On a phone with the Spotify app, the link normally opens the app.
function makeSpotifyLink(song) {
  const link = document.createElement("a");
  link.href = "https://open.spotify.com/track/" + song.spotifyId;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "Open in Spotify";
  // Screen readers can list links on their own, so say which song this one is for.
  link.setAttribute("aria-label", `Open in Spotify: ${song.title} by ${song.artist}`);
  link.addEventListener("click", pauseForSpotify);
  return link;
}

function showResults() {
  songList.replaceChildren();
  results.forEach((song, index) => {
    const button = document.createElement("button");
    button.append(
      makeSpan(song.title, "title"),
      makeSpan(song.bpm + " BPM", "bpm"),
      makeSpan(song.artist, "details"),
      makeSpan(describeSong(song), "details"),
    );
    button.addEventListener("click", () => chooseSong(index));

    const item = document.createElement("li");
    item.append(button, makeSpotifyLink(song));
    songList.append(item);
  });

  const songWord = results.length === 1 ? "song" : "songs";
  resultsHeading.textContent =
    `${genreSelect.value} for ${bpmSlider.value} BPM (${results.length} ${songWord})`;

  // Only the current hits come from a chart that changes.
  chartNotes.hidden = genreSelect.value !== "Current Hits";
  // Without a time, JavaScript reads the date as UTC, which can show the day before.
  const updated = new Date(songData.genres[genreSelect.value].updated + "T00:00");
  updatedText.textContent =
    "Charts updated " + updated.toLocaleDateString(undefined, { dateStyle: "long" });
}

function highlightCurrentSong() {
  const buttons = songList.querySelectorAll("button");
  buttons.forEach((button, index) => {
    button.setAttribute("aria-current", index === currentIndex);
  });
}

// ---------- Playing music ----------

// Every change of song goes through here. It makes no sound by itself: the
// "ready" message from Spotify starts the music, if music is wanted.
function loadCurrentSong() {
  highlightCurrentSong();
  songReady = false;
  songStarted = false;
  songTimeLeft = null;
  songPosition = 0;
  const uri = "spotify:track:" + results[currentIndex].spotifyId;

  if (player !== null) {
    player.loadEntity(uri);
  } else if (!creatingPlayer) {
    createPlayer(uri);
  }
}

function createPlayer(firstUri) {
  creatingPlayer = true;
  const options = { uri: firstUri, width: "100%", height: 152 };

  spotifyApi.createController(document.querySelector("#player"), options, (newPlayer) => {
    player = newPlayer;

    // Spotify sends "ready" each time a song finishes loading, not just the first time.
    player.addListener("ready", () => {
      songReady = true;
      songFinished = false;
      if (wantMusic) {
        startMusic();
      }
    });
    player.addListener("playback_update", handlePlaybackUpdate);

    // The visitor may have chosen another song while the player was being made.
    const wantedUri = "spotify:track:" + results[currentIndex].spotifyId;
    if (wantedUri !== firstUri) {
      player.loadEntity(wantedUri);
    }
  });
}

function startMusic() {
  wantMusic = true;
  if (!songReady) {
    return; // The "ready" message will start it.
  }
  if (songStarted) {
    player.resume(); // Carry on from where it was paused.
  } else {
    songStarted = true;
    player.play();
  }
}

function stopMusic() {
  wantMusic = false;
  if (player !== null) {
    player.pause();
  }
}

// Stops this page playing over the song that was just opened in Spotify.
function pauseForSpotify() {
  if (session !== null) {
    if (session.timeLeftWhenPaused === null) {
      togglePause();
    }
  } else if (player !== null) {
    // Not stopMusic: if the visitor presses play again, songs should still follow on.
    player.pause();
  }
}

function handlePlaybackUpdate(event) {
  const { position, duration, isPaused } = event.data;
  if (duration > 0) {
    songTimeLeft = duration - position; // Spotify gives both in milliseconds.
    songPosition = position;
  }

  // Rests are silent, even if something starts the player during one.
  if (session !== null && !wantMusic && !isPaused && position < duration) {
    player.pause();
  }

  if (!isIntervalMode()) {
    updateSongPlaying(position, duration, isPaused);
  }

  // Spotify has no "song finished" message, but the position reaches the length.
  // It can say so twice, so songFinished makes sure we only move on once.
  if (duration > 0 && position >= duration && !songFinished) {
    songFinished = true;
    // "%" gives the remainder, as in Python, so the last song leads to the first.
    currentIndex = (currentIndex + 1) % results.length;
    loadCurrentSong();
  }
}

function chooseSong(index) {
  currentIndex = index;
  if (!isIntervalMode()) {
    wantMusic = true;
  }
  // In a rest, the song loads silently and waits for the next work interval.
  loadCurrentSong();
}

// Moves on to the next song in the list. During work it plays straight away.
// During a rest or the countdown it waits, silently, for the next work interval.
function nextSong() {
  chooseSong((currentIndex + 1) % results.length);
}

const FORWARD_SECONDS = 10;

// Jumps 10 seconds ahead. Near the end of a song, it moves to the next song instead.
function skipForward() {
  if (!songStarted) {
    return; // Spotify can't jump ahead in a song that hasn't started.
  }
  if (songTimeLeft !== null && songTimeLeft <= FORWARD_SECONDS * 1000) {
    nextSong();
    return;
  }
  // Spotify's seek takes seconds, not milliseconds.
  player.seek(Math.floor(songPosition / 1000) + FORWARD_SECONDS);
}

// ---------- Interval training ----------

function isIntervalMode() {
  return settingsForm.elements.mode.value === "interval";
}

function showTotalTime() {
  const sets = Number(setsInput.value);
  // The workout ends after the last work interval, so there's one rest fewer than sets.
  const totalSeconds = GET_READY_SECONDS
    + sets * Number(workInput.value)
    + (sets - 1) * Number(restInput.value);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  totalTimeText.textContent = `Total time: ${minutes} min ${seconds} sec`;
}

function startSession() {
  // Shows the browser's own message if a number is missing or out of range.
  if (!settingsForm.reportValidity()) {
    return;
  }
  session = {
    restLength: Number(restInput.value) * 1000, // Milliseconds, like Date.now().
    workLength: Number(workInput.value) * 1000,
    totalSets: Number(setsInput.value),
    setNumber: 1,
    phase: "ready", // Then "work" and "rest" in turn.
    phaseEndsAt: Date.now() + GET_READY_SECONDS * 1000,
    timeLeftWhenPaused: null, // A number only while paused.
    timer: setInterval(updateSession, 200), // Run updateSession 5 times a second.
  };
  intervalSettings.disabled = true;
  stopMusic();
  prepareSound(); // Allowed now, because the visitor just pressed Start.
  bookBeepsBeforeWork();
  keepScreenOn();
  showSession();
}

// Moves to the interval that comes next, beginning at the given time.
// Returns false if there isn't one, because the workout is over.
// A set is work, then rest. The last set has no rest: the workout ends instead.
function moveToNextInterval(startTime) {
  if (session.phase === "work") {
    if (session.setNumber === session.totalSets) {
      return false;
    }
    session.phase = "rest";
    session.phaseEndsAt = startTime + session.restLength;
    return true;
  }
  // After the countdown, or after a rest, comes work.
  if (session.phase === "rest") {
    session.setNumber += 1;
  }
  session.phase = "work";
  session.phaseEndsAt = startTime + session.workLength;
  return true;
}

// Runs as each work interval begins. If the song would end before the interval
// does, the next song starts from its beginning instead. A song that hasn't
// started yet is kept, so the first song, and any song the visitor picked during
// a rest, are never skipped.
function startFreshSongIfTooShort() {
  if (session.workLength > FRESH_SONG_LIMIT_SECONDS * 1000) {
    return;
  }
  if (!songStarted || songTimeLeft === null) {
    return;
  }
  if (songTimeLeft < session.workLength) {
    currentIndex = (currentIndex + 1) % results.length;
    loadCurrentSong(); // Silent until startMusic asks for it.
  }
}

// Music during work. Silence, then three beeps before work, at other times.
function matchSoundToPhase() {
  if (session.phase === "work") {
    startMusic();
  } else {
    stopMusic();
  }
  bookBeepsBeforeWork();
}

// Works from the clock instead of counting ticks, because browsers slow down
// timers in tabs that aren't being looked at.
function updateSession() {
  const phaseBefore = session.phase;

  // "while" rather than "if": after a long freeze, several intervals may be over.
  while (Date.now() >= session.phaseEndsAt) {
    // Starting from the planned end, not from now, stops small delays adding up.
    if (!moveToNextInterval(session.phaseEndsAt)) {
      endSession("Workout complete");
      return;
    }
  }

  if (session.phase !== phaseBefore) {
    if (session.phase === "work") {
      startFreshSongIfTooShort();
    }
    matchSoundToPhase();
  }
  showSession();
}

function skipInterval() {
  if (!moveToNextInterval(Date.now())) {
    endSession("Workout complete");
    return;
  }
  // Checked even while paused, so the right song is waiting when work resumes.
  if (session.phase === "work") {
    startFreshSongIfTooShort();
  }
  if (session.timeLeftWhenPaused === null) {
    matchSoundToPhase();
  } else {
    // Still paused, so wait at the start of the new interval until Resume.
    session.timeLeftWhenPaused = session.phaseEndsAt - Date.now();
  }
  showSession();
}

function togglePause() {
  if (session.timeLeftWhenPaused === null) {
    clearInterval(session.timer);
    session.timeLeftWhenPaused = session.phaseEndsAt - Date.now();
    stopMusic();
    cancelBeeps();
    letScreenSleep();
  } else {
    session.phaseEndsAt = Date.now() + session.timeLeftWhenPaused;
    session.timeLeftWhenPaused = null;
    session.timer = setInterval(updateSession, 200);
    prepareSound();
    matchSoundToPhase();
    keepScreenOn();
  }
  showSession();
}

function endSession(message) {
  if (session !== null) {
    clearInterval(session.timer);
    session = null;
    stopMusic();
    cancelBeeps();
  }
  letScreenSleep();
  intervalSettings.disabled = !isIntervalMode();
  showSession();
  setText(phaseText, message);
}

// Only touches the page when the words change. Otherwise screen readers could
// read the same thing out again several times a second.
function setText(element, text) {
  if (element.textContent !== text) {
    element.textContent = text;
  }
}

function showSession() {
  const running = session !== null;
  startButton.hidden = running;
  sessionControls.hidden = !running;

  if (!running) {
    sessionSection.dataset.phase = "";
    setText(countdownText, "");
    setText(setNumberText, "");
    return;
  }

  const paused = session.timeLeftWhenPaused !== null;
  const timeLeft = paused ? session.timeLeftWhenPaused : session.phaseEndsAt - Date.now();
  // Like a Python dictionary: looks up the words to show for each phase.
  const phaseNames = { ready: "Get ready", work: "Work", rest: "Rest" };
  const phaseName = phaseNames[session.phase];

  sessionSection.dataset.phase = session.phase;
  setText(phaseText, paused ? phaseName + " (paused)" : phaseName);
  setText(countdownText, String(Math.ceil(timeLeft / 1000)));
  setText(setNumberText, `Set ${session.setNumber} of ${session.totalSets}`);
  setText(pauseButton, paused ? "Resume" : "Pause");

  // Say where Skip leads, so nobody ends the workout by surprise.
  const isLastInterval = session.phase === "work" && session.setNumber === session.totalSets;
  const nextName = session.phase === "work" ? "rest" : "work";
  setText(skipButton, isLastInterval ? "Skip to finish" : "Skip to " + nextName);
  // Only a song that has started can jump ahead.
  forwardButton.disabled = !songStarted;
}

// ---------- Beeps before work ----------
// The Web Audio API, built into browsers, makes sounds from code, so there are no
// sound files to load. Its clock is precise, so the three beeps are booked in
// advance at the start of each countdown or rest, instead of waiting for the
// timer, which only checks 5 times a second.

let audio = null; // The browser's sound engine, created on the first Start.
let bookedBeeps = []; // Beeps waiting to play, so they can be cancelled.

// Browsers only allow sound after a click, so Start and Resume call this.
function prepareSound() {
  if (audio === null) {
    audio = new AudioContext();
  }
  audio.resume();
}

// "time" is in seconds on the audio clock (audio.currentTime is "now").
function beepAt(time) {
  const tone = audio.createOscillator(); // Makes a steady note.
  const volume = audio.createGain(); // Controls how loud it is.
  tone.frequency.value = 880; // A high A: clear without being shrill.
  // A quick fade-out stops the beep ending with a click.
  volume.gain.setValueAtTime(0.4, time);
  volume.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
  tone.connect(volume).connect(audio.destination);
  tone.start(time);
  tone.stop(time + 0.15);
  bookedBeeps.push(tone);
}

// Books beeps at 3, 2 and 1 seconds before work starts. Does nothing during work.
function bookBeepsBeforeWork() {
  cancelBeeps();
  if (audio === null || session.phase === "work") {
    return;
  }
  const secondsLeft = (session.phaseEndsAt - Date.now()) / 1000;
  for (const secondsBefore of [3, 2, 1]) {
    const wait = secondsLeft - secondsBefore;
    // Skips any beep whose moment has passed, such as after resuming late in a rest.
    if (wait >= 0) {
      beepAt(audio.currentTime + wait);
    }
  }
}

function cancelBeeps() {
  // Disconnecting silences a beep, whether it has played yet or not.
  for (const tone of bookedBeeps) {
    tone.disconnect();
  }
  bookedBeeps = [];
}

// ---------- Keeping the screen on ----------

// Phones often hold back pages while the screen is off, which can stop the next
// song or interval from starting.
function shouldKeepScreenOn() {
  if (session !== null) {
    return session.timeLeftWhenPaused === null;
  }
  return !isIntervalMode() && songPlaying;
}

// Keeps the screen on while Continuous Play has a song playing.
function updateSongPlaying(position, duration, isPaused) {
  if (!isPaused && !songPlaying) {
    songPlaying = true;
    keepScreenOn();
  }
  // Spotify also says "paused" between songs, at the very start or end. Only a
  // pause partway through means the visitor stopped the music.
  if (isPaused && songPlaying && position > 0 && position < duration) {
    letScreenSleep();
  }
}

// "async" and "await" let the page carry on while the browser answers a request.
async function keepScreenOn() {
  try {
    const lock = await navigator.wakeLock.request("screen");
    // Things may have changed while we waited for the answer.
    if (!shouldKeepScreenOn() || (wakeLock !== null && !wakeLock.released)) {
      lock.release();
    } else {
      wakeLock = lock;
    }
  } catch (error) {
    // Some browsers can't do this, or refuse on low battery. The music still works.
    console.log("Couldn't keep the screen on:", error);
  }
}

function letScreenSleep() {
  songPlaying = false; // The next "playing" update asks for the screen again.
  if (wakeLock !== null) {
    wakeLock.release();
    wakeLock = null;
  }
}

// Browsers cancel the request when the page is hidden, so ask again on return.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && shouldKeepScreenOn()) {
    keepScreenOn();
  }
});

// ---------- Responding to the visitor ----------

function findAndPlay() {
  endSession("Ready");
  const targetBpm = Number(bpmSlider.value);
  results = findSongs(targetBpm);
  currentIndex = 0;

  const found = results.length > 0;
  resultsSection.hidden = !found;
  sessionSection.hidden = !found || !isIntervalMode();
  nearestButton.hidden = true;

  if (!found) {
    stopMusic();
    statusText.textContent = `No ${genreSelect.value} fit ${targetBpm} BPM.`;
    const nearestBpm = findNearestBpm(targetBpm);
    if (nearestBpm !== null) {
      nearestButton.textContent = `Try ${nearestBpm} BPM`;
      nearestButton.dataset.bpm = nearestBpm;
      nearestButton.hidden = false;
    }
    return;
  }

  showResults();
  if (isIntervalMode()) {
    stopMusic();
    statusText.textContent = "Press Start when you're ready. The music starts after a 5-second countdown.";
  } else {
    wantMusic = true;
    statusText.textContent = "Here are your songs. If the music doesn't start, press play.";
  }
  loadCurrentSong();
}

settingsForm.addEventListener("submit", (event) => {
  // Submitting a form normally reloads the page, which would lose everything.
  event.preventDefault();
  findAndPlay();
});

bpmSlider.addEventListener("input", () => {
  bpmValue.textContent = bpmSlider.value;
});

nearestButton.addEventListener("click", () => {
  bpmSlider.value = nearestButton.dataset.bpm;
  bpmValue.textContent = bpmSlider.value;
  findAndPlay();
});

// Switching mode ends whatever is happening, so the two modes can't overlap.
for (const radio of settingsForm.elements.mode) {
  radio.addEventListener("change", () => {
    stopMusic();
    endSession("Ready");
    intervalSettings.hidden = !isIntervalMode();
    sessionSection.hidden = true;
    resultsSection.hidden = true;
    nearestButton.hidden = true;
    statusText.textContent = "Press Find songs to begin.";
  });
}

intervalSettings.addEventListener("input", showTotalTime);
startButton.addEventListener("click", startSession);
pauseButton.addEventListener("click", togglePause);
skipButton.addEventListener("click", skipInterval);
nextSongButton.addEventListener("click", nextSong);
forwardButton.addEventListener("click", skipForward);
stopButton.addEventListener("click", () => endSession("Workout finished"));

// ---------- Getting ready ----------

// Songs and Spotify's script arrive separately, in either order.
function enableWhenReady() {
  if (songData !== null && spotifyApi !== null) {
    findButton.disabled = false;
    statusText.textContent = "Choose your pace, then press Find songs.";
  }
}

async function loadSongs() {
  try {
    // fetch downloads a file, like urlopen in Python.
    const response = await fetch("songs.json");
    if (!response.ok) {
      throw new Error("songs.json gave error " + response.status);
    }
    const data = await response.json();
    for (const genre of Object.keys(data.genres)) {
      genreSelect.add(new Option(genre));
    }
    songData = data;
    enableWhenReady();
  } catch (error) {
    console.error(error);
    statusText.textContent = "The song list couldn't load. Please refresh the page.";
  }
}

// Spotify's script looks for a function with exactly this name and calls it when ready.
window.onSpotifyIframeApiReady = (api) => {
  spotifyApi = api;
  enableWhenReady();
};

// Called from index.html if Spotify's script can't be downloaded.
function showSpotifyError() {
  statusText.textContent =
    "Spotify's player couldn't load. Check your connection or ad blocker, then refresh.";
}

showTotalTime();
loadSongs();
