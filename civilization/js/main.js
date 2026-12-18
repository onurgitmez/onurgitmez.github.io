import { 
    loadGame, 
    saveGame, 
    tick, 
    manualGather, 
    recruitVillager, 
    adjustJob, 
    buildStructure, 
    buildMax, 
    purchaseTech, 
    confirmPrestige, 
    wipeSave,
    recalcCaps
} from './engine.js';

import { 
    generateJobsUI, 
    generateBuildingsUI, 
    generateTechUI, 
    updateUI, 
    switchTab 
} from './ui.js';

// 1. Expose necessary functions to the global window object for HTML onclick attributes
window.manualGather = manualGather;
window.recruitVillager = recruitVillager;
window.adjustJob = adjustJob;
window.buildStructure = buildStructure;
window.buildMax = buildMax;
window.purchaseTech = purchaseTech;
window.confirmPrestige = confirmPrestige;
window.switchTab = switchTab;

// The reset function is small enough to just define right here
window.confirmReset = function() {
    if(confirm("Are you sure? This will delete ALL your progress including prestige!")) {
        wipeSave(); // also stops the autosave from writing the old game back
        location.reload();
    }
};

// 2. Initialize Game
function init() {
    // Build the interface
    generateJobsUI();
    generateBuildingsUI();
    generateTechUI();
    
    // Load saved data
    recalcCaps();
    loadGame(); 
    
    // Start game loops
    setInterval(tick, 200);        // Run the main game loop every 200ms (it measures real elapsed time)
    setInterval(saveGame, 30000);  // Save the game every 30 seconds
    // ...and whenever the player leaves or hides the page, so nothing is lost
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
    window.addEventListener('pagehide', saveGame);
    
    // Do one initial UI update
    updateUI();
    
    console.log("✅ Modular Game Initialized Successfully");
}

// Start everything up!
init();