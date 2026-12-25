// Super Bakkal: from a corner shop in Ankara to the biggest supermarket chain in the country.
(function (root) {
// Every product: name | icon | normal wholesale price (₺) | popularity | shelf life in days (0 = keeps) | tags | size
// tags, small letters = season (p spring, s summer, a autumn, w winter; doubled = stronger)
// tags, capitals = which occasions people buy it for (see CALENDAR and RANDOM)
// noad = the law does not allow advertising it, so it stays off the flyers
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
Revani|🍰|90|1.2|5|RB|1
Baguette|🥖|20|8|2||1
Sourdough loaf|🍞|75|4|4||1
Ciabatta|🍞|38|3|3||1
Focaccia|🫓|55|2.5|3|G|1
Rye bread|🍞|58|2|6||1
Bagels, 4 pack|🥯|52|3|5||1
Tortilla wraps|🫓|46|4|14|G|1
Naan|🫓|42|2.5|5||1
Pitta bread|🫓|28|3|5|G|1
Hot dog buns|🌭|32|2|6|sGM|1
English muffins|🧇|40|2|6||1
Doughnuts|🍩|24|5|2|O|1
Blueberry muffin|🧁|30|4|4||1
Cinnamon roll|🌀|36|3|3|w|1
Pain au chocolat|🥐|28|3.5|3||1
Brownie|🍫|38|3|5|V|1
Apple pie|🥧|190|1.5|4|aO|2
Cheesecake|🍰|260|1.6|4|V|2
Pumpkin pie|🥧|210|0.7|4|aOOO|2
Hot cross buns|🍞|48|0.8|4|EEE|1
Panettone|🎂|290|0.8|60|YYY|2
Stollen|🍞|260|0.5|60|YYY|2
Gingerbread|🍪|85|1|40|wYYY|1
Macarons|🍬|180|1.2|5|VV|1
Pretzel, soft|🥨|26|2.5|2|M|1` },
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
Lactose-free milk|🥛|42|2|14||1
Sliced ham|🥓|95|5|14|KE|1
Smoked bacon|🥓|140|5|18||1
Packaged sucuk|🌭|160|5|40|R|1
Packaged salami|🍕|85|5|30|K|1
Turkey slices|🥪|90|4|16|K|1
Greek yoghurt|🥣|68|5|14||1
Strained yoghurt|🥣|95|4|14|R|1
Fruit yoghurt|🍓|22|5|16|K|1
Labneh|🥣|62|5|20|R|1
Lor cheese|🧀|70|3|8|R|1
Cream|🥛|48|4|10|Y|1
Sour cream|🥛|44|2.5|12|G|1
Margarine|🧈|72|4|60||1
Cheese slices|🧀|58|5|40|KG|1
Grated cheese|🧀|98|4|25|M|1
Mozzarella|🧀|85|4|12|G|1
Chocolate milk|🍫|24|5|20|K|1
Custard|🍮|36|2|14||1
Rice pudding|🍮|34|3|8|R|1
Maple syrup|🍁|240|1|0||1
Peanut butter|🥜|110|3.5|0|K|1
Orange marmalade|🍊|80|2|0||1
Pancake mix|🥞|58|2|0||1
Quail eggs|🥚|75|1|18||1
Anzer honey|🍯|2600|0.15|0|wC|1
Pine honey|🍯|290|1.4|0|w|1
Truffle butter|🧈|310|0.5|30|V|1` },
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
Avocado|🥑|38|2|5||1
Courgettes|🥒|26|6|6|ssG|1
Pears|🍐|46|4|9|aa|1
Broccoli|🥦|44|4.5|5|w|1
Cauliflower|🥦|40|4|7|ww|2
White cabbage|🥬|22|4|16|ww|3
Red cabbage|🥬|28|2.5|16|ww|2
Leeks|🥬|32|3.5|8|ww|1
Kiwis|🥝|55|3.5|14|w|1
Figs|🫒|95|1.8|3|aa|1
Apricots|🍑|60|2.2|4|ss|1
Plums|🫐|48|2.2|6|ss|1
Spring onions|🌱|12|4|4|pG|1
Rocket|🌿|14|4|3||1
Radishes|🔴|18|2.5|7|p|1
Beetroot|🟣|22|2|18|w|1
Celeriac|🥔|34|1.8|14|ww|1
Sweet potatoes|🍠|58|3|18|aO|1
Asparagus|🌿|130|1.5|4|ppE|1
Fennel|🌿|46|1|8|w|1
Kale|🥬|48|1.5|5|w|1
Pak choi|🥬|52|1.5|5|L|1
Ginger|🫚|120|2.5|20|wC|1
Chilli peppers|🌶️|70|2.5|9||1
Red peppers|🫑|42|5|7|s|1
Cherry tomatoes|🍅|48|5|6|s|1
Pineapple|🍍|115|2.5|7|s|3
Mango|🥭|95|2.5|6|s|1
Blueberries|🫐|110|3|6|s|1
Raspberries|🍓|120|2|3|s|1
Blackberries|🫐|115|1.4|3|s|1
Passion fruit|🟣|60|0.8|10||1
Dragon fruit|🐉|140|0.7|8|L|1
Papaya|🥭|120|0.7|6||2
Lychees|🔴|150|0.6|7|LL|1
Coconut|🥥|70|1.2|30||2
Limes|🍋|60|3|14|s|1
Grapefruit|🍊|34|2|14|w|1
Persimmons|🟠|52|1.8|7|aa|1
Carving pumpkin|🎃|95|0.7|25|aOOOO|6
Artichokes|🌿|60|1.6|5|pp|1
Fresh basil|🌿|28|2.5|5|s|1
Peas in the pod|🫛|48|1.5|4|pp|1
Okra|🌿|110|1.5|4|ss|1
Shallots|🧅|65|1.4|20||1` },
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
Tinned corn|🌽|38|2.5|0||1
Spaghetti|🍝|22|8|0||1
Penne|🍝|22|6|0||1
Lasagne sheets|🍝|58|2|0||1
Basmati rice|🍚|92|4|0||1
Jasmine rice|🍚|96|2.5|0|L|1
Risotto rice|🍚|125|1.4|0||1
Brown rice|🍚|80|2|0||1
Couscous|🌾|48|3|0||1
Şehriye|🍜|16|4|0|R|1
Tarhana|🥣|95|2|0|wwRC|1
Lentil soup packet|🍲|18|5|0|wR|1
Tomato soup, tin|🥫|42|3.5|0|wC|1
Stock cubes|🧊|26|5|0|Q|1
Cornflakes|🥣|92|5|0|K|2
Chocolate cereal|🥣|110|4|0|K|2
Muesli|🥣|130|2.5|0||1
Porridge oats|🌾|56|4|0|w|1
Baked beans|🥫|44|3|0||1
Kidney beans, tin|🥫|38|3|0||1
Chickpeas, tin|🥫|36|3|0|R|1
Chopped tomatoes|🥫|40|6|0||1
Pasta sauce|🍅|78|4.5|0||1
Pesto|🌿|135|2|0||1
Sardines, tin|🐟|68|2.5|0||1
Tinned peaches|🍑|72|1.6|0||1
Brown sugar|🍬|62|2|0||1
Icing sugar|🍬|38|1.6|0|BY|1
Cornflour|🌽|24|2|0||1
Cocoa powder|🍫|78|2|0||1
Baking chocolate|🍫|85|1.8|0|VYE|1
Cake mix|🎂|62|2.5|0|D|1
Coconut oil|🥥|220|1|0||1
Balsamic vinegar|🍶|140|1.5|0||1
Breadcrumbs|🍞|32|2|0|Q|1
Early harvest olive oil|🫒|620|1.8|0|a|1
Aged balsamic, 12 years|🍶|980|0.3|0|YV|1
Truffle pasta|🍝|290|0.6|0|V|1
Squid ink pasta|🦑|210|0.5|0||1` },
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
Protein bar|💪|38|2|0||1
Tortilla chips|🌮|48|5|0|MG|2
Salted peanuts|🥜|58|5|0|MM|1
Pistachios|🌰|320|2.5|0|YB|1
Cashews|🥜|290|2.5|0|Y|1
Roasted chickpeas|🟡|48|4|0|MB|1
Halva|🍯|120|2.5|0|R|1
Crackers|🫓|24|6|0||1
Raisins|🍇|75|2|0|R|1
Marshmallows|☁️|52|2|0|GO|1
Liquorice|⚫|60|1.4|0|O|1
Lollipops|🍭|14|4|0|DO|1
Halloween sweets|👻|90|0.7|0|OOOOO|1
Chocolate eggs|🥚|75|1|0|EEEEE|1
Chocolate bunny|🐰|130|0.7|0|EEEEE|1
Fortune cookies|🥠|65|0.8|0|LLLL|1
Mochi|🍡|120|1.2|0|LL|1
Belgian truffles|🍫|280|1.2|0|VVY|1
Dark chocolate 85%|🍫|72|3|0||1
Caramel bar|🍬|22|6|0||1
Oat biscuits|🍪|46|4|0||1
Shortbread|🍪|110|1.8|0|Y|1
Beef jerky|🥩|140|1.5|0|M|1
Pork scratchings|🥓|65|1.5|0|M|1
Rice crackers|🍘|58|2|0|L|1
Seaweed crisps|🌿|70|1.2|0||1
Prawn crackers|🦐|55|1.5|0|L|1
Trail mix|🥜|130|2.5|0||1
Mints|🌿|16|4|0||1
Candy canes|🍭|45|0.7|0|YYYY|1
Candied chestnuts|🌰|480|1|0|wwYY|1
Antep pistachio paste|🌰|420|1.4|0|BR|1
Pistachio chocolate|🍫|190|3|0|VB|1
Single-origin chocolate|🍫|210|1|0|V|1` },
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
Sparkling grape juice|🍇|85|0.9|0|YYYV|1
Iced coffee|🧋|42|5|0|sH|1
Şıra|🍇|34|1.2|0|RG|1
Diet cola|🥤|46|5|0|M|3
Ginger ale|🥤|34|2.5|0||1
Tonic water|🫧|38|2|0|Y|1
Root beer|🥤|40|1|0||1
Coconut water|🥥|65|2|0|sH|1
Kombucha|🫙|85|1.8|0||1
Oat drink, chocolate|🥛|48|2|0||1
Tomato juice|🍅|44|1.8|0||1
Apple juice|🍎|52|4|0|K|1
Cranberry juice|🔴|88|2|0||1
Fresh orange juice|🍊|75|3|5|w|1
Smoothie|🥤|60|2.5|8|s|1
Elderflower drink|🌼|72|1|0|p|1
Alcohol-free beer|🍺|58|3|0|sMG|1
Alcohol-free wine|🍷|210|1.2|0|YV|1
Bubble tea can|🧋|62|2|0||1
Matcha drink|🍵|70|1.5|0||1
Aloe vera drink|🌵|48|1.6|0||1
Mulled fruit punch|🍷|95|0.7|0|wwYYO|1` },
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
Coffee creamer|🥛|58|3|0||1
Earl Grey|🫖|78|3.5|0||1
English breakfast tea|🫖|82|3.5|0||1
Chai|🫖|88|2|0|w|1
Matcha powder|🍵|290|1.2|0||1
Oolong tea|🍵|160|1|0|LL|1
Jasmine tea|🌼|95|1.6|0|L|1
Rooibos|🍵|98|1.2|0||1
Mint tea|🌿|46|3|0||1
Coffee beans|🫘|390|3|0||1
Espresso, ground|☕|260|3|0||1
Decaf coffee|☕|245|1.6|0||1
Coffee pads|☕|150|1.6|0||1
Drinking chocolate, Belgian|🍫|165|1|0|wwVC|1
Honey & lemon sachets|🍯|64|1.8|0|wwCC|1
Biscotti|🍪|95|1.5|0||1` },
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
Freezer bags|🛍️|34|3|0|QQT|1
Air freshener|🌸|62|4|0|X|1
Stain remover|🧴|115|2.5|0|X|1
Limescale remover|🚿|72|3|0|X|1
Drain cleaner|🚰|68|2|0|X|1
Oven cleaner|🔥|88|1.6|0|XXQ|1
Floor polish|✨|130|1.5|0|XX|1
Dishwasher salt|🧂|58|2|0||2
Rinse aid|💧|95|2|0||1
Microfibre cloths|🧽|60|3|0|X|1
Laundry capsules|🧺|280|3|0||1
Laundry pegs|🪝|34|1.5|0||1
Cling film|🎞️|42|3|0|Q|1
Baking paper|📜|38|3|0|YB|1
Paper napkins|🧻|32|4|0|GY|1
Moth balls|🦋|48|1|0|p|1
Eco detergent|🌿|290|1.5|0||3` },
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
Mosquito spray|🦟|110|1.2|0|sssH|1
Conditioner|🧴|92|4|0||1
Shaving foam|🧔|84|3|0||1
Aftershave|🧔|190|1.5|0||1
Plasters|🩹|38|3|0||1
Mouthwash|💧|98|3|0||1
Dental floss|🧵|52|2|0||1
Face cream|🧴|230|2.5|0||1
Face wash|🫧|125|2.5|0||1
Sheet mask|🎭|42|2|0||1
Make-up remover|💄|95|2|0||1
Mascara|👁️|260|1.4|0|V|1
Lipstick|💄|240|1.5|0|V|1
Nail polish|💅|75|1.8|0||1
Hair gel|💇|70|2|0||1
Hairbrush|🪮|110|1.2|0||1
Bath salts|🛁|130|1.2|0|wV|1
Body lotion|🧴|140|3|0|w|1
After-sun lotion|🌞|190|0.8|0|sssH|1
Hand sanitiser|🧴|40|2.5|0||1
Face paint|🎨|95|0.5|0|OOOOD|1` },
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
Frozen baklava dough|🥮|75|1.4|0|RB|1
Mixed vegetables, frozen|🥕|56|3.5|0||1
Puff pastry|🥐|78|3|0|RY|1
Spinach, frozen|🥬|50|2.5|0||1
Hash browns|🥔|82|2|0||1
Onion rings|🧅|88|2|0|M|1
Garlic bread|🥖|72|3|0||1
Spring rolls|🥟|115|2.5|0|LL|1
Gyoza|🥟|135|2.5|0|L|1
Dim sum|🥟|160|1.6|0|LL|1
Samosas|🥟|120|1.8|0||1
Frozen lasagne|🍝|150|2|0||2
Fish & chips|🐟|165|1.6|0||2
Frozen prawns|🦐|290|1.6|0|Y|1
Frozen duck|🦆|460|0.7|0|LYY|4
Frozen berries|🍓|125|1.8|0|s|1
Waffles|🧇|75|2|0||1
Edamame|🫛|95|1.4|0||1
Sorbet|🍧|145|2|0|ssH|1
Ice lollies, 6|🍡|85|4|0|ssHHD|1
Gelato|🍨|190|2|0|ssH|1
Mochi ice cream|🍡|210|1.2|0|sHL|1
Ice cream cake|🎂|320|0.8|0|sDH|2` },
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
Stewing bones|🍖|60|2|4|wwC|2
Pork chops|🥩|290|5|3|G|1
Pork belly|🥓|270|3|3|L|1
Pork ribs|🍖|310|3.5|3|GGM|1
Pork shoulder|🥩|250|3|4||2
Pork tenderloin|🥩|340|2.5|3||1
Minced pork|🥩|240|4|3||1
Pork sausages|🌭|210|5|5|GGM|1
Roast ham joint|🍖|520|1|6|EEYYY|4
Suckling pig|🐖|2400|0.1|3|YYYLL|8
Whole duck|🦆|480|1.4|4|LLYY|3
Duck breast|🦆|560|1.8|3|LVY|1
Duck legs|🦆|380|1.4|4|Y|1
Goose|🪿|950|0.3|4|YYYY|5
Quail|🐦|260|0.8|3||1
Rabbit|🐇|420|0.6|3|E|2
Venison|🦌|880|0.5|4|aw|1
Wild boar|🐗|760|0.35|4|aw|1
Bison burger|🦬|620|0.4|3|G|1
Ostrich steak|🪶|720|0.25|3||1
Leg of lamb|🍖|1150|1.2|4|EEEBQ|4
Lamb shank|🍖|560|1.8|3|R|1
Minced lamb|🥩|520|3|3|RG|1
Kavurma|🥘|640|1.2|30|RQ|1
Chicken thighs|🍗|140|6|3|G|1
Chicken drumsticks|🍗|125|5|3|GD|1
Turkey breast|🦃|210|2.5|3||1
Turkey mince|🦃|190|2|3||1
Veal escalope|🥩|680|1.4|3||1
Ribeye steak|🥩|860|1.6|3|VG|1
T-bone steak|🥩|920|0.9|3|GG|1
Wagyu steak|🥩|3200|0.12|3|VVY|1
Beef brisket|🥩|480|1.4|4|G|2
Beef burgers, 4|🍔|360|4.5|3|sGGM|1
Oxtail|🥩|390|0.7|3|w|1
Tripe|🥣|180|1|2||1
Black pudding|⚫|170|0.8|10||1
Dry-aged ribeye|🥩|1650|0.6|6|VG|1
Tomahawk steak|🥩|1900|0.35|5|VGG|2
Picanha|🥩|990|0.7|4|GG|1
Lokum steak|🥩|1100|1|3|VG|1
Kokoreç|🌯|420|1.2|3|GM|1
Rack of lamb|🍖|1200|0.7|4|EVG|1` },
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
Roast chicken|🍗|145|4|1||2
Prosciutto|🥓|620|1.8|25|Y|1
Jamón ibérico|🍖|1400|0.6|40|YY|1
Chorizo|🌶️|420|2|30|G|1
Pepperoni|🍕|260|3|25|M|1
Mortadella|🥪|230|2|16||1
Pancetta|🥓|480|1.4|20||1
Bratwurst|🌭|260|2.5|10|GGM|1
Frankfurters|🌭|180|4|20|GMD|1
Pastrami|🥪|520|1.5|14||1
Roast beef slices|🥩|580|1.6|7||1
Duck pâté|🦆|390|1|20|YY|1
Liver pâté|🥫|160|1.6|20||1
Foie gras|🦆|1900|0.15|20|YYY|1
Tzatziki|🥣|68|2.5|6|sG|1
Guacamole|🥑|120|2.5|4|M|1
Baba ganoush|🍆|82|2|5||1
Falafel|🧆|95|3|4||1
Coleslaw|🥗|58|2.5|5|GG|1
Potato salad|🥔|62|2.5|5|GG|1
Olives, stuffed|🫒|150|2.5|20||1
Sun-dried tomatoes|🍅|190|1.6|30||1
Antipasti mix|🫒|230|1.4|10|V|1
Kimchi|🥬|140|1.6|40|L|1
Sauerkraut|🥬|75|1.4|40|w|1
Scotch egg|🥚|65|1|4|G|1
Bresaola|🥩|980|1.6|40|Y|1
Coppa|🥓|720|1|40||1
Speck|🥓|690|1|40||1
Guanciale|🥓|640|0.7|30||1
Lardo|🥓|560|0.4|30||1
'Nduja|🌶️|580|0.8|40||1
Culatello|🍖|1700|0.25|40|YY|1
Finocchiona|🥓|540|0.6|35||1
Soppressata|🥓|520|0.7|35||1
Salchichón|🥓|480|0.8|35||1
Truffle salami|🍄|760|0.6|40|YV|1
Beef carpaccio|🥩|640|1|4|V|1
Smoked beef|🥩|540|2.4|25|Y|1
Smoked beef tongue|🥩|620|1|20||1
Smoked duck breast|🦆|740|0.7|25|YY|1
Smoked goose|🪿|980|0.3|25|YY|1
Kayseri pastırma, sırt|🥓|1250|1.2|40|RY|1
Afyon sucuk, aged|🌭|460|2|50|RG|1
Kars smoked beef ribs|🍖|690|0.6|20|G|1
Truffle paste|🍄|520|0.5|60|YV|1` },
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
Baby laundry liquid|🧺|210|2|0||2
Baby rice|🍚|88|2.5|0||1
Fruit pouches|🍎|34|6|0||1
Follow-on milk|🍼|430|3|0||1
Baby lotion|🧴|105|2|0||1
Bibs|👶|95|1.5|0||1
Teething ring|⭕|85|1.2|0||1
Swim nappies|🩲|190|0.8|0|sss|1
Night nappies|🌙|360|3|0||4
Baby bath|🛁|480|0.4|0||6
Baby sun cream|🌞|260|0.7|0|sssH|1
Baby socks|🧦|60|1.6|0|w|1
Baby monitor|📟|2200|0.15|0|F|2` },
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
BBQ sauce|🍖|68|2|0|GG|1
Curry powder|🟡|52|3|0||1
Turmeric|🟡|44|3|0|C|1
Paprika|🌶️|46|4|0|G|1
Smoked paprika|🌶️|72|1.8|0|G|1
Oregano|🌿|32|3.5|0||1
Rosemary|🌿|34|2|0|GE|1
Bay leaves|🍃|22|2|0||1
Cloves|🟤|38|1|0|wY|1
Nutmeg|🟤|56|1|0|wY|1
Pumpkin spice|🎃|68|0.6|0|aaOOO|1
Saffron|🟠|420|0.4|0||1
Sumac|🔴|48|3|0|GR|1
Sea salt flakes|🧂|85|1.5|0||1
Sriracha|🌶️|120|2.5|0||1
Cayenne pepper sauce|🔥|110|1.6|0||1
Sweet chilli sauce|🌶️|82|2.5|0|L|1
Garlic mayo|🧄|68|3|0|GM|1
Ranch dressing|🥗|85|2|0|M|1
Caesar dressing|🥗|92|2|0||1
Honey mustard|🍯|78|2|0|G|1
Gravy granules|🥣|58|1.4|0|wY|1
Cranberry sauce|🔴|98|0.6|0|YYYY|1
Mint sauce|🌿|64|0.8|0|EE|1
Truffle oil|🍄|380|0.5|0|YV|1` },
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
Pet shampoo|🧴|110|1|0|s|1
Rabbit food|🐇|85|1.5|0||2
Hamster bedding|🐹|95|1.2|0||3
Dog lead|🐕|210|0.8|0||1
Dog bed|🛏️|690|0.5|0||6
Cat toy|🧶|55|2.5|0||1
Chew toy|🦴|75|2|0||1
Puppy food|🐶|340|2|0||3
Kitten food|🐱|225|2.5|0||2
Flea collar|🐾|190|1|0|ps|1
Dog coat|🧥|320|0.5|0|wwC|1
Fish tank|🐠|1800|0.12|0||8
Dog poo bags|🛍️|38|4|0||1
Pet costume|👻|240|0.2|0|OOOOO|1` },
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
Trout|🐟|190|3|2|p|1
Tuna steak|🐟|620|2.2|2|sG|1
Cod fillet|🐟|390|3.5|2||1
Haddock|🐟|360|2|2||1
Mackerel|🐟|170|4|2|a|1
Fresh sardines|🐟|140|3.5|2|sG|1
Halibut|🐟|780|0.7|2|Y|1
Monkfish|🐟|720|0.7|2||1
Red mullet|🐟|460|2|2|a|1
Octopus|🐙|640|1.2|3||1
Oysters, 6|🦪|540|0.7|2|VVY|1
Scallops|🐚|690|0.8|2|VY|1
Lobster|🦞|1900|0.25|2|VVYY|2
Crab|🦀|780|0.6|2|LY|2
Smoked salmon|🍣|420|2.5|14|YYE|1
Smoked mackerel|🐟|210|1.4|14||1
Caviar|⚫|2800|0.12|20|YYYV|1
Salmon roe|🟠|580|0.6|14|Y|1
Eel|🐍|690|0.3|2|L|1
Cuttlefish|🦑|330|0.8|2||1
Seafood mix|🦐|310|2|3||1
Turbot|🐟|1300|0.5|2|wY|2
Grouper|🐟|980|0.6|2||2
Lakerda|🐟|680|1|20|a|1
Bottarga|🟠|2400|0.15|60|Y|1
King crab legs|🦀|2900|0.12|3|VYY|2
Langoustines|🦞|1500|0.25|2|VY|1
Anchovy fillets in oil|🐟|260|1.2|60||1` },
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
Glue & tape|📎|38|3|0|KK|1
Exercise books, 5|📒|110|4|0|KKK|1
Highlighters|🖍️|75|3|0|KK|1
Calculator|🧮|260|1|0|KKK|1
Paint set|🎨|180|1.4|0|KKD|1
Modelling clay|🟣|85|2|0|DK|1
Ring binder|📁|95|1.8|0|KKK|1
Desk diary|📔|190|0.8|0|YYY|1
Teddy bear|🧸|320|1.6|0|VVDY|2
Remote-control car|🏎️|890|0.6|0|DDYY|2
Toy train|🚂|640|0.6|0|DYY|2
Trading cards|🃏|95|3|0|D|1
Card game|🃏|140|2|0|Y|1
Kite|🪁|180|0.7|0|pp|1
Water pistol|🔫|130|0.8|0|sssH|1
Balloons|🎈|45|2|0|DD|1
Birthday cards|💌|40|3|0|V|1
Halloween costume|🧙|480|0.25|0|OOOOO|2
Easter craft kit|🐣|120|0.4|0|EEEE|1
Red envelopes|🧧|30|0.4|0|LLLLL|1` },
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
Umbrella|☂️|150|1.5|0|aawp|1
Wok|🍳|540|0.9|0|LF|3
Saucepan|🍲|460|1.4|0|F|2
Casserole dish|🥘|780|0.7|0|wF|3
Baking tray|🍪|190|1.6|0|YO|2
Mixing bowl|🥣|160|1.6|0||2
Chopping board|🔪|210|1.8|0|QF|1
Cutlery set|🍴|620|0.8|0|F|2
Dinner plates, 6|🍽️|720|0.9|0|BF|4
Mugs, 4|☕|260|2|0|w|2
Wine glasses, 6|🍷|390|1.2|0|YV|2
Chopsticks|🥢|65|1|0|LL|1
Thermos flask|🧉|420|1.2|0|wK|1
Water bottle|🧴|180|2.5|0|sKH|1
Cushion|🛋️|240|1.2|0|F|3
Throw blanket|🧣|360|1.2|0|wwCF|3
Picture frame|🖼️|140|1.4|0|V|1
Alarm clock|⏰|280|0.9|0|K|1
Fairy lights|✨|160|0.8|0|wYYYY|1
Christmas baubles|🔮|190|0.3|0|YYYYY|2
Lantern|🏮|150|0.5|0|LLLLO|1
Ironing board|👕|890|0.4|0||6
Fire extinguisher|🧯|680|0.3|0||3` },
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
Multivitamins|💊|320|3|0|wwC|1
Almond milk|🥛|86|3.5|0||1
Soy milk|🥛|72|3|0||1
Coconut yoghurt|🥥|95|1.6|12||1
Vegan cheese|🧀|140|1.8|30||1
Plant burgers|🍔|165|2.2|10|G|1
Vegan sausages|🌭|155|1.6|12|G|1
Tempeh|🟤|135|0.9|14||1
Seitan|🍖|150|0.7|14||1
Gluten-free pasta|🍝|92|2.5|0||1
Gluten-free biscuits|🍪|98|2|0||1
Flax seeds|🌾|70|1.8|0||1
Hemp seeds|🌱|160|0.8|0||1
Spirulina|🟢|340|0.5|0||1
Protein powder|💪|980|1.4|0||2
Agave syrup|🌵|170|1.2|0||1
Stevia|🌿|120|1.4|0||1
Organic honey|🍯|340|1.4|0|w|1
Kefir water|🫙|75|1|10||1
Date bars|🌴|45|2.5|0|R|1
Vitamin C|🍊|190|2.5|0|wwCC|1` },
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
Hoodie|🧥|480|2|0|aaF|2
Jeans|👖|620|2|0|aF|1
Dress|👗|680|1.4|0|psVF|1
Shorts|🩳|240|1.8|0|sss|1
Shirt|👔|420|1.8|0|BF|1
Jumper|🧶|460|1.8|0|wwF|1
Winter coat|🧥|1450|0.6|0|wwwCF|3
Underwear, 3 pack|🩲|180|4|0||1
Tights|🧦|75|2.5|0|w|1
Baseball cap|🧢|160|1.5|0|ss|1
Sunglasses|🕶️|220|1.4|0|sssH|1
Belt|👖|230|1.2|0||1
Trainers|👟|1150|1.2|0|KF|2
Boots|🥾|1300|0.7|0|aww|2
Umbrella hat|⛱️|140|0.2|0|ss|1
Christmas jumper|🎄|480|0.3|0|YYYYY|1
Dressing gown|🥋|540|0.8|0|wVF|2` },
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
Air fryer|🍟|3200|0.8|0|FFF|4
Smartphone|📱|14000|0.5|0|FFYV|1
Tablet|📱|9500|0.35|0|FFYK|1
Laptop|💻|24000|0.25|0|FFFK|2
Printer|🖨️|3800|0.35|0|KF|4
Computer mouse|🖱️|380|2|0|K|1
Keyboard|⌨️|720|1.3|0|KF|2
USB stick|💾|240|3|0|K|1
Bluetooth speaker|🔊|1100|1.2|0|sFY|1
Headphones|🎧|1600|1.1|0|FFY|1
Games console|🎮|21000|0.18|0|FFFYY|3
Video game|💿|1700|0.9|0|FFYY|1
Camera|📷|17000|0.1|0|FFY|1
Blender|🥤|1400|0.9|0|sF|2
Toaster|🍞|950|1.1|0|F|2
Microwave|📦|3400|0.5|0|FFK|6
Rice cooker|🍚|1500|0.5|0|LF|3
Vacuum cleaner|🧹|4600|0.45|0|XFF|5
Washing machine|🌀|17500|0.12|0|FF|9
Fridge|🧊|24000|0.1|0|FFH|10
Electric toothbrush|🪥|980|1|0|FY|1` },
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
New Year tree|🎄|540|0.5|0|YYYYY|6
Tulips|🌷|95|1.8|4|ppVE|1
Orchid|🪻|340|0.9|20|V|2
Cactus|🌵|75|1.8|0||1
Herb pot|🌿|55|2.5|10|ps|1
Olive tree|🫒|1400|0.2|0|p|8
Sunflower|🌻|65|1.2|5|ss|1
Lawn mower|🚜|7800|0.15|0|pps|9
Garden gloves|🧤|85|1.8|0|pp|1
Spade|⛏️|320|0.7|0|pp|3
Watering can|🚿|190|1.2|0|ps|3
Fertiliser|🌱|130|1.6|0|pp|3
Garden gnome|🧙|380|0.25|0|p|3
Hammock|🏝️|890|0.4|0|sss|4
Gas barbecue|🔥|9800|0.12|0|pGGG|9
Bird feeder|🐦|210|0.7|0|w|1
Christmas wreath|🎄|320|0.25|0|YYYYY|3
Snow shovel|❄️|340|0.25|0|wwwCC|4` },
  world: { name: 'World food', icon: '🌏', tier: 1, w: 6, markup: 1.42, kvi: 1, fit: 3000, color: '#C2452D', goods: `
Soba noodles|🍜|85|2|0|L|1
Rice noodles|🍜|62|3|0|L|1
Egg noodles|🍜|48|3.5|0|L|1
Ramen bowl|🍜|58|5|0||1
Korean spicy noodles|🌶️|46|5|0||1
Sushi rice|🍚|120|2.2|0||1
Nori sheets|🟩|110|2|0||1
Wasabi|🟢|85|1.4|0||1
Miso paste|🥣|160|1.6|0||1
Oyster sauce|🦪|98|1.8|0|L|1
Hoisin sauce|🥢|105|1.4|0|LL|1
Teriyaki sauce|🍶|95|2.4|0|G|1
Fish sauce|🐟|90|1.2|0||1
Sesame oil|🫗|150|1.6|0|L|1
Rice vinegar|🍶|80|1.4|0||1
Coconut milk|🥥|78|3.5|0||1
Green curry paste|🍛|92|2|0||1
Red curry paste|🍛|92|1.8|0||1
Tikka masala sauce|🍛|125|2.6|0||1
Mango chutney|🥭|115|1.4|0||1
Poppadoms|🫓|68|1.6|0||1
Garam masala|🟤|64|1.6|0||1
Taco shells|🌮|88|3|0|M|1
Salsa|🍅|82|3|0|M|1
Refried beans|🫘|74|1.4|0||1
Jalapeños|🌶️|68|2.4|0|MG|1
Fajita kit|🌯|165|2.4|0|M|1
Gochujang|🌶️|170|1.8|0||1
Rice paper|⚪|72|1.2|0|L|1
Panko|🍞|76|1.8|0||1
Harissa|🌶️|96|1.2|0||1
Plantain chips|🍌|66|1.4|0|M|1
Dulce de leche|🍯|140|1.6|0||1
Bouillabaisse, jar|🍲|240|0.5|0||1
Goulash, tin|🥫|150|1|0|w|1` },
  cheese: { name: 'Cheese counter', icon: '🧀', tier: 2, w: 6, markup: 1.46, kvi: 1, fit: 11000, cold: 1, counter: 1, color: '#E2B13C', goods: `
Cheddar|🧀|260|6|40|K|1
Gouda|🧀|280|5|40||1
Edam|🧀|250|3|40||1
Emmental|🧀|320|3|35||1
Gruyère|🧀|460|1.8|40|w|1
Parmesan|🧀|580|3.5|60||1
Pecorino|🐑|540|1.4|60||1
Brie|🧀|310|3|16|Y|1
Camembert|🧀|290|2.4|16|Y|1
Feta|🧀|220|5|30|sG|1
Halloumi|🧀|300|4|30|GG|1
Goat cheese|🐐|340|2.4|16||1
Blue cheese|🔵|380|1.8|25|Y|1
Roquefort|🔵|620|0.8|25|Y|1
Gorgonzola|🔵|440|1.2|25||1
Manchego|🐑|560|1.3|40||1
Burrata|⚪|230|1.8|5|s|1
Mascarpone|🥣|160|2|18|V|1
Ricotta|🥣|120|2.2|10||1
Raclette|🫕|480|0.8|30|wwY|1
Fondue mix|🫕|360|0.7|40|wwYV|1
Kars gravyer|🧀|520|1.8|40||1
String cheese|🧀|180|3.5|25|K|1
Smoked cheese|🧀|270|2.4|40||1
Truffle cheese|🍄|780|0.4|30|YV|1
Cheese board|🧀|690|0.7|10|YYY|2
Ezine cheese|🧀|340|3.5|60|R|1
Divle cave cheese|🧀|690|1|60||1
Bergama tulum|🧀|460|1.6|60||1
Van herbed cheese|🧀|380|1.6|45|R|1
Aged Kars kaşar|🧀|540|1.8|60||1
Buffalo mozzarella|🐃|320|1.6|8|s|1
Grana Padano|🧀|520|1.8|60||1
Comté|🧀|720|0.8|50||1
Stilton|🔵|640|0.6|25|YY|1
Taleggio|🧀|560|0.5|20||1
Aged gouda|🧀|480|1.4|60||1
Tête de Moine|🌼|890|0.25|40|YY|1` },
  ready: { name: 'Ready to eat', icon: '🍱', tier: 2, w: 7, markup: 1.5, kvi: 1, fit: 9000, cold: 1, color: '#D9752B', goods: `
Club sandwich|🥪|85|7|2||1
Ham & cheese sandwich|🥪|72|6|2||1
Tuna sandwich|🥪|78|4|2||1
Chicken wrap|🌯|88|6|2||1
Falafel wrap|🌯|76|3.5|2||1
Sushi box|🍣|210|4|1||1
Poke bowl|🥗|190|2.6|2|s|1
Caesar salad|🥗|110|4.5|2|s|1
Greek salad|🥗|98|3.5|2|s|1
Pasta salad|🍝|90|3|3|s|1
Pad thai|🍜|150|2.4|3||1
Chicken tikka with rice|🍛|160|3|3||1
Spaghetti bolognese|🍝|130|4|4||1
Lasagne, fresh|🍝|155|3|4||1
Mac & cheese|🧀|115|3|4||1
Crispy duck with pancakes|🦆|380|1.2|3|LL|1
Sweet & sour pork|🐖|175|2|3|L|1
Pulled pork|🐖|260|1.8|5|GM|1
Beef burrito|🌯|125|3|3|M|1
Fresh pizza|🍕|140|5|4|MM|2
Quiche|🥧|135|1.6|4|E|1
Lentil soup, fresh|🍲|65|3.5|4|wRC|1
Chicken soup, fresh|🍲|78|3|4|wwCC|1
İçli köfte|🧆|140|2|3|R|1
Yaprak döner|🥙|190|4|2|M|1
Fruit salad cup|🍓|62|4|2|s|1
Chia pudding|🥣|58|1.8|4||1
Tiramisu|🍰|95|2.6|4|V|1
Crème brûlée|🍮|88|1.4|5|V|1` },
  fit: { name: 'Sport & outdoors', icon: '🏀', tier: 4, w: 4, markup: 1.6, kvi: 1, fit: 5500, color: '#2C7DA0', goods: `
Basketball|🏀|320|1.4|0|D|3
Tennis balls|🎾|140|2|0|s|1
Badminton set|🏸|360|1.2|0|s|2
Table tennis bats|🏓|280|1.4|0||1
Skipping rope|➰|95|1.8|0||1
Yoga mat|🧘|340|2|0||3
Dumbbells|🏋️|680|1.2|0||4
Resistance bands|➰|160|1.8|0||1
Football shirt|👕|850|1.4|0|MMF|1
Swimming goggles|🥽|190|1.6|0|sss|1
Snorkel set|🤿|420|0.6|0|sssH|2
Bicycle|🚲|9800|0.2|0|ppsF|10
Bike helmet|⛑️|640|0.8|0|p|2
Skateboard|🛹|980|0.6|0|sD|3
Roller skates|🛼|1200|0.5|0|pD|3
Sleeping bag|🛌|890|0.6|0|s|4
Hiking poles|🥾|460|0.6|0|a|2
Camping stove|🔥|560|0.6|0|sG|2
Torch|🔦|180|1.8|0|O|1
Fishing rod|🎣|780|0.5|0|ps|3
Sledge|🛷|520|0.3|0|wwwC|4
Ski gloves|🧤|390|0.6|0|wwwC|1
Golf balls|⛳|290|0.6|0||1
Chess set|♟️|340|1|0|Y|1` },
  diy: { name: 'DIY & car', icon: '🔧', tier: 4, w: 4, markup: 1.55, kvi: 1, fit: 5000, color: '#6B5B4B', goods: `
Hammer|🔨|220|1.6|0||1
Screwdriver set|🪛|290|1.8|0|F|1
Cordless drill|🔩|2600|0.5|0|FF|2
Nails & screws|🔩|65|3|0||1
Super glue|🧴|48|4|0||1
Duct tape|🩶|85|3.5|0||1
Tape measure|📏|110|2|0||1
Wall paint, white|🎨|620|1.4|0|pX|5
Paint roller|🖌️|130|1.4|0|pX|1
Paintbrushes|🖌️|75|1.8|0|p|1
Extension lead|🔌|210|2.5|0||1
Smoke alarm|🚨|320|0.8|0|w|1
Padlock|🔒|160|1.4|0||1
Ladder|🪜|1600|0.3|0|X|8
Toolbox|🧰|540|0.8|0||4
Sandpaper|🟫|38|1.8|0||1
Draught excluder|🚪|95|0.8|0|wwC|1
Motor oil|🛢️|690|1|0||3
Screenwash|🚗|85|2.4|0|w|3
Antifreeze|❄️|260|0.6|0|wwwC|3
Car freshener|🌲|42|4|0||1
Jump leads|🔋|480|0.4|0|wwC|2
Car wax|✨|290|0.8|0|ps|1
Phone holder for car|📱|190|1.8|0||1
Ice scraper|🧊|55|0.7|0|wwwCC|1
Snow chains|⛓️|1100|0.2|0|wwwCC|3` },
  tobacco: { name: 'Tobacco', icon: '🚬', tier: 1, w: 5, markup: 1.1, kvi: 1, fit: 3000, noad: 1, color: '#6E6259', goods: `
Cigarettes, red|🚬|94|10|0||1
Cigarettes, blue|🚬|94|9|0||1
Cigarettes, long|🚬|98|6|0||1
Cigarettes, slim|🚬|96|6|0||1
Menthol-style cigarettes|🚬|97|3|0||1
Premium cigarettes|🚬|112|5|0||1
Imported cigarettes|🚬|118|3|0||1
Rolling tobacco|🍂|240|3.5|0||1
Adıyaman tobacco|🍂|190|2.5|0||1
Rolling papers|📄|14|4|0||1
Filter tips|⚪|18|3.5|0||1
Lighters|🔥|22|7|0|G|1
Matches|🔥|9|3|0|G|1
Cigarillos|🚬|160|2|0||1
Dominican cigar|🚬|420|0.7|0|Y|1
Cuban-style cigar|🚬|890|0.35|0|YV|1
Cigar box, 10|📦|5200|0.05|0|YY|1
Pipe tobacco|🍂|380|0.6|0||1
Pipe|🚬|950|0.1|0|Y|1
Hookah tobacco, apple|🍏|130|1.6|0|s|1
Hookah charcoal|⚫|75|1.4|0|s|2
Cigar cutter|✂️|340|0.12|0|Y|1
Ashtray|🥣|85|0.8|0||1` },
  alcohol: { name: 'Beer & spirits', icon: '🍺', tier: 1, w: 8, markup: 1.22, kvi: 2, fit: 5000, noad: 1, color: '#C98A1B', goods: `
Lager, bottle|🍺|58|9|0|sHMG|1
Lager, can|🍺|56|10|0|sHMG|1
Lager, 6 pack|🍻|330|5|0|sHMMG|3
Malt beer|🍺|64|4|0|sM|1
Wheat beer|🍺|82|3.5|0|sG|1
Pilsner|🍺|78|3|0|sG|1
IPA|🍺|110|2.5|0||1
Stout|🍺|105|2|0|w|1
Belgian ale|🍺|135|1.5|0||1
Craft beer|🍺|125|2.5|0||1
Fruit cider|🍎|98|2.5|0|sH|1
Rakı 35 cl|🍶|620|4|0|GM|1
Rakı 70 cl|🍶|1120|3.5|0|GYM|2
Aged rakı|🍶|1450|0.9|0|Y|2
Blended whisky|🥃|1250|2|0|Y|2
Single malt whisky|🥃|3200|0.5|0|YYV|2
Bourbon|🥃|1650|0.9|0|Y|2
Irish whiskey|🥃|1500|0.8|0|Y|2
Japanese whisky|🥃|4200|0.12|0|YV|2
Vodka|🍸|820|2.2|0|Y|2
Premium vodka|🍸|1500|0.6|0|YY|2
Gin|🍸|980|1.8|0|sY|2
Craft gin|🍸|1700|0.5|0|sV|2
White rum|🍹|940|1|0|sY|2
Dark rum|🍹|1150|0.7|0|wY|2
Tequila|🌵|1300|1|0|sMY|2
Mezcal|🌵|2300|0.15|0||2
Cognac|🥃|3600|0.25|0|YYV|2
Brandy|🥃|1100|0.6|0|wY|2
Coffee liqueur|☕|1050|0.6|0|wY|2
Orange liqueur|🍊|1150|0.5|0|sY|2
Irish cream|🥛|990|0.9|0|wYY|2
Bitter aperitif|🍹|1080|0.9|0|ss|2
Vermouth|🍸|760|0.7|0|Y|2
Sake|🍶|890|0.4|0|LL|1
Absinthe|🟢|1900|0.08|0|O|2
Canned gin & tonic|🍸|130|2.5|0|ssH|1
Canned mojito|🍹|130|2|0|ssH|1` },
  wine: { name: 'Wine cellar', icon: '🍷', tier: 2, w: 6, markup: 1.38, kvi: 1, fit: 12000, noad: 1, color: '#7A1F3D', goods: `
House red|🍷|260|6|0|w|1
House white|🥂|260|5|0|s|1
House rosé|🌸|270|4|0|ss|1
Öküzgözü|🍷|380|3|0|w|1
Boğazkere|🍷|420|2.4|0|w|1
Kalecik Karası|🍷|440|3|0||1
Narince|🥂|390|2.2|0|s|1
Emir|🥂|370|1.6|0|s|1
Bornova Misketi|🥂|350|1.6|0|s|1
Çal Karası rosé|🌸|360|1.6|0|ss|1
Old vine reserve|🍷|980|0.8|0|YV|1
Cabernet Sauvignon|🍷|460|2.6|0||1
Merlot|🍷|440|2.4|0||1
Shiraz|🍷|450|2|0||1
Pinot Noir|🍷|620|1.2|0||1
Malbec|🍷|640|1.3|0|G|1
Tempranillo|🍷|560|1.1|0||1
Chianti|🍷|720|1|0||1
Barolo|🍷|2400|0.2|0|YV|1
Bordeaux|🍷|1600|0.5|0|YY|1
Burgundy|🍷|2900|0.15|0|YY|1
Chardonnay|🥂|470|2.2|0||1
Sauvignon Blanc|🥂|480|2.2|0|s|1
Riesling|🥂|590|0.9|0||1
Pinot Grigio|🥂|520|1.2|0|s|1
Provence rosé|🌸|890|0.8|0|sss|1
Prosecco|🍾|780|1.8|0|VYY|1
Turkish sparkling wine|🍾|620|1.4|0|VYY|1
Champagne|🍾|3400|0.5|0|VVYYY|1
Vintage champagne|🍾|9500|0.05|0|VYYY|1
Dessert wine|🍯|680|0.6|0|Y|1
Port|🍷|1200|0.4|0|wY|1
Sherry|🍷|980|0.25|0|w|1
Sangria|🍹|340|1.6|0|ssG|1
Mulled wine|🍷|320|0.8|0|wwYY|1
Boxed wine 3 L|📦|720|1.4|0|G|4
Magnum red, 1.5 L|🍷|1400|0.3|0|YYV|3
Corkscrew|🍾|180|0.8|0|Y|1` }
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
  a.core = a.items.map(g => g.pop).sort((x, y) => y - x).slice(0, 15).reduce((x, y) => x + y, 0);   // the everyday part of the aisle
  AISLES.push(a); AISLE[id] = a;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEK = [0.9, 0.88, 0.94, 0.98, 1.1, 1.26, 1.16];
