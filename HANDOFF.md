# Handoff, 17 December 2026

Temporary. Delete this file, and the line about it in `CLAUDE.md`, once the steps below are done. `CLAUDE.md` has the decisions, the technical findings and how the site is hosted.

## State
**Pace Picker is live at https://pacepicker.com.** Everything is committed and pushed, and the local `main` matches GitHub.

Done in the last session:
- **Songs:** 34 fast classics (about 155 to 195 BPM) were added to `classics.txt`, and the misnamed classics were fixed. The 3 Garth Brooks songs were removed, because ReccoBeats doesn't have them.
- **Publishing:** https://github.com/ethatche/pace-picker is public and holds only `main`, which starts from one fresh commit.
- **Daily update:** a GitHub Actions workflow runs every day at 10:17 UTC. Its first run (started by hand) succeeded and redeployed the site by itself.
- **Domain:** pacepicker.com points to GitHub Pages, is verified on GitHub, and is served over HTTPS. www and the old github.io address forward to it.
- **Credit line:** the page credits Apple's iTunes charts.
- **Themes:** eight themes in a menu by the title, remembered per device. Midnight equalizer is the default.
- **Interval Training:** a 5-second Get-Ready Countdown, then sets of work followed by rest, with no rest after the last set.
  - Three beeps play 3, 2 and 1 seconds before each work interval.
  - For work intervals of 90 seconds or less, a song that would run out partway is replaced by the next one from its start.
  - The Stop button is now Finish.

| Genre | Chart songs | Songs in total | Marked explicit | Direct matches at 160 |
|---|---|---|---|---|
| Pop | 66 | 117 | 3 | 11 (10 clean) |
| Dance | 45 | 97 | 3 | 1 (13 at 170) |
| Rock | 87 | 134 | 8 | 10 (9 clean) |
| Country | 51 | 99 | 2 | 6 (6 clean) |
| Hip-Hop/Rap | 59 | 96 | 72 | 3 (0 clean) |

## Next steps
1. **Apple's answer about the chart feed.** An email was drafted asking Apple to confirm that a free, non-commercial site may use the iTunes genre charts and explicit labels. It goes through the affiliate support form, https://itunesaffiliate.phgsupport.com/hc/en-us/requests/new. Ask the owner whether it was sent, and whether Apple replied.
   - Meanwhile the site uses Apple's feed with a credit. Apple's partner tools page says "You can add these feeds to your website", but its general website terms ask for written consent.
   - If Apple says no, switch to a hand-picked list of current hits, kept like `classics.txt`. The explicit labels would then need another source.
   - Already ruled out: Billboard (bans scraping), Last.fm (needs a paid Pro account, personal projects only, no permanent copies), Spotify (charts need a partner contract, and editorial playlists have been closed to new apps since November 2024), and ListenBrainz (no genres, and a narrow audience).
2. **Phone tests, which only the owner can do.** Autoplay, locked screens, keeping the screen on (the Claude app's browser refused), Safari, a Spotify Free account, full songs (logged in) in Interval Training, and whether the beeps play and are loud enough (an iPhone's silent switch may mute them). Beep volume is the `0.4` in `beepAt` in `script.js`.
3. **Review `classics.txt`.** The owner hasn't reviewed it yet. The daily update picks up edits, or run `py update_songs.py` and push.
4. **Check the Actions tab now and then:** https://github.com/ethatche/pace-picker/actions. A failed run emails the owner. GitHub stops scheduled workflows in public repositories after 60 days without activity. The daily `songs.json` commits should count as activity.

## Weak spots in the song data
- **Clean fast hip-hop barely exists.** With explicit songs hidden there are no direct matches from 160 up. The page then offers the nearest BPM that has songs.
- **Fast dance music clusters around 170 to 175**, so Dance has only 1 direct match at 160.
- **Marked explicit only because Apple gave no rating:** Better Off Alone, Walk This Way and It's Tricky (both Run-D.M.C.), and American Idiot. To recheck one, remove its entry from `songs.json` and rerun.
- **Gonna Make You Sweat** was set to clean by hand: Apple spells the artist "C+C", but ReccoBeats only finds "C&C". The program reuses saved labels, so the fix lasts.

## Useful to know
- **Never push the local branch `full-history` or the tag `mood-picker`.** They hold the old history, which mentions the owner's first name.
- **Pull before pushing.** The daily workflow commits `songs.json` to GitHub, so run `git pull --rebase` first.
- **The browser caches `script.js`.** After an edit, the local preview may still run the old copy. Force a fresh download, or check that a new constant exists, before trusting a test.
- **Keep the `CNAME` file**: it holds the custom domain. Squarespace's DNS records are listed in `CLAUDE.md` under Hosting.
- Git's "LF will be replaced by CRLF" warnings are harmless line-ending notices.
- GitHub's command-line tool is signed in as `ethatche`. Commits use GitHub's private noreply email.
- The Wi-Fi is set as a Public network, so phones can't reach the local server. Test phones on https://pacepicker.com instead.
