/**
 * Tic-Tac-Toe Game Engine with Real-Time Room Code & Share Link Support
 */
class TicTacToeGame {
  constructor() {
    this.board = Array(9).fill(null);
    this.currentPlayer = 'X';
    this.gameActive = false;
    this.mode = 'ai'; // 'ai', 'pvp', 'online'
    this.difficulty = 'medium';
    this.playerXName = 'Player X';
    this.playerOName = 'AI Bot';
    this.humanPlayer = 'X';
    this.scores = { X: 0, O: 0, draw: 0 };
    this.winningCombo = null;

    this.winConditions = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
      [0, 4, 8], [2, 4, 6]             // Diagonals
    ];
  }

  setup(options) {
    this.mode = options.mode || 'ai';
    this.difficulty = options.difficulty || 'medium';
    this.humanPlayer = options.humanSymbol || 'X';
    this.playerXName = options.playerXName || (this.mode === 'ai' ? (this.humanPlayer === 'X' ? 'You' : 'AI Bot') : 'Player X');
    this.playerOName = options.playerOName || (this.mode === 'ai' ? (this.humanPlayer === 'O' ? 'You' : 'AI Bot') : 'Player O');
    if (!options.preserveScores) {
      this.scores = { X: 0, O: 0, draw: 0 };
    }
    
    if (this.mode === 'online' && window.multiplayerManager) {
      window.multiplayerManager.onActionReceived = (action, payload) => {
        if (action === 'TTT_MOVE') {
          this.makeMove(payload.index, payload.player, true);
        } else if (action === 'TTT_RESTART') {
          document.getElementById('modal-game-over')?.classList.remove('open');
          this.restartRound(true);
        } else if (action === 'TTT_NEW_GAME') {
          this.newGame(true);
        }
      };
    }

    this.restartRound(true);
  }

  restartRound(isRemote = false) {
    if (this.aiMoveTimeout) {
      clearTimeout(this.aiMoveTimeout);
      this.aiMoveTimeout = null;
    }
    this.matchGeneration = (this.matchGeneration || 0) + 1;
    this.board = Array(9).fill(null);
    this.currentPlayer = 'X';
    this.gameActive = true;
    this.winningCombo = null;
    this.render();

    if (!isRemote && this.mode === 'online' && window.multiplayerManager) {
      window.multiplayerManager.sendAction('TTT_RESTART', {});
    }

    if (this.mode === 'ai' && this.currentPlayer !== this.humanPlayer) {
      this.aiMoveTimeout = setTimeout(() => this.makeAIMove(), 500);
    }
  }

  newGame(isRemote = false) {
    this.scores = { X: 0, O: 0, draw: 0 };
    if (!isRemote && this.mode === 'online' && window.multiplayerManager) {
      window.multiplayerManager.sendAction('TTT_NEW_GAME', {});
    }
    this.restartRound(isRemote);
  }

  handleCellClick(index) {
    if (!this.gameActive || this.board[index] !== null) return;
    if (this.mode === 'ai' && this.currentPlayer !== this.humanPlayer) return;
    if (this.mode === 'online') {
      if (!window.multiplayerManager || !window.multiplayerManager.connected) {
        // if (window.app) window.app.showToast('🔒 Waiting for friend to join! You cannot play alone in an online room.', 'warning');
        return;
      }
      const isMyTurn = (this.currentPlayer === 'X' && window.multiplayerManager.isHost) || 
                       (this.currentPlayer === 'O' && !window.multiplayerManager.isHost);
      if (!isMyTurn) {
        // if (window.app) window.app.showToast(`⏳ Waiting for opponent's turn (${this.currentPlayer === 'X' ? this.playerXName : this.playerOName})...`, 'info');
        return;
      }
    }

    this.makeMove(index, this.currentPlayer);

    if (this.mode === 'online' && window.multiplayerManager) {
      window.multiplayerManager.sendAction('TTT_MOVE', {
        index,
        player: this.board[index]
      });
    }

    if (this.gameActive && this.mode === 'ai' && this.currentPlayer !== this.humanPlayer) {
      if (this.aiMoveTimeout) clearTimeout(this.aiMoveTimeout);
      this.aiMoveTimeout = setTimeout(() => this.makeAIMove(), 450);
    }
  }

  makeMove(index, player, isRemote = false) {
    if (!this.gameActive || index < 0 || index > 8 || this.board[index] !== null) return;
    if (isRemote && player && player !== this.currentPlayer) return;
    this.board[index] = player || this.currentPlayer;
    window.soundEngine.playClick();
    this.render();

    const winner = this.checkWin(this.board);
    if (winner) {
      this.gameActive = false;
      this.winningCombo = winner.combo;
      this.scores[winner.player]++;
      this.render();
      this.handleGameOver(winner.player);
      return;
    }

    if (this.isBoardFull(this.board)) {
      this.gameActive = false;
      this.scores.draw++;
      this.render();
      this.handleGameOver('draw');
      return;
    }

    this.currentPlayer = this.currentPlayer === 'X' ? 'O' : 'X';
    this.render();
  }

  makeAIMove() {
    if (!this.gameActive) return;
    let chosenIndex;
    const aiSymbol = this.humanPlayer === 'X' ? 'O' : 'X';

    if (this.difficulty === 'easy') {
      chosenIndex = this.getRandomMove();
    } else if (this.difficulty === 'medium') {
      chosenIndex = (Math.random() < 0.65) ? this.getBestMoveMinimax(aiSymbol) : (this.findImmediateWinningOrBlockingMove(aiSymbol) ?? this.getRandomMove());
    } else {
      chosenIndex = this.getBestMoveMinimax(aiSymbol);
    }

    if (chosenIndex !== undefined && chosenIndex !== null) {
      this.makeMove(chosenIndex, aiSymbol);
    }
  }

  getRandomMove() {
    const emptyIndices = this.board.map((val, idx) => val === null ? idx : null).filter(val => val !== null);
    if (emptyIndices.length === 0) return null;
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }

  findImmediateWinningOrBlockingMove(aiSymbol) {
    const opponent = aiSymbol === 'X' ? 'O' : 'X';
    for (let combo of this.winConditions) {
      const [a, b, c] = combo;
      const vals = [this.board[a], this.board[b], this.board[c]];
      if (vals.filter(v => v === aiSymbol).length === 2 && vals.includes(null)) {
        return combo[vals.indexOf(null)];
      }
    }
    for (let combo of this.winConditions) {
      const [a, b, c] = combo;
      const vals = [this.board[a], this.board[b], this.board[c]];
      if (vals.filter(v => v === opponent).length === 2 && vals.includes(null)) {
        return combo[vals.indexOf(null)];
      }
    }
    if (this.board[4] === null) return 4;
    return null;
  }

  getBestMoveMinimax(aiSymbol) {
    const opponent = aiSymbol === 'X' ? 'O' : 'X';
    const minimax = (tempBoard, depth, isMaximizing) => {
      const win = this.checkWin(tempBoard);
      if (win) return win.player === aiSymbol ? 10 - depth : depth - 10;
      if (this.isBoardFull(tempBoard)) return 0;

      if (isMaximizing) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
          if (tempBoard[i] === null) {
            tempBoard[i] = aiSymbol;
            best = Math.max(best, minimax(tempBoard, depth + 1, false));
            tempBoard[i] = null;
          }
        }
        return best;
      } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
          if (tempBoard[i] === null) {
            tempBoard[i] = opponent;
            best = Math.min(best, minimax(tempBoard, depth + 1, true));
            tempBoard[i] = null;
          }
        }
        return best;
      }
    };

    let bestScore = -Infinity;
    let move = null;
    for (let i = 0; i < 9; i++) {
      if (this.board[i] === null) {
        this.board[i] = aiSymbol;
        let score = minimax(this.board, 0, false);
        this.board[i] = null;
        if (score > bestScore) {
          bestScore = score;
          move = i;
        }
      }
    }
    return move !== null ? move : this.getRandomMove();
  }

  checkWin(b) {
    for (let combo of this.winConditions) {
      const [a, bIdx, c] = combo;
      if (b[a] && b[a] === b[bIdx] && b[a] === b[c]) {
        return { player: b[a], combo };
      }
    }
    return null;
  }

  isBoardFull(b) {
    return b.every(cell => cell !== null);
  }

  handleGameOver(result) {
    let title = '';
    let message = '';
    let matchResult = 'loss';

    if (result === 'draw') {
      title = '🤝 Match Drawn!';
      message = 'Both tacticians held their ground firmly.';
      matchResult = 'draw';
      window.soundEngine.playLoss();
    } else {
      const winnerName = result === 'X' ? this.playerXName : this.playerOName;
      const isWinner = (result === this.humanPlayer);
      if (isWinner) {
        title = '🎉 You Won!';
        message = `Decisive victory! You lined up the winning trio!`;
        matchResult = 'win';
        window.soundEngine.playWin();
        window.confettiCannon.fire();
      } else {
        title = `🏆 ${winnerName} Wins!`;
        message = `${winnerName} completed the winning line.`;
        matchResult = 'loss';
        window.soundEngine.playLoss();
      }
    }

    window.gameStorage.recordMatch('tictactoe', matchResult, this.mode === 'online' ? 'Online Duel' : `vs AI (${this.difficulty})`);

    const tttGen = this.matchGeneration;
    setTimeout(() => {
      if (tttGen !== this.matchGeneration) return;
      if (window.app) {
        window.app.showGameOverModal({
          title,
          message,
          gameType: 'tictactoe',
          onPlayAgain: () => {
            if (window.app) window.app.restartCurrentGame('tictactoe');
            else this.restartRound();
          },
          onRestart: () => {
            if (window.app) window.app.restartCurrentGame('tictactoe');
            else this.newGame();
          }
        });
      }
    }, 600);
  }

  render() {
    const boardEl = document.getElementById('ttt-board');
    const statusEl = document.getElementById('ttt-turn-indicator');
    const scoreXEl = document.getElementById('ttt-score-x');
    const scoreOEl = document.getElementById('ttt-score-o');
    const scoreDrawEl = document.getElementById('ttt-score-draw');
    const nameXEl = document.getElementById('ttt-name-x');
    const nameOEl = document.getElementById('ttt-name-o');

    const isOnline = (this.mode === 'online');
    const isHost = window.multiplayerManager?.isHost;
    const isMyTurn = isOnline ? ((this.currentPlayer === 'X' && isHost) || (this.currentPlayer === 'O' && !isHost)) : (this.mode === 'ai' ? this.currentPlayer === this.humanPlayer : true);

    if (scoreXEl) scoreXEl.textContent = this.scores.X;
    if (scoreOEl) scoreOEl.textContent = this.scores.O;
    if (scoreDrawEl) scoreDrawEl.textContent = this.scores.draw;

    const badgeOEl = document.getElementById('ttt-badge-o');
    if (nameXEl) {
      nameXEl.textContent = `${this.playerXName} (X)`;
    }
    if (nameOEl) {
      nameOEl.textContent = `${this.playerOName} (O)`;
    }
    if (badgeOEl) {
      if (isOnline) {
        badgeOEl.innerHTML = !isHost ? '👤 YOU' : '⚔️ OPP';
        badgeOEl.className = !isHost ? 'live-badge-you' : 'live-badge-opp';
        badgeOEl.style.display = 'inline-block';
      } else if (this.mode === 'ai') {
        badgeOEl.innerHTML = '🤖 BOT';
        badgeOEl.className = 'live-badge-bot';
        badgeOEl.style.display = 'inline-block';
      } else {
        badgeOEl.style.display = 'none';
      }
    }

    if (statusEl) {
      const esc = (s) => (window.SecurityShield ? window.SecurityShield.escapeHtml(s) : String(s ?? ''));
      if (!this.gameActive && this.winningCombo) {
        const winner = this.board[this.winningCombo[0]];
        const winnerName = winner === 'X' ? (this.playerXName || 'Player 1') : (this.mode === 'ai' ? 'Bot' : (this.playerOName || 'Player 2'));
        statusEl.innerHTML = `<span class="turn-chip victory">🎉 ${esc(winnerName)} Wins!</span>`;
      } else if (!this.gameActive) {
        statusEl.innerHTML = `<span class="turn-chip draw">🤝 Draw Match</span>`;
      } else {
        const activeName = this.currentPlayer === 'X'
          ? (this.playerXName || 'Player 1')
          : (this.mode === 'ai' ? 'Bot' : (this.playerOName || 'Player 2'));
        const turnHint = isOnline ? (isMyTurn ? ' (Your Turn)' : ' (Waiting)') : '';
        const currentLabel = `${activeName} (${this.currentPlayer})${turnHint}`;
        statusEl.innerHTML = `<span class="turn-chip"><span class="turn-dot"></span> ${esc(currentLabel)}</span>`;
      }
    }

    if (!boardEl) return;
    boardEl.innerHTML = '';

    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      cell.className = 'ttt-cell';
      cell.dataset.index = i;

      if (this.winningCombo && this.winningCombo.includes(i)) {
        cell.classList.add('winning-cell');
      }

      if (this.board[i] === 'X') {
        cell.innerHTML = `
          <svg class="ttt-symbol x-icon" viewBox="0 0 100 100">
            <line x1="22" y1="22" x2="78" y2="78" stroke="currentColor" stroke-width="14" stroke-linecap="round"/>
            <line x1="78" y1="22" x2="22" y2="78" stroke="currentColor" stroke-width="14" stroke-linecap="round"/>
          </svg>
        `;
      } else if (this.board[i] === 'O') {
        cell.innerHTML = `
          <svg class="ttt-symbol o-icon" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="30" stroke="currentColor" stroke-width="14" fill="none" stroke-linecap="round"/>
          </svg>
        `;
      }

      cell.addEventListener('click', () => this.handleCellClick(i));
      boardEl.appendChild(cell);
    }
  }
}

window.ticTacToeGame = new TicTacToeGame();

// Ensure the 9-cell board is rendered immediately on DOM ready so it is never empty
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (window.ticTacToeGame) window.ticTacToeGame.render();
  });
} else {
  window.ticTacToeGame.render();
}
