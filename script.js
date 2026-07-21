// ================== PLAYLO EMOJI MEMORY MATCH ENGINE ==================

// Master pool of 50 unique, colorful emojis (supports up to 100 cards / 50 pairs)
const SYMBOLS_POOL = [
    "🍎","🍌","🍇","🍓","🍉","🍒","🥝","🍍","🥥","🍑",
    "🍋","🥭","🍐","🥕","🌽","🍅","🥔","🥑","🍆","🥦",
    "🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼","🐯","🦁",
    "🐮","🐷","🐸","🐵","🐔","🦄","🐢","🚗","🚕","✈️",
    "🚀","🛸","🚢","🏝️","🌋","💎","⭐","🔥","🌈","⚽"
];

// Difficulty Configurations (auto-adapts with square cells to keep width and height of cards equal while filling all vertical screen space)
const DIFFICULTY_CONFIG = {
    easy: { 
        portrait: { cols: 4, rows: 6 },  // 24 cards (12 pairs) - square cards filling vertical phone screen
        landscape: { cols: 6, rows: 4 }, // 24 cards (12 pairs)
        name: 'Easy' 
    },
    medium: { 
        portrait: { cols: 5, rows: 8 },  // 40 cards (20 pairs)
        landscape: { cols: 8, rows: 5 }, // 40 cards (20 pairs)
        name: 'Medium' 
    },
    hard: { 
        portrait: { cols: 6, rows: 10 }, // 60 cards (30 pairs)
        landscape: { cols: 10, rows: 6 },// 60 cards (30 pairs)
        name: 'Hard' 
    },
    ultimate: { 
        portrait: { cols: 6, rows: 12 }, // 72 cards (36 pairs)
        landscape: { cols: 12, rows: 6 },// 72 cards (36 pairs)
        name: 'Ultimate Arena' 
    }
};

// State Variables
let currentMode = 'single'; // 'single' or 'multi'
let currentDifficulty = 'easy'; // 'easy', 'medium', 'hard', 'ultimate'
let activeLayout = { cols: 4, rows: 5, pairs: 10 };

let deck = [];
let firstCard = null;
let secondCard = null;
let lockBoard = false;

// Single Player State
let moves = 0;
let matchedPairs = 0;
let currentStreak = 0;
let peekUsed = false;
let secondsElapsed = 0;
let timerInterval = null;
let gameStarted = false;

// Multiplayer State
let currentPlayer = 1;
let score1 = 0;
let score2 = 0;
let player1Name = "Player 1";
let player2Name = "Player 2";


// ================== PRE-GAME SETUP HANDLERS ==================

function selectMode(mode) {
    currentMode = mode;
    
    // Update active UI
    document.querySelectorAll('.mode-option').forEach(el => el.classList.remove('active'));
    document.querySelector(`.mode-option[data-mode="${mode}"]`).classList.add('active');

    const namesGroup = document.getElementById('playerNamesGroup');
    const mpRuleBadge = document.getElementById('multiplayerRuleBadge');
    const diffUltimate = document.getElementById('diffUltimate');

    if (mode === 'multi') {
        namesGroup.style.display = 'flex';
        mpRuleBadge.style.display = 'inline-flex';
        diffUltimate.style.display = 'flex';
        
        // As requested: "for multiplayer, always oppen the highest difficulty option to increase number of itsm"
        selectDifficulty('ultimate');
        if (window.playloAudio) window.playloAudio.playPop(650);
    } else {
        namesGroup.style.display = 'none';
        mpRuleBadge.style.display = 'none';
        diffUltimate.style.display = 'none';
        
        if (currentDifficulty === 'ultimate') {
            selectDifficulty('easy');
        }
        if (window.playloAudio) window.playloAudio.playPop(550);
    }
}

function selectDifficulty(diff) {
    currentDifficulty = diff;
    document.querySelectorAll('.diff-card').forEach(el => el.classList.remove('active'));
    
    const targetCard = document.querySelector(`.diff-card[data-diff="${diff}"]`);
    if (targetCard) targetCard.classList.add('active');
    
    if (window.playloAudio) window.playloAudio.playPop(600);
}

