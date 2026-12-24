(function (root) {
const ERAS = [
  { name: 'Silent Reels', icon: '🎞️', market: 40e3, films: 0, fame: 0 },
  { name: 'Talkies', icon: '🎙️', market: 160e3, films: 4, fame: 25 },
  { name: 'Technicolour', icon: '🌈', market: 640e3, films: 10, fame: 70 },
  { name: 'Widescreen', icon: '📽️', market: 2.6e6, films: 18, fame: 140 },
  { name: 'Blockbuster', icon: '🍿', market: 11e6, films: 27, fame: 240 },
  { name: 'Digital', icon: '💻', market: 45e6, films: 38, fame: 380 },
  { name: 'Streaming', icon: '📱', market: 180e6, films: 50, fame: 560 },
  { name: 'Immersive', icon: '🥽', market: 720e6, films: 64, fame: 800 }
];
// season: 0 spring, 1 summer, 2 autumn, 3 winter
const GENRES = {
  comedy:    { name: 'Comedy', icon: '🎭', era: 0, season: 0, hue: 45 },
  drama:     { name: 'Drama', icon: '🥀', era: 0, season: 2, hue: 340 },
  western:   { name: 'Western', icon: '🤠', era: 0, season: 0, hue: 25 },
  romance:   { name: 'Romance', icon: '💘', era: 1, season: 3, hue: 320 },
  musical:   { name: 'Musical', icon: '🎺', era: 1, season: 3, hue: 280 },
  mystery:   { name: 'Mystery', icon: '🔍', era: 1, season: 2, hue: 220 },
  adventure: { name: 'Adventure', icon: '🗺️', era: 2, season: 1, hue: 140 },
  horror:    { name: 'Horror', icon: '🦇', era: 2, season: 2, hue: 0 },
  epic:      { name: 'Epic', icon: '🏛️', era: 3, season: 3, hue: 35 },
  thriller:  { name: 'Thriller', icon: '🔪', era: 3, season: 2, hue: 200 },
  scifi:     { name: 'Sci-Fi', icon: '🚀', era: 4, season: 1, hue: 190 },
  action:    { name: 'Action', icon: '💥', era: 4, season: 1, hue: 15 },
  animation: { name: 'Animation', icon: '🧸', era: 5, season: 3, hue: 100 },
  superhero: { name: 'Superhero', icon: '🦸', era: 5, season: 1, hue: 250 },
  docu:      { name: 'Documentary', icon: '🌍', era: 6, season: 0, hue: 160 },
  interactive:{ name: 'Interactive', icon: '🎮', era: 7, season: 1, hue: 265 },
  noir:      { name: 'Film Noir', icon: '🕵️', era: 1, season: 2, hue: 240 },
  war:       { name: 'War', icon: '🎖️', era: 2, season: 2, hue: 80 },
  crime:     { name: 'Crime', icon: '🚔', era: 2, season: 2, hue: 210 },
  fantasy:   { name: 'Fantasy', icon: '🐉', era: 3, season: 3, hue: 270 },
  disaster:  { name: 'Disaster', icon: '🌋', era: 4, season: 1, hue: 20 },
  romcom:    { name: 'Rom-Com', icon: '💐', era: 4, season: 3, hue: 335 },
  biopic:    { name: 'Biopic', icon: '📖', era: 5, season: 3, hue: 60 },
  heist:     { name: 'Heist', icon: '💎', era: 5, season: 1, hue: 185 }
};
const BUDGETS = [
  { name: 'Shoestring', cost: 0.2, gross: 0.55, q: -8, weeks: 4 },
  { name: 'Modest', cost: 0.6, gross: 1, q: 0, weeks: 6 },
  { name: 'Lavish', cost: 1.5, gross: 1.65, q: 5, weeks: 9 },
  { name: 'Spectacle', cost: 3.6, gross: 2.9, q: 9, weeks: 13 }
];
const MARKETING = [
  { name: 'Word of mouth', cost: 0, gross: 0.75 },
  { name: 'Posters', cost: 0.12, gross: 1 },
  { name: 'Campaign', cost: 0.35, gross: 1.3 },
  { name: 'Media blitz', cost: 0.9, gross: 1.65 }
];
// runtime: longer films cost and earn more, but an epic needs a strong director or it drags
const FORMATS = [
  { name: 'B-movie', note: 'Quick and cheap', cost: 0.5, gross: 0.55, q: 2, wk: 0.6, fat: 8 },
  { name: 'Feature', note: 'The standard', cost: 1, gross: 1, q: 0, wk: 1, fat: 12 },
  { name: 'Epic', note: 'Long and lavish', cost: 1.8, gross: 1.5, q: 0, wk: 1.5, fat: 20 }
];
// who has the final cut: the studio, or the director
const DIRECTIONS = [
  { name: 'Crowd-pleaser', note: 'Safe and commercial', q: -3, gross: 1.2, mood: -2 },
  { name: 'Balanced', note: 'A bit of both', q: 0, gross: 1, mood: 0 },
  { name: 'Auteur', note: 'Director has final cut', q: 5, gross: 0.85, mood: 5 }
];
const CERTS = [
  { name: 'Hit', icon: '🎟️', at: 3 },
  { name: 'Blockbuster', icon: '🍿', at: 7 },
  { name: 'Phenomenon', icon: '🌟', at: 16 }
];
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const FACILITIES = {
  stages:    { name: 'Sound Stages', icon: '🏟️', base: 90e3, max: 5, text: l => `${1 + l} films can shoot at once` },
  writers:   { name: "Writers' Room", icon: '✍️', base: 30e3, max: 7, text: l => `Script quality +${l * 2}` },
  backlot:   { name: 'Backlot', icon: '🏘️', base: 40e3, max: 7, text: l => `Film quality +${l}` },
  publicity: { name: 'Publicity Office', icon: '📣', base: 35e3, max: 7, text: l => `Box office +${l * 3}%` },
  school:    { name: 'Talent School', icon: '🎓', base: 30e3, max: 7, text: l => `Salaries -${l * 4}%, talent improves faster` },
  effects:   { name: 'Effects Workshop', icon: '✨', base: 45e3, max: 7, text: l => `Action, Sci-Fi, Adventure, Epic, Horror, Superhero quality +${l * 1.5}` },
  cinemas:   { name: 'Cinema Chain', icon: '🎟️', base: 60e3, max: 7, text: l => `You keep ${55 + l * 3}% of ticket sales` },
  scouts:    { name: 'Talent Scouts', icon: '🔎', base: 35e3, max: 7, text: l => l ? 'Better new talent, cheaper scouting, and you can see their potential' : 'Scouts find better talent. Unlocks seeing potential' },
  vault:     { name: 'Film Vault', icon: '🗄️', base: 50e3, max: 7, text: l => l ? `Old films earn ${(l * 0.12).toFixed(2)}% of their gross every week` : 'Earn money from your old films' }
};
const FIRST = 'Ada Alvin Bea Boris Cleo Cyrus Dahlia Dex Edie Enzo Faye Felix Greta Gus Hattie Hugo Ines Ivo June Jasper Kit Kenji Lola Lars Mabel Milo Nell Nico Opal Otis Pia Percy Quinn Rhea Rufus Sable Silas Tess Theo Uma Vera Vito Wren Wilder Yara Zeke'.split(' ');
const LAST = 'Ashby Bellamy Calloway Delacroix Everhart Fontaine Galloway Hollister Ibsen Juniper Kestrel Lockwood Marlowe Navarro Okafor Pemberton Quill Rosetti Sinclair Thorne Ueda Vantongeren Whitlock Yardley Zielinski Moreau Lindqvist Sato Ferreira Kowalski'.split(' ');
const TITLE_A = ['The Last', 'A Quiet', 'Midnight', 'The Crimson', 'Return of the', 'Beyond the', 'The Silver', 'One Night with the', 'The Forgotten', 'Under the', 'My Friend the', 'The Secret', 'Goodbye,', 'King of the', 'Daughter of the', 'Curse of the', 'The Iron', 'Chasing the'];
const TITLE_B = {
  comedy: ['Plumber', 'Wedding', 'Goose', 'Uncle', 'Landlord'], drama: ['Harvest', 'Letter', 'Orchard', 'Verdict', 'Winter'],
  western: ['Canyon', 'Sheriff', 'Dust', 'Stagecoach', 'Mesa'], romance: ['Kiss', 'Paris', 'Waltz', 'Summer', 'Lantern'],
  musical: ['Encore', 'Chorus', 'Ballroom', 'Trumpet', 'Serenade'], mystery: ['Key', 'Alibi', 'Parlour', 'Witness', 'Cipher'],
  adventure: ['Island', 'Compass', 'Temple', 'Expedition', 'Summit'], horror: ['Cellar', 'Howling', 'Doll', 'Marsh', 'Visitor'],
  epic: ['Empire', 'Crown', 'Legion', 'Pharaoh', 'Siege'], thriller: ['Hostage', 'Signal', 'Informant', 'Deadline', 'Mirror'],
  scifi: ['Nebula', 'Android', 'Orbit', 'Colony', 'Paradox'], action: ['Fuse', 'Getaway', 'Mercenary', 'Inferno', 'Convoy'],
  animation: ['Otter', 'Toybox', 'Dragonling', 'Cloud', 'Robot Pup'], superhero: ['Comet', 'Nightwing Moth', 'Voltage', 'Sentinel', 'Tempest'],
  docu: ['Glacier', 'Reef', 'Beekeepers', 'Desert', 'Migration'], interactive: ['Labyrinth', 'Choice', 'Dreamgate', 'Avatar', 'Loop'],
  noir: ['Alibi', 'Blackout', 'Rain', 'Femme', 'Back Alley'], war: ['Trench', 'Convoy', 'Frontline', 'Armistice', 'Dispatch'],
  crime: ['Syndicate', 'Precinct', 'Informant', 'Wiretap', 'Boss'], fantasy: ['Dragon', 'Sorcerer', 'Realm', 'Amulet', 'Quest'],
  disaster: ['Eruption', 'Tidal Wave', 'Quake', 'Blizzard', 'Skyscraper'], romcom: ['Bouquet', 'Misunderstanding', 'Neighbour', 'Second Date', 'Bookshop'],
  biopic: ['Legend', 'Rise', 'Portrait', 'Genius', 'Life'], heist: ['Vault', 'Getaway Plan', 'Safecracker', 'Diamond', 'Inside Man']
};
const RIVALS = ['Northlight Pictures', 'Bramble & Co.', 'Meridian Films', 'Tin Lantern Studios'];
// effects: cost = share of era market, q = quality, weeks = delay, hype = box office multiplier
const EVENTS = [
  { text: 'Your lead wants a bigger dressing room and refuses to come out.', a: { label: 'Build it', cost: 0.05, mood: 5 }, b: { label: 'Say no', q: -5, mood: -8 } },
  { text: 'A storm wrecks the main set.', a: { label: 'Rebuild properly', cost: 0.12, weeks: 1 }, b: { label: 'Shoot around it', q: -7 } },
  { text: 'The director wants to reshoot the ending.', a: { label: 'Allow reshoots', cost: 0.1, weeks: 2, q: 8 }, b: { label: 'Keep the schedule' } },
  { text: 'A gossip columnist offers to run a story about on-set romance.', a: { label: 'Play along', hype: 1.2, q: -2, mood: -4 }, b: { label: 'Deny everything', mood: 3 } },
  { text: 'An unknown extra steals every scene.', a: { label: 'Write them a bigger part', cost: 0.04, weeks: 1, q: 6 }, b: { label: 'Stick to the script' } },
  { text: 'The composer has written something special but needs a full orchestra.', a: { label: 'Hire the orchestra', cost: 0.08, q: 6 }, b: { label: 'Use the old piano' } },
  { text: 'Photos of the costumes have leaked.', a: { label: 'Turn it into a teaser', cost: 0.03, hype: 1.15 }, b: { label: 'Ignore it' } },
  { text: 'The crew is exhausted and asks for a week off.', a: { label: 'Give them the week', weeks: 1, q: 3, mood: 6 }, b: { label: 'Push on', q: -4, mood: -8 } },
  { text: 'The lead star wants to do their own stunts.', a: { label: 'Let them', cost: 0.05, q: 6, mood: 4 }, b: { label: 'Hire a stunt double', cost: 0.03, mood: -4 } }
];
const data = { ERAS, GENRES, FORMATS, DIRECTIONS, CERTS, BUDGETS, MARKETING, SEASONS, FACILITIES, FIRST, LAST, TITLE_A, TITLE_B, RIVALS, EVENTS };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);
