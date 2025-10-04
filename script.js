// Connect Four JavaScript
const COLS = 7, ROWS = 6;
const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const restartBtn = document.getElementById('restart');
const undoBtn = document.getElementById('undo');
const modeSel = document.getElementById('mode');

let board = []; // board[col][row] 0 empty, 1 red, 2 yellow
let currentPlayer = 1;
let history = []; // stack of moves {col,row,player}
let gameOver = false;

function init(){
  board = Array.from({length:COLS}, ()=> Array(ROWS).fill(0));
  boardEl.innerHTML = '';
  for(let r=ROWS-1;r>=0;r--){ // render visually top to bottom but fill grid so index mapping is intuitive
    for(let c=0;c<COLS;c++){
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.col = c;
      cell.dataset.row = r;
      cell.setAttribute('role','button');
      cell.tabIndex = 0;
      cell.addEventListener('click', ()=> handleColumnClick(c));
      cell.addEventListener('keydown', (e)=> { if(e.key==='Enter') handleColumnClick(c); });
      const disc = document.createElement('div');
      disc.className = 'disc';
      cell.appendChild(disc);
      boardEl.appendChild(cell);
    }
  }
  currentPlayer = 1;
  history = [];
  gameOver = false;
  updateBoardUI();
  setStatus(`Player ${playerName(currentPlayer)}'s turn`);
}

function playerName(p){ return p===1? 'Red':'Yellow'; }

function handleColumnClick(col){
  if(gameOver) return;
  if(modeSel.value==='pvc' && currentPlayer===2){
    // if computer's turn, ignore human clicks
    return;
  }
  const row = firstEmptyRow(col);
  if(row===-1) return; // column full
  playMove(col,row,currentPlayer);
  if(modeSel.value==='pvc' && !gameOver){
    // simple AI delay
    setTimeout(()=> {
      aiMove();
    }, 300);
  }
}

function firstEmptyRow(col){
  for(let r=0;r<ROWS;r++){
    if(board[col][r]===0) return r;
  }
  return -1;
}

function playMove(col,row,player){
  board[col][row] = player;
  history.push({col,row,player});
  updateBoardUI();
  // animate drop
  animateDrop(col,row,player);
  const win = checkWin(col,row,player);
  if(win){
    gameOver = true;
    highlightWin(win);
    setStatus(`Player ${playerName(player)} wins!`);
    return;
  }
  if(isFull()){
    gameOver = true;
    setStatus(`It's a draw!`);
    return;
  }
  currentPlayer = 3 - currentPlayer;
  setStatus(`Player ${playerName(currentPlayer)}'s turn`);
}

function animateDrop(col,row,player){
  // find corresponding cell element: we created elements in order rows top->bottom for r=ROWS-1..0
  const indexForRow = (ROWS-1 - row)*COLS + col;
  const cell = boardEl.children[indexForRow];
  const disc = cell.querySelector('.disc');
  disc.classList.remove('player-red','player-yellow','drop');
  disc.offsetHeight; // force reflow
  disc.classList.add(player===1?'player-red':'player-yellow');
  setTimeout(()=> disc.classList.add('drop'), 10);
}

function updateBoardUI(){
  for(let c=0;c<COLS;c++){
    for(let r=0;r<ROWS;r++){
      const indexForRow = (ROWS-1 - r)*COLS + c;
      const cell = boardEl.children[indexForRow];
      const disc = cell.querySelector('.disc');
      disc.classList.remove('player-red','player-yellow','drop');
      if(board[c][r]===1){
        disc.classList.add('player-red','drop');
      }else if(board[c][r]===2){
        disc.classList.add('player-yellow','drop');
      }else{
        // empty
      }
      cell.classList.remove('win');
    }
  }
}

function isFull(){
  return board.every(col=> col.every(cell=> cell!==0));
}

function checkWin(col,row,player){
  // Returns array of winning positions if win, otherwise null
  const dirs = [
    {dc:1, dr:0}, {dc:0, dr:1}, {dc:1, dr:1}, {dc:1, dr:-1}
  ];
  for(const {dc,dr} of dirs){
    const line = [{c:col,r:row}];
    // forward
    for(let k=1;k<4;k++){
      const nc = col + dc*k, nr = row + dr*k;
      if(nc<0||nc>=COLS||nr<0||nr>=ROWS) break;
      if(board[nc][nr]===player) line.push({c:nc,r:nr}); else break;
    }
    // backward
    for(let k=1;k<4;k++){
      const nc = col - dc*k, nr = row - dr*k;
      if(nc<0||nc>=COLS||nr<0||nr>=ROWS) break;
      if(board[nc][nr]===player) line.push({c:nc,r:nr}); else break;
    }
    if(line.length>=4) return line;
  }
  return null;
}

function highlightWin(winPositions){
  winPositions.forEach(({c,r})=>{
    const indexForRow = (ROWS-1 - r)*COLS + c;
    const cell = boardEl.children[indexForRow];
    cell.classList.add('win');
    const disc = cell.querySelector('.disc');
    disc.classList.add('drop');
  });
}

function aiMove(){
  if(gameOver) return;
  // Very simple AI: try to win, block opponent, else random valid column
  const aiPlayer = 2, human = 1;
  // try winning
  for(let c=0;c<COLS;c++){
    const r = firstEmptyRow(c);
    if(r===-1) continue;
    board[c][r] = aiPlayer;
    if(checkWin(c,r,aiPlayer)){
      board[c][r]=0;
      playMove(c,r,aiPlayer);
      return;
    }
    board[c][r]=0;
  }
  // block human
  for(let c=0;c<COLS;c++){
    const r = firstEmptyRow(c);
    if(r===-1) continue;
    board[c][r] = human;
    if(checkWin(c,r,human)){
      board[c][r]=0;
      playMove(c,r,aiPlayer);
      return;
    }
    board[c][r]=0;
  }
  // else pick center-weighted random
  const centerOrder = [3,2,4,1,5,0,6];
  for(const c of centerOrder){
    const r = firstEmptyRow(c);
    if(r!==-1){
      playMove(c,r,aiPlayer);
      return;
    }
  }
}

restartBtn.addEventListener('click', init);
undoBtn.addEventListener('click', ()=>{
  if(history.length===0 || gameOver) return;
  const last = history.pop();
  board[last.col][last.row]=0;
  currentPlayer = last.player;
  gameOver = false;
  updateBoardUI();
  setStatus(`Player ${playerName(currentPlayer)}'s turn (after undo)`);
});

modeSel.addEventListener('change', ()=>{
  init();
  // if PvC and computer should start as player 2, don't auto-move — player 1 always starts
});

function setStatus(text){
  statusEl.textContent = text;
}

// init on load
init();
