/**
 * Human-Editable Overrides, Personal Meaning Titles for Clips, Gig Sets & Selector Crate
 * Merged non-destructively over `driveManifest.json` so re-syncing Google Drive
 * never overwrites your personal meanings, stories, or tracklists.
 */

export const ARTIST_PROFILE = {
  handle: 'easymanie',
  realName: 'Pranav Manie',
  city: 'BANGALORE // IN',
  modelCode: 'EPK-01 // CDJ-IPOD HYBRID',
  tagline: 'FAST-PACED. SPUNKY. ABSOLUTELY GIVEN TO THE RHYTHM.',
  subTagline: 'High-voltage club selections & three-continent blends — energetic without needing drugs.',
  aboutLead: "Hi, I'm Pranav, and I spin the decks as easymanie.",
  manifesto: [
    'My sound is shaped most by two factors. First is the hip-hop and R&B of the 2010s. I spent an unhealthy amount of time digging deep into these genres as a late teen. It provided important color to my time in college in Delhi.',
    'Which leads me to the second factor: my time spent in Delhi-NCR, first as a student, and then in my first job.',
    'I was exposed to the energy of Delhi through a variety of ways. Be it the city\'s weddings and carefree house parties with lots of alcohol, Punjabi music and Bollywood. Or be it Delhi\'s hip-hop scene, which I began engaging with by attending as many gigs as I could, and then eventually writing about the scene on my blog, <a class="about-inline-link" href="https://www.thehotchips.com/p/return-to-home-bass-1?utm_source=publication-search" target="_blank" rel="noopener">Hot Chips ↗</a>.',
    'It was in this time that I also began attending more electronic music gigs. This one is from Nash\'s Boiler Room set in Gurgaon in 2023 — I had the time of my life, but I didn\'t consider DJing until 5 months after witnessing this. Listening to rap and grime drew me to the new worlds of dubstep and UK garage.',
    'There were three sets I saw that completely changed how I looked at music and set the direction I wanted to follow as a budding DJ: <a class="about-inline-link" href="https://www.youtube.com/watch?v=xzslCYWOH6M" target="_blank" rel="noopener">Kenny Beats ↗</a>, <a class="about-inline-link" href="https://www.youtube.com/watch?v=SQafz5PSEjA" target="_blank" rel="noopener">Karan Kanchan ↗</a>, and <a class="about-inline-link" href="https://www.youtube.com/watch?v=_PjxdLrMGGM" target="_blank" rel="noopener">OG Shez ↗</a>.',
    'I began with mainstream music, only to eventually find my way into the underground. I enjoy blurring the lines between the two, while adding a desi twist here and there. I love playing all sorts of genres — from amapiano, to Tamil hits, to movie soundtracks, to drum-n-bass. But my biggest love lies in the intersection of the low end and hip-hop. I also never lost sight of the fact that I only became a DJ because I wrote about music first. Here\'s my two cents on <a class="about-inline-link" href="https://www.thehotchips.com/p/how-the-tables-turn?utm_source=publication-search" target="_blank" rel="noopener">what that transition feels like ↗</a>.',
    "Since then, I've shared lineups with Tapan Raj (of MIDIval Punditz), The Untitled One, Rasa, Bamboy, shared a stage with Dhanji, played for boh!b's desi party Besharam, and more. I've played gigs across hip-hop, dubstep, R&B, drum-n-bass, pop, desi (that's not just Bollywood), and often some combination of all of them."
  ],
  aboutMedia: {
    nashBoilerRoom: {
      id: '1EyTUAh1yXXONwxG_wEFumWcLSRCoTQ6T',
      localUrl: './public/media/videos/nash-boiler-room.mp4',
      driveUrl: 'https://drive.google.com/file/d/1EyTUAh1yXXONwxG_wEFumWcLSRCoTQ6T/view?ts=6b35edc0',
      caption: '03 // nash — boiler room (archive clip)'
    }
  },
  stats: [
    { label: 'HOME BASE', value: 'BLR // IND' },
    { label: 'OPERATING TEMPO', value: '114 – 160 BPM' },
    { label: 'CORE FORMAT', value: '3-DECK CDJ-3000 / USB' },
    { label: 'STATE', value: '100% RHYTHM-DRIVEN' }
  ],
  socials: {
    blog: 'https://www.thehotchips.com/p/return-to-home-bass-1?utm_source=publication-search',
    instagram: 'https://instagram.com/easymaniesniper',
    youtube: 'https://www.youtube.com/playlist?list=PLdpIfdSb09_geYXGK7XT4AfxN1UWXg3T0',
    spotify: 'https://open.spotify.com',
    drivePressKit: 'https://drive.google.com/drive/folders/1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW?usp=sharing',
    bookingEmail: 'mailto:pranav.manie@gmail.com?subject=Booking%20Inquiry%20%E2%80%94%20easymanie'
  },
  techRider: {
    decks: '2x – 3x Pioneer DJ CDJ-3000 (Linked via Pro DJ Link, latest firmware)',
    mixer: '1x Pioneer DJ DJM-A9 or DJM-900NXS2',
    monitoring: 'High-headroom booth monitors (stereo L/R at ear level + sub control on booth knob)',
    hospitality: 'Cold sparkling water, ginger ale, fresh hand towels, zero-nonsense stage clearance'
  }
};