// Start button click from setup modal
document.addEventListener('DOMContentLoaded', () => {
    const startBtn = document.getElementById('startGameBtn');
    if (startBtn) {
        startBtn.addEventListener('click', launchGame);
    }

    const restartBtn = document.getElementById('restartBtn');
    if (restartBtn) {
        restartBtn.addEventListener('click', restartGame);
    }

    const playAgainBtn = document.getElementById('playAgainBtn');
    if (playAgainBtn) {
        playAgainBtn.addEventListener('click', () => {
            document.getElementById('victoryOverlay').style.display = 'none';
            restartGame();
        });
    }

    const changeSetupBtn = document.getElementById('changeSetupBtn');
    if (changeSetupBtn) {
        changeSetupBtn.addEventListener('click', () => {
            document.getElementById('victoryOverlay').style.display = 'none';
            showSetupModal();
        });
    }

    const changeModeBtn = document.getElementById('changeModeBtn');
    if (changeModeBtn) {
        changeModeBtn.addEventListener('click', showSetupModal);
    }

    const quickPeekBtn = document.getElementById('quickPeekBtn');
    if (quickPeekBtn) {
        quickPeekBtn.addEventListener('click', triggerQuickPeek);
    }
});

function triggerQuickPeek() {
    if (peekUsed || lockBoard) return;
    peekUsed = true;
    if (window.playloAudio) window.playloAudio.playPop(700);

    const peekBtn = document.getElementById('quickPeekBtn');
    if (peekBtn) {
        peekBtn.disabled = true;
        peekBtn.style.opacity = '0.5';
        peekBtn.textContent = '👁️ Used';
    }

    const allCards = document.querySelectorAll('.card');
    allCards.forEach(c => c.classList.add('flip'));
    lockBoard = true;

    setTimeout(() => {
        allCards.forEach(c => {
            if (!c.classList.contains('matched')) {
                c.classList.remove('flip');
            }
        });
        lockBoard = false;
    }, 1000);
}

function showSetupModal() {
    stopTimer();
    document.getElementById('setupView').style.display = 'flex';
    document.getElementById('gameplayView').style.display = 'none';
    if (window.playloAudio) window.playloAudio.playPop(500);
}

function launchGame() {
    // Read player names if in multi mode
    if (currentMode === 'multi') {
        const p1Input = document.getElementById('p1NameInput').value.trim();
        const p2Input = document.getElementById('p2NameInput').value.trim();
        player1Name = p1Input || "Player 1";
        player2Name = p2Input || "Player 2";
    }

    document.getElementById('setupView').style.display = 'none';
    document.getElementById('gameplayView').style.display = 'flex';

    if (window.playloAudio) window.playloAudio.playPop(750);
    initGame();
}


// ================== GAMEBOARD INITIALIZATION & LOGIC ==================

