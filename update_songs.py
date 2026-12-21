"""Build songs.json, the list of songs the website reads.

There are six categories: "Current Hits", which is Apple's top 100 across all
genres plus the recent songs in its genre charts, and one list of classics for
each genre in classics.txt. For each category:
  1. Get its songs, from Apple's chart feed or from classics.txt.
  2. Find each song on ReccoBeats, which knows its Spotify link and BPM.
  3. Save the songs that have both.

Songs already in songs.json are reused, because a song's BPM doesn't change.
Delete songs.json to look everything up again.

Run it with:  py update_songs.py
"""

import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

CURRENT_HITS = "Current Hits"
# Apple lists at most 100 songs per chart, so these genre charts add more hits.
# The numbers are Apple's IDs for the genres.
EXTRA_CHARTS = {
    "Pop": 14,
    "Dance": 17,
    "Rock": 21,
    "Country": 6,
    "Hip-Hop/Rap": 18,
    "Alternative": 20,
    "R&B/Soul": 15,
}
# Genre charts include old songs that still sell, so only newer ones count as hits.
RECENT_YEARS = 3
# The genres in classics.txt. Each becomes a category, such as "Pop Classics".
CLASSIC_GENRES = ["Pop", "Dance", "Rock", "Country", "Hip-Hop/Rap"]

OUTPUT_FILE = "songs.json"
CLASSICS_FILE = "classics.txt"

APPLE_CHART = "https://itunes.apple.com/us/rss/topsongs/limit=100/explicit=true/{}json"
APPLE_LOOKUP = "https://itunes.apple.com/lookup"
APPLE_SEARCH = "https://itunes.apple.com/search"
RECCOBEATS = "https://api.reccobeats.com/v1"

# ReccoBeats doesn't publish its limits, so leave a gap between requests.
PAUSE_SECONDS = 0.5
# Apple asks for no more than about 20 searches a minute.
APPLE_PAUSE_SECONDS = 3.2


def get_json(url, params=None):
    """Download a web address and turn its JSON reply into Python data."""
    if params:
        url = url + "?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers={"User-Agent": "chart-song-finder/0.1"})

    for attempt in range(6):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            # 403 and 429 can mean "too many requests". 500 and up means the
            # service itself has a problem. All of these are worth another try.
            if error.code not in (403, 429) and error.code < 500:
                raise
            # The reply can say 0 seconds, so add one to leave a real gap.
            wait = int(error.headers.get("Retry-After") or 20) + 1
            print(f"  Got error {error.code}, waiting {wait} seconds")
        except (urllib.error.URLError, TimeoutError) as error:
            wait = 20
            print(f"  Connection problem ({error}), waiting {wait} seconds")
        time.sleep(wait)
    raise RuntimeError(f"Gave up after 6 tries: {url}")


def simplify(text):
    """Reduce text to plain lowercase words, so small differences don't matter."""
    # Splits letters from their accents, then drops the accents (é becomes e).
    text = unicodedata.normalize("NFKD", text)
    text = "".join(letter for letter in text if not unicodedata.combining(letter))
    text = text.lower().replace("&", " and ").replace("'", "").replace("’", "")
    # \W means "anything that isn't a letter or number", in any language.
    return " ".join(re.sub(r"[\W_]+", " ", text).split())


def remove_extras(title):
    """Remove labels that services write differently but that don't change the song.

    "Low (feat. T-Pain)" becomes "Low", and "Sailing (2019 Remaster)" becomes
    "Sailing". Live versions and remixes keep their labels, because they are
    different recordings and may have a different BPM.
    """
    extras = r"feat\.?|ft\.?|featuring|with|from|remaster(ed)?|original version|full length version|radio edit"
    # Labels in brackets: (2019 Remaster)
    title = re.sub(rf"\s*[\(\[](\d{{4}} )?({extras})\b[^\)\]]*[\)\]]", "", title, flags=re.I)
    # Labels after a dash, which is Spotify's style: - 2019 Remaster
    return re.sub(rf"\s+-\s+(\d{{4}} )?({extras})\b.*$", "", title, flags=re.I)


def get_chart(genre_id=None):
    """Return Apple's top songs in chart order, for one genre or for all of them."""
    genre = f"genre={genre_id}/" if genre_id else ""
    songs = []
    for entry in get_json(APPLE_CHART.format(genre))["feed"]["entry"]:
        songs.append({
            "apple_id": entry["id"]["attributes"]["im:id"],
            "title": entry["im:name"]["label"],
            "artist": entry["im:artist"]["label"],
            # Dates start with the year: 2026-12-04T00:00:00-07:00. A few songs have none.
            "year": int(entry.get("im:releaseDate", {}).get("label", "0")[:4]),
        })
    return songs


