/**
 * Complete Chess Game Engine with Tournament UI & Real-Time Multiplayer Room Sync
 */

const PIECE_SVGS = {
  P: `<svg viewBox="0 0 45 45"><path d="m 22.5,9 c -2.21,0 -4,1.79 -4,4 0,0.89 0.29,1.71 0.78,2.38 C 17.33,16.5 16,18.59 16,21 c 0,2.03 0.94,3.84 2.41,5.03 C 15.41,27.09 11,31.58 11,39.5 l 23,0 c 0,-7.92 -4.41,-12.41 -7.41,-13.47 1.47,-1.19 2.41,-3 2.41,-5.03 0,-2.41 -1.33,-4.5 -3.28,-5.62 c 0.49,-0.67 0.78,-1.49 0.78,-2.38 0,-2.21 -1.79,-4 -4,-4 z" fill="#ffffff" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round"/></svg>`,
  N: `<svg viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m 22,10 c 10.5,1 16.5,8 16,29 L 15,39 C 15,28 9,28 9,15 c 0,-3.5 3,-5.5 5.5,-5.5 3.5,0 5.5,2.5 5.5,5.5" fill="#ffffff"/><path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="#ffffff"/><circle cx="9.5" cy="25.5" r="0.8" fill="#1e293b"/><path d="M 15 15.5 A 0.5 1.5 0 1 1 14 15.5 A 0.5 1.5 0 1 1 15 15.5 Z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" fill="#1e293b"/></g></svg>`,
  B: `<svg viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#ffffff" stroke-linecap="butt"><path d="m 9,36 c 3.39,-0.97 10.11,0.43 13.5,-2 3.39,2.43 10.11,1.03 13.5,2 0,0 1.65,0.54 3,2 -0.68,0.97 -1.65,0.99 -3,0.5 -3.39,-0.49 -10.11,-0.96 -13.5,1 -3.39,-1.96 -10.11,-1.49 -13.5,-1 -1.35,0.49 -2.32,0.47 -3,-0.5 1.35,-1.46 3,-2 3,-2 z"/><path d="m 15,32 c 2.5,2.5 12.5,2.5 15,0 0.5,-1.5 0,-2 0,-2 0,-2.5 -2.5,-4 -2.5,-4 5.5,-1.5 6,-11.5 -5,-15.5 -11,4 -10.5,14 -5,15.5 0,0 -2.5,1.5 -2.5,4 0,0 -0.5,0.5 0,2 z"/><circle cx="22.5" cy="8" r="2.5"/></g><path d="m 17.5,26 h 10 M 15,30 h 15 M 22.5,15.5 v 5 M 20,18 h 5" stroke-linejoin="miter"/></g></svg>`,
  R: `<svg viewBox="0 0 45 45"><g fill="#ffffff" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m 9,39 h 27 v -3 H 9 v 3 z m 3,-3 v -4.5 h 21 V 36 H 12 z m 2,-4.5 1.5,-14.5 h 14 L 31,31.5 H 14 z M 11,14 h 23 v -3 h -3 v 2 h -4 v -2 h -5 v 2 h -4 v -2 h -4 v 2 h -3 v -2 z" stroke-linecap="butt"/><path d="m 12,35.5 h 21 M 13,31.5 h 19 M 14,29.5 h 17 M 14,16.5 h 17 M 11,14 h 23" fill="none" stroke-linejoin="miter"/></g></svg>`,
  Q: `<svg viewBox="0 0 45 45"><g fill="#ffffff" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M 8,26 C 17.5,34 27.5,34 37,26 L 38.5,14.5 L 31,25 L 22.5,10 L 14,25 L 6.5,14.5 Z"/><path d="M 8,26 C 8,26 16,36 22.5,36 C 29,36 37,26 37,26 L 38.5,39.5 L 6.5,39.5 Z"/><circle cx="6" cy="12" r="2"/><circle cx="14" cy="9" r="2"/><circle cx="22.5" cy="6" r="2"/><circle cx="31" cy="9" r="2"/><circle cx="39" cy="12" r="2"/><path d="m 11,38.5 a 35,35 1 0 0 23,0" fill="none" stroke="#1e293b" stroke-linecap="butt"/><path d="m 11,29 a 35,35 1 0 1 23,0" fill="none" stroke="#1e293b" stroke-linecap="butt"/></g></svg>`,
  K: `<svg viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m 22.5,11.63 v 6 M 20,13 h 5" stroke-linejoin="miter"/><path d="m 22.5,25 c 0,0 4.5,-7.5 3,-10.5 0,0 -1,-2.5 -3,-2.5 -2,0 -3,2.5 -3,2.5 -1.5,3 3,10.5 3,10.5" fill="#ffffff" stroke-linecap="butt" stroke-linejoin="miter"/><path d="m 11.5,37 c 5.5,3.5 15.5,3.5 21,0 v -7 c 0,0 9,-4.5 6,-10.5 -4,-1 -6,2 -6,2 0,0 -2.5,-3 -5.5,-3 -3,0 -5.5,3 -5.5,3 0,0 -2,-3 -5.5,-3 -3,0 -5.5,3 -5.5,3 0,0 -2,-3 -6,-2 -3,6 6,10.5 6,10.5 v 7 z" fill="#ffffff"/><path d="m 11.5,30 c 5.5,-3 15.5,-3 21,0 M 11.5,33.5 c 5.5,-3 15.5,-3 21,0 M 11.5,37 c 5.5,-3 15.5,-3 21,0"/></g></svg>`,

  p: `<svg viewBox="0 0 45 45"><path d="m 22.5,9 c -2.21,0 -4,1.79 -4,4 0,0.89 0.29,1.71 0.78,2.38 C 17.33,16.5 16,18.59 16,21 c 0,2.03 0.94,3.84 2.41,5.03 C 15.41,27.09 11,31.58 11,39.5 l 23,0 c 0,-7.92 -4.41,-12.41 -7.41,-13.47 1.47,-1.19 2.41,-3 2.41,-5.03 0,-2.41 -1.33,-4.5 -3.28,-5.62 c 0.49,-0.67 0.78,-1.49 0.78,-2.38 0,-2.21 -1.79,-4 -4,-4 z" fill="#0f172a" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round"/><path d="m 22.5,10 c -1.65,0 -3,1.35 -3,3 0,0.67 0.22,1.28 0.59,1.78 C 18.63,15.63 17.5,17.2 17.5,19 c 0,1.52 0.71,2.88 1.81,3.77 C 17.06,23.57 13.5,27.18 13.5,33.5 l 18,0 c 0,-6.32 -3.56,-9.93 -5.81,-10.73 1.1,-0.89 1.81,-2.25 1.81,-3.77 0,-1.8 -1.13,-3.37 -2.59,-4.22 C 25.28,14.28 25.5,13.67 25.5,13 c 0,-1.65 -1.35,-3 -3,-3 z" fill="#1e293b" stroke="#64748b" stroke-width="0.75"/></svg>`,
  n: `<svg viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m 22,10 c 10.5,1 16.5,8 16,29 L 15,39 C 15,28 9,28 9,15 c 0,-3.5 3,-5.5 5.5,-5.5 3.5,0 5.5,2.5 5.5,5.5" fill="#0f172a"/><path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" fill="#0f172a"/><circle cx="9.5" cy="25.5" r="0.8" fill="#f8fafc"/><path d="M 15 15.5 A 0.5 1.5 0 1 1 14 15.5 A 0.5 1.5 0 1 1 15 15.5 Z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" fill="#f8fafc"/></g></svg>`,
  b: `<svg viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#0f172a" stroke-linecap="butt"><path d="m 9,36 c 3.39,-0.97 10.11,0.43 13.5,-2 3.39,2.43 10.11,1.03 13.5,2 0,0 1.65,0.54 3,2 -0.68,0.97 -1.65,0.99 -3,0.5 -3.39,-0.49 -10.11,-0.96 -13.5,1 -3.39,-1.96 -10.11,-1.49 -13.5,-1 -1.35,0.49 -2.32,0.47 -3,-0.5 1.35,-1.46 3,-2 3,-2 z"/><path d="m 15,32 c 2.5,2.5 12.5,2.5 15,0 0.5,-1.5 0,-2 0,-2 0,-2.5 -2.5,-4 -2.5,-4 5.5,-1.5 6,-11.5 -5,-15.5 -11,4 -10.5,14 -5,15.5 0,0 -2.5,1.5 -2.5,4 0,0 -0.5,0.5 0,2 z"/><circle cx="22.5" cy="8" r="2.5"/></g><path d="m 17.5,26 h 10 M 15,30 h 15 M 22.5,15.5 v 5 M 20,18 h 5" stroke="#94a3b8" stroke-width="1.2" stroke-linejoin="miter"/></g></svg>`,
  r: `<svg viewBox="0 0 45 45"><g fill="#0f172a" fill-rule="evenodd" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m 9,39 h 27 v -3 H 9 v 3 z m 3,-3 v -4.5 h 21 V 36 H 12 z m 2,-4.5 1.5,-14.5 h 14 L 31,31.5 H 14 z M 11,14 h 23 v -3 h -3 v 2 h -4 v -2 h -5 v 2 h -4 v -2 h -4 v 2 h -3 v -2 z" stroke-linecap="butt"/><path d="m 12,35.5 h 21 M 13,31.5 h 19 M 14,29.5 h 17 M 14,16.5 h 17 M 11,14 h 23" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-linejoin="miter"/></g></svg>`,
  q: `<svg viewBox="0 0 45 45"><g fill="#0f172a" fill-rule="evenodd" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M 8,26 C 17.5,34 27.5,34 37,26 L 38.5,14.5 L 31,25 L 22.5,10 L 14,25 L 6.5,14.5 Z"/><path d="M 8,26 C 8,26 16,36 22.5,36 C 29,36 37,26 37,26 L 38.5,39.5 L 6.5,39.5 Z"/><circle cx="6" cy="12" r="2" fill="#cbd5e1"/><circle cx="14" cy="9" r="2" fill="#cbd5e1"/><circle cx="22.5" cy="6" r="2" fill="#cbd5e1"/><circle cx="31" cy="9" r="2" fill="#cbd5e1"/><circle cx="39" cy="12" r="2" fill="#cbd5e1"/><path d="m 11,38.5 a 35,35 1 0 0 23,0" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-linecap="butt"/><path d="m 11,29 a 35,35 1 0 1 23,0" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-linecap="butt"/></g></svg>`,
  k: `<svg viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m 22.5,11.63 v 6 M 20,13 h 5" stroke="#f8fafc" stroke-linejoin="miter"/><path d="m 22.5,25 c 0,0 4.5,-7.5 3,-10.5 0,0 -1,-2.5 -3,-2.5 -2,0 -3,2.5 -3,2.5 -1.5,3 3,10.5 3,10.5" fill="#0f172a" stroke-linecap="butt" stroke-linejoin="miter"/><path d="m 11.5,37 c 5.5,3.5 15.5,3.5 21,0 v -7 c 0,0 9,-4.5 6,-10.5 -4,-1 -6,2 -6,2 0,0 -2.5,-3 -5.5,-3 -3,0 -5.5,3 -5.5,3 0,0 -2,-3 -5.5,-3 -3,0 -5.5,3 -5.5,3 0,0 -2,-3 -6,-2 -3,6 6,10.5 6,10.5 v 7 z" fill="#0f172a"/><path d="m 11.5,30 c 5.5,-3 15.5,-3 21,0 M 11.5,33.5 c 5.5,-3 15.5,-3 21,0 M 11.5,37 c 5.5,-3 15.5,-3 21,0" stroke="#94a3b8" stroke-width="1.2"/></g></svg>`
};
window.PIECE_SVGS = PIECE_SVGS;

