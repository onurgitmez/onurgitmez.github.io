// Golden Groove Records: you run a record label. Sign artists, develop them over several albums,
// release EPs, albums and double albums, tour, win awards and outsell the rival labels.
(function (root) {
const ERAS = [
  { name: 'Shellac', year: 1920, icon: '🎙️', market: 40e3, albums: 0, fame: 0, gold: 0 },
  { name: 'Radio', year: 1930, icon: '📻', market: 160e3, albums: 4, fame: 25, gold: 0 },
  { name: 'Vinyl', year: 1950, icon: '🎶', market: 640e3, albums: 9, fame: 70, gold: 1 },
  { name: 'Stadium', year: 1970, icon: '🎸', market: 2.6e6, albums: 16, fame: 140, gold: 3 },
  { name: 'CD', year: 1985, icon: '💿', market: 11e6, albums: 26, fame: 240, gold: 6 },
  { name: 'MP3', year: 1999, icon: '🎧', market: 45e6, albums: 40, fame: 380, gold: 10 },
  { name: 'Streaming', year: 2012, icon: '📱', market: 180e6, albums: 56, fame: 560, gold: 15 },
  { name: 'Virtual', year: 2030, icon: '🥽', market: 720e6, albums: 76, fame: 800, gold: 22 }
];
// season: 0 spring, 1 summer, 2 autumn, 3 winter
const GENRES = {
  folk:       { name: 'Folk', icon: '🪕', era: 0, season: 0, hue: 90 },
  blues:      { name: 'Blues', icon: '🌙', era: 0, season: 2, hue: 220 },
  jazz:       { name: 'Jazz', icon: '🎷', era: 0, season: 3, hue: 35 },
  classical:  { name: 'Classical', icon: '🎻', era: 0, season: 3, hue: 45 },
  swing:      { name: 'Swing', icon: '🕺', era: 1, season: 1, hue: 15 },
  country:    { name: 'Country', icon: '🤠', era: 1, season: 0, hue: 30 },
  gospel:     { name: 'Gospel', icon: '⛪', era: 1, season: 3, hue: 280 },
  latin:      { name: 'Latin', icon: '💃', era: 1, season: 1, hue: 5 },
  rocknroll:  { name: 'Rock & Roll', icon: '🎸', era: 2, season: 1, hue: 0 },
  soul:       { name: 'Soul', icon: '💜', era: 2, season: 2, hue: 300 },
  reggae:     { name: 'Reggae', icon: '🌴', era: 2, season: 1, hue: 130 },
  rock:       { name: 'Rock', icon: '🤘', era: 3, season: 2, hue: 10 },
  disco:      { name: 'Disco', icon: '🪩', era: 3, season: 1, hue: 320 },
  funk:       { name: 'Funk', icon: '🕶️', era: 3, season: 1, hue: 60 },
  punk:       { name: 'Punk', icon: '🧷', era: 3, season: 2, hue: 350 },
  pop:        { name: 'Pop', icon: '🎤', era: 4, season: 1, hue: 340 },
  hiphop:     { name: 'Hip-Hop', icon: '🧢', era: 4, season: 2, hue: 50 },
  rnb:        { name: 'R&B', icon: '🌹', era: 4, season: 3, hue: 330 },
  metal:      { name: 'Metal', icon: '⛓️', era: 4, season: 3, hue: 250 },
  electronic: { name: 'Electronic', icon: '🎛️', era: 5, season: 1, hue: 190 },
  kpop:       { name: 'K-Pop', icon: '💖', era: 5, season: 3, hue: 310 },
  indie:      { name: 'Indie', icon: '🌿', era: 6, season: 0, hue: 150 },
  afrobeats:  { name: 'Afrobeats', icon: '🥁', era: 6, season: 1, hue: 25 },
  hyperpop:   { name: 'Hyperpop', icon: '🌈', era: 7, season: 1, hue: 290 }
};
// what you are making: more tracks sell more, but only strong writers can fill a double album
const FORMATS = [
  { id: 'ep', name: 'EP', tracks: 5, cost: 0.45, gross: 0.5, q: 3, weeks: 3 },
  { id: 'lp', name: 'Album', tracks: 11, cost: 1, gross: 1, q: 0, weeks: 6 },
  { id: 'dbl', name: 'Double album', tracks: 20, cost: 1.75, gross: 1.5, q: 0, weeks: 10 },
  { id: 'hits', name: 'Greatest hits', tracks: 16, cost: 0, gross: 0.85, q: 0, weeks: 0, hidden: true }
];
// gross = sales multiplier for an unknown act; fans = how much of it a famous one adds (at 100 stardom).
// So a big budget only pays off with a big name.
const BUDGETS = [
  { name: 'Garage demo', note: 'For unknown acts', cost: 0.12, gross: 0.72, fans: 0.1, q: -6, wk: 0.7 },
  { name: 'Studio sessions', note: 'Safe for newcomers', cost: 0.5, gross: 1.08, fans: 0.45, q: 0, wk: 1 },
  { name: 'Full production', note: 'For rising stars', cost: 1.25, gross: 1.18, fans: 0.95, q: 4, wk: 1.4 },
  { name: 'Superstar production', note: 'Only for big names', cost: 2.9, gross: 0.95, fans: 2.0, q: 7, wk: 1.9 }
];
// Chart-friendly lives off the artist's fame, artistic off their writing.
const SOUNDS = [
  { name: 'Chart-friendly', note: 'Pays off with famous artists', q: -3, gross: 0.88, star: 0.36, writing: 0, legs: -1, mood: -4 },
  { name: 'Balanced', note: 'A bit of both', q: 0, gross: 1, star: 0, writing: 0, legs: 0, mood: 0 },
  { name: 'Artistic', note: 'Pays off with strong writers, sells for longer', q: 4, gross: 0.57, star: 0, writing: 0.6, legs: 3, mood: 5 }
];
// quality = how much a great record adds by itself, fans = how much a famous name adds
const MARKETING = [
  { name: 'Word of mouth', note: 'Great records spread by themselves', cost: 0, gross: 0.6, quality: 0.6, fans: 0 },
  { name: 'Posters', note: 'A little push for anyone', cost: 0.12, gross: 0.9, quality: 0.35, fans: 0.1 },
  { name: 'Radio plays', note: 'For good songs and rising stars', cost: 0.35, gross: 1.02, quality: 0.3, fans: 0.45 },
  { name: 'Global campaign', note: 'Only for big names', cost: 0.9, gross: 0.95, quality: 0.1, fans: 1.05 }
];
const CROWD = 0.12;   // every other record of yours on the charts takes this much attention away
const TOURS = [
  { name: 'Club tour', weeks: 4, cost: 0.08, income: 1.6, fatigue: 25, boost: 0.25, star: 3, minStar: 0, minAlbums: 1 },
  { name: 'Arena tour', weeks: 8, cost: 0.3, income: 2.8, fatigue: 50, boost: 0.55, star: 6, minStar: 45, minAlbums: 2 }
];
const CERTS = [
  { name: 'Gold', icon: '🥇', at: 3 },
  { name: 'Platinum', icon: '💿', at: 7 },
  { name: 'Diamond', icon: '💎', at: 16 }
];
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const FACILITIES = {
  studios:  { name: 'Recording Studios', icon: '🎚️', base: 90e3, max: 5, text: l => `${1 + l} album${l ? 's' : ''} can be recorded at once` },
  ar:       { name: 'A&R Department', icon: '🔎', base: 35e3, max: 7, text: l => l ? `Better new artists, scouting is cheaper, and you can see their potential` : 'Scouts find better artists. Unlocks seeing potential' },
  writers:  { name: 'Songwriting Camp', icon: '🎹', base: 30e3, max: 7, text: l => `Album quality +${l * 1.5}` },
  promo:    { name: 'Promo Office', icon: '📣', base: 35e3, max: 7, text: l => `Sales +${l * 3}%` },
  academy:  { name: 'Music Academy', icon: '🎓', base: 30e3, max: 7, text: l => `Fees -${l * 4}%, artists improve faster` },
  pressing: { name: 'Pressing Plant', icon: '🏭', base: 40e3, max: 7, text: l => `Recording and pressing costs -${l * 4}%` },
  shops:    { name: 'Distribution Network', icon: '🚚', base: 60e3, max: 7, text: l => `You keep ${55 + l * 3}% of sales` },
  booking:  { name: 'Booking Agency', icon: '🎟️', base: 45e3, max: 7, text: l => `Tour income +${l * 15}%, artists tire ${l * 6}% less` },
  catalog:  { name: 'Back Catalogue', icon: '🗄️', base: 50e3, max: 7, text: l => l ? `Old albums earn ${(l * 0.12).toFixed(2)}% of their sales every week` : 'Earn money from your old albums' }
};
const FIRST = 'Ada Alvin Bea Boris Cleo Cyrus Dahlia Dex Edie Enzo Faye Felix Greta Gus Hattie Hugo Ines Ivo June Jasper Kit Kenji Lola Lars Mabel Milo Nell Nico Opal Otis Pia Percy Quinn Rhea Rufus Sable Silas Tess Theo Uma Vera Vito Wren Wilder Yara Zeke'.split(' ');
const LAST = 'Ashby Bellamy Calloway Delacroix Everhart Fontaine Galloway Hollister Ibsen Juniper Kestrel Lockwood Marlowe Navarro Okafor Pemberton Quill Rosetti Sinclair Thorne Ueda Vantongeren Whitlock Yardley Zielinski Moreau Lindqvist Sato Ferreira Kowalski'.split(' ');
const BAND_A = 'Velvet Neon Paper Crimson Golden Electric Silent Wild Lonesome Hollow Midnight Copper Cosmic Rusty Little Broken Glass Paper Sunday Static'.split(' ');
const BAND_B = 'Tigers Echoes Lanterns Wolves Sparrows Machines Pilots Orchids Rebels Satellites Ghosts Foxes Giants Poets Drifters Kites Engines Saints'.split(' ');
const TITLE_A = ['Midnight', 'Blue', 'Dancing in the', 'Last Call for', 'Golden', 'Take Me to the', 'Lonesome', 'Electric', 'Paper', 'Sunday', 'Dreaming of', 'Wild', 'Slow', 'Neon', 'Run to the', 'Silver', 'Sweet', 'Broken'];
const TITLE_B = {
  folk: ['Meadow', 'Lantern', 'River', 'Porch', 'Harvest'], blues: ['Railroad', 'Rain', 'Whiskey', 'Crossroads', 'Mule'],
  jazz: ['Alley', 'Saxophone', 'Late Train', 'Moon', 'Café'], classical: ['Sonata', 'Nocturne', 'Overture', 'Concerto', 'Waltz'],
  swing: ['Ballroom', 'Hop', 'Cocktail', 'Trumpet', 'Jitterbug'], country: ['Highway', 'Barn', 'Honky-Tonk', 'Pickup', 'Dust'],
  gospel: ['Choir', 'Morning', 'Glory', 'Jordan', 'Hallelujah'], latin: ['Fiesta', 'Rumba', 'Sol', 'Habana', 'Carnival'],
  rocknroll: ['Jukebox', 'Cadillac', 'Hound', 'Diner', 'Rumble'], soul: ['Heartbeat', 'Satin', 'Motor City', 'Candle', 'Sunday Best'],
  reggae: ['Island', 'Sunrise', 'Dub', 'Rasta Sun', 'Riddim'], rock: ['Thunder', 'Stadium', 'Highway Star', 'Riff', 'Rebel'],
  disco: ['Mirror Ball', 'Fever', 'Strobe', 'Platform', 'Boogie'], funk: ['Groove', 'Bassline', 'Slap', 'Funkadelic', 'Cadillac'],
  punk: ['Safety Pin', 'Riot', 'Basement', 'Anthem', 'Static'], pop: ['Heart', 'Summer', 'Crush', 'Sparkle', 'Radio'],
  hiphop: ['Block', 'Cipher', 'Crown', 'Turntable', 'Hustle'], rnb: ['Velvet', 'Slow Jam', 'Lovers', 'Moonlight', 'Silk'],
  metal: ['Anvil', 'Dragon', 'Abyss', 'Storm', 'Throne'], electronic: ['Pulse', 'Circuit', 'Warehouse', 'Signal', 'Afterglow'],
  kpop: ['Idol', 'Starlight', 'Choreography', 'Debut', 'Lightstick'], indie: ['Cassette', 'Basement', 'Postcard', 'Bicycle', 'Sleepover'],
  afrobeats: ['Lagos', 'Sunshine', 'Rhythm', 'Highlife', 'Drumline'], hyperpop: ['Glitch', 'Avatar', 'Confetti', 'Hologram', 'Sugar Rush']
};
const RIVALS = ['Northlight Records', 'Bramble & Co.', 'Meridian Music', 'Tin Lantern Sound'];
// effects: cost = share of era market, q = rating, weeks = delay, hype = sales multiplier, mood = artist mood
const EVENTS = [
  { text: 'The lead singer wants a bigger dressing room and refuses to start.', a: { label: 'Build it', cost: 0.05, mood: 5 }, b: { label: 'Say no', q: -5, mood: -8 } },
  { text: 'The tape machine eats the best take of the day.', a: { label: 'Record it properly again', cost: 0.12, weeks: 1 }, b: { label: 'Use the backup take', q: -7 } },
  { text: 'The producer wants to remix the ending.', a: { label: 'Allow the remix', cost: 0.1, weeks: 2, q: 8 }, b: { label: 'Keep the schedule' } },
  { text: 'A gossip columnist offers to run a story about a feud in the band.', a: { label: 'Play along', hype: 1.2, q: -2, mood: -4 }, b: { label: 'Deny everything', mood: 3 } },
  { text: 'An unknown backing singer steals every chorus.', a: { label: 'Give them a solo', cost: 0.04, weeks: 1, q: 6 }, b: { label: 'Stick to the arrangement' } },
  { text: 'The arranger has written something special but needs a full string section.', a: { label: 'Hire the strings', cost: 0.08, q: 6 }, b: { label: 'Use the old piano' } },
  { text: 'A bootleg of the chorus has leaked.', a: { label: 'Turn it into a teaser', cost: 0.03, hype: 1.15 }, b: { label: 'Ignore it' } },
  { text: 'The artist is exhausted and asks for a week off.', a: { label: 'Give them the week', weeks: 1, q: 3, mood: 6 }, b: { label: 'Push on', q: -4, mood: -8 } },
  { text: 'The artist hits writer\'s block halfway through.', a: { label: 'Send them to the cabin', cost: 0.06, weeks: 2, q: 7, mood: 4 }, b: { label: 'Buy a hit song from outside', cost: 0.1, q: 4, mood: -5 } }
];
const data = { ERAS, GENRES, FORMATS, BUDGETS, SOUNDS, MARKETING, CROWD, TOURS, CERTS, SEASONS, FACILITIES, FIRST, LAST, BAND_A, BAND_B, TITLE_A, TITLE_B, RIVALS, EVENTS };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);
