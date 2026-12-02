
// ======================================
// AUDIO SETTINGS
// ======================================

let audioContext;

let soundEnabled = true;
let musicEnabled = true;

const SOUND_VOLUME = 0.12;
const MUSIC_VOLUME = 0.2;


// ======================================
// SOUND EFFECT ENGINE
// ======================================

async function playNotes(notes) {

    if (!soundEnabled) {
        return;
    }

    try {

        if (!audioContext) {

            audioContext = new (
                window.AudioContext ||
                window.webkitAudioContext
            )();

        }

        if (audioContext.state === "suspended") {
            await audioContext.resume();
        }

        let startTime = audioContext.currentTime;

        notes.forEach(([frequency, duration]) => {

            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();

            oscillator.type = "triangle";

            oscillator.frequency.setValueAtTime(
                frequency,
                startTime
            );

            gain.gain.setValueAtTime(
                SOUND_VOLUME,
                startTime
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                startTime + duration
            );

            oscillator.connect(gain);
            gain.connect(audioContext.destination);

            oscillator.start(startTime);
            oscillator.stop(startTime + duration);

            startTime += duration;

        });

    }
    catch (error) {

        console.warn("Sound playback failed:", error);

    }

}


// ======================================
// SOUND EFFECT DEFINITIONS
// ======================================

const soundEffects = {

    // Simple confirmation
    copper: [
        [523, 0.15]
    ],

    // Two-note confirmation
    iron: [
        [523, 0.1],
        [659, 0.15]
    ],

    // Three-note reward
    gold: [
        [523, 0.1],
        [659, 0.1],
        [784, 0.2]
    ],

    // Higher-pitched reward
    iridium: [
        [659, 0.1],
        [784, 0.1],
        [988, 0.1],
        [1319, 0.25]
    ],

    // Special Stardellion fanfare
    stardellion: [
        [523, 0.1],
        [659, 0.1],
        [784, 0.1],
        [1047, 0.15],
        [1319, 0.15],
        [1568, 0.4]
    ],

    // Incorrect answer
    incorrect: [
        [330, 0.15],
        [220, 0.25]
    ],

    // Next question
    next: [
        [440, 0.08],
        [523, 0.08]
    ],

    // Game complete
    complete: [
        [523, 0.15],
        [659, 0.15],
        [784, 0.15],
        [1047, 0.4]
    ]

};


// ======================================
// PLAY SOUND EFFECT
// ======================================

function playSound(name) {

    if (!soundEnabled) {
        return;
    }

    const notes = soundEffects[name];

    if (notes) {
        playNotes(notes);
    }

}


// ======================================
// BACKGROUND MUSIC
// ======================================

const backgroundMusic =
    document.getElementById("background-music");

const musicToggle =
    document.getElementById("music-toggle");


// Configure background music
backgroundMusic.volume = MUSIC_VOLUME;
backgroundMusic.loop = true;


// ======================================
// START BACKGROUND MUSIC
// ======================================

function startMusic() {

    if (!musicEnabled) {
        return;
    }

    if (backgroundMusic.paused) {

        backgroundMusic.play().catch(error => {

            console.warn(
                "Background music playback failed:",
                error
            );

        });

    }

}


// ======================================
// STOP BACKGROUND MUSIC
// ======================================

function stopMusic() {

    backgroundMusic.pause();

}


// ======================================
// MUSIC TOGGLE
// ======================================

musicToggle.addEventListener("click", function() {

    musicEnabled = !musicEnabled;

    if (musicEnabled) {

        musicToggle.textContent = "Music: On";

        startMusic();

    }
    else {

        musicToggle.textContent = "Music: Off";

        stopMusic();

    }

});


// ======================================
// START MUSIC WHEN GAME BEGINS
// ======================================

document.getElementById("start-game")
    .addEventListener("click", startMusic);


// ======================================
// CONTINUE MUSIC WHEN PLAYING AGAIN
// ======================================

document.getElementById("play-again")
    .addEventListener("click", startMusic);


// ======================================
// AUDIO ERROR HANDLING
// ======================================

backgroundMusic.addEventListener("error", function() {

    console.error(
        "Could not load background music. " +
        "Check that audio/overture.mp3 exists."
    );

});
