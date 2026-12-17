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
1. **Chart source: staying with Apple, credited on the page.** The site will be free, with no ads, and shared but not advertised. Apple's partner page says of its chart feeds, "You can add these feeds to your website". Its general website terms still ask for written consent, so the owner is emailing Apple through the affiliate support form, https://itunesaffiliate.phgsupport.com/hc/en-us/requests/new. If Apple says no, switch to a hand-picked list of current hits, kept like `classics.txt`. Ruled out: Billboard (bans scraping), Last.fm (needs a paid Pro account, personal projects only, no permanent copies), Spotify (charts need a partner contract, and editorial playlists have been closed to new apps since November 2024), and ListenBrainz (no genres, and a narrow audience: BTS filled one week's top 15).
2. **Published.** https://github.com/ethatche/pace-picker is public and holds only `main`. The old history stays local on the branch `full-history` (plus the tag `mood-picker`). Never push those.
3. **Done:** `.github/workflows/update-songs.yml` runs the update daily at 10:17 UTC and can be started by hand. GitHub Pages serves `main` at https://ethatche.github.io/pace-picker/. `.nojekyll` makes Pages serve the files as they are. Scheduled workflows in public repositories stop after 60 days without repository activity. The daily `songs.json` commits should count as activity, but check the Actions tab now and then.
4. Connect pacepicker.com: set the custom domain in the Pages settings. At Squarespace, add A records to 185.199.108.153, .109.153, .110.153 and .111.153, plus a `www` CNAME to `ethatche.github.io`. Verify the domain in GitHub's account settings, then enforce HTTPS. Check that WHOIS privacy is on at Squarespace.
5. Test on real phones once it's online: autoplay, locked screens, and keeping the screen on, which the Claude app's browser refused. Also test Safari, a Spotify Free account, full songs in Interval Training, and whether the beeps play (an iPhone's silent switch may mute them).

## Useful to know
- GitHub's command-line tool is signed in as `ethatche`. This project's commits use GitHub's private noreply email.
- The Wi-Fi is set as a Public network, so phones can't reach the local server without loosening the firewall. The plan is to wait for the online version instead.
