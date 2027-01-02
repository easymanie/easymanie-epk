/**
 * Human-Editable Overrides, Personal Meaning Titles for Clips, Gig Sets & Selector Crate
 * Keyed by immutable Google Drive IDs (with filename fallback) so re-syncing or renaming
 * files in Google Drive never breaks your gig groupings, posters, or stories.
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
    },
    // Section 1 Editorial Photos pinned by immutable Google Drive IDs
    editorialPhotoIds: {
      row1: '1rvtFdTKWEzAl22lJB7_FV8vnHHXi1NzF', // BLRMassive 052 smiling in the booth
      row2: '1Qpv_nhoWCl8OqcK5mGEQe4qbqY6pxuV7', // MassiveWeekender '26 Day 3
      row4: '1chGqu8RSe3XT3Z2i0HUcxOiVn-TY6j2L', // XO Night 2.0 @ Swing Lounge, HYD
      row5: '1trV3dvfW0NwMeyC92-TlsVOK7hb-5-zW'  // Besharam (marigold backdrop)
    }
  },
  stats: [
    { label: 'HOME BASE', value: 'BLR // IND' },
    { label: 'OPERATING TEMPO', value: '114 – 174 BPM' },
    { label: 'CORE FORMAT', value: '3-DECK CDJ-3000 / USB' },
    { label: 'STATE', value: '100% RHYTHM-DRIVEN' }
  ],
  socials: {
    blog: 'https://www.thehotchips.com/p/return-to-home-bass-1?utm_source=publication-search',
    instagram: 'https://instagram.com/easymaniesniper',
    youtube: 'https://www.youtube.com/playlist?list=PLdpIfdSb09_geYXGK7XT4AfxN1UWXg3T0',
    spotify: 'https://open.spotify.com',
    drivePressKit: 'https://drive.google.com/drive/folders/1tq5MIzCrCQqvSyd9xcdGNb0ChxdVABAW?usp=sharing',
    pressKitPdf: 'https://drive.google.com/file/d/14NwJxSihI4_f89PymH0zN-lOgE0rjb5H/view?usp=sharing',
    bookingEmail: 'mailto:manie.pranav@gmail.com?subject=Booking%20Inquiry%20%E2%80%94%20easymanie'
  },
  techRider: {
    decks: '2x – 3x Pioneer DJ CDJ-3000 (Linked via Pro DJ Link, latest firmware)',
    mixer: '1x Pioneer DJ DJM-A9 or DJM-900NXS2',
    monitoring: 'High-headroom booth monitors (stereo L/R at ear level + sub control on booth knob)',
    hospitality: 'Cold sparkling water, ginger ale, fresh hand towels, zero-nonsense stage clearance'
  }
};

/**
 * Per-Vinyl Overrides (`02 / my clips`) — keyed by Google Drive ID (and filename fallback)
 * Synced directly against `easymanie press kit Oct 26.pdf` and your Drive gig posters.
 */
