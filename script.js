// ========= PART 1/4 =========

// 50 matching pairs (100 cards)
const symbols = [
"🍎","🍌","🍇","🍓","🍉","🍒","🥝","🍍","🥥","🍑",
"🍋","🥭","🍐","🥕","🌽","🍅","🥔","🥑","🍆","🥦",
"🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼","🐨","🐯",
"🦁","🐮","🐷","🐸","🐵","🐔","🐧","🐦","🦄","🐢",
"🚗","🚕","🚙","🚌","🚓","🚑","🚒","🚜","🚲","✈️"
];

let deck = [...symbols, ...symbols];

let firstCard = null;
let secondCard = null;
let lockBoard = false;

let currentPlayer = 1;
let score1 = 0;
let score2 = 0;
let moves = 0;
let matchedPairs = 0;

const board = document.getElementById("gameBoard");
const cards = document.querySelectorAll(".card");

const score1Text = document.getElementById("score1");
const score2Text = document.getElementById("score2");
const movesText = document.getElementById("moves");
const turnText = document.getElementById("turn");

const player1 = document.getElementById("player1");
const player2 = document.getElementById("player2");

function shuffle(array){

    for(let i=array.length-1;i>0;i--){

        let j=Math.floor(Math.random()*(i+1));

        [array[i],array[j]]=[array[j],array[i]];

    }

}

shuffle(deck);

cards.forEach((card,index)=>{

    card.dataset.symbol=deck[index];

    card.querySelector(".back").textContent=deck[index];

    card.addEventListener("click",flipCard);

});

function flipCard(){

    if(lockBoard) return;

    if(this===firstCard) return;

    if(this.classList.contains("matched")) return;

    this.classList.add("flip");

    if(firstCard===null){

        firstCard=this;

        return;

    }

    secondCard=this;

    moves++;

    movesText.textContent=moves;

    checkMatch();

}

function checkMatch(){

    if(firstCard.dataset.symbol===secondCard.dataset.symbol){

        matchCards();

    }else{

        unflipCards();

    }

}// ========= PART 2/4 =========

function matchCards(){

    firstCard.classList.add("matched");
    secondCard.classList.add("matched");

    if(currentPlayer===1){

        score1++;
        score1Text.textContent=score1;

    }else{

        score2++;
        score2Text.textContent=score2;

    }

    matchedPairs++;

    resetSelection();

    if(matchedPairs===50){

        setTimeout(showWinner,500);

    }

}

function unflipCards(){

    lockBoard=true;

    setTimeout(()=>{

        firstCard.classList.remove("flip");
        secondCard.classList.remove("flip");

        switchPlayer();

        resetSelection();

    },1000);

}

function switchPlayer(){

    if(currentPlayer===1){

        currentPlayer=2;

        player1.classList.remove("active");
        player2.classList.add("active");

        turnText.textContent="Player 2's Turn";

    }else{

        currentPlayer=1;

        player2.classList.remove("active");
        player1.classList.add("active");

        turnText.textContent="Player 1's Turn";

    }

}

function resetSelection(){

    firstCard=null;
    secondCard=null;
    lockBoard=false;

}// ========= PART 3/4 =========

function showWinner(){

    let message="";

    if(score1>score2){

        message=
        "🎉 Player 1 Wins!\n\n"+
        "Player 1 Score: "+score1+
        "\nPlayer 2 Score: "+score2+
        "\nMoves: "+moves;

    }
    else if(score2>score1){

        message=
        "🎉 Player 2 Wins!\n\n"+
        "Player 1 Score: "+score1+
        "\nPlayer 2 Score: "+score2+
        "\nMoves: "+moves;

    }
    else{

        message=
        "🤝 It's a Draw!\n\n"+
        "Player 1 Score: "+score1+
        "\nPlayer 2 Score: "+score2+
        "\nMoves: "+moves;

    }

    setTimeout(function(){

        alert(message);

    },300);

}

document.getElementById("restart").addEventListener("click",restartGame);

function restartGame(){

    deck=[...symbols,...symbols];

    shuffle(deck);

    firstCard=null;
    secondCard=null;
    lockBoard=false;

    currentPlayer=1;

    score1=0;
    score2=0;

    moves=0;
    matchedPairs=0;

    score1Text.textContent="0";
    score2Text.textContent="0";
    movesText.textContent="0";

    turnText.textContent="Player 1's Turn";

    player1.classList.add("active");
    player2.classList.remove("active");

    cards.forEach((card,index)=>{

        card.classList.remove("flip");
        card.classList.remove("matched");

        card.dataset.symbol=deck[index];

        card.querySelector(".back").textContent=deck[index];

    });

}// ========= PART 4/4 =========

// Optional: Prevent rapid multiple clicks
cards.forEach(card => {

    card.addEventListener("dragstart", function(e){
        e.preventDefault();
    });

});

// Keyboard shortcut: Press R to restart
document.addEventListener("keydown", function(event){

    if(event.key === "r" || event.key === "R"){
        restartGame();
    }

});

// Initialize game on page load
window.onload = function(){

    restartGame();

};