
// ======================================
// GAME SETTINGS
// ======================================

const QUESTIONS_PER_GAME = 10;
const TIME_PER_QUESTION = 30;
const TIMEOUT_DELAY = 2000;


// ======================================
// RARITY TIERS
// ======================================

const rarityTiers = {
    1: {
        name: "Copper",
        points: 10,
        className: "copper"
    },
    2: {
        name: "Iron",
        points: 25,
        className: "iron"
    },
    3: {
        name: "Gold",
        points: 50,
        className: "gold"
    },
    4: {
        name: "Iridium",
        points: 100,
        className: "iridium"
    }
};

const stardellionTier = {
    name: "Stardellion",
    points: 250,
    className: "stardellion"
};


// ======================================
// GAME STATE
// ======================================

let questions = [];
let gameQuestions = [];
let currentQuestion = null;

let questionIndex = 0;
let score = 0;
let answered = false;

let results = [];
let incorrectGuesses = [];

let timeRemaining = TIME_PER_QUESTION;
let timerInterval = null;
let autoAdvanceTimeout = null;
let deadline = 0;


// ======================================
// HTML ELEMENTS
// ======================================

const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const resultsScreen = document.getElementById("results-screen");

const startButton = document.getElementById("start-game");
const playAgainButton = document.getElementById("play-again");

const questionElement = document.getElementById("question");
const questionCounter = document.getElementById("question-counter");

const form = document.getElementById("answer-form");
const answerInput = document.getElementById("answer");
const submitButton = document.getElementById("submit-answer");

const feedback = document.getElementById("feedback");
const scoreElement = document.getElementById("score");
const guessesList = document.getElementById("guesses");

const nextButton = document.getElementById("next-question");

const progressBar = document.getElementById("progress-bar");

const timerElement = document.getElementById("timer");
const timerValue = document.getElementById("timer-value");
const timerBar = document.getElementById("timer-bar");

const finalScore = document.getElementById("final-score");
const resultSummary = document.getElementById("result-summary");
const resultsList = document.getElementById("results-list");
const rarityBreakdown = document.getElementById("rarity-breakdown");

const soundToggle = document.getElementById("sound-toggle");


// ======================================
// SOUND EFFECTS
// ======================================

function playGameSound(name) {
    try {
        if (typeof playSound === "function") {
            playSound(name);
        }
    }
    catch (error) {
        console.warn("Sound playback failed:", error);
    }
}


// ======================================
// LOAD QUESTIONS
// ======================================

async function loadQuestions() {

    try {

        const response = await fetch("questions.json");

        if (!response.ok) {
            throw new Error("Could not load questions.json");
        }

        questions = await response.json();

        if (!Array.isArray(questions) || questions.length === 0) {
            throw new Error("Question database is empty");
        }

        startButton.disabled = false;
        startButton.textContent = "Start Game";

    }
    catch (error) {

        startButton.textContent = "Failed to load questions";
        console.error(error);

    }

}


// ======================================
// SHUFFLE QUESTIONS
// ======================================

function shuffle(array) {

    const shuffled = [...array];

    for (let i = shuffled.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] =
            [shuffled[j], shuffled[i]];

    }

    return shuffled;

}


// ======================================
// START GAME
// ======================================

function startGame() {

    stopTimer();
    clearTimeout(autoAdvanceTimeout);

    gameQuestions = shuffle(questions)
        .slice(0, QUESTIONS_PER_GAME);

    questionIndex = 0;
    score = 0;
    answered = false;
    results = [];

    scoreElement.textContent = score;

    startScreen.hidden = true;
    resultsScreen.hidden = true;
    gameScreen.hidden = false;

    playGameSound("next");

    displayQuestion();

    window.scrollTo(0, 0);

}


// ======================================
// DISPLAY QUESTION
// ======================================