export const VINYL_OVERRIDES = {
  // 01. Dec '26: Redline // 013 — Shaik & Friends @ Indiranagar Social (18 Dec '26)
  '1TU36faogLcJ_GbCizK0YN0LFQO2t1iUl': {
    meaningTitle: "redline // 013 — open-to-close dubstep pressure on indiranagar social's rig",
    blendSub: "Redline #013 (Dec '26) // Peekaboo",
    gigLabel: "Dec '26 • Redline #013 @ Indiranagar Social",
    venue: 'Indiranagar Social // BLR',
    date: '18 DEC 2026',
    bpm: 140,
    posterPhotoId: '1dDw7Itjk283xUQh7ncJBVSCH_7Suql0d',
    story:
      'Shaik & Friends open-to-close session at Indiranagar Social (DnB / Dub / UKG) alongside Psykid and Svysh — dropping heavy 140 Peekaboo weight into a locked floor.'
  },

  // 02. Nov '26: Redline // 012 — Svysh × Easymanie @ Indiranagar Social (14 Nov '26)
  '11h8jXMIOPZYf7w9RllNjqOmL4O8vM4Sf': {
    meaningTitle: 'redline // 012 — tearing into 160+ jungle breaks with svysh',
    blendSub: "Redline #012 (Nov '26) // Jungle Cut",
    gigLabel: "Nov '26 • Redline #012 @ Indiranagar Social",
    venue: 'Indiranagar Social (Ground Floor) // BLR',
    date: '14 NOV 2026',
    bpm: 165,
    posterPhotoId: '1QcLWelnqXXSovnbtxQtpf4PxrGH1tWn0',
    story:
      'B2B heat with Svysh on the Redline // 012 lineup alongside The Reasons, Evolve, Dwij, and Shaik × Rocketman — switching from deep dub into full-velocity jungle.'
  },

  // 03. Oct '26: XO Night 2.0 @ Swing Lounge, Hyderabad (09 Oct '26)
  '1ytxEkgol2WLRN3FcA-SPZbDrdzwwuzV6': {
    meaningTitle: 'xo night 2.0 — the weeknd all night long in hyderabad',
    blendSub: "XO Night 2.0 @ Swing Lounge HYD // The Weeknd Tribute",
    gigLabel: "Oct '26 • XO Night 2.0 @ Swing Lounge, Hyderabad",
    venue: 'Swing Lounge at The Loft, Hitech City // HYD',
    date: '09 OCT 2026',
    bpm: 120,
    posterPhotoId: '1n2rdxUWKpHDLkA-GBD5G1B81maRK_N76',
    story:
      'A tribute night dedicated to The Weeknd in Hyderabad (Feat. easymanie × Esskay) — where the lights stayed low, the whole room sang every word, and 2010s R&B met club weight.'
  },

  // 04. Jul '26: Redline #010 @ Indiranagar Social (4 Clips)
  '1Z2Pw6PfABvzumPBjKTRYic-exZyqLUXr': {
    meaningTitle: 'redline #010 — flipping crank that into bassline mayhem',
    blendSub: "Redline #010 (Jul '26) // Crank That",
    gigLabel: "Jul '26 • Redline #010 @ Indiranagar Social",
    venue: 'Redline #010 // Indiranagar Social, BLR',
    date: 'JUL 2026',
    bpm: 140,
    story:
      'Taking an unmistakable 2000s rap hook and slamming it over 140 BPM club drums at Redline #010.'
  },
  '1sG-rnThr3zs0EG2S9oQfFNRjfir6n9Ft': {
    meaningTitle: 'redline #010 — the longest, wildest unbroken run of the night',
    blendSub: "Redline #010 (Jul '26) // Best Clip Ever",
    gigLabel: "Jul '26 • Redline #010 @ Indiranagar Social",
    venue: 'Redline #010 // Indiranagar Social, BLR',
    date: 'JUL 2026',
    bpm: 145,
    story:
      'Peak-hour pandemonium at Redline #010 — when the booth and the front three rows are moving as one organism.'
  },
  '1mGqrMwrCp1C8fuJEh4WC8L6U2ppogsSa': {
    meaningTitle: 'redline #010 — colliding don toliver with kaali duniya at 142 bpm',
    blendSub: "Redline #010 (Jul '26) // Don Toliver × Kaali Duniya",
    gigLabel: "Jul '26 • Redline #010 @ Indiranagar Social",
    venue: 'Redline #010 // Indiranagar Social, BLR',
    date: 'JUL 2026',
    bpm: 142,
    story:
      'Blurring the line between Houston trap melodies and homegrown Indian underground bass weight at Redline #010.'
  },
  '1x7SidZ0kL_3WqRdinOB5X0LZvqmVFJVS': {
    meaningTitle: 'redline #010 — whiplash-inducing double drops in the sweatbox',
    blendSub: "Redline #010 (Jul '26) // Whiplash",
    gigLabel: "Jul '26 • Redline #010 @ Indiranagar Social",
    venue: 'Redline #010 // Indiranagar Social, BLR',
    date: 'JUL 2026',
    bpm: 144,
    story:
      'Three channels active on the mixer at Redline #010, snapping between vocal hooks and heavy basslines without letting the floor catch its breath.'
  },

  // 05. May '26: DnB India Bangalore Massive #052 (29 May '26 @ Indiranagar Social — 6 Clips)
  '1WJX9cmAoXGlwb4MLvepe2pclumhYTik9': {
    meaningTitle: 'bangalore massive #052 — croydon dubstep heritage on a d&b audiotechnik rig',
    blendSub: "DnB India BLRMassive #052 (May '26) // Benga",
    gigLabel: "May '26 • DnB India Bangalore Massive #052",
    venue: 'Indiranagar Social (Ground Floor) // BLR',
    date: '29 MAY 2026',
    bpm: 140,
    posterPhotoId: '1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI',
    story:
      'Sharing the #BangaloreMassive 052 bill with The Untitled One, Pia Collada, Savethefvce, and Cherrycola — letting classic Benga sub-weight rattle the D&B Audiotechnik rig.'
  },
  '17tU0CJNbjLRu1QsWfG9TdUeoyMmtUlhD': {
    meaningTitle: 'bangalore massive #052 — burning the bridges down at peak hour',
    blendSub: "DnB India BLRMassive #052 (May '26) // Burn Dem Bridges",
    gigLabel: "May '26 • DnB India Bangalore Massive #052",
    venue: 'Indiranagar Social (Ground Floor) // BLR',
    date: '29 MAY 2026',
    bpm: 142,
    posterPhotoId: '1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI',
    story:
      'Holding the tension across the breakdown before unleashing Burn Dem Bridges to a packed ground floor at Indiranagar Social.'
  },
  '19Dzzk6aDNqX5cBSkA1Rn_eBzVGIgfuoQ': {
    meaningTitle: 'bangalore massive #052 — no barrier between the booth and the front row',
    blendSub: "DnB India BLRMassive #052 (May '26) // Display Only",
    gigLabel: "May '26 • DnB India Bangalore Massive #052",
    venue: 'Indiranagar Social (Ground Floor) // BLR',
    date: '29 MAY 2026',
    bpm: 138,
    posterPhotoId: '1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI',
    story:
      'Right up against the crowd at BLRMassive 052 — when the booth and the dancefloor lock into the exact same pocket.'
  },
  '1_-NarUONPQNElxIshf3XfBstT_Xb4LLv': {
    meaningTitle: 'bangalore massive #052 — pure rhythm, zero chemicals needed',
    blendSub: "DnB India BLRMassive #052 (May '26) // Epoch",
    gigLabel: "May '26 • DnB India Bangalore Massive #052",
    venue: 'Indiranagar Social (Ground Floor) // BLR',
    date: '29 MAY 2026',
    bpm: 140,
    posterPhotoId: '1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI',
    story:
      'Fast-paced, spunky, and completely given to the drum pocket on the #BangaloreMassive 052 system.'
  },
  '1ZH60HVoE-fAKCyg2wDXhZTfiYR9uKyxQ': {
    meaningTitle: 'bangalore massive #052 — hands up before the second bar even lands',
    blendSub: "DnB India BLRMassive #052 (May '26) // Killa Klassic",
    gigLabel: "May '26 • DnB India Bangalore Massive #052",
    venue: 'Indiranagar Social (Ground Floor) // BLR',
    date: '29 MAY 2026',
    bpm: 140,
    posterPhotoId: '1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI',
    story:
      'That split-second recognition across the floor right as Killa Klassic teases in the mix at BLRMassive 052.'
  },
  '1_A7QF6xhbFSJGYwtebfJuASBUfwIYDN5': {
    meaningTitle: 'bangalore massive #052 — the reload the front row begged for twice',
    blendSub: "DnB India BLRMassive #052 (May '26) // Morbid",
    gigLabel: "May '26 • DnB India Bangalore Massive #052",
    venue: 'Indiranagar Social (Ground Floor) // BLR',
    date: '29 MAY 2026',
    bpm: 142,
    posterPhotoId: '1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI',
    story:
      'When a bassline switch hits so hard at #BangaloreMassive 052 the only respectful thing to do is wheel it back.'
  },

  // 06. May '26: Aqua Sunday Sundowner @ The Park, Bengaluru (Photo-Only Vinyl!)
  '1gzHMK1v-t5q1GZoAg-gkpp_GNecSnulg': {
    meaningTitle: 'aqua sunday sundowner — r&b, amapiano & hip-hop poolside b2b with shor bagh',
    blendSub: "Aqua Sunday Sundowner (May '26) // B2B Shor Bagh [Poster Archive]",
    gigLabel: "May '26 • Aqua Sunday Sundowner @ The Park, BLR",
    venue: 'Aqua @ The Park // Bengaluru',
    date: '24 MAY 2026',
    bpm: 118,
    posterPhotoId: '1gzHMK1v-t5q1GZoAg-gkpp_GNecSnulg',
    story:
      'Golden-hour sundowner B2B with Shor Bagh at Aqua, The Park Bengaluru — trading R&B cuts, Amapiano log-drums, and 2010s hip-hop from 5 PM into the night.'
  },

  // 07. Mar '26: DnB India Massive Weekender '26, Day 3 @ Koramangala Social (3 Clips)
  '1OTHQGeHXjZvhzfn4EFr0iSlJRQWHcTpD': {
    meaningTitle: "massive weekender '26 day 3 — flipping chop suey into full-throttle dnb",
    blendSub: "DnB India Massive Weekender '26 (Mar '26) // Chop Suey",
    gigLabel: "Mar '26 • DnB India Massive Weekender, Day 3",
    venue: 'Koramangala Social // BLR',
    date: '08 MAR 2026',
    bpm: 172,
    posterPhotoId: '1ICmVQVzeUbt7RjfndEtQt99JtGR8i6WC',
    story:
      'Day 3 of DnBIndia × Social Sundowner alongside Tapan Raj (MIDIval Punditz), The Untitled One, and Rasa — closing the room with every hand in the air.'
  },
  '1R5vJNkCM_JEK-TPTcq_s7ioHCr32RsZC': {
    meaningTitle: "massive weekender '26 day 3 — when the whole room leans into the switch together",
    blendSub: "DnB India Massive Weekender '26 (Mar '26) // Pythons",
    gigLabel: "Mar '26 • DnB India Massive Weekender, Day 3",
    venue: 'Koramangala Social // BLR',
    date: '08 MAR 2026',
    bpm: 168,
    posterPhotoId: '1ICmVQVzeUbt7RjfndEtQt99JtGR8i6WC',
    story:
      'No main-stage pretense on Day 3 of Massive Weekender — just heavy rollers, sweat, and collective release at Koramangala Social.'
  },
  '1nccCJrL-LAeLUrgslYm3V88O8_pQgq_8': {
    meaningTitle: "massive weekender '26 day 3 — brat club edits colliding with breakbeat pressure",
    blendSub: "DnB India Massive Weekender '26 (Mar '26) // XCX",
    gigLabel: "Mar '26 • DnB India Massive Weekender, Day 3",
    venue: 'Koramangala Social // BLR',
    date: '08 MAR 2026',
    bpm: 160,
    posterPhotoId: '1ICmVQVzeUbt7RjfndEtQt99JtGR8i6WC',
    story:
      'Blurring pop sensibility and underground drum weight during the Massive Weekender Day 3 sundowner.'
  },

  // 08. Feb '26: Redline #005 Open Decks (1 Clip)
  '1Se_e_Xs8ckpZfdW52Fkd0cvsgYjkUwf8': {
    meaningTitle: 'redline #005 open decks — putting homegrown underground raga weapons on the loudest rig',
    blendSub: "Redline #005 Open Decks (Feb '26) // Raga (nosleepbuddy × Sir Kholkar)",
    gigLabel: "Feb '26 • Redline #005 Open Decks",
    venue: 'Redline #005 // Indiranagar Social, BLR',
    date: 'FEB 2026',
    bpm: 136,
    story:
      'Stepping up to the Redline open decks and backing homegrown Indian underground producers at peak volume.'
  },

  // 09. Oct '25: Bass Essence v4 Contest Winner – Opened for the Night (Photo-Only Vinyl!)
  '1cYyBAzkUILKaK7FsuuXLIcicdvZduTqd': {
    meaningTitle: 'bass essence v4 — winning the dj contest & opening the night under the lasers',
    blendSub: "Bass Essence v4 (Oct '25) // Contest Winner Opening Set [Photo Archive]",
    gigLabel: "Oct '25 • Bass Essence v4 Contest Winner",
    venue: 'Social // BLR',
    date: 'OCT 2025',
    bpm: 140,
    posterPhotoId: '1cYyBAzkUILKaK7FsuuXLIcicdvZduTqd',
    story:
      'Winning the Bass Essence v4 contest and setting the tone as opener for the night — locked in on the 4-deck setup under the red laser grid (shot by @_aarondawn_).'
  },

  // 10. Apr '25: Opener for Besharam, the desi IP of boh!b (3 Clips)
  '1_TgNHJ31TmEMxPu1qHRrpgdDOO-YJYdG': {
    meaningTitle: 'besharam ’25 — three decks locked: daft punk vocoders × karan aujla',
    blendSub: "Besharam '25 (Apr '25) // Daft Punk + Karan Aujla",
    gigLabel: "Apr '25 • Opener for Besharam (boh!b Desi IP)",
    venue: "Besharam by boh!b // BLR",
    date: 'APR 2025',
    bpm: 128,
    posterPhotoId: '1trV3dvfW0NwMeyC92-TlsVOK7hb-5-zW',
    story:
      "Opening for boh!b's flagship desi party Besharam — French Touch vocoders driving the grid while Punjabi hooks ride the off-beat snare on Deck 3."
  },
  '1i-1mXo5c83tXpQgdwZTFD4iQL0q_AOWl': {
    meaningTitle: 'besharam ’25 — sade’s velvet saxophone sliding into biggie & club groove',
    blendSub: "Besharam '25 (Apr '25) // Nasty Girl × Smooth Operator",
    gigLabel: "Apr '25 • Opener for Besharam (boh!b Desi IP)",
    venue: "Besharam by boh!b // BLR",
    date: 'APR 2025',
    bpm: 124,
    posterPhotoId: '1trV3dvfW0NwMeyC92-TlsVOK7hb-5-zW',
    story:
      'Silky, cheeky, and right in the pocket during the Besharam opening set — letting Smooth Operator glide underneath Nasty Girl.'
  },
  '10Pg9io4yrtYGQErBpTuTQM1s1SNgicwF': {
    meaningTitle: 'besharam ’25 — turning a nostalgic bollywood memory into an amapiano log-drum choir',
    blendSub: "Besharam '25 (Apr '25) // Woman × Masakali (Amapiano Flip)",
    gigLabel: "Apr '25 • Opener for Besharam (boh!b Desi IP)",
    venue: "Besharam by boh!b // BLR",
    date: 'APR 2025',
    bpm: 114,
    posterPhotoId: '1trV3dvfW0NwMeyC92-TlsVOK7hb-5-zW',
    story:
      "Threading South African Amapiano log-drums and Doja Cat's bounce underneath A.R. Rahman's Masakali at Besharam — the whole floor sang every word."
  },

  // 11. Nov '24: Opener, Backdoor Parade @ Summer House (Photo-Only Vinyl!)
  '1u-3NBHq8j1iXclvWeduZYS61eH72KJoa': {
    meaningTitle: 'backdoor parade @ summer house — early delhi booth roots & 3-deck transitions',
    blendSub: "Backdoor Parade @ Summer House (Nov '24) // Opening Set [Photo Archive]",
    gigLabel: "Nov '24 • Opener, Backdoor Parade @ Summer House",
    venue: 'Summer House Cafe // New Delhi',
    date: 'NOV 2024',
    bpm: 126,
    posterPhotoId: '1u-3NBHq8j1iXclvWeduZYS61eH72KJoa',
    story:
      'Opening for Backdoor Parade at Summer House in Delhi — the exact photo featured on the cover of the Press Kit PDF, where my Delhi club chapters took flight.'
  },

  // 12. Sep '24: Supporting DJ for Flipside Vol 1 (headlined by Dhanji and The Siege) @ Nehru Place Social
  '1U3Kq60LaY6OJ_f5EoaszUeiCdLsJp1lg': {
    meaningTitle: 'flipside vol 1 @ nehru place social — sharing a bill with dhanji & the siege',
    blendSub: "Flipside Vol 1 (Sep '24) // Supporting Set @ Nehru Place Social",
    gigLabel: "Sep '24 • Flipside Vol 1 (Dhanji & The Siege) @ Nehru Place Social",
    venue: 'Nehru Place Social // New Delhi',
    date: 'SEP 2024',
    bpm: 132,
    story:
      'Supporting DJ set for Flipside Vol 1 at Nehru Place Social (headlined by Dhanji and The Siege) — full circle from writing about Delhi hip-hop on Hot Chips to warming up the room for the culture.'
  },

  // 13. Signature Blends & Dubplates (4 Clips)
  '1KL4HjVvltVhziUFkAYtuAT_WfjpTIDY7': {
    meaningTitle: 'when 2008 croydon met 2024 london in a bangalore basement',
    blendSub: 'Signature Blend // Benga × Fred Again..',
    gigLabel: 'Signature Blend • UK Dubstep × Garage Pressure',
    venue: 'BLR Club Dubplate',
    date: 'DUBPLATE',
    bpm: 140,
    story:
      'The exact second the room realized a 16-year-old Benga & Coki dubstep bassline could sit underneath Fred again.. & Baby Keem and tear the ceiling off.'
  },
  '1aRX7oN2kKeiAaajgpab5A5XGw15iSOui': {
    meaningTitle: 'the drop that turned the front three rows into a pit',
    blendSub: 'Signature Blend // Gxdswork × Eastern Jam',
    gigLabel: 'Signature Blend • Chase & Status × Heavyweight Bass',
    venue: 'BLR Club Dubplate',
    date: 'DUBPLATE',
    bpm: 145,
    story:
      "Eastern Jam's tabla-and-synth lead is already nuclear on a proper rig — flipping it into Gxdswork made the whole front row lose their minds in four bars."
  },
  '1mAARsQF_PI2jFvCumsuO_tLV-8oT3Ihp': {
    meaningTitle: '3 am eyes-closed rhythm when nobody wants to go home',
    blendSub: 'Signature Blend // Hush (Late-Night Roller)',
    gigLabel: 'Signature Blend • Hypnotic Percussive Club Roller',
    venue: 'BLR Club Dubplate',
    date: 'DUBPLATE',
    bpm: 133,
    story:
      "Past 3 AM when you don't need big festival build-ups — just relentless, hypnotic percussive tension and a well-timed spinback."
  },
  '1J30c9dZsYWgc02fYx6M7JiBPzivSmwWa': {
    meaningTitle: 'every voice in the room shouting the bar at 130 bpm',
    blendSub: 'Signature Blend // Kendrick Lamar Club Refix',
    gigLabel: 'Signature Blend • West Coast Rhythm × Peak-Time Refix',
    venue: 'BLR Club Dubplate',
    date: 'DUBPLATE',
    bpm: 130,
    story:
      "Giving Kendrick's cadence a 130 BPM club spine so the whole room raps every syllable while dancing at double speed."
  }
};