const PIECE_VALUES = {
  p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000,
  P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000
};

// Piece-Square Tables (oriented from White's perspective: row 0 = rank 8, row 7 = rank 1)
const CHESS_PST = {
  p: [
    [  0,  0,  0,  0,  0,  0,  0,  0],
    [ 50, 50, 50, 50, 50, 50, 50, 50],
    [ 10, 10, 20, 30, 30, 20, 10, 10],
    [  5,  5, 10, 27, 27, 10,  5,  5],
    [  0,  0,  0, 24, 24,  0,  0,  0],
    [  5, -5,-10,  0,  0,-10, -5,  5],
    [  5, 10, 10,-22,-22, 10, 10,  5],
    [  0,  0,  0,  0,  0,  0,  0,  0]
  ],
  n: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 12, 16, 16, 12,  0,-30],
    [-30,  5, 16, 22, 22, 16,  5,-30],
    [-30,  0, 16, 22, 22, 16,  0,-30],
    [-30,  5, 12, 16, 16, 12,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ],
  b: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  8, 12, 12,  8,  0,-10],
    [-10,  6,  6, 12, 12,  6,  6,-10],
    [-10,  0, 12, 12, 12, 12,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  6,  0,  0,  0,  0,  6,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ],
  r: [
    [  0,  0,  0,  0,  0,  0,  0,  0],
    [  8, 14, 14, 14, 14, 14, 14,  8],
    [ -5,  0,  0,  0,  0,  0,  0, -5],
    [ -5,  0,  0,  0,  0,  0,  0, -5],
    [ -5,  0,  0,  0,  0,  0,  0, -5],
    [ -5,  0,  0,  0,  0,  0,  0, -5],
    [ -5,  0,  0,  0,  0,  0,  0, -5],
    [  0,  0,  0,  6,  6,  0,  0,  0]
  ],
  q: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [ -5,  0,  5,  5,  5,  5,  0, -5],
    [  0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ],
  kMid: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [ 20, 20,  0,  0,  0,  0, 20, 20],
    [ 20, 32, 12,  0,  0, 12, 32, 20]
  ],
  kEnd: [
    [-50,-40,-30,-20,-20,-30,-40,-50],
    [-30,-20,-10,  0,  0,-10,-20,-30],
    [-30,-10, 20, 30, 30, 20,-10,-30],
    [-30,-10, 30, 40, 40, 30,-10,-30],
    [-30,-10, 30, 40, 40, 30,-10,-30],
    [-30,-10, 20, 30, 30, 20,-10,-30],
    [-30,-30,  0,  0,  0,  0,-30,-30],
    [-50,-30,-30,-30,-30,-30,-30,-50]
  ]
};