function initGame() {
    stopTimer();
    
    // Reset state
    firstCard = null;
    secondCard = null;
    lockBoard = false;
    moves = 0;
    matchedPairs = 0;
    secondsElapsed = 0;
    gameStarted = false;
    currentStreak = 0;
    peekUsed = false;

    const streakBadge = document.getElementById('streakBadge');
    if (streakBadge) streakBadge.style.display = 'none';
    const streakCount = document.getElementById('streakCount');
    if (streakCount) streakCount.textContent = '0';
    const tipBadge = document.getElementById('tipBadge');
    if (tipBadge) tipBadge.textContent = '💡 Tip: Memorize corner emojis first!';
    
    const peekBtn = document.getElementById('quickPeekBtn');
    if (peekBtn) {
        peekBtn.disabled = false;
        peekBtn.style.opacity = '1';
        peekBtn.textContent = '👁️ Peek (1)';
    }

    // Reset Multiplayer state
    currentPlayer = 1;
    score1 = 0;
    score2 = 0;

    const config = DIFFICULTY_CONFIG[currentDifficulty];
    const isPortrait = window.innerHeight > window.innerWidth;
    activeLayout = isPortrait ? config.portrait : config.landscape;
    activeLayout.pairs = (activeLayout.cols * activeLayout.rows) / 2;
    
    const pairsLeftCount = document.getElementById('pairsLeftCount');
    if (pairsLeftCount) pairsLeftCount.textContent = activeLayout.pairs;
    
    // Prepare HUD
    const singleHud = document.getElementById('singleHud');
    const multiHud = document.getElementById('multiHud');

    if (currentMode === 'single') {
        singleHud.style.display = 'flex';
        multiHud.style.display = 'none';
        document.getElementById('timerText').textContent = "00:00";
        document.getElementById('movesText').textContent = "0";
        document.getElementById('starsMeter').textContent = "⭐⭐⭐";
    } else {
        singleHud.style.display = 'none';
        multiHud.style.display = 'flex';
        
        document.getElementById('p1Display').textContent = player1Name;
        document.getElementById('p2Display').textContent = player2Name;
        document.getElementById('score1').textContent = "0";
        document.getElementById('score2').textContent = "0";
        
        updateTurnDisplay();
    }

    // Build & Shuffle Deck
    const chosenSymbols = SYMBOLS_POOL.slice(0, activeLayout.pairs);
    deck = [...chosenSymbols, ...chosenSymbols];
    shuffle(deck);

    // Render Board
    const board = document.getElementById('gameBoard');
    board.className = `game-board grid-${currentDifficulty}`;
    board.style.setProperty('--cols', activeLayout.cols);
    board.style.setProperty('--rows', activeLayout.rows);
    board.innerHTML = '';

    deck.forEach((symbol, index) => {
        const cardEl = document.createElement('div');
        cardEl.className = 'card';
        cardEl.dataset.symbol = symbol;
        cardEl.dataset.index = index;

        cardEl.innerHTML = `
            <div class="front">?</div>
            <div class="back">${symbol}</div>
        `;

        cardEl.addEventListener('click', flipCard);
        cardEl.addEventListener('dragstart', (e) => e.preventDefault());
        
        board.appendChild(cardEl);
    });
}

function restartGame() {
    if (window.playloAudio) window.playloAudio.playPop(600);
    initGame();
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}


// ================== CARD FLIP & MATCHING ENGINE ==================

function flipCard() {
    if (lockBoard) return;
    if (this === firstCard) return;
    if (this.classList.contains('matched')) return;

    // Start timer on very first flip for Single Player
    if (!gameStarted && currentMode === 'single') {
        gameStarted = true;
        startTimer();
    }

    // Play tactile flip pop
    if (window.playloAudio) window.playloAudio.playPop(550);

    this.classList.add('flip');

    if (!firstCard) {
        firstCard = this;
        return;
    }

    secondCard = this;
    moves++;
    
    if (currentMode === 'single') {
        document.getElementById('movesText').textContent = moves;
        updateStarMeter();
    }

    checkMatch();
}

function checkMatch() {
    const isMatch = firstCard.dataset.symbol === secondCard.dataset.symbol;

    if (isMatch) {
        matchCards();
    } else {
        unflipCards();
    }
}

function matchCards() {
    firstCard.classList.add('matched');
    secondCard.classList.add('matched');

    if (window.playloAudio) window.playloAudio.playMatch();

    if (currentMode === 'multi') {
        if (currentPlayer === 1) {
            score1++;
            document.getElementById('score1').textContent = score1;
        } else {
            score2++;
            document.getElementById('score2').textContent = score2;
        }
    }

    matchedPairs++;
    currentStreak++;

    const streakBadge = document.getElementById('streakBadge');
    const streakCountEl = document.getElementById('streakCount');
    if (streakBadge && streakCountEl) {
        streakBadge.style.display = 'inline-flex';
        streakCountEl.textContent = currentStreak;
    }

    const remaining = activeLayout.pairs - matchedPairs;
    const pairsLeftCount = document.getElementById('pairsLeftCount');
    if (pairsLeftCount) pairsLeftCount.textContent = Math.max(0, remaining);

    const tipBadge = document.getElementById('tipBadge');
    if (tipBadge) {
        if (currentStreak >= 3) tipBadge.textContent = '🔥 ON FIRE! Triple match streak!';
        else if (currentStreak === 2) tipBadge.textContent = '⚡ Double Match! Keep going!';
        else tipBadge.textContent = '💡 Tip: Great memory recall!';
    }

    resetSelection();

    if (matchedPairs === activeLayout.pairs) {
        setTimeout(showWinner, 600);
    }
}