/**
 * Synced Gig Sets for Section 3 (`03 / my sets`) — Video Sets First, Then Photo-Only Gig Sets
 */
export const GIG_GROUP_DEFAULTS = {
  "Dec '26 // Redline #013 (Indiranagar Social)": {
    venue: 'Redline // 013 — Shaik & Friends @ Indiranagar Social, BLR',
    date: '18 DEC 2026',
    posterPhotoId: '1dDw7Itjk283xUQh7ncJBVSCH_7Suql0d',
    story:
      'Open-to-close DnB / Dub / UKG pressure at Indiranagar Social alongside Shaik, Psykid, and Svysh.',
    tracklist: [
      { time: '00:00', artist: 'Peekaboo', title: '140 Dubstep Weapon (Redline Cut)', bpm: 140 },
      { time: '03:20', artist: 'Hamdi × Taiki Nulight', title: 'Skanka / Counting VIP', bpm: 140 }
    ]
  },
  "Nov '26 // Redline #012 (Svysh × easymanie)": {
    venue: 'Redline // 012 @ Indiranagar Social (Ground Floor), BLR',
    date: '14 NOV 2026',
    posterPhotoId: '1QcLWelnqXXSovnbtxQtpf4PxrGH1tWn0',
    story:
      'Svysh × easymanie B2B session on the Redline // 012 bill — bridging gritty 140 dubstep into rapid-fire 165 BPM jungle breaks.',
    tracklist: [
      { time: '00:00', artist: 'Nia Archives', title: 'Jungle Roller (Redline B2B Cut)', bpm: 165 },
      { time: '04:10', artist: 'Chase & Status', title: 'Baddadan / Duppy', bpm: 174 }
    ]
  },
  "Oct '26 // XO Night 2.0 @ Swing Lounge, HYD": {
    venue: 'XO Night 2.0 @ Swing Lounge at The Loft, Hitech City, Hyderabad',
    date: '09 OCT 2026',
    posterPhotoId: '1n2rdxUWKpHDLkA-GBD5G1B81maRK_N76',
    story:
      'A tribute night dedicated to The Weeknd (Feat. easymanie × Esskay) in Hyderabad — weaving dark XO R&B classics with club bounce.',
    tracklist: [
      { time: '00:00', artist: 'The Weeknd', title: 'House of Balloons / Kiss Land Club Blend', bpm: 120 },
      { time: '04:00', artist: 'The Weeknd', title: 'Timeless / Often (HYD Edit)', bpm: 122 }
    ]
  },
  "Jul '26 // Redline #010 (Indiranagar Social)": {
    venue: 'Redline #010 @ Indiranagar Social, BLR',
    date: 'JUL 2026',
    story:
      'Four high-voltage cuts from Redline #010 — colliding Don Toliver with Kaali Duniya, flipping Crank That, and pushing the sweatbox past 144 BPM.',
    tracklist: [
      { time: '00:00', artist: 'Don Toliver × Kaali Duniya', title: 'Redline 142 Collision', bpm: 142 },
      { time: '03:15', artist: 'Soulja Boy', title: 'Crank That (140 Bassline Flip)', bpm: 140 },
      { time: '06:30', artist: 'easymanie crate', title: 'Whiplash (Peak-Hour Cut)', bpm: 144 }
    ]
  },
  "May '26 // DnB India Bangalore Massive #052": {
    venue: 'DnB India #BangaloreMassive 052 @ Indiranagar Social, BLR',
    date: '29 MAY 2026',
    posterPhotoId: '1dTJr6baiBTOcLrLCiJe1_NqVB54GZESI',
    story:
      'On the #BangaloreMassive 052 lineup alongside The Untitled One, Pia Collada, Savethefvce, and Cherrycola on the D&B Audiotechnik soundsystem.',
    tracklist: [
      { time: '00:00', artist: 'Benga', title: 'Croydon Dub Weight', bpm: 140 },
      { time: '03:40', artist: 'Skin On Skin', title: 'Burn Dem Bridges (BLRMassive Cut)', bpm: 142 },
      { time: '07:10', artist: 'easymanie selection', title: 'Display Only / Epoch / Killa Klassic / Morbid', bpm: 140 }
    ]
  },
  "Mar '26 // DnB India Massive Weekender, Day 3": {
    venue: "DnB India Massive Weekender '26 Day 3 @ Koramangala Social, BLR",
    date: '08 MAR 2026',
    posterPhotoId: '1ICmVQVzeUbt7RjfndEtQt99JtGR8i6WC',
    story:
      'Day 3 of Massive Weekender 2026 (DnBIndia × Social Sundowner) alongside Tapan Raj (MIDIval Punditz), The Untitled One, and Rasa.',
    tracklist: [
      { time: '00:00', artist: 'System Of A Down', title: 'Chop Suey (DnB Bootleg)', bpm: 172 },
      { time: '03:50', artist: 'easymanie crate', title: 'Pythons', bpm: 168 },
      { time: '07:20', artist: 'Charli XCX', title: 'Club Classics / XCX Edit', bpm: 160 }
    ]
  },
  "Feb '26 // Redline #005 Open Decks": {
    venue: 'Redline #005 Open Decks @ Indiranagar Social, BLR',
    date: 'FEB 2026',
    story:
      'Open decks session at Redline #005 — testing homegrown underground blends (nosleepbuddy × Sir Kholkar) on a loud club system.',
    tracklist: [
      { time: '00:00', artist: 'nosleepbuddy × Sir Kholkar', title: 'Raga Underground Blend', bpm: 136 }
    ]
  },
  "Apr '25 // Besharam (boh!b Desi IP)": {
    venue: "Besharam (boh!b's Desi IP) // Opener",
    date: 'APR 2025',
    posterPhotoId: '1trV3dvfW0NwMeyC92-TlsVOK7hb-5-zW',
    story:
      "Opening set for boh!b's desi club night Besharam — three-way blends across Daft Punk × Karan Aujla, Sade × Biggie, and Doja Cat × Masakali Amapiano.",
    tracklist: [
      { time: '00:00', artist: 'Daft Punk × Karan Aujla', title: 'Harder Better × Ghode Chitte × Kudiyan Brown', bpm: 128 },
      { time: '03:30', artist: 'Sade × Notorious B.I.G.', title: 'Nasty Girl × Smooth Operator', bpm: 124 },
      { time: '06:45', artist: 'Doja Cat × A.R. Rahman', title: 'Woman × Masakali (Amapiano Flip)', bpm: 114 }
    ]
  },
  "Sep '24 // Flipside Vol 1 @ Nehru Place Social": {
    venue: 'Flipside Vol 1 (headlined by Dhanji & The Siege) @ Nehru Place Social, Delhi',
    date: 'SEP 2024',
    story:
      'Supporting DJ set for Flipside Vol 1 at Nehru Place Social, warming up the stage for Dhanji and The Siege.',
    tracklist: [
      { time: '00:00', artist: 'easymanie', title: 'Flipside Vol 1 Live Set Cut', bpm: 132 }
    ]
  },
  'Signature Blends & Dubplates': {
    venue: 'Studio & Club Dubplates // BLR',
    date: 'ARCHIVE BLENDS',
    story:
      'Cross-continent collisions between UK dubstep, garage, hip-hop, and Indian sounds.',
    tracklist: [
      { time: '00:00', artist: 'Benga & Coki × Fred again..', title: 'Night × leavemealone', bpm: 140 },
      { time: '03:10', artist: 'Chase & Status', title: 'Gxdswork × Eastern Jam', bpm: 145 },
      { time: '06:20', artist: 'Kendrick Lamar', title: '130 BPM Club Dubplate', bpm: 130 },
      { time: '09:00', artist: 'easymanie crate', title: 'Hush (133 BPM Roller)', bpm: 133 }
    ]
  },
  "May '26 // Aqua Sunday Sundowner (The Park, BLR)": {
    venue: 'Aqua Sunday Sundowner @ The Park, Bengaluru (B2B Shor Bagh)',
    date: '24 MAY 2026',
    posterPhotoId: '1gzHMK1v-t5q1GZoAg-gkpp_GNecSnulg',
    story:
      'Poolside sundowner B2B with Shor Bagh at Aqua, The Park — R&B, Amapiano log-drums, and hip-hop grooves from 5 PM onwards.',
    tracklist: [
      { time: '00:00', artist: 'Amapiano × R&B Selection', title: 'Aqua Sundowner B2B Groove', bpm: 116 }
    ]
  },
  "Oct '25 // Bass Essence v4 (Contest Winner)": {
    venue: 'Bass Essence v4 (Contest Winner – Opened for the Night)',
    date: 'OCT 2025',
    posterPhotoId: '1cYyBAzkUILKaK7FsuuXLIcicdvZduTqd',
    story:
      'Won the Bass Essence v4 DJ contest and opened the night under the lasers.',
    tracklist: [
      { time: '00:00', artist: 'easymanie', title: 'Bass Essence v4 Opening Set', bpm: 140 }
    ]
  },
  "Nov '24 // Backdoor Parade @ Summer House": {
    venue: 'Backdoor Parade @ Summer House Cafe, New Delhi',
    date: 'NOV 2024',
    posterPhotoId: '1u-3NBHq8j1iXclvWeduZYS61eH72KJoa',
    story:
      'Opening set for Backdoor Parade at Summer House in Delhi.',
    tracklist: [
      { time: '00:00', artist: 'easymanie', title: 'Summer House Opening Selections', bpm: 126 }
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
  // 1. Direct match by immutable Google Drive ID first
  let matchedOverride = VINYL_OVERRIDES[rawVinyl.id] || null;

  // 2. Fallback match by filename substring if a new file is uploaded
  if (!matchedOverride) {
    const lowerName = (rawVinyl.fileName || '').toLowerCase();
    for (const [key, val] of Object.entries(VINYL_OVERRIDES)) {
      if (lowerName.includes(key.toLowerCase())) {
        matchedOverride = val;
        break;
      }
    }
  }

  const groupDefault = GIG_GROUP_DEFAULTS[rawVinyl.gigGroup] || {
    venue: 'Bangalore Club Archive // BLR',
    date: 'LIVE SESSION',
    story: 'Load this vinyl onto the platter to inspect the gig moment.',
    tracklist: [
      { time: '00:00', artist: 'easymanie', title: `${rawVinyl.title} (Live Club Dubplate)`, bpm: rawVinyl.bpm || 138 }
    ]
  };

  const posterPhotoId = matchedOverride?.posterPhotoId || rawVinyl.posterPhotoId || groupDefault.posterPhotoId || null;
  const posterUrl = posterPhotoId
    ? `./public/media/posters/${posterPhotoId}.jpg`
    : rawVinyl.posterUrl || `./public/media/posters/${rawVinyl.id}.jpg`;

  const playUrl =
    (rawVinyl.mediaType || 'video') === 'photo'
      ? rawVinyl.localUrl
      : rawVinyl.playUrl || `./public/media/cuts/${rawVinyl.id}.mp4`;

  return {
    ...rawVinyl,
    mediaType: rawVinyl.mediaType || 'video',
    playUrl,
    posterPhotoId,
    posterUrl,
    gigLabel: matchedOverride?.gigLabel || rawVinyl.gigGroup || 'Live Gig Selection',
    meaningTitle: matchedOverride?.meaningTitle || rawVinyl.title.toLowerCase(),
    blendSub: matchedOverride?.blendSub || rawVinyl.title,
    title: matchedOverride?.meaningTitle || rawVinyl.title,
    venue: matchedOverride?.venue || groupDefault.venue,
    date: matchedOverride?.date || groupDefault.date,
    bpm: matchedOverride?.bpm || rawVinyl.bpm || 138,
    story: matchedOverride?.story || groupDefault.story,
    tracklist: matchedOverride?.tracklist || groupDefault.tracklist
  };
}