class TournamentChessGame {
  constructor() {
    this.board = [];
    this.turn = 'w';
    this.castling = { K: true, Q: true, k: true, q: true };
    this.enPassant = null;
    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    this.moveHistory = [];
    this.historyStack = [];
    this.capturedPieces = { w: [], b: [] };
    this.gameActive = false;
    this.mode = 'ai'; // 'ai', 'pvp', 'online'
    this.difficulty = 'medium';
    this.playerColor = 'w';
    this.clocks = { w: 600, b: 600, active: false, max: 600 };
    this.timerInterval = null;
    this.inCheck = false;
    this.lastMove = null;

    // Auto-fit board on screen resize
    window.addEventListener('resize', () => {
      if (document.body.classList.contains('screen-is-chess') || window.app?.currentScreen === 'chess') {
        this.fitBoardToScreen();
      }
    });
  }

  setup(options = {}) {
    if (this.aiMoveTimeout) {
      clearTimeout(this.aiMoveTimeout);
      this.aiMoveTimeout = null;
    }
    this.matchGeneration = (this.matchGeneration || 0) + 1;
    this.mode = options.mode || 'ai';
    this.difficulty = options.difficulty || 'medium';
    this.playerColor = options.playerColor || 'w';
    this.whiteName = options.whiteName || (options.playerColor === 'w' ? 'White' : (this.mode === 'ai' ? 'Stockfish AI' : 'White'));
    this.blackName = options.blackName || (options.playerColor === 'b' ? 'Black' : (this.mode === 'ai' ? 'Stockfish AI' : 'Black'));
    const timerMinutes = (options.timerMinutes !== undefined && options.timerMinutes !== null)
      ? parseInt(options.timerMinutes, 10)
      : 10;
    this.clocks.max = timerMinutes > 0 ? timerMinutes * 60 : 0;
    this.clocks.w = this.clocks.max;
    this.clocks.b = this.clocks.max;
    this.clocks.active = this.clocks.max > 0;

    if (this.mode === 'online' && window.multiplayerManager) {
      window.multiplayerManager.onActionReceived = (action, payload) => {
        if (action === 'CHESS_MOVE') {
          if (!this.gameActive || !payload?.move) return;
          const movingPiece = this.board[payload.move.fromR]?.[payload.move.fromC];
          if (!movingPiece || this.getPieceColor(movingPiece) !== this.turn) return;
          if (payload.clocks) {
            this.clocks.w = payload.clocks.w;
            this.clocks.b = payload.clocks.b;
          }
          this.selectedSquare = null;
          this.legalMovesForSelected = [];
          this.executeMove(payload.move, true);
        } else if (action === 'CHESS_RESIGN') {
          this.resign(true);
        } else if (action === 'CHESS_RESTART') {
          document.getElementById('modal-game-over')?.classList.remove('open');
          if (window.app) {
            window.app.restartCurrentGame('chess');
          }
        }
      };
    }

    this.resetBoard();
    this.startTimer();
    this.render();

    if (this.mode === 'ai' && this.turn !== this.playerColor) {
      this.aiMoveTimeout = setTimeout(() => this.makeAIMove(), 600);
    }
  }

  resetBoard() {
    this.board = [
      ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
      ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
      ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
    ];
    this.turn = 'w';
    this.castling = { K: true, Q: true, k: true, q: true };
    this.enPassant = null;
    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    this.moveHistory = [];
    this.historyStack = [];
    this.capturedPieces = { w: [], b: [] };
    this.gameActive = true;
    this.inCheck = false;
    this.lastMove = null;
  }

  startTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (!this.clocks.active) return;