/**
 * Per-Vinyl Personal Meaning Titles & Stories (`02 / my clips`)
 * Every video in Section 2 is titled by *what that moment meant to you* rather than a dry filename.
 * You can edit any `meaningTitle` and `story` below anytime!
 */
export const VINYL_OVERRIDES = {
  'benga x fred again': {
    meaningTitle: 'when 2008 croydon met 2024 london in a bangalore basement',
    blendSub: 'Benga × Fred Again..',
    venue: 'BLR Basement Sweatbox',
    date: 'PEAK HOUR',
    bpm: 140,
    story:
      "The exact second the room realized a 16-year-old dubstep bassline could sit underneath a modern garage vocal and tear the ceiling off. Nobody expected the low-end switch until it hit.",
    tracklist: [
      { time: '00:00', artist: 'Benga & Coki', title: "Night (Original 12'' Dub)", bpm: 140 },
      { time: '00:14', artist: 'Fred again.. & Baby Keem', title: 'leavemealone (Club Stem Cut)', bpm: 140 }
    ]
  },
  'harder better ghode chitte kudiyan brown': {
    meaningTitle: 'three decks locked & not a single still body in the room',
    blendSub: 'Harder Better × Ghode Chitte × Kudiyan Brown',
    venue: 'Packed House // BLR',
    date: '1:30 AM',
    bpm: 128,
    story:
      "French Touch vocoders driving the grid while Punjabi hooks ride the off-beat snare on Deck 3. Pure unhinged smile energy.",
    tracklist: [
      { time: '00:00', artist: 'Daft Punk', title: 'Harder, Better, Faster, Stronger', bpm: 128 },
      { time: '00:11', artist: 'Desi Club Flip', title: 'Ghode Chitte × Kudiyan Brown', bpm: 128 }
    ]
  },
  'gxdswork x eastern jam': {
    meaningTitle: 'the drop that turned the front three rows into a pit',
    blendSub: 'Gxdswork × Eastern Jam',
    venue: 'Heavyweight Session // BLR',
    date: 'MAIN ROOM',
    bpm: 145,
    story:
      "Eastern Jam's tabla-and-synth lead is already nuclear on a proper rig — flipping it into Gxdswork made the whole front row lose their minds in four bars.",
    tracklist: [
      { time: '00:00', artist: 'Chase & Status', title: 'Eastern Jam', bpm: 145 },
      { time: '00:16', artist: 'Gxdswork', title: 'Heavyweight Dub Switch', bpm: 145 }
    ]
  },
  'woman x masakali amapiano': {
    meaningTitle: 'turning a nostalgic bollywood memory into a log-drum choir',
    blendSub: 'Woman × Masakali (Amapiano Flip)',
    venue: 'Golden Hour -> Night // BLR',
    date: 'SUNDOWNER',
    bpm: 114,
    story:
      "Threading South African Amapiano log-drums and Doja Cat's bounce underneath A.R. Rahman's Masakali. The whole floor sang every word while moving their hips.",
    tracklist: [
      { time: '00:00', artist: 'Doja Cat', title: 'Woman (Amapiano Drum Stem)', bpm: 114 },
      { time: '00:15', artist: 'A.R. Rahman', title: 'Masakali (Log-Drum Refix)', bpm: 114 }
    ]
  },
  'nasty girl smooth operatore': {
    meaningTitle: 'silky, cheeky, and right in the pocket',
    blendSub: 'Nasty Girl × Smooth Operator',
    venue: 'Groove Room // BLR',
    date: 'LATE NIGHT',
    bpm: 124,
    story:
      "That moment when you don't need to slam the room with 140 BPM — just Sade's velvet saxophone sliding into a cheeky club groove.",
    tracklist: [
      { time: '00:00', artist: 'Sade', title: 'Smooth Operator (Groove Edit)', bpm: 124 },
      { time: '00:18', artist: 'The Notorious B.I.G.', title: 'Nasty Girl (Acapella Cut)', bpm: 124 }
    ]
  },
  'nosleepbuddy x sir kholkar': {
    meaningTitle: 'putting homegrown underground weapons on the loudest rig',
    blendSub: 'nosleepbuddy × Sir Kholkar',
    venue: 'Underground Session // BLR',
    date: '2:15 AM',
    bpm: 136,
    story:
      "Backing homegrown Indian underground producers at peak hour and watching the floor react like it's a global anthem.",
    tracklist: [
      { time: '00:00', artist: 'nosleepbuddy', title: 'Club Tool 01', bpm: 136 },
      { time: '00:16', artist: 'Sir Kholkar', title: 'Percussive Weapon', bpm: 136 }
    ]
  },
  kendrick: {
    meaningTitle: 'every voice in the room shouting the bar at 130 bpm',
    blendSub: 'Kendrick Lamar // Club Refix',
    venue: 'Peak-Time Floor // BLR',
    date: 'CROWD ERUPTION',
    bpm: 130,
    story:
      "Giving Kendrick's cadence a 130 BPM club spine so the whole room raps every syllable while dancing at double speed.",
    tracklist: [
      { time: '00:00', artist: 'Kendrick Lamar', title: 'Club Dubplate Flip', bpm: 130 }
    ]
  },
  hush: {
    meaningTitle: '3 am eyes-closed rhythm when nobody wants to go home',
    blendSub: 'Hush // Late-Night Roller',
    venue: 'Dark Room // BLR',
    date: '3:00 AM',
    bpm: 133,
    story:
      "Past 3 AM when you don't need big festival build-ups — just relentless, hypnotic percussive tension that keeps the room locked.",
    tracklist: [
      { time: '00:00', artist: 'easymanie crate', title: 'Hush (133 BPM Roller)', bpm: 133 }
    ]
  },
  '5k0a1521': {
    meaningTitle: 'no barrier between the booth and the sweatbox (part i)',
    blendSub: 'Live Gig Cut // 5K0A1521',
    venue: 'BLR Club Session',
    date: 'LIVE ROLL',
    bpm: 138,
    story: 'Right up against the front row — when the booth and the dancefloor breathe at the exact same tempo.'
  },
  '5k0a1551': {
    meaningTitle: 'watching the back of the room catch the same wave (part ii)',
    blendSub: 'Live Gig Cut // 5K0A1551',
    venue: 'BLR Club Session',
    date: 'LIVE ROLL',
    bpm: 138,
    story: 'When it is not just the front row jumping anymore, but all the way to the back wall.'
  },
  '5k0a1598': {
    meaningTitle: 'hands up before the second bar even lands',
    blendSub: 'Live Gig Cut // 5K0A1598',
    venue: 'BLR Club Session',
    date: 'LIVE ROLL',
    bpm: 140,
    story: 'That split-second recognition on the floor right as the incoming track teases in the mix.'
  },
  '5k0a1601': {
    meaningTitle: 'pure rhythm — zero chemicals needed',
    blendSub: 'Live Gig Cut // 5K0A1601',
    venue: 'BLR Club Session',
    date: 'LIVE ROLL',
    bpm: 140,
    story: 'Fast-paced, spunky, and completely given to the drum pocket.'
  },
  '5k0a1623': {
    meaningTitle: 'holding the tension for sixteen bars before letting go',
    blendSub: 'Live Gig Cut // 5K0A1623',
    venue: 'BLR Club Session',
    date: 'LIVE ROLL',
    bpm: 140,
    story: 'Letting the percussion strip all the way back before bringing the sub-bass back in.'
  },
  '5k0a1629': {
    meaningTitle: 'the reload they begged for twice',
    blendSub: 'Live Gig Cut // 5K0A1629',
    venue: 'BLR Club Session',
    date: 'LIVE ROLL',
    bpm: 142,
    story: 'When a transition hits so hard the only respectful thing to do is wheel it back.'
  },
  '5k0a3982': {
    meaningTitle: 'warehouse pressure when the tempo crosses 140',
    blendSub: 'Warehouse Cut // 5K0A3982',
    venue: 'Warehouse Session // BLR',
    date: 'PEAK TIME',
    bpm: 142,
    story: 'Pushing the room into faster breakbeats and bassline weight without losing the groove.'
  },
  '5k0a4005': {
    meaningTitle: 'locked in the pocket at peak hour',
    blendSub: 'Warehouse Cut // 5K0A4005',
    venue: 'Warehouse Session // BLR',
    date: 'PEAK TIME',
    bpm: 144,
    story: 'Three channels active on the mixer, cutting between vocals and drums on the fly.'
  },
  '5k0a4065': {
    meaningTitle: 'the longest unbroken run of the night',
    blendSub: 'Warehouse Cut // 5K0A4065',
    venue: 'Warehouse Session // BLR',
    date: 'PEAK TIME',
    bpm: 145,
    story: 'Full-sprint club momentum where one blend feeds straight into the next.'
  },
  '5k0a7237': {
    meaningTitle: 'when the whole room leans into the switch together',
    blendSub: 'Late Night Cut // 5K0A7237',
    venue: 'Late Night Sweatbox // BLR',
    date: '2:30 AM',
    bpm: 134,
    story: 'No genre boundaries left — just bounce, sweat, and collective release.'
  },
  '5k0a7247': {
    meaningTitle: 'that 2:45 am second wind',
    blendSub: 'Late Night Cut // 5K0A7247',
    venue: 'Late Night Sweatbox // BLR',
    date: '2:45 AM',
    bpm: 136,
    story: 'When everyone thought they were tired until the next bassline dropped.'
  },
  '5k0a7285': {
    meaningTitle: 'closing the room with every hand in the air',
    blendSub: 'Late Night Cut // 5K0A7285',
    venue: 'Late Night Sweatbox // BLR',
    date: 'CLOSING',
    bpm: 138,
    story: 'Leaving zero energy on the table for the final stretch of the night.'
  },
  c2564: {
    meaningTitle: 'over-the-shoulder in the booth: reading the room half a bar ahead',
    blendSub: 'Booth Perspective // C2564',
    venue: 'Direct Booth Cam // BLR',
    date: 'LIVE SET',
    bpm: 132,
    story: 'Up close on the decks — quick fader cuts, cueing in the headphones, and feeding off the floor.'
  }
};

