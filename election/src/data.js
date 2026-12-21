// Static data: districts, default parties, alliances, presets.

export const DISTRICTS = { "Adana": 15, "Adıyaman": 5, "Afyon": 6, "Ağrı": 4, "Amasya": 3, "Ankara-1": 13, "Ankara-2": 11, "Ankara-3": 12, "Antalya": 17, "Artvin": 2, "Aydın": 8, "Balıkesir": 9, "Bilecik": 2, "Bingöl": 3, "Bitlis": 3, "Bolu": 3, "Burdur": 3, "Bursa-1": 10, "Bursa-2": 10, "Çanakkale": 4, "Çankırı": 2, "Çorum": 4, "Denizli": 7, "Diyarbakır": 12, "Edirne": 4, "Elazığ": 5, "Erzincan": 2, "Erzurum": 6, "Eskişehir": 6, "Gaziantep": 14, "Giresun": 4, "Gümüşhane": 2, "Hakkari": 3, "Hatay": 11, "Isparta": 4, "Mersin": 13, "İstanbul-1": 35, "İstanbul-2": 27, "İstanbul-3": 36, "İzmir-1": 14, "İzmir-2": 14, "Kars": 3, "Kastamonu": 3, "Kayseri": 10, "Kırklareli": 3, "Kırşehir": 2, "Kocaeli": 14, "Konya": 15, "Kütahya": 5, "Malatya": 6, "Manisa": 10, "Kahramanmaraş": 8, "Mardin": 6, "Muğla": 7, "Muş": 3, "Nevşehir": 3, "Niğde": 3, "Ordu": 6, "Rize": 3, "Sakarya": 8, "Samsun": 9, "Siirt": 3, "Sinop": 2, "Sivas": 5, "Tekirdağ": 8, "Tokat": 5, "Trabzon": 6, "Tunceli": 1, "Şanlıurfa": 14, "Uşak": 3, "Van": 8, "Yozgat": 4, "Zonguldak": 5, "Aksaray": 4, "Bayburt": 1, "Karaman": 3, "Kırıkkale": 3, "Batman": 5, "Şırnak": 4, "Bartın": 2, "Ardahan": 2, "Iğdır": 2, "Yalova": 3, "Karabük": 3, "Kilis": 2, "Osmaniye": 4, "Düzce": 3 };

export const TOTAL_SEATS = 600;

// Order here = seat order in the hemicycle (roughly left -> right).
export const DEFAULT_PARTIES = [
  { id: 'tip',  name: 'TİP',           color: '#B91C1C' },
  { id: 'dem',  name: 'DEM Parti',     color: '#8B00FF' },
  { id: 'chp',  name: 'CHP',           color: '#E30000' },
  { id: 'iyi',  name: 'İYİ Parti',     color: '#3DB5E6' },
  { id: 'zp',   name: 'Zafer',         color: '#D4AF37' },
  { id: 'akp',  name: 'AK Parti',      color: '#FF9D1E' },
  { id: 'yrp',  name: 'Yeniden Refah', color: '#16A34A' },
  { id: 'mhp',  name: 'MHP',           color: '#9A3412' },
];

export const ALLIANCES = [
  { id: '',       name: 'İttifak yok', short: 'Yok' },
  { id: 'cumhur', name: 'Cumhur İttifakı', short: 'Cumhur' },
  { id: 'millet', name: 'Millet İttifakı', short: 'Millet' },
  { id: 'emek',   name: 'Emek ve Özgürlük İttifakı', short: 'Emek' },
];

export const MAJORITY_LEVELS = [
  { seats: 301, label: 'Salt çoğunluk' },
  { seats: 360, label: 'Referanduma götürme (3/5)' },
  { seats: 400, label: 'Doğrudan anayasa değişikliği (2/3)' },
];

// 2023 national first-round parliamentary results (YSK), approximate use only.
// Source: https://en.wikipedia.org/wiki/2023_Turkish_parliamentary_election
export const NATIONAL_2023 = { akp: 19187170, chp: 13675902, mhp: 5421800, iyi: 5225196, dem: 4800607, yrp: 1510745, tip: 954547, zp: 1211917 };
export const ALLIANCES_2023 = { akp: 'cumhur', mhp: 'cumhur', yrp: 'cumhur', chp: 'millet', iyi: 'millet', dem: 'emek', tip: 'emek', zp: '' };

export const STORAGE_KEY = 'electionSim_v4';
export const OLD_STORAGE_KEY = 'electionSim2025_v3_accessible';
