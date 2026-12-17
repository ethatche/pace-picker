# Handoff, 17 December 2026

Temporary. Delete this file, and the line about it in `CLAUDE.md`, once the steps below are done. `CLAUDE.md` has the decisions and technical findings.

## State
- The site is built and tested in the Claude app's browser. The name is final: Pace Picker. The owner has registered pacepicker.com through Squarespace.
- `classics.txt` gained 34 fast songs (about 155 to 195 BPM), and the misnamed classics were fixed. The 3 Garth Brooks songs were removed, because ReccoBeats doesn't have them.
- The owner hasn't reviewed the classics list yet.

| Genre | Chart songs found | Songs in total | Marked explicit | Direct matches at 160 |
|---|---|---|---|---|
| Pop | 66 of 100 | 117 | 3 | 11 |
| Dance | 45 of 99 | 97 | 4 | 1 (13 at 170) |
| Rock | 87 of 100 | 134 | 8 | 10 |
| Country | 51 of 100 | 99 | 2 | 6 |
| Hip-Hop/Rap | 58 of 99 | 96 | 72 | 3 (0 with explicit hidden) |

## Weak spots in the song data
- **Clean fast hip-hop barely exists.** With explicit songs hidden there are no direct matches from 160 up. The page then offers the nearest BPM that has songs.
- **Marked explicit only because Apple gave no rating:** Better Off Alone, Walk This Way and It's Tricky (both Run-D.M.C.), and American Idiot. To recheck one, remove its entry from `songs.json` and rerun. Gonna Make You Sweat was corrected to clean by hand: Apple spells the artist "C+C", but ReccoBeats only finds it as "C&C".

## Then
1. **Decide on the chart source.** Apple's general terms forbid republishing its content without written consent, and no terms cover the feed itself. Billboard bans scraping and commercial use. Last.fm is free for non-commercial use, but its genre lists are all-time, not current. ListenBrainz is public domain but has no genres. Suggested: email Apple to ask whether a free, non-commercial site may use the genre charts.
2. **Publish.** Plan: the old history stays local on the branch `full-history` (plus the tag `mood-picker`). A new `main` with one commit goes to GitHub. The owner is choosing between public now or private until Apple replies.
3. Write the GitHub Actions workflow for the daily update, then turn on GitHub Pages.
4. Connect pacepicker.com: set the custom domain in the Pages settings. At Squarespace, add A records to 185.199.108.153, .109.153, .110.153 and .111.153, plus a `www` CNAME to `ethatche.github.io`. Verify the domain in GitHub's account settings, then enforce HTTPS. Check that WHOIS privacy is on at Squarespace.
5. Test on real phones once it's online: autoplay, locked screens, and keeping the screen on, which the Claude app's browser refused. Also test Safari, a Spotify Free account, and full songs in Interval Training.

## Useful to know
- GitHub's command-line tool is signed in as `ethatche`. This project's commits use GitHub's private noreply email.
- The Wi-Fi is set as a Public network, so phones can't reach the local server without loosening the firewall. The plan is to wait for the online version instead.