function displayQuestion() {

    stopTimer();
    clearTimeout(autoAdvanceTimeout);

    currentQuestion = gameQuestions[questionIndex];

    answered = false;
    incorrectGuesses = [];

    questionElement.textContent = currentQuestion.question;

    questionCounter.textContent =
        `Question ${questionIndex + 1} of ${gameQuestions.length}`;

    feedback.textContent = "";
    feedback.className = "";

    guessesList.innerHTML = "";

    answerInput.value = "";
    answerInput.disabled = false;
    submitButton.disabled = false;

    nextButton.hidden = true;

    updateProgress();

    startTimer();

    answerInput.focus();

}


// ======================================
// PROGRESS BAR
// ======================================

function updateProgress() {

    const percentage =
        (results.length / gameQuestions.length) * 100;

    progressBar.style.width = `${percentage}%`;

}


// ======================================
// START COUNTDOWN
// ======================================

function startTimer() {

    stopTimer();

    timeRemaining = TIME_PER_QUESTION;

    deadline = performance.now() +
        TIME_PER_QUESTION * 1000;

    updateTimerDisplay();

    timerInterval = setInterval(function() {

        timeRemaining = Math.max(
            0,
            (deadline - performance.now()) / 1000
        );

        updateTimerDisplay();

        if (timeRemaining <= 0) {
            handleTimeout();
        }

    }, 50);

}


// ======================================
// STOP COUNTDOWN
// ======================================

function stopTimer() {

    clearInterval(timerInterval);
    timerInterval = null;

}


// ======================================
// UPDATE TIMER DISPLAY
// ======================================

function updateTimerDisplay() {

    timerValue.textContent = Math.ceil(timeRemaining);

    const percentage =
        (timeRemaining / TIME_PER_QUESTION) * 100;

    timerBar.style.width = `${percentage}%`;

    timerElement.className = "";
    timerBar.className = "";

    if (timeRemaining <= 5) {

        timerElement.classList.add("danger");
        timerBar.classList.add("danger");

    }
    else if (timeRemaining <= 10) {

        timerElement.classList.add("warning");
        timerBar.classList.add("warning");

    }
    else {

        timerElement.classList.add("safe");
        timerBar.classList.add("safe");

    }

}


// ======================================
// HANDLE TIMEOUT
// ======================================

function handleTimeout() {

    if (answered) {
        return;
    }

    answered = true;

    stopTimer();

    timeRemaining = 0;
    updateTimerDisplay();

    answerInput.disabled = true;
    submitButton.disabled = true;

    showFeedback("Time's up! +0 points", "incorrect");

    playGameSound("incorrect");

    results.push({
        question: currentQuestion,
        guess: "Time ran out",
        correct: false,
        matchedAnswer: null,
        tier: null,
        points: 0,
        incorrectGuesses: [...incorrectGuesses],
        timeTaken: TIME_PER_QUESTION
    });

    updateProgress();

    showNextButton();

    // Automatically advance after two seconds
    autoAdvanceTimeout = setTimeout(function() {
        advanceQuestion();
    }, TIMEOUT_DELAY);

}


// ======================================
// NORMALISE ANSWERS
// ======================================

function normalise(text) {

    return text
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");

}


// ======================================
// FIND MATCHING ANSWER
// ======================================

function findAnswer(guess) {

    return currentQuestion.answers.find(answer => {

        const nameMatches =
            normalise(answer.name) === guess;

        const aliasMatches =
            (answer.aliases || []).some(alias => {
                return normalise(alias) === guess;
            });

        return nameMatches || aliasMatches;

    });

}


// ======================================
// DETERMINE RARITY
// ======================================

function getRarityTier(answer, question) {

    if (answer.name === question.stardellion) {
        return stardellionTier;
    }

    const rarity = Math.min(answer.rarity, 4);

    return rarityTiers[rarity] || rarityTiers[1];

}


// ======================================
// DISPLAY FEEDBACK
// ======================================

function showFeedback(message, className) {

    feedback.textContent = message;
    feedback.className = className;

}


// ======================================
// CREATE ANSWER CARD
// ======================================