def get_current_hits():
    """Return the overall top 100, then the recent songs from each genre chart."""
    hits = get_chart()
    oldest_year = datetime.now(timezone.utc).year - RECENT_YEARS
    for genre_id in EXTRA_CHARTS.values():
        hits += [song for song in get_chart(genre_id) if song["year"] >= oldest_year]

    # The charts overlap, so keep only the first place each song appears.
    unique = {}
    for song in hits:
        unique.setdefault(song_key(song), song)
    for position, song in enumerate(unique.values(), start=1):
        song["position"] = position
    return list(unique.values())


def get_explicit_ids(songs):
    """Return the Apple IDs of the songs Apple marks as explicit."""
    explicit_ids = set()
    # Apple accepts up to 200 IDs at a time.
    for start in range(0, len(songs), 200):
        ids = ",".join(song["apple_id"] for song in songs[start:start + 200])
        results = get_json(APPLE_LOOKUP, {"id": ids, "country": "us"})["results"]
        explicit_ids.update(str(item["trackId"]) for item in results
                            if item.get("trackExplicitness") == "explicit")
    return explicit_ids


def is_same_song(song, track):
    """Check both title and artist, because many songs share a title."""
    if simplify(remove_extras(song["title"])) != simplify(remove_extras(track["trackTitle"])):
        return False
    # The added spaces stop short names matching part of a longer word.
    chart_artist = f" {simplify(song['artist'])} "
    return any(f" {simplify(artist['name'])} " in chart_artist for artist in track["artists"])


def find_tracks(song):
    """Find a chart song on ReccoBeats, most popular version first."""
    title = remove_extras(song["title"])
    first_artist = re.split(r", | & ", song["artist"])[0]

    # Try each search until one works. The full artist name goes first, because
    # splitting would break a band such as "Earth, Wind & Fire". Title alone goes
    # last: it only sees 200 songs, but the artist filter misses some artists.
    searches = []
    for artist in dict.fromkeys([song["artist"], first_artist]):  # Drops repeats.
        # ReccoBeats rejects artist names under 3 characters, such as U2.
        if len(artist) >= 3:
            searches.append({"searchText": title, "artist": artist})
    searches.append({"searchText": title})

    for search in searches:
        tracks = get_json(f"{RECCOBEATS}/track/search", {**search, "size": 50})["content"]
        time.sleep(PAUSE_SECONDS)
        matches = [track for track in tracks if is_same_song(song, track)]
        if matches:
            return sorted(matches, key=lambda track: track.get("popularity") or 0, reverse=True)
    return []


def find_bpm(tracks):
    """Return (Spotify ID, BPM) for the first version with a known BPM, or None."""
    # Each link ends in the Spotify ID: https://open.spotify.com/track/ID
    spotify_ids = [track["href"].split("/")[-1] for track in tracks[:5]]
    features = get_json(f"{RECCOBEATS}/audio-features", {"ids": ",".join(spotify_ids)})["content"]
    bpms = {item["href"].split("/")[-1]: item.get("tempo") for item in features}

    for spotify_id in spotify_ids:
        if bpms.get(spotify_id):
            return spotify_id, bpms[spotify_id]
    return None


def is_explicit(song):
    """Ask Apple whether a classic is explicit. Returns None if Apple can't find it."""
    search = {"term": f"{remove_extras(song['title'])} {song['artist']}",
              "entity": "song", "country": "us", "limit": 25}
    results = get_json(APPLE_SEARCH, search)["results"]
    time.sleep(APPLE_PAUSE_SECONDS)

    # Less strict than is_same_song: Apple may only sell "What Is Love (7" Mix)",
    # and a mix has the same words, so its rating still tells us what we need.
    title = simplify(remove_extras(song["title"]))
    artist = f" {simplify(song['artist'])} "
    ratings = []
    for item in results:
        apple_title = simplify(item.get("trackName", ""))
        apple_artist = f" {simplify(item.get('artistName', ''))} "
        same_artist = artist in apple_artist or apple_artist in artist
        if apple_title.startswith(title) and same_artist:
            ratings.append(item.get("trackExplicitness"))
    if not ratings:
        return None
    # "cleaned" means an explicit original exists, and Spotify may play that one.
    return "explicit" in ratings or "cleaned" in ratings


