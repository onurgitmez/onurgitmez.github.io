// All game content. Resource values are derived from recipes, so no recipe can lose money.
(function (root) {
  const ERAS = [
    { name: 'Outpost', icon: '🏕️' },
    { name: 'Coal & Steel', icon: '🏭' },
    { name: 'Oil & Plastics', icon: '🛢️' },
    { name: 'Electronics', icon: '💻' },
    { name: 'Aerospace', icon: '✈️' },
    { name: 'Atomic', icon: '☢️' },
    { name: 'Quantum', icon: '⚛️' },
    { name: 'Stellar', icon: '🌟' }
  ];

  // id, name, icon. Raw materials carry a fixed value.
  const RES = {};
  const res = (id, name, icon, value) => (RES[id] = { id, name, icon, value: value || 0 });
  res('biomass', 'Biomass', '🌿', 0.5); res('stone', 'Stone', '🪨', 0.5);
  res('ironOre', 'Iron Ore', '🟤', 1); res('copperOre', 'Copper Ore', '🟠', 1);
  res('ironIngot', 'Iron Ingot', '⬜'); res('copperIngot', 'Copper Ingot', '🟧');
  res('ironPlate', 'Iron Plate', '🔲'); res('ironRod', 'Iron Rod', '📏'); res('wire', 'Wire', '➰');
  res('screw', 'Screw', '🔩'); res('cable', 'Cable', '🔌'); res('frame', 'Iron Frame', '🖼️');
  res('coal', 'Coal', '⚫', 2); res('sand', 'Sand', '🏖️', 1);
  res('concrete', 'Concrete', '🧱'); res('steelIngot', 'Steel Ingot', '🔗'); res('steelBeam', 'Steel Beam', '🏗️');
  res('steelPipe', 'Steel Pipe', '🧪'); res('glass', 'Glass', '🪟'); res('gear', 'Gear', '⚙️'); res('motor', 'Motor', '🌀');
  res('crudeOil', 'Crude Oil', '🛢️', 4); res('plastic', 'Plastic', '🧴'); res('rubber', 'Rubber', '⭕');
  res('fuel', 'Fuel', '⛽'); res('heavyMotor', 'Heavy Motor', '🚜');
  res('quartz', 'Quartz', '💎', 6); res('goldOre', 'Gold Ore', '🥇', 12);
  res('goldIngot', 'Gold Ingot', '🟨'); res('silicon', 'Silicon', '🔷'); res('circuit', 'Circuit', '📟');
  res('battery', 'Battery', '🔋'); res('chip', 'Microchip', '🔳'); res('computer', 'Computer', '🖥️');
  res('robot', 'Robot Arm', '🦾');
  res('bauxite', 'Bauxite', '🟥', 10); res('titaniumOre', 'Titanium Ore', '🔘', 25);
  res('aluminumIngot', 'Aluminum', '🥈'); res('titaniumIngot', 'Titanium', '🛡️'); res('carbonFiber', 'Carbon Fiber', '🕸️');
  res('hull', 'Hull Panel', '🛸'); res('turbine', 'Turbine', '🌪️'); res('rocket', 'Rocket Engine', '🚀');
  res('uraniumOre', 'Uranium Ore', '🟢', 60); res('water', 'Water', '💧', 0.5);
  res('uraniumCell', 'Uranium Cell', '🔋'); res('nuclearWaste', 'Nuclear Waste', '🗑️', 1); res('plutonium', 'Plutonium', '🟣');
  res('leadShield', 'Shield Block', '🧊'); res('reactorCore', 'Reactor Core', '💠');
  res('heliumThree', 'Helium-3', '🎈', 800); res('rareEarth', 'Rare Earth', '🌑', 500);
  res('superconductor', 'Superconductor', '〰️'); res('quantumChip', 'Quantum Chip', '🔮'); res('aiCore', 'AI Core', '🧠');
  res('nanobot', 'Nanobots', '🐜'); res('deuterium', 'Deuterium', '🫧');
  res('fusionCore', 'Fusion Core', '☀️'); res('antimatter', 'Antimatter', '✨'); res('warpCoil', 'Warp Coil', '🌀');
  res('dysonPanel', 'Dyson Panel', '🌞'); res('starshipPart', 'Starship Module', '🛰️');

  const CATS = [
    { id: 'power', name: 'Power', icon: '⚡' },
    { id: 'mine', name: 'Extraction', icon: '⛏️' },
    { id: 'smelt', name: 'Smelting', icon: '🔥' },
    { id: 'craft', name: 'Assembly', icon: '🔧' },
    { id: 'tech', name: 'High-Tech', icon: '📡' }
  ];

  // Machines. Rates are per second; positive power generates, negative power draws.
  // Build cost grows 15% per machine owned (mines and generators: 7% after the 25th, see engine.js).
  const B = {};
  const add = (id, name, icon, era, cat, power, inputs, outputs, cost) =>
    (B[id] = { id, name, icon, era, cat, power, inputs, outputs, cost });

  // Era 0
  add('windTurbine', 'Wind Turbine', '🌬️', 0, 'power', 8, {}, {}, { credits: 60 });
  add('treeFarm', 'Tree Farm', '🌳', 0, 'mine', -1, {}, { biomass: 1 }, { credits: 40 });
  add('genBiomass', 'Biomass Burner', '🔥', 0, 'power', 20, { biomass: 1 }, {}, { credits: 50, stone: 10 });
  add('drillStone', 'Quarry Drill', '🪨', 0, 'mine', -2, {}, { stone: 1 }, { credits: 40 });
  add('drillIron', 'Iron Drill', '⛏️', 0, 'mine', -2, {}, { ironOre: 1 }, { credits: 50 });
  add('drillCopper', 'Copper Drill', '⛏️', 0, 'mine', -2, {}, { copperOre: 1 }, { credits: 70 });
  add('smelterIron', 'Iron Smelter', '🔥', 0, 'smelt', -3, { ironOre: 1 }, { ironIngot: 1 }, { credits: 60, ironOre: 15 });
  add('smelterCopper', 'Copper Smelter', '🔥', 0, 'smelt', -3, { copperOre: 1 }, { copperIngot: 1 }, { credits: 80, ironOre: 15 });
  add('constPlate', 'Plate Press', '🔲', 0, 'craft', -3, { ironIngot: 1 }, { ironPlate: 0.5 }, { ironIngot: 15, stone: 10 });
  add('constRod', 'Rod Former', '📏', 0, 'craft', -3, { ironIngot: 0.5 }, { ironRod: 1 }, { ironIngot: 15 });
  add('constWire', 'Wire Cabler', '➰', 0, 'craft', -3, { copperIngot: 0.5 }, { wire: 1 }, { copperIngot: 10, ironIngot: 5 });
  add('constScrew', 'Screw Factory', '🔩', 0, 'craft', -3, { ironRod: 0.5 }, { screw: 2 }, { ironRod: 20 });
  add('constCable', 'Cable Machine', '🔌', 0, 'craft', -4, { wire: 1 }, { cable: 0.5 }, { wire: 30, ironPlate: 10 });
  add('constFrame', 'Frame Welder', '🖼️', 0, 'craft', -5, { ironPlate: 0.5, screw: 1 }, { frame: 0.2 }, { ironPlate: 30, screw: 40 });

  // Era 1
  add('drillCoal', 'Coal Miner', '⚫', 1, 'mine', -4, {}, { coal: 1 }, { credits: 250, ironPlate: 30 });
  add('genCoal', 'Coal Generator', '🏭', 1, 'power', 75, { coal: 1 }, {}, { credits: 300, ironPlate: 40, wire: 40 });
  add('sandPit', 'Sand Pit', '🏖️', 1, 'mine', -3, {}, { sand: 1 }, { credits: 200, ironPlate: 20 });
  add('constConcrete', 'Cement Mixer', '🧱', 1, 'craft', -6, { stone: 1.5, sand: 0.5 }, { concrete: 0.5 }, { ironPlate: 30, ironRod: 30 });
  add('foundrySteel', 'Steel Foundry', '🔗', 1, 'smelt', -10, { ironIngot: 1.5, coal: 1 }, { steelIngot: 0.5 }, { frame: 10, concrete: 40 });
  add('glassKiln', 'Glass Kiln', '🪟', 1, 'smelt', -8, { sand: 1, coal: 0.3 }, { glass: 0.5 }, { concrete: 40, ironPlate: 40 });
  add('beamMill', 'Beam Mill', '🏗️', 1, 'craft', -10, { steelIngot: 1, concrete: 0.5 }, { steelBeam: 0.25 }, { steelIngot: 40, concrete: 50 });
  add('pipeMill', 'Pipe Mill', '🧪', 1, 'craft', -8, { steelIngot: 0.5 }, { steelPipe: 0.5 }, { steelIngot: 30, ironPlate: 60 });
  add('gearCutter', 'Gear Cutter', '⚙️', 1, 'craft', -8, { steelIngot: 0.3, screw: 1 }, { gear: 0.4 }, { steelIngot: 30, ironRod: 80 });
  add('assemblerMotor', 'Motor Factory', '🌀', 1, 'craft', -12, { gear: 0.3, wire: 1, frame: 0.1 }, { motor: 0.15 }, { steelIngot: 60, gear: 30, cable: 40 });

  // Era 2
  add('pumpOil', 'Oil Pump', '🛢️', 2, 'mine', -20, {}, { crudeOil: 1 }, { credits: 3000, steelBeam: 15, motor: 5 });
  add('refineryPlastic', 'Plastic Refinery', '🧴', 2, 'smelt', -25, { crudeOil: 1 }, { plastic: 0.75 }, { steelPipe: 60, concrete: 100 });
  add('rubberPlant', 'Rubber Plant', '⭕', 2, 'smelt', -20, { crudeOil: 1 }, { rubber: 0.75 }, { steelPipe: 60, motor: 5 });
  add('fuelRefinery', 'Fuel Refinery', '⛽', 2, 'smelt', -25, { crudeOil: 1.5 }, { fuel: 1 }, { steelPipe: 80, steelBeam: 20 });
  add('genFuel', 'Fuel Plant', '🚒', 2, 'power', 400, { fuel: 1 }, {}, { steelBeam: 40, motor: 15, steelPipe: 80 });
  add('heavyWorks', 'Heavy Motor Works', '🚜', 2, 'craft', -40, { motor: 0.2, rubber: 0.4, steelPipe: 0.4 }, { heavyMotor: 0.1 }, { steelBeam: 80, motor: 30, rubber: 60 });

  // Era 3
  add('quartzMine', 'Quartz Mine', '💎', 3, 'mine', -30, {}, { quartz: 1 }, { credits: 15000, heavyMotor: 10 });
  add('goldMine', 'Gold Mine', '🥇', 3, 'mine', -40, {}, { goldOre: 0.5 }, { credits: 25000, heavyMotor: 15 });
  add('siliconFurnace', 'Silicon Furnace', '🔷', 3, 'smelt', -50, { quartz: 1, coal: 0.5 }, { silicon: 0.6 }, { steelBeam: 80, glass: 120 });
  add('goldSmelter', 'Gold Smelter', '🟨', 3, 'smelt', -45, { goldOre: 0.5 }, { goldIngot: 0.4 }, { steelBeam: 60, heavyMotor: 10 });
  add('assemblerCircuit', 'Circuit Assembler', '📟', 3, 'tech', -30, { wire: 1, plastic: 0.5 }, { circuit: 0.4 }, { steelBeam: 40, plastic: 80, motor: 20 });
  add('batteryPlant', 'Battery Plant', '🔋', 3, 'tech', -50, { plastic: 0.5, copperIngot: 1, steelPipe: 0.2 }, { battery: 0.25 }, { steelBeam: 80, circuit: 60 });
  add('chipFab', 'Chip Fab', '🔳', 3, 'tech', -90, { silicon: 0.6, goldIngot: 0.2, circuit: 0.2 }, { chip: 0.2 }, { glass: 200, circuit: 100, heavyMotor: 10 });
  add('assemblerComputer', 'Computer Fab', '🖥️', 3, 'tech', -100, { chip: 0.2, circuit: 0.3, cable: 0.5 }, { computer: 0.08 }, { circuit: 150, chip: 40, steelBeam: 100 });
  add('robotLine', 'Robotics Line', '🦾', 3, 'tech', -120, { computer: 0.05, heavyMotor: 0.05, gear: 0.3 }, { robot: 0.04 }, { computer: 30, heavyMotor: 30 });

  // Era 4
  add('drillBauxite', 'Bauxite Miner', '🟥', 4, 'mine', -60, {}, { bauxite: 1 }, { credits: 120000, computer: 10 });
  add('drillTitanium', 'Titanium Drill', '🔘', 4, 'mine', -90, {}, { titaniumOre: 0.5 }, { credits: 200000, robot: 5 });
  add('solarFarm', 'Solar Farm', '🔆', 4, 'power', 500, {}, {}, { credits: 150000, glass: 500, silicon: 200 });
  add('smelterAluminum', 'Aluminum Smelter', '🥈', 4, 'smelt', -100, { bauxite: 1.5, coal: 0.5 }, { aluminumIngot: 0.75 }, { steelBeam: 200, computer: 10 });
  add('titaniumForge', 'Titanium Forge', '🛡️', 4, 'smelt', -150, { titaniumOre: 1, coal: 1 }, { titaniumIngot: 0.4 }, { steelBeam: 300, robot: 10 });
  add('fiberLoom', 'Fiber Loom', '🕸️', 4, 'craft', -80, { plastic: 1, coal: 1 }, { carbonFiber: 0.3 }, { aluminumIngot: 100, robot: 5 });
  add('hullPress', 'Hull Press', '🛸', 4, 'craft', -120, { aluminumIngot: 0.6, carbonFiber: 0.3, screw: 2 }, { hull: 0.1 }, { titaniumIngot: 100, robot: 10 });
  add('turbineWorks', 'Turbine Works', '🌪️', 4, 'craft', -150, { titaniumIngot: 0.3, gear: 0.5, heavyMotor: 0.05 }, { turbine: 0.06 }, { titaniumIngot: 200, computer: 40 });
  add('rocketPlant', 'Rocket Works', '🚀', 4, 'tech', -250, { turbine: 0.04, fuel: 1, computer: 0.03 }, { rocket: 0.02 }, { hull: 80, turbine: 30, robot: 20 });

  // Era 5
  add('waterPump', 'Water Pump', '💧', 5, 'mine', -10, {}, { water: 5 }, { credits: 100000, steelPipe: 200 });
  add('drillUranium', 'Uranium Miner', '🟢', 5, 'mine', -200, {}, { uraniumOre: 1 }, { credits: 1500000, robot: 20 });
  add('centrifuge', 'Centrifuge', '🌪️', 5, 'smelt', -200, { uraniumOre: 1, water: 2 }, { uraniumCell: 0.2 }, { titaniumIngot: 200, computer: 60 });
  add('genNuclear', 'Nuclear Reactor', '☢️', 5, 'power', 6000, { uraniumCell: 0.1, water: 5 }, { nuclearWaste: 0.1 }, { concrete: 800, hull: 60, computer: 60 });
  add('shieldCaster', 'Shield Caster', '🧊', 5, 'craft', -150, { concrete: 2, titaniumIngot: 0.2 }, { leadShield: 0.2 }, { titaniumIngot: 300, robot: 30 });
  add('wasteProcessor', 'Waste Recycler', '♻️', 5, 'smelt', -300, { nuclearWaste: 0.2, water: 2 }, { plutonium: 0.05 }, { leadShield: 100, computer: 100 });
  add('coreAssembly', 'Reactor Core Shop', '💠', 5, 'tech', -400, { plutonium: 0.05, leadShield: 0.1, turbine: 0.03 }, { reactorCore: 0.02 }, { leadShield: 200, rocket: 10 });

  // Era 6
  add('moonMiner', 'Lunar Harvester', '🌑', 6, 'mine', -800, {}, { rareEarth: 0.4 }, { credits: 20000000, rocket: 20 });
  add('gasSkimmer', 'Helium Skimmer', '🎈', 6, 'mine', -800, {}, { heliumThree: 0.3 }, { credits: 25000000, rocket: 20 });
  add('coilLab', 'Superconductor Lab', '〰️', 6, 'tech', -600, { rareEarth: 0.4, goldIngot: 0.3 }, { superconductor: 0.2 }, { reactorCore: 10, titaniumIngot: 500 });
  add('quantumFab', 'Quantum Fab', '🔮', 6, 'tech', -900, { superconductor: 0.1, chip: 0.3 }, { quantumChip: 0.05 }, { superconductor: 100, computer: 300 });
  add('aiLab', 'AI Foundry', '🧠', 6, 'tech', -1200, { quantumChip: 0.04, computer: 0.08 }, { aiCore: 0.02 }, { quantumChip: 50, reactorCore: 20 });
  add('nanoVat', 'Nanobot Vat', '🐜', 6, 'tech', -1000, { aiCore: 0.01, carbonFiber: 0.5, silicon: 0.5 }, { nanobot: 0.1 }, { aiCore: 30, hull: 300 });

  // Era 7
  add('isotopeTower', 'Isotope Tower', '🫧', 7, 'mine', -1500, { water: 5 }, { deuterium: 0.5 }, { credits: 80000000, aiCore: 20 });
  add('fusionForge', 'Fusion Forge', '☀️', 7, 'tech', -3000, { deuterium: 0.3, heliumThree: 0.3, superconductor: 0.1 }, { fusionCore: 0.03 }, { aiCore: 50, nanobot: 200, reactorCore: 50 });
  add('genFusion', 'Fusion Reactor', '🌟', 7, 'power', 100000, { deuterium: 0.5 }, {}, { fusionCore: 10, superconductor: 500, nanobot: 300 });
  add('collider', 'Particle Collider', '✨', 7, 'tech', -8000, { deuterium: 1, superconductor: 0.2 }, { antimatter: 0.01 }, { fusionCore: 20, quantumChip: 200 });
  add('warpShop', 'Warp Workshop', '🌀', 7, 'tech', -5000, { antimatter: 0.01, superconductor: 0.2, nanobot: 0.1 }, { warpCoil: 0.008 }, { fusionCore: 30, aiCore: 100 });
  add('dysonPlant', 'Dyson Panel Plant', '🌞', 7, 'tech', -4000, { nanobot: 0.2, silicon: 2, aluminumIngot: 1 }, { dysonPanel: 0.05 }, { nanobot: 500, fusionCore: 15 });
  add('shipyard', 'Orbital Shipyard', '🛰️', 7, 'tech', -6000, { hull: 0.2, rocket: 0.02, aiCore: 0.01 }, { starshipPart: 0.005 }, { warpCoil: 10, rocket: 100 });

  // Reactors never throttle down, so there is always waste to recycle.
  B.genNuclear.always = true;

  // Derived values: inputs cost ×1.5, shared over the outputs (first producer wins).
  for (const b of Object.values(B)) {
    const ins = Object.entries(b.inputs);
    for (const [out, q] of Object.entries(b.outputs)) {
      if (!RES[out].value) RES[out].value = Math.round((ins.reduce((s, [r, n]) => s + RES[r].value * n, 0) * 1.5 / q) * 10) / 10;
    }
  }

  // What it takes to reach each next era.
  const ADVANCE = [
    { ironPlate: 100, wire: 100, frame: 20 },
    { steelBeam: 80, motor: 30, concrete: 300 },
    { plastic: 500, rubber: 400, heavyMotor: 50 },
    { computer: 60, robot: 20, battery: 200 },
    { hull: 150, turbine: 60, rocket: 15 },
    { reactorCore: 30, plutonium: 100 },
    { aiCore: 80, nanobot: 300, quantumChip: 150 }
  ];

  // Final project: five deliveries, then the Ark launches.
  const PROJECT = [
    { name: 'Keel', cost: { hull: 2000, titaniumIngot: 5000 } },
    { name: 'Power Plant', cost: { fusionCore: 60, superconductor: 1500 } },
    { name: 'Collectors', cost: { dysonPanel: 500, nanobot: 3000 } },
    { name: 'Warp Drive', cost: { warpCoil: 100, antimatter: 100 } },
    { name: 'Crew Decks', cost: { starshipPart: 60, aiCore: 500 } }
  ];

  // Permanent upgrades bought with credits.
  const UP = {
    depot: { name: 'Depot Expansion', icon: '📦', desc: 'Doubles all storage (x4 from level 7).', max: 14, base: 300, mult: 4 },
    mine: { name: 'Diamond Drill Heads', icon: '⛏️', desc: 'Extraction 25% faster.', max: 12, base: 800, mult: 5, cat: 'mine', step: 0.25 },
    smelt: { name: 'Hotter Furnaces', icon: '🔥', desc: 'Smelting 25% faster.', max: 12, base: 1000, mult: 5, cat: 'smelt', step: 0.25 },
    craft: { name: 'Better Jigs', icon: '🔧', desc: 'Assembly 25% faster.', max: 12, base: 1200, mult: 5, cat: 'craft', step: 0.25 },
    tech: { name: 'Clean Rooms', icon: '📡', desc: 'High-Tech 25% faster.', max: 10, base: 40000, mult: 5, cat: 'tech', step: 0.25 },
    power: { name: 'Grid Tuning', icon: '⚡', desc: 'Generators +25% output.', max: 10, base: 1500, mult: 6, cat: 'power', step: 0.25 },
    price: { name: 'Trade Licence', icon: '🤝', desc: 'Everything sells for 15% more.', max: 12, base: 2000, mult: 5, step: 0.15 },
    hand: { name: 'Power Gloves', icon: '🧤', desc: 'Hand gathering gives double.', max: 8, base: 200, mult: 6 }
  };

  // Rare orders pay the normal price plus one of these.
  const BOOSTS = {
    speed: { name: 'Overdrive', icon: '🚀', desc: 'all machines 50% faster for 10 minutes', seconds: 600, mult: 1.5 },
    market: { name: 'Hot Market', icon: '📈', desc: 'everything sells for double for 10 minutes', seconds: 600, mult: 2 },
    crate: { name: 'Supply Crate', icon: '🎁', desc: '10% of what the current goal needs', share: 0.1 }
  };

  // Picked when the Ark launches. A founder's gift is permanent and stacks; a world lasts one run.
  // Multipliers: mine, smelt, craft, tech = speed; power = generator output; price, contract = pay; cap = storage.
  const PERKS = {
    drills: { name: 'Miners’ Guild', icon: '⛏️', desc: 'Extraction +50%', mods: { mine: 1.5 } },
    forges: { name: 'Master Smiths', icon: '🔥', desc: 'Smelting and Assembly +30%', mods: { smelt: 1.3, craft: 1.3 } },
    labs: { name: 'Science Corps', icon: '📡', desc: 'High-Tech +40%', mods: { tech: 1.4 } },
    grid: { name: 'Grid Engineers', icon: '⚡', desc: 'Generators +75%', mods: { power: 1.75 } },
    traders: { name: 'Trade Guild', icon: '🤝', desc: 'Everything sells for 40% more', mods: { price: 1.4 } },
    depots: { name: 'Quartermasters', icon: '📦', desc: 'Double storage', mods: { cap: 2 } }
  };
  const WORLDS = {
    home: { name: 'Green World', icon: '🌍', desc: 'Nothing unusual.', mods: {} },
    veins: { name: 'Rich Veins', icon: '⛰️', desc: 'Extraction ×2, but goods sell for 30% less.', mods: { mine: 2, price: 0.7 } },
    storm: { name: 'Storm World', icon: '🌪️', desc: 'Wind Turbines ×5, other generators 25% weaker.', mods: { wind: 5, power: 0.75 } },
    hub: { name: 'Trade Hub', icon: '🏙️', desc: 'Contracts pay double, but machines are 10% slower.', mods: { contract: 2, mine: 0.9, smelt: 0.9, craft: 0.9, tech: 0.9 } },
    volcano: { name: 'Volcano World', icon: '🌋', desc: 'Smelting +80%, but storage is halved.', mods: { smelt: 1.8, cap: 0.5 } },
    lowgrav: { name: 'Low Gravity', icon: '🪐', desc: 'Assembly and High-Tech +25%, Extraction 20% slower.', mods: { craft: 1.25, tech: 1.25, mine: 0.8 } }
  };

  // test(s, x): s = the factory, x = { machines, kinds, life }
  const ACHIEVEMENTS = [
    { id: 'plate', icon: '🔲', name: 'First Press', desc: 'Build a Plate Press', test: s => s.b.constPlate.n > 0 },
    { id: 'm25', icon: '🏗️', name: 'Workshop', desc: 'Own 25 machines', test: (s, x) => x.machines >= 25 },
    { id: 'm100', icon: '🏭', name: 'Factory Floor', desc: 'Own 100 machines', test: (s, x) => x.machines >= 100 },
    { id: 'm300', icon: '🌆', name: 'Industrial City', desc: 'Own 300 machines', test: (s, x) => x.machines >= 300 },
    { id: 'm600', icon: '🌐', name: 'World Factory', desc: 'Own 600 machines', test: (s, x) => x.machines >= 600 },
    { id: 'ten', icon: '⏫', name: 'Up to Speed', desc: 'Own 10 of one machine', test: s => Object.values(s.b).some(b => b.n >= 10) },
    { id: 'fifty', icon: '⏩', name: 'Mass Production', desc: 'Own 50 of one machine', test: s => Object.values(s.b).some(b => b.n >= 50) },
    { id: 'kinds', icon: '🧰', name: 'One of Everything', desc: 'Own every kind of machine', test: (s, x) => x.kinds >= Object.keys(B).length },
    ...ERAS.slice(1).map((era, i) => ({ id: 'era' + (i + 1), icon: era.icon, name: era.name, desc: `Reach the ${era.name} era`, test: s => s.era >= i + 1 })),
    { id: 'c1', icon: '📜', name: 'Signed and Delivered', desc: 'Deliver a contract', test: (s, x) => x.life.contracts >= 1 },
    { id: 'c25', icon: '🚚', name: 'Reliable Supplier', desc: 'Deliver 25 contracts', test: (s, x) => x.life.contracts >= 25 },
    { id: 'c100', icon: '🏅', name: 'Household Name', desc: 'Deliver 100 contracts', test: (s, x) => x.life.contracts >= 100 },
    { id: 'rare', icon: '💫', name: 'Special Delivery', desc: 'Deliver a rare order', test: (s, x) => x.life.rare >= 1 },
    { id: 'e1m', icon: '💰', name: 'Millionaire', desc: 'Earn 1M in total', test: (s, x) => x.life.earned >= 1e6 },
    { id: 'e1b', icon: '🏦', name: 'Billionaire', desc: 'Earn 1B in total', test: (s, x) => x.life.earned >= 1e9 },
    { id: 'ark', icon: '🛰️', name: 'Laying the Keel', desc: 'Deliver the first Ark phase', test: s => s.project >= 1 },
    { id: 'launch', icon: '🚀', name: 'Liftoff', desc: 'Launch the Ark', test: (s, x) => s.launched || x.life.launches >= 1 },
    { id: 'launch3', icon: '🌌', name: 'Interstellar', desc: 'Launch the Ark 3 times', test: (s, x) => x.life.launches >= 3 }
  ];

  const DATA = { ERAS, RES, CATS, B, ADVANCE, PROJECT, UP, BOOSTS, PERKS, WORLDS, ACHIEVEMENTS };
  if (typeof module !== 'undefined') module.exports = DATA;
  else root.DATA = DATA;
})(this);