function unflipCards() {
    lockBoard = true;

    // Add wrong feedback class
    firstCard.classList.add('wrong');
    secondCard.classList.add('wrong');

    if (window.playloAudio) window.playloAudio.playMismatch();

    setTimeout(() => {
        firstCard.classList.remove('flip', 'wrong');
        secondCard.classList.remove('flip', 'wrong');

        currentStreak = 0;
        const streakBadge = document.getElementById('streakBadge');
        if (streakBadge) streakBadge.style.display = 'none';
        const tipBadge = document.getElementById('tipBadge');
        if (tipBadge) tipBadge.textContent = '💡 Tip: Remember those positions!';

        if (currentMode === 'multi') {
            switchPlayer();
        }

        resetSelection();
    }, 900);
}

function switchPlayer() {
    currentPlayer = currentPlayer === 1 ? 2 : 1;
    updateTurnDisplay();
}

function updateTurnDisplay() {
    const p1Card = document.getElementById('player1Card');
    const p2Card = document.getElementById('player2Card');
    const turnText = document.getElementById('turnText');

    if (currentPlayer === 1) {
        p1Card.classList.add('active');
        p2Card.classList.remove('active');
        turnText.textContent = `✨ ${player1Name}'s Turn`;
    } else {
        p2Card.classList.add('active');
        p1Card.classList.remove('active');
        turnText.textContent = `✨ ${player2Name}'s Turn`;
    }
}

function resetSelection() {
    firstCard = null;
    secondCard = null;
    lockBoard = false;
}


// ================== TIMER & STAR CALCULATIONS ==================

