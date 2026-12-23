// Display names & descriptions shared by the UI, tooltips and the pacing simulator.
export const JOB_INFO = {
    // Era 0
        farmer: { title: "🌾 Farmer", desc: "Produces food" },
        woodcutter: { title: "🪓 Woodcutter", desc: "Chops wood" },
        scholar: { title: "📚 Scholar", desc: "Generates science (+50% while Mana is in stock)" },
        mason: { title: "🔨 Mason", desc: "Gathers stone" },
        digger: { title: "⛏️ Digger", desc: "Digs clay" },
        hunter: { title: "🏹 Hunter", desc: "Food & skins" },
        miner: { title: "⛏️ Miner", desc: "Mines ores" },
        blacksmith: { title: "🔨 Blacksmith", desc: "Forges tools" },
        smelter: { title: "🔥 Smelter", desc: "Smelts steel" },
        priest: { title: "⛪ Priest", desc: "Generates faith" },
        // Era 1
        carpenter: { title: "🪚 Carpenter", desc: "Produces lumber" },
        brickmaker: { title: "🧱 Brickmaker", desc: "Makes bricks" },
        glassblower: { title: "🏺 Glassblower", desc: "Blows glass" },
        wizard: { title: "🧙 Wizard", desc: "Channels mana that powers your Scholars" },
        alchemist: { title: "⚗️ Alchemist", desc: "Turns Iron and Mana into Gold (late-game Gold engine)" },
        metalworker: { title: "🔔 Metalworker", desc: "Creates brass" },
        // Era 2
        scribe: { title: "📜 Scribe", desc: "Writes parchment (needed for Printing Press and Observatories)" },
        brewer: { title: "🍺 Brewer", desc: "Brews ale (Knights drink it for +50% Chivalry)" },
        armorsmith: { title: "🛡️ Armorsmith", desc: "Crafts armor" },
        weaponsmith: { title: "⚔️ Weaponsmith", desc: "Forges weapons" },
        knight: { title: "🐴 Knight", desc: "Upholds chivalry (+50% while Ale is in stock; +1% all production per 40 stored)" },
        inquisitor: { title: "⚖️ Inquisitor", desc: "Enforces faith" },
        // Era 3
        chemist: { title: "🧪 Chemist", desc: "Makes gunpowder" },
        musketeer: { title: "🔫 Musketeer", desc: "Turns gunpowder into influence (+1% Gold & Art per 25 stored)" },
        painter: { title: "🎨 Painter", desc: "Creates art" },
        navigator: { title: "🧭 Navigator", desc: "Finds spices (+1% Food per 10 stored)" },
        banker: { title: "💰 Banker", desc: "Turns gold into influence (+1% Gold & Art per 25 stored)" },
        weaver: { title: "🧵 Weaver", desc: "Weaves canvas" },
        // Era 4
        driller: { title: "🛢️ Driller", desc: "Drills oil" },
        factoryworker: { title: "🏭 Factory Worker", desc: "Makes concrete" },
        engineer: { title: "⚙️ Engineer", desc: "Builds engines" },
        operator: { title: "⚡ Operator", desc: "Generates power" },
        capitalist: { title: "💼 Capitalist", desc: "Invests" },
        labtech: { title: "🧪 Lab Technician", desc: "Turns Power into Science (needs Power)" },
        tapper: { title: "🌴 Tapper", desc: "Taps rubber" },
        // Era 5
        nucleartech: { title: "☢️ Nuclear Tech", desc: "Nuclear power" },
        synthesizer: { title: "🔬 Synthesizer", desc: "Superalloy" },
        geneticist: { title: "🧬 Geneticist", desc: "+5 max population each (uses science & power)" },
        aiarchitect: { title: "🤖 AI Architect", desc: "Big science from Power (needs Power)" },
        miner_uranium: { title: "☢️ Uranium Miner", desc: "Mines uranium" },
        refiner: { title: "🚀 Refiner", desc: "Rocket fuel" },
        nanobuilder: { title: "🤖 Nanobuilder", desc: "Nanobots" },
        physicist: { title: "⚛️ Physicist", desc: "Antimatter" }
    };

export const BUILDING_INFO = {
    // Era 0
        hut: { title: "🏚️ Hut", desc: "+5 max population" },
        stockpile: { title: "📦 Stockpile", desc: "+20 wood storage" },
        granary: { title: "🌾 Granary", desc: "+50 food storage" },
        warehouse: { title: "🏭 Warehouse", desc: "+100 storage for every resource except food & science" },
        vault: { title: "🏦 Vault", desc: "+20 gold storage" },
        house: { title: "🏠 House", desc: "+10 max population" },
        library: { title: "📚 Library", desc: "+100 science storage, +1% science" },
        temple: { title: "⛪ Temple", desc: "+50 faith storage" },
        pyramid: { title: "🔺 Great Pyramid", desc: "Monument (Era 1)" },
        // Era 1
        sawmill: { title: "🪚 Sawmill", desc: "+50 lumber storage" },
        glassworks: { title: "🏺 Glassworks", desc: "+50 glass storage" },
        academy: { title: "🎓 Academy", desc: "+2,500 science storage, +3% science" },
        magetower: { title: "🗼 Mage Tower", desc: "+50 mana storage" },
        colosseum: { title: "🏟️ Colosseum", desc: "+30 max pop" },
        parthenon: { title: "🏛️ Parthenon", desc: "Monument (Era 2)" },
        // Era 2
        castle: { title: "🏰 Castle", desc: "+50 max population" },
        cathedral: { title: "⛪ Cathedral", desc: "+100 faith storage" },
        barracks: { title: "⚔️ Barracks", desc: "+50 weapons storage" },
        scriptorium: { title: "📜 Scriptorium", desc: "+30 parchment storage, +2% science" },
        grandcathedral: { title: "⛪ Grand Cathedral", desc: "Monument (Era 3)" },
        // Era 3
        bank: { title: "🏦 Bank", desc: "+50 gold storage, +100 influence storage, +50 spices storage" },
        museum: { title: "🖼️ Museum", desc: "+50 art storage, +50 influence storage" },
        shipyard: { title: "⛵ Shipyard", desc: "+50 spices storage (spices give +1% Food per 10 stored)" },
        observatory: { title: "🔭 Observatory", desc: "+13,000 science storage, +5% science (costs parchment)" },
        printingpress: { title: "📰 Printing Press", desc: "+50 parchment storage, +4% science" },
        globetheatre: { title: "🎭 Globe Theatre", desc: "Monument (Era 4)" },
        // Era 4
        oilrig: { title: "🛢️ Oil Rig", desc: "+100 oil storage" },
        powerplant: { title: "⚡ Power Plant", desc: "+200 power storage" },
        factory: { title: "🏭 Factory", desc: "+100 concrete storage" },
        skyscraper: { title: "🏢 Skyscraper", desc: "+100 max population" },
        railroad: { title: "🚂 Railroad", desc: "+500 storage for every resource" },
        eiffeltower: { title: "🗼 Eiffel Tower", desc: "Monument (Era 5)" },
        // Era 5
        nuclearreactor: { title: "☢️ Nuclear Reactor", desc: "+500 power, +150,000 science storage" },
        launchpad: { title: "🚀 Launch Pad", desc: "+100 rocket fuel, +500 superalloy & nanobot storage" },
        cryochamber: { title: "❄️ Cryochamber", desc: "+200 max population" },
        hadroncollider: { title: "⚛️ Hadron Collider", desc: "+10 antimatter storage" },
        spaceelevator: { title: "🛰️ Space Elevator", desc: "Victory!" }
    };

export const TECH_INFO = {
    // Era 0
        stoneTools: { title: "🪨 Stone Tools", desc: "Mason, Digger, Hunter & Library" },
        mining: { title: "⛏️ Mining", desc: "Miner & Vault" },
        construction: { title: "🏗️ Construction", desc: "Granary & Warehouse" },
        smelting: { title: "🔥 Smelting", desc: "Blacksmith & Smelter" },
        steelwork: { title: "⚙️ Steelworking", desc: "Smelters produce 50% more steel" },
        mysticism: { title: "🙏 Mysticism", desc: "Priest & Temple" },
        monumentalism: { title: "🔺 Monumentalism", desc: "Great Pyramid" },
        // Era 1
        mathematics: { title: "📐 Mathematics", desc: "Carpenter" },
        engineering: { title: "🏗️ Engineering", desc: "Brickmaker" },
        glassblowing: { title: "🏺 Glassblowing", desc: "Glassblower" },
        currency: { title: "💰 Currency", desc: "Academy" },
        drama: { title: "🎭 Drama", desc: "Colosseum" },
        magic: { title: "✨ Magic", desc: "Wizard" },
        alchemy: { title: "⚗️ Alchemy", desc: "Alchemist" },
        metalworking: { title: "🔔 Metalworking", desc: "Metalworker (Brass)" },
        divineright: { title: "👑 Divine Right", desc: "Parthenon" },
        // Era 2
        feudalism: { title: "🏰 Feudalism", desc: "Castle" },
        chivalrycode: { title: "⚜️ Chivalry", desc: "Knights" },
        manuscript: { title: "📜 Manuscripts", desc: "Scribes" },
        brewing: { title: "🍺 Brewing", desc: "Brewers" },
        platearmor: { title: "🛡️ Plate Armor", desc: "Armorsmiths" },
        inquisition: { title: "⚖️ Inquisition", desc: "Inquisitors" },
        gothicarch: { title: "⛪ Gothic Architecture", desc: "Grand Cathedral" },
        // Era 3
        exploration: { title: "🗺️ Exploration", desc: "Navigators & Shipyard" },
        gunpowdertech: { title: "💥 Gunpowder", desc: "Chemists" },
        banking: { title: "💰 Banking", desc: "Bankers" },
        artistry: { title: "🎨 Artistry", desc: "Painters" },
        navigation: { title: "🧭 Navigation", desc: "Navigators bring back 2x spices" },
        printing: { title: "📰 Printing Press", desc: "Printing Press & Observatory" },
        humanism: { title: "🎭 Humanism", desc: "Globe Theatre" },
        // Era 4
        steelframe: { title: "🏢 Steel Frame", desc: "Skyscrapers" },
        petroleum: { title: "🛢️ Petroleum", desc: "Oil & Rubber" },
        electricity: { title: "⚡ Electricity", desc: "Power Plants, Lab Technicians" },
        assembly: { title: "🏭 Assembly Line", desc: "Factories" },
        combustion: { title: "⚙️ Combustion", desc: "Engineers" },
        capitalism: { title: "💼 Capitalism", desc: "Capitalists" },
        modernarch: { title: "🗼 Modern Architecture", desc: "Eiffel Tower" },
        // Era 5
        nuclear: { title: "☢️ Nuclear Energy", desc: "Uranium & Reactors" },
        rocketry: { title: "🚀 Rocketry", desc: "Rocket fuel" },
        nanotechnology: { title: "🤖 Nanotechnology", desc: "Nanobots" },
        genetics: { title: "🧬 Genetics", desc: "Geneticists" },
        ai: { title: "🤖 AI", desc: "AI Architects" },
        antimatterphysics: { title: "⚛️ Antimatter", desc: "Physicists" },
        spacecolonization: { title: "🛰️ Space Colony", desc: "Space Elevator" }
    };
