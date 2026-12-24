import { G } from './state.js';
import * as E from './engine.js';
import * as UI from './ui.js';
import { playSound } from './audio.js';

// 1. Connect the engine to the page
Object.assign(E.hooks, {
    update: UI.updateUI,
    notify: UI.showNotification,
    achievement: UI.showAchievement,
    choice: UI.showChoice,
    choiceClosed: UI.closeChoice,
    celebrate: UI.celebrate,
    sound: playSound,
    resetUI: UI.resetUIState
});

// 2. Functions used by onclick="" attributes in the HTML
Object.assign(window, {
    manualGather: (event) => UI.showClickGain(event, E.manualGather()),
    recruitVillager: () => E.recruitVillager(),
    setAutoRecruit: E.setAutoRecruit,
    setAutoAssign: E.setAutoAssign,
    toggleResources: UI.toggleResources,
    adjustJob: E.adjustJob,
    buildSelected: UI.buildSelected,
    setBuyAmount: UI.setBuyAmount,
    purchaseTech: E.purchaseTech,
    buyLegacy: E.buyLegacy,
    switchTab: UI.switchTab,
    toggleMute: UI.toggleMute,
    openExport: UI.openExport,
    openImport: UI.openImport,
    confirmPrestige() {
        if (!E.canPrestige()) {
            alert("You must reach Era 3 (Renaissance) to prestige!");
            return;
        }
        const gain = E.getLegacyGain();
        const next = (G.prestigeLevel + 1) * 5;
        if (confirm(`Prestige and start over?\n\nYou will earn ${gain} Legacy points to spend on permanent upgrades,\nand your prestige bonus grows to +${next}% production.\n\nYour current run will reset.`)) {
            E.doPrestige();
            UI.switchTab('legacy');
        }
    },
    confirmReset() {
        if (confirm("Are you sure? This will delete ALL your progress including prestige and Legacy upgrades!")) {
            E.wipeSave(); // also stops the autosave from writing the old game back
            location.reload();
        }
    }
});

// 3. Start the game
function init() {
    E.resetGameState();
    UI.generateAllUI();
    UI.initTooltips();
    E.loadGame();

    setInterval(E.tick, 200);         // main loop (it measures real elapsed time)
    setInterval(E.saveGame, 30000);   // autosave every 30 seconds...
    // ...and whenever the player leaves or hides the page, so nothing is lost
    document.addEventListener('visibilitychange', () => { if (document.hidden) E.saveGame(); });
    window.addEventListener('pagehide', E.saveGame);

    UI.updateUI();
}

init();
