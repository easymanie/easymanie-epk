/**
 * Human-Editable Overrides, Gig Stories, Side Tracklists & Selector Crate
 * Merged non-destructively over `driveManifest.json` so re-syncing Google Drive
 * never overwrites your stories, venue notes, or tracklists.
 */

export const ARTIST_PROFILE = {
  handle: 'easymanie',
  realName: 'Pranav Manie',
  city: 'BANGALORE // IN',
  modelCode: 'EPK-01 // CDJ-IPOD HYBRID',
  tagline: 'FAST-PACED. SPUNKY. ABSOLUTELY GIVEN TO THE RHYTHM.',
  subTagline: 'High-voltage club selections & three-continent blends — energetic without needing drugs.',
  manifesto: [
    "easymanie doesn't play background music. Operating out of Bangalore's sweatboxes and late-night rooms, every set is built on velocity, percussive pocket, and fearless collision — threading UK bass weight, 140 breaks, speed garage, Amapiano log-drums, and razor-sharp Desi flips into a single continuous kinetic surge.",
    "Inspired equally by the tactile immediacy of the 2004 click-wheel iPod and the muscle memory of a Pioneer CDJ jog wheel, easymanie treats the booth like a live instrument: quick-cut transitions, reload-worthy blends, and zero filler."
  ],
  stats: [
    { label: 'HOME BASE', value: 'BLR // IND' },
    { label: 'OPERATING TEMPO', value: '114 – 160 BPM' },
    { label: 'CORE FORMAT', value: '3-DECK CDJ-3000 / USB' },
    { label: 'STATE', value: '100% RHYTHM-DRIVEN' }
  ],
  socials: {
    instagram: 'https://instagram.com/easymanie',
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
 * Per-Vinyl / Per-Gig Stories & Side Tracklists
 * Keys match either exact filename fragments (case-insensitive) or Google Drive File IDs.
 * Any new video uploaded to Drive automatically gets a default entry and can be customized here.
 */
export const VINYL_OVERRIDES = {
  'benga x fred again': {
    title: 'Benga × Fred Again..',
    venue: 'BLR Basement Sweatbox',
    date: '2026 // PEAK HOUR',
    bpm: 140,
    vibeTag: 'UK DUBSTEP × GARAGE RELOAD',
    story:
      "When you drop Croydon's classic 2008 wobble weight straight underneath modern UK garage vocal euphoria, the whole floor snaps in half. Nobody expects the low-end switch until it hits.",
    tracklist: [
      { time: '00:00', artist: 'Benga & Coki', title: "Night (Original 12'' Dub)", bpm: 140 },
      { time: '00:14', artist: 'Fred again.. & Baby Keem', title: 'leavemealone (Club Stem Cut)', bpm: 140 },
      { time: '00:29', artist: 'Skream', title: 'Midnight Request Line (Tease Loop)', bpm: 140 }
    ]
  },
  'harder better ghode chitte kudiyan brown': {
    title: 'Harder Better × Ghode Chitte × Kudiyan Brown',
    venue: 'Packed House // Bangalore',
    date: '2026 // 1:30 AM',
    bpm: 128,
    vibeTag: '3-DECK FRENCH TOUCH × DESI FLIP',
    story:
      "Three tracks locked in the pocket at once: Daft Punk's vocoder grid driving the backbone while Punjabi hooks ride the off-beat snare. Pure unhinged smile energy in the room.",
    tracklist: [
      { time: '00:00', artist: 'Daft Punk', title: 'Harder, Better, Faster, Stronger (Acapella Loop)', bpm: 128 },
      { time: '00:11', artist: 'Punjabi Club Tool', title: 'Ghode Chitte (Percussive Edit)', bpm: 128 },
      { time: '00:24', artist: 'Desi Bass Flip', title: 'Brown Kudiyan (easymanie Live 3-Deck Blend)', bpm: 128 }
    ]
  },
  'gxdswork x eastern jam': {
    title: 'Gxdswork × Eastern Jam',
    venue: 'BLRMassive // Heavyweight Session',
    date: '2026 // MAIN ROOM',
    bpm: 145,
    vibeTag: 'CHASE & STATUS × BASS WEIGHT',
    story:
      "Eastern Jam's iconic tabla-and-synth lead is already nuclear on a proper club rig—flipping it into Gxdswork turns the front three rows into a moshpit within four bars.",
    tracklist: [
      { time: '00:00', artist: 'Chase & Status', title: 'Eastern Jam (VIP Intro)', bpm: 145 },
      { time: '00:16', artist: 'Gxdswork', title: 'Heavyweight Dub (Double-Drop Switch)', bpm: 145 },
      { time: '00:32', artist: 'Hamdi', title: 'Skanka (Percussion Tool)', bpm: 145 }
    ]
  },
  'woman x masakali amapiano': {
    title: 'Woman × Masakali (Amapiano Flip)',
    venue: 'Sundowner -> Night Transition // BLR',
    date: '2026 // GOLDEN HOUR',
    bpm: 114,
    vibeTag: 'DOJA CAT × A.R. RAHMAN LOG-DRUM',
    story:
      "The ultimate hip-shaking bridge between polyrhythmic South African log-drums, Doja Cat's bounce, and A.R. Rahman's timeless Masakali melody. Instant hands-up moment every single time.",
    tracklist: [
      { time: '00:00', artist: 'Doja Cat', title: 'Woman (3-Step Amapiano Drum Stem)', bpm: 114 },
      { time: '00:15', artist: 'A.R. Rahman / Mohit Chauhan', title: 'Masakali (Log-Drum Refix)', bpm: 114 },
      { time: '00:34', artist: 'Tyler ICU', title: 'Mnike (Sub-Bass Loop)', bpm: 114 }
    ]
  },
  'nasty girl smooth operatore': {
    title: 'Nasty Girl × Smooth Operator',
    venue: 'Late-Night Groove Room // BLR',
    date: '2026 // GROOVE POCKET',
    bpm: 124,
    vibeTag: 'SADE × B.I.G. SILKY TRANSITION',
    story:
      "Spunky and cheeky without losing the velvet groove—threading Sade's saxophone warmth straight into high-stepping club percussion.",
    tracklist: [
      { time: '00:00', artist: 'Sade', title: 'Smooth Operator (House Groove Edit)', bpm: 124 },
      { time: '00:18', artist: 'The Notorious B.I.G.', title: 'Nasty Girl (Club Acapella Cut)', bpm: 124 },
      { time: '00:35', artist: 'Kaytranada', title: '10% (Instrumental Loop)', bpm: 124 }
    ]
  },
  'nosleepbuddy x sir kholkar': {
    title: 'nosleepbuddy × Sir Kholkar',
    venue: 'Underground Selector Session // BLR',
    date: '2026 // 2:15 AM',
    bpm: 136,
    vibeTag: 'HOMEGROWN UNDERGROUND BASS',
    story:
      "Championing homegrown Indian underground producers at peak time. Fast, gritty, and built for dancers who stay locked till lights-on.",
    tracklist: [
      { time: '00:00', artist: 'nosleepbuddy', title: 'Club Tool 01', bpm: 136 },
      { time: '00:16', artist: 'Sir Kholkar', title: 'Percussive Weapon (Blend)', bpm: 136 }
    ]
  },
  kendrick: {
    title: 'Kendrick Lamar // Club Dubplate',
    venue: 'Peak-Time Floor // Bangalore',
    date: '2026 // CROWD ERUPTION',
    bpm: 130,
    vibeTag: 'WEST COAST BOUNCE × CLUB DRUMS',
    story:
      "Giving Kendrick's cadence a 130 BPM club spine so the whole room raps every bar while moving at double the speed.",
    tracklist: [
      { time: '00:00', artist: 'Kendrick Lamar', title: 'Not Like Us / Backseat Freestyle (Club Flip)', bpm: 130 },
      { time: '00:20', artist: 'Sammy Virji', title: 'Shella Verse (Drums Underneath)', bpm: 130 }
    ]
  },
  hush: {
    title: 'Hush // Late-Night Roller',
    venue: 'Dark Room Session // BLR',
    date: '2026 // 3:00 AM',
    bpm: 133,
    vibeTag: 'HYPNOTIC PERCUSSIVE ROLLER',
    story:
      "When the room is locked into a collective sweat and you don't need big festival drops—just relentless, rolling low-end tension.",
    tracklist: [
      { time: '00:00', artist: 'easymanie crate', title: 'Hush (133 BPM Club Edit)', bpm: 133 },
      { time: '00:22', artist: 'Overmono', title: 'Good Lies (Percussive Loop)', bpm: 133 }
    ]
  }
};

/**
 * Default stories & side-tracklists for the 4 Multi-Clip Gig Camera Batches (`5K0A...` & `C2564`)
 */
export const GIG_GROUP_DEFAULTS = {
  'BLRMassive // Peak-Time Basement Session I': {
    venue: 'BLRMassive 052 // Bangalore',
    date: 'MAY 2026',
    story:
      "No barrier between the booth and the front row. Everyone in the room was there for fast breaks, UK bass, and zero-pretense dancing—wheel it forward to any second and look at the crowd energy.",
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
      "That sweet spot past 2 AM where genre rules evaporate—bouncing from speed garage to Amapiano flips to classic hip-hop acapellas over 134 BPM drums.",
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
      "Up close on the decks—fast fader cuts, loop rolls, and reading the floor half a bar ahead.",
    tracklist: [
      { time: '00:00', artist: 'Skrillex, Fred again.., Flowdan', title: 'Rumble (Breaks Edit)', bpm: 140 },
      { time: '03:15', artist: 'Bicep', title: 'Glue (Breakbeat VIP)', bpm: 134 }
    ]
  }
};

/**
 * Curated Selector Crate (Used for Spotify Rotation & grounding the "Ask the Selector" LLM / Local Engine)
 */
export const SELECTOR_CRATE = [
  {
    id: 'crate-01',
    title: 'flight fm',
    artist: 'Joy Orbison',
    genre: 'UK Bass / 140',
    bpm: 138,
    energy: '9.8/10',
    moodTags: ['bass', '140', 'gritty', 'peak-time', 'sweatbox', 'uk bass', 'dark', 'heavy'],
    spotifyTrackId: '3K2S8c8fXPhT8A9V8f4S6T',
    spotifySearchQuery: 'Joy Orbison flight fm',
    selectorNote: 'That rattling sub-bass growl clears out any polite energy in the room immediately. Essential 1 AM weapon.'
  },
  {
    id: 'crate-02',
    title: 'Addicted (Decemberkid Breaks Edit)',
    artist: 'Decemberkid',
    genre: 'Breaks / Fast Club',
    bpm: 136,
    energy: '9.5/10',
    moodTags: ['breaks', 'breakbeat', 'fast', 'spunky', 'vocal', 'euphoric', 'hands-up'],
    spotifyTrackId: '4cOdK2wGLETKBW3PvgPWqT',
    spotifySearchQuery: 'Addicted Breaks Edit',
    selectorNote: 'Crispy rolling breakbeats with a vocal hook that locks the whole room into the same bounce.'
  },
  {
    id: 'crate-03',
    title: 'leavemealone',
    artist: 'Fred again.. & Baby Keem',
    genre: 'DnB / UKG Hybrid',
    bpm: 140,
    energy: '9.7/10',
    moodTags: ['ukg', 'dnb', 'fred again', 'fast', 'blend', 'vocal', 'hype', 'benga'],
    spotifyTrackId: '4n7jnSxVLd8QioibtTDBDq',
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
    spotifyTrackId: '0wP9fS0J9L9gW2jK3s1b2Z',
    spotifySearchQuery: 'Chase Status Eastern Jam',
    selectorNote: 'The gold standard for collision sets in Bangalore—classical Indian vocal & tabla riff into seismic sub weight.'
  },
  {
    id: 'crate-05',
    title: 'Masakali × Woman (Amapiano Log-Drum Flip)',
    artist: 'A.R. Rahman × Doja Cat (easymanie Edit)',
    genre: 'Amapiano / Desi Flip',
    bpm: 114,
    energy: '9.1/10',
    moodTags: ['amapiano', 'desi', 'bollywood', 'groovy', 'sundowner', 'bounce', 'singalong', 'spunky'],
    spotifyTrackId: '5HCyWlXZPP0y6Gqq8TgA20',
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
    spotifyTrackId: '6u7jPi22kF8CTQ3rb9DHE7',
    spotifySearchQuery: 'salute Wait For It',
    selectorNote: 'Pure sober euphoria—sprint-tempo French-touch-meets-Manchester piano chords that never miss.'
  },
  {
    id: 'crate-07',
    title: 'Skanka (VIP)',
    artist: 'Hamdi',
    genre: '140 / Percussive Bass',
    bpm: 140,
    energy: '9.9/10',
    moodTags: ['140', 'percussive', 'bass', 'dubstep', 'grime', 'basement', 'sweaty'],
    spotifyTrackId: '5X8kkUa82670289s7zP8yT',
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
    spotifyTrackId: '2xLMifQCjDGFmkHkpNLD9h',
    spotifySearchQuery: 'Nia Archives Baiana',
    selectorNote: 'Brazilian vocal chop chopped over 160 BPM jungle amen breaks—pure kinetic fuel.'
  },
  {
    id: 'crate-09',
    title: 'Smooth Operator (Club Groove Cut)',
    artist: 'Sade',
    genre: 'Groove / R&B Flip',
    bpm: 124,
    energy: '8.7/10',
    moodTags: ['groovy', 'smooth', 'rnb', 'classic', 'blend', 'warm-up', 'sexy'],
    spotifyTrackId: '1Hv1VTm8zeOeybub15mA2R',
    spotifySearchQuery: 'Sade Smooth Operator',
    selectorNote: 'Dropped with a crisp house kick and hip-hop acapella on Deck 3—timeless.'
  },
  {
    id: 'crate-10',
    title: 'Baddadan',
    artist: 'Chase & Status, Bou, Flowdan',
    genre: 'Drum & Bass / Rollers',
    bpm: 174,
    energy: '10/10',
    moodTags: ['dnb', 'drum and bass', 'massive', 'rave', 'peak-time', '174', 'anthem'],
    spotifyTrackId: '2ZWlPOoWh0626oTaHrnl2a',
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
    date: '2026 // LIVE SESSION',
    story:
      'Pure kinetic floor energy from the booth—load this vinyl onto the spindle and wheel forward or backward through the drop.',
    tracklist: [
      { time: '00:00', artist: 'easymanie', title: `${rawVinyl.title} (Live Club Dubplate)`, bpm: rawVinyl.bpm || 134 }
    ]
  };

  return {
    ...rawVinyl,
    title: matchedOverride?.title || rawVinyl.title,
    venue: matchedOverride?.venue || groupDefault.venue,
    date: matchedOverride?.date || groupDefault.date,
    bpm: matchedOverride?.bpm || rawVinyl.bpm || 134,
    vibeTag: matchedOverride?.vibeTag || rawVinyl.subtitle,
    story: matchedOverride?.story || groupDefault.story,
    tracklist: matchedOverride?.tracklist || groupDefault.tracklist
  };
}