function createAnswerCard(answer, tier) {

    const li = document.createElement("li");

    li.classList.add("answer-card", tier.className);

    const header = document.createElement("div");
    header.className = "answer-header";

    const rarityLabel = document.createElement("span");
    rarityLabel.className = "rarity-label";
    rarityLabel.textContent = tier.name;

    const pointsLabel = document.createElement("span");
    pointsLabel.className = "points-label";
    pointsLabel.textContent = `+${tier.points} pts`;

    header.appendChild(rarityLabel);
    header.appendChild(pointsLabel);

    const answerName = document.createElement("div");
    answerName.className = "answer-name";
    answerName.textContent = answer.name;

    li.appendChild(header);
    li.appendChild(answerName);

    return li;

}


// ======================================
// HANDLE ANSWER SUBMISSION
// ======================================

form.addEventListener("submit", function(event) {

    event.preventDefault();

    if (!currentQuestion || answered) {
        return;
    }

    // Check the deadline before accepting the answer
    timeRemaining = Math.max(
        0,
        (deadline - performance.now()) / 1000
    );

    if (timeRemaining <= 0) {
        handleTimeout();
        return;
    }

    const originalGuess = answerInput.value.trim();
    const guess = normalise(originalGuess);

    if (guess === "") {
        return;
    }

    const answer = findAnswer(guess);


    // INCORRECT ANSWER

    if (!answer) {

        incorrectGuesses.push(originalGuess);

        showFeedback(
            "Incorrect! Try again.",
            "incorrect"
        );

        playGameSound("incorrect");

        // Shake the input box
        answerInput.classList.remove("shake");

        void answerInput.offsetWidth;

        answerInput.classList.add("shake");

        answerInput.value = "";
        answerInput.focus();

        // Timer continues running
        return;

    }


    // CORRECT ANSWER

    answered = true;

    stopTimer();
    updateTimerDisplay();

    answerInput.disabled = true;
    submitButton.disabled = true;

    const tier = getRarityTier(
        answer,
        currentQuestion
    );

    const points = tier.points;

    score += points;
    scoreElement.textContent = score;

    guessesList.appendChild(
        createAnswerCard(answer, tier)
    );

    if (tier.className === "stardellion") {

        showFeedback(
            "✦ STARDELLION! ✦",
            "stardellion-feedback"
        );

    }
    else {

        showFeedback(
            `${tier.name}! +${points} points`,
            `${tier.className}-feedback`
        );

    }

    playGameSound(tier.className);


    // SAVE RESULT

    results.push({
        question: currentQuestion,
        guess: originalGuess,
        correct: true,
        matchedAnswer: answer.name,
        tier: tier,
        points: points,
        incorrectGuesses: [...incorrectGuesses],
        timeTaken: TIME_PER_QUESTION - timeRemaining
    });

    updateProgress();

    showNextButton();

});


// ======================================
// SHOW NEXT BUTTON
// ======================================

function showNextButton() {

    nextButton.hidden = false;

    nextButton.textContent =
        questionIndex === gameQuestions.length - 1
            ? "View Results"
            : "Next Question";

    nextButton.focus();

}


// ======================================
// ADVANCE QUESTION
// ======================================

function advanceQuestion() {

    if (!answered || gameScreen.hidden) {
        return;
    }

    clearTimeout(autoAdvanceTimeout);
    stopTimer();

    answered = false;

    questionIndex++;

    if (questionIndex >= gameQuestions.length) {

        endGame();

    }
    else {

        playGameSound("next");

        displayQuestion();

    }

}

nextButton.addEventListener("click", advanceQuestion);


// ======================================
// END GAME
// ======================================

function endGame() {

    stopTimer();
    clearTimeout(autoAdvanceTimeout);

    gameScreen.hidden = true;
    resultsScreen.hidden = false;

    finalScore.textContent = score;

    const correctCount = results.filter(result => {
        return result.correct;
    }).length;

    const stardellionCount = results.filter(result => {
        return result.tier?.className === "stardellion";
    }).length;

    resultSummary.textContent =
        `${correctCount}/${gameQuestions.length} correct` +
        ` | ${stardellionCount} Stardellions`;

    displayRarityBreakdown();
    displayResults();

    playGameSound("complete");

    window.scrollTo(0, 0);

}


// ======================================
// RARITY BREAKDOWN
// ======================================