const MLEN = 10, YLEN = 120;      // a month is ten days here, so a year passes in an evening
// from/to are days of the year (0 = 1 January). k = how much one capital letter adds to demand.
const CALENDAR = [
  { tag: 'L', name: 'Lunar New Year', icon: '🧧', from: 9, to: 11, k: 1.1, foot: 1.03, hint: 'duck, dumplings, noodles, lanterns and red envelopes' },
  { tag: 'V', name: "Valentine's Day", icon: '💝', from: 13, to: 14, k: 1.6, foot: 1.05, hint: 'chocolates, flowers and gifts' },
  { tag: 'R', name: 'Ramazan', icon: '🌙', from: 20, to: 29, k: 0.75, foot: 1.12, hint: 'pide, dates, eggs, cheese and everything for iftar' },
  { tag: 'B', name: 'Ramazan Bayramı', icon: '🍬', from: 30, to: 32, k: 2, foot: 1.1, hint: 'candy, baklava, kolonya and coffee' },
  { tag: 'E', name: 'Easter', icon: '🐣', from: 34, to: 36, k: 1.2, foot: 1.05, hint: 'chocolate eggs, lamb, ham and hot cross buns' },
  { tag: 'D', name: "Children's Day", icon: '🎈', from: 37, to: 38, k: 1.6, foot: 1.05, hint: 'toys, sweets and ice cream' },
  { tag: 'X', name: 'Spring cleaning', icon: '🧽', from: 43, to: 47, k: 0.9, foot: 1.03, hint: 'bleach, cleaners, bin bags and mops' },
  { tag: 'Q', name: 'Kurban Bayramı', icon: '🐑', from: 54, to: 57, k: 1.3, foot: 1.08, hint: 'freezer bags, knives, spices and charcoal' },
  { tag: 'G', name: 'Picnic season', icon: '🔥', from: 60, to: 67, k: 0.7, foot: 1.05, hint: 'köfte, wings, charcoal, salad and cola' },
  { tag: 'K', name: 'Back to school', icon: '🎒', from: 80, to: 85, k: 0.9, foot: 1.08, hint: 'notebooks, juice boxes, biscuits and lunch things' },
  { tag: 'T', name: 'Winter preserves', icon: '🫙', from: 88, to: 92, k: 1, foot: 1.04, hint: 'jars, salt, vinegar, tomato paste and garlic' },
  { tag: 'O', name: 'Halloween', icon: '🎃', from: 97, to: 99, k: 1.2, foot: 1.04, hint: 'pumpkins, sweets, costumes and pumpkin pie' },
  { tag: 'F', name: 'Black Friday sales', icon: '🏷️', from: 106, to: 109, k: 1.3, foot: 1.12, hint: 'electronics, clothes and pans' },
  { tag: 'Y', name: 'Christmas & New Year', icon: '🎄', from: 114, to: 119, k: 0.9, foot: 1.15, hint: 'turkey, goose, panettone, nuts, decorations and presents' }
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
  { id: 'student', name: 'Students', icon: '🧑‍🎓', share: 16, items: 0.6, sens: 1.5, fav: { snacks: 2, drinks: 1.6, hot: 1.3, frozen: 1.3, tech: 1.3, world: 1.8, ready: 1.6 }, color: '#F0A11E' },
  { id: 'senior', name: 'Pensioners', icon: '👵', share: 14, items: 0.75, sens: 1.6, fav: { produce: 1.7, bakery: 1.4, butcher: 1.2, garden: 1.5 }, color: '#8C6FB5' },
  { id: 'pro', name: 'Office workers', icon: '👩‍💼', share: 12, items: 0.95, sens: 0.35, fav: { organic: 2.4, deli: 1.8, fish: 1.6, hot: 1.4, pet: 1.4, cheese: 1.6, ready: 1.6 }, color: '#1E8E6A' }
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
  { t: 'Run every aisle', k: 'aisles', at: 30 }, { t: 'Overtake Marmara Center', k: 'rank', at: 4 }, { t: 'Become the biggest chain in Turkey', k: 'rank', at: 1 }
];
const data = { AISLES, AISLE, GOODS, GOOD, MONTHS, DAYS, WEEK, MLEN, YLEN, CALENDAR, RANDOM, TIERS, BAY, SLOTS, PRICES, COVER, SHOPPERS, STAFF, UPGRADES, HELPERS, FORMATS, PLACES, RIVALS, EVENTS, STEPS };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);
