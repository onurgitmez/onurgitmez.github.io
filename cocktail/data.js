/* id: [name, group, abv %, kcal per 100 ml, colour, sugar g per 100 ml, acid % ] */
window.ING = {
gin:['Gin','Spirits',40,231,'#EAF4F8',0,0], vodka:['Vodka','Spirits',40,231,'#EEF3F7',0,0], white_rum:['White rum','Spirits',40,231,'#F1F0E4',0,0],
dark_rum:['Dark rum','Spirits',40,231,'#7A3B12',1,0], tequila:['Tequila','Spirits',40,231,'#F3EBCB',0,0], mezcal:['Mezcal','Spirits',40,231,'#EDE8CF',0,0],
bourbon:['Bourbon','Spirits',43,250,'#C9822F',1,0], rye:['Rye whiskey','Spirits',43,250,'#B86F27',0,0], scotch:['Scotch','Spirits',40,240,'#CF9A3A',0,0],
cognac:['Cognac','Spirits',40,240,'#A6541C',1,0], cachaca:['Cachaça','Spirits',40,231,'#F2EFD9',0,0],
triple_sec:['Triple sec','Liqueurs',30,300,'#FFF4DC',30,0], campari:['Campari','Liqueurs',24,250,'#C9141C',24,0], aperol:['Aperol','Liqueurs',11,160,'#FF5A1F',25,0],
coffee_liq:['Coffee liqueur','Liqueurs',20,330,'#2E1608',45,0], irish_cream:['Irish cream','Liqueurs',17,330,'#C9A27E',20,0], amaretto:['Amaretto','Liqueurs',28,310,'#A8481A',35,0],
maraschino:['Maraschino liqueur','Liqueurs',32,370,'#F6F4EC',35,0], elderflower:['Elderflower liqueur','Liqueurs',20,260,'#F2E9B8',30,0], blue_curacao:['Blue curaçao','Liqueurs',20,260,'#1468FF',30,0],
chartreuse:['Green Chartreuse','Liqueurs',55,350,'#9DCB3B',25,0], cassis:['Crème de cassis','Liqueurs',17,280,'#4A0F2E',45,0], apricot:['Apricot brandy','Liqueurs',24,300,'#E8902A',30,0],
cacao:['Crème de cacao','Liqueurs',24,330,'#8A5530',40,0], peach:['Peach schnapps','Liqueurs',18,260,'#FFD9A0',30,0], violette:['Crème de violette','Liqueurs',18,300,'#6A4BB5',35,0],
sweet_vermouth:['Sweet vermouth','Wine & fizz',16,160,'#7A2618',16,0], dry_vermouth:['Dry vermouth','Wine & fizz',17,120,'#EFEBC4',3,0], lillet:['Lillet Blanc','Wine & fizz',17,140,'#EFD784',9,0],
prosecco:['Prosecco','Wine & fizz',11,80,'#F4E7A1',1,0.6], champagne:['Champagne','Wine & fizz',12,80,'#F2E3A0',1,0.6],
lime:['Lime juice','Juices',0,25,'#C9E08A',1.7,6], lemon:['Lemon juice','Juices',0,22,'#FBEF8E',2.5,6], orange:['Orange juice','Juices',0,45,'#FFA21F',9,0.8],
pineapple:['Pineapple juice','Juices',0,53,'#FFD93D',10,0.8], cranberry:['Cranberry juice','Juices',0,46,'#C4123A',11,0.8], grapefruit:['Grapefruit juice','Juices',0,39,'#FF8A7A',7,1.5],
tomato:['Tomato juice','Juices',0,17,'#D8361F',3,0.4],
soda:['Soda water','Mixers',0,0,'#E9F6FB',0,0], tonic:['Tonic water','Mixers',0,34,'#EAF5F2',8,0.3], ginger_beer:['Ginger beer','Mixers',0,45,'#E8C27A',11,0.3],
cola:['Cola','Mixers',0,42,'#3A1B10',11,0.1], grapefruit_soda:['Grapefruit soda','Mixers',0,40,'#FFB3A7',10,0.6], coffee:['Espresso','Mixers',0,2,'#1F0F07',0,0.5],
cream:['Cream','Mixers',0,340,'#FFF8E7',3,0], coconut:['Coconut cream','Mixers',0,330,'#FFFDF2',45,0], egg_white:['Egg white','Mixers',0,50,'#FFFBEA',0,0],
simple:['Sugar syrup','Sweet & bitter',0,260,'#F7F1DC',65,0], honey:['Honey syrup','Sweet & bitter',0,240,'#E9A91B',60,0], agave:['Agave syrup','Sweet & bitter',0,270,'#E8C46A',68,0],
grenadine:['Grenadine','Sweet & bitter',0,270,'#B8001F',65,0], orgeat:['Orgeat','Sweet & bitter',0,290,'#F0DDB6',60,0], angostura:['Angostura bitters','Sweet & bitter',45,200,'#5A1A10',0,0],
mint:['Mint leaves','Fresh',0,0,'#3FA34D',0,0]
};
/* name | glass | method | ingredients (ml; bitters in dashes; mint in leaves) | garnish */
window.RECIPES = `Negroni|rocks|stir|gin:30,campari:30,sweet_vermouth:30|Orange peel
Americano|highball|build|campari:30,sweet_vermouth:30,soda:60|Orange slice
Boulevardier|rocks|stir|bourbon:45,campari:30,sweet_vermouth:30|Orange peel
Old Fashioned|rocks|build|bourbon:60,simple:7,angostura:2|Orange peel
Manhattan|coupe|stir|rye:60,sweet_vermouth:30,angostura:2|Cherry
Rob Roy|coupe|stir|scotch:60,sweet_vermouth:30,angostura:2|Cherry
Sazerac|rocks|stir|rye:60,simple:8,angostura:3|Lemon peel
Dry Martini|martini|stir|gin:60,dry_vermouth:10|Olive or lemon peel
Vodka Martini|martini|stir|vodka:60,dry_vermouth:10|Olive
Gibson|martini|stir|gin:60,dry_vermouth:10|Pickled onion
Vesper|martini|shake|gin:45,vodka:15,lillet:8|Lemon peel
Martinez|coupe|stir|gin:45,sweet_vermouth:45,maraschino:8,angostura:2|Lemon peel
Gin & Tonic|highball|build|gin:50,tonic:120|Lime wedge
Tom Collins|highball|build|gin:45,lemon:30,simple:15,soda:60|Lemon slice
Gin Fizz|highball|shake|gin:45,lemon:30,simple:10,soda:80|Lemon slice
Gimlet|coupe|shake|gin:60,lime:20,simple:15|Lime wheel
Gin Basil-free Southside|coupe|shake|gin:60,lime:30,simple:15,mint:6|Mint leaf
Bee's Knees|coupe|shake|gin:60,lemon:22,honey:18|Lemon peel
White Lady|coupe|shake|gin:40,triple_sec:30,lemon:20|Lemon peel
Clover Club|coupe|shake|gin:45,lemon:15,grenadine:15,egg_white:20|Raspberries
Aviation|coupe|shake|gin:45,maraschino:15,lemon:15,violette:5|Cherry
The Last Word|coupe|shake|gin:23,chartreuse:23,maraschino:23,lime:23|Cherry
French 75|flute|shake|gin:30,lemon:15,simple:15,champagne:60|Lemon peel
Daiquiri|coupe|shake|white_rum:60,lime:25,simple:18|Lime wheel
Mojito|highball|muddle|white_rum:45,lime:20,simple:15,mint:8,soda:80|Mint sprig
Cuba Libre|highball|build|white_rum:50,cola:120,lime:10|Lime wedge
Piña Colada|hurricane|blend|white_rum:50,coconut:30,pineapple:90|Pineapple wedge
Mai Tai|rocks|shake|white_rum:30,dark_rum:30,triple_sec:15,orgeat:15,lime:30|Mint sprig
Dark 'n' Stormy|highball|build|dark_rum:60,ginger_beer:100,lime:10|Lime wedge
Zombie|hurricane|blend|white_rum:45,dark_rum:45,lime:20,grapefruit:30,grenadine:10,angostura:1|Mint sprig
Hurricane|hurricane|shake|white_rum:60,dark_rum:60,lime:15,orange:30,pineapple:30,grenadine:10|Orange slice
Caipirinha|rocks|muddle|cachaca:60,lime:30,simple:20|Lime wedge
Margarita|coupe|shake|tequila:50,triple_sec:20,lime:25|Salt rim and lime
Tommy's Margarita|rocks|shake|tequila:60,lime:30,agave:15|Lime wheel
Paloma|highball|build|tequila:50,lime:10,grapefruit_soda:120|Salt rim and grapefruit
Tequila Sunrise|highball|build|tequila:45,orange:90,grenadine:15|Orange slice
Mezcal Negroni|rocks|stir|mezcal:30,campari:30,sweet_vermouth:30|Orange peel
Naked and Famous|coupe|shake|mezcal:23,aperol:23,chartreuse:23,lime:23|None
Whiskey Sour|rocks|shake|bourbon:60,lemon:25,simple:18,egg_white:20|Cherry and orange
Gold Rush|rocks|shake|bourbon:60,lemon:22,honey:22|Lemon peel
Paper Plane|coupe|shake|bourbon:23,aperol:23,amaretto:23,lemon:23|None
Mint Julep|rocks|muddle|bourbon:60,simple:15,mint:10|Mint sprig
Kentucky Mule|highball|build|bourbon:50,ginger_beer:120,lime:10|Lime and mint
Penicillin|rocks|shake|scotch:60,lemon:22,honey:22|Candied ginger
Godfather|rocks|build|scotch:45,amaretto:25|None
Sidecar|coupe|shake|cognac:50,triple_sec:20,lemon:20|Orange peel
French Connection|rocks|build|cognac:35,amaretto:35|None
Brandy Alexander|coupe|shake|cognac:30,cacao:30,cream:30|Grated nutmeg
Stinger|coupe|stir|cognac:60,cacao:20|None
Moscow Mule|highball|build|vodka:45,ginger_beer:120,lime:10|Lime wedge
Vodka Tonic|highball|build|vodka:50,tonic:120|Lime wedge
Cosmopolitan|martini|shake|vodka:40,triple_sec:15,lime:15,cranberry:30|Orange peel
Screwdriver|highball|build|vodka:50,orange:100|Orange slice
Sea Breeze|highball|build|vodka:40,cranberry:120,grapefruit:30|Lime wedge
Sex on the Beach|highball|build|vodka:40,peach:20,orange:40,cranberry:40|Orange slice
Bloody Mary|highball|stir|vodka:45,tomato:90,lemon:15|Celery, salt and pepper
Espresso Martini|martini|shake|vodka:50,coffee_liq:30,coffee:30,simple:8|Three coffee beans
Black Russian|rocks|build|vodka:50,coffee_liq:20|None
White Russian|rocks|build|vodka:50,coffee_liq:20,cream:30|None
Blue Lagoon|highball|shake|vodka:40,blue_curacao:25,lemon:20,soda:80|Lemon slice
Lemon Drop|martini|shake|vodka:45,triple_sec:15,lemon:25,simple:10|Sugar rim
Mudslide|rocks|shake|vodka:30,coffee_liq:30,irish_cream:30|Grated chocolate
B-52|shot|layer|coffee_liq:20,irish_cream:20,triple_sec:20|None
Amaretto Sour|rocks|shake|amaretto:45,bourbon:15,lemon:30,simple:5,egg_white:20|Cherry
Aperol Spritz|wine|build|prosecco:90,aperol:60,soda:30|Orange slice
Campari Spritz|wine|build|prosecco:90,campari:45,soda:30|Orange slice
Hugo Spritz|wine|build|prosecco:90,elderflower:30,soda:30,mint:6|Mint and lime
Mimosa|flute|build|champagne:75,orange:75|None
Bellini|flute|build|prosecco:100,peach:25|None
Kir Royale|flute|build|champagne:110,cassis:12|None
Negroni Sbagliato|rocks|build|campari:30,sweet_vermouth:30,prosecco:30|Orange slice
Virgin Mojito|highball|muddle|lime:25,simple:20,mint:8,soda:120|Mint sprig
Shirley Temple|highball|build|ginger_beer:120,grenadine:15,lime:10|Cherry
Virgin Colada|hurricane|blend|pineapple:120,coconut:45|Pineapple wedge
Sunset Cooler|highball|build|orange:90,cranberry:60,soda:40|Orange slice`.replace('Gin Basil-free Southside','Southside').split('\n').map(l => { const [name, glass, method, spec, garnish] = l.split('|'); return { name, glass, method, garnish, spec: spec.split(',').map(x => { const [id, n] = x.split(':'); return [id, +n]; }) }; });
