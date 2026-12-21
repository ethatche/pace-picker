# Handoff, 21 December 2026

Temporary. Delete this file, and the line about it in `CLAUDE.md`, once the steps below are done. `CLAUDE.md` has the decisions, the technical findings and how the site is hosted.

## State
**Pace Picker is live at https://pacepicker.com.** Everything is committed and pushed.

**Check first: the Spotify player sends no messages.** On 21 December at about 12:45 PM, in the Claude app's browser, the player loaded and showed songs, but neither the "ready" event nor `playback_update` ever arrived, even after `player.play()`. Without "ready", the page never starts music. The live site did the same, though it worked there at 11:06 AM, and the page's code hadn't changed in between. Test on a real browser and a phone. If it's broken there too, check whether Spotify changed its iFrame API.

Done in the last session:
- **Categories:** Current Hits (Apple's all-genre top 100) and five classics lists replaced the five genres.
- **Defaults:** Current Hits, 180 BPM, Interval Training, 240 s rest, 60 s work, 6 sets.
- **Phones:** `device.js` guesses the device, enlarges the page in Desktop site mode, and picks the tip about previews. Each song has an "Open in Spotify" link.
- **Screen:** it also stays on during Continuous Play.
- **More songs:** `classics.txt` grew from 281 to 659 songs, aimed at BPMs with few options. Current Hits adds recent songs from seven genre charts to the overall top 100.

| Category | Songs | Marked explicit | Matches at 180 | Fewest matches at any BPM |
|---|---|---|---|---|
| Current Hits | 149 | 24 | 10 | 9 |
| Pop Classics | 127 | 11 | 9 | 9 |
| Dance Classics | 145 | 10 | 7 | 5 (at 160) |
| Rock Classics | 124 | 15 | 13 | 5 (at 200) |
| Country Classics | 131 | 1 | 9 | 5 (at 200) |
| Hip-Hop/Rap Classics | 132 | 83 | 7 (2 clean) | 7 |

Matches count half-time and double-time songs.

## Next steps
1. **Apple's answer about the chart feed.** The owner has emailed Apple, asking it to confirm that a free, non-commercial site may use the iTunes charts and explicit labels. As of 21 December 2026 there was no reply. Ask whether one has come.
   - Meanwhile the site uses Apple's feed with a credit. Apple's partner tools page says "You can add these feeds to your website", but its general website terms ask for written consent.
   - If Apple says no, switch to a hand-picked list of current hits, kept like `classics.txt`. The explicit labels would then need another source.
   - Already ruled out: Billboard (bans scraping), Last.fm (needs a paid Pro account, personal projects only, no permanent copies), Spotify (charts need a partner contract, and editorial playlists have been closed to new apps since November 2024), and ListenBrainz (no genres, and a narrow audience).
2. **Remaining phone tests, which only the owner can do.** The Pixel results are in `CLAUDE.md`. Still to check there: that the page is recognised and enlarged with Desktop site on (only simulated so far), that the screen stays on in Continuous Play in the normal view, and that "Open in Spotify" opens the app. Untested: iPhones (including whether the silent switch mutes the beeps) and a Spotify Free account.
3. **Review `classics.txt`.** The owner hasn't reviewed it yet. The daily update picks up edits, or run `py update_songs.py` and push.
4. **Check the Actions tab now and then:** https://github.com/ethatche/pace-picker/actions. A failed run emails the owner. GitHub stops scheduled workflows in public repositories after 60 days without activity. The daily `songs.json` commits should count as activity.

## Weak spots in the song data
- **Current Hits is full of holiday songs in December.** About 220 of the 369 chart songs weren't on ReccoBeats on 21 December. The daily update retries them, which takes about 15 minutes.
- **Thinnest spots:** Dance Classics at 155 to 165 and 185 to 190, and Rock and Country Classics at 200.
- **Clean hip-hop is still scarce at fast paces:** 2 clean matches at 180.
- **Marked explicit only because Apple gave no rating:** Bangarang, Now You're Gone, Taki Taki, How Much Is the Fish?, One (Always Hardcore), Nessaja, FRIENDS, When It Rains It Pours, Better Off Alone, Walk This Way and It's Tricky (both Run-D.M.C.), and American Idiot. To recheck one, remove its entry from `songs.json` and rerun.
- **Gonna Make You Sweat** was set to clean by hand: Apple spells the artist "C+C", but ReccoBeats only finds "C&C". The program reuses saved labels, so the fix lasts.

## Useful to know
- **Never push the local branch `full-history` or the tag `mood-picker`.** They hold the old history, which mentions the owner's first name.
- **Pull before pushing.** The daily workflow commits `songs.json` to GitHub, so run `git pull --rebase` first.
- **The browser caches `script.js`.** After an edit, the local preview may still run the old copy. Force a fresh download, or check that a new constant exists, before trusting a test.
- **Keep the `CNAME` file**: it holds the custom domain. Squarespace's DNS records are listed in `CLAUDE.md` under Hosting.
- Git's "LF will be replaced by CRLF" warnings are harmless line-ending notices.
- On the computer used on 21 December, `gh` wasn't installed, Python was at `C:\Python311\python.exe`, and `full-history` and `mood-picker` weren't in the repository. They may only exist on the computer used earlier, so don't delete that copy.
- GitHub's command-line tool is signed in as `ethatche` on the earlier computer. Commits use GitHub's private noreply email.
- The Wi-Fi is set as a Public network, so phones can't reach the local server. Test phones on https://pacepicker.com instead.