function displayRarityBreakdown() {

    rarityBreakdown.innerHTML = "";

    const tiers = [
        ...Object.values(rarityTiers),
        stardellionTier
    ];

    tiers.forEach(tier => {

        const count = results.filter(result => {
            return result.tier?.className === tier.className;
        }).length;

        const tile = document.createElement("div");

        tile.classList.add(
            "rarity-stat",
            tier.className
        );

        const name = document.createElement("span");
        name.textContent = tier.name;

        const number = document.createElement("strong");
        number.textContent = count;

        tile.appendChild(name);
        tile.appendChild(number);

        rarityBreakdown.appendChild(tile);

    });

}


// ======================================
// DISPLAY RESULTS
// ======================================

function displayResults() {

    resultsList.innerHTML = "";

    results.forEach((result, index) => {

        const card = document.createElement("article");
        card.className = "result-card";


        // QUESTION

        const heading = document.createElement("h3");

        heading.textContent =
            `${index + 1}. ${result.question.question}`;

        card.appendChild(heading);


        // PLAYER ANSWER

        const playerAnswer = document.createElement("p");

        playerAnswer.textContent =
            `Your answer: ${result.guess} — +${result.points} pts`;

        playerAnswer.className = result.correct
            ? "correct-result"
            : "incorrect";

        card.appendChild(playerAnswer);


        // TIME TAKEN

        const timeTaken = document.createElement("p");
        timeTaken.className = "result-time";

        timeTaken.textContent =
            `Time taken: ${result.timeTaken.toFixed(1)}s`;

        card.appendChild(timeTaken);


        // INCORRECT ATTEMPTS

        if (result.incorrectGuesses.length > 0) {

            const attempts = document.createElement("p");
            attempts.className = "incorrect-attempts";

            attempts.textContent =
                "Incorrect guesses: " +
                result.incorrectGuesses.join(", ");

            card.appendChild(attempts);

        }


        // STARDELLION ANSWER

        const specialAnswer = document.createElement("p");
        specialAnswer.className = "special-answer";

        specialAnswer.textContent =
            `✦ Stardellion: ${result.question.stardellion}`;

        card.appendChild(specialAnswer);


        // EXPANDABLE ANSWER LIST

        const details = document.createElement("details");

        const summary = document.createElement("summary");

        summary.textContent =
            `All ${result.question.answers.length} valid answers`;

        details.appendChild(summary);

        const answerList = document.createElement("ul");
        answerList.className = "all-answers";


        // SORT BY RARITY

        const sortedAnswers = [...result.question.answers]
            .sort((a, b) => {

                const tierA = getRarityTier(a, result.question);
                const tierB = getRarityTier(b, result.question);

                return tierB.points - tierA.points;

            });


        // DISPLAY EVERY ANSWER

        sortedAnswers.forEach(answer => {

            const tier = getRarityTier(
                answer,
                result.question
            );

            const li = document.createElement("li");

            li.className = tier.className;

            const name = document.createElement("span");
            name.textContent = answer.name;

            const label = document.createElement("span");

            label.textContent =
                `${tier.name} · ${tier.points} pts`;

            li.appendChild(name);
            li.appendChild(label);

            if (answer.name === result.matchedAnswer) {

                li.classList.add("player-answer");

                name.textContent += " ✓";

            }

            answerList.appendChild(li);

        });

        details.appendChild(answerList);
        card.appendChild(details);

        resultsList.appendChild(card);

    });

}


// ======================================
// START AND RESTART BUTTONS
// ======================================

startButton.addEventListener("click", startGame);

playAgainButton.addEventListener("click", startGame);


// ======================================
// SOUND EFFECTS TOGGLE
// ======================================

if (typeof soundEnabled === "undefined") {

    soundToggle.hidden = true;

}
else {

    soundToggle.addEventListener("click", function() {

        soundEnabled = !soundEnabled;

        soundToggle.textContent =
            soundEnabled ? "Sound: On" : "Sound: Off";

        if (soundEnabled) {
            playGameSound("next");
        }

    });

}


// ======================================
// LOAD THE GAME
// ======================================

loadQuestions();