/**
 * Default stories & side-tracklists for Section 3 (`03 / my sets`)
 */
export const GIG_GROUP_DEFAULTS = {
  'BLRMassive // Peak-Time Basement Session I': {
    venue: 'BLRMassive 052 // Bangalore',
    date: 'MAY 2026',
    story:
      "No barrier between the booth and the front row. Everyone in the room was there for fast breaks, UK bass, and zero-pretense dancing.",
    tracklist: [
      { time: '00:00', artist: 'Decemberkid', title: 'Addicted (Breaks Edit)', bpm: 136 },
      { time: '04:15', artist: 'Joy Orbison', title: 'flight fm (easymanie Quick-Cut)', bpm: 138 },
      { time: '08:40', artist: 'Chase & Status', title: 'Baddadan × Desi Perc Loop', bpm: 140 },
      { time: '12:10', artist: 'Nia Archives', title: 'Baianá (160 Jungle Switch)', bpm: 160 }
    ]
  },
  'MassiveWeekender // Warehouse Session II': {
    venue: "DnBIndia MassiveWeekender '26 Day 3 // BLR",
    date: '2026 // DAY 3 WAREHOUSE',
    story:
      "Day 3 of MassiveWeekender when legs should have been tired, but the tempo kept climbing from 135 breaks straight into 170 drum & bass pressure.",
    tracklist: [
      { time: '00:00', artist: 'Hamdi', title: 'Counting (Taiki Nulight VIP)', bpm: 140 },
      { time: '03:50', artist: 'Flowdan & Bou', title: 'Baddadan / Streetside', bpm: 172 },
      { time: '07:20', artist: 'Sub Focus & Dimension', title: 'Desire (Double Drop)', bpm: 174 }
    ]
  },
  'Late Night Sweatbox // Session III': {
    venue: 'Indiranagar Underground // BLR',
    date: '2026 // 2:30 AM',
    story:
      "That sweet spot past 2 AM where genre rules evaporate — bouncing from speed garage to Amapiano flips to classic hip-hop acapellas over 134 BPM drums.",
    tracklist: [
      { time: '00:00', artist: 'Interplanetary Criminal', title: 'B.O.T.A. (Speed Garage Dub)', bpm: 136 },
      { time: '03:30', artist: 'Salute', title: 'Wait For It (Percussion Flip)', bpm: 134 },
      { time: '06:45', artist: 'Panjabi MC × UKG', title: 'Mundian To Bach Ke (2-Step Refix)', bpm: 134 }
    ]
  },
  'Bangalore Club Cut // Session IV': {
    venue: 'Booth Perspective // BLR',
    date: '2026 // LIVE DECK FOOTAGE',
    story:
      "Up close on the decks — fast fader cuts, loop rolls, and reading the floor half a bar ahead.",
    tracklist: [
      { time: '00:00', artist: 'Skrillex, Fred again.., Flowdan', title: 'Rumble (Breaks Edit)', bpm: 140 },
      { time: '03:15', artist: 'Bicep', title: 'Glue (Breakbeat VIP)', bpm: 134 }
    ]
  }
};

export const SELECTOR_CRATE = [
  {
    id: 'crate-01',
    title: 'flight fm',
    artist: 'Joy Orbison',
    genre: 'UK Bass / 140',
    bpm: 138,
    energy: '9.8/10',
    moodTags: ['bass', '140', 'gritty', 'peak-time', 'sweatbox', 'uk bass', 'dark', 'heavy'],
    spotifyTrackId: '4Wrd7TpAgRmlUtcbpJCW3T',
    spotifySearchQuery: 'Joy Orbison flight fm',
    selectorNote: 'That rattling sub-bass growl clears out any polite energy in the room immediately. Essential 1 AM weapon.'
  },
  {
    id: 'crate-02',
    title: 'Welcome to Leonida',
    artist: 'Overmono',
    genre: 'Breaks / Fast Club',
    bpm: 136,
    energy: '9.6/10',
    moodTags: ['breaks', 'breakbeat', 'fast', 'spunky', 'vocal', 'euphoric', 'hands-up', 'overmono'],
    spotifyTrackId: '21YgHDxeSRBFnVwt2nkDML',
    spotifySearchQuery: 'Overmono Welcome to Leonida',
    selectorNote: 'Crispy rolling breakbeats with a synth and vocal hook that locks the whole room into the same bounce.'
  },
  {
    id: 'crate-03',
    title: 'leavemealone',
    artist: 'Fred again.. & Baby Keem',
    genre: 'DnB / UKG Hybrid',
    bpm: 140,
    energy: '9.7/10',
    moodTags: ['ukg', 'dnb', 'fred again', 'fast', 'blend', 'vocal', 'hype', 'benga'],
    spotifyTrackId: '2h8PCZRGBv7ayMVmWidpvd',
    spotifySearchQuery: 'Fred again Baby Keem leavemealone',
    selectorNote: 'Deadly when acapella-looped over classic Croydon dubstep like Benga & Coki.'
  },
  {
    id: 'crate-04',
    title: 'Eastern Jam',
    artist: 'Chase & Status',
    genre: 'UK Dubstep / Desi Bass',
    bpm: 145,
    energy: '10/10',
    moodTags: ['desi', 'indian', 'dubstep', 'bass', 'heavy', 'moshpit', 'reload', 'fast'],
    spotifyTrackId: '4WygV70LzaCA8FgOcpN1w4',
    spotifySearchQuery: 'Chase Status Eastern Jam',
    selectorNote: 'The gold standard for collision sets in Bangalore — classical Indian vocal & tabla riff into seismic sub weight.'
  },
  {
    id: 'crate-05',
    title: 'Masakali (A.R. Rahman × Amapiano Flip)',
    artist: 'A.R. Rahman, Mohit Chauhan',
    genre: 'Amapiano / Desi Flip',
    bpm: 114,
    energy: '9.1/10',
    moodTags: ['amapiano', 'desi', 'bollywood', 'groovy', 'sundowner', 'bounce', 'singalong', 'spunky'],
    spotifyTrackId: '5iyNH1Dmxif1k4Nl1gMeuh',
    spotifySearchQuery: 'Masakali AR Rahman',
    selectorNote: 'Log-drums underneath Masakali turns even the stiffest crowd into a hip-shaking choir.'
  },
  {
    id: 'crate-06',
    title: 'Wait For It',
    artist: 'salute',
    genre: 'Fast House / UKG',
    bpm: 134,
    energy: '9.4/10',
    moodTags: ['house', 'ukg', 'fast', 'joyful', 'spunky', 'rhythm', 'piano', 'upbeat'],
    spotifyTrackId: '6YjVrP2g7gJYh3aXkgnspC',
    spotifySearchQuery: 'salute Wait For It',
    selectorNote: 'Pure sober euphoria — sprint-tempo French-touch-meets-Manchester piano chords that never miss.'
  },
  {
    id: 'crate-07',
    title: 'Skanka',
    artist: 'Hamdi',
    genre: '140 / Percussive Bass',
    bpm: 140,
    energy: '9.9/10',
    moodTags: ['140', 'percussive', 'bass', 'dubstep', 'grime', 'basement', 'sweaty'],
    spotifyTrackId: '3M2l5Rh3qLjHzgVEWbyAbZ',
    spotifySearchQuery: 'Hamdi Skanka',
    selectorNote: 'Minimalist, swinging percussion and a bassline that physically rattles your ribcage.'
  },
  {
    id: 'crate-08',
    title: 'Baianá',
    artist: 'Nia Archives',
    genre: 'Jungle / Baile Breaks',
    bpm: 160,
    energy: '9.8/10',
    moodTags: ['jungle', 'dnb', 'baile', 'global', 'fast', 'percussive', 'amen break', 'rhythm'],
    spotifyTrackId: '7B0gxo0jQCy5Lk93RIODAC',
    spotifySearchQuery: 'Nia Archives Baiana',
    selectorNote: 'Brazilian vocal chop over 160 BPM jungle amen breaks — pure kinetic fuel.'
  },
  {
    id: 'crate-09',
    title: 'Smooth Operator',
    artist: 'Sade',
    genre: 'Groove / R&B Flip',
    bpm: 124,
    energy: '8.7/10',
    moodTags: ['groovy', 'smooth', 'rnb', 'classic', 'blend', 'warm-up', 'sexy'],
    spotifyTrackId: '7pLuEMFougkSHXrPBtNxTR',
    spotifySearchQuery: 'Sade Smooth Operator',
    selectorNote: 'Dropped with a crisp house kick and hip-hop acapella on Deck 3 — timeless.'
  },
  {
    id: 'crate-10',
    title: 'Baddadan',
    artist: 'Chase & Status, Bou, Flowdan',
    genre: 'Drum & Bass / Rollers',
    bpm: 174,
    energy: '10/10',
    moodTags: ['dnb', 'drum and bass', 'massive', 'rave', 'peak-time', '174', 'anthem'],
    spotifyTrackId: '0Hn1KSDVLdtfSrXEyDRkO8',
    spotifySearchQuery: 'Chase Status Baddadan',
    selectorNote: 'For the final 20 minutes of a MassiveWeekender set when the room wants full-throttle velocity.'
  }
];

