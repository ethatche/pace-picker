# Handoff, 21 December 2026

Temporary. Delete this file, and the line about it in `CLAUDE.md`, once the steps below are done. `CLAUDE.md` has the decisions, the technical findings and how the site is hosted.

## State
**Pace Picker is live at https://pacepicker.com.** Everything is committed and pushed, and nothing is in progress. The owner tested the live site on a Google Pixel, and everything worked.

Done on 21 December:
- **Categories:** Current Hits and five classics lists (Pop, Dance, Rock, Country, Hip-Hop/Rap) replaced the five genres. Current Hits is Apple's all-genre top 100 plus songs from the last three years in seven of Apple's genre charts.
- **More songs:** `classics.txt` grew from 281 to 659 songs, aimed at BPMs with few options. Every BPM from 80 to 200 now has at least 5 matches in every category.
- **Defaults:** Current Hits, 180 BPM, Interval Training, 240 s rest, 60 s work, 6 sets.
- **Phones:** `device.js` guesses the device. With Chrome's "Desktop site" on, a phone gets full songs, and the page is enlarged to normal phone size. The tip under the player suits the device. Each song has an "Open in Spotify" link.
- **Screen:** it also stays on during Continuous Play.
- **Workout controls:** two labelled rows under the countdown. Workout has Pause and Skip, and Music has "Next song" and "+10 s". "End workout" is a quiet link in the panel's top-left corner, so it isn't pressed by mistake. The owner asked for a less busy screen, so keep this area simple.

| Category | Songs | Marked explicit | Matches at 180 | Fewest matches at any BPM |
|---|---|---|---|---|
| Current Hits | 149 | 24 | 10 | 9 |
| Pop Classics | 127 | 11 | 9 | 9 |
| Dance Classics | 145 | 10 | 7 | 5 (at 160) |
| Rock Classics | 124 | 15 | 13 | 5 (at 200) |
| Country Classics | 131 | 1 | 9 | 5 (at 200) |
| Hip-Hop/Rap Classics | 132 | 83 | 7 (2 clean) | 7 |

Matches count half-time and double-time songs. Current Hits changes daily.

## Next steps
1. **Check the first daily update with the longer Current Hits list.** The next run is 22 December. It looks up about 370 chart songs, so expect about 30 minutes, within the 90-minute limit. Check https://github.com/ethatche/pace-picker/actions. A failed run emails the owner.
2. **Apple's answer about the chart feed.** The owner emailed Apple, asking it to confirm that a free, non-commercial site may use the iTunes charts and explicit labels. There was no reply by 21 December. Ask whether one has come.
   - Meanwhile the site uses Apple's feed with a credit. Apple's partner tools page says "You can add these feeds to your website", but its general website terms ask for written consent.
   - If Apple says no, switch to a hand-picked list of current hits, kept like `classics.txt`. The explicit labels would then need another source.
   - Already ruled out: Billboard (bans scraping), Last.fm (needs a paid Pro account, personal projects only, no permanent copies), Spotify (charts need a partner contract, and editorial playlists have been closed to new apps since November 2024), and ListenBrainz (no genres, and a narrow audience).
3. **Review `classics.txt`.** The owner hasn't reviewed it. Most of its songs were picked by Claude from memory, to fill BPM gaps. The daily update picks up edits, or run `py update_songs.py` and push.
4. **Untested:** iPhones (including whether the silent switch mutes the beeps) and a Spotify Free account. Only the owner can arrange these.

## Weak spots in the song data
- **Current Hits is full of holiday songs in December.** About 220 of its 369 chart songs weren't on ReccoBeats on 21 December. The daily update retries them, which takes about 15 minutes.
- **Thinnest spots:** Dance Classics at 155 to 165 and 185 to 190, and Rock and Country Classics at 200.
- **Clean hip-hop is scarce at fast paces:** 2 clean matches at 180.
- **Marked explicit only because Apple gave no rating:** Bangarang, Now You're Gone, Taki Taki, How Much Is the Fish?, One (Always Hardcore), Nessaja, FRIENDS, When It Rains It Pours, Better Off Alone, Walk This Way and It's Tricky (both Run-D.M.C.), and American Idiot. To recheck one, remove its entry from `songs.json` and rerun.
- **Gonna Make You Sweat** was set to clean by hand: Apple spells the artist "C+C", but ReccoBeats only finds "C&C". The program reuses saved labels, so the fix lasts.

## Useful to know
- **Never push the local branch `full-history` or the tag `mood-picker`.** They hold the old history, which mentions the owner's first name. They weren't in this computer's copy on 21 December, so they may only exist on the computer used before. Don't delete that copy.
- **Pull before pushing.** The daily workflow commits `songs.json` to GitHub, so run `git pull --rebase` first.
- **Ask the owner before pushing.** A push to `main` updates the live site within about a minute.
- **A rebuild of `songs.json` must run alone.** Two runs at once hit ReccoBeats' rate limit. Looking up a new classic takes about 6.5 seconds, mostly deliberate pauses. Saved songs are reused, and the program saves after each category, so it can be stopped between categories.
- **To rerun the classics without the slow Current Hits lookups:** `py -c "import update_songs as u; u.get_current_hits = lambda: []; u.main()"`. It reports "Failed: Current Hits" and keeps the saved list, which is expected.
- **The Claude app's browser gets no messages from the Spotify player.** The player shows songs there, but never sends "ready" or `playback_update`, so music doesn't start. The live site works in real browsers. Test the player logic with a stand-in object, and have the owner check real playback on their phone.
- **The browser caches `script.js` and `style.css`.** After an edit, force a fresh download before trusting a test.
- **Keep the `CNAME` file**: it holds the custom domain. Squarespace's DNS records are listed in `CLAUDE.md` under Hosting.
- **This computer (21 December):** `gh` isn't installed, Python is at `C:\Python311\python.exe`, and pushing uses Git's sign-in window, which may open behind other windows. Commits use GitHub's private noreply email.
- Git's "LF will be replaced by CRLF" warnings are harmless line-ending notices.
- The Wi-Fi is set as a Public network, so phones can't reach the local server. Test phones on https://pacepicker.com instead.
