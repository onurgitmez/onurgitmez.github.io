// Jet Age: cities, planes, ideas, history. Money is in 1950 dollars and grows with INDEX.
(function (root) {
const START = 1950, TICKS = 24;
const INDEX = [[1950, 1], [1960, 1.25], [1970, 1.65], [1980, 3.3], [1990, 5.4], [2000, 7.1], [2010, 9], [2020, 10.8], [2030, 14.5], [2050, 24], [2080, 50]];
const YIELD = [[1950, 1], [1960, 0.76], [1970, 0.52], [1980, 0.39], [1990, 0.29], [2000, 0.225], [2010, 0.18], [2020, 0.155], [2040, 0.13], [2080, 0.105]];   // what a kilometre costs the traveller
const TRAFFIC = [[1950, 31], [1960, 106], [1970, 310], [1980, 640], [1990, 1030], [2000, 1680], [2010, 2700], [2020, 4500], [2030, 6300], [2050, 9800], [2080, 13500]];   // million travellers a year
const REGIONS = {
  na: { name: 'North America', icon: '🗽', grow: [[1950, 1.5], [1980, 1.25], [2010, 0.95], [2050, 0.8]] }, eu: { name: 'Europe', icon: '🏰', grow: [[1950, 0.85], [1970, 1], [2000, 1], [2050, 0.8]] },
  me: { name: 'Middle East', icon: '🕌', grow: [[1950, 0.45], [1980, 0.65], [2000, 0.85], [2020, 1.25], [2050, 1.35]] }, as: { name: 'Asia', icon: '🏯', grow: [[1950, 0.3], [1970, 0.42], [1990, 0.68], [2010, 1.05], [2030, 1.35], [2050, 1.5]] },
  sa: { name: 'Latin America', icon: '🌴', grow: [[1950, 0.6], [1980, 0.62], [2010, 0.75], [2050, 0.95]] }, af: { name: 'Africa', icon: '🦁', grow: [[1950, 0.32], [1990, 0.36], [2010, 0.5], [2030, 0.75], [2060, 1.2]] }, oc: { name: 'Oceania', icon: '🦘', grow: [[1950, 0.85], [1980, 0.95], [2050, 1]] }
};
// code | city | country | region | lat | lon | size | holiday appeal
const PORTS = Object.fromEntries(`IST|Istanbul|TR|eu|41.0|28.9|8|3
ESB|Ankara|TR|eu|40.0|32.9|5|0
ADB|Izmir|TR|eu|38.3|27.1|4|1
AYT|Antalya|TR|eu|36.9|30.8|3|4
TZX|Trabzon|TR|eu|41.0|39.7|2|1
ADA|Adana|TR|eu|37.0|35.3|3|0
LHR|London|GB|eu|51.5|-0.4|10|3
MAN|Manchester|GB|eu|53.4|-2.3|5|0
EDI|Edinburgh|GB|eu|55.9|-3.3|3|2
DUB|Dublin|IE|eu|53.4|-6.3|4|1
CDG|Paris|FR|eu|49.0|2.5|9|4
NCE|Nice|FR|eu|43.7|7.2|3|4
AMS|Amsterdam|NL|eu|52.3|4.8|7|2
BRU|Brussels|BE|eu|50.9|4.5|5|1
FRA|Frankfurt|DE|eu|50.0|8.6|7|0
MUC|Munich|DE|eu|48.4|11.8|6|1
BER|Berlin|DE|eu|52.4|13.5|6|2
HAM|Hamburg|DE|eu|53.6|10.0|4|0
ZRH|Zurich|CH|eu|47.5|8.5|5|1
VIE|Vienna|AT|eu|48.1|16.6|5|2
MAD|Madrid|ES|eu|40.5|-3.6|7|2
BCN|Barcelona|ES|eu|41.3|2.1|6|3
PMI|Mallorca|ES|eu|39.6|2.7|2|5
LIS|Lisbon|PT|eu|38.8|-9.1|4|3
FCO|Rome|IT|eu|41.8|12.3|7|4
MXP|Milan|IT|eu|45.6|8.7|6|1
ATH|Athens|GR|eu|37.9|23.9|5|4
CPH|Copenhagen|DK|eu|55.6|12.7|5|1
ARN|Stockholm|SE|eu|59.7|17.9|5|1
OSL|Oslo|NO|eu|60.2|11.1|4|1
HEL|Helsinki|FI|eu|60.3|25.0|4|0
KEF|Reykjavik|IS|eu|64.0|-22.6|1|3
WAW|Warsaw|PL|eu|52.2|21.0|5|0
PRG|Prague|CZ|eu|50.1|14.3|4|2
BUD|Budapest|HU|eu|47.4|19.3|4|2
OTP|Bucharest|RO|eu|44.6|26.1|4|0
SOF|Sofia|BG|eu|42.7|23.4|3|0
BEG|Belgrade|RS|eu|44.8|20.3|3|0
KBP|Kyiv|UA|eu|50.3|30.9|4|0
SVO|Moscow|RU|eu|56.0|37.4|8|1
LED|Saint Petersburg|RU|eu|59.8|30.3|5|2
JFK|New York|US|na|40.6|-73.8|10|3
BOS|Boston|US|na|42.4|-71.0|6|1
IAD|Washington|US|na|38.9|-77.5|6|1
ATL|Atlanta|US|na|33.6|-84.4|7|0
MIA|Miami|US|na|25.8|-80.3|6|4
MCO|Orlando|US|na|28.4|-81.3|4|5
ORD|Chicago|US|na|42.0|-87.9|9|1
DFW|Dallas|US|na|32.9|-97.0|7|0
IAH|Houston|US|na|30.0|-95.3|7|0
DEN|Denver|US|na|39.9|-104.7|5|2
LAS|Las Vegas|US|na|36.1|-115.2|3|5
PHX|Phoenix|US|na|33.4|-112.0|5|1
LAX|Los Angeles|US|na|33.9|-118.4|9|3
SFO|San Francisco|US|na|37.6|-122.4|7|2
SEA|Seattle|US|na|47.4|-122.3|6|1
ANC|Anchorage|US|na|61.2|-150.0|2|2
HNL|Honolulu|US|na|21.3|-157.9|3|5
YYZ|Toronto|CA|na|43.7|-79.6|7|1
YUL|Montreal|CA|na|45.5|-73.7|5|1
YVR|Vancouver|CA|na|49.2|-123.2|5|2
MEX|Mexico City|MX|sa|19.4|-99.1|8|1
CUN|Cancun|MX|sa|21.0|-86.9|2|5
HAV|Havana|CU|sa|23.0|-82.4|3|3
SJU|San Juan|PR|sa|18.4|-66.0|3|4
PTY|Panama City|PA|sa|9.1|-79.4|3|1
BOG|Bogota|CO|sa|4.7|-74.1|6|0
CCS|Caracas|VE|sa|10.6|-67.0|4|0
UIO|Quito|EC|sa|-0.1|-78.4|3|1
LIM|Lima|PE|sa|-12.0|-77.1|5|2
GRU|Sao Paulo|BR|sa|-23.4|-46.5|8|0
GIG|Rio de Janeiro|BR|sa|-22.8|-43.2|6|4
BSB|Brasilia|BR|sa|-15.9|-47.9|4|0
SSA|Salvador|BR|sa|-12.9|-38.3|3|3
EZE|Buenos Aires|AR|sa|-34.8|-58.5|7|2
SCL|Santiago|CL|sa|-33.4|-70.8|5|1
CAI|Cairo|EG|me|30.1|31.4|7|3
TLV|Tel Aviv|IL|me|32.0|34.9|4|1
BEY|Beirut|LB|me|33.8|35.5|3|2
AMM|Amman|JO|me|31.7|36.0|3|1
BGW|Baghdad|IQ|me|33.3|44.2|4|0
IKA|Tehran|IR|me|35.4|51.2|6|0
RUH|Riyadh|SA|me|24.9|46.7|5|0
JED|Jeddah|SA|me|21.7|39.2|5|2
DXB|Dubai|AE|me|25.3|55.4|6|4
DOH|Doha|QA|me|25.3|51.6|4|1
KWI|Kuwait|KW|me|29.2|48.0|3|0
GYD|Baku|AZ|me|40.5|50.0|3|1
TBS|Tbilisi|GE|me|41.7|45.0|2|2
CMN|Casablanca|MA|af|33.4|-7.6|4|2
ALG|Algiers|DZ|af|36.7|3.2|4|0
TUN|Tunis|TN|af|36.9|10.2|3|3
DSS|Dakar|SN|af|14.7|-17.1|3|1
LOS|Lagos|NG|af|6.6|3.3|7|0
ACC|Accra|GH|af|5.6|-0.2|4|0
ADD|Addis Ababa|ET|af|9.0|38.8|4|0
NBO|Nairobi|KE|af|-1.3|36.9|5|2
DAR|Dar es Salaam|TZ|af|-6.9|39.2|3|2
LAD|Luanda|AO|af|-8.9|13.2|3|0
JNB|Johannesburg|ZA|af|-26.1|28.2|6|0
CPT|Cape Town|ZA|af|-34.0|18.6|4|4
MRU|Mauritius|MU|af|-20.4|57.7|1|4
DEL|Delhi|IN|as|28.6|77.1|8|2
BOM|Mumbai|IN|as|19.1|72.9|8|1
BLR|Bangalore|IN|as|13.2|77.7|6|0
CCU|Kolkata|IN|as|22.7|88.4|6|0
MAA|Chennai|IN|as|13.0|80.2|5|0
KHI|Karachi|PK|as|24.9|67.2|6|0
DAC|Dhaka|BD|as|23.8|90.4|5|0
CMB|Colombo|LK|as|7.2|79.9|3|2
MLE|Maldives|MV|as|4.2|73.5|1|5
KTM|Kathmandu|NP|as|27.7|85.4|2|3
TAS|Tashkent|UZ|as|41.3|69.3|4|1
ALA|Almaty|KZ|as|43.4|77.0|4|0
BKK|Bangkok|TH|as|13.7|100.7|8|5
HKT|Phuket|TH|as|8.1|98.3|2|5
SIN|Singapore|SG|as|1.4|104.0|7|2
KUL|Kuala Lumpur|MY|as|2.7|101.7|6|2
CGK|Jakarta|ID|as|-6.1|106.7|8|0
DPS|Bali|ID|as|-8.7|115.2|3|5
SGN|Ho Chi Minh City|VN|as|10.8|106.7|6|1
HAN|Hanoi|VN|as|21.2|105.8|5|1
MNL|Manila|PH|as|14.5|121.0|7|1
HKG|Hong Kong|HK|as|22.3|113.9|8|2
CAN|Guangzhou|CN|as|23.4|113.3|8|0
PVG|Shanghai|CN|as|31.1|121.8|9|1
PEK|Beijing|CN|as|40.1|116.6|9|2
CTU|Chengdu|CN|as|30.6|104.0|7|1
TPE|Taipei|TW|as|25.1|121.2|6|1
ICN|Seoul|KR|as|37.5|126.5|8|1
CJU|Jeju|KR|as|33.5|126.5|3|5
HND|Tokyo|JP|as|35.6|139.8|10|2
KIX|Osaka|JP|as|34.4|135.2|7|2
CTS|Sapporo|JP|as|42.8|141.7|4|3
FUK|Fukuoka|JP|as|33.6|130.5|4|0
SYD|Sydney|AU|oc|-33.9|151.2|7|3
MEL|Melbourne|AU|oc|-37.7|144.8|7|1
BNE|Brisbane|AU|oc|-27.4|153.1|5|2
PER|Perth|AU|oc|-31.9|116.0|4|1
AKL|Auckland|NZ|oc|-37.0|174.8|5|2
CHC|Christchurch|NZ|oc|-43.5|172.5|3|2
NAN|Fiji|FJ|oc|-17.8|177.4|1|4
PPT|Tahiti|PF|oc|-17.6|-149.6|1|5`.split('\n').map(l => { const [id, name, c, reg, lat, lon, size, fun] = l.split('|'); return [id, { id, name, c, reg, lat: +lat, lon: +lon, size: +size, fun: +fun }]; }));
// name | maker | first year | last year built | seats | range km | speed km/h | flying cost against its time | reliability | comfort | look | fuel share
const PLANES = Object.fromEntries(`dc3|DC-3|Douglas|1936|1956|28|2400|310|1.04|70|34|2p|.24
c46|C-46 Commando|Curtiss|1945|1955|46|3200|300|1.12|58|26|2p|.27
il12|Il-14|Ilyushin|1950|1960|32|1900|340|1.08|68|32|2p|.26
cv240|Convair 340|Convair|1950|1958|44|2500|450|1|72|46|2p|.25
dc4|DC-4|Douglas|1942|1952|54|5300|365|1.08|72|36|4p|.27
dc6|DC-6B|Douglas|1950|1960|76|6200|500|.98|82|54|4p|.27
connie|Super Constellation|Lockheed|1951|1960|84|7700|530|1.06|66|66|4c|.29
strato|Stratocruiser|Boeing|1949|1955|72|6800|480|1.3|54|78|4p|.31
dc7|DC-7C|Douglas|1955|1960|92|8900|555|1.07|64|62|4p|.3
visc|Viscount|Vickers|1953|1965|62|2700|500|.93|80|66|4t|.27
f27|F27 Friendship|Fokker|1958|1988|48|2000|460|.95|84|52|2h|.25
brit|Britannia|Bristol|1957|1962|114|7100|570|1.02|70|66|4t|.3
electra|L-188 Electra|Lockheed|1958|1963|92|4500|600|1|68|58|4t|.29
il18|Il-18|Ilyushin|1959|1970|100|5200|625|1.03|74|48|4t|.31
comet|Comet 4|de Havilland|1958|1964|92|5200|800|1.22|66|76|4e|.4
cara|Caravelle|Sud Aviation|1959|1972|90|2700|800|1.05|76|70|2r|.38
b707|707-320|Boeing|1959|1978|160|9000|950|.98|80|72|4j|.4
dc8|DC-8|Douglas|1959|1972|165|8800|940|1|80|70|4j|.4
cv990|CV-990 Coronado|Convair|1961|1964|110|6000|990|1.3|62|72|4j|.43
b727|727-200|Boeing|1964|1984|150|4000|930|.98|84|64|3r|.39
vc10|VC10|Vickers|1964|1970|140|9000|930|1.12|82|82|4r|.41
dc9|DC-9|Douglas|1965|1982|105|2800|890|1|84|58|2r|.37
tu154|Tu-154|Tupolev|1972|1998|164|4500|900|1.15|68|48|3r|.43
b737|737-200|Boeing|1968|1988|115|3700|850|.97|86|58|2j|.37
b747|747-200|Boeing|1970|1991|380|11500|940|.96|80|80|jumbo|.42
dc10|DC-10|McDonnell Douglas|1971|1989|270|9600|920|1|68|72|3w|.41
l1011|TriStar|Lockheed|1972|1984|265|8500|920|1.02|78|78|3w|.41
a300|A300|Airbus|1974|2007|255|6500|880|.92|84|72|2w|.38
conc|Concorde|Aerospatiale-BAC|1976|1980|100|6700|2150|3.2|72|96|ssj|.62
md80|MD-80|McDonnell Douglas|1980|1999|150|4400|860|.98|86|62|2r|.36
b757|757|Boeing|1983|2004|195|7200|870|.96|88|64|2j|.36
b767|767-300|Boeing|1982|2014|235|10500|880|.94|88|74|2w|.36
a310|A310|Airbus|1983|1998|210|8800|880|.98|86|72|2w|.36
b733|737-300|Boeing|1984|1999|135|4400|860|.96|90|64|2j|.35
atr|ATR 72|ATR|1989|2045|70|1500|510|.9|84|46|2h|.27
a320|A320|Airbus|1988|2018|165|5700|870|.94|90|68|2j|.35
b744|747-400|Boeing|1989|2009|416|13400|940|.96|86|80|jumbo|.39
md11|MD-11|McDonnell Douglas|1990|2001|290|12400|930|1.06|74|74|3w|.39
crj|CRJ200|Bombardier|1992|2012|50|3000|830|1.14|86|46|2r|.35
a340|A340-300|Airbus|1993|2011|290|13500|890|1.04|90|82|4w|.38
a330|A330-300|Airbus|1994|2025|300|11700|880|.92|90|80|2w|.35
b777|777-300ER|Boeing|1997|2028|365|13600|905|.93|92|82|2w|.36
b738|737-800|Boeing|1998|2019|180|5700|870|.95|92|66|2j|.34
erj|E190|Embraer|2005|2022|100|4500|850|1.02|88|72|2j|.33
a380|A380|Airbus|2007|2021|525|15000|910|1|86|94|double|.38
b787|787-9|Boeing|2011|2045|290|14100|905|.9|84|90|2w|.33
a350|A350-900|Airbus|2015|2050|315|15000|910|.89|92|92|2w|.33
a220|A220-300|Airbus|2016|2045|140|6300|870|.93|86|84|2j|.31
a321|A321neo|Airbus|2017|2050|220|7400|870|.88|90|76|2j|.31
b7m|737 MAX 8|Boeing|2017|2042|185|6500|870|.92|72|70|2j|.32
b77x|777-9|Boeing|2027|2060|426|13500|905|.9|88|92|2w|.32
liner|Whisper 90|Nordic Aero|2030|2075|90|1100|480|.78|84|74|2h|.12
boom|Overture II|Rapid Air Works|2033|2070|80|7900|1850|2.1|78|96|ssj|.5
hydro|H2 Regional|Alpine Aircraft|2036|2090|180|4200|850|.8|82|82|2j|.16
wing|Manta 400|Coastline Aerospace|2041|2095|420|14500|920|.76|86|94|blend|.24
skim|Falcon Ray|Rapid Air Works|2052|2099|140|16000|5600|1.9|76|98|ssj|.45`.split('\n').map(l => { const [id, name, maker, y0, y1, seats, range, speed, eff, rel, feel, look, fuel] = l.split('|'); return [id, { id, name, maker, y0: +y0, y1: +y1, seats: +seats, range: +range, speed: +speed, eff: +eff, rel: +rel, feel: +feel, look, fuel: +fuel }]; }));
const FUEL = [[1950, 1], [1956.8, 1], [1957, 1.18], [1957.6, 1], [1973.7, 0.9], [1974.1, 1.9], [1978.9, 1.6], [1980, 2.7], [1982, 2.3], [1986, 1.2], [1990.6, 1.2], [1990.8, 2], [1991.4, 1.1], [1999, 0.8], [2004, 1.6], [2008.5, 3.2], [2009.1, 1.3], [2012, 2.5], [2014.7, 2.3], [2016, 1.1], [2019, 1.5], [2020.4, 0.8], [2021.5, 1.5], [2022.4, 2.9], [2024, 1.9], [2030, 1.8], [2036, 2.3], [2045, 2], [2080, 2]];
const PRICES = [{ name: 'Give-away', p: 0.68 }, { name: 'Low', p: 0.84 }, { name: 'Normal', p: 1 }, { name: 'High', p: 1.18 }, { name: 'Steep', p: 1.42 }];
const CABINS = [{ name: 'Packed', seats: 1.16, fare: 0.9, q: -11, text: 'Knees in the back, tickets for everybody' }, { name: 'Normal', seats: 1, fare: 1, q: 0, text: 'Honest seats' }, { name: 'Two classes', seats: 0.86, fare: 1.16, q: 7, text: 'A curtain, and better food in front of it' }, { name: 'Luxury', seats: 0.6, fare: 1.62, q: 17, text: 'Armchairs and champagne. Needs rich cities or long flights' }];
const SERVICE = {   // cost per traveller in 1950 dollars, spread over a normal flight
  meal: { name: 'Food', icon: '🍽️', opts: ['Water', 'Sandwich', 'Hot meal', 'Proper menu'], cost: [0, 0.35, 1, 2.6], q: [-6, 0, 4, 9] }, crew: { name: 'Cabin crew', icon: '🧑‍✈️', opts: ['The minimum', 'Normal', 'Plenty', 'One each'], cost: [0, 0.4, 1.1, 2.6], q: [-6, 0, 4, 9] },
  bags: { name: 'Bags', icon: '🧳', opts: ['Pay for each', 'One free', 'Two free', 'We carry it'], cost: [-0.7, 0, 0.5, 1.3], q: [-6, 0, 3, 6] }, clean: { name: 'Cleaning', icon: '🧽', opts: ['Sometimes', 'Every day', 'Every flight', 'Spotless'], cost: [0, 0.2, 0.6, 1.3], q: [-7, 0, 3, 6] }
};
// one-off ideas. year | cost (share of a year's sales, or a floor in 1950 $K) | months | effects: q quality, cost flying cost, pay extra sales, sell demand, rel punctuality, fuel
const IDEAS = [['radar', 'Weather radar', '📡', 1953, 6, { rel: 3, q: 1 }], ['duty', 'Duty-free trolley', '🍫', 1954, 5, { pay: 0.012 }], ['galley', 'Ovens on board', '🍲', 1952, 5, { q: 2 }], ['instal', 'Tickets in instalments', '🧾', 1954, 6, { sell: 0.04 }], ['bridge', 'Boarding bridges', '🌉', 1959, 8, { q: 2, rel: 1 }], ['stereo', 'Headphones and music', '🎧', 1963, 6, { q: 2 }], ['film', 'Films on a big screen', '🎞️', 1961, 7, { q: 3 }], ['comp', 'Booking computer', '🖥️', 1962, 12, { sell: 0.05, pay: 0.01 }], ['autol', 'Automatic landing', '🛬', 1968, 11, { rel: 4 }], ['lounge', 'Airport lounges', '🛋️', 1965, 7, { q: 3 }], ['cont', 'Bags in containers', '📦', 1969, 7, { rel: 2, cost: -0.01 }], ['cargo', 'Cargo under the floor', '🚚', 1966, 9, { pay: 0.035 }],
  ['biz', 'Business class', '💼', 1978, 8, { pay: 0.03, q: 2 }], ['miles', 'Frequent flyer club', '💳', 1981, 9, { sell: 0.08 }], ['glass', 'Glass cockpits', '🎛️', 1983, 10, { cost: -0.03, rel: 2 }], ['yield', 'Prices that change daily', '📈', 1985, 11, { pay: 0.05 }], ['etops', 'Two engines over the ocean', '🌊', 1985, 9, { cost: -0.02 }], ['tips', 'Winglets', '🪽', 1989, 9, { fuel: -0.045 }], ['smoke', 'No smoking', '🚭', 1988, 4, { q: 3 }], ['tv', 'A screen in every seat', '📺', 1992, 9, { q: 4 }], ['web', 'Booking on the internet', '🌐', 1996, 9, { cost: -0.02, sell: 0.05 }], ['bed', 'Seats that become beds', '🛏️', 1997, 9, { q: 4, pay: 0.015 }], ['ally', 'Global alliance', '🤝', 1997, 10, { sell: 0.09 }],
  ['kiosk', 'Self check-in', '🤳', 2002, 7, { cost: -0.015 }], ['extra', 'Pay for legroom', '🦵', 2006, 5, { pay: 0.03, q: -1 }], ['app', 'Boarding pass on the phone', '📱', 2009, 7, { q: 2, cost: -0.01 }], ['wifi', 'Internet in the air', '📶', 2010, 9, { q: 3, pay: 0.008 }], ['cont3', 'Smarter flight paths', '🧭', 2013, 9, { fuel: -0.05 }], ['saf', 'Cleaner fuel', '🌱', 2022, 11, { q: 3, sell: 0.04, fuel: 0.03 }], ['aisched', 'Planning by AI', '🧠', 2026, 10, { cost: -0.03, rel: 3 }], ['face', 'Your face is your ticket', '🙂', 2028, 8, { cost: -0.015, q: 1 }], ['sleep', 'Bunk beds in economy', '🛌', 2030, 9, { q: 4, pay: 0.02 }], ['form', 'Flying in formation, like geese', '🪿', 2035, 10, { fuel: -0.06 }], ['robot', 'Robot baggage handlers', '🤖', 2034, 9, { cost: -0.025, rel: 2 }], ['vr', 'Windows in the floor', '🪟', 2040, 9, { q: 5 }], ['one', 'One pilot, one computer', '👩‍✈️', 2044, 12, { cost: -0.05 }]
].map(([id, name, icon, year, months, fx]) => ({ id, name, icon, year, months, fx }));
const DEPTS = {
  mech: { name: 'Mechanics', icon: '🔧', base: 14, text: l => `Punctual ${(66 + l * 3)}%, old planes cost ${l * 6}% less` }, ads: { name: 'Advertising', icon: '📣', base: 10, text: l => (l ? `Fame grows by itself, up to ${Math.min(100, 20 + l * 9)}` : 'Nobody has heard of you') }, school: { name: 'Training', icon: '🎓', base: 12, text: l => `Quality +${(l * 1.6).toFixed(1)}` },
  sales: { name: 'Ticket offices', icon: '🎫', base: 16, text: l => `${l * 4}% more travellers` }, ops: { name: 'Planning', icon: '🗓️', base: 18, text: l => `Planes fly ${(l * 1.7).toFixed(0)}% more hours, room for ${12 + l * 14} routes` }, lab: { name: 'New ideas', icon: '💡', base: 9, text: l => (l ? `${1 + Math.floor(l / 3)} idea${l > 2 ? 's' : ''} at once, ${l * 9}% faster` : 'Ideas come slowly') }
};
const ROLES = {
  pilot: { name: 'The Pilot', icon: '👨‍✈️', text: 'You have landed on beaches, roads and once on a golf course.', plus: 'Planes break down less and fly more hours', minus: 'Advertising bores you' }, trader: { name: 'The Dealer', icon: '🤵', text: 'You could sell a used plane to its last owner.', plus: 'Planes cost 12% less', minus: 'Staff find you a bit slippery' },
  host: { name: 'The Host', icon: '🥂', text: 'Your parties are famous. Your lunches too.', plus: 'Better service and faster fame', minus: 'Everything on board costs more' }, planner: { name: 'The Planner', icon: '📐', text: 'You read timetables in bed.', plus: 'Flying costs 5% less', minus: 'You start with little fame' }
};
const RIVALS = [['Liberty Airways', '🦅', 'na', [[1950, .1], [1970, .095], [2000, .07], [2050, .05]]], ['Prairie Airways', '🌎', 'na', [[1950, .075], [1980, .08], [2010, .075], [2050, .05]]], ['Royal Kestrel', '👑', 'eu', [[1950, .06], [1980, .055], [2010, .045], [2050, .03]]], ['Air Lumière', '⚜️', 'eu', [[1950, .05], [1980, .045], [2010, .04], [2050, .03]]], ['Rheinflug', '🏰', 'eu', [[1955, 0], [1957, .015], [1980, .04], [2010, .05], [2050, .035]]], ['Red Star Lines', '🚩', 'eu', [[1950, .05], [1975, .1], [1990, .09], [1994, .02], [2050, .02]]], ['Sakura Air', '🌸', 'as', [[1951, 0], [1953, .008], [1980, .04], [2010, .035], [2050, .035]]], ['Southern Star', '🦘', 'oc', [[1950, .025], [1990, .025], [2050, .018]]], ['Condor del Sur', '🏔️', 'sa', [[1950, .02], [1990, .022], [2050, .025]]], ['Peanut Air', '🥜', 'na', [[1971, 0], [1980, .006], [2000, .035], [2020, .05], [2050, .05]]], ['Lotus Pacific', '🪷', 'as', [[1960, 0], [1965, .004], [1995, .03], [2050, .04]]], ['Zoomjet', '🍊', 'eu', [[1990, 0], [1995, .004], [2010, .04], [2050, .045]]], ['Gulf Falcon', '🐪', 'me', [[1985, 0], [1988, .003], [2010, .035], [2025, .055], [2050, .05]]], ['Jade Dragon', '🐉', 'as', [[1978, 0], [1985, .008], [2010, .06], [2030, .085], [2050, .09]]], ['Savanna Air', '🦒', 'af', [[1960, .004], [2010, .009], [2050, .03]]]].map(([name, icon, reg, s]) => ({ name, icon, reg, s }));
const ERAS = [[1950, 'Propellers and pearls', '🛩️', ''], [1959, 'The jet age', '✈️', 'Jets cut every trip in half. People fly for the weekend, just because they can.'], [1970, 'Jumbos', '🐘', 'Planes are suddenly huge, and cheap seats fill them. There is a piano bar upstairs.'], [1979, 'Open skies', '🌤️', 'Governments stop setting prices. Anyone may fly anywhere, and everyone tries.'], [1990, 'Clubs and cards', '💳', 'People collect miles as if they were stamps. The world joins up, one connection at a time.'], [2001, 'Cheap flights', '🥪', 'A flight costs less than the taxi to the airport. The sandwich costs more than the flight.'], [2012, 'Quiet giants', '🔇', 'Plastic planes sip fuel and cross half the world without a stop.'], [2028, 'Clean skies', '🌱', 'Batteries, hydrogen and strange new shapes. Even the birds look twice.'], [2045, 'Faster than the sun', '🌅', 'Leave after lunch and land before breakfast.']];
// demand: how much of the travel is left; reg: only there
const HISTORY = [{ from: 1956.8, to: 1957.4, name: 'Suez crisis', icon: '🚢', text: 'Tankers cannot pass the canal. Fuel is more expensive for a few months.', demand: 0.97 }, { from: 1973.8, to: 1975.2, name: 'Oil crisis', icon: '⛽', text: 'Fuel costs twice as much as last month. Thirsty old jets lose money on every flight.', demand: 0.9 }, { from: 1979.4, to: 1982, name: 'Second oil crisis', icon: '⛽', text: 'Fuel climbs again, and travellers stay at home.', demand: 0.9 }, { from: 1990.7, to: 1991.5, name: 'Gulf War', icon: '📰', text: 'Fuel jumps and people put off their trips.', demand: 0.86 }, { from: 2001.7, to: 2003.1, name: 'The world stops flying', icon: '🕯️', text: 'After September, airports are silent for days. It takes more than a year until people come back.', demand: 0.78 }, { from: 2008.7, to: 2010, name: 'Financial crisis', icon: '📉', text: 'Companies cancel business trips. Families go camping.', demand: 0.87 }, { from: 2010.29, to: 2010.38, name: 'Ash cloud', icon: '🌋', text: 'A volcano in Iceland closes the sky over Europe.', demand: 0.35, reg: 'eu' }, { from: 2020.2, to: 2021.8, name: 'Pandemic', icon: '😷', text: 'Borders close and planes stand in long rows on the runway. Fly what you can, and hold on to your money.', demand: 0.33, aid: 1 }, { from: 2022.2, to: 2023, name: 'Fuel shock', icon: '⛽', text: 'Travellers are back, but fuel is very expensive.', demand: 0.97 }];
const STEPS = [{ t: 'Open your first route', k: 'routes', at: 1 }, { t: 'Fly 1,000 travellers', k: 'pax', at: 1e3 }, { t: 'Own four planes', k: 'planes', at: 4 }, { t: 'Fly to five cities', k: 'cities', at: 5 }, { t: 'Fly 100,000 travellers', k: 'pax', at: 1e5 }, { t: 'Reach another part of the world', k: 'regions', at: 2 }, { t: 'Try a new idea', k: 'ideas', at: 1 }, { t: 'Fly to 12 cities', k: 'cities', at: 12 }, { t: 'Fly a jet', k: 'jet', at: 1 }, { t: 'Build a hub', k: 'hubs', at: 1 }, { t: 'Own 40 planes', k: 'planes', at: 40 }, { t: 'Fly 10 million travellers', k: 'pax', at: 1e7 }, { t: 'Become one of the five biggest', k: 'rank', at: 5 }, { t: 'Fly on every continent', k: 'regions', at: 7 }, { t: 'Reach a quality of 75', k: 'quality', at: 75 }, { t: 'Become the biggest airline in the world', k: 'rank', at: 1 }, { t: 'Fly to 60 cities', k: 'cities', at: 60 }, { t: 'Fly faster than sound', k: 'ssj', at: 1 }, { t: 'Fly a billion travellers', k: 'pax', at: 1e9 }];
// c = share of a year's sales
const EVENTS = [
  { id: 'star', icon: '🎬', title: 'A film star on board', text: 'She wants the whole front row, and a seat for her parrot.', opts: [{ t: 'Of course', c: 0.002, fame: 4, say: 'The parrot was in every newspaper. It wore your scarf.' }, { t: 'One seat, like everybody', fame: 1, say: 'She flew with somebody else. The parrot was sad.' }] },
  { id: 'strike', icon: '✊', title: 'Pilots on strike', text: 'Your pilots want more pay and better coffee.', need: 'six', opts: [{ t: 'Pay them', c: 0.014, say: 'They fly again, and they whistle.' }, { t: 'Just the coffee', do: 'strike' }] },
  { id: 'goose', icon: '🪿', title: 'Geese on the runway', text: 'A family of geese has moved in at {city}. Nobody dares to land.', opts: [{ t: 'Hire a dog', c: 0.001, fame: 1, say: 'The dog has a uniform now and more fans than you.' }, { t: 'Wait', do: 'delay' }] },
  { id: 'gear', icon: '🛬', title: 'A bumpy landing', text: 'One of your planes landed on two wheels instead of three. Everybody is fine, and the pilot is a hero.', opts: [{ t: 'Check every plane', c: 0.008, fame: 2, say: 'You found eleven loose screws and one lost umbrella.' }, { t: 'Give the pilot a medal', do: 'medal' }] },
  { id: 'war', icon: '⚔️', title: 'Price war', text: '{rival} halves its prices on your best route, {route}.', need: 'three', opts: [{ t: 'Fight back', c: 0.012, do: 'fight' }, { t: 'Let them bleed', do: 'war' }] },
  { id: 'mail', icon: '✉️', title: 'Air mail', text: 'The post office needs somebody reliable for a year.', to: 1985, opts: [{ t: 'Take the contract', do: 'mail' }, { t: 'We fly people', say: 'The letters went by train.' }] },
  { id: 'games', icon: '🏅', title: 'The Games are coming', text: '{city} hosts the Games next year.', opts: [{ t: 'Be the official airline', c: 0.01, do: 'games' }, { t: 'Watch it on television', say: 'The opening ceremony was very long.' }] },
  { id: 'bags', icon: '🧳', title: 'Lost: 400 bags', text: 'They have all gone to {city}. The people have not.', need: 'three', opts: [{ t: 'Fly them back tonight', c: 0.004, fame: 1, say: 'Everyone got a bag, and nearly everyone got their own.' }, { t: 'They will turn up', fame: -4, say: 'They did, in March.' }] },
  { id: 'used', icon: '🏷️', title: 'A bankrupt airline', text: 'Its planes stand in the desert, half price.', need: 'three', opts: [{ t: 'Buy three', do: 'cheap' }, { t: 'No, thank you', say: 'A farmer bought one. He keeps chickens in it.' }] },
  { id: 'king', icon: '🤴', title: 'A royal wedding', text: 'A prince wants to fly 200 guests, two swans and a cake.', opts: [{ t: 'Charter a plane', c: 0.004, fame: 5, say: 'The cake arrived whole. The swans enjoyed the view.' }, { t: 'Too risky', say: 'Your competitor dropped the cake.' }] },
  { id: 'green', icon: '🌳', title: 'Noise at night', text: 'People near {city} cannot sleep.', from: 1965, opts: [{ t: 'Stop flying at night', c: 0.006, fame: 3, say: 'They send you jam every summer.' }, { t: 'Send earplugs', fame: -2, say: 'They sent them back, with a note.' }] },
  { id: 'pilotess', icon: '👩‍✈️', title: 'The best in her class', text: 'She flies better than anybody, but no other airline will hire a woman.', to: 1978, opts: [{ t: 'Welcome aboard, Captain', fame: 4, do: 'captain' }, { t: 'Not yet', fame: -2, say: 'She started her own airline.' }] },
  { id: 'steward', icon: '🥨', title: 'The pretzel question', text: 'Your accountant can save a fortune with one pretzel less in every bag.', from: 1975, need: 'six', opts: [{ t: 'Do it', do: 'pretzel' }, { t: 'Never', fame: 1, say: 'The pretzels stay. The accountant sulks.' }] }
];
const NAMES = ['Blue Heron Air', 'Marmara Air', 'Comet Airways', 'Northwind', 'Sunbird'];
const LIVERY = { colors: ['#f4f6f8', '#d8dde2', '#1d2f5e', '#1f7fd1', '#22a6b8', '#1f8a5b', '#8fbf3a', '#f2c230', '#f08a2c', '#d63a35', '#8e2447', '#6a45a8', '#e887a8', '#23272d'], stripes: ['Plain', 'Line', 'Belly', 'Swoosh', 'Big nose', 'Rainbow'], signs: ['', '★', '☾', '♥', '♛', '✿', '⚓', '☀', '♞', '❄', '⚡', '♣'] };
const data = { START, TICKS, INDEX, YIELD, TRAFFIC, REGIONS, PORTS, PLANES, FUEL, PRICES, CABINS, SERVICE, IDEAS, DEPTS, ROLES, RIVALS, ERAS, HISTORY, STEPS, EVENTS, NAMES, LIVERY };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);