export const GENRE_PADS = [
  { id: 'all', label: 'SURPRISE ME // RANDOM RELOAD', prompt: 'Hit me with a spunky, high-energy track from your crate that guarantees a reload.' },
  { id: 'breaks', label: '136 BPM BREAKS & ELECTRO', prompt: 'Recommend a fast, percussive breaks or electro track that locks the floor into a groove.' },
  { id: 'desi-flip', label: 'DESI × CLUB COLLISION', prompt: 'Give me a Desi flip or Indian melodic collision with heavy club drums.' },
  { id: 'uk-bass', label: '140 UK BASS & DUBSTEP', prompt: 'Recommend a heavy 140 BPM UK bass or dubstep weapon for a dark basement.' },
  { id: 'amapiano', label: 'AMAPIANO & GLOBAL BOUNCE', prompt: 'Something polyrhythmic with Amapiano log-drums or global club bounce.' },
  { id: 'dnb-jungle', label: '160–174 JUNGLE / DNB', prompt: 'Full-sprint 160+ BPM jungle or drum & bass roller for peak hour.' }
];

export function enrichVinylRecord(rawVinyl) {
  const lowerName = (rawVinyl.fileName || '').toLowerCase();
  let matchedOverride = null;
  for (const [key, val] of Object.entries(VINYL_OVERRIDES)) {
    if (lowerName.includes(key.toLowerCase()) || rawVinyl.id === key) {
      matchedOverride = val;
      break;
    }
  }
  const groupDefault = GIG_GROUP_DEFAULTS[rawVinyl.gigGroup] || {
    venue: 'Bangalore Club Archive // BLR',
    date: 'LIVE SESSION',
    story:
      'Load this vinyl onto the platter to play the clip and scratch it backwards or forwards.',
    tracklist: [
      { time: '00:00', artist: 'easymanie', title: `${rawVinyl.title} (Live Club Dubplate)`, bpm: rawVinyl.bpm || 134 }
    ]
  };

  return {
    ...rawVinyl,
    meaningTitle: matchedOverride?.meaningTitle || rawVinyl.title.toLowerCase(),
    blendSub: matchedOverride?.blendSub || rawVinyl.title,
    title: matchedOverride?.meaningTitle || rawVinyl.title,
    venue: matchedOverride?.venue || groupDefault.venue,
    date: matchedOverride?.date || groupDefault.date,
    bpm: matchedOverride?.bpm || rawVinyl.bpm || 134,
    story: matchedOverride?.story || groupDefault.story,
    tracklist: matchedOverride?.tracklist || groupDefault.tracklist
  };
}
