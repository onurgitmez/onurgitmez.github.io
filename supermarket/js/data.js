// Super Bakkal: from a corner shop in Ankara to the biggest supermarket chain in the country.
(function (root) {
// Every product: name | icon | normal wholesale price (₺) | popularity | shelf life in days (0 = keeps) | tags | size
// tags, small letters = season (p spring, s summer, a autumn, w winter; doubled = stronger)
// tags, capitals = which occasions people buy it for (see CALENDAR and RANDOM)
// kvi = how well people remember the prices in this aisle (1 to 3). markup = normal retail price over wholesale.
const RAW = {
  bakery: { name: 'Bakery', icon: '🥖', tier: 0, w: 15, markup: 1.38, kvi: 3, fit: 3000, color: '#D98E3F', goods: `
White loaf|🍞|11|10|2||1
Village bread|🍞|32|5|3||1
Simit|🥯|9|9|2||1
Ramazan pidesi|🫓|18|1|2|R|1
Poğaça|🥐|12|6|2||1
Wholemeal loaf|🍞|28|4|3||1
Toast bread|🍞|34|5|6|K|1
Burger buns|🍔|30|2|6|sGM|1
Baklava|🍯|260|1.5|7|BR|1
Lavash|🫓|24|4|5|G|1
Cookies, fresh|🍪|65|2|6|K|1
Birthday cake|🎂|310|1|4|VD|2
Croissant|🥐|22|3|3||1
Revani|🍰|90|1.2|5|RB|1` },
  dairy: { name: 'Dairy & breakfast', icon: '🥛', tier: 0, w: 15, markup: 1.24, kvi: 3, fit: 6000, cold: 1, color: '#6FB7E9', goods: `
Milk 1 L|🥛|33|10|8||1
Eggs, 15 pack|🥚|72|8|14|R|2
White cheese|🧀|155|7|20|R|1
Yoghurt 2 kg|🥣|78|8|12|R|2
Ayran|🥛|14|7|12|sRGH|1
Butter|🧈|165|4|30|R|1
Kaşar cheese|🧀|190|5|25|RK|1
Olives|🫒|120|5|40|R|1
Honey|🍯|210|2|0|wRC|1
Strawberry jam|🍓|75|3|0|R|1
Cocoa hazelnut spread|🍫|95|4|0|K|1
Cream cheese|🧀|48|3|18||1
Kaymak|🍦|60|2|7|R|1
Kefir|🥛|42|2|12|C|1
Tahini & molasses|🥄|130|1.6|0|wwRC|1
Lactose-free milk|🥛|42|2|14||1` },
  produce: { name: 'Fruit & veg', icon: '🍅', tier: 0, w: 17, markup: 1.46, kvi: 2, fit: 4000, fresh: 1, color: '#58B04C', goods: `
Tomatoes|🍅|26|10|5|ssG|1
Cucumbers|🥒|24|7|5|ssG|1
Potatoes|🥔|15|8|14|a|1
Onions|🧅|13|8|16|a|1
Green peppers|🫑|32|6|5|ssG|1
Aubergines|🍆|28|5|6|ssG|1
Lemons|🍋|30|5|12|wC|1
Bananas|🍌|62|7|5||1
Apples|🍎|32|6|14|aa|1
Oranges|🍊|28|5|10|wwC|1
Mandarins|🍊|30|4|8|ww|1
Watermelon|🍉|75|4|6|ssH|5
Melon|🍈|60|2.5|6|ssH|4
Strawberries|🍓|80|3|3|pp|1
Cherries|🍒|90|2.5|4|s|1
Peaches|🍑|48|3|5|ss|1
Grapes|🍇|52|3|5|aa|1
Lettuce|🥬|22|5|4|pG|1
Parsley & dill|🌿|9|6|3|R|1
Spinach|🥬|30|3|4|ww|1
Carrots|🥕|20|5|12|w|1
Mushrooms|🍄|65|3|4|aG|1
Garlic|🧄|110|3|30|CT|1
Pomegranates|🍎|45|2|14|aaR|1
Corn on the cob|🌽|18|2.5|5|ssG|1
Avocado|🥑|38|2|5||1` },
  pantry: { name: 'Pantry', icon: '🍝', tier: 0, w: 14, markup: 1.2, kvi: 3, fit: 2500, color: '#C9A24B', goods: `
Pasta 500 g|🍝|18|9|0||1
Baldo rice 1 kg|🍚|68|7|0|RT|1
Bulgur 1 kg|🌾|32|5|0|R|1
Red lentils|🫘|45|5|0|wwRC|1
Flour 2 kg|🌾|44|5|0|RBT|2
Sugar 1 kg|🍬|34|7|0|RBT|1
Sunflower oil 5 L|🌻|360|5|0|RT|4
Olive oil 1 L|🫒|270|3|0||1
Tomato paste|🥫|72|6|0|TR|1
Chickpeas|🫘|58|3|0|wR|1
Dried beans|🫘|75|3|0|w|1
Tinned tuna|🐟|62|4|0||1
Instant noodles|🍜|14|5|0|K|1
Salt|🧂|12|3|0|TQ|1
Vinegar|🍶|28|2|0|TX|1
Yeast|🫙|9|2|0|RT|1
Semolina|🌾|24|2|0|RB|1
Tinned corn|🌽|38|2.5|0||1` },
  snacks: { name: 'Snacks & sweets', icon: '🍫', tier: 0, w: 14, markup: 1.36, kvi: 1, fit: 2500, color: '#B4553F', goods: `
Chocolate bar|🍫|24|10|0|VK|1
Potato crisps|🥔|32|9|0|sMGY|2
Wafer|🧇|11|8|0|K|1
Biscuits|🍪|18|8|0|K|1
Chewing gum|🫧|10|6|0||1
Sunflower seeds|🌻|42|6|0|MM|1
Mixed nuts|🥜|185|4|0|MYB|1
Turkish delight|🍬|95|2|0|BB|1
Holiday candy|🍬|110|1.2|0|BBB|1
Gift chocolates|💝|190|1.5|0|VVBY|1
Popcorn|🍿|20|4|0|MY|1
Cake bar|🍰|12|6|0|K|1
Gummy bears|🐻|28|4|0|D|1
Pretzels|🥨|26|3|0|M|1
Corn snacks|🌽|22|6|0|MG|2
Dried apricots|🍑|140|1.6|0|RY|1
Dates|🌴|120|1.4|0|RRR|1
Protein bar|💪|38|2|0||1` },
  drinks: { name: 'Drinks', icon: '🥤', tier: 0, w: 14, markup: 1.34, kvi: 2, fit: 3500, color: '#3E7FD1', goods: `
Water 1.5 L|💧|9|10|0|ssHH|2
Water 5 L|💧|28|6|0|sH|5
Cola 2.5 L|🥤|48|8|0|sMGHYR|3
Orangeade 1 L|🍊|32|5|0|sHG|1
Mineral water, 6 pack|🫧|42|7|0|sRGH|2
Fruit juice 1 L|🧃|38|6|0|K|1
Cold tea|🧋|30|6|0|ssH|1
Energy drink|⚡|36|5|0|M|1
Lemonade|🍋|40|4|0|ssH|1
Şalgam|🥕|28|3|0|GR|1
Cola can|🥤|22|8|0|sHM|1
Soda, lemon|🥤|18|5|0|sH|1
Ramazan şerbeti|🌹|45|0.8|0|RRR|1
Sports drink|🏃|34|2|0|sH|1
Juice box|🧃|9|5|0|KK|1
Sparkling grape juice|🍇|85|0.9|0|YYYV|1` },
  hot: { name: 'Tea & coffee', icon: '☕', tier: 1, w: 7, markup: 1.26, kvi: 2, fit: 3000, color: '#7B4A2E', goods: `
Black tea 1 kg|🍵|185|9|0|wR|1
Turkish coffee|☕|62|7|0|B|1
Instant coffee|☕|210|4|0|w|1
3-in-1 coffee|☕|9|7|0|K|1
Filter coffee|☕|240|3|0||1
Herbal tea|🌼|48|4|0|wwC|1
Green tea|🍵|52|3|0||1
Hot chocolate|🍫|70|2.5|0|wwC|1
Salep|🥛|85|1.6|0|wwC|1
Coffee capsules|☕|160|2|0||1
Sugar cubes|🧊|42|5|0|B|1
Coffee creamer|🥛|58|3|0||1` },
  cleaning: { name: 'Cleaning', icon: '🧽', tier: 1, w: 8, markup: 1.3, kvi: 2, fit: 2500, color: '#2BA6A0', goods: `
Laundry powder|🧺|260|5|0|X|3
Liquid detergent|🧴|230|5|0|X|3
Fabric softener|🌸|95|5|0|X|2
Washing-up liquid|🫧|58|7|0|XQ|1
Dishwasher tablets|🧼|240|4|0||1
Bleach|🧪|42|5|0|XXQ|2
Surface cleaner|🧽|64|6|0|XX|1
Glass cleaner|🪟|48|3|0|XX|1
Bin bags|🗑️|32|6|0|XQ|1
Sponges|🧽|24|5|0|XX|1
Kitchen roll|🧻|85|6|0|XG|3
Toilet paper, 24|🧻|190|7|0||5
Rubber gloves|🧤|38|2|0|XXQ|1
Mop & bucket|🪣|280|1|0|XXX|4
Aluminium foil|📜|46|3|0|GQT|1
Freezer bags|🛍️|34|3|0|QQT|1` },
  care: { name: 'Personal care', icon: '🧴', tier: 1, w: 7, markup: 1.38, kvi: 1, fit: 2500, color: '#C26BA3', goods: `
Shampoo|🧴|95|6|0||1
Shower gel|🚿|78|5|0||1
Toothpaste|🪥|62|6|0||1
Toothbrush|🪥|45|4|0||1
Soap bars|🧼|48|5|0||1
Deodorant|💨|88|5|0|sH|1
Razor blades|🪒|140|3|0||1
Hand cream|🤲|55|3|0|ww|1
Sun cream|🌞|240|1.4|0|sssH|1
Kolonya|🍋|85|3|0|BBC|1
Tissues|🤧|28|6|0|wC|2
Sanitary pads|🌸|80|5|0||1
Hair dye|💇|130|2|0||1
Perfume gift set|🎁|420|0.7|0|VVY|1
Cotton buds|☁️|22|3|0||1
Lip balm|💋|38|2|0|wwC|1
Mosquito spray|🦟|110|1.2|0|sssH|1` },
  frozen: { name: 'Frozen & ice cream', icon: '🧊', tier: 1, w: 8, markup: 1.36, kvi: 1, fit: 9000, cold: 1, color: '#8FD0EE', goods: `
Ice cream cone|🍦|24|8|0|ssHHD|1
Ice cream tub|🍨|130|4|0|ssHH|2
Frozen pizza|🍕|95|5|0|M|2
Chips, frozen|🍟|78|5|0|M|2
Frozen peas|🫛|52|3|0|w|1
Mantı|🥟|140|4|0|w|1
Börek, ready to bake|🥧|110|4|0|R|1
Chicken nuggets|🍗|120|4|0|K|1
Frozen fruit|🫐|105|1.5|0|H|1
Ice cubes|🧊|30|1.6|0|ssHG|3
Fish fingers|🐟|115|2|0||1
Frozen baklava dough|🥮|75|1.4|0|RB|1` },
  butcher: { name: 'Butcher', icon: '🥩', tier: 2, w: 10, markup: 1.24, kvi: 3, fit: 14000, cold: 1, counter: 1, color: '#C43B3B', goods: `
Minced beef|🥩|430|8|3|R|1
Beef cubes|🥩|520|5|3|RQ|1
Lamb chops|🍖|640|3|3|GQ|1
Köfte, ready|🍢|390|6|3|GGR|1
Steak|🥩|690|2.5|3|VG|1
Chicken breast|🍗|165|8|3||1
Whole chicken|🍗|110|7|3|G|2
Chicken wings|🍗|130|5|3|GGM|1
Turkey, whole|🦃|480|0.6|5|YYY|5
Liver|🥩|280|2|2||1
Şiş kebab|🍢|540|3|3|GG|1
Stewing bones|🍖|60|2|4|wwC|2` },
  deli: { name: 'Deli & meze', icon: '🥓', tier: 2, w: 8, markup: 1.42, kvi: 1, fit: 10000, cold: 1, counter: 1, color: '#A8574A', goods: `
Sucuk|🌭|280|7|25|RG|1
Pastırma|🥓|690|2|25|RY|1
Salami|🥪|150|5|16|K|1
Sausages|🌭|140|5|16|GM|1
Hummus|🫘|75|3|6||1
Haydari|🥣|70|3|5|G|1
Stuffed vine leaves|🍃|95|3|5|RB|1
Russian salad|🥗|80|3|4|YYM|1
Old kaşar|🧀|420|2|30|Y|1
Tulum cheese|🧀|360|2|30||1
Pickles|🥒|65|5|60|GR|1
Çiğ köfte|🌶️|90|4|2|M|1
Smoked turkey|🦃|230|2|14|Y|1
Roast chicken|🍗|145|4|1||2` },
  baby: { name: 'Baby', icon: '🍼', tier: 2, w: 5, markup: 1.2, kvi: 3, fit: 4000, color: '#F2B6C6', goods: `
Nappies, big pack|👶|390|8|0||4
Wet wipes|🧻|42|9|0|X|1
Baby formula|🍼|460|4|0||1
Baby food jar|🥣|38|6|0||1
Baby shampoo|🧴|95|3|0||1
Baby biscuits|🍪|44|5|0||1
Baby bottle|🍼|180|1.5|0||1
Dummy|👶|110|1.5|0||1
Nappy cream|🧴|125|2.5|0||1
Baby laundry liquid|🧺|210|2|0||2` },
  sauces: { name: 'Spices & sauces', icon: '🌶️', tier: 2, w: 6, markup: 1.44, kvi: 1, fit: 2500, color: '#E06A2B', goods: `
Red pepper flakes|🌶️|58|7|0|RQ|1
Black pepper|⚫|72|5|0|Q|1
Dried mint|🌿|34|5|0|R|1
Cumin|🟤|40|4|0|Q|1
Thyme|🌿|36|4|0|GQ|1
Ketchup|🍅|56|7|0|GMK|1
Mayonnaise|🥚|62|6|0|GMY|1
Mustard|🌭|48|3|0|GM|1
Pomegranate molasses|🍷|70|4|0|G|1
Pepper paste|🫙|95|4|0|TT|1
Soy sauce|🍶|65|2|0||1
Hot sauce|🔥|58|3|0|GM|1
Cinnamon|🟫|42|2|0|wB|1
Vanilla & baking powder|🧁|12|4|0|RB|1
BBQ sauce|🍖|68|2|0|GG|1` },
  pet: { name: 'Pets', icon: '🐈', tier: 2, w: 5, markup: 1.32, kvi: 2, fit: 3000, color: '#8C8FC9', goods: `
Cat food, dry|🐈|210|7|0||2
Cat food, tin|🐟|28|9|0||1
Dog food, dry|🐕|320|5|0||4
Cat litter|🪨|130|7|0||5
Dog treats|🦴|65|4|0||1
Cat treats|🐾|45|5|0||1
Bird seed|🐦|55|2|0|w|1
Fish flakes|🐠|60|1|0||1
Scratching post|🐈|380|0.6|0||5
Pet shampoo|🧴|110|1|0|s|1` },
  fish: { name: 'Fishmonger', icon: '🐟', tier: 3, w: 6, markup: 1.44, kvi: 2, fit: 20000, cold: 1, counter: 1, fresh: 1, color: '#3C6E91', goods: `
Anchovies|🐟|120|9|2|ww|1
Sea bass|🐟|290|6|2||1
Sea bream|🐟|280|6|2||1
Salmon|🍣|560|4|3|Y|1
Bonito|🐟|180|5|2|aa|1
Bluefish|🐟|380|3|2|aa|1
Prawns|🦐|480|3|2|VY|1
Mussels|🦪|150|2|2|s|1
Calamari|🦑|360|2|3|s|1
Trout|🐟|190|3|2|p|1` },
  school: { name: 'Stationery & toys', icon: '✏️', tier: 3, w: 5, markup: 1.55, kvi: 1, fit: 3500, color: '#F0C02E', goods: `
Notebook|📓|32|7|0|KKK|1
Pens, 10 pack|🖊️|48|6|0|KKK|1
Coloured pencils|🖍️|85|3|0|KKKD|1
School bag|🎒|420|1.2|0|KKKK|3
Lunch box|🥪|140|1.4|0|KKK|1
Ruler & compass|📐|55|1.6|0|KKKK|1
Toy car|🚗|95|3|0|DDB|1
Doll|🪆|230|2|0|DDY|1
Building blocks|🧱|390|1.4|0|DDY|2
Football|⚽|190|2|0|sDM|3
Jigsaw|🧩|160|1.6|0|wDY|1
Board game|🎲|310|1.2|0|wYD|2
Wrapping paper|🎁|26|2|0|YYYV|1
Glue & tape|📎|38|3|0|KK|1` },
  kitchen: { name: 'Home & kitchen', icon: '🍳', tier: 3, w: 5, markup: 1.58, kvi: 1, fit: 3500, color: '#7E8B8F', goods: `
Tea glasses, 6|🍵|110|4|0|RB|1
Frying pan|🍳|390|2|0|F|2
Çaydanlık|🫖|520|1.4|0|FB|2
Storage boxes|📦|130|4|0|QX|2
Glass jars, 6|🫙|95|2|0|TTTT|3
Chef's knife|🔪|260|1.4|0|QQF|1
Bath towel|🛁|180|3|0|F|2
Candles|🕯️|60|3|0|wVY|1
Light bulbs|💡|55|5|0|a|1
Batteries|🔋|75|6|0|DY|1
Bed linen|🛏️|640|1.2|0|FX|3
Barbecue|🔥|480|0.8|0|GGG|5
Charcoal|⚫|85|1.6|0|GGGGQ|4
Umbrella|☂️|150|1.5|0|aawp|1` },
  organic: { name: 'Organic & diet', icon: '🌱', tier: 3, w: 5, markup: 1.52, kvi: 1, fit: 5000, color: '#93B93C', goods: `
Oat milk|🥛|78|5|0||1
Gluten-free bread|🍞|95|4|7||1
Organic eggs|🥚|130|5|14||1
Granola|🥣|120|4|0||1
Chia seeds|🌱|95|2|0||1
Rice cakes|🍘|48|5|0||1
Organic milk|🥛|68|4|8||1
Quinoa|🌾|140|2|0||1
Almond butter|🥜|260|2|0||1
Tofu|⬜|110|2|12||1
Sugar-free chocolate|🍫|75|3|0|V|1
Multivitamins|💊|320|3|0|wwC|1` },
  textile: { name: 'Clothing', icon: '👕', tier: 4, w: 5, markup: 1.72, kvi: 1, fit: 6000, color: '#5B4B8A', goods: `
Socks, 5 pack|🧦|95|7|0|wC|1
T-shirt|👕|160|6|0|ssF|1
Pyjamas|🌙|340|3|0|wFB|1
Slippers|🥿|140|4|0|w|1
Woolly hat|🧶|130|1.6|0|wwwC|1
Gloves & scarf|🧣|210|1.5|0|wwwC|1
Swimsuit|🩱|290|1.2|0|sss|1
School shirt|👔|230|1.2|0|KKKK|1
Rain jacket|🧥|620|1.2|0|aapF|2
Children's shoes|👟|540|1.8|0|KKBB|2
Flip-flops|🩴|120|1.6|0|sss|1
Hoodie|🧥|480|2|0|aaF|2` },
  tech: { name: 'Electronics', icon: '📺', tier: 4, w: 4, markup: 1.22, kvi: 2, fit: 9000, color: '#2E3A4D', goods: `
Phone charger|🔌|180|6|0||1
Earbuds|🎧|650|4|0|FYV|1
Television 55"|📺|14500|0.4|0|FFM|8
Kettle|🫖|620|2|0|FR|2
Fan|🌀|1100|0.8|0|sssHHH|4
Electric heater|🔥|1300|0.8|0|wwCCC|4
Hair dryer|💨|780|1.4|0|FV|2
Robot vacuum|🤖|8200|0.35|0|FFX|4
Coffee machine|☕|2900|0.7|0|FFY|3
Power bank|🔋|520|3|0|F|1
Smart watch|⌚|2400|0.8|0|FFYV|1
Game controller|🎮|1500|0.8|0|FFYD|1
Iron|👔|1250|1|0|FF|3
Air fryer|🍟|3200|0.8|0|FFF|4` },
  garden: { name: 'Garden & outdoor', icon: '🪴', tier: 4, w: 4, markup: 1.6, kvi: 1, fit: 5000, color: '#3F7A45', goods: `
Potted flower|🌷|85|5|10|ppV|2
Roses, bunch|🌹|140|2|4|VVVV|1
Potting soil|🪴|95|3|0|pp|5
Flower seeds|🌻|28|4|0|pp|1
Garden hose|🚿|360|1|0|sp|4
Folding chair|🪑|480|1.4|0|ssG|5
Beach umbrella|⛱️|620|0.8|0|sssH|5
Cool box|🧊|720|0.9|0|ssGH|5
Picnic blanket|🧺|240|1.4|0|sGG|2
Inflatable pool|🏊|1400|0.4|0|sssHH|6
Tent|⛺|2600|0.35|0|ss|6
New Year tree|🎄|540|0.5|0|YYYYY|6` }
};
const slug = t => t.toLowerCase().replace(/[^a-zçğıöşü0-9]+/g, '-').replace(/^-|-$/g, '');
const AISLES = [], AISLE = {}, GOODS = [], GOOD = {};
for (const id in RAW) {
  const a = { id, ...RAW[id], items: [] };
  a.goods.trim().split('\n').forEach(line => {
    const [name, icon, cost, pop, life, tags, size] = line.split('|');
    const g = { id: slug(name), aisle: id, name, icon, cost: +cost, pop: +pop, life: +life, tags: tags || '', size: +size };
    if (GOOD[g.id]) throw new Error('two products called ' + name);
    a.items.push(g); GOODS.push(g); GOOD[g.id] = g;
  });
  delete a.goods;
  a.pop = a.items.reduce((t, g) => t + g.pop, 0);
  AISLES.push(a); AISLE[id] = a;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEK = [0.9, 0.88, 0.94, 0.98, 1.1, 1.26, 1.16];
const MLEN = 10, YLEN = 120;      // a month is ten days here, so a year passes in an evening
// from/to are days of the year (0 = 1 January). k = how much one capital letter adds to demand.
const CALENDAR = [
  { tag: 'V', name: "Valentine's Day", icon: '💝', from: 13, to: 14, k: 1.6, foot: 1.05, hint: 'chocolates, flowers and gifts' },
  { tag: 'R', name: 'Ramazan', icon: '🌙', from: 20, to: 29, k: 0.75, foot: 1.12, hint: 'pide, dates, eggs, cheese and everything for iftar' },
  { tag: 'B', name: 'Ramazan Bayramı', icon: '🍬', from: 30, to: 32, k: 2, foot: 1.1, hint: 'candy, baklava, kolonya and coffee' },
  { tag: 'D', name: "Children's Day", icon: '🎈', from: 37, to: 38, k: 1.6, foot: 1.05, hint: 'toys, sweets and ice cream' },
  { tag: 'X', name: 'Spring cleaning', icon: '🧽', from: 43, to: 47, k: 0.9, foot: 1.03, hint: 'bleach, cleaners, bin bags and mops' },
  { tag: 'Q', name: 'Kurban Bayramı', icon: '🐑', from: 54, to: 57, k: 1.3, foot: 1.08, hint: 'freezer bags, knives, spices and charcoal' },
  { tag: 'G', name: 'Picnic season', icon: '🔥', from: 60, to: 67, k: 0.7, foot: 1.05, hint: 'köfte, wings, charcoal, salad and cola' },
  { tag: 'K', name: 'Back to school', icon: '🎒', from: 80, to: 85, k: 0.9, foot: 1.08, hint: 'notebooks, juice boxes, biscuits and lunch things' },
  { tag: 'T', name: 'Winter preserves', icon: '🫙', from: 88, to: 92, k: 1, foot: 1.04, hint: 'jars, salt, vinegar, tomato paste and garlic' },
  { tag: 'F', name: 'November sales', icon: '🏷️', from: 106, to: 109, k: 1.3, foot: 1.12, hint: 'electronics, clothes and pans' },
  { tag: 'Y', name: 'New Year', icon: '🎄', from: 114, to: 119, k: 0.9, foot: 1.15, hint: 'turkey, nuts, sparkling juice and presents' }
];
// weather and surprises: known only a day ahead
const RANDOM = {
  H: { name: 'Heatwave', icon: '🥵', k: 0.8, foot: 0.97, len: 4, hint: 'water, ice cream, watermelon and fans' },
  C: { name: 'Cold snap', icon: '🥶', k: 0.8, foot: 0.93, len: 4, hint: 'herbal tea, salep, honey and heaters' },
  M: { name: 'Big match night', icon: '⚽', k: 1.1, foot: 1.08, len: 1, hint: 'crisps, sunflower seeds, cola and pizza' }
};

const TIERS = [
  { name: 'Bakkal', icon: '🏪', bays: 8, reg: 1, store: 1600, rent: 1500, foot: 175, items: 5, cost: 0 },
  { name: 'Minimarket', icon: '🏬', bays: 16, reg: 3, store: 6500, rent: 12e3, foot: 400, items: 6.4, cost: 150e3, rep: 40 },
  { name: 'Market', icon: '🛒', bays: 32, reg: 6, store: 22e3, rent: 52e3, foot: 820, items: 8.2, cost: 1.5e6, rep: 52 },
  { name: 'Supermarket', icon: '🏢', bays: 56, reg: 11, store: 58e3, rent: 165e3, foot: 1500, items: 10, cost: 8e6, rep: 58 },
  { name: 'Hypermarket', icon: '🏟️', bays: 88, reg: 20, store: 130e3, rent: 400e3, foot: 2400, items: 11.5, cost: 32e6, rep: 66 }
];
const BAY = 260, SLOTS = 5;       // one shelf holds 260 units and up to 5 products
const PRICES = [
  { name: 'Low', f: 0.96, feel: 0.88 }, { name: 'Normal', f: 1, feel: 1 }, { name: 'High', f: 1.07, feel: 1.16 }
];
const COVER = [
  { name: 'Lean', days: 1.45, note: 'less waste, more gaps' }, { name: 'Normal', days: 2.1, note: 'a day of spare' }, { name: 'Deep', days: 3.4, note: 'rarely runs out' }
];
const SHOPPERS = [
  { id: 'local', name: 'Neighbours', icon: '🧍', share: 34, items: 0.85, sens: 1, fav: { bakery: 1.4, dairy: 1.2 }, color: '#3E7FD1' },
  { id: 'family', name: 'Families', icon: '👨‍👩‍👧', share: 24, items: 1.7, sens: 1.1, fav: { baby: 2.4, cleaning: 1.4, frozen: 1.3, school: 1.6, pantry: 1.2 }, color: '#E3262E' },
  { id: 'student', name: 'Students', icon: '🧑‍🎓', share: 16, items: 0.6, sens: 1.5, fav: { snacks: 2, drinks: 1.6, hot: 1.3, frozen: 1.3, tech: 1.3 }, color: '#F0A11E' },
  { id: 'senior', name: 'Pensioners', icon: '👵', share: 14, items: 0.75, sens: 1.6, fav: { produce: 1.7, bakery: 1.4, butcher: 1.2, garden: 1.5 }, color: '#8C6FB5' },
  { id: 'pro', name: 'Office workers', icon: '👩‍💼', share: 12, items: 0.95, sens: 0.35, fav: { organic: 2.4, deli: 1.8, fish: 1.6, hot: 1.4, pet: 1.4 }, color: '#1E8E6A' }
];
const STAFF = {
  cashier: { name: 'Cashiers', icon: '🧾', wage: 1700, note: 'Short queues' },
  stocker: { name: 'Stockers', icon: '📦', wage: 1600, note: 'Bring goods from the back to the shelves' },
  cleaner: { name: 'Cleaners', icon: '🧹', wage: 1400, note: 'A clean shop makes happy customers' },
  counter: { name: 'Counter staff', icon: '🔪', wage: 2400, note: 'Butcher, deli and fish counters need them' }
};
const UPGRADES = {
  racks:    { name: 'Storage racks', icon: '🗄️', tier: 0, base: 9e3, max: 5, text: 'Backroom space +35%' },
  light:    { name: 'Better lighting', icon: '💡', tier: 0, base: 12e3, max: 1, text: 'Customers are a little happier' },
  sticker:  { name: 'Yellow stickers', icon: '🏷️', tier: 0, base: 14e3, max: 1, text: 'Food on its last day sells at half price instead of going in the bin' },
  scanner:  { name: 'Barcode scanners', icon: '📟', tier: 0, base: 22e3, max: 1, text: 'Checkouts work 35% faster' },
  scooter:  { name: 'Delivery scooter', icon: '🛵', tier: 1, base: 45e3, max: 3, text: 'Phone and app orders: 5% more customers' },
  coldroom: { name: 'Cold room', icon: '❄️', tier: 1, base: 60e3, max: 1, text: 'Chilled and fresh food keeps 40% longer' },
  aircon:   { name: 'Air conditioning', icon: '🌬️', tier: 1, base: 70e3, max: 1, text: 'Happier customers, and heatwaves bring people in' },
  loyalty:  { name: 'Loyalty card', icon: '💳', tier: 1, base: 90e3, max: 1, text: '6% more customers, and bigger baskets' },
  oven:     { name: 'In-store bakery', icon: '🥖', tier: 2, base: 240e3, max: 1, text: 'Bakery goods cost 25% less and the smell sells' },
  selfpay:  { name: 'Self-checkouts', icon: '🤖', tier: 2, base: 280e3, max: 3, text: 'Work like two extra cashiers, no wages' },
  parking:  { name: 'Car park', icon: '🅿️', tier: 2, base: 350e3, max: 1, text: '8% more customers, mostly families' },
  power:    { name: 'Generator', icon: '🔌', tier: 1, base: 40e3, max: 1, text: 'Power cuts do no harm' },
  solar:    { name: 'Solar roof', icon: '☀️', tier: 3, base: 1.6e6, max: 1, text: 'Rent and energy bills down 25%' },
  cafe:     { name: 'Café corner', icon: '☕', tier: 3, base: 1.2e6, max: 1, text: 'Earns a little from every customer and makes them happier' },
  online:   { name: 'Online shop', icon: '📱', tier: 3, base: 2.4e6, max: 1, text: '12% more customers' }
};
// people who take a chore off your hands. wage is multiplied by the size of the shop
const HELPERS = {
  buyer:   { name: 'Buyer', icon: '🧑‍💻', tier: 0, wage: 700, text: 'Orders ahead for seasons, holidays and weather by itself' },
  scout:   { name: 'Deal scout', icon: '🕵️', tier: 1, wage: 700, text: 'Buys good wholesale deals for you' },
  foreman: { name: 'Shift manager', icon: '📋', tier: 1, wage: 900, text: 'Hires and lets go staff to match the number of customers' },
  adman:   { name: 'Flyer designer', icon: '🎨', tier: 1, wage: 700, text: 'Prints a new flyer whenever the old one ends' },
  planner: { name: 'Aisle planner', icon: '📐', tier: 2, wage: 900, text: 'Rearranges the shelves every month to fit what people buy, and fills empty places' }
};

// Branches: each place wants a certain kind of shop
const FORMATS = {
  express:  { name: 'Express', icon: '🏪', note: 'Small and quick, for busy streets', cost: 0.8 },
  discount: { name: 'Discount', icon: '🏷️', note: 'Cheap and simple, for tight budgets', cost: 0.9 },
  family:   { name: 'Family', icon: '🛒', note: 'A big shop with parking', cost: 1.15 },
  gourmet:  { name: 'Gourmet', icon: '🧀', note: 'Fine food for people who can pay', cost: 1.2 }
};
// [name, about, best format, second best, revenue a day in thousands]
const PLACES = [
  ['Kızılay', 'Metro crowds and office lunches', 'express', 'discount', 620], ['Batıkent', 'Housing estates full of young families', 'family', 'discount', 700],
  ['Bahçelievler', 'Students on every corner', 'express', 'discount', 640], ['Çayyolu', 'Villas, dogs and good incomes', 'gourmet', 'family', 820],
  ['Mamak', 'Large households watching every lira', 'discount', 'family', 760], ['Çankaya', 'Embassies and old money', 'gourmet', 'express', 900],
  ['Eskişehir', 'A student city with trams', 'express', 'discount', 1100], ['Konya', 'Big families, big weekly shops', 'family', 'discount', 1300],
  ['Kayseri', 'People who know the price of everything', 'discount', 'family', 1200], ['Antalya', 'Residents and tourists by the sea', 'family', 'express', 1700],
  ['Alsancak, İzmir', 'Cafés, flats and evening walks', 'express', 'gourmet', 1600], ['Karşıyaka, İzmir', 'Settled families near the ferry', 'family', 'gourmet', 1750],
  ['Bursa', 'Car factories and suburbs', 'family', 'discount', 1900], ['Gaziantep', 'A city that takes food seriously', 'gourmet', 'family', 1800],
  ['Adana', 'Hot, busy and always grilling', 'discount', 'family', 1700], ['Trabzon', 'Steep streets, small shops', 'express', 'discount', 1300],
  ['Bodrum', 'Yachts and summer houses', 'gourmet', 'express', 2100], ['Esenyurt, İstanbul', 'A million people on tight budgets', 'discount', 'family', 2900],
  ['Kadıköy, İstanbul', 'Everyone walks, nobody drives', 'express', 'gourmet', 3000], ['Nişantaşı, İstanbul', 'Designer bags and truffle oil', 'gourmet', 'express', 3300],
  ['Ataşehir, İstanbul', 'Towers full of young families', 'family', 'gourmet', 3400], ['Bağcılar, İstanbul', 'Crowded, lively and careful with money', 'discount', 'express', 3200],
  ['Levent, İstanbul', 'Skyscrapers and ten-minute lunches', 'express', 'gourmet', 3500], ['Beylikdüzü, İstanbul', 'Malls, cars and weekend shopping', 'family', 'discount', 3600]
].map((p, i) => ({ id: i, name: p[0], about: p[1], best: p[2], ok: p[3], rev: p[4] * 1e3 }));
const RIVALS = [['Kuruş', 62e6], ['Dörtyol Gross', 41e6], ['Nefis Market', 26e6], ['Marmara Center', 15e6], ['Yıldız Gıda', 7.5e6], ['Komşu', 3e6], ['Tatlısu Bakkaliye', 0.9e6]];

// Things that happen. Each choice: t label, cost (share of a normal day's takings), and what it does
const EVENTS = [
  { id: 'inspect', icon: '📋', title: 'Health inspection', text: 'An inspector is at the door with a clipboard.', tier: 0,
    opts: [{ t: 'Show them around', do: 'inspect' }, { t: 'Close an hour and scrub first', cost: 0.07, rep: 2, say: 'Spotless. The inspector even bought a simit.' }] },
  { id: 'power', icon: '🔌', title: 'Power cut', text: 'The whole street is dark and your fridges are warming up.', tier: 0, need: 'cold', unless: 'power',
    opts: [{ t: 'Rent a generator', cost: 0.12, say: 'The fridges never noticed.' }, { t: 'Hope it comes back', do: 'power' }] },
  { id: 'recipe', icon: '📱', title: 'A recipe goes viral', text: '{p} is in every video tonight. Everyone will want it tomorrow.', tier: 0, pick: 1,
    opts: [{ t: 'Order a lot of it', do: 'viralbuy' }, { t: 'Ignore it', do: 'viral' }] },
  { id: 'rival', icon: '🥊', title: 'A price war', text: 'Kuruş is papering the neighbourhood with half-price flyers.', tier: 1,
    opts: [{ t: 'Match their prices for 4 days', do: 'match', say: 'Customers noticed that you kept up.' }, { t: 'Hold your prices', do: 'rival' }] },
  { id: 'frost', icon: '🌨️', title: 'Frost in Antalya', text: 'Greenhouses are damaged. Fruit and veg will cost much more for a while.', tier: 0,
    opts: [{ t: 'Pass it on, everyone else will', do: 'frost' }, { t: 'Keep shelf prices steady', do: 'frosthold', rep: 4, say: 'Regulars tell their friends you did not raise prices.' }] },
  { id: 'glut', icon: '🚜', title: 'Record harvest', text: 'Farmers have too much of everything. Fruit and veg will be cheap for a while.', tier: 0, opts: [{ t: 'Good news', do: 'glut' }] },
  { id: 'lost', icon: '👛', title: 'A lost wallet', text: 'Someone left a full wallet at the checkout.', tier: 0,
    opts: [{ t: 'Find the owner', rep: 2, say: 'She came back with her whole family.' }, { t: 'Put up a note and wait', rep: 1, say: 'It was collected on the third day.' }] },
  { id: 'raise', icon: '💬', title: 'Your staff want a word', text: 'Prices are up and they would like a bonus.', tier: 1,
    opts: [{ t: 'Pay the bonus', cost: 0.12, do: 'happy', say: 'The checkouts have never been quicker.' }, { t: 'Not this month', do: 'grumpy' }] },
  { id: 'charity', icon: '❤️', title: 'The food bank calls', text: 'They ask whether you can help fill family boxes this week.', tier: 0,
    opts: [{ t: 'Fill twenty boxes', cost: 0.08, rep: 4, say: 'The neighbourhood will remember it.' }, { t: 'Give what is near its date', do: 'neardate', rep: 1, say: 'Better eaten than binned.' }, { t: 'Not now' }] },
  { id: 'truck', icon: '🚚', title: 'The lorry broke down', text: 'Tomorrow’s delivery is stuck on the Eskişehir road.', tier: 0,
    opts: [{ t: 'Send a van to fetch it', cost: 0.06, say: 'It arrived just before opening.' }, { t: 'Wait for repairs', do: 'late' }] },
  { id: 'tv', icon: '🎥', title: 'A TV crew wants to film', text: 'They are making a programme about neighbourhood shops.', tier: 1,
    opts: [{ t: 'Let them in', do: 'tv' }, { t: 'Too busy today' }] },
  { id: 'fridge', icon: '🧊', title: 'A fridge is dripping', text: 'It still works, more or less.', tier: 0, need: 'cold',
    opts: [{ t: 'Repair it properly', cost: 0.1, say: 'Good as new.' }, { t: 'Put a bucket under it', do: 'drip' }] },
  { id: 'import', icon: '🚢', title: 'Coffee and cocoa jump', text: 'A bad season overseas. Tea, coffee and sweets will cost more.', tier: 1,
    opts: [{ t: 'Fill the stockroom at the old price', do: 'coffeebuy' }, { t: 'Carry on', do: 'coffee' }] }
];
const STEPS = [
  { t: 'Serve 1,000 customers', k: 'served', at: 1000 }, { t: 'Print your first flyer', k: 'flyers', at: 1 }, { t: 'Move into a minimarket', k: 'tier', at: 1 },
  { t: 'Reach 60 reputation', k: 'rep', at: 60 }, { t: 'Run ten aisles', k: 'aisles', at: 10 }, { t: 'Move into a market', k: 'tier', at: 2 },
  { t: 'Take ₺500,000 in one day', k: 'best', at: 5e5 }, { t: 'Open a branch', k: 'branches', at: 1 }, { t: 'Move into a supermarket', k: 'tier', at: 3 },
  { t: 'Launch an own brand', k: 'own', at: 1 }, { t: 'Open five branches', k: 'branches', at: 5 }, { t: 'Move into a hypermarket', k: 'tier', at: 4 },
  { t: 'Run every aisle', k: 'aisles', at: 22 }, { t: 'Overtake Marmara Center', k: 'rank', at: 4 }, { t: 'Become the biggest chain in Turkey', k: 'rank', at: 1 }
];
const data = { AISLES, AISLE, GOODS, GOOD, MONTHS, DAYS, WEEK, MLEN, YLEN, CALENDAR, RANDOM, TIERS, BAY, SLOTS, PRICES, COVER, SHOPPERS, STAFF, UPGRADES, HELPERS, FORMATS, PLACES, RIVALS, EVENTS, STEPS };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);