function startTimer() {
    stopTimer();
    timerInterval = setInterval(() => {
        secondsElapsed++;
        const mins = String(Math.floor(secondsElapsed / 60)).padStart(2, '0');
        const secs = String(secondsElapsed % 60).padStart(2, '0');
        document.getElementById('timerText').textContent = `${mins}:${secs}`;
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function calculateStars() {
    const targetMoves = activeLayout.pairs * 1.5;
    const targetTime = activeLayout.pairs * 4;

    if (moves <= targetMoves && secondsElapsed <= targetTime) return 3;
    if (moves <= targetMoves * 1.5 && secondsElapsed <= targetTime * 1.6) return 2;
    return 1;
}

function updateStarMeter() {
    const stars = calculateStars();
    document.getElementById('starsMeter').textContent = '⭐'.repeat(stars);
}


// ================== VICTORY & CONFETTI SYSTEM ==================

function showWinner() {
    stopTimer();
    if (window.playloAudio) window.playloAudio.playVictory();

    const titleEl = document.getElementById('victoryTitle');
    const subtitleEl = document.getElementById('victorySubtitle');
    const statsBox = document.getElementById('victoryStats');
    const emojiEl = document.getElementById('victoryEmoji');

    // Save & update statistics
    const stats = JSON.parse(localStorage.getItem('playlo_stats') || '{"gamesPlayed":0,"pairsMatched":0}');
    stats.gamesPlayed = (stats.gamesPlayed || 0) + 1;
    stats.pairsMatched = (stats.pairsMatched || 0) + matchedPairs;

    if (currentMode === 'single') {
        const stars = calculateStars();
        emojiEl.textContent = '🏆';
        titleEl.textContent = `Board Cleared!`;
        subtitleEl.textContent = `You completed ${DIFFICULTY_CONFIG[currentDifficulty].name}!`;

        const mins = String(Math.floor(secondsElapsed / 60)).padStart(2, '0');
        const secs = String(secondsElapsed % 60).padStart(2, '0');

        statsBox.innerHTML = `
            <div class="v-stat">
                <div class="v-label">Time</div>
                <div class="v-val">${mins}:${secs}</div>
            </div>
            <div class="v-stat">
                <div class="v-label">Moves</div>
                <div class="v-val">${moves}</div>
            </div>
            <div class="v-stat">
                <div class="v-label">Rating</div>
                <div class="v-val">${'⭐'.repeat(stars)}</div>
            </div>
        `;

        // Update personal bests in localStorage
        if (!stats[currentDifficulty]) stats[currentDifficulty] = {};
        const dStats = stats[currentDifficulty];
        
        dStats.wins = (dStats.wins || 0) + 1;
        if (!dStats.bestTime || secondsElapsed < dStats.bestTime) dStats.bestTime = secondsElapsed;
        if (!dStats.bestMoves || moves < dStats.bestMoves) dStats.bestMoves = moves;
        if (!dStats.bestStars || stars > dStats.bestStars) dStats.bestStars = stars;
        
        // Update home quick stat if easy
        if (currentDifficulty === 'easy') stats.bestTimeEasy = dStats.bestTime;

        // Unlock badges
        if (!stats.badges) stats.badges = {};
        stats.badges.first = true;
        if (secondsElapsed <= 45) stats.badges.speed = true;
        if (currentDifficulty === 'hard' && stars === 3) stats.badges.master = true;

    } else {
        // Multiplayer Winner
        if (!stats.multiplayer) stats.multiplayer = { p1Wins: 0, p2Wins: 0, draws: 0 };
        const mpStats = stats.multiplayer;

        if (score1 > score2) {
            emojiEl.textContent = '🎉';
            titleEl.textContent = `${player1Name} Wins!`;
            subtitleEl.textContent = `A decisive victory in the duel!`;
            mpStats.p1Wins++;
        } else if (score2 > score1) {
            emojiEl.textContent = '🎉';
            titleEl.textContent = `${player2Name} Wins!`;
            subtitleEl.textContent = `An impressive comeback triumph!`;
            mpStats.p2Wins++;
        } else {
            emojiEl.textContent = '🤝';
            titleEl.textContent = `It's a Draw!`;
            subtitleEl.textContent = `Perfectly balanced brains!`;
            mpStats.draws++;
        }

        statsBox.innerHTML = `
            <div class="v-stat">
                <div class="v-label">${player1Name}</div>
                <div class="v-val" style="color:#2563eb;">${score1} <small>pairs</small></div>
            </div>
            <div class="v-stat">
                <div class="v-label">Total Moves</div>
                <div class="v-val">${moves}</div>
            </div>
            <div class="v-stat">
                <div class="v-label">${player2Name}</div>
                <div class="v-val" style="color:#16a34a;">${score2} <small>pairs</small></div>
            </div>
        `;

        if (!stats.badges) stats.badges = {};
        stats.badges.first = true;
        if (currentDifficulty === 'ultimate') stats.badges.arena = true;
    }

    localStorage.setItem('playlo_stats', JSON.stringify(stats));

    // Show modal & run confetti
    document.getElementById('victoryOverlay').style.display = 'flex';
    launchConfetti();
}

function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#38bdf8', '#22c55e', '#facc15', '#fbbf24', '#f87171', '#a855f7'];
    const particles = [];

    for (let i = 0; i < 110; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            w: Math.random() * 10 + 6,
            h: Math.random() * 8 + 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            vx: (Math.random() - 0.5) * 4,
            vy: Math.random() * 4 + 3,
            angle: Math.random() * 360,
            spin: (Math.random() - 0.5) * 8
        });
    }

    let animationId;
    function render() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let active = false;

        particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.angle += p.spin;

            if (p.y < canvas.height) active = true;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.angle * Math.PI) / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        });

        if (active) {
            animationId = requestAnimationFrame(render);
        } else {
            cancelAnimationFrame(animationId);
        }
    }

    render();
}

// Keyboard shortcut: Press R to restart game from gameplay screen
document.addEventListener('keydown', (event) => {
    if ((event.key === 'r' || event.key === 'R') && document.getElementById('gameplayView').style.display === 'flex') {
        restartGame();
    }
});

// Auto-adjust grid columns and rows when rotating phone or resizing window so board always fills screen exactly
window.addEventListener('resize', () => {
    if (document.getElementById('gameplayView').style.display === 'flex') {
        const config = DIFFICULTY_CONFIG[currentDifficulty];
        const isPortrait = window.innerHeight > window.innerWidth;
        const layout = isPortrait ? config.portrait : config.landscape;
        
        const board = document.getElementById('gameBoard');
        if (board && layout.cols * layout.rows === activeLayout.cols * activeLayout.rows) {
            board.style.setProperty('--cols', layout.cols);
            board.style.setProperty('--rows', layout.rows);
            activeLayout = layout;
        }
    }
});