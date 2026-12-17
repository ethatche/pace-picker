# Pace Picker (working name)

A public website that gives people exercising popular songs that fit their pace.

## Language

**Target BPM**:
The beats per minute a visitor chooses to match their pace, always a multiple of 5.
_Avoid_: Number, speed, mood

**Genre Chart**:
The most popular songs in one genre, up to 100, as of the latest daily update. Songs whose BPM is unknown are left out.
_Avoid_: Playlist, top hits

**Classic**:
A well-known older song, picked by hand, offered alongside its genre's Genre Chart.
_Avoid_: Oldie, throwback

**Direct Match**:
A chart song or Classic in the chosen genre whose BPM is within 5 of the Target BPM.
_Avoid_: Exact match

**Half-Time Match**:
A song that fits the pace at two steps per beat, because double its BPM is within 5 of the Target BPM.
_Avoid_: Slow match

**Double-Time Match**:
A song that fits the pace at one step every two beats, because half its BPM is within 5 of the Target BPM.
_Avoid_: Fast match

**Results**:
Every Direct, Half-Time and Double-Time Match for one Target BPM and genre, with Direct Matches first.
_Avoid_: Playlist, queue

**Continuous Play**:
The mode where Results play one after another without breaks.
_Avoid_: Normal mode, radio

**Interval Training**:
The mode where a visitor alternates Rest Intervals and Work Intervals for a chosen number of Sets.
_Avoid_: Timer mode

**Rest Interval**:
A timed stretch with no music. Every Set begins with one.
_Avoid_: Break, pause

**Work Interval**:
A timed stretch with music from the Results.
_Avoid_: Round, rep

**Set**:
One Rest Interval followed by one Work Interval.
_Avoid_: Round, cycle
