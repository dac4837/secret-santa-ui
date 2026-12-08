const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load the santa-config.json file
const configPath = path.join(__dirname, 'santa-config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// Base URL used when printing each person's link. Override with SANTA_SITE_URL.
const siteUrl = (process.env.SANTA_SITE_URL || 'https://<site>').replace(/\/+$/, '');

// Function to shuffle an array
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// Function to randomize the santaTo assignments with backtracking
function randomizeSanta(config) {
    const ids = config.map(entry => entry.id);
    shuffle(ids); // Shuffle the IDs to ensure randomness

    function assignSanta(index, assignments, usedIds) {
        if (index === config.length) {
            return true; // All assignments are complete
        }

        const entry = config[index];
        const availableIds = ids.filter(id =>
            id !== entry.id &&
            !entry.excludes.includes(id) &&
            !usedIds.has(id)
        );

        for (const id of availableIds) {
            assignments[entry.id] = id;
            usedIds.add(id);

            if (assignSanta(index + 1, assignments, usedIds)) {
                return true; // Successful assignment
            }

            // Backtrack
            delete assignments[entry.id];
            usedIds.delete(id);
        }

        return false; // No valid assignment found
    }

    const assignments = {};
    const usedIds = new Set();

    if (!assignSanta(0, assignments, usedIds)) {
        throw new Error('No valid santaTo assignments possible');
    }

    // Update the config with new santaTo values and a fresh random URL token per person
    config.forEach(entry => {
        entry.santaTo = assignments[entry.id];
        entry.token = crypto.randomBytes(16).toString('base64url');
    });

    return config;
}

// Randomize and save the updated config
try {
    const updatedConfig = randomizeSanta(config);
    fs.writeFileSync(configPath, JSON.stringify(updatedConfig, null, 4), 'utf8');
    console.log('Santa assignments have been randomized successfully!');
    console.log('Send each person their link:');
    updatedConfig.forEach(entry => {
        console.log(`${entry.name}: ${siteUrl}/santa/${entry.token}`);
    });
} catch (error) {
    console.error('Error randomizing santa assignments:', error.message);
}