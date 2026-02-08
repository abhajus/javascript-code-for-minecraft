// Global variable to store cooldowns (NPC-specific cooldown with associated player name)
var cooldowns = {}; // {npcID: {playerName: cooldownTime}}
var cooldownTime = 9000; // Cooldown time in ticks (e.g., 9000 ticks = 7.5 minutes)
var gui

// Define bullet and clip relationships (unchanged)
var bulletsAndClips = {
    "mw:bullet9x18mm": "mw:makarovmag",
    "mw:bullet9x19mm": ["mw:apsmag_2", "mw:m17mag"],
    "mw:bullet45acp": "mw:m45a1mag_2",
    "mw:bullet763x25": "mw:m712mag_2",
    "mw:bullet357": null
};

// Define item names for display (unchanged)
var itemNames = {
    "mw:bullet9x18mm": "9x18mm Bullet",
    "mw:makarovmag": "Makarov Magazine",
    "mw:bullet9x19mm": "9x19mm Bullet",
    "mw:apsmag_2": "APS Magazine",
    "mw:bullet45acp": "45ACP Bullet",
    "mw:m45a1mag_2": "M45A1 Magazine",
    "mw:bullet763x25": "7.63x25mm Bullet",
    "mw:m712mag_2": "M712 Magazine",
    "mw:bullet357": "357 Bullet",
    "mw:m17mag": "M17 Mag"
};

// Handle interaction with the NPC (chest)
var cooldowns = {}; // Global cooldowns object

// The cooldown time in ticks (e.g., 9000 ticks = 7.5 minutes)
var cooldownTime = 9000; 

function interact(event) {
    var player = event.player;
    var npc = event.npc;
    var npcID = npc.getUUID(); // Unique identifier for the NPC (chest)
    var playerName = player.getName(); // Unique identifier for the player
    var world = npc.world;
    var currentTime = world.getTotalTime();

    // Get cooldown state for this player
    var playerData = player.getStoreddata().get("npcCooldown");

    if (playerData === "true") {
        var npcCooldown = cooldowns[npcID];

        // Check if cooldown is active
        if (npcCooldown && (currentTime - npcCooldown.time < cooldownTime)) {
            player.closeGui()
            event.setCanceled(true)
            // Calculate the time left on the cooldown
            var timeLeftTicks = cooldownTime - (currentTime - npcCooldown.time);
            var timeLeftSeconds = Math.floor(timeLeftTicks / 20); // Convert ticks to seconds
            var minutes = Math.floor(timeLeftSeconds / 60);
            var seconds = timeLeftSeconds % 60;

            // Inform the player that the NPC is on cooldown
            player.message("This chest is empty.. come back in " + minutes + " minutes and " + seconds + " seconds left.");
            //event.setCanceled(true);  // Block the interaction if still on cooldown
            return; // Exit the function early, blocking further interaction
        }
    }
    
    // Proceed with setting the cooldown for this NPC if no active cooldown
    cooldowns[npcID] = {
        time: currentTime + cooldownTime, // Set the cooldown end time
        playerName: playerName, // Store the player name associated with this cooldown
        isCooldownActive: false // Set the cooldown active flag to true immediately
    };

    // Reset player cooldown state to "false" after setting the cooldown
    player.getStoreddata().put("npcCooldown", "false");

    // Continue with your logic for interacting with the NPC (GUI, loot, etc.)
    // For example, creating the GUI
    gui = event.API.createCustomGui(1, 176, 222, false);
    // Add labels and textures for the GUI
    gui.addLabel(0, "ALL loot after being closed down", -10, 15, 200, 16, 11141120);
    gui.addLabel(10, "CAUTION! - chest resets", 20, 5, 160, 16, 11141120);
    gui.addLabel(11, "Ammo Chest", 14, 32, 160, 16);
    gui.addLabel(12, "Your Loot", 8, 100, 160, 16);

    // Add background textures for the GUI
    gui.addTexturedRect(1, "minecraft:textures/gui/container/generic_54.png", 0, 29, 176, 17, 0, 0); // Header
    gui.addTexturedRect(2, "minecraft:textures/gui/container/generic_54.png", 0, 45, 176, 54, 0, 17); // Loot area
    gui.addTexturedRect(3, "minecraft:textures/gui/container/generic_54.png", 0, 100, 176, 111, 0, 126); // Player inventory

    // Add loot slots and populate them
    var lootSlots = [];
    var slotX = 8;
    var slotY = 20;
    var slotSpacing = 18;
    for (var i = 0; i < 27; i++) {
        if (i % 9 == 0 && i != 0) {
            slotX = 8;
            slotY += slotSpacing;
        }
        var slot = gui.addItemSlot(slotX, slotY);
        lootSlots.push(slot);
        slotX += slotSpacing;
    }

    // Continue with your item generation logic (random loot)
    var totalItems = getRandomItemCount();
    var filledSlots = [];
    while (filledSlots.length < totalItems) {
        var randomSlot = Math.floor(Math.random() * 27);
        if (filledSlots.indexOf(randomSlot) === -1) {
            filledSlots.push(randomSlot);
        }
    }

    // Fill the loot slots with random items
    for (var i = 0; i < filledSlots.length; i++) {
        var itemToAdd = getRandomBulletOrClip();
        var stackSize = getRandomStackSize(itemToAdd);
        var itemStack = event.npc.world.createItem(itemToAdd, 0, stackSize);
        lootSlots[filledSlots[i]].setStack(itemStack);
    }
    gui.showPlayerInventory(8, 86);
    player.showCustomGui(gui);
   
    // Play sound effects
    event.npc.world.playSoundAt(event.npc.getPos(), 'minecraft:block.chest.open', 0.5, 1);
    event.npc.world.playSoundAt(event.npc.getPos(), 'minecraft:entity.player.levelup', 0.2, 1);
}


function getRandomBulletOrClip() {
    // Get all bullet types from the bulletsAndClips object
    var bulletTypes = Object.keys(bulletsAndClips);

    // Randomly select a bullet type
    var randomBulletType = bulletTypes[Math.floor(Math.random() * bulletTypes.length)];

    // Determine if we should add a clip (40% chance)
    if (Math.random() < 0.4) {
        var clip = bulletsAndClips[randomBulletType];

        // If the clip is an array, randomly select one of the clips
        if (Array.isArray(clip)) {
            return clip[Math.floor(Math.random() * clip.length)];
        } else if (clip) { // If it's a single clip, return it
            return clip;
        }
    }

    // If no clip is added, return the bullet
    return randomBulletType;
}

function getRandomItemCount() {
    // Generate a random number between 1 and 8, with a weighted distribution
    var rand = Math.random();

    if (rand < 0.1) { // 10% chance for 1-4 items (rare)
        return Math.floor(Math.random() * 4) + 1;
    } else if (rand < 0.4) { // 30% chance for 5 items
        return 5;
    } else if (rand < 0.7) { // 30% chance for 6 items
        return 6;
    } else if (rand < 0.9) { // 20% chance for 7 items
        return 7;
    } else { // 10% chance for 8 items
        return 8;
    }
}

function getRandomStackSize(itemType) {
    // Check if the item is a clip
    var isClip = false;
    for (var key in bulletsAndClips) {
        var clip = bulletsAndClips[key];
        if (Array.isArray(clip)) {
            // Manually check if the itemType exists in the array
            for (var i = 0; i < clip.length; i++) {
                if (clip[i] === itemType) {
                    isClip = true;
                    break;
                }
            }
        } else if (clip === itemType) {
            isClip = true;
            break;
        }
        if (isClip) break; // Exit the loop early if the item is found
    }

    if (isClip) {
        // Adjust stack size for clips
        var rand = Math.random();

        if (rand < 0.6) { // 60% chance for 1 clip
            return 1;
        } else if (rand < 0.9) { // 30% chance for 2 clips
            return 2;
        } else { // 10% chance for 3 clips (very rare)
            return 3;
        }
    } else {
        // Adjust stack size for bullets
        var rand = Math.random();

        if (rand < 0.5) { // 50% chance for 1-3 bullets
            return Math.floor(Math.random() * 3) + 1;
        } else if (rand < 0.8) { // 30% chance for 4-6 bullets
            return Math.floor(Math.random() * 3) + 4;
        } else if (rand < 0.95) { // 15% chance for 7-9 bullets
            return Math.floor(Math.random() * 3) + 7;
        } else { // 5% chance for 10 bullets
            return 10;
        }
    }
}

function tick(event) {
    var world = event.npc.world;
    var currentTime = world.getTotalTime();
    
    // Iterate over each NPC and its associated cooldown
    for (var npcID in cooldowns) {
        var npcCooldown = cooldowns[npcID];
        var player = event.npc.getWorld().getPlayer(npcCooldown.playerName);
        
        // If player is found, check if the custom GUI is open
        if (player) {
            // If the player has the custom GUI open, continue increasing cooldown time
            if (player.getCustomGui()) {
                // Only increase the cooldown time if GUI is open
                npcCooldown.time = currentTime + cooldownTime; // Keep the cooldown active
            }
        }
    }
}











