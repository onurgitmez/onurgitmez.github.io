// Golden Groove Studio: same engine as Silver Screen Studio, reskinned for music.
// Internal names map like this: film = record, script = song, director = producer, actor = artist, stage = recording room.
(function (root) {
const ERAS = [
  { name: 'Shellac', icon: '🎙️', market: 40e3, films: 0, fame: 0 },
  { name: 'Radio', icon: '📻', market: 160e3, films: 4, fame: 25 },
  { name: 'Vinyl', icon: '🎶', market: 640e3, films: 10, fame: 70 },
  { name: 'Stadium', icon: '🎸', market: 2.6e6, films: 18, fame: 140 },
  { name: 'CD', icon: '💿', market: 11e6, films: 27, fame: 240 },
  { name: 'MP3', icon: '🎧', market: 45e6, films: 38, fame: 380 },
  { name: 'Streaming', icon: '📱', market: 180e6, films: 50, fame: 560 },
  { name: 'Virtual', icon: '🥽', market: 720e6, films: 64, fame: 800 }
];
// season: 0 spring, 1 summer, 2 autumn, 3 winter
const GENRES = {
  folk:       { name: 'Folk', icon: '🪕', era: 0, season: 0, hue: 90 },
  blues:      { name: 'Blues', icon: '🌙', era: 0, season: 2, hue: 220 },
  jazz:       { name: 'Jazz', icon: '🎷', era: 0, season: 3, hue: 35 },
  swing:      { name: 'Swing', icon: '🕺', era: 1, season: 1, hue: 15 },
  country:    { name: 'Country', icon: '🤠', era: 1, season: 0, hue: 30 },
  gospel:     { name: 'Gospel', icon: '⛪', era: 1, season: 3, hue: 280 },
  rocknroll:  { name: 'Rock & Roll', icon: '🎸', era: 2, season: 1, hue: 0 },
  soul:       { name: 'Soul', icon: '💜', era: 2, season: 2, hue: 300 },
  disco:      { name: 'Disco', icon: '🪩', era: 3, season: 1, hue: 320 },
  rock:       { name: 'Rock', icon: '🤘', era: 3, season: 2, hue: 10 },
  pop:        { name: 'Pop', icon: '🎤', era: 4, season: 1, hue: 340 },
  hiphop:     { name: 'Hip-Hop', icon: '🧢', era: 4, season: 2, hue: 50 },
  metal:      { name: 'Metal', icon: '⛓️', era: 4, season: 3, hue: 250 },
  electronic: { name: 'Electronic', icon: '🎛️', era: 5, season: 1, hue: 190 },
  indie:      { name: 'Indie', icon: '🌿', era: 6, season: 0, hue: 150 },
  hyperpop:   { name: 'Hyperpop', icon: '🌈', era: 7, season: 1, hue: 290 }
};
const BUDGETS = [
  { name: 'Garage demo', cost: 0.2, gross: 0.55, q: -8, weeks: 4 },
  { name: 'Studio session', cost: 0.6, gross: 1, q: 0, weeks: 6 },
  { name: 'Full production', cost: 1.5, gross: 1.65, q: 5, weeks: 9 },
  { name: 'Superstar production', cost: 3.6, gross: 2.9, q: 9, weeks: 13 }
];
const MARKETING = [
  { name: 'Word of mouth', cost: 0, gross: 0.75 },
  { name: 'Posters', cost: 0.12, gross: 1 },
  { name: 'Radio plays', cost: 0.35, gross: 1.3 },
  { name: 'Global campaign', cost: 0.9, gross: 1.65 }
];
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const FACILITIES = {
  stages:    { name: 'Recording Rooms', icon: '🎚️', base: 90e3, max: 5, text: l => `${1 + l} record${l ? 's' : ''} can be recorded at once` },
  writers:   { name: "Songwriters' Room", icon: '🎹', base: 30e3, max: 7, text: l => `Song quality +${l * 2}` },
  backlot:   { name: 'Live Room', icon: '🥁', base: 40e3, max: 7, text: l => `Record quality +${l}` },
  publicity: { name: 'Promo Office', icon: '📣', base: 35e3, max: 7, text: l => `Sales +${l * 3}%` },
  school:    { name: 'Music Academy', icon: '🎓', base: 30e3, max: 7, text: l => `Fees -${l * 4}%, talent improves faster` },
  effects:   { name: 'Synth Lab', icon: '🔊', base: 45e3, max: 7, text: l => `Disco, Rock, Pop, Hip-Hop, Metal, Electronic and Hyperpop quality +${l * 1.5}` },
  cinemas:   { name: 'Record Shops', icon: '🏪', base: 60e3, max: 7, text: l => `You keep ${55 + l * 3}% of sales` },
  vault:     { name: 'Back Catalogue', icon: '🗄️', base: 50e3, max: 7, text: l => l ? `Old records earn ${(l * 0.12).toFixed(2)}% of their sales every week` : 'Earn money from your old records' }
};
const FIRST = 'Ada Alvin Bea Boris Cleo Cyrus Dahlia Dex Edie Enzo Faye Felix Greta Gus Hattie Hugo Ines Ivo June Jasper Kit Kenji Lola Lars Mabel Milo Nell Nico Opal Otis Pia Percy Quinn Rhea Rufus Sable Silas Tess Theo Uma Vera Vito Wren Wilder Yara Zeke'.split(' ');
const LAST = 'Ashby Bellamy Calloway Delacroix Everhart Fontaine Galloway Hollister Ibsen Juniper Kestrel Lockwood Marlowe Navarro Okafor Pemberton Quill Rosetti Sinclair Thorne Ueda Vantongeren Whitlock Yardley Zielinski Moreau Lindqvist Sato Ferreira Kowalski'.split(' ');
const TITLE_A = ['Midnight', 'Blue', 'Dancing in the', 'Last Call for', 'Golden', 'Take Me to the', 'Lonesome', 'Electric', 'Paper', 'Sunday', 'Dreaming of', 'Wild', 'Slow', 'Neon', 'Run to the', 'Silver', 'Sweet', 'Broken'];
const TITLE_B = {
  folk: ['Meadow', 'Lantern', 'River', 'Porch', 'Harvest'], blues: ['Railroad', 'Rain', 'Whiskey', 'Crossroads', 'Mule'],
  jazz: ['Alley', 'Saxophone', 'Late Train', 'Moon', 'Café'], swing: ['Ballroom', 'Hop', 'Cocktail', 'Trumpet', 'Jitterbug'],
  country: ['Highway', 'Barn', 'Honky-Tonk', 'Pickup', 'Dust'], gospel: ['Choir', 'Morning', 'Glory', 'Jordan', 'Hallelujah'],
  rocknroll: ['Jukebox', 'Cadillac', 'Hound', 'Diner', 'Rumble'], soul: ['Heartbeat', 'Satin', 'Motor City', 'Candle', 'Sunday Best'],
  disco: ['Mirror Ball', 'Fever', 'Strobe', 'Platform', 'Boogie'], rock: ['Thunder', 'Stadium', 'Highway Star', 'Riff', 'Rebel'],
  pop: ['Heart', 'Summer', 'Crush', 'Sparkle', 'Radio'], hiphop: ['Block', 'Cipher', 'Crown', 'Turntable', 'Hustle'],
  metal: ['Anvil', 'Dragon', 'Abyss', 'Storm', 'Throne'], electronic: ['Pulse', 'Circuit', 'Warehouse', 'Signal', 'Afterglow'],
  indie: ['Cassette', 'Basement', 'Postcard', 'Bicycle', 'Sleepover'], hyperpop: ['Glitch', 'Avatar', 'Confetti', 'Hologram', 'Sugar Rush']
};
const RIVALS = ['Northlight Records', 'Bramble & Co.', 'Meridian Music', 'Tin Lantern Sound'];
// effects: cost = share of era market, q = quality, weeks = delay, hype = sales multiplier
const EVENTS = [
  { text: 'Your lead singer wants a bigger dressing room and refuses to start.', a: { label: 'Build it', cost: 0.05 }, b: { label: 'Say no', q: -5 } },
  { text: 'The tape machine eats the best take of the day.', a: { label: 'Record it properly again', cost: 0.12, weeks: 1 }, b: { label: 'Use the backup take', q: -7 } },
  { text: 'The producer wants to remix the ending.', a: { label: 'Allow the remix', cost: 0.1, weeks: 2, q: 8 }, b: { label: 'Keep the schedule' } },
  { text: 'A gossip columnist offers to run a story about a feud in the band.', a: { label: 'Play along', hype: 1.2, q: -2 }, b: { label: 'Deny everything' } },
  { text: 'An unknown backing singer steals every chorus.', a: { label: 'Give them a solo', cost: 0.04, weeks: 1, q: 6 }, b: { label: 'Stick to the arrangement' } },
  { text: 'The arranger has written something special but needs a full string section.', a: { label: 'Hire the strings', cost: 0.08, q: 6 }, b: { label: 'Use the old piano' } },
  { text: 'A bootleg of the chorus has leaked.', a: { label: 'Turn it into a teaser', cost: 0.03, hype: 1.15 }, b: { label: 'Ignore it' } },
  { text: 'The band is exhausted and asks for a week off.', a: { label: 'Give them the week', weeks: 1, q: 3 }, b: { label: 'Push on', q: -4 } }
];
const data = { ERAS, GENRES, BUDGETS, MARKETING, SEASONS, FACILITIES, FIRST, LAST, TITLE_A, TITLE_B, RIVALS, EVENTS };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);