def read_classics():
    """Read classics.txt into a dictionary: {genre: [songs]}."""
    classics = {}
    genre = None
    with open(CLASSICS_FILE, encoding="utf-8") as file:
        for line in file:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("["):
                genre = line.strip("[]")
                if genre not in CLASSIC_GENRES:
                    raise ValueError(f"Unknown genre in {CLASSICS_FILE}: {genre}")
                classics[genre] = []
            else:
                # Split at the last " - ", in case the title contains one too.
                title, artist = line.rsplit(" - ", 1)
                classics[genre].append({"title": title, "artist": artist})
    return classics


def song_key(song):
    """A label for recognising the same song again."""
    return simplify(remove_extras(song["title"])), simplify(song["artist"])


def look_up(song, known):
    """Return (Spotify ID, BPM), or None. Uses the saved answer if there is one."""
    saved = known.get(song_key(song))
    if saved:
        return saved["spotifyId"], saved["bpm"]
    try:
        tracks = find_tracks(song)
        if not tracks:
            return None
        result = find_bpm(tracks)
        time.sleep(PAUSE_SECONDS)
        return result
    except urllib.error.HTTPError as error:
        # ReccoBeats didn't accept this song's details. Skip it, because one odd
        # song shouldn't stop the whole category from updating.
        print(f"  Skipped {song['title']} - {song['artist']}: {error}")
        return None


def build_category(songs, explicit_ids, known):
    """Return the finished song list for one category and print what was missed.

    explicit_ids holds the Apple IDs of explicit chart songs. Classics have no
    Apple ID, so their ratings are looked up one at a time instead.
    """
    finished = []
    used_ids = set()
    missing = []

    for song in songs:
        label = f"{song['title']} - {song['artist']}"
        result = look_up(song, known)
        if result is None:
            missing.append(label)
            continue
        spotify_id, bpm = result
        if spotify_id in used_ids:
            continue
        used_ids.add(spotify_id)

        saved = known.get(song_key(song))
        if "apple_id" in song:
            explicit = song["apple_id"] in explicit_ids
        elif saved:
            explicit = saved["explicit"]
        else:
            explicit = is_explicit(song)
            if explicit is None:
                # Marking it explicit is the safer guess for people hiding those.
                print(f"  Apple has no rating, marked explicit: {label}")
                explicit = True

        finished.append({
            "title": song["title"],
            "artist": song["artist"],
            "bpm": round(bpm),
            "explicit": explicit,
            "position": song.get("position"),  # None for classics.
            "spotifyId": spotify_id,
        })

    print(f"  Ready: {len(finished)} of {len(songs)} songs")
    print(f"  Missing: {len(missing)}")
    for label in missing:
        print(f"    {label}")
    return finished


def load_saved():
    """Return the data from the last run, or an empty start if there is none."""
    if not os.path.exists(OUTPUT_FILE):
        return {"genres": {}}
    with open(OUTPUT_FILE, encoding="utf-8") as file:
        return json.load(file)


def save(data):
    """Write songs.json in one step, so a crash can't leave half a file behind."""
    temporary = OUTPUT_FILE + ".tmp"
    with open(temporary, "w", encoding="utf-8", newline="\n") as file:
        json.dump(data, file, ensure_ascii=False, indent=2)
    os.replace(temporary, OUTPUT_FILE)


def main():
    classics = read_classics()
    data = load_saved()
    failed = []

    # Songs saved in any category, because a hit can also be a classic.
    known = {}
    for saved_category in data["genres"].values():
        for song in saved_category["songs"]:
            known[song_key(song)] = song

    categories = [CURRENT_HITS] + [f"{genre} Classics" for genre in CLASSIC_GENRES]
    for name in categories:
        print(f"\n{name}")
        try:
            if name == CURRENT_HITS:
                songs = get_current_hits()
                explicit_ids = get_explicit_ids(songs)
            else:
                songs = classics.get(name.removesuffix(" Classics"), [])
                explicit_ids = set()
            finished = build_category(songs, explicit_ids, known)
            if not finished:
                raise RuntimeError("No songs were ready")
        except Exception as error:
            # Keep this category's last good list and carry on with the others.
            print(f"  FAILED, keeping the old list: {error}")
            failed.append(name)
            continue

        data["genres"][name] = {
            "updated": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "songs": finished,
        }
        save(data)

    # The page's menu follows this order. Categories no longer used are dropped.
    data["genres"] = {name: data["genres"][name] for name in categories if name in data["genres"]}
    save(data)

    if failed:
        # A non-zero exit code is how GitHub will know to report a problem.
        sys.exit(f"\nFailed: {', '.join(failed)}")
    print(f"\nSaved {OUTPUT_FILE}")


# Only run when started directly, not when another file imports these functions.
if __name__ == "__main__":
    main()
