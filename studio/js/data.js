(function (root) {
const ERAS = [
  { name: 'Silent Reels', year: 1920, icon: '🎞️', market: 40e3, films: 0, fame: 0 },
  { name: 'Talkies', year: 1928, icon: '🎙️', market: 160e3, films: 4, fame: 25 },
  { name: 'Technicolour', year: 1939, icon: '🌈', market: 640e3, films: 10, fame: 70 },
  { name: 'Widescreen', year: 1953, icon: '📽️', market: 2.6e6, films: 18, fame: 140 },
  { name: 'Blockbuster', year: 1977, icon: '🍿', market: 11e6, films: 27, fame: 240 },
  { name: 'Digital', year: 1995, icon: '💻', market: 45e6, films: 38, fame: 380 },
  { name: 'Streaming', year: 2010, icon: '📱', market: 180e6, films: 50, fame: 560 },
  { name: 'Immersive', year: 2030, icon: '🥽', market: 720e6, films: 64, fame: 800 }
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
// stars = how much a famous cast adds to what the money buys, fx = extra for films that live off their effects
const BUDGETS = [
  { name: 'Shoestring', note: 'For unknown casts', cost: 0.12, gross: 0.72, stars: 0.1, fx: -0.12, q: -6, weeks: 4 },
  { name: 'Modest', note: 'Safe for newcomers', cost: 0.5, gross: 1.08, stars: 0.45, fx: 0, q: 0, weeks: 6 },
  { name: 'Lavish', note: 'For rising stars', cost: 1.25, gross: 1.18, stars: 0.95, fx: 0.12, q: 4, weeks: 9 },
  { name: 'Spectacle', note: 'For big stars and effects films', cost: 2.9, gross: 0.9, stars: 1.95, fx: 0.4, q: 7, weeks: 13 }
];
// quality = how much a great film adds by itself, stars = how much famous names add
const MARKETING = [
  { name: 'Word of mouth', note: 'Great films spread by themselves', cost: 0, gross: 0.6, quality: 0.6, stars: 0 },
  { name: 'Posters', note: 'A little push for any film', cost: 0.12, gross: 0.9, quality: 0.35, stars: 0.1 },
  { name: 'Campaign', note: 'For good films with rising stars', cost: 0.35, gross: 1.02, quality: 0.3, stars: 0.45 },
  { name: 'Media blitz', note: 'Only for big stars', cost: 0.9, gross: 0.95, quality: 0.1, stars: 1.05 }
];
const CROWD = 0.12;   // every other film of yours in cinemas takes this much attention away
// runtime: longer films cost and earn more, but an epic needs a strong director or it drags
const FORMATS = [
  { name: 'B-movie', note: 'Quick and cheap', cost: 0.5, gross: 0.55, q: 2, wk: 0.6, fat: 8 },
  { name: 'Feature', note: 'The standard', cost: 1, gross: 1, q: 0, wk: 1, fat: 12 },
  { name: 'Epic', note: 'Long and lavish', cost: 1.8, gross: 1.5, q: 0, wk: 1.5, fat: 20 }
];
// who has the final cut: the studio, or the director
// A crowd-pleaser lives off its stars, an auteur film off its director.
const DIRECTIONS = [
  { name: 'Crowd-pleaser', note: 'Pays off with famous stars', q: -3, gross: 0.88, stars: 0.36, skill: 0, legs: -1, mood: -2 },
  { name: 'Balanced', note: 'A bit of both', q: 0, gross: 1, stars: 0, skill: 0, legs: 0, mood: 0 },
  { name: 'Auteur', note: 'Pays off with a great director, runs for longer', q: 4, gross: 0.5, stars: 0, skill: 0.62, legs: 3, mood: 5 }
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
  effects:   { name: 'Effects Workshop', icon: '✨', base: 45e3, max: 7, text: l => `Action, Sci-Fi, Adventure, Epic, Horror, Superhero, Fantasy, Disaster quality +${l * 1.5}` },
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
const EFFECTS = ['action', 'scifi', 'adventure', 'epic', 'horror', 'superhero', 'fantasy', 'disaster'];
const data = { CROWD, EFFECTS, ERAS, GENRES, FORMATS, DIRECTIONS, CERTS, BUDGETS, MARKETING, SEASONS, FACILITIES, FIRST, LAST, TITLE_A, TITLE_B, RIVALS, EVENTS };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);