    this.timerInterval = setInterval(() => {
      if (!this.gameActive) return;
      if (this.turn === 'w') {
        this.clocks.w--;
        if (this.clocks.w <= 0) {
          this.clocks.w = 0;
          this.handleTimeOut('w');
        }
      } else {
        this.clocks.b--;
        if (this.clocks.b <= 0) {
          this.clocks.b = 0;
          this.handleTimeOut('b');
        }
      }
      this.updateClocksUI();
    }, 1000);
  }

  handleTimeOut(timedOutColor) {
    this.gameActive = false;
    clearInterval(this.timerInterval);
    const winner = timedOutColor === 'w' ? 'Black' : 'White';
    const isUserWinner = (this.mode === 'ai' || this.mode === 'online')
      ? (timedOutColor !== this.playerColor)
      : true;
    if (isUserWinner) {
      window.soundEngine.playWin();
      window.confettiCannon.fire();
    } else {
      window.soundEngine.playLoss();
    }
    window.gameStorage.recordMatch('chess', isUserWinner ? 'win' : 'loss', 'Flag Fall');

    if (window.app) {
      window.app.showGameOverModal({
        title: 'Time Expired!',
        message: `${timedOutColor === 'w' ? 'White' : 'Black'} ran out of time. ${winner} claims the win!`,
        gameType: 'chess',
        onPlayAgain: () => {
          if (window.app) window.app.restartCurrentGame('chess');
          else this.setup({ mode: this.mode, difficulty: this.difficulty, playerColor: this.playerColor, timerMinutes: this.clocks.max / 60, whiteName: this.whiteName, blackName: this.blackName });
        },
        onRestart: () => {
          if (window.app) window.app.openGameSetup('chess');
          else this.setup({ mode: this.mode, difficulty: this.difficulty, playerColor: this.playerColor, timerMinutes: this.clocks.max / 60, whiteName: this.whiteName, blackName: this.blackName });
        }
      });
    }
  }

  onSquareClick(r, c) {
    if (!this.gameActive) return;
    if (this.mode === 'ai' && this.turn !== this.playerColor) return;
    if (this.mode === 'online') {
      if (!window.multiplayerManager || !window.multiplayerManager.connected) {
        // if (window.app) window.app.showToast('🔒 Waiting for friend to join! You cannot play alone in an online room.', 'warning');
        return;
      }
      const isMyTurn = (this.turn === 'w' && window.multiplayerManager.isHost) || 
                       (this.turn === 'b' && !window.multiplayerManager.isHost);
      if (!isMyTurn) {
        // if (window.app) window.app.showToast(`⏳ Waiting for opponent's turn (${this.turn === 'w' ? this.whiteName : this.blackName})...`, 'info');
        return;
      }
    }

    const piece = this.board[r][c];
    const isFriendly = piece && this.getPieceColor(piece) === this.turn;

    if (this.selectedSquare) {
      const matchMove = this.legalMovesForSelected.find(m => m.toR === r && m.toC === c);
      if (matchMove) {
        this.executeMove(matchMove);
        if (this.mode === 'online' && window.multiplayerManager) {
          window.multiplayerManager.sendAction('CHESS_MOVE', {
            move: matchMove,
            clocks: { w: this.clocks.w, b: this.clocks.b }
          });
        }
        this.selectedSquare = null;
        this.legalMovesForSelected = [];
        return;
      }
    }

    if (isFriendly) {
      this.selectedSquare = { r, c };
      this.legalMovesForSelected = this.getLegalMovesForSquare(r, c);
      window.soundEngine.playClick();
      this.render();
    } else {
      this.selectedSquare = null;
      this.legalMovesForSelected = [];
      this.render();
    }
  }

  getPieceColor(piece) {
    if (!piece) return null;
    return piece === piece.toUpperCase() ? 'w' : 'b';
  }

  getLegalMovesForSquare(r, c) {
    const allLegal = this.getAllLegalMoves(this.turn);
    return allLegal.filter(m => m.fromR === r && m.fromC === c);
  }

  executeMove(move, isRemote = false) {
    this.historyStack.push({
      board: this.board.map(row => [...row]),
      turn: this.turn,
      castling: { ...this.castling },
      enPassant: this.enPassant ? { ...this.enPassant } : null,
      capturedPieces: { w: [...this.capturedPieces.w], b: [...this.capturedPieces.b] },
      lastMove: this.lastMove
    });

    const piece = this.board[move.fromR][move.fromC];
    const target = this.board[move.toR][move.toC];
    const movingColor = this.getPieceColor(piece);
    let captured = target;

    // En passant
    if (piece.toLowerCase() === 'p' && move.toC !== move.fromC && !target) {
      const epRow = movingColor === 'w' ? move.toR + 1 : move.toR - 1;
      captured = this.board[epRow][move.toC];
      this.board[epRow][move.toC] = null;
    }

    if (captured) {
      this.capturedPieces[movingColor].push(captured);
      this.lastCaptureSquare = { r: move.toR, c: move.toC };
      window.soundEngine.playCapture();
    } else {
      this.lastCaptureSquare = null;
      window.soundEngine.playChessMove();
    }

    this.board[move.toR][move.toC] = piece;
    this.board[move.fromR][move.fromC] = null;

    // Castling
    if (piece.toLowerCase() === 'k' && Math.abs(move.toC - move.fromC) === 2) {
      if (move.toC === 6) {
        this.board[move.toR][5] = this.board[move.toR][7];
        this.board[move.toR][7] = null;
      } else if (move.toC === 2) {
        this.board[move.toR][3] = this.board[move.toR][0];
        this.board[move.toR][0] = null;
      }
    }

    // Pawn Promotion
    if (piece.toLowerCase() === 'p' && (move.toR === 0 || move.toR === 7)) {
      this.board[move.toR][move.toC] = movingColor === 'w' ? 'Q' : 'q';
    }

    // Castling rights
    if (piece === 'K') { this.castling.K = false; this.castling.Q = false; }
    if (piece === 'k') { this.castling.k = false; this.castling.q = false; }
    if (move.fromR === 7 && move.fromC === 0) this.castling.Q = false;
    if (move.fromR === 7 && move.fromC === 7) this.castling.K = false;
    if (move.fromR === 0 && move.fromC === 0) this.castling.q = false;
    if (move.fromR === 0 && move.fromC === 7) this.castling.k = false;

    // En passant update
    if (piece.toLowerCase() === 'p' && Math.abs(move.toR - move.fromR) === 2) {
      this.enPassant = { r: (move.fromR + move.toR) / 2, c: move.fromC };
    } else {
      this.enPassant = null;
    }

    this.lastMove = { fromR: move.fromR, fromC: move.fromC, toR: move.toR, toC: move.toC };

    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const notation = `${piece.toUpperCase() !== 'P' ? piece.toUpperCase() : ''}${files[move.fromC]}${8 - move.fromR}→${files[move.toC]}${8 - move.toR}`;
    this.moveHistory.push(notation);

    this.turn = this.turn === 'w' ? 'b' : 'w';
    this.inCheck = this.isKingInCheck(this.turn, this.board);

    if (this.inCheck) {
      window.soundEngine.playCheck();
    }

    const opponentLegalMoves = this.getAllLegalMoves(this.turn);
    if (opponentLegalMoves.length === 0) {
      this.gameActive = false;
      clearInterval(this.timerInterval);
      const winner = this.turn === 'w' ? 'Black' : 'White';
      if (this.inCheck) {
        const myColorLabel = this.playerColor === 'w' ? 'White' : 'Black';
        const isUserWinner = (this.mode === 'ai' || this.mode === 'online')
          ? (winner === myColorLabel)
          : true;
        if (isUserWinner) {
          window.soundEngine.playWin();
          window.confettiCannon.fire();
        } else {
          window.soundEngine.playLoss();
        }

        window.gameStorage.recordMatch('chess', isUserWinner ? 'win' : 'loss', `Checkmate`);
        const chessGen1 = this.matchGeneration;
        setTimeout(() => {
          if (chessGen1 !== this.matchGeneration) return;
          if (window.app) {
            window.app.showGameOverModal({
              title: `👑 Checkmate! ${winner} Wins!`,
              message: `The enemy king was cornered beyond defense!`,
              gameType: 'chess',
              onPlayAgain: () => {
                if (window.app) window.app.restartCurrentGame('chess');
              },
              onRestart: () => {
                if (window.app) window.app.openGameSetup('chess');
              }
            });
          }
        }, 500);
      } else {
        window.soundEngine.playLoss();
        window.gameStorage.recordMatch('chess', 'draw', 'Stalemate');
        const chessGen2 = this.matchGeneration;
        setTimeout(() => {
          if (chessGen2 !== this.matchGeneration) return;
          if (window.app) {
            window.app.showGameOverModal({
              title: `Draw by Stalemate!`,
              message: `No legal moves remaining and king is safe. Honor is shared!`,
              gameType: 'chess',
              onPlayAgain: () => {
                if (window.app) window.app.restartCurrentGame('chess');
              },
              onRestart: () => {
                if (window.app) window.app.openGameSetup('chess');
              }
            });
          }
        }, 500);
      }
    }

    this.render();

    if (this.gameActive && this.mode === 'ai' && this.turn !== this.playerColor) {
      if (this.aiMoveTimeout) clearTimeout(this.aiMoveTimeout);
      this.aiMoveTimeout = setTimeout(() => this.makeAIMove(), 500);
    }
  }

  undoMove() {
    if (this.mode === 'online') {
      // if (window.app) window.app.showToast('⏳ Undo is disabled in online matches.', 'info');
      return;
    }
    if (this.historyStack.length === 0 || !this.gameActive) return;
    let steps = (this.mode === 'ai' && this.historyStack.length >= 2) ? 2 : 1;
    while (steps > 0 && this.historyStack.length > 0) {
      const prev = this.historyStack.pop();
      this.board = prev.board;
      this.turn = prev.turn;
      this.castling = prev.castling;
      this.enPassant = prev.enPassant;
      this.capturedPieces = prev.capturedPieces;
      this.lastMove = prev.lastMove;
      this.moveHistory.pop();
      steps--;
    }
    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    this.inCheck = this.isKingInCheck(this.turn, this.board);
    window.soundEngine.playClick();
    this.render();
  }

  resign(isRemote = false) {
    if (!this.gameActive) return;
    this.gameActive = false;
    clearInterval(this.timerInterval);

    const resignerColor = (this.mode === 'online')
      ? (isRemote ? (this.playerColor === 'w' ? 'b' : 'w') : this.playerColor)
      : this.turn;
    const winner = resignerColor === 'w' ? 'Black' : 'White';
    const didIWin = (this.mode === 'online') ? Boolean(isRemote) : false;

    if (didIWin) {
      window.soundEngine.playWin();
      window.confettiCannon.fire();
    } else {
      window.soundEngine.playLoss();
    }

    if (!isRemote && this.mode === 'online' && window.multiplayerManager) {
      window.multiplayerManager.sendAction('CHESS_RESIGN', {});
    }

    window.gameStorage.recordMatch('chess', didIWin ? 'win' : 'loss', 'Resigned');

    if (window.app) {
      window.app.showGameOverModal({
        title: didIWin ? '🏆 Opponent Resigned!' : '🏳️ Game Resigned',
        message: `${resignerColor === 'w' ? 'White' : 'Black'} surrendered. ${winner} claims victory.`,
        gameType: 'chess',
        onPlayAgain: () => {
          if (window.app) window.app.restartCurrentGame('chess');
          else this.setup({ mode: this.mode, difficulty: this.difficulty, playerColor: this.playerColor, timerMinutes: this.clocks.max / 60, whiteName: this.whiteName, blackName: this.blackName });
        },
        onRestart: () => {
          if (window.app) window.app.openGameSetup('chess');
          else this.setup({ mode: this.mode, difficulty: this.difficulty, playerColor: this.playerColor, timerMinutes: this.clocks.max / 60, whiteName: this.whiteName, blackName: this.blackName });
        }
      });
    }
  }

  getAllPseudoLegalMoves(color, b = this.board, castling = this.castling, enPassant = this.enPassant) {
    const moves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = b[r][c];
        if (piece && this.getPieceColor(piece) === color) {
          moves.push(...this.getPseudoMovesForPiece(r, c, piece, color, b, castling, enPassant));
        }
      }
    }
    return moves;
  }

  getPseudoMovesForPiece(r, c, piece, color, b, castling = this.castling, enPassant = this.enPassant) {
    const type = piece.toLowerCase();
    const moves = [];
    const dir = color === 'w' ? -1 : 1;

    if (type === 'p') {
      const f1 = r + dir;
      if (f1 >= 0 && f1 < 8 && !b[f1][c]) {
        moves.push({ fromR: r, fromC: c, toR: f1, toC: c });
        const startRow = color === 'w' ? 6 : 1;
        const f2 = r + 2 * dir;
        if (r === startRow && !b[f2][c]) {
          moves.push({ fromR: r, fromC: c, toR: f2, toC: c });
        }
      }
      [-1, 1].forEach(dc => {
        const tc = c + dc;
        if (tc >= 0 && tc < 8 && f1 >= 0 && f1 < 8) {
          const target = b[f1][tc];
          if (target && this.getPieceColor(target) !== color) {
            moves.push({ fromR: r, fromC: c, toR: f1, toC: tc });
          } else if (enPassant && enPassant.r === f1 && enPassant.c === tc) {
            moves.push({ fromR: r, fromC: c, toR: f1, toC: tc });
          }
        }
      });
    } else if (type === 'n') {
      const offsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      offsets.forEach(([dr, dc]) => {
        const tr = r + dr;
        const tc = c + dc;
        if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          const target = b[tr][tc];
          if (!target || this.getPieceColor(target) !== color) {
            moves.push({ fromR: r, fromC: c, toR: tr, toC: tc });
          }
        }
      });
    } else if (type === 'b' || type === 'r' || type === 'q') {
      const dirs = [];
      if (type === 'b' || type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (type === 'r' || type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);

      dirs.forEach(([dr, dc]) => {
        let tr = r + dr;
        let tc = c + dc;
        while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          const target = b[tr][tc];
          if (!target) {
            moves.push({ fromR: r, fromC: c, toR: tr, toC: tc });
          } else {
            if (this.getPieceColor(target) !== color) {
              moves.push({ fromR: r, fromC: c, toR: tr, toC: tc });
            }
            break;
          }
          tr += dr;
          tc += dc;
        }
      });
    } else if (type === 'k') {
      const offsets = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
      offsets.forEach(([dr, dc]) => {
        const tr = r + dr;
        const tc = c + dc;
        if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          const target = b[tr][tc];
          if (!target || this.getPieceColor(target) !== color) {
            moves.push({ fromR: r, fromC: c, toR: tr, toC: tc });
          }
        }
      });

      // Castling
      if (castling) {
        if (color === 'w' && r === 7 && c === 4) {
          if (castling.K && b[7][7] === 'R' && !b[7][5] && !b[7][6] && !this.isSquareAttacked(7, 4, 'b', b) && !this.isSquareAttacked(7, 5, 'b', b) && !this.isSquareAttacked(7, 6, 'b', b)) {
            moves.push({ fromR: 7, fromC: 4, toR: 7, toC: 6 });
          }
          if (castling.Q && b[7][0] === 'R' && !b[7][3] && !b[7][2] && !b[7][1] && !this.isSquareAttacked(7, 4, 'b', b) && !this.isSquareAttacked(7, 3, 'b', b) && !this.isSquareAttacked(7, 2, 'b', b)) {
            moves.push({ fromR: 7, fromC: 4, toR: 7, toC: 2 });
          }
        } else if (color === 'b' && r === 0 && c === 4) {
          if (castling.k && b[0][7] === 'r' && !b[0][5] && !b[0][6] && !this.isSquareAttacked(0, 4, 'w', b) && !this.isSquareAttacked(0, 5, 'w', b) && !this.isSquareAttacked(0, 6, 'w', b)) {
            moves.push({ fromR: 0, fromC: 4, toR: 0, toC: 6 });
          }
          if (castling.q && b[0][0] === 'r' && !b[0][3] && !b[0][2] && !b[0][1] && !this.isSquareAttacked(0, 4, 'w', b) && !this.isSquareAttacked(0, 3, 'w', b) && !this.isSquareAttacked(0, 2, 'w', b)) {
            moves.push({ fromR: 0, fromC: 4, toR: 0, toC: 2 });
          }
        }
      }
    }
    return moves;
  }

  // Fast direct attack detection (zero recursion & 30x faster for AI search)
  isSquareAttacked(r, c, attackerColor, b = this.board) {
    // 1. Pawn attacks
    const pawnPiece = attackerColor === 'w' ? 'P' : 'p';
    const pawnRow = attackerColor === 'w' ? r + 1 : r - 1;
    if (pawnRow >= 0 && pawnRow < 8) {
      if (c > 0 && b[pawnRow][c - 1] === pawnPiece) return true;
      if (c < 7 && b[pawnRow][c + 1] === pawnPiece) return true;
    }

    // 2. Knight attacks
    const knightPiece = attackerColor === 'w' ? 'N' : 'n';
    const kOffsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (let i = 0; i < 8; i++) {
      const tr = r + kOffsets[i][0];
      const tc = c + kOffsets[i][1];
      if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && b[tr][tc] === knightPiece) return true;
    }

    // 3. King adjacency
    const kingPiece = attackerColor === 'w' ? 'K' : 'k';
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const tr = r + dr;
        const tc = c + dc;
        if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8 && b[tr][tc] === kingPiece) return true;
      }
    }

    // 4. Orthogonal sliding rays (Rook / Queen)
    const rookPiece = attackerColor === 'w' ? 'R' : 'r';
    const queenPiece = attackerColor === 'w' ? 'Q' : 'q';
    const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let d = 0; d < 4; d++) {
      const dr = orthoDirs[d][0];
      const dc = orthoDirs[d][1];
      let tr = r + dr;
      let tc = c + dc;
      while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
        const p = b[tr][tc];
        if (p) {
          if (p === rookPiece || p === queenPiece) return true;
          break;
        }
        tr += dr;
        tc += dc;
      }
    }

    // 5. Diagonal sliding rays (Bishop / Queen)
    const bishopPiece = attackerColor === 'w' ? 'B' : 'b';
    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (let d = 0; d < 4; d++) {
      const dr = diagDirs[d][0];
      const dc = diagDirs[d][1];
      let tr = r + dr;
      let tc = c + dc;
      while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
        const p = b[tr][tc];
        if (p) {
          if (p === bishopPiece || p === queenPiece) return true;
          break;
        }
        tr += dr;
        tc += dc;
      }
    }

    return false;
  }

  isKingInCheck(color, b = this.board) {
    const kingPiece = color === 'w' ? 'K' : 'k';
    let kr = -1, kc = -1;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (b[r][c] === kingPiece) { kr = r; kc = c; break; }
      }
      if (kr !== -1) break;
    }
    if (kr === -1) return false;
    return this.isSquareAttacked(kr, kc, color === 'w' ? 'b' : 'w', b);
  }

  getAllLegalMoves(color, b = this.board, castling = this.castling, enPassant = this.enPassant) {
    const pseudo = this.getAllPseudoLegalMoves(color, b, castling, enPassant);
    return pseudo.filter(move => {
      const tempBoard = b.map(row => [...row]);
      const movingPiece = tempBoard[move.fromR][move.fromC];
      // Handle en passant captured pawn removal during legality check
      if (movingPiece && movingPiece.toLowerCase() === 'p' && move.toC !== move.fromC && !tempBoard[move.toR][move.toC]) {
        const epRow = color === 'w' ? move.toR + 1 : move.toR - 1;
        tempBoard[epRow][move.toC] = null;
      }
      tempBoard[move.toR][move.toC] = movingPiece;
      tempBoard[move.fromR][move.fromC] = null;
      return !this.isKingInCheck(color, tempBoard);
    });
  }

  simulateMoveState(state, move) {
    const b = state.board.map(row => [...row]);
    const castling = { ...state.castling };
    let enPassant = null;
    const piece = b[move.fromR][move.fromC];
    const target = b[move.toR][move.toC];
    const color = this.getPieceColor(piece);

    // En passant capture
    if (piece.toLowerCase() === 'p' && move.toC !== move.fromC && !target) {
      const epRow = color === 'w' ? move.toR + 1 : move.toR - 1;
      b[epRow][move.toC] = null;
    }

    b[move.toR][move.toC] = piece;
    b[move.fromR][move.fromC] = null;

    // Castling rook move
    if (piece.toLowerCase() === 'k' && Math.abs(move.toC - move.fromC) === 2) {
      if (move.toC === 6) {
        b[move.toR][5] = b[move.toR][7];
        b[move.toR][7] = null;
      } else if (move.toC === 2) {
        b[move.toR][3] = b[move.toR][0];
        b[move.toR][0] = null;
      }
    }

    // Promotion to Queen
    if (piece.toLowerCase() === 'p' && (move.toR === 0 || move.toR === 7)) {
      b[move.toR][move.toC] = color === 'w' ? 'Q' : 'q';
    }

    // Castling rights update
    if (piece === 'K') { castling.K = false; castling.Q = false; }
    if (piece === 'k') { castling.k = false; castling.q = false; }
    if (move.fromR === 7 && move.fromC === 0) castling.Q = false;
    if (move.fromR === 7 && move.fromC === 7) castling.K = false;
    if (move.fromR === 0 && move.fromC === 0) castling.q = false;
    if (move.fromR === 0 && move.fromC === 7) castling.k = false;
    if (move.toR === 7 && move.toC === 0) castling.Q = false;
    if (move.toR === 7 && move.toC === 7) castling.K = false;
    if (move.toR === 0 && move.toC === 0) castling.q = false;
    if (move.toR === 0 && move.toC === 7) castling.k = false;

    // Double pawn push sets en passant
    if (piece.toLowerCase() === 'p' && Math.abs(move.toR - move.fromR) === 2) {
      enPassant = { r: (move.fromR + move.toR) / 2, c: move.fromC };
    }

    return {
      board: b,
      turn: color === 'w' ? 'b' : 'w',
      castling,
      enPassant
    };
  }

  evaluateBoard(b, perspectiveColor) {
    let whiteScore = 0;
    let blackScore = 0;
    let totalNonKingMaterial = 0;
    let whiteQueens = 0;
    let blackQueens = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p) continue;
        const lower = p.toLowerCase();
        if (lower !== 'k') {
          totalNonKingMaterial += PIECE_VALUES[lower];
          if (p === 'Q') whiteQueens++;
          if (p === 'q') blackQueens++;
        }
      }
    }

    const isEndgame = (whiteQueens === 0 && blackQueens === 0) || totalNonKingMaterial <= 2600;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (!p) continue;
        const isWhite = (p === p.toUpperCase());
        const lower = p.toLowerCase();
        const pstRow = isWhite ? r : 7 - r;

        let val = PIECE_VALUES[lower];
        if (lower === 'k') {
          val += (isEndgame ? CHESS_PST.kEnd : CHESS_PST.kMid)[pstRow][c];
        } else if (CHESS_PST[lower]) {
          val += CHESS_PST[lower][pstRow][c];
        }

        if (isWhite) whiteScore += val;
        else blackScore += val;
      }
    }

    // Bishop pair bonus
    let wBishops = 0, bBishops = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (b[r][c] === 'B') wBishops++;
        else if (b[r][c] === 'b') bBishops++;
      }
    }
    if (wBishops >= 2) whiteScore += 30;
    if (bBishops >= 2) blackScore += 30;

    const diff = whiteScore - blackScore;
    return perspectiveColor === 'w' ? diff : -diff;
  }

  orderMoves(moves, b) {
    return moves.sort((a, bMove) => {
      const scoreMove = (m) => {
        let s = 0;
        const attacker = b[m.fromR][m.fromC];
        const victim = b[m.toR][m.toC];
        if (victim) {
          // MVV-LVA: prioritize capturing high value pieces with low value attackers
          s += 10 * PIECE_VALUES[victim.toLowerCase()] - PIECE_VALUES[attacker.toLowerCase()] + 1000;
        }
        // Promotion priority
        if (attacker && attacker.toLowerCase() === 'p' && (m.toR === 0 || m.toR === 7)) {
          s += 900;
        }
        // Castling priority
        if (attacker && attacker.toLowerCase() === 'k' && Math.abs(m.toC - m.fromC) === 2) {
          s += 120;
        }
        // Center control slight priority
        if ((m.toR === 3 || m.toR === 4) && (m.toC === 3 || m.toC === 4)) {
          s += 25;
        }
        return s;
      };
      return scoreMove(bMove) - scoreMove(a);
    });
  }

  quiescenceSearch(state, alpha, beta, perspectiveColor, qDepth, deadline) {
    const standPat = this.evaluateBoard(state.board, perspectiveColor);
    const isMax = (state.turn === perspectiveColor);

    if (qDepth <= 0 || Date.now() > deadline) {
      return standPat;
    }

    if (isMax) {
      if (standPat >= beta) return beta;
      if (alpha < standPat) alpha = standPat;
    } else {
      if (standPat <= alpha) return alpha;
      if (beta > standPat) beta = standPat;
    }

    const legal = this.getAllLegalMoves(state.turn, state.board, state.castling, state.enPassant);
    const captures = this.orderMoves(
      legal.filter(m => {
        const p = state.board[m.fromR][m.fromC];
        const isPromo = p && p.toLowerCase() === 'p' && (m.toR === 0 || m.toR === 7);
        return state.board[m.toR][m.toC] !== null || isPromo;
      }),
      state.board
    );

    if (captures.length === 0) return standPat;

    if (isMax) {
      let best = standPat;
      for (let i = 0; i < captures.length; i++) {
        const next = this.simulateMoveState(state, captures[i]);
        const score = this.quiescenceSearch(next, alpha, beta, perspectiveColor, qDepth - 1, deadline);
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    } else {
      let best = standPat;
      for (let i = 0; i < captures.length; i++) {
        const next = this.simulateMoveState(state, captures[i]);
        const score = this.quiescenceSearch(next, alpha, beta, perspectiveColor, qDepth - 1, deadline);
        if (score < best) best = score;
        if (best < beta) beta = best;
        if (alpha >= beta) break;
      }
      return best;
    }
  }

  alphaBeta(state, depth, alpha, beta, perspectiveColor, ply, deadline) {
    if (Date.now() > deadline) {
      return this.evaluateBoard(state.board, perspectiveColor);
    }

    const legal = this.getAllLegalMoves(state.turn, state.board, state.castling, state.enPassant);
    if (legal.length === 0) {
      if (this.isKingInCheck(state.turn, state.board)) {
        // Checkmate: prefer faster mates, delay losing
        return state.turn === perspectiveColor ? (-100000 + ply) : (100000 - ply);
      }
      return 0; // Stalemate
    }

    if (depth <= 0) {
      return this.quiescenceSearch(state, alpha, beta, perspectiveColor, 3, deadline);
    }

    const ordered = this.orderMoves(legal, state.board);
    const isMax = (state.turn === perspectiveColor);

    if (isMax) {
      let maxEval = -Infinity;
      for (let i = 0; i < ordered.length; i++) {
        const next = this.simulateMoveState(state, ordered[i]);
        const ev = this.alphaBeta(next, depth - 1, alpha, beta, perspectiveColor, ply + 1, deadline);
        if (ev > maxEval) maxEval = ev;
        if (maxEval > alpha) alpha = maxEval;
        if (alpha >= beta) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (let i = 0; i < ordered.length; i++) {
        const next = this.simulateMoveState(state, ordered[i]);
        const ev = this.alphaBeta(next, depth - 1, alpha, beta, perspectiveColor, ply + 1, deadline);
        if (ev < minEval) minEval = ev;
        if (minEval < beta) beta = minEval;
        if (alpha >= beta) break;
      }
      return minEval;
    }
  }

  makeAIMove() {
    if (!this.gameActive) return;
    if (this.mode === 'ai' && this.turn === this.playerColor) return;

    const aiColor = this.turn;
    const moves = this.getAllLegalMoves(aiColor, this.board, this.castling, this.enPassant);
    if (moves.length === 0) return;

    const rootState = {
      board: this.board.map(row => [...row]),
      turn: aiColor,
      castling: { ...this.castling },
      enPassant: this.enPassant ? { ...this.enPassant } : null
    };

    const ordered = this.orderMoves(moves, this.board);
    const diff = this.difficulty || 'medium';
    const searchDepth = diff === 'hard' ? 3 : (diff === 'medium' ? 2 : 1);
    const deadline = Date.now() + (diff === 'hard' ? 420 : 250);

    const scoredMoves = [];
    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      const next = this.simulateMoveState(rootState, m);
      let score = this.alphaBeta(next, searchDepth - 1, -Infinity, Infinity, aiColor, 1, deadline);

      // Slight positional penalty if directly reversing previous move to avoid pointless shuffling
      if (this.lastMove && this.moveHistory.length > 4) {
        const lastPrev = this.historyStack[this.historyStack.length - 1]?.lastMove;
        if (lastPrev && lastPrev.fromR === m.toR && lastPrev.fromC === m.toC && lastPrev.toR === m.fromR && lastPrev.toC === m.fromC) {
          score -= 18;
        }
      }

      // Discourage moving the same Queen twice in the first 6 plies unless capturing or checking
      const movingPiece = this.board[m.fromR][m.fromC];
      if (this.moveHistory.length < 8 && movingPiece && movingPiece.toLowerCase() === 'q' && !this.board[m.toR][m.toC]) {
        score -= 22;
      }

      scoredMoves.push({ move: m, score });
    }

    scoredMoves.sort((a, b) => b.score - a.score);

    let chosen = scoredMoves[0].move;
    if (diff === 'easy') {
      // Easy: picks thoughtfully among top moves with human-like beginner variety (never loses mate-in-1!)
      if (scoredMoves[0].score < 50000) {
        const topSlice = scoredMoves.filter(x => x.score >= scoredMoves[0].score - 140).slice(0, 4);
        if (topSlice.length > 1) {
          chosen = topSlice[Math.floor(Math.random() * topSlice.length)].move;
        }
      }
    } else if (diff === 'medium') {
      // Medium: picks best tactical move, or slight variety among near-identical positional ties (<= 15 cp)
      if (scoredMoves[0].score < 50000) {
        const nearBest = scoredMoves.filter(x => x.score >= scoredMoves[0].score - 15).slice(0, 3);
        if (nearBest.length > 1) {
          chosen = nearBest[Math.floor(Math.random() * nearBest.length)].move;
        }
      }
    }

    if (chosen) this.executeMove(chosen);
  }

  updateClocksUI() {
    const isFlipped = (this.playerColor === 'b');
    const topClock = isFlipped ? this.clocks.w : this.clocks.b;
    const bottomClock = isFlipped ? this.clocks.b : this.clocks.w;

    const topEl = document.getElementById('chess-clock-top');
    const bottomEl = document.getElementById('chess-clock-bottom');
    if (topEl) {
      const m = Math.floor(topClock / 60);
      const s = topClock % 60;
      topEl.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
    }
    if (bottomEl) {
      const m = Math.floor(bottomClock / 60);
      const s = bottomClock % 60;
      bottomEl.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    // Legacy support
    const wClockEl = document.getElementById('chess-clock-w');
    const bClockEl = document.getElementById('chess-clock-b');
    if (wClockEl) {
      const m = Math.floor(this.clocks.w / 60);
      const s = this.clocks.w % 60;
      wClockEl.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
    }
    if (bClockEl) {
      const m = Math.floor(this.clocks.b / 60);
      const s = this.clocks.b % 60;
      bClockEl.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
    }
  }

  render() {
    const boardEl = document.getElementById('chess-board');
    const statusEl = document.getElementById('chess-turn-indicator');
    const movesHistoryEl = document.getElementById('chess-history-list');

    const isOnline = (this.mode === 'online');
    const isHost = window.multiplayerManager?.isHost;
    const isMyTurn = isOnline 
      ? ((this.turn === 'w' && isHost) || (this.turn === 'b' && !isHost)) 
      : (this.mode === 'ai' ? this.turn === this.playerColor : true);

    const isFlipped = (this.playerColor === 'b');

    // Bottom is ALWAYS local player (YOU); Top is ALWAYS opponent
    const bottomColor = isFlipped ? 'b' : 'w';
    const topColor = isFlipped ? 'w' : 'b';

    const bottomName = isFlipped ? this.blackName : this.whiteName;
    const topName = isFlipped ? this.whiteName : this.blackName;

    const bottomAvatar = isFlipped ? '♟️' : '♙';
    const topAvatar = isFlipped ? '♙' : '♟️';

    const bottomCaptured = isFlipped ? this.capturedPieces.w : this.capturedPieces.b;
    const topCaptured = isFlipped ? this.capturedPieces.b : this.capturedPieces.w;

    // Render Top Box (Opponent)
    const boxTop = document.getElementById('chess-box-top');
    const nameTopEl = document.getElementById('chess-name-top');
    const avatarTopEl = document.getElementById('chess-avatar-top');
    const capturedTopEl = document.getElementById('chess-captured-top');

    if (boxTop) {
      boxTop.className = `player-meta-box meta-top gv-meta-card meta-${topColor} ${this.turn === topColor ? 'active-turn turn-opp' : ''}`;
    }
    if (avatarTopEl) avatarTopEl.textContent = topAvatar;
    const esc = (s) => (window.SecurityShield ? window.SecurityShield.escapeHtml(s) : String(s ?? ''));
    if (nameTopEl) {
      const topBadge = isOnline 
        ? '<span class="live-badge-opp">⚔️ OPP</span>' 
        : (this.mode === 'ai' ? '<span class="live-badge-bot">🤖 BOT</span>' : '');
      const topColorLabel = topColor === 'w' ? 'White' : 'Black';
      nameTopEl.innerHTML = `${esc(topName)} <span class="badge-sub-color">(${topColorLabel})</span> ${topBadge}`;
      
      const headerOppNameEl = document.getElementById('chess-header-opp-name');
      if (headerOppNameEl) {
        headerOppNameEl.textContent = `${topName} (${topColorLabel})`;
      }
    }
    if (capturedTopEl) {
      capturedTopEl.innerHTML = topCaptured.map(p => `<span class="captured-piece">${PIECE_SVGS[p] || ''}</span>`).join('');
    }

    // Render Bottom Box (Local Player - YOU)
    const boxBottom = document.getElementById('chess-box-bottom');
    const nameBottomEl = document.getElementById('chess-name-bottom');
    const avatarBottomEl = document.getElementById('chess-avatar-bottom');
    const capturedBottomEl = document.getElementById('chess-captured-bottom');

    if (boxBottom) {
      boxBottom.className = `player-meta-box meta-bottom gv-meta-card meta-${bottomColor} ${this.turn === bottomColor ? 'active-turn turn-you' : ''}`;
    }
    if (avatarBottomEl) avatarBottomEl.textContent = bottomAvatar;
    if (nameBottomEl) {
      const bottomBadge = isOnline ? '<span class="live-badge-you">👤 YOU</span>' : '<span class="live-badge-you">👤 YOU</span>';
      const bottomColorLabel = bottomColor === 'w' ? 'White' : 'Black';
      nameBottomEl.innerHTML = `${esc(bottomName)} <span class="badge-sub-color">(${bottomColorLabel})</span> ${bottomBadge}`;
    }
    if (capturedBottomEl) {
      capturedBottomEl.innerHTML = bottomCaptured.map(p => `<span class="captured-piece">${PIECE_SVGS[p] || ''}</span>`).join('');
    }

    this.updateClocksUI();

    if (statusEl) {
      const activeColorName = this.turn === 'w' ? 'White' : 'Black';
      const checkText = this.inCheck ? ' <span class="badge danger check-badge">⚠️ CHECK!</span>' : '';
      const turnClass = this.turn === 'w' ? 'chess-turn-white' : 'chess-turn-black';
      const activeName = this.turn === 'w' ? this.whiteName : this.blackName;
      const turnBadge = isOnline 
        ? (isMyTurn ? '<span class="live-badge-you">🎯 YOUR TURN</span>' : '<span class="live-badge-opp">⏳ OPPONENT</span>') 
        : '';
      statusEl.innerHTML = `<span class="turn-chip ${isMyTurn ? 'turn-mine' : 'turn-their'}"><span class="turn-dot ${turnClass}"></span> ${esc(activeName)} (${activeColorName}) ${turnBadge}${checkText}</span>`;
    }

    if (movesHistoryEl) {
      movesHistoryEl.innerHTML = this.moveHistory.map((m, i) => `
        <span class="history-item ${i % 2 === 0 ? 'white-move' : 'black-move'}">
          ${i % 2 === 0 ? `<small>${Math.floor(i / 2) + 1}.</small> ` : ''}${m}
        </span>
      `).join(' ');
      movesHistoryEl.scrollTop = movesHistoryEl.scrollHeight;
    }

    if (!boardEl) return;
    boardEl.innerHTML = '';

    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

    for (let dr = 0; dr < 8; dr++) {
      for (let dc = 0; dc < 8; dc++) {
        // Perspective flipping: Black at bottom when playerColor === 'b'
        const r = isFlipped ? 7 - dr : dr;
        const c = isFlipped ? 7 - dc : dc;

        const sq = document.createElement('div');
        const isDark = (r + c) % 2 === 1;
        sq.className = `chess-square ${isDark ? 'dark-sq' : 'light-sq'}`;
        sq.dataset.row = r;
        sq.dataset.col = c;

        // Rank coordinate label on left edge
        if (dc === 0) {
          const rankLabel = document.createElement('span');
          rankLabel.className = 'sq-coord coord-rank';
          rankLabel.textContent = 8 - r;
          sq.appendChild(rankLabel);
        }
        // File coordinate label on bottom edge
        if (dr === 7) {
          const fileLabel = document.createElement('span');
          fileLabel.className = 'sq-coord coord-file';
          fileLabel.textContent = files[c];
          sq.appendChild(fileLabel);
        }

        if (this.selectedSquare && this.selectedSquare.r === r && this.selectedSquare.c === c) {
          sq.classList.add('selected-sq');
        }

        const isLegal = this.legalMovesForSelected.some(m => m.toR === r && m.toC === c);
        if (isLegal) {
          const isCapture = this.board[r][c] !== null || (this.enPassant && this.enPassant.r === r && this.enPassant.c === c);
          sq.classList.add(isCapture ? 'legal-capture' : 'legal-move');
        }

        if (this.lastMove && ((this.lastMove.fromR === r && this.lastMove.fromC === c) || (this.lastMove.toR === r && this.lastMove.toC === c))) {
          sq.classList.add('last-move');
        }

        if (this.lastCaptureSquare && this.lastCaptureSquare.r === r && this.lastCaptureSquare.c === c) {
          sq.classList.add('square-capture-burst');
        }

        if (this.inCheck && this.board[r][c] === (this.turn === 'w' ? 'K' : 'k')) {
          sq.classList.add('king-in-check');
        }

        const piece = this.board[r][c];
        if (piece) {
          const pieceDiv = document.createElement('div');
          const isSelected = this.selectedSquare && this.selectedSquare.r === r && this.selectedSquare.c === c;
          pieceDiv.className = `chess-piece ${piece === piece.toUpperCase() ? 'piece-white' : 'piece-black'} ${isSelected ? 'piece-selected-lift' : ''}`;
          pieceDiv.innerHTML = PIECE_SVGS[piece] || piece;
          sq.appendChild(pieceDiv);
        }

        sq.addEventListener('click', () => this.onSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }

    this.fitBoardToScreen();
  }

  fitBoardToScreen() {
    const panel = document.querySelector('.chess-meta-panel');
    const boardWrapper = document.querySelector('.chess-board-wrapper');
    const topBox = document.getElementById('chess-box-top');
    const bottomBox = document.getElementById('chess-box-bottom');
    if (!panel || !boardWrapper) return;

    const topH = topBox ? topBox.offsetHeight : 36;
    const botH = bottomBox ? bottomBox.offsetHeight : 36;
    const availH = panel.clientHeight - topH - botH - 12;
    const availW = panel.clientWidth - 8;
    if (availH <= 0 || availW <= 0) return;

    const isExpandedDesktop = window.innerWidth > 640 && !document.body.classList.contains('mobile-bezel-mode');
    const maxCap = isExpandedDesktop ? 480 : 390;
    const size = Math.floor(Math.max(180, Math.min(availW, availH, maxCap)));

    boardWrapper.style.width = size + 'px';
    boardWrapper.style.height = size + 'px';
    boardWrapper.style.maxWidth = size + 'px';
    boardWrapper.style.maxHeight = size + 'px';
  }
}

window.chessGame = new TournamentChessGame();
