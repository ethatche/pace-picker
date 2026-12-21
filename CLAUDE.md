# Pace Picker

A website, meant for the general public, for people exercising. Visitors choose a BPM and a category, and it plays chart hits and classics that fit. Plain HTML, CSS and JavaScript, with no framework or build step. `GLOSSARY.md` defines the project's terms.

It replaced an earlier Mood Picker, kept at the Git tag `mood-picker`.

If `HANDOFF.md` exists, read it first: it says what was in progress.

## Running it
- Site: `py -m http.server 8124 --bind 127.0.0.1` in this folder, then http://localhost:8124/. `.claude/launch.json` has the same server as `pace-picker`. Opening `index.html` directly doesn't work, because the page has to fetch `songs.json`.
- Song data: `py update_songs.py` rebuilds `songs.json`. Run only one copy at a time, and don't call ReccoBeats by other means meanwhile: two at once hit its rate limit. A first run takes most of an hour. Later runs reuse songs already in `songs.json`.
- Git Bash doesn't find `py`. Use PowerShell, or `$LOCALAPPDATA/Programs/Python/Python313/python.exe`.

## What was decided
- BPM slider: 80 to 200, steps of 5, starting at 180. Categories: Current Hits (the default), Pop Classics, Dance Classics, Rock Classics, Country Classics, Hip-Hop/Rap Classics.
- Direct matches first (within 5 BPM, closest first), then labelled half-time and double-time matches.
- Songs with no known BPM are left out. Holiday songs stay in. Explicit songs are included and marked, with a checkbox to hide them.
- Current Hits is Apple's top 100 across all genres, then the recent songs from seven genre charts (Pop, Dance, Rock, Country, Hip-Hop/Rap, Alternative, R&B/Soul). Recent means released in the last three years, because old songs still sell well enough to chart. Apple lists at most 100 songs per chart. Each classics category is one genre from the hand-picked `classics.txt`. The two kinds aren't mixed, though a song can be in both. `songs.json` still calls its categories "genres".
- If nothing matches, say so and offer the nearest BPM that has songs.
- The list sits beside the player, or below it on phones.
- **Themes:** eight, picked from a menu by the title and remembered per device (`theme.js`). The default is Midnight equalizer. The others are Night track, Purple equalizer, Heartbeat, Stadium lights, Deep sound waves, Sunrise run and Fresh mint. "Pace" takes the theme's accent colour. Each theme is a block of colour variables in `style.css`. Text must reach the usual contrast standard (4.5:1, or 3:1 for the big title) in every theme.
- **Continuous Play:** the first result plays after Find songs is pressed, then each next one. The list repeats from the top.
- **Interval Training:** a silent 5-second Get-Ready Countdown, then sets of work followed by rest. The last set has no rest: the workout ends after the final work interval. The page opens in this mode. Defaults: 240 s rest, 60 s work, 6 sets. Limits: 10 to 600 s in steps of 5, 1 to 50 sets. Rests and the countdown are silent apart from three short beeps, 3, 2 and 1 seconds before work. They come from the browser's Web Audio API and are booked in advance on its clock, so they stay exactly a second apart. A song resumes where it stopped. But as each work interval of 90 seconds or less begins, a song with less time left than the interval is replaced by the next one, from its start. A song that hasn't started yet, including one the visitor picked during a rest, is never replaced. Clicking a song during rest or the countdown lines it up for the next work interval. Buttons: Start, then, while a session runs, two labelled rows. Workout: a large Pause and Skip ("Skip to rest" and so on). Music: "Next song" (plays at once during work, lines up silently during rest) and "+10 s" (moves to the next song if less than 10 seconds are left; disabled until the song has started). "End workout" is a quiet link in the panel's top-left corner, away from the other buttons, so it isn't pressed by mistake. The page asks the device to keep its screen on while a session runs.
- **Full songs on phones:** each song has an "Open in Spotify" link, which pauses the music here, and pauses a running session. The tip under the player depends on the device: computers get login and Safari advice, Android gets directions for Chrome's "Desktop site" option, iPhones get the link, and a phone with Desktop site on gets login advice.
- **Device guess (`device.js`):** a phone with Desktop site on claims to be a computer, but has touch as its main input and a screen under 600 pixels wide. `style.css` then enlarges the page to normal phone size and stacks the player and list. It's a guess, so use it only for wording and layout.
- **Screen:** the page also asks to keep the screen on while Continuous Play has a song playing, but not once the visitor pauses it.
- If a category's update fails, keep its last good list. The page shows "Charts updated" and Apple's credit only for Current Hits.
- **Hosting:** live at https://pacepicker.com, served by GitHub Pages from the public repository https://github.com/ethatche/pace-picker (`main` only). GitHub Actions runs `update_songs.py` daily (`.github/workflows/update-songs.yml`). The domain is registered at Squarespace, whose DNS points to GitHub: four A records, a `www` CNAME to `ethatche.github.io`, and GitHub's domain-verification TXT record. Keep the `v=spf1 -all` TXT record. The `CNAME` file in the repository holds the domain: don't delete it.

## Data sources
- **Charts: Apple's free feed** (no key). Without `explicit=true` it drops explicit songs. It ranks purchases, not streams. No terms cover the feed itself. Apple's website terms forbid republishing its content without written consent. Its Search API terms allow promotional use only, beside a "buy on iTunes" badge. Using it on a public site is therefore unconfirmed.
- **BPM and Spotify links: ReccoBeats** (free, no key, commercial use allowed). Title searches return at most 200 songs, so the program also filters by artist. That filter misses some artists, such as Sia and RAYE, so it falls back to title alone. Titles and artists under 3 characters are rejected. It lacks many 2026 releases. Its BPMs are sometimes half or double another source's.
- **Ruled out:** Spotify for BPM (closed to new apps since November 2024), Deezer (needs approval, bars revenue, restricts how content is used), and Spotify login (a new app allows only its owner plus five added users).

## Spotify's rules
- Don't restyle, alter or cover the player.
- Don't make it a game or trivia quiz without Spotify's approval.
- Check the current terms before adding ads, charging money or adding AI features: https://developer.spotify.com/documentation/embeds/terms and https://developer.spotify.com/policy

## What testing showed
- Logged-out visitors get previews of about 30 seconds. Always show a tip about previews, because the page can't tell who is logged in.
- Spotify's player forces previews on phones and in Safari, even when logged in. It decides from the browser's user agent (read from its code, 21 December 2026; Spotify doesn't document it). Chrome's "Desktop site" option gave the owner full songs on a Google Pixel. Desktop mode is untested on iPhones, so the note doesn't suggest it there.
- On the Pixel (21 December 2026), all of these work: autoplay, song changes, resuming after a rest, beep volume, the screen staying on in Continuous Play, Desktop site mode (recognised, enlarged, full songs), "Open in Spotify" opening the app, and the "Next song" and "+10 s" buttons. Music carries on with the screen off.
- Some browsers block autoplay. Keep the "If the music doesn't start, press play" message.
- The player sends "ready" after every song loads, so `play()` is called only once a song is ready.
- Spotify documents no "song finished" event, but `playback_update` reveals it: `position` reaches `duration` while `isPaused` is still false. Full songs then send a second update, paused at 0, so move on only once per song.
- Pausing, then resuming from a timer 15 seconds later, works without a click on desktop.
