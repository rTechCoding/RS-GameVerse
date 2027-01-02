/**
 * Main Application Coordinator
 * Handles Navigation, Modals, Theme Switching, Screen Routing,
 * Leaderboard & Stats rendering, Profile management, and Online Room Sharing with player Name's.
 */ 

class App {
  constructor() {
    this.currentScreen = 'home';
    this.pendingGameType = null;
    this.onlineActionType = 'create'; // 'create' | 'join'
    this.pendingJoinData = null; // { roomCode, gameType, hostName }
    this.isBypassingUnloadPrompt = false; // Flag to allow intentional back-to-home reload without popup
    this.hasPendingRematchRequest = false; // Tracks if local player clicked Re-Match
    this.init();
  }

  init() {
    // Setup Confetti
    const confettiCanvas = document.getElementById('confetti-canvas');
    if (confettiCanvas && window.confettiCannon) {
      window.confettiCannon.init(confettiCanvas);
    }

    // Apply saved settings (default to light mode)
    const settings = window.gameStorage.getSettings();
    this.applyTheme(settings.theme || 'light');
    this.applyFrameMode(settings.frameMode || 'mobile');
    window.soundEngine.setSoundEnabled(settings.sound !== false);
    window.soundEngine.setMusicEnabled(settings.music === true);

    // Setup event listeners
    this.setupNavigation();
    this.setupBackHomeButtons();
    this.setupGameRefreshLock();
    this.setupThemeToggle();
    this.setupSideDrawer();
    this.setupBannerCarousel();
    this.setupNotificationEvents();
    this.setupFriendRequestEvents();
    this.setupSharePlayLinkEvents();
    this.setupSettingsEvents();
    this.setupProfileEvents();
    this.setupRulesGuidesEvents();
    this.setupVideoBannerModal();
    this.setupGameSetupModal();
    this.setupRoomLobbyModal();
    this.setupJoinWithNameModal();
    this.setupAppFrameToggle();
    this.setupMultiplayerLifecycle();
    this.setupFullscreen();
    this.setupLudoBarsToggle();
    this.setupFloatingGameControls();
    this.setupInGameFriendRequests();
    this.setupPostGameDock();

    // Check if opened via invite link (?room=...) to show profile fill immediately!
    this.checkInviteUrlOnStart();

    // Render initial data
    document.body.classList.add('screen-is-home');
    this.updateHomeScreen();
    this.updateProfileScreen();
    this.updateStatsScreen();
    this.updateLeaderboardScreen();
    this.updateFriendRequestsVisibility();

    // Start App Intro Video Loader, then open separate Login / Guest ID page if needed
    this.playAppIntroLoader(() => {
      if (window.authManager && window.authManager.shouldShowLoginAfterLoader()) {
        window.authManager.showLoginOverlay(() => {
          this.updateHomeScreen();
          this.updateProfileScreen();
          this.updateFriendRequestsVisibility();
          if (this._deferredInviteAfterAuth) {
            const inv = this._deferredInviteAfterAuth;
            this._deferredInviteAfterAuth = null;
            this.openJoinGameWithNameModal(inv.room, inv.game, inv.host, inv.format, inv.players);
          }
        });
      } else {
        window.authManager?.pullPendingInboxRequests?.();
        this.updateFriendRequestsVisibility();
        setTimeout(() => window.authManager?.flushQueuedRequestBanners?.(), 350);
      }
    });

    // Visibility change
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && window.soundEngine) {
        window.soundEngine.stopAmbientMusic();
      } else if (!document.hidden && window.soundEngine && window.gameStorage.getSettings().music) {
        window.soundEngine.startAmbientMusic();
      }
    });
  }

  escapeHtml(str) {
    if (window.SecurityShield && typeof window.SecurityShield.escapeHtml === 'function') {
      return window.SecurityShield.escapeHtml(String(str ?? ''));
    }
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  isGameInOnlineMode(gameType) {
    const mp = window.multiplayerManager;
    if (!mp || !mp.isConnected) return false;
    const type = gameType || this.pendingGameType || this.currentScreen;
    if (type === 'ludo') return Boolean(window.ludoGame?.isOnlineRoom);
    if (type === 'tictactoe') return Boolean(window.ticTacToeGame?.mode === 'online');
    if (type === 'chess') return Boolean(window.chessGame?.mode === 'online');
    return Boolean(mp.isMatchStarted);
  }

  /* [PlaySphere Enhancement]: Check if active game or online match is in progress */
  isGameActive() {
    const screen = this.currentScreen;
    if (screen === 'ludo') {
      return Boolean(window.ludoGame && window.ludoGame.gameActive);
    }
    if (screen === 'tictactoe') {
      return Boolean(window.ticTacToeGame && window.ticTacToeGame.gameActive);
    }
    if (screen === 'chess') {
      return Boolean(window.chessGame && window.chessGame.gameActive);
    }
    if (['ludo', 'tictactoe', 'chess'].includes(screen)) {
      if (window.multiplayerManager && window.multiplayerManager.isMatchStarted && window.multiplayerManager.roomCode) {
        return true;
      }
    }
    return false;
  }

  /* [PlaySphere Enhancement]: Central Return-to-Home & Smooth Navigation (No Page Reload) */
  returnToHome(forceReload = false) {
    this.isBypassingUnloadPrompt = true;

    // 1. Notify multiplayer opponent & leave room if active
    if (window.multiplayerManager && window.multiplayerManager.roomCode) {
      const isHost = window.multiplayerManager.isHost;
      const name = isHost ? (window.multiplayerManager.hostName || 'Host') : (window.multiplayerManager.guestName || 'Friend');
      try {
        window.multiplayerManager.sendAction('PLAYER_QUIT_MATCH', {
          sender: isHost ? 'host' : 'guest',
          name,
          reason: 'quit_match'
        });
        window.multiplayerManager.sendAction('PLAYER_LEFT', {
          sender: isHost ? 'host' : 'guest',
          name,
          reason: 'quit_match'
        });
      } catch (err) {
        console.warn('[App] Could not send PLAYER_LEFT:', err);
      }
      try {
        window.multiplayerManager.leaveRoom(false);
      } catch (err) {
        console.warn('[App] Could not leave room:', err);
      }
    }

    // 2. Deactivate game engines & clear active timers
    if (window.ludoGame) {
      window.ludoGame.gameActive = false;
      if (window.ludoGame.turnTimer) clearInterval(window.ludoGame.turnTimer);
      if (window.ludoGame.aiMoveTimeout) clearTimeout(window.ludoGame.aiMoveTimeout);
      if (window.ludoGame.activeStepInterval) clearInterval(window.ludoGame.activeStepInterval);
      if (window.ludoGame.activeReturnInterval) clearInterval(window.ludoGame.activeReturnInterval);
      window.ludoGame.isMovingPawn = false;
    }
    if (window.ticTacToeGame) {
      window.ticTacToeGame.gameActive = false;
    }
    if (window.chessGame) {
      window.chessGame.gameActive = false;
      if (window.chessGame.timerInterval) clearInterval(window.chessGame.timerInterval);
    }

    // 3. Clear active room headers
    ['ludo', 'ttt', 'chess'].forEach(g => this.updateActiveRoomHeader(g, null));

    // 4. Close all modals and remove scroll lock classes
    this.hidePostGameDock?.();
    this._incomingRematchPromptActive = false;
    document.querySelectorAll('.app-modal.open').forEach(m => m.classList.remove('open'));
    document.body.classList.remove('in-game-screen', 'game-scroll-locked', 'game-refresh-locked');
    document.documentElement.classList.remove('game-refresh-locked');

    // 5. Clean URL parameters (removes ?room=... & ?game=...) so invite modal doesn't pop up again
    if (window.history && window.history.replaceState) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    // 6. Smooth instant transition to Home (no browser lock or page reload freeze)
    if (forceReload) {
      window.location.reload();
    } else {
      this.currentScreen = null;
      this.navigate('home');
    }
  }

  /* Check if current active game is in online multiplayer mode */
  isOnlineGameActive() {
    if (window.multiplayerManager && window.multiplayerManager.isConnected && window.multiplayerManager.roomCode) {
      return true;
    }
    if (this.currentScreen === 'ludo' && (window.ludoGame?.isOnlineRoom || window.ludoGame?.mode === 'online')) {
      return true;
    }
    if (this.currentScreen === 'tictactoe' && window.ticTacToeGame?.mode === 'online') {
      return true;
    }
    if (this.currentScreen === 'chess' && window.chessGame?.mode === 'online') {
      return true;
    }
    return false;
  }

  /* [PlaySphere Enhancement]: Central Quit Game Confirmation */
  confirmQuitGame(onQuitConfirmed = null) {
    const isCurrentGame = ['ludo', 'chess', 'tictactoe'].includes(this.currentScreen);
    if (!isCurrentGame) {
      if (onQuitConfirmed) onQuitConfirmed();
      else this.returnToHome(false);
      return;
    }

    // If playing with BOT (AI) or LOCAL (Pass & Play):
    // Automatically OK - return immediately to Home without popup!
    if (!this.isOnlineGameActive()) {
      if (onQuitConfirmed) {
        onQuitConfirmed();
      } else {
        this.returnToHome(false);
      }
      return;
    }

    // ONLY when playing online with friend: apply Quit Game confirmation & notify opponent
    this.showConfirm(
      'Are you sure you want to quit the current match and return to Home? Your game progress will be lost.',
      'Quit Game? 🚪',
      () => {
        if (onQuitConfirmed) {
          onQuitConfirmed();
        } else {
          this.returnToHome(false);
        }
      },
      {
        confirmText: 'Yes, Quit',
        cancelText: 'No, Keep Playing',
        type: 'danger',
        icon: '🚪'
      }
    );
  }

  /* [PlaySphere Enhancement]: Game Mode Viewport (Unconstrained Browser & Smooth Touch) */
  setupGameRefreshLock() {
    // Keep DOM clean - no browser locking or scroll freezing
    document.body.classList.remove('in-game-screen', 'game-scroll-locked', 'game-refresh-locked');
    document.documentElement.classList.remove('game-refresh-locked');
  }

  updateGameLockState() {
    // Unlocked: Allow free browser scrolling and natural touch gestures
  }

  /* [PlaySphere Enhancement]: Wire all explicit Back to Home buttons */
  setupBackHomeButtons() {
    const handleBackClick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.confirmQuitGame();
    };

    ['btn-back-ludo', 'btn-back-ttt', 'btn-back-chess'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.onclick = handleBackClick;
      }
    });

    // Delegated click handler on document to guarantee any click on .btn-back-home or inner icons is captured
    document.addEventListener('click', (e) => {
      const backBtn = e.target.closest('#btn-back-ludo, #btn-back-ttt, #btn-back-chess, .btn-back-home');
      if (backBtn && ['ludo', 'chess', 'tictactoe'].includes(this.currentScreen)) {
        e.preventDefault();
        e.stopPropagation();
        this.confirmQuitGame();
      }
    }, true);
  }

  navigate(screenId) {
    if (this.currentScreen === screenId) return;

    // If currently inside an active online game and navigating away (e.g. to stats/profile):
    const isCurrentGame = ['ludo', 'chess', 'tictactoe'].includes(this.currentScreen);
    const targetIsRoomGame = Boolean(window.multiplayerManager?.gameType && screenId === window.multiplayerManager.gameType);
    if (isCurrentGame && screenId !== this.currentScreen && !targetIsRoomGame && window.multiplayerManager && window.multiplayerManager.roomCode) {
      const isHost = window.multiplayerManager.isHost;
      const name = isHost ? window.multiplayerManager.hostName : window.multiplayerManager.guestName;
      window.multiplayerManager.sendAction('PLAYER_LEFT', {
        sender: isHost ? 'host' : 'guest',
        name,
        reason: 'navigated_to_' + screenId
      });
      // Clear room header indicator and leave room
      ['ludo', 'ttt', 'chess'].forEach(g => this.updateActiveRoomHeader(g, null));
      window.multiplayerManager.leaveRoom(false);
    }

    window.soundEngine.playClick();
    const screens = document.querySelectorAll('.app-screen');
    screens.forEach(s => s.classList.remove('active'));

    const target = document.getElementById(`screen-${screenId}`);
    if (target) {
      target.classList.add('active');
      this.currentScreen = screenId;
    }
    this.updateFriendRequestsVisibility();

    document.body.classList.toggle('screen-is-home', screenId === 'home');

    // Ensure Customizer trigger button is visible ONLY on Home screen
    const customizerTrigger = document.getElementById('bg-customizer-trigger');
    if (customizerTrigger) {
      customizerTrigger.style.setProperty('display', screenId === 'home' ? 'flex' : 'none', 'important');
    }

    // User Rule: When any game is open, show header and hide footer option only
    const isGame = ['ludo', 'tictactoe', 'chess'].includes(screenId);
    document.body.classList.toggle('in-game-screen', isGame);
    document.body.classList.toggle('screen-is-ludo', screenId === 'ludo');

    // Sync Ludo Minimized Bars (Immersive Fit Screen)
    if (screenId === 'ludo') {
      const isMin = localStorage.getItem('gameverse_ludo_bars_minimized') === 'true';
      document.body.classList.toggle('ludo-bars-minimized', isMin);
      const btnBars = document.getElementById('btn-ludo-toggle-bars');
      if (btnBars) {
        btnBars.innerHTML = isMin ? '<i class="fa-solid fa-expand"></i>' : '<i class="fa-solid fa-compress"></i>';
        btnBars.title = isMin ? 'Restore Header & Footer' : 'Minimize Header & Footer (Fit Screen)';
        btnBars.setAttribute('aria-label', btnBars.title);
        btnBars.classList.toggle('active', isMin);
      }
    } else {
      document.body.classList.remove('ludo-bars-minimized');
    }

    // Header Display & Action Mode: Always show header; use game actions for games
    const header = document.getElementById('main-app-header');
    const defaultActions = document.getElementById('header-actions-default');
    const gameActions = document.getElementById('header-actions-game');

    if (header) {
      header.style.display = 'flex';
      if (isGame) {
        if (defaultActions) defaultActions.style.display = 'none';
        if (gameActions) gameActions.style.display = 'flex';
      } else {
        if (defaultActions) defaultActions.style.display = 'flex';
        if (gameActions) gameActions.style.display = 'none';
      }
    }

    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach((item, idx) => {
      if (item.dataset.screen === screenId) {
        item.classList.add('active');
        const navBar = document.getElementById('app-bottom-nav') || document.querySelector('.app-bottom-nav');
        if (navBar) navBar.setAttribute('data-active-idx', String(item.dataset.navIdx ?? idx));
      } else {
        item.classList.remove('active');
      }
    });
    if (!isGame) {
      this.updateBottomNavWave(this._pendingClickedNavEl || null);
      this._pendingClickedNavEl = null;
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => this.updateBottomNavWave());
      }
    }

    // Close floating game controls menu on screen change
    const fabMenu = document.getElementById('floating-controls-menu');
    const fabTrigger = document.getElementById('btn-fab-game-toggle');
    if (fabMenu) fabMenu.classList.remove('open');
    if (fabTrigger) {
      fabTrigger.classList.remove('open');
      fabTrigger.setAttribute('aria-expanded', 'false');
    }

    this.updateInGameFriendRequestButtons();

    if (screenId === 'home') this.updateHomeScreen();
    if (screenId === 'stats') this.updateStatsScreen();
    if (screenId === 'leaderboard') this.updateLeaderboardScreen();
    if (screenId === 'profile') this.updateProfileScreen();
    if (screenId === 'settings') this.syncSettingsUI();
    if (screenId === 'tictactoe' && window.ticTacToeGame) {
      if (!window.ticTacToeGame.gameActive && window.ticTacToeGame.board.every(c => c === null)) {
        window.ticTacToeGame.setup({ mode: 'ai', difficulty: 'medium' });
      } else {
        window.ticTacToeGame.render();
      }
    }
    if (screenId === 'chess' && window.chessGame) {
      window.chessGame.fitBoardToScreen();
      setTimeout(() => window.chessGame?.fitBoardToScreen(), 60);
    }

    if (target) target.scrollTop = 0;
  }

  triggerNavClickAnimation(itemEl) {
    if (!itemEl || !itemEl.classList?.contains('nav-item')) return;
    document.querySelectorAll('.app-bottom-nav .nav-item.nav-just-clicked').forEach(btn => {
      btn.classList.remove('nav-just-clicked');
    });
    void itemEl.offsetWidth;
    itemEl.classList.add('nav-just-clicked');
    clearTimeout(this._navClickAnimTimer);
    this._navClickAnimTimer = setTimeout(() => {
      itemEl.classList.remove('nav-just-clicked');
    }, 540);
  }

  updateBottomNavWave(clickedEl = null) {
    const navBar = document.getElementById('app-bottom-nav') || document.querySelector('.app-bottom-nav');
    const bump = document.getElementById('nav-wave-bump');
    if (!navBar || !bump) return;

    const activeItem = navBar.querySelector('.nav-item.active');
    if (!activeItem) return;

    const navWidth = navBar.offsetWidth || 0;
    const itemWidth = activeItem.offsetWidth || 0;
    const bumpWidth = bump.offsetWidth || 78;
    if (navWidth > 0 && itemWidth > 0) {
      const centerX = activeItem.offsetLeft + itemWidth / 2;
      const offsetX = Math.max(4, Math.min(navWidth - bumpWidth - 4, centerX - bumpWidth / 2));
      bump.style.transform = `translateX(${offsetX.toFixed(1)}px)`;
    } else {
      const items = Array.from(navBar.querySelectorAll('.nav-item'));
      const idx = Math.max(0, items.indexOf(activeItem));
      navBar.setAttribute('data-active-idx', String(idx));
    }

    if (clickedEl) {
      this.triggerNavClickAnimation(clickedEl);
    }
  }

  setupNavigation() {
    if (!this._navResizeBound) {
      this._navResizeBound = true;
      window.addEventListener('resize', () => this.updateBottomNavWave());
    }
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => this.updateBottomNavWave());
    }

    document.querySelectorAll('[data-navigate]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const screen = el.getAttribute('data-navigate');

        if (el.classList.contains('nav-item')) {
          if (screen === this.currentScreen) {
            this._pendingClickedNavEl = null;
            this.triggerNavClickAnimation(el);
            this.updateBottomNavWave();
            window.soundEngine?.playClick?.();
          } else {
            this._pendingClickedNavEl = el;
          }
        }

        // Settings trigger opens the top-left GameVerse Settings Drawer
        if (screen === 'settings') {
          const drawer = document.getElementById('gv-side-drawer');
          const backdrop = document.getElementById('gv-side-drawer-backdrop');
          if (drawer && backdrop) {
            drawer.classList.add('open');
            backdrop.classList.add('open');
            this.syncDrawerControls();
            window.soundEngine?.playClick();
          }
          return;
        }

        // If back buttons clicked, handled specifically by setupBackHomeButtons
        if (['btn-back-ludo', 'btn-back-ttt', 'btn-back-chess'].includes(el.id)) {
          return;
        }

        // If navigating away from an active game, prompt confirmation before quitting
        if (['ludo', 'chess', 'tictactoe'].includes(this.currentScreen)) {
          if (screen === 'home') {
            this.confirmQuitGame();
          } else if (screen !== this.currentScreen) {
            this.confirmQuitGame(() => {
              this.returnToHome(false);
              this.navigate(screen);
            });
          }
          return;
        }

        this.navigate(screen);
      });
    });

    // Global delegated click handler for all game launch elements
    document.addEventListener('click', (e) => {
      const launchBtn = e.target.closest('[data-launch-game]');
      if (launchBtn) {
        e.preventDefault();
        e.stopPropagation();
        const game = launchBtn.getAttribute('data-launch-game');
        if (game) {
          this.launchGameWithAnimation(game);
        }
      }
    });
  }

  setupThemeToggle() {
    const toggles = document.querySelectorAll('.theme-toggle-btn, #btn-header-theme, #btn-header-game-theme');
    toggles.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        this.applyTheme(next, true);
        window.soundEngine.playClick();
      });
    });
  }

  applyTheme(theme, isUserAction = false) {
    if (isUserAction) {
      localStorage.setItem('playsphere_theme_customized', 'true');
    }
    document.documentElement.setAttribute('data-theme', theme);
    document.body.classList.toggle('light-theme', theme === 'light');
    window.gameStorage.updateSettings({ theme });
    const themeIcon = document.getElementById('theme-icon');
    if (themeIcon) {
      themeIcon.textContent = theme === 'dark' ? '🌙' : '☀️';
    }
    const headerToggleIcon = document.getElementById('theme-toggle-icon');
    if (headerToggleIcon) {
      headerToggleIcon.textContent = theme === 'dark' ? '🌙' : '☀️';
    }
    const headerGameThemeIcon = document.getElementById('header-game-theme-icon');
    if (headerGameThemeIcon) {
      headerGameThemeIcon.className = theme === 'dark' ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
    }
    const themeSelect = document.getElementById('setting-theme-select');
    if (themeSelect) themeSelect.value = theme;
    const drawerThemeSelect = document.getElementById('drawer-theme-select');
    if (drawerThemeSelect) drawerThemeSelect.value = theme;
  }

  setupFullscreen() {
    const toggleFs = (e) => {
      e?.preventDefault();
      window.soundEngine?.playClick();
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const root = document.documentElement;
        if (root.requestFullscreen) {
          root.requestFullscreen().catch(err => console.warn('Fullscreen request blocked', err));
        } else if (root.webkitRequestFullscreen) {
          root.webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(err => console.warn(err));
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      }
    };
    document.getElementById('btn-ludo-fullscreen')?.addEventListener('click', toggleFs);
    document.getElementById('btn-ttt-fullscreen')?.addEventListener('click', toggleFs);
    document.getElementById('btn-chess-fullscreen')?.addEventListener('click', toggleFs);

    const fabFs = document.getElementById('btn-fab-fullscreen');
    if (fabFs) {
      fabFs.addEventListener('click', (e) => {
        toggleFs(e);
        const menu = document.getElementById('floating-controls-menu');
        const trigger = document.getElementById('btn-fab-game-toggle');
        if (menu) menu.classList.remove('open');
        if (trigger) {
          trigger.classList.remove('open');
          trigger.setAttribute('aria-expanded', 'false');
        }
      });
    }

    const syncFsIcon = () => {
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      if (fabFs) {
        fabFs.innerHTML = isFs ? '<i class="fa-solid fa-compress"></i>' : '<i class="fa-solid fa-expand"></i>';
        fabFs.title = isFs ? 'Exit Fullscreen' : 'Toggle Fullscreen';
        fabFs.setAttribute('aria-label', fabFs.title);
      }
    };
    document.addEventListener('fullscreenchange', syncFsIcon);
    document.addEventListener('webkitfullscreenchange', syncFsIcon);
  }

  setupFloatingGameControls() {
    const trigger = document.getElementById('btn-fab-game-toggle');
    const menu = document.getElementById('floating-controls-menu');

    if (!trigger || !menu) return;

    const toggleMenu = (forceState) => {
      const willOpen = typeof forceState === 'boolean' ? forceState : !menu.classList.contains('open');
      menu.classList.toggle('open', willOpen);
      trigger.classList.toggle('open', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (willOpen) {
        window.soundEngine?.playClick();
      }
    };

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleMenu();
    });

    // Close when clicking outside
    document.addEventListener('click', (e) => {
      if (menu.classList.contains('open')) {
        const path = e.composedPath ? e.composedPath() : [];
        if (!path.includes(menu) && !path.includes(trigger)) {
          toggleMenu(false);
        }
      }
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        toggleMenu(false);
      }
    });
  }

  // =========================================================================
  // In-Game Human Friend Request Button & Live Opponent Notification Banner
  // (Only enabled when playing vs a Real Human; Bots are strictly blocked)
  // =========================================================================
  isPlayingRealHumanOpponent() {
    const mp = window.multiplayerManager;
    if (!mp || !mp.connected || !mp.roomCode) return false;
    const screen = this.currentScreen;
    if (screen === 'chess' && window.chessGame?.mode !== 'online') return false;
    if (screen === 'tictactoe' && window.ticTacToeGame?.mode !== 'online') return false;
    if (screen === 'ludo' && !window.ludoGame?.isOnlineRoom) return false;
    const oppName = mp.isHost ? mp.guestName : mp.hostName;
    if (/\b(bot|cpu|ai|computer)\b/i.test(String(oppName || ''))) return false;
    return true;
  }

  updateInGameFriendRequestButtons() {
    const mp = window.multiplayerManager;
    const isRealHuman = this.isPlayingRealHumanOpponent();
    const oppName = mp ? (mp.isHost ? mp.guestName : mp.hostName) : '';
    const oppPlayerId = mp?.opponentPlayerId || '';
    const alreadyFriend = isRealHuman && window.gameStorage?.isAlreadyFriend?.(oppName, oppPlayerId, mp?.roomCode);
    const alreadySent = Boolean(isRealHuman && this._sentRoomFriendRequestCode === mp?.roomCode);

    ['btn-ludo-add-friend', 'btn-ttt-add-friend', 'btn-chess-add-friend'].forEach(btnId => {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      if (!isRealHuman || alreadyFriend) {
        btn.classList.add('is-hidden-btn');
        btn.hidden = true;
        btn.style.setProperty('display', 'none', 'important');
        btn.classList.remove('is-sent', 'is-friend');
        return;
      }
      btn.classList.remove('is-hidden-btn');
      btn.hidden = false;
      btn.style.setProperty('display', 'inline-flex', 'important');
      btn.classList.remove('is-friend');
      btn.classList.toggle('is-sent', Boolean(alreadySent));
      if (alreadySent) {
        btn.innerHTML = '<i class="fa-solid fa-user-clock"></i>';
        btn.title = `Friend Request Sent to ${oppName || 'Opponent'}`;
      } else {
        btn.innerHTML = '<i class="fa-solid fa-user-plus"></i>';
        btn.title = `Send Friend Request to ${oppName || 'Opponent'}`;
      }
    });
  }

  setupInGameFriendRequests() {
    this._sentRoomFriendRequestCode = null;
    this._ingameNotifTimer = null;

    ['btn-ludo-add-friend', 'btn-ttt-add-friend', 'btn-chess-add-friend'].forEach(btnId => {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (!this.isPlayingRealHumanOpponent()) {
          this.showToast('🤖 Bot opponents cannot receive friend requests! Play online with a real human.', 'warning');
          return;
        }
        const mp = window.multiplayerManager;
        const oppName = (mp.isHost ? mp.guestName : mp.hostName) || 'Opponent';
        if (window.gameStorage?.isAlreadyFriend?.(oppName, mp.opponentPlayerId, mp.roomCode)) {
          this.showToast(`✅ You and ${oppName} are already friends!`, 'info');
          return;
        }
        if (this._sentRoomFriendRequestCode === mp.roomCode) {
          this.showToast(`⏳ Friend request already sent to ${oppName}.`, 'info');
          return;
        }

        const profile = window.gameStorage?.getProfile?.() || {};
        const reqId = `hreq_${Date.now()}`;
        const reqPayload = {
          requestId: reqId,
          playerId: window.gameStorage?.getHumanPlayerId?.() || '',
          peerId: mp.isHost ? mp.hostPeerId : mp.guestPeerId,
          roomCode: mp.roomCode,
          name: profile.name || 'Player',
          avatar: profile.avatar || 'boy_hoodie',
          level: typeof profile.level === 'number' ? profile.level : 0,
          badge: profile.accountType === 'guest' ? 'Guest Player' : 'Verified Player',
          verifiedHuman: true,
          isBot: false
        };
        mp.sendAction('FRIEND_REQUEST_HUMAN', reqPayload);
        if (mp.opponentPlayerId && window.authManager) {
          window.authManager.sendToPlayer(mp.opponentPlayerId, {
            type: 'HUMAN_FRIEND_REQUEST',
            requestId: reqId,
            targetPlayerId: mp.opponentPlayerId,
            fromPlayerId: reqPayload.playerId,
            fromName: reqPayload.name,
            fromAvatar: reqPayload.avatar,
            fromLevel: reqPayload.level,
            fromAccountType: profile.accountType || 'human',
            verifiedHuman: true,
            isBot: false
          }, true);
        }
        this._sentRoomFriendRequestCode = mp.roomCode;
        this.updateInGameFriendRequestButtons();
        window.soundEngine?.playSuccess?.();
        this.showToast(`👤 Friend request sent to ${oppName}!`, 'success');
      });
    });

    const declineBtn = document.getElementById('btn-ingame-notif-decline');
    if (declineBtn) {
      declineBtn.addEventListener('click', () => {
        const banner = document.getElementById('ingame-friend-notif-banner');
        const reqId = banner?.getAttribute('data-req-id');
        if (reqId && window.gameStorage) {
          window.gameStorage.declineFriendRequest(reqId);
          this.refreshFriendModalUI?.();
          this.updateFriendRequestsVisibility?.();
        }
        banner?.classList.remove('open');
        if (this._ingameNotifTimer) clearTimeout(this._ingameNotifTimer);
      });
    }
  }

  showInGameFriendRequestNotification(request) {
    if (!request || request.isBot) return;
    const banner = document.getElementById('ingame-friend-notif-banner');
    const avatarEl = document.getElementById('ingame-notif-avatar');
    const titleEl = document.getElementById('ingame-notif-title');
    const descEl = document.getElementById('ingame-notif-desc');
    const acceptBtn = document.getElementById('btn-ingame-notif-accept');
    const declineBtn = document.getElementById('btn-ingame-notif-decline');
    if (!banner) return;

    banner.setAttribute('data-req-id', request.id);
    if (avatarEl && window.GameVerseAvatars) {
      avatarEl.innerHTML = window.GameVerseAvatars.render(request.avatar || 'boy_hoodie', request.name || 'Player');
    }
    if (titleEl) titleEl.textContent = `Friend Request from ${request.name} 👤`;
    if (descEl) {
      descEl.textContent = request.playerId
        ? `Real player (${request.playerId}) wants to be your friend!`
        : 'Your online opponent wants to add you as a friend!';
    }
    if (acceptBtn) {
      acceptBtn.style.display = 'inline-flex';
      acceptBtn.onclick = () => {
        const accepted = window.gameStorage?.acceptFriendRequest(request.id);
        if (accepted) {
          window.authManager?.notifyRequestAccepted?.(accepted);
          window.soundEngine?.playSuccess?.();
          this.refreshFriendModalUI?.();
          this.updateFriendRequestsVisibility?.();
          this.updateInGameFriendRequestButtons();
          this.showToast(`🎉 Accepted ${accepted.name}! Added to Friends.`, 'success');
        }
        banner.classList.remove('open');
        if (this._ingameNotifTimer) clearTimeout(this._ingameNotifTimer);
      };
    }
    if (declineBtn) declineBtn.style.display = 'inline-flex';

    banner.classList.add('open');
    this.refreshNotificationsUI?.();
    this.refreshFriendModalUI?.();
    this.updateFriendRequestsVisibility?.();

    // If Friends modal is currently open on the receiver's screen, auto-switch to Incoming Requests tab!
    const friendModal = document.getElementById('modal-friend-requests');
    if (friendModal && friendModal.classList.contains('open')) {
      document.getElementById('tab-btn-requests')?.click();
    }

    this.showToast(`👤 Friend Request from ${request.name}!`, 'info');
    window.soundEngine?.playSuccess?.();
    if (this._ingameNotifTimer) clearTimeout(this._ingameNotifTimer);
    this._ingameNotifTimer = setTimeout(() => {
      banner.classList.remove('open');
    }, 12000);
  }

  showInGameFriendAcceptedNotification(friend) {
    if (!friend || friend.isBot) return;
    const banner = document.getElementById('ingame-friend-notif-banner');
    const avatarEl = document.getElementById('ingame-notif-avatar');
    const titleEl = document.getElementById('ingame-notif-title');
    const descEl = document.getElementById('ingame-notif-desc');
    const acceptBtn = document.getElementById('btn-ingame-notif-accept');
    const declineBtn = document.getElementById('btn-ingame-notif-decline');
    if (!banner) return;

    banner.removeAttribute('data-req-id');
    if (avatarEl && window.GameVerseAvatars) {
      avatarEl.innerHTML = window.GameVerseAvatars.render(friend.avatar || 'boy_hoodie', friend.name || 'Player');
    }
    if (titleEl) titleEl.textContent = 'Friend Request Accepted 🤝';
    if (descEl) descEl.textContent = `${friend.name} is now your GameVerse friend!`;
    if (acceptBtn) acceptBtn.style.display = 'none';
    if (declineBtn) declineBtn.style.display = 'inline-flex';

    banner.classList.add('open');
    this.refreshNotificationsUI?.();
    this.refreshFriendModalUI?.();
    this.updateFriendRequestsVisibility?.();

    // If Friends modal is currently open on the receiver's screen, auto-switch to Incoming Requests tab!
    const friendModal = document.getElementById('modal-friend-requests');
    if (friendModal && friendModal.classList.contains('open')) {
      document.getElementById('tab-btn-requests')?.click();
    }

    this.showToast(`👤 Friend Request from ${request.name}!`, 'info');
    window.soundEngine?.playSuccess?.();
    if (this._ingameNotifTimer) clearTimeout(this._ingameNotifTimer);
    this._ingameNotifTimer = setTimeout(() => {
      banner.classList.remove('open');
    }, 6000);
  }

  setupLudoBarsToggle() {
    const btn = document.getElementById('btn-ludo-toggle-bars');
    const updateBtn = (isMin) => {
      if (!btn) return;
      btn.innerHTML = isMin ? '<i class="fa-solid fa-expand"></i>' : '<i class="fa-solid fa-compress"></i>';
      btn.title = isMin ? 'Restore Header & Footer' : 'Minimize Header & Footer (Fit Screen)';
      btn.setAttribute('aria-label', btn.title);
      btn.classList.toggle('active', isMin);
    };

    const saved = localStorage.getItem('gameverse_ludo_bars_minimized') === 'true';
    if (saved && this.currentScreen === 'ludo') {
      document.body.classList.add('ludo-bars-minimized');
    }
    updateBtn(document.body.classList.contains('ludo-bars-minimized'));

    btn?.addEventListener('click', (e) => {
      e?.preventDefault();
      window.soundEngine?.playClick();
      const isMin = document.body.classList.toggle('ludo-bars-minimized');
      localStorage.setItem('gameverse_ludo_bars_minimized', isMin ? 'true' : 'false');
      updateBtn(isMin);
      this.showToast(
        isMin ? '📱 Fit Screen: Header & Footer Minimized' : '📱 Normal View: Header & Footer Restored',
        'info'
      );
    });
  }

  setupAppFrameToggle() {
    const frameBtn = document.getElementById('btn-toggle-frame');
    if (frameBtn) {
      frameBtn.addEventListener('click', () => {
        const isMobile = document.body.classList.contains('mobile-bezel-mode');
        this.applyFrameMode(isMobile ? 'desktop' : 'mobile');
        window.soundEngine.playClick();
      });
    }
  }

  applyFrameMode(mode) {
    if (mode === 'mobile') {
      document.body.classList.add('mobile-bezel-mode');
    } else {
      document.body.classList.remove('mobile-bezel-mode');
    }
    window.gameStorage.updateSettings({ frameMode: mode });
    const label = mode === 'mobile' ? '📱 Mobile View' : '💻 Expanded View';
    const frameBtn = document.getElementById('btn-toggle-frame');
    if (frameBtn) {
      frameBtn.innerHTML = label;
    }
    const drawerFrameBtn = document.getElementById('drawer-btn-toggle-frame');
    if (drawerFrameBtn) {
      drawerFrameBtn.innerHTML = label;
    }
  }

  /* GameVerse Top-Left Side Drawer (Settings & All Game Setup) */
  setupSideDrawer() {
    const drawer = document.getElementById('gv-side-drawer');
    const backdrop = document.getElementById('gv-side-drawer-backdrop');
    const openBtns = document.querySelectorAll('#btn-side-menu, #btn-header-settings, #btn-header-game-settings, [data-open-drawer]');
    const closeBtn = document.getElementById('btn-close-side-drawer');

    const openDrawer = () => {
      if (drawer && backdrop) {
        drawer.classList.add('open');
        backdrop.classList.add('open');
        this.syncDrawerControls();
        window.soundEngine?.playClick();
      }
    };

    const closeDrawer = () => {
      if (drawer && backdrop) {
        drawer.classList.remove('open');
        backdrop.classList.remove('open');
      }
    };

    openBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openDrawer();
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    // Sound toggle in drawer
    const soundToggle = document.getElementById('drawer-setting-sound');
    if (soundToggle) {
      soundToggle.addEventListener('change', (e) => {
        window.soundEngine.setSoundEnabled(e.target.checked);
        window.gameStorage.updateSettings({ sound: e.target.checked });
      });
    }

    // Music toggle in drawer
    const musicToggle = document.getElementById('drawer-setting-music');
    if (musicToggle) {
      musicToggle.addEventListener('change', (e) => {
        window.soundEngine.setMusicEnabled(e.target.checked);
        window.gameStorage.updateSettings({ music: e.target.checked });
      });
    }

    // Theme select in drawer
    const themeSelect = document.getElementById('drawer-theme-select');
    if (themeSelect) {
      themeSelect.addEventListener('change', (e) => {
        this.applyTheme(e.target.value, true);
      });
    }

    // Frame toggle in drawer
    const frameBtn = document.getElementById('drawer-btn-toggle-frame');
    if (frameBtn) {
      frameBtn.addEventListener('click', () => {
        const isMobile = document.body.classList.contains('mobile-bezel-mode');
        this.applyFrameMode(isMobile ? 'desktop' : 'mobile');
        window.soundEngine?.playClick();
      });
    }

    // Quick Game Setup cards inside drawer
    drawer?.querySelectorAll('.drawer-setup-card').forEach(card => {
      card.addEventListener('click', () => {
        const game = card.getAttribute('data-launch-game');
        closeDrawer();
        this.launchGameWithAnimation(game);
      });
    });

    // Profile chip inside drawer
    drawer?.querySelector('.drawer-profile-chip')?.addEventListener('click', () => {
      closeDrawer();
      this.navigate('profile');
    });

    // Rules & Game Guide buttons inside drawer
    const rulesHubBtn = document.getElementById('drawer-btn-rules-hub');
    if (rulesHubBtn) {
      rulesHubBtn.addEventListener('click', () => {
        closeDrawer();
        this.openRulesGuideModal('xp');
      });
    }

    const ludoRulesBtn = document.getElementById('drawer-btn-ludo-rules');
    if (ludoRulesBtn) {
      ludoRulesBtn.addEventListener('click', () => {
        closeDrawer();
        this.openRulesGuideModal('ludo');
      });
    }

    const chessGuideBtn = document.getElementById('drawer-btn-chess-guide');
    if (chessGuideBtn) {
      chessGuideBtn.addEventListener('click', () => {
        closeDrawer();
        this.openRulesGuideModal('chess');
      });
    }

    // Switch Account / Open Login Page in drawer
    const logoutBtn = document.getElementById('drawer-btn-logout-auth');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        closeDrawer();
        window.authManager?.logout();
      });
    }

    // Reset stats in drawer
    const resetBtn = document.getElementById('drawer-btn-reset-stats');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        closeDrawer();
        this.showConfirm(
          'Are you sure you want to reset all game statistics, match records, and XP? This action is permanent.',
          'Reset Game Records? 🗑️',
          () => {
            window.gameStorage.resetAllStats();
            this.updateHomeScreen();
            this.updateProfileScreen();
            this.updateStatsScreen();
            this.updateLeaderboardScreen();
    this.updateFriendRequestsVisibility();
            this.showToast('All game statistics have been reset.', 'info');
          }
        );
      });
    }
  }

  syncDrawerControls() {
    const settings = window.gameStorage.getSettings();
    const profile = window.gameStorage.getProfile();

    const soundToggle = document.getElementById('drawer-setting-sound');
    if (soundToggle) soundToggle.checked = settings.sound !== false;

    const musicToggle = document.getElementById('drawer-setting-music');
    if (musicToggle) musicToggle.checked = settings.music === true;

    const themeSelect = document.getElementById('drawer-theme-select');
    if (themeSelect) themeSelect.value = settings.theme || 'light';

    const frameBtn = document.getElementById('drawer-btn-toggle-frame');
    if (frameBtn) {
      const isMobile = document.body.classList.contains('mobile-bezel-mode');
      frameBtn.textContent = isMobile ? '📱 Mobile View' : '💻 Expanded View';
    }

    const nameEl = document.getElementById('drawer-user-name');
    const levelEl = document.getElementById('drawer-user-level');
    const avatarEl = document.getElementById('drawer-avatar-container');
    if (nameEl) nameEl.textContent = profile.name || 'Rahat 11';
    if (levelEl) levelEl.textContent = profile.level ?? 0;
    if (avatarEl && window.GameVerseAvatars) {
      avatarEl.innerHTML = window.GameVerseAvatars.render(profile.avatar || 'boy_hoodie', profile.name || 'Rahat 11');
    }
  }

  /* Notification Bell Popup System & Auto-Delete after 1 minute */
  setupNotificationEvents() {
    const notifBtn = document.getElementById('btn-notifications');
    const modal = document.getElementById('modal-notifications');
    const closeBtn = document.getElementById('btn-close-notif-modal');
    const dismissBtn = document.getElementById('btn-dismiss-notif');
    const markReadBtn = document.getElementById('btn-mark-all-read');
    const deleteNowBtn = document.getElementById('btn-delete-notifs-now');
    const autoDelBar = document.getElementById('notif-auto-delete-bar');
    const autoDelSec = document.getElementById('notif-delete-sec');
    const backdrop = document.getElementById('notif-modal-backdrop');

    const renderNotifications = () => {
      const itemsList = document.getElementById('notif-items-list');
      const badge = document.getElementById('header-notif-badge');
      const modalCount = document.getElementById('modal-notif-count');
      const notifs = window.gameStorage.getNotifications();
      const unreadCount = notifs.filter(n => !n.read).length;

      if (badge) {
        badge.textContent = unreadCount;
        badge.style.display = unreadCount > 0 ? 'flex' : 'none';
      }
      if (modalCount) {
        modalCount.textContent = `${unreadCount} New`;
      }

      if (!itemsList) return;

      if (notifs.length === 0) {
        itemsList.innerHTML = `
          <div class="notif-empty-state">
            <i class="fa-solid fa-bell-slash"></i>
            <h4>All Caught Up!</h4>
            <p>You have no notifications. All previous alerts were automatically cleared.</p>
          </div>
        `;
        if (autoDelBar) autoDelBar.style.display = 'none';
        return;
      }

      const dateHintHtml = `<div class="notif-swipe-hint"><i class="fa-solid fa-arrow-left"></i> Slide notification right-to-left to delete</div>`;
      itemsList.innerHTML = dateHintHtml + notifs.map(n => {
        const pendingReq = (n.type === 'friend' && n.requestId)
          ? window.gameStorage.getFriendRequests().find(r => r.id === n.requestId)
          : null;
        const formattedDateTime = n.createdAt
          ? window.gameStorage.formatNotificationDateTime(n.createdAt)
          : (n.time && n.time !== 'Just now' ? n.time : window.gameStorage.formatNotificationDateTime(Date.now()));
        const actionHtml = pendingReq ? `
          <div class="notif-friend-inline-actions">
            <button type="button" class="btn-ingame-accept" data-accept-id="${pendingReq.id}">✓ Accept</button>
            <button type="button" class="btn-ingame-decline" data-decline-id="${pendingReq.id}">✕ Decline</button>
          </div>
        ` : '';
        return `
        <div class="notif-swipe-item" data-notif-id="${this.escapeHtml(n.id)}">
          <div class="notif-swipe-actions">
            <button type="button" class="notif-swipe-delete-btn" data-delete-notif-id="${this.escapeHtml(n.id)}" title="Delete Notification" aria-label="Delete Notification">
              <i class="fa-solid fa-trash-can"></i>
              <span>Delete</span>
            </button>
          </div>
          <div class="notif-card notif-swipe-card ${n.read ? '' : 'unread'}" data-notif-id="${this.escapeHtml(n.id)}">
            <div class="notif-card-icon icon-${n.type}">
              <i class="fa-solid ${n.icon}"></i>
            </div>
            <div class="notif-card-content">
              <div class="notif-card-top">
                <span class="notif-tag tag-${n.type}">${n.tag}</span>
                <span class="notif-time"><i class="fa-regular fa-clock"></i> ${this.escapeHtml(formattedDateTime)}</span>
              </div>
              <h4>${n.title}</h4>
              <p>${n.desc}</p>
              ${actionHtml}
            </div>
            ${n.read ? '' : '<div class="notif-unread-dot"></div>'}
          </div>
        </div>
      `;
      }).join('');

      // Auto-delete countdown bar stays hidden (read notifications remain normal until swiped to delete)
      if (autoDelBar) autoDelBar.style.display = 'none';
    };

    const itemsListEl = document.getElementById('notif-items-list');
    if (itemsListEl && !itemsListEl.dataset.swipeBound) {
      itemsListEl.dataset.swipeBound = '1';
      let activeDrag = null;

      const closeOtherSwipes = (exceptItem = null) => {
        itemsListEl.querySelectorAll('.notif-swipe-item.swiped-open').forEach(el => {
          if (el !== exceptItem) {
            el.classList.remove('swiped-open');
            const c = el.querySelector('.notif-swipe-card');
            if (c) c.style.transform = '';
          }
        });
      };

      const startDrag = (clientX, clientY, target) => {
        if (target.closest('.notif-swipe-delete-btn') || target.closest('.btn-ingame-accept') || target.closest('.btn-ingame-decline')) {
          return;
        }
        const item = target.closest('.notif-swipe-item');
        const card = item?.querySelector('.notif-swipe-card');
        if (!item || !card) return;
        activeDrag = {
          item,
          card,
          startX: clientX,
          startY: clientY,
          baseOffset: item.classList.contains('swiped-open') ? -74 : 0,
          currentOffset: item.classList.contains('swiped-open') ? -74 : 0,
          lockedAxis: null
        };
      };

      const moveDrag = (clientX, clientY, e) => {
        if (!activeDrag) return;
        const dx = clientX - activeDrag.startX;
        const dy = clientY - activeDrag.startY;
        if (!activeDrag.lockedAxis) {
          if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
          activeDrag.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
          if (activeDrag.lockedAxis === 'x') {
            closeOtherSwipes(activeDrag.item);
            activeDrag.card.classList.add('is-dragging');
          }
        }
        if (activeDrag.lockedAxis !== 'x') {
          activeDrag = null;
          return;
        }
        if (e && e.cancelable) e.preventDefault();
        const nextOffset = Math.max(-88, Math.min(0, activeDrag.baseOffset + dx));
        activeDrag.currentOffset = nextOffset;
        activeDrag.card.style.transform = `translateX(${nextOffset}px)`;
      };

      const endDrag = () => {
        if (!activeDrag) return;
        const { item, card, currentOffset } = activeDrag;
        card.classList.remove('is-dragging');
        card.style.transform = '';
        if (currentOffset <= -32) {
          closeOtherSwipes(item);
          item.classList.add('swiped-open');
        } else {
          item.classList.remove('swiped-open');
        }
        activeDrag = null;
      };

      itemsListEl.addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        if (t) startDrag(t.clientX, t.clientY, e.target);
      }, { passive: true });
      itemsListEl.addEventListener('touchmove', (e) => {
        const t = e.touches[0];
        if (t) moveDrag(t.clientX, t.clientY, e);
      }, { passive: false });
      itemsListEl.addEventListener('touchend', endDrag);
      itemsListEl.addEventListener('touchcancel', endDrag);

      itemsListEl.addEventListener('mousedown', (e) => {
        if (e.button === 0) startDrag(e.clientX, e.clientY, e.target);
      });
      window.addEventListener('mousemove', (e) => {
        if (activeDrag) moveDrag(e.clientX, e.clientY, e);
      });
      window.addEventListener('mouseup', () => {
        if (activeDrag) endDrag();
      });

      itemsListEl.addEventListener('click', (e) => {
        const delBtn = e.target.closest('.notif-swipe-delete-btn');
        if (!delBtn) return;
        e.preventDefault();
        e.stopPropagation();
        window.soundEngine?.playClick();
        const notifId = delBtn.getAttribute('data-delete-notif-id');
        if (!notifId) return;
        const swipeItem = delBtn.closest('.notif-swipe-item');

        this.showConfirm(
          'Are you sure you want to delete this notification?',
          'Delete Notification? 🗑️',
          () => {
            window.gameStorage.deleteNotification(notifId);
            renderNotifications();
            this.showToast('Notification deleted! 🗑️', 'info');
          },
          {
            type: 'danger',
            icon: '🗑️',
            confirmText: 'Yes, Delete',
            cancelText: 'Cancel',
            onCancel: () => {
              swipeItem?.classList.remove('swiped-open');
            }
          }
        );
      });
    }

    this.refreshNotificationsUI = renderNotifications;
    renderNotifications();

    if (notifBtn && modal) {
      notifBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.soundEngine?.playClick();
        window.authManager?.pullPendingInboxRequests?.();
        renderNotifications();
        modal.classList.add('open');
      });
    }

    const closeModal = () => {
      window.soundEngine?.playClick();
      modal?.classList.remove('open');
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (dismissBtn) dismissBtn.addEventListener('click', closeModal);
    if (backdrop) backdrop.addEventListener('click', closeModal);

    /* Auto-delete after 1 minute commented out: Mark All as Read converts unread highlight to normal
    const startAutoDeleteCountdown = () => {
      if (this.notifCountdownInterval) clearInterval(this.notifCountdownInterval);
      if (autoDelBar) autoDelBar.style.display = 'flex';

      const updateCountdown = () => {
        const remaining = window.gameStorage.getNotifRemainingSeconds();
        if (autoDelSec) autoDelSec.textContent = remaining;
        if (remaining <= 0) {
          clearInterval(this.notifCountdownInterval);
          this.notifCountdownInterval = null;
          window.gameStorage.clearReadNotifications();
          renderNotifications();
          this.showToast('All read notifications automatically cleared! 🧹', 'info');
        }
      };

      updateCountdown();
      this.notifCountdownInterval = setInterval(updateCountdown, 1000);
    };

    if (window.gameStorage.getNotifRemainingSeconds() > 0) {
      startAutoDeleteCountdown();
    }
    */

    if (markReadBtn) {
      markReadBtn.addEventListener('click', () => {
        window.soundEngine?.playClick();
        window.gameStorage.markAllNotificationsRead();
        renderNotifications();
        this.showToast('All notifications marked as read! ✓', 'success');
      });
    }

    if (deleteNowBtn) {
      deleteNowBtn.addEventListener('click', () => {
        window.soundEngine?.playClick();
        if (this.notifCountdownInterval) clearInterval(this.notifCountdownInterval);
        this.notifCountdownInterval = null;
        window.gameStorage.clearReadNotifications();
        renderNotifications();
        this.showToast('Read notifications deleted! 🗑️', 'info');
      });
    }
  }

  /* Update visibility of friend request button: ONLY on Home Screen AND if pending requests > 0 */
  updateFriendRequestsVisibility() {
    const friendBtn = document.getElementById('btn-friend-requests');
    const headerBadge = document.getElementById('header-friend-badge');
    if (!friendBtn || !window.gameStorage) return;

    const reqCount = window.gameStorage.getFriendRequestCount();
    if (headerBadge) {
      headerBadge.textContent = reqCount;
      headerBadge.style.display = reqCount > 0 ? 'flex' : 'none';
    }

    const isHome = (!this.currentScreen || this.currentScreen === 'home');
    if (isHome) {
      friendBtn.style.display = 'flex';
    } else {
      friendBtn.style.display = 'none';
    }
  }

  /* Friend Requests, Acceptance, and "Play with Friend" Share Link System */
  setupFriendRequestEvents() {
    const friendBtn = document.getElementById('btn-friend-requests');
    const modal = document.getElementById('modal-friend-requests');
    const closeBtn = document.getElementById('btn-close-friend-modal');
    const dismissBtn = document.getElementById('btn-dismiss-friend-modal');
    const backdrop = document.getElementById('friend-modal-backdrop');

    const tabReq = document.getElementById('tab-btn-requests');
    const tabAccepted = document.getElementById('tab-btn-accepted');
    const paneReq = document.getElementById('pane-friend-requests');
    const paneAccepted = document.getElementById('pane-friend-accepted');

    const updateBadgeAndCounts = () => {
      const reqCount = window.gameStorage.getFriendRequestCount();
      const acceptedCount = window.gameStorage.getAcceptedFriends().length;

      const headerBadge = document.getElementById('header-friend-badge');
      const modalBadge = document.getElementById('modal-friend-badge-count');
      const chipReq = document.getElementById('chip-req-count');
      const chipFriends = document.getElementById('chip-friends-count');

      if (headerBadge) {
        headerBadge.textContent = reqCount;
        headerBadge.style.display = reqCount > 0 ? 'flex' : 'none';
      }
      if (modalBadge) {
        modalBadge.textContent = reqCount;
        modalBadge.style.display = reqCount > 0 ? 'flex' : 'none';
      }
      if (chipReq) chipReq.textContent = reqCount;
      if (chipFriends) chipFriends.textContent = acceptedCount;

      this.updateSetupFriendsChips();
      this.updateFriendRequestsVisibility();
    };

    const renderRequestsList = () => {
      const container = document.getElementById('friend-requests-list');
      if (!container) return;
      const requests = window.gameStorage.getFriendRequests();

      if (requests.length === 0) {
        container.innerHTML = `
          <div class="notif-empty-state">
            <i class="fa-solid fa-user-shield"></i>
            <h4>No Human Friend Requests</h4>
            <p>Only verified real human requests are enabled (bots &amp; random requests are blocked). Share your Player ID or play online to connect!</p>
          </div>
        `;
        return;
      }

      container.innerHTML = requests.map(req => {
        const avatarMarkup = window.GameVerseAvatars.render(req.avatar, req.name);
        return `
          <div class="friend-card-row" data-request-id="${req.id}">
            <div class="friend-card-left">
              <div class="friend-card-avatar-wrap">
                ${avatarMarkup}
              </div>
              <div class="friend-card-meta">
                <span class="friend-card-name">${req.name}</span>
                <span class="friend-card-sub">
                  <span class="friend-online-dot"></span>
                  Level ${req.level} • ${req.badge}
                </span>
              </div>
            </div>
            <div class="friend-actions-group">
              <button class="btn-friend-accept" data-accept-id="${req.id}" type="button">
                <i class="fa-solid fa-check"></i> Accept
              </button>
              <button class="btn-friend-decline" data-decline-id="${req.id}" type="button" title="Decline">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');
    };

    const renderAcceptedFriendsList = () => {
      const container = document.getElementById('friends-accepted-list');
      if (!container) return;
      const friends = window.gameStorage.getAcceptedFriends();

      if (friends.length === 0) {
        container.innerHTML = `
          <div class="notif-empty-state">
            <i class="fa-solid fa-user-group"></i>
            <h4>No Human Friends Added Yet</h4>
            <p>Send a request using a real player's ID above, or invite someone during an online match!</p>
          </div>
        `;
        return;
      }

      container.innerHTML = friends.map(f => {
        const avatarMarkup = window.GameVerseAvatars.render(f.avatar, f.name);
        const isOnline = window.authManager?.isFriendOnline?.(f) ?? false;
        return `
          <div class="friend-card-row accepted-friend-card">
            <div class="friend-card-left">
              <div class="friend-card-avatar-wrap">
                ${avatarMarkup}
                <span class="${isOnline ? 'avatar-online-badge' : 'avatar-offline-badge'}"></span>
              </div>
              <div class="friend-card-meta">
                <span class="friend-card-name">${f.name}</span>
                <span class="friend-card-sub ${isOnline ? 'friend-card-status-online' : 'friend-card-status-offline'}">
                  <span class="${isOnline ? 'friend-online-dot' : 'friend-offline-dot'}"></span> ${isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
            <div class="friend-card-divider" aria-hidden="true"></div>
            <div class="friend-actions-group">
              <button class="btn-share-play-link" data-play-friend-id="${f.id}" data-friend-name="${f.name}" type="button" title="Play with ${f.name}">
                <i class="fa-solid fa-gamepad"></i>
                <span>Play with Friend</span>
                <i class="fa-solid fa-chevron-right share-btn-arrow"></i>
              </button>
              <button class="btn-remove-friend" data-remove-friend-id="${f.id}" data-friend-name="${f.name}" type="button" title="Remove Friend">
                <i class="fa-solid fa-user-plus"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');
    };

    const updateHumanFriendBar = () => {
      const myIdEl = document.getElementById('my-human-player-id');
      if (myIdEl && window.gameStorage) {
        myIdEl.textContent = window.gameStorage.getHumanPlayerId();
      }
      const roomWrap = document.getElementById('live-room-friend-req-wrap');
      if (roomWrap) {
        const hasHumanOpponent = Boolean(
          window.multiplayerManager &&
          window.multiplayerManager.connected &&
          window.multiplayerManager.roomCode
        );
        roomWrap.style.display = hasHumanOpponent ? 'block' : 'none';
      }
    };

    const refreshAll = (shouldPing = false) => {
      window.authManager?.pullPendingInboxRequests?.();
      if (shouldPing) {
        window.authManager?.pingFriendsPresence?.(window.gameStorage.getAcceptedFriends());
      }
      updateHumanFriendBar();
      updateBadgeAndCounts();
      renderRequestsList();
      renderAcceptedFriendsList();
    };
    this.refreshFriendModalUI = () => refreshAll(false);

    refreshAll(false);

    const copyMyIdBtn = document.getElementById('btn-copy-my-player-id');
    if (copyMyIdBtn) {
      copyMyIdBtn.addEventListener('click', () => {
        const idText = window.gameStorage?.getHumanPlayerId?.() || '';
        if (!idText) return;
        navigator.clipboard?.writeText(idText).catch(() => {});
        window.soundEngine?.playClick?.();
        this.showToast(`Copied your Human ID: ${idText}`, 'success');
      });
    }

    const sendHumanForm = document.getElementById('form-send-human-friend-req');
    if (sendHumanForm) {
      sendHumanForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('input-human-friend-id');
        const targetId = input?.value?.trim() || '';
        const res = window.authManager?.sendHumanFriendRequestById(targetId);
        if (res?.ok) {
          if (input) input.value = '';
          window.soundEngine?.playSuccess?.();
          this.showToast(res.message, 'success');
        } else {
          this.showToast(res?.message || 'Only verified real human Player IDs are allowed.', 'warning');
        }
      });
    }

    const sendRoomReqBtn = document.getElementById('btn-send-room-friend-req');
    if (sendRoomReqBtn) {
      sendRoomReqBtn.addEventListener('click', () => {
        const mp = window.multiplayerManager;
        if (!mp || !mp.connected || !mp.roomCode) {
          this.showToast('Connect with a real human in an online room first.', 'warning');
          return;
        }
        const profile = window.gameStorage?.getProfile?.() || {};
        const reqId = `hreq_${Date.now()}`;
        const reqPayload = {
          requestId: reqId,
          playerId: window.gameStorage?.getHumanPlayerId?.() || '',
          peerId: mp.isHost ? mp.hostPeerId : mp.guestPeerId,
          roomCode: mp.roomCode,
          name: profile.name || 'Player',
          avatar: profile.avatar || 'boy_hoodie',
          level: typeof profile.level === 'number' ? profile.level : 0,
          badge: profile.accountType === 'guest' ? 'Guest Player' : 'Verified Player',
          verifiedHuman: true,
          isBot: false
        };
        mp.sendAction('FRIEND_REQUEST_HUMAN', reqPayload);
        if (mp.opponentPlayerId && window.authManager) {
          window.authManager.sendToPlayer(mp.opponentPlayerId, {
            type: 'HUMAN_FRIEND_REQUEST',
            requestId: reqId,
            targetPlayerId: mp.opponentPlayerId,
            fromPlayerId: reqPayload.playerId,
            fromName: reqPayload.name,
            fromAvatar: reqPayload.avatar,
            fromLevel: reqPayload.level,
            fromAccountType: profile.accountType || 'human',
            verifiedHuman: true,
            isBot: false
          }, true);
        }
        window.soundEngine?.playSuccess?.();
        this.showToast('👤 Sent real human friend request to your room opponent!', 'success');
      });
    }

    // Open Friend Modal
    if (friendBtn && modal) {
      friendBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.soundEngine?.playClick();
        refreshAll(true);
        const friends = window.gameStorage.getAcceptedFriends();
        const reqs = window.gameStorage.getFriendRequests();
        if (friends.length > 0 && reqs.length === 0 && tabAccepted) {
          tabAccepted.click();
        } else if (reqs.length > 0 && tabReq) {
          tabReq.click();
        }
        modal.classList.add('open');
      });
    }

    const closeFriendModal = () => {
      window.soundEngine?.playClick();
      modal?.classList.remove('open');
    };

    if (closeBtn) closeBtn.addEventListener('click', closeFriendModal);
    if (dismissBtn) dismissBtn.addEventListener('click', closeFriendModal);
    if (backdrop) backdrop.addEventListener('click', closeFriendModal);

    // Tab Switching
    if (tabReq && tabAccepted) {
      tabReq.addEventListener('click', () => {
        window.soundEngine?.playClick();
        tabReq.classList.add('active');
        tabAccepted.classList.remove('active');
        paneReq.style.display = 'block';
        paneAccepted.style.display = 'none';
      });

      tabAccepted.addEventListener('click', () => {
        window.soundEngine?.playClick();
        tabAccepted.classList.add('active');
        tabReq.classList.remove('active');
        paneAccepted.style.display = 'block';
        paneReq.style.display = 'none';
        renderAcceptedFriendsList();
      });
    }

    // Delegation for Accept & Decline buttons
    document.addEventListener('click', (e) => {
      const acceptBtn = e.target.closest('[data-accept-id]');
      if (acceptBtn) {
        e.preventDefault();
        const reqId = acceptBtn.getAttribute('data-accept-id');
        const accepted = window.gameStorage.acceptFriendRequest(reqId);
        if (accepted) {
          window.authManager?.notifyRequestAccepted?.(accepted);
          window.soundEngine?.playSuccess?.();
          this.showToast(`🎉 Accepted ${accepted.name}! "Play with Friend" option is now unlocked!`, 'success');
          refreshAll();
          this.refreshNotificationsUI?.();
          this.updateInGameFriendRequestButtons?.();
          // Switch to accepted tab to show the unlocked "Play with Friend Share Link"
          if (tabAccepted) tabAccepted.click();
        }
        return;
      }

      const declineBtn = e.target.closest('[data-decline-id]');
      if (declineBtn) {
        e.preventDefault();
        const reqId = declineBtn.getAttribute('data-decline-id');
        window.gameStorage.declineFriendRequest(reqId);
        window.soundEngine?.playClick();
        this.showToast('Friend request dismissed', 'info');
        refreshAll();
        this.refreshNotificationsUI?.();
        return;
      }

      const playFriendBtn = e.target.closest('[data-play-friend-id]');
      if (playFriendBtn) {
        e.preventDefault();
        const friendId = playFriendBtn.getAttribute('data-play-friend-id');
        const friendName = playFriendBtn.getAttribute('data-friend-name');
        const friend = window.gameStorage.getAcceptedFriends().find(f => f.id === friendId) || { id: friendId, name: friendName, avatar: 'girl_wavy' };
        modal?.classList.remove('open');
        this.openSharePlayLinkModal(friend);
        return;
      }

      const removeFriendBtn = e.target.closest('[data-remove-friend-id]');
      if (removeFriendBtn) {
        e.preventDefault();
        const friendId = removeFriendBtn.getAttribute('data-remove-friend-id');
        const friendName = removeFriendBtn.getAttribute('data-friend-name') || 'this friend';
        
        this.showPopup({
          title: 'Remove Friend? ⚠️',
          message: `Are you sure you want to remove <strong>${friendName}</strong> from your accepted friends?`,
          type: 'warning',
          icon: '👤',
          confirmText: 'Yes, Remove',
          cancelText: 'Keep Friend',
          onConfirm: () => {
            const removed = window.gameStorage.removeFriend(friendId);
            if (removed) {
              window.soundEngine?.playClick();
              this.showToast(`Removed ${friendName} from friends`, 'info');
              refreshAll();
            }
          }
        });
        return;
      }
    });

    // Also link from Game Setup modal
    const openFromSetup = document.getElementById('btn-open-friends-from-setup');
    if (openFromSetup) {
      openFromSetup.addEventListener('click', () => {
        document.getElementById('modal-game-setup')?.classList.remove('open');
        if (friendBtn) friendBtn.click();
      });
    }
  }

  /* Populates accepted friend chips inside the Online Game Setup */
  updateSetupFriendsChips() {
    const container = document.getElementById('setup-friends-chips-container');
    if (!container) return;
    const friends = window.gameStorage.getAcceptedFriends();

    if (friends.length === 0) {
      container.innerHTML = `
        <span style="font-size:11px; color:#94a3b8;">
          No accepted friends yet. Click the 👥 icon in the top header to accept friend requests!
        </span>
      `;
      return;
    }

    container.innerHTML = friends.map(f => {
      const avatarSvg = window.GameVerseAvatars.render(f.avatar, f.name);
      return `
        <button type="button" class="friend-chip-invite" data-invite-friend-id="${f.id}" data-friend-name="${f.name}">
          <div style="width:20px;height:20px;border-radius:50%;overflow:hidden;display:inline-flex;">${avatarSvg}</div>
          <span>${f.name}</span>
          <i class="fa-solid fa-share-nodes text-cyan-400" style="margin-left:2px;"></i>
        </button>
      `;
    }).join('');

    container.querySelectorAll('.friend-chip-invite').forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.preventDefault();
        const fid = chip.getAttribute('data-invite-friend-id');
        const fname = chip.getAttribute('data-friend-name');
        const friend = window.gameStorage.getAcceptedFriends().find(f => f.id === fid) || { id: fid, name: fname, avatar: 'boy_hoodie' };
        document.getElementById('modal-game-setup')?.classList.remove('open');
        this.openSharePlayLinkModal(friend, this.pendingGameType || 'ludo');
      });
    });
  }

  /* Direct "Play with Friend" Share Link Modal Controller */
  setupSharePlayLinkEvents() {
    const modal = document.getElementById('modal-share-play-link');
    const closeBtn = document.getElementById('btn-close-share-link');
    const backdrop = document.getElementById('share-link-backdrop');
    const copyBtn = document.getElementById('btn-copy-play-link');
    const whatsappBtn = document.getElementById('btn-lobby-whatsapp-share') || document.getElementById('btn-share-whatsapp');
    const genericBtn = document.getElementById('btn-share-generic');
    const startMatchBtn = document.getElementById('btn-start-friend-match');

    const closeModal = () => {
      window.soundEngine?.playClick();
      modal?.classList.remove('open');
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (backdrop) backdrop.addEventListener('click', closeModal);

    // Game Selector within Share Link modal
    document.querySelectorAll('.share-game-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        window.soundEngine?.playClick();
        document.querySelectorAll('.share-game-opt').forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        this.currentShareGame = opt.getAttribute('data-game') || 'ludo';

        // Recompute match link with new game
        this.currentShareGame = opt.getAttribute('data-game') || 'ludo';
        const profile = window.gameStorage.getProfile();
        if (window.multiplayerManager && window.multiplayerManager.roomCode) {
          window.multiplayerManager.gameType = this.currentShareGame;
          window.multiplayerManager.updateRoomState({ gameType: this.currentShareGame });
          const link = window.multiplayerManager.getShareableLink(
            this.currentShareRoomCode,
            this.currentShareGame,
            profile.name || 'Host',
            'single',
            2
          );
          const input = document.getElementById('share-play-link-input');
          if (input) input.value = link;
        } else {
          const base = window.location.href.split('?')[0];
          const link = `${base}?room=${this.currentShareRoomCode}&game=${this.currentShareGame}&host=${encodeURIComponent(profile.name || 'Host')}&format=single&players=2`;
          const input = document.getElementById('share-play-link-input');
          if (input) input.value = link;
        }
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const input = document.getElementById('share-play-link-input');
        if (input && input.value) {
          navigator.clipboard.writeText(input.value).then(() => {
            window.soundEngine?.playClick();
            copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
            this.showToast('📋 Match link copied to clipboard! Share with friend.', 'success');
            setTimeout(() => {
              copyBtn.innerHTML = '<i class="fa-solid fa-copy"></i> Copy Link';
            }, 2000);
          }).catch(() => {
            input.select();
            document.execCommand('copy');
            this.showToast('📋 Link copied!', 'success');
          });
        }
      });
    }

    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', () => {
        const input = document.getElementById('share-play-link-input');
        const friendName = this.currentShareFriend?.name || 'Friend';
        const gameName = (this.currentShareGame || 'Ludo').toUpperCase();
        const text = encodeURIComponent(`🎮 Hey ${friendName}! Join me in GameVerse to play ${gameName} online! Click here: ${input?.value || ''}`);
        window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
      });
    }

    if (genericBtn) {
      genericBtn.addEventListener('click', () => {
        const input = document.getElementById('share-play-link-input');
        const gameName = (this.currentShareGame || 'Ludo').toUpperCase();
        if (navigator.share) {
          navigator.share({
            title: `GameVerse ${gameName} Challenge`,
            text: `Join my private ${gameName} room on GameVerse!`,
            url: input?.value || window.location.href
          }).catch(() => {});
        } else {
          copyBtn?.click();
        }
      });
    }

    if (startMatchBtn) {
      startMatchBtn.addEventListener('click', () => {
        modal?.classList.remove('open');
        const game = this.currentShareGame || 'ludo';
        const targetFriend = this.currentShareFriend;
        const reuseRoom = Boolean(
          window.multiplayerManager &&
          window.multiplayerManager.isHost &&
          window.multiplayerManager.roomCode === this.currentShareRoomCode
        );
        this.openRoomLobby(game, { reuseExistingRoom: reuseRoom, twoPlayerFormat: 'single', playerCount: 2 });

        // Send live direct match challenge to the selected friend's screen
        if (targetFriend && window.authManager && this.currentShareRoomCode) {
          this._pendingDirectChallenge = {
            roomCode: this.currentShareRoomCode,
            gameType: game,
            friend: targetFriend
          };
          window.authManager.sendMatchChallenge(targetFriend, this.currentShareRoomCode, game, 'single', 2);
          const waitingText = document.getElementById('lobby-waiting-text');
          if (waitingText) {
            waitingText.innerHTML = `<span style="color:#38bdf8;font-weight:800;">📨 Challenge sent to ${this.escapeHtml(targetFriend.name)}!</span><br><small style="color:var(--text-muted);font-weight:600;font-size:0.75rem;">Waiting for ${this.escapeHtml(targetFriend.name)} to accept or decline...</small>`;
          }
          this.showToast(`📨 Match invite sent to ${targetFriend.name} for ${game.toUpperCase()}!`, 'success');
        } else {
          this.showToast(`🚀 Lobby started for ${game.toUpperCase()} with friend!`, 'success');
        }
      });
    }
  }

  /* Direct Friend Challenge Modals: Opponent Screen Accept/Decline & Owner Result Handlers */
  showIncomingMatchChallengeModal(invite) {
    if (!invite || invite.isBot || !invite.roomCode) return;
    if (this._activeIncomingInviteId === invite.inviteId) return;
    this._activeIncomingInviteId = invite.inviteId;

    const gameNames = { ludo: '🎲 Ludo', tictactoe: '❌⭕ Tic-Tac-Toe', chess: '♟️ Chess' };
    const gLabel = gameNames[invite.gameType] || String(invite.gameType || 'Game').toUpperCase();
    const senderName = this.escapeHtml(invite.fromName || 'Friend');
    const cleanNameNorm = String(invite.fromName || '').trim().toUpperCase().replace(/_/g, '-');
    const cleanIdNorm = String(invite.fromPlayerId || '').trim().toUpperCase().replace(/_/g, '-');
    const senderId = (invite.fromPlayerId && cleanNameNorm !== cleanIdNorm)
      ? ` (${this.escapeHtml(invite.fromPlayerId)})`
      : '';

    this.showConfirm(
      `<strong>${senderName}</strong>${senderId} is challenging you to <strong>${gLabel}</strong>!<br><small style="opacity:0.85;">Room Code: ${this.escapeHtml(invite.roomCode)}</small>`,
      'Friend Challenge! 🎮',
      () => {
        // Opponent clicked Accept -> notify owner & join/open game immediately!
        this._activeIncomingInviteId = null;
        const profile = window.gameStorage?.getProfile?.() || {};
        const myName = profile.name || 'Friend';
        const myAvatar = profile.avatar || '🦊';
        const format = invite.twoPlayerFormat || 'single';
        const count = invite.playerCount || 2;

        window.authManager?.respondToMatchChallenge(invite, true);
        if (window.multiplayerManager) {
          this._startedMatchRoom = invite.roomCode;
          window.multiplayerManager.joinRoom(invite.roomCode, invite.gameType, myName, invite.fromName, myAvatar, {
            twoPlayerFormat: format,
            playerCount: count
          });
          window.multiplayerManager.isMatchStarted = true;
        }
        document.getElementById('modal-friend-requests')?.classList.remove('open');
        document.getElementById('modal-share-play-link')?.classList.remove('open');
        document.getElementById('modal-room-lobby')?.classList.remove('open');
        this.showToast(`🎮 Accepted! Opening ${gLabel}...`, 'success');
        this.startGameWithMode(invite.gameType, 'online', invite.fromName, myName, format, count);
      },
      {
        type: 'success',
        icon: '⚔️',
        confirmText: 'Accept & Play 🚀',
        cancelText: 'Decline ✕',
        onCancel: () => {
          this._activeIncomingInviteId = null;
          window.authManager?.respondToMatchChallenge(invite, false);
          this.showToast(`Declined ${invite.fromName || 'friend'}'s ${gLabel} challenge.`, 'info');
        }
      }
    );
  }

  handleDirectChallengeAccepted(msg) {
    if (!msg || !msg.roomCode) return;
    const mp = window.multiplayerManager;
    const activeRoom = mp?.roomCode || this._pendingDirectChallenge?.roomCode;
    if (!activeRoom || activeRoom !== msg.roomCode) return;

    const friendName = (msg.fromName && String(msg.fromName).trim()) || 'Friend';
    const friendAvatar = msg.fromAvatar || '🦊';
    const gType = msg.gameType || mp?.gameType || this._pendingDirectChallenge?.gameType || this.pendingGameType || 'ludo';
    const format = msg.twoPlayerFormat || mp?.twoPlayerFormat || 'single';
    const count = msg.playerCount || mp?.playerCount || 2;
    const hostName = mp?.hostName || window.gameStorage?.getProfile?.()?.name || 'Host';

    this._pendingDirectChallenge = null;
    if (mp) {
      mp.gameType = gType;
      mp.guestName = friendName;
      mp.guestAvatar = friendAvatar;
      if (msg.fromPlayerId) mp.opponentPlayerId = msg.fromPlayerId;
      mp.hasGuestJoined = true;
      mp.connected = true;
      mp.isMatchStarted = true;
      const timerMinutes = mp.chessTimerMinutes || parseInt(document.getElementById('chess-timer-select')?.value || '10', 10);
      mp.sendStartMatch({ twoPlayerFormat: format, playerCount: count, chessTimerMinutes: timerMinutes });
    }

    document.getElementById('modal-room-lobby')?.classList.remove('open');
    document.getElementById('modal-share-play-link')?.classList.remove('open');
    document.getElementById('modal-alert-popup')?.classList.remove('open');
    this.showToast(`🎉 ${friendName} accepted! Starting ${gType.toUpperCase()}...`, 'success');
    this.startGameWithMode(gType, 'online', hostName, friendName, format, count);
  }

  handleDirectChallengeDeclined(msg) {
    if (!msg || !msg.roomCode) return;
    const mp = window.multiplayerManager;
    const activeRoom = mp?.roomCode || this._pendingDirectChallenge?.roomCode;
    if (!activeRoom || activeRoom !== msg.roomCode) return;

    this._pendingDirectChallenge = null;
    const declinerName = this.escapeHtml(msg.fromName || 'Your friend');
    const gameNames = { ludo: 'Ludo', tictactoe: 'Tic-Tac-Toe', chess: 'Chess' };
    const gameLabel = gameNames[msg.gameType] || String(msg.gameType || 'Game').toUpperCase();

    document.getElementById('modal-room-lobby')?.classList.remove('open');
    document.getElementById('modal-share-play-link')?.classList.remove('open');
    ['ludo', 'ttt', 'chess'].forEach(g => this.updateActiveRoomHeader(g, null));
    if (mp) mp.leaveRoom(false);

    this.showPopup({
      title: 'Match Request Declined ❌',
      message: `<strong>${declinerName}</strong> declined your <strong>${gameLabel}</strong> match invite.`,
      type: 'warning',
      icon: '🚪',
      confirmText: 'OK'
    });
    this.showToast(`❌ ${msg.fromName || 'Friend'} declined your ${gameLabel} request.`, 'warning');
  }

  /* Opens the "Play with Friend" Direct Share modal */
  openSharePlayLinkModal(friend, preselectedGame = 'ludo') {
    const modal = document.getElementById('modal-share-play-link');
    if (!modal) return;
    this.currentShareFriend = friend;
    this.currentShareGame = preselectedGame;

    const profile = window.gameStorage.getProfile();
    const hostName = profile.name || 'Host';
    const hostAvatar = profile.avatar || '🥷';

    // Immediately initialize real multiplayer room so link & lobby share identical room code
    const room = window.multiplayerManager.createRoom(preselectedGame, hostName, hostAvatar, {
      twoPlayerFormat: 'single',
      playerCount: 2
    });
    this.currentShareRoomCode = room.roomCode;

    const infoCard = document.getElementById('share-target-friend-card');
    if (infoCard) {
      const avatarSvg = window.GameVerseAvatars.render(friend.avatar || 'girl_wavy', friend.name);
      const isOnline = window.authManager?.isFriendOnline?.(friend) ?? false;
      infoCard.innerHTML = `
        <div class="friend-card-avatar-wrap">
          ${avatarSvg}
          <span class="${isOnline ? 'avatar-online-indicator' : 'avatar-offline-badge'}"></span>
        </div>
        <div class="friend-card-info">
          <strong class="friend-name-text">${friend.name}</strong>
          <div class="friend-status-text">
            <span class="${isOnline ? 'friend-online-dot' : 'friend-offline-dot'}"></span> ${isOnline ? 'Online • Ready for match' : 'Offline • Send invite link'}
          </div>
        </div>
        <div class="friend-card-crown-decor" aria-hidden="true">
          <!-- Dark Purple/Bronze Crown Silhouette -->
          <svg viewBox="0 0 40 32" class="crown-svg crown-shadow-svg">
            <path d="M 4 28 L 36 28 L 33 10 L 26 18 L 20 6 L 14 18 L 7 10 Z" fill="#2d1b4e" stroke="#4c2c77" stroke-width="1.2" stroke-linejoin="round"/>
            <rect x="4" y="26" width="32" height="3" rx="1.5" fill="#3b2064"/>
            <circle cx="7" cy="10" r="1.8" fill="#58318c"/>
            <circle cx="20" cy="6" r="2.2" fill="#58318c"/>
            <circle cx="33" cy="10" r="1.8" fill="#58318c"/>
          </svg>
          <!-- Glowing Golden Gemmed Crown with Red & Blue Jewels -->
          <svg viewBox="0 0 44 34" class="crown-svg crown-bright-svg">
            <defs>
              <linearGradient id="mini-crown-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fef08a"/>
                <stop offset="40%" stop-color="#f59e0b"/>
                <stop offset="100%" stop-color="#b45309"/>
              </linearGradient>
            </defs>
            <path d="M 4 30 L 40 30 L 37 11 L 29 20 L 22 7 L 15 20 L 7 11 Z" fill="url(#mini-crown-gold)" stroke="#fef08a" stroke-width="1.2" stroke-linejoin="round"/>
            <rect x="4" y="28" width="36" height="3.5" rx="1.5" fill="#92400e" stroke="#fde047" stroke-width="0.8"/>
            <circle cx="7" cy="11" r="2" fill="#fef08a"/>
            <circle cx="22" cy="7" r="2.5" fill="#ffffff"/>
            <circle cx="37" cy="11" r="2" fill="#fef08a"/>
            <!-- Jewels: Red Center, Blue Sides -->
            <circle cx="14" cy="25" r="1.8" fill="#3b82f6"/>
            <circle cx="22" cy="23" r="2.2" fill="#ef4444"/>
            <circle cx="30" cy="25" r="1.8" fill="#3b82f6"/>
          </svg>
        </div>
      `;
    }

    const titleEl = document.getElementById('share-modal-title');
    if (titleEl) {
      titleEl.innerHTML = `Play with <span class="share-title-highlight">${this.escapeHtml(friend.name)}</span>`;
    }

    const updateLinkInput = () => {
      const profile = window.gameStorage.getProfile();
      const link = window.multiplayerManager.getShareableLink(
        this.currentShareRoomCode,
        this.currentShareGame,
        profile.name || 'Host',
        'single',
        2
      );
      const input = document.getElementById('share-play-link-input');
      if (input) input.value = link;
    };

    updateLinkInput();

    document.querySelectorAll('.share-game-opt').forEach(opt => {
      const g = opt.getAttribute('data-game');
      opt.classList.toggle('active', g === this.currentShareGame);
    });

    const startFriendBtn = document.getElementById('btn-start-friend-match');
    const isFriendCurrentlyOnline = window.authManager?.isFriendOnline?.(friend) ?? false;
    if (startFriendBtn) {
      startFriendBtn.innerHTML = isFriendCurrentlyOnline
        ? `🚀 Send Challenge &amp; Play Now &rarr;`
        : `🚀 Open Match Lobby Now &rarr;`;
    }

    this.updateSharePlayFriendStatusUI = () => {
      const shareModal = document.getElementById('modal-share-play-link');
      if (!shareModal || !shareModal.classList.contains('open') || !this.currentShareFriend) return;
      const nowOnline = window.authManager?.isFriendOnline?.(this.currentShareFriend) ?? false;
      const statusTextEl = shareModal.querySelector('.friend-status-text');
      const avatarInd = shareModal.querySelector('#share-target-friend-card .avatar-online-indicator, #share-target-friend-card .avatar-offline-badge');
      const btnEl = document.getElementById('btn-start-friend-match');
      if (statusTextEl) {
        statusTextEl.innerHTML = `<span class="${nowOnline ? 'friend-online-dot' : 'friend-offline-dot'}"></span> ${nowOnline ? 'Online • Ready for match' : 'Offline • Send invite link'}`;
      }
      if (avatarInd) {
        avatarInd.className = nowOnline ? 'avatar-online-indicator' : 'avatar-offline-badge';
      }
      if (btnEl) {
        btnEl.innerHTML = nowOnline ? `🚀 Send Challenge &amp; Play Now &rarr;` : `🚀 Open Match Lobby Now &rarr;`;
      }
    };

    modal.classList.add('open');
    window.soundEngine?.playClick();
  }

  /* GameVerse Welcome Carousel (Slide 1: Animated Video Hero, Slide 2: Footer Section) */
  setupBannerCarousel() {
    const track = document.getElementById('carousel-track');
    const dots = document.querySelectorAll('#carousel-dots .dot');
    if (!track || !dots.length) return;

    let currentSlide = 0;
    const totalSlides = dots.length;

    const bannerVideo = document.getElementById('banner-video-hero');
    if (bannerVideo) {
      bannerVideo.muted = true;
      const playPromise = bannerVideo.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          const startVideo = () => {
            bannerVideo.play().catch(() => {});
          };
          document.addEventListener('click', startVideo, { once: true });
          document.addEventListener('touchstart', startVideo, { once: true });
        });
      }
    }

    const goToSlide = (idx) => {
      currentSlide = idx % totalSlides;
      track.style.transform = `translateX(-${currentSlide * 50}%)`;
      dots.forEach((d, i) => {
        d.classList.toggle('active', i === currentSlide);
      });
      if (currentSlide === 0 && bannerVideo && bannerVideo.paused) {
        bannerVideo.play().catch(() => {});
      }
    };

    dots.forEach((d) => {
      d.addEventListener('click', (e) => {
        e.stopPropagation();
        const s = parseInt(d.getAttribute('data-slide'), 10) || 0;
        goToSlide(s);
      });
    });

    // Clicking banner opens the styles studio
    const bannerWrapper = document.getElementById('hero-banner-carousel');
    if (bannerWrapper) {
      bannerWrapper.style.cursor = 'pointer';
      bannerWrapper.addEventListener('click', (e) => {
        if (!e.target.closest('#carousel-dots') && !e.target.closest('button')) {
          window.backgroundCustomizer?.openStudio();
        }
      });
    }

    // Auto-advance banner every 6 seconds
    setInterval(() => {
      if (document.hidden) return;
      goToSlide(currentSlide + 1);
    }, 6000);
  }

  updateHomeScreen() {
    const profile = window.gameStorage.getProfile();
    const stats = window.gameStorage.getTotalStats();

    const nameEl = document.getElementById('home-user-name');
    const avatarEl = document.getElementById('home-user-avatar');
    const homeAvatarContainer = document.getElementById('home-avatar-container');
    const headerAvatarContainer = document.getElementById('header-avatar-container');
    const levelEl = document.getElementById('home-user-level');
    const xpEl = document.getElementById('home-user-xp');
    const xpBarEl = document.getElementById('home-user-xp-bar');
    const coinsEl = document.getElementById('home-user-coins');
    const gemsEl = document.getElementById('home-user-gems');

    if (nameEl) nameEl.textContent = profile.name || 'Rahat 11';
    if (avatarEl) {
      if (profile.avatar && (profile.avatar.startsWith('data:image/') || profile.avatar.startsWith('http') || profile.avatar.length > 4)) {
        avatarEl.innerHTML = '';
      } else {
        avatarEl.textContent = profile.avatar || '👦';
      }
    }
    
    // Render high quality vector avatar or custom photo
    if (window.GameVerseAvatars) {
      const avatarSvg = window.GameVerseAvatars.render(profile.avatar || 'boy_hoodie', profile.name || 'Rahat 11');
      if (homeAvatarContainer) homeAvatarContainer.innerHTML = avatarSvg;
      if (headerAvatarContainer) headerAvatarContainer.innerHTML = avatarSvg;
      const headerGameAvatarContainer = document.getElementById('header-game-avatar-container');
      if (headerGameAvatarContainer) headerGameAvatarContainer.innerHTML = avatarSvg;
      const drawerAvatarContainer = document.getElementById('drawer-avatar-container');
      if (drawerAvatarContainer) drawerAvatarContainer.innerHTML = avatarSvg;
    }

    const drawerNameEl = document.getElementById('drawer-user-name');
    const drawerLevelEl = document.getElementById('drawer-user-level');
    if (drawerNameEl) drawerNameEl.textContent = profile.name || 'Rahat 11';
    if (drawerLevelEl) drawerLevelEl.textContent = `${profile.level ?? 0}`;

    // Level starts at 0 and tracks game wins; XP bar progresses every 100 XP
    const level = Math.max(0, Number(profile.level ?? 0));
    const totalXP = Math.max(0, Number(profile.xp ?? 0));
    const XP_PER_LEVEL = 100;
    const currentLevelXP = totalXP % XP_PER_LEVEL;
    const progressPercent = Math.min(100, Math.max(0, Math.round((currentLevelXP / XP_PER_LEVEL) * 100)));

    if (levelEl) levelEl.textContent = `${level}`;
    if (xpEl) xpEl.textContent = `${currentLevelXP}`;
    const targetXpEl = document.getElementById('home-user-target-xp');
    if (targetXpEl) targetXpEl.textContent = `${XP_PER_LEVEL}`;
    if (xpBarEl) xpBarEl.style.width = `${progressPercent}%`;

    const homeXpContainer = document.getElementById('home-xp-container');
    if (homeXpContainer) {
      homeXpContainer.setAttribute('title', `Level ${level}: ${currentLevelXP} / ${XP_PER_LEVEL} XP (Total: ${totalXP.toLocaleString()} XP) • Click to open Rules & Guide`);
    }

    if (coinsEl) coinsEl.textContent = (profile.coins ?? 1590).toLocaleString();
    if (gemsEl) gemsEl.textContent = (profile.gems ?? 245).toLocaleString();

    const winRateEl = document.getElementById('home-stat-winrate');
    const totalWinsEl = document.getElementById('home-stat-wins');
    const streakEl = document.getElementById('home-stat-streak');
    if (winRateEl) winRateEl.textContent = `${stats.winRate}%`;
    if (totalWinsEl) totalWinsEl.textContent = stats.totalWins;
    if (streakEl) streakEl.textContent = `${profile.streak ?? 0} 🔥`;

    const recentContainer = document.getElementById('home-recent-list');
    if (recentContainer) {
      const matches = window.gameStorage.getRecentMatches();

      if (!matches || matches.length === 0) {
        recentContainer.innerHTML = `
          <div class="recent-empty-state">
            <i class="fa-solid fa-clock-rotate-left"></i>
            <span>No matches in the last 24h. Play any game to build your match history!</span>
          </div>
        `;
      } else {
        // Display up to 3 most recent matches matching authentic 3-card layout
        const displayMatches = matches.slice(0, 3);
        recentContainer.innerHTML = displayMatches.map(m => {
          const rawGame = (m.gameKey || m.game || '').toLowerCase();
          const gameKey = rawGame.includes('ludo') ? 'ludo' : (rawGame.includes('chess') ? 'chess' : 'tictactoe');
          const gameTitle = gameKey === 'ludo' ? 'Ludo' : (gameKey === 'chess' ? 'Chess' : 'Tic-Tac-Toe');

          const isWon = m.result === 'You Won' || m.result === 'Victory' || m.result === 'win';
          const isDraw = m.result === 'Draw' || m.result === 'draw';

          const badgeClass = isWon ? 'won' : (isDraw ? 'draw' : 'lost');
          const badgeIcon = isWon ? '<i class="fa-solid fa-trophy"></i>' : (isDraw ? '<i class="fa-solid fa-star"></i>' : '<i class="fa-solid fa-skull"></i>');
          const badgeText = isWon ? 'You Won' : (isDraw ? 'Draw' : 'Defeat');

          const timeStr = this.formatRelativeTime(m.timestamp || m.date);
          const themeClass = gameKey === 'tictactoe' ? 'theme-purple' : 'theme-blue';

          let thumbMarkup = '';
          if (gameKey === 'ludo') {
            thumbMarkup = `
              <div class="recent-card-thumb ludo-thumb">
                <img src="assets/images/home/ludo_card.jpg" alt="Ludo">
              </div>`;
          } else if (gameKey === 'tictactoe') {
            thumbMarkup = `
              <div class="recent-card-thumb ttt-thumb">
                <img src="assets/images/home/ttt_card.jpg" alt="Tic-Tac-Toe">
              </div>`;
          } else {
            thumbMarkup = `
              <div class="recent-card-thumb chess-thumb">
                <img src="assets/images/home/chess_card.jpg" alt="Chess">
              </div>`;
          }

          return `
            <div class="gv-recent-card ${themeClass}" data-launch-game="${gameKey}" role="button" tabindex="0" title="Play ${gameTitle}">
              ${thumbMarkup}
              <div class="recent-card-meta">
                <h4 class="recent-card-title">${gameTitle}</h4>
                <div class="recent-card-badge ${badgeClass}">
                  ${badgeIcon} <span>${badgeText}</span>
                </div>
                <span class="recent-card-time">${timeStr}</span>
              </div>
              <div class="recent-card-arrow-wrap">
                <button class="recent-card-arrow" data-launch-game="${gameKey}" title="Play ${gameTitle}">
                  <i class="fa-solid fa-arrow-right"></i>
                </button>
              </div>
            </div>
          `;
        }).join('');

        // Re-bind click handlers on cards
        recentContainer.querySelectorAll('[data-launch-game]').forEach(el => {
          el.addEventListener('click', (e) => {
            e.stopPropagation();
            const game = el.getAttribute('data-launch-game');
            this.launchGameWithAnimation(game);
          });
        });
      }
    }
  }

  /* Formats timestamp into human-readable relative string */
  formatRelativeTime(val) {
    if (typeof val === 'string' && (val.includes('ago') || val === 'Just now')) return val;
    const time = typeof val === 'number' ? val : Date.now();
    const diffMs = Date.now() - time;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  }

  updateProfileScreen() {
    const profile = window.gameStorage.getProfile();
    const stats = window.gameStorage.getTotalStats();

    const nameEl = document.getElementById('profile-name');
    const avatarEl = document.getElementById('profile-avatar');
    const bioEl = document.getElementById('profile-bio');
    const levelEl = document.getElementById('profile-level');
    const xpBar = document.getElementById('profile-xp-bar');
    const xpText = document.getElementById('profile-xp-text');

    if (nameEl) nameEl.textContent = profile.name || 'Rahat Gamer';
    if (avatarEl) {
      if (window.GameVerseAvatars) {
        avatarEl.innerHTML = window.GameVerseAvatars.render(profile.avatar || 'boy_hoodie', profile.name || 'Rahat Gamer');
      } else {
        avatarEl.textContent = profile.avatar || '🥷';
      }
    }
    if (bioEl) bioEl.textContent = profile.bio;
    const pLevel = Math.max(0, Number(profile.level ?? 0));
    const pTotalXP = Math.max(0, Number(profile.xp ?? 0));
    const P_XP_PER_LEVEL = 100;
    const pCurrentLevelXP = pTotalXP % P_XP_PER_LEVEL;
    const pProgress = Math.min(100, Math.max(0, Math.round((pCurrentLevelXP / P_XP_PER_LEVEL) * 100)));

    if (levelEl) levelEl.textContent = `Level ${pLevel}`;
    if (xpBar) xpBar.style.width = `${pProgress}%`;
    if (xpText) xpText.textContent = `${pCurrentLevelXP} / ${P_XP_PER_LEVEL} XP (Total: ${pTotalXP.toLocaleString()} XP)`;

    const profileXpBox = document.getElementById('profile-xp-container');
    if (profileXpBox) {
      profileXpBox.setAttribute('title', `Level ${pLevel}: ${pCurrentLevelXP} / ${P_XP_PER_LEVEL} XP • Click to open Rules & Guide`);
    }

    const pPlayed = document.getElementById('profile-stat-played');
    const pWins = document.getElementById('profile-stat-wins');
    const pLosses = document.getElementById('profile-stat-losses');
    const pRate = document.getElementById('profile-stat-rate');
    const pFav = document.getElementById('profile-stat-fav');

    if (pPlayed) pPlayed.textContent = stats.totalPlayed;
    if (pWins) pWins.textContent = stats.totalWins;
    if (pLosses) pLosses.textContent = stats.totalLosses;
    if (pRate) pRate.textContent = `${stats.winRate}%`;
    if (pFav) pFav.textContent = stats.favorite;

    const achList = document.getElementById('profile-achievements-list');
    if (achList) {
      achList.innerHTML = window.gameStorage.data.achievements.map(a => `
        <div class="achievement-card ${a.unlocked ? 'unlocked' : 'locked'}">
          <div class="ach-icon">${a.icon}</div>
          <div class="ach-details">
            <h5>${a.name}</h5>
            <p>${a.desc}</p>
          </div>
          <div class="ach-status">${a.unlocked ? '✅ Unlocked' : '🔒 Locked'}</div>
        </div>
      `).join('');
    }
  }

  updateStatsScreen() {
    const s = window.gameStorage.getStats();
    const totals = window.gameStorage.getTotalStats();

    const lPlayed = document.getElementById('stat-ludo-played');
    const lWon = document.getElementById('stat-ludo-won');
    const lLost = document.getElementById('stat-ludo-lost');
    const lRate = document.getElementById('stat-ludo-rate');
    if (lPlayed) lPlayed.textContent = s.ludo.played;
    if (lWon) lWon.textContent = s.ludo.won;
    if (lLost) lLost.textContent = s.ludo.lost;
    if (lRate) lRate.textContent = s.ludo.played > 0 ? `${Math.round((s.ludo.won / s.ludo.played) * 100)}%` : '0%';

    const tPlayed = document.getElementById('stat-ttt-played');
    const tWon = document.getElementById('stat-ttt-won');
    const tLost = document.getElementById('stat-ttt-lost');
    const tDraw = document.getElementById('stat-ttt-draw');
    if (tPlayed) tPlayed.textContent = s.tictactoe.played;
    if (tWon) tWon.textContent = s.tictactoe.won;
    if (tLost) tLost.textContent = s.tictactoe.lost;
    if (tDraw) tDraw.textContent = s.tictactoe.draw || 0;

    const cPlayed = document.getElementById('stat-chess-played');
    const cWon = document.getElementById('stat-chess-won');
    const cLost = document.getElementById('stat-chess-lost');
    const cDraw = document.getElementById('stat-chess-draw');
    if (cPlayed) cPlayed.textContent = s.chess.played;
    if (cWon) cWon.textContent = s.chess.won;
    if (cLost) cLost.textContent = s.chess.lost;
    if (cDraw) cDraw.textContent = s.chess.draw || 0;

    const lBar = document.getElementById('chart-ludo-bar');
    const tBar = document.getElementById('chart-ttt-bar');
    const cBar = document.getElementById('chart-chess-bar');
    if (lBar && totals.totalPlayed > 0) lBar.style.width = `${(s.ludo.played / totals.totalPlayed) * 100}%`;
    if (tBar && totals.totalPlayed > 0) tBar.style.width = `${(s.tictactoe.played / totals.totalPlayed) * 100}%`;
    if (cBar && totals.totalPlayed > 0) cBar.style.width = `${(s.chess.played / totals.totalPlayed) * 100}%`;

    const historyList = document.getElementById('stats-history-list');
    if (historyList) {
      const matches = window.gameStorage.getRecentMatches();
      if (!matches || matches.length === 0) {
        historyList.innerHTML = `
          <div class="stats-history-empty">
            <i class="fa-solid fa-clock-rotate-left"></i>
            <span>No match records found within the past 24 hours. Play a match to see it here!</span>
          </div>
        `;
      } else {
        historyList.innerHTML = matches.map(m => {
          const rawGame = (m.gameKey || m.game || '').toLowerCase();
          const gameKey = rawGame.includes('ludo') ? 'ludo' : (rawGame.includes('chess') ? 'chess' : 'tictactoe');
          const isWon = m.result === 'You Won' || m.result === 'Victory';
          const isDraw = m.result === 'Draw';
          const badgeClass = isWon ? 'won' : (isDraw ? 'draw' : 'lost');
          const badgeIcon = isWon ? '🏆' : (isDraw ? '⭐' : '💀');
          const timeStr = this.formatRelativeTime(m.timestamp || m.date);

          return `
            <div class="stats-history-item ${badgeClass}">
              <div class="sh-left">
                <span class="sh-icon ${gameKey}">${gameKey === 'ludo' ? '🎲' : (gameKey === 'chess' ? '♟️' : '❌')}</span>
                <div class="sh-info">
                  <strong>${m.game}</strong>
                  <span>${m.mode || 'Match'} • <em class="sh-time">${timeStr}</em></span>
                </div>
              </div>
              <div class="sh-right">
                <span class="sh-badge ${badgeClass}">${badgeIcon} ${m.result}</span>
                <span class="sh-score">${m.score || '+50 XP'}</span>
              </div>
            </div>
          `;
        }).join('');
      }
    }
  }

  renderLeaderboardAvatar(avatar, name = 'Player') {
    if (!avatar) {
      if (window.GameVerseAvatars && typeof window.GameVerseAvatars.get === 'function') {
        return window.GameVerseAvatars.get('boy_hoodie');
      }
      return '<span class="gv-avatar-emoji-wrap">👤</span>';
    }
    if (typeof avatar === 'string' && (avatar.startsWith('data:image/') || avatar.startsWith('http') || avatar.startsWith('blob:'))) {
      return `<img src="${avatar}" alt="${name}" class="gv-avatar-photo-img" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;">`;
    }
    if (window.GameVerseAvatars && typeof window.GameVerseAvatars.render === 'function') {
      const rendered = window.GameVerseAvatars.render(avatar, name);
      if (rendered) return rendered;
    }
    return `<span class="gv-avatar-emoji-wrap">${avatar}</span>`;
  }

  updateLeaderboardScreen(activeTab = 'allTime') {
    const data = window.gameStorage.data.leaderboards[activeTab] || [];
    const podiumEl = document.getElementById('leaderboard-podium');
    const listEl = document.getElementById('leaderboard-list');

    // Ensure leaderboard screen resets scroll to top so podium is fully visible
    const lbScreen = document.getElementById('screen-leaderboard');
    if (lbScreen && lbScreen.scrollTop > 0) {
      lbScreen.scrollTop = 0;
    }

    document.querySelectorAll('.lb-tab-btn').forEach(btn => {
      if (btn.dataset.tab === activeTab) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
      btn.onclick = () => {
        window.soundEngine.playClick();
        this.updateLeaderboardScreen(btn.dataset.tab);
      };
    });

    if (podiumEl && data.length >= 3) {
      const p1 = data[0];
      const p2 = data[1];
      const p3 = data[2];

      podiumEl.innerHTML = `
        <div class="podium-item rank-2">
          <div class="podium-avatar-wrap">
            <div class="podium-avatar">${this.renderLeaderboardAvatar(p2.avatar, p2.name)}</div>
            <span class="podium-rank-tag">#2</span>
          </div>
          <div class="podium-name" title="${p2.name}">${p2.name}</div>
          <div class="podium-pts"><span class="pts-num">${Number(p2.points).toLocaleString()}</span> <span class="pts-lbl">pts</span></div>
          <div class="podium-step step-2">
            <span class="step-medal">🥈</span>
            <span class="step-num">2</span>
          </div>
        </div>
        <div class="podium-item rank-1">
          <div class="podium-crown">👑</div>
          <div class="podium-avatar-wrap">
            <div class="podium-avatar">${this.renderLeaderboardAvatar(p1.avatar, p1.name)}</div>
            <span class="podium-rank-tag">#1</span>
          </div>
          <div class="podium-name" title="${p1.name}">${p1.name}</div>
          <div class="podium-pts"><span class="pts-num">${Number(p1.points).toLocaleString()}</span> <span class="pts-lbl">pts</span></div>
          <div class="podium-step step-1">
            <span class="step-medal">🥇</span>
            <span class="step-num">1</span>
          </div>
        </div>
        <div class="podium-item rank-3">
          <div class="podium-avatar-wrap">
            <div class="podium-avatar">${this.renderLeaderboardAvatar(p3.avatar, p3.name)}</div>
            <span class="podium-rank-tag">#3</span>
          </div>
          <div class="podium-name" title="${p3.name}">${p3.name}</div>
          <div class="podium-pts"><span class="pts-num">${Number(p3.points).toLocaleString()}</span> <span class="pts-lbl">pts</span></div>
          <div class="podium-step step-3">
            <span class="step-medal">🥉</span>
            <span class="step-num">3</span>
          </div>
        </div>
      `;
    }

    if (listEl) {
      listEl.innerHTML = data.map((item, idx) => `
        <div class="leaderboard-row ${item.isUser ? 'user-highlight' : ''}">
          <div class="lb-rank">#${item.rank}</div>
          <div class="lb-avatar">${this.renderLeaderboardAvatar(item.avatar, item.name)}</div>
          <div class="lb-details">
            <span class="lb-name">${item.name} ${item.isUser ? '<span class="you-badge">(You)</span>' : ''}</span>
            <span class="lb-badge">${item.badge}</span>
          </div>
          <div class="lb-wins">🏆 ${item.wins} Wins</div>
          <div class="lb-points">${Number(item.points).toLocaleString()} pts</div>
        </div>
      `).join('');
    }
  }

  clearMatchmakingTimers() {
    if (this.matchmakingTimer1) clearTimeout(this.matchmakingTimer1);
    if (this.matchmakingTimer2) clearTimeout(this.matchmakingTimer2);
    if (this.matchmakingTimer3) clearTimeout(this.matchmakingTimer3);
    if (this.matchmakingTimer4) clearTimeout(this.matchmakingTimer4);
    if (this.matchmakingTimer5) clearTimeout(this.matchmakingTimer5);
    if (this.matchmakingTimer6) clearTimeout(this.matchmakingTimer6);
    if (this.matchmakingCloseTimer) clearTimeout(this.matchmakingCloseTimer);
    this.matchmakingTimer1 = null;
    this.matchmakingTimer2 = null;
    this.matchmakingTimer3 = null;
    this.matchmakingTimer4 = null;
    this.matchmakingTimer5 = null;
    this.matchmakingTimer6 = null;
    this.matchmakingCloseTimer = null;
  }

  // =========================================================================
  // Matchmaking Connecting Animation Popup (Old Game Loader)
  // =========================================================================
  launchGameWithAnimation(gameType, onComplete) {
    this.clearMatchmakingTimers();

    const modal = document.getElementById('modal-matchmaking');
    const body = document.getElementById('matchmaking-body');
    if (!modal || !body) {
      if (typeof onComplete === 'function') {
        onComplete();
      } else {
        this.openGameSetup(gameType);
      }
      return;
    }

    const gameTitles = {
      ludo: 'Ludo Championship',
      tictactoe: 'Tic-Tac-Toe Arena',
      chess: 'Tournament Chess'
    };

    const gameIcons = {
      ludo: '<i class="fa-solid fa-dice text-3xl"></i>',
      tictactoe: '<span style="font-size:1.8rem; font-weight:900; letter-spacing:-2px;">✕◯</span>',
      chess: '<i class="fa-solid fa-chess-knight text-3xl"></i>'
    };

    const title = gameTitles[gameType] || 'Game Arena';
    const icon = gameIcons[gameType] || '<i class="fa-solid fa-gamepad text-3xl"></i>';

    const dialog = modal.querySelector('.matchmaking-dialog');
    if (dialog) {
      dialog.classList.remove('match-bg-ludo', 'match-bg-tictactoe', 'match-bg-chess');
      dialog.classList.add(`match-bg-${gameType}`);
    }

    body.innerHTML = `
      <div class="matchmaking-icon-box ${gameType}-icon-glow">
        ${icon}
      </div>
      <h3 class="matchmaking-title">${title}</h3>
      <p class="matchmaking-sub">Preparing Match Arena...</p>

      <div class="process-bar-section">
        <div class="process-bar-header">
          <span class="process-label"><i class="fa-solid fa-gear fa-spin"></i> Initializing</span>
          <span id="matchmaking-percentage" class="process-pct">8%</span>
        </div>
        <div class="matchmaking-bar-outer">
          <div id="matchmaking-bar" class="matchmaking-bar-fill" style="width: 8%;"></div>
        </div>
        <p id="matchmaking-status-text" class="matchmaking-status-text">Allocating game engine & assets...</p>
      </div>

      <button onclick="window.app.cancelMatchmaking()" class="matchmaking-cancel-btn">
        <i class="fa-solid fa-xmark"></i> Cancel Matchmaking
      </button>
    `;

    modal.style.display = 'flex';
    void modal.offsetWidth; // Force synchronous layout reflow for immediate smooth animation
    modal.classList.add('show');

    window.soundEngine?.playClick();

    // Step 1: 28% at 400ms
    this.matchmakingTimer1 = setTimeout(() => {
      const bar = document.getElementById('matchmaking-bar');
      const pct = document.getElementById('matchmaking-percentage');
      const status = document.getElementById('matchmaking-status-text');
      if (bar) bar.style.width = '28%';
      if (pct) pct.innerText = '28%';
      if (status) status.innerText = 'Allocating arena resources & boards...';
      window.soundEngine?.playClick();
    }, 400);

    // Step 2: 52% at 1000ms
    this.matchmakingTimer2 = setTimeout(() => {
      const bar = document.getElementById('matchmaking-bar');
      const pct = document.getElementById('matchmaking-percentage');
      const status = document.getElementById('matchmaking-status-text');
      if (bar) bar.style.width = '52%';
      if (pct) pct.innerText = '52%';
      if (status) status.innerText = 'Loading rules, pieces & sound assets...';
      window.soundEngine?.playClick();
    }, 1000);

    // Step 3: 75% at 1700ms
    this.matchmakingTimer3 = setTimeout(() => {
      const bar = document.getElementById('matchmaking-bar');
      const pct = document.getElementById('matchmaking-percentage');
      const status = document.getElementById('matchmaking-status-text');
      if (bar) bar.style.width = '75%';
      if (pct) pct.innerText = '75%';
      if (status) status.innerText = 'Configuring AI logic & player slots...';
      window.soundEngine?.playClick();
    }, 1700);

    // Step 4: 92% at 2400ms
    this.matchmakingTimer4 = setTimeout(() => {
      const bar = document.getElementById('matchmaking-bar');
      const pct = document.getElementById('matchmaking-percentage');
      const status = document.getElementById('matchmaking-status-text');
      if (bar) bar.style.width = '92%';
      if (pct) pct.innerText = '92%';
      if (status) status.innerText = 'Finalizing arena match verification...';
    }, 2400);

    // Step 5: 100% full bar completed at 3000ms
    this.matchmakingTimer5 = setTimeout(() => {
      const bar = document.getElementById('matchmaking-bar');
      const pct = document.getElementById('matchmaking-percentage');
      const status = document.getElementById('matchmaking-status-text');
      if (bar) {
        bar.style.width = '100%';
        bar.classList.add('completed');
      }
      if (pct) pct.innerText = '100%';
      if (status) status.innerHTML = '<span style="color:#22c55e; font-weight:800;">✓ Arena Ready! Opening Game Details...</span>';
      window.soundEngine?.playSuccess?.();
    }, 3000);

    // Step 6: Transition to Game Details / Setup Modal at 3600ms
    this.matchmakingTimer6 = setTimeout(() => {
      this.cancelMatchmaking();
      if (typeof onComplete === 'function') {
        onComplete();
      } else {
        this.openGameSetup(gameType);
      }
    }, 3600);
  }

  cancelMatchmaking() {
    this.clearMatchmakingTimers();

    const modal = document.getElementById('modal-matchmaking');
    if (modal) {
      modal.classList.remove('show');
      this.matchmakingCloseTimer = setTimeout(() => {
        modal.style.display = 'none';
      }, 250);
    }
  }

  // =========================================================================
  // Game Setup & Room Creation Modal
  // =========================================================================
  openGameSetup(gameType) {
    this.pendingGameType = gameType;
    window.soundEngine.playClick();

    const modal = document.getElementById('modal-game-setup');
    const titleEl = document.getElementById('setup-modal-title');
    const descEl = document.getElementById('setup-modal-desc');

    const setupDialog = modal?.querySelector('.modal-dialog');
    if (setupDialog) {
      setupDialog.classList.remove('setup-bg-ludo', 'setup-bg-tictactoe', 'setup-bg-chess');
      setupDialog.classList.add(`setup-bg-${gameType}`);
    }

    const ludoOptions = document.getElementById('setup-options-ludo');
    const tttOptions = document.getElementById('setup-options-ttt');
    const chessOptions = document.getElementById('setup-options-chess');

    if (ludoOptions) ludoOptions.style.display = 'none';
    if (tttOptions) tttOptions.style.display = 'none';
    if (chessOptions) chessOptions.style.display = 'none';

    if (gameType === 'ludo') {
      titleEl.innerHTML = '🎲 Ludo Championship Setup';
      descEl.textContent = 'Configure board rules, player names, or create a room link for friends.';
      if (ludoOptions) ludoOptions.style.display = 'block';
    } else if (gameType === 'tictactoe') {
      titleEl.innerHTML = '❌⭕ Tic-Tac-Toe Arena Setup';
      descEl.textContent = 'Challenge a friend with player names or test the Minimax AI.';
      if (tttOptions) tttOptions.style.display = 'block';
    } else if (gameType === 'chess') {
      titleEl.innerHTML = '♟️ Tournament Chess Setup';
      descEl.textContent = 'Set clocks, customize player names, or share a duel room link.';
      if (chessOptions) chessOptions.style.display = 'block';
    }

    // Pre-fill Player Names
    const p1Input = document.getElementById('setup-player1-name');
    const p2Input = document.getElementById('setup-player2-name');
    if (p1Input) p1Input.value = window.gameStorage.getProfile().name || 'Player 1';
    if (p2Input) p2Input.value = 'Player 2';

    const count = parseInt(document.getElementById('ludo-player-count')?.value || 4, 10);
    const p3NameWrap = document.getElementById('setup-player3-wrap');
    const p4NameWrap = document.getElementById('setup-player4-wrap');
    if (p3NameWrap) p3NameWrap.style.display = (gameType === 'ludo' && count >= 3) ? 'flex' : 'none';
    if (p4NameWrap) p4NameWrap.style.display = (gameType === 'ludo' && count >= 4) ? 'flex' : 'none';

    const twoPlayerGroup = document.getElementById('ludo-two-player-format-group');
    if (twoPlayerGroup) {
      twoPlayerGroup.style.display = (gameType === 'ludo' && count === 2) ? 'block' : 'none';
    }

    this.updateLudoModeVisibility();

    const modeRadios = document.querySelectorAll('input[name="global-play-mode"]');
    modeRadios.forEach(r => { if (r.value === 'ai') r.checked = true; });
    this.handlePlayModeChange('ai');
    this.updateSetupFriendsChips();

    if (modal) modal.classList.add('open');
  }

  updateLudoModeVisibility() {
    const isLudo = this.pendingGameType === 'ludo';
    const globalMode = document.querySelector('input[name="global-play-mode"]:checked')?.value || 'ai';
    const battleGroup = document.getElementById('ludo-battle-mode-group');
    const mode = document.querySelector('input[name="ludo-mode"]:checked')?.value || 'individual';
    const countGroup = document.getElementById('ludo-player-count-group');
    const twoPlayerGroup = document.getElementById('ludo-two-player-format-group');
    const rosterGroup = document.getElementById('ludo-roster-group');
    const p3Config = document.getElementById('ludo-p3-config');
    const p4Config = document.getElementById('ludo-p4-config');

    if (!isLudo) return;

    if (globalMode === 'online') {
      // Clean Old Online Link setup: No battle mode, show player count
      if (battleGroup) battleGroup.style.display = 'none';
      if (countGroup) countGroup.style.display = 'block';
      const count = parseInt(document.getElementById('ludo-player-count')?.value || 4, 10);
      if (twoPlayerGroup) twoPlayerGroup.style.display = count === 2 ? 'block' : 'none';
      if (rosterGroup) rosterGroup.style.display = 'none';
      return;
    }

    if (globalMode === 'pvp') {
      if (battleGroup) battleGroup.style.display = 'none';
      if (countGroup) countGroup.style.display = 'block';
      const count = parseInt(document.getElementById('ludo-player-count')?.value || 4, 10);
      if (twoPlayerGroup) twoPlayerGroup.style.display = count === 2 ? 'block' : 'none';
      if (rosterGroup) rosterGroup.style.display = 'block';
      if (p3Config) p3Config.style.display = count >= 3 ? 'flex' : 'none';
      if (p4Config) p4Config.style.display = count >= 4 ? 'flex' : 'none';
      return;
    }

    // AI Mode (Human vs AI): Battle Mode enabled
    if (battleGroup) battleGroup.style.display = 'block';
    if (mode === 'team') {
      if (countGroup) countGroup.style.display = 'none';
      if (twoPlayerGroup) twoPlayerGroup.style.display = 'none';
      if (rosterGroup) rosterGroup.style.display = 'block';
      if (p3Config) p3Config.style.display = 'flex';
      if (p4Config) p4Config.style.display = 'flex';
    } else {
      if (countGroup) countGroup.style.display = 'block';
      const count = parseInt(document.getElementById('ludo-player-count')?.value || 4, 10);
      if (twoPlayerGroup) twoPlayerGroup.style.display = count === 2 ? 'block' : 'none';
      if (rosterGroup) rosterGroup.style.display = 'block';
      if (p3Config) p3Config.style.display = count >= 3 ? 'flex' : 'none';
      if (p4Config) p4Config.style.display = count >= 4 ? 'flex' : 'none';
    }
  }

  setupVideoBannerModal() {
    const videoSlide = document.getElementById('slide-video-banner') || document.querySelector('.slide-video-banner');
    const modal = document.getElementById('modal-video-games');
    const closeBtn = document.getElementById('btn-close-video-games-modal');
    const backdrop = document.getElementById('video-games-backdrop');

    if (!modal) return;

    const openModal = (e) => {
      e?.preventDefault();
      e?.stopPropagation();
      modal.classList.add('open');
      window.soundEngine?.playClick();
    };

    const closeModal = () => {
      modal.classList.remove('open');
      window.soundEngine?.playClick();
    };

    videoSlide?.addEventListener('click', openModal);
    closeBtn?.addEventListener('click', closeModal);
    backdrop?.addEventListener('click', closeModal);

    // Clicking any game card or play button inside this modal closes it
    modal.querySelectorAll('[data-launch-game]').forEach(item => {
      item.addEventListener('click', () => {
        modal.classList.remove('open');
      });
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeModal();
      }
    });
  }

  closeGameSetup() {
    const modal = document.getElementById('modal-game-setup');
    if (modal) modal.classList.remove('open');
  }

  setupGameSetupModal() {
    const closeBtn = document.getElementById('btn-close-setup');
    if (closeBtn) closeBtn.addEventListener('click', () => this.closeGameSetup());

    document.querySelectorAll('input[name="global-play-mode"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        this.handlePlayModeChange(e.target.value);
      });
    });

    const btnCreate = document.getElementById('btn-create-new-room');
    const btnShowJoin = document.getElementById('btn-show-join-box');
    const joinSubBox = document.getElementById('sub-box-join');
    const onlineHint = document.getElementById('online-room-hint');

    if (btnCreate) {
      btnCreate.addEventListener('click', (e) => {
        e.preventDefault();
        btnCreate.classList.add('active');
        btnShowJoin?.classList.remove('active');
        if (joinSubBox) joinSubBox.style.display = 'none';
        if (onlineHint) onlineHint.style.display = 'block';
        this.onlineActionType = 'create';
      });
    }

    if (btnShowJoin) {
      btnShowJoin.addEventListener('click', (e) => {
        e.preventDefault();
        btnShowJoin.classList.add('active');
        btnCreate?.classList.remove('active');
        if (joinSubBox) joinSubBox.style.display = 'flex';
        if (onlineHint) onlineHint.style.display = 'none';
        this.onlineActionType = 'join';
        const codeInput = document.getElementById('input-join-room-code');
        if (codeInput) {
          codeInput.focus();
        }
      });
    }

    const codeInput = document.getElementById('input-join-room-code');
    if (codeInput) {
      codeInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          window.soundEngine.playClick();
          this.executeDirectJoin(codeInput.value);
        }
      });
    }

    const btnConfirmJoin = document.getElementById('btn-confirm-join-code');
    if (btnConfirmJoin) {
      btnConfirmJoin.addEventListener('click', (e) => {
        e.preventDefault();
        window.soundEngine.playClick();
        const codeInput = document.getElementById('input-join-room-code');
        const code = codeInput ? codeInput.value : '';
        this.executeDirectJoin(code);
      });
    }

    const startBtn = document.getElementById('btn-start-game');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        window.soundEngine.playClick();
        this.launchConfiguredGame();
      });
    }

    const ludoCountSelect = document.getElementById('ludo-player-count');
    if (ludoCountSelect) {
      ludoCountSelect.addEventListener('change', () => {
        const count = parseInt(ludoCountSelect.value, 10);
        const p3Row = document.getElementById('ludo-p3-config');
        const p4Row = document.getElementById('ludo-p4-config');
        if (p3Row) p3Row.style.display = count >= 3 ? 'flex' : 'none';
        if (p4Row) p4Row.style.display = count >= 4 ? 'flex' : 'none';

        const p3NameWrap = document.getElementById('setup-player3-wrap');
        const p4NameWrap = document.getElementById('setup-player4-wrap');
        if (p3NameWrap) p3NameWrap.style.display = (this.pendingGameType === 'ludo' && count >= 3) ? 'flex' : 'none';
        if (p4NameWrap) p4NameWrap.style.display = (this.pendingGameType === 'ludo' && count >= 4) ? 'flex' : 'none';

        const twoPlayerGroup = document.getElementById('ludo-two-player-format-group');
        if (twoPlayerGroup) {
          twoPlayerGroup.style.display = (this.pendingGameType === 'ludo' && count === 2) ? 'block' : 'none';
        }
      });
    }

    document.querySelectorAll('input[name="ludo-mode"]').forEach(r => {
      r.addEventListener('change', () => this.updateLudoModeVisibility());
    });
  }

  handlePlayModeChange(mode) {
    const onlineBox = document.getElementById('setup-online-room-box');
    const ludoDiff = document.getElementById('ludo-difficulty-group');
    const ludoRoster = document.getElementById('ludo-roster-group');
    const tttDiff = document.getElementById('ttt-difficulty-group');
    const chessDiff = document.getElementById('chess-difficulty-group');
    const p2Wrap = document.getElementById('setup-player2-wrap');
    const p2Badge = document.getElementById('setup-p2-badge');
    const p2Input = document.getElementById('setup-player2-name');

    const gType = this.pendingGameType;

    if (mode === 'online') {
      if (onlineBox) onlineBox.style.display = 'block';
      if (ludoDiff) ludoDiff.style.display = 'none';
      if (ludoRoster) ludoRoster.style.display = 'none';
      if (tttDiff) tttDiff.style.display = 'none';
      if (chessDiff) chessDiff.style.display = 'none';
      if (p2Wrap) p2Wrap.style.display = 'none';
      this.updateSetupFriendsChips();
    } else if (mode === 'pvp') {
      if (onlineBox) onlineBox.style.display = 'none';
      if (ludoDiff) ludoDiff.style.display = 'none';
      if (ludoRoster) ludoRoster.style.display = 'block';
      if (tttDiff) tttDiff.style.display = 'none';
      if (chessDiff) chessDiff.style.display = 'none';
      if (p2Wrap) p2Wrap.style.display = 'block';
      if (p2Badge) {
        if (gType === 'ludo') p2Badge.textContent = 'Green Yard (Friend)';
        else if (gType === 'tictactoe') p2Badge.textContent = 'Player O (Friend)';
        else if (gType === 'chess') p2Badge.textContent = 'Black Army (Friend)';
        else p2Badge.textContent = 'Player 2 (Friend)';
      }
      if (p2Input && p2Input.value === 'AI Bot') p2Input.value = 'Friend';
      ['ludo-p1-ai', 'ludo-p2-ai', 'ludo-p3-ai', 'ludo-p4-ai'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.checked = false;
      });
    } else {
      // AI (Human vs AI)
      if (onlineBox) onlineBox.style.display = 'none';
      if (ludoDiff) ludoDiff.style.display = 'block';
      if (ludoRoster) ludoRoster.style.display = 'block';
      if (tttDiff) tttDiff.style.display = 'block';
      if (chessDiff) chessDiff.style.display = 'block';
      if (p2Wrap) p2Wrap.style.display = 'block';
      if (p2Badge) {
        if (gType === 'ludo') p2Badge.textContent = 'Green Yard (AI Bot)';
        else if (gType === 'tictactoe') p2Badge.textContent = 'Player O (AI Bot)';
        else if (gType === 'chess') p2Badge.textContent = 'Black Army (AI Bot)';
        else p2Badge.textContent = 'Player 2 (AI Bot)';
      }
      if (p2Input && p2Input.value === 'Friend') p2Input.value = 'AI Bot';
      const p1El = document.getElementById('ludo-p1-ai');
      if (p1El) p1El.checked = false;
      ['ludo-p2-ai', 'ludo-p3-ai', 'ludo-p4-ai'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.checked = true;
      });
    }

    this.updateLudoModeVisibility();
  }

  executeDirectJoin(code) {
    const cleanCode = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').trim();
    if (!cleanCode || cleanCode.length < 4) {
      this.showPopup({
        title: 'Invalid Room Code ⚠️',
        message: 'Please enter a valid 6-character room code to connect with your friend.',
        type: 'warning',
        icon: '⚠️',
        confirmText: 'Try Again'
      });
      return;
    }

    const type = this.pendingGameType || 'ludo';
    const profile = window.gameStorage.getProfile();
    const inputName = document.getElementById('setup-player1-name')?.value.trim();
    const guestName = inputName || profile.name;

    // If player does not have a custom name filled, open the profile popup to require name!
    if (!guestName || guestName === 'Player 1' || guestName === 'Guest Player') {
      this.closeGameSetup();
      this.openJoinGameWithNameModal(cleanCode, type, 'Host');
      return;
    }

    this.closeGameSetup();
    document.getElementById('modal-join-game-with-name')?.classList.remove('open');

    const avatar = profile.avatar || '🦊';
    this.showToast(`⚡ Connecting to room ${cleanCode}...`, 'info');
    window.multiplayerManager.joinRoom(cleanCode, type, guestName, 'Host', avatar);
    this.openGuestLobbyModal(cleanCode, type, 'Host', guestName, avatar);
  }

  launchConfiguredGame() {
    this.ensureProfileBeforePlay(() => {
      const mode = document.querySelector('input[name="global-play-mode"]:checked')?.value || 'ai';
      const type = this.pendingGameType;

      if (mode === 'online') {
        const codeInput = document.getElementById('input-join-room-code');
        const code = codeInput ? codeInput.value.trim() : '';

        // If join tab is selected or user typed a code into the box, join immediately!
        if (this.onlineActionType === 'join' || (code && code.length >= 4)) {
          this.executeDirectJoin(code);
          return;
        }

        this.closeGameSetup();
        this.openRoomLobby(type);
        return;
      }

      this.closeGameSetup();
      this.startGameWithMode(type, mode);
    });
  }

  openRoomLobby(gameType, options = {}) {
    this.pendingGameType = gameType;
    this._lastLobbyToastRoom = null;
    this._startedMatchRoom = null;
    const hostNameInput = document.getElementById('setup-player1-name')?.value.trim();
    const profile = window.gameStorage.getProfile();
    const hostName = hostNameInput || profile.name || 'Host';
    const hostAvatar = profile.avatar || '🥷';
    const ludoMode = document.querySelector('input[name="ludo-mode"]:checked')?.value || 'individual';
    const defaultCount = (ludoMode === 'team') ? 2 : parseInt(document.getElementById('ludo-player-count')?.value || '2', 10);
    const count = options.playerCount || defaultCount;
    const twoPlayerFormat = options.twoPlayerFormat || (
      (ludoMode === 'team')
        ? 'double'
        : (count === 2 ? (document.querySelector('input[name="ludo-two-player-format"]:checked')?.value || 'single') : 'standard')
    );
    const chessTimerMinutes = parseInt(document.getElementById('chess-timer-select')?.value || '10', 10);

    let room;
    if (options.reuseExistingRoom && window.multiplayerManager?.roomCode && window.multiplayerManager.isHost) {
      window.multiplayerManager.gameType = gameType;
      room = {
        roomCode: window.multiplayerManager.roomCode,
        shareLink: window.multiplayerManager.getShareableLink(
          window.multiplayerManager.roomCode,
          gameType,
          hostName,
          window.multiplayerManager.twoPlayerFormat || twoPlayerFormat,
          window.multiplayerManager.playerCount || count
        )
      };
    } else {
      room = window.multiplayerManager.createRoom(gameType, hostName, hostAvatar, { twoPlayerFormat, playerCount: count, chessTimerMinutes });
    }
    const modal = document.getElementById('modal-room-lobby');
    const lobbyDialog = modal?.querySelector('.modal-dialog');
    if (lobbyDialog) {
      lobbyDialog.classList.remove('lobby-bg-ludo', 'lobby-bg-tictactoe', 'lobby-bg-chess');
      lobbyDialog.classList.add(`lobby-bg-${gameType}`);
    }
    const titleEl = document.getElementById('lobby-modal-title');
    const codeEl = document.getElementById('lobby-room-code');
    const linkInput = document.getElementById('lobby-share-link-input');

    if (titleEl) titleEl.textContent = 'Game Room Ready! 🌐';
    if (codeEl) codeEl.textContent = room.roomCode;
    if (linkInput) linkInput.value = room.shareLink;

    // SHOW HOST CONTROLS (Room Owner)
    const hostView = document.getElementById('lobby-host-view');
    const hostFooter = document.getElementById('lobby-host-footer');
    const guestView = document.getElementById('lobby-guest-view');
    const friendCard = document.getElementById('lobby-friend-card');
    const waitingText = document.getElementById('lobby-waiting-text');
    const statusDot = document.getElementById('lobby-status-dot');
    const startBtn = document.getElementById('btn-start-room-now');
    const startBtnText = document.getElementById('btn-start-room-text');

    if (hostView) hostView.style.display = 'block';
    if (guestView) guestView.style.display = 'none';

    // Host Footer: Host can always start match with friend (never play with bot in online mode)
    if (hostFooter) hostFooter.style.display = 'flex';
    if (startBtn) {
      startBtn.style.display = 'flex';
      startBtn.disabled = false;
      const initialFriendName = window.multiplayerManager.hasGuestJoined ? (window.multiplayerManager.guestName || 'Friend') : null;
      if (initialFriendName) {
        startBtn.classList.add('friend-ready');
        if (startBtnText) {
          startBtnText.textContent = `START MATCH WITH ${initialFriendName.toUpperCase()} 🚀`;
        }
      } else {
        startBtn.classList.remove('friend-ready');
        if (startBtnText) {
          startBtnText.textContent = 'START MATCH WITH FRIEND 🚀';
        }
      }
      startBtn.onclick = () => {
        window.soundEngine?.playClick();
        window.multiplayerManager.isMatchStarted = true;
        const fName = (window.multiplayerManager.guestName && window.multiplayerManager.guestName.trim()) ? window.multiplayerManager.guestName.trim() : 'Friend';
        const finalCount = window.multiplayerManager.playerCount || count || 2;
        const finalFormat = (finalCount === 2) ? (window.multiplayerManager.twoPlayerFormat || twoPlayerFormat || 'single') : 'standard';
        const finalChessTimer = window.multiplayerManager.chessTimerMinutes || chessTimerMinutes || 10;
        // Broadcast match start to guest across all channels with twoPlayerFormat & playerCount
        window.multiplayerManager.sendStartMatch({ twoPlayerFormat: finalFormat, playerCount: finalCount, chessTimerMinutes: finalChessTimer });
        modal.classList.remove('open');
        this.startGameWithMode(gameType || window.multiplayerManager.gameType, 'online', hostName, fName, finalFormat, finalCount);
      };
    }

    // Update waiting / friend connected status
    if (window.multiplayerManager.hasGuestJoined) {
      this.updateLobbyFriendConnected(window.multiplayerManager.guestName, window.multiplayerManager.guestAvatar);
    } else {
      if (friendCard) friendCard.style.display = 'none';
      if (waitingText) {
        waitingText.innerHTML = `<span>Waiting for friend to connect...</span><br><small style="color:var(--text-muted);font-weight:600;font-size:0.75rem;">🔒 Match will unlock automatically when friend joins!</small> <button id="btn-force-refresh-lobby" type="button" style="display:inline-block;margin-top:5px;background:none;border:1px solid var(--border-color);border-radius:10px;padding:2px 8px;font-size:0.72rem;cursor:pointer;color:var(--primary);font-weight:700;">Check Status 🔄</button>`;
        const forceRefreshBtn = document.getElementById('btn-force-refresh-lobby');
        if (forceRefreshBtn) {
          forceRefreshBtn.onclick = (e) => {
            e.stopPropagation();
            this.showToast('Checking connection with friend... 🔄', 'info');
            if (window.multiplayerManager?.checkConnectionStatus) {
              window.multiplayerManager.checkConnectionStatus();
            }
            if (window.multiplayerManager?.hasGuestJoined) {
              this.updateLobbyFriendConnected(window.multiplayerManager.guestName, window.multiplayerManager.guestAvatar);
            }
          };
        }
      }
      if (statusDot) {
        statusDot.style.background = '#f59e0b';
        statusDot.style.boxShadow = '0 0 10px #f59e0b';
      }
    }

    this.updateActiveRoomHeader(gameType, room.roomCode);
    if (modal) modal.classList.add('open');

    // Register listener when opponent connects
    window.multiplayerManager.onPlayerJoined = (guestName, guestAvatar) => {
      this.updateLobbyFriendConnected(guestName, guestAvatar);
    };

    // If friend had already joined, immediately update host UI to unlock match
    if (window.multiplayerManager.hasGuestJoined) {
      this.updateLobbyFriendConnected(window.multiplayerManager.guestName, window.multiplayerManager.guestAvatar);
    } else if (window.multiplayerManager?.checkConnectionStatus) {
      window.multiplayerManager.checkConnectionStatus();
    }
  }

  updateLobbyFriendConnected(guestName, guestAvatar) {
    const friendDisplayName = (guestName && guestName.trim()) ? guestName.trim() : 'Friend';
    const currentRoom = window.multiplayerManager?.roomCode || '';
    const toastKey = `${currentRoom}:${friendDisplayName}`;
    if (this._lastLobbyToastRoom !== toastKey) {
      this._lastLobbyToastRoom = toastKey;
      this.showToast(`🎉 ${friendDisplayName} joined your room!`, 'success');
      try { window.soundEngine?.playCelebration(); } catch (e) {}
    }

    const waitingText = document.getElementById('lobby-waiting-text');
    const statusDot = document.getElementById('lobby-status-dot');
    const friendCard = document.getElementById('lobby-friend-card');
    const hostFooter = document.getElementById('lobby-host-footer');
    const startBtn = document.getElementById('btn-start-room-now');
    const startBtnText = document.getElementById('btn-start-room-text');

    // 1. Status Dot -> Green
    if (statusDot) {
      statusDot.style.background = '#10b981';
      statusDot.style.boxShadow = '0 0 16px rgba(16, 185, 129, 0.9)';
    }

    // 2. Status Text -> Green Connected & Ready
    if (waitingText) {
      waitingText.innerHTML = `<span style="color: #10b981; font-weight: 800; font-size: 0.95rem;">🎉 ${this.escapeHtml(friendDisplayName)} is connected &amp; ready to play!</span>`;
    }

    // 3. Friend Profile Card -> Show
    if (friendCard) {
      friendCard.style.display = 'flex';
      const nameEl = document.getElementById('lobby-friend-name');
      const avatarEl = document.getElementById('lobby-friend-avatar');
      if (nameEl) nameEl.textContent = friendDisplayName;
      if (avatarEl) this.renderAvatarIntoElement(avatarEl, guestAvatar || '🦊', friendDisplayName);
    }

    // 4. Upgrade Start Button -> Unlock and Green
    if (hostFooter) hostFooter.style.display = 'flex';
    if (startBtn) {
      startBtn.style.display = 'flex';
      startBtn.disabled = false;
      startBtn.classList.add('friend-ready');
      if (startBtnText) {
        startBtnText.textContent = `START MATCH WITH ${friendDisplayName.toUpperCase()} 🚀`;
      }
      startBtn.onclick = () => {
        try { window.soundEngine?.playClick(); } catch (e) {}
        window.multiplayerManager.isMatchStarted = true;
        const count = window.multiplayerManager.playerCount || parseInt(document.getElementById('ludo-player-count')?.value || '2', 10);
        const format = (count === 2)
          ? (window.multiplayerManager.twoPlayerFormat || document.querySelector('input[name="ludo-two-player-format"]:checked')?.value || 'single')
          : 'standard';
        const timerMinutes = window.multiplayerManager.chessTimerMinutes || parseInt(document.getElementById('chess-timer-select')?.value || '10', 10);
        window.multiplayerManager.sendStartMatch({ twoPlayerFormat: format, playerCount: count, chessTimerMinutes: timerMinutes });
        document.getElementById('modal-room-lobby')?.classList.remove('open');
        const gType = this.pendingGameType || window.multiplayerManager.gameType || 'ludo';
        this.startGameWithMode(gType, 'online', window.multiplayerManager.hostName, friendDisplayName, format, count);
      };
    }
  }

  openGuestLobbyModal(roomCode, gameType, hostName, guestName, avatar) {
    this.pendingGameType = gameType;
    this._startedMatchRoom = null;
    const modal = document.getElementById('modal-room-lobby');
    if (!modal) return;

    // Set modal title
    const titleEl = document.getElementById('lobby-modal-title');
    if (titleEl) titleEl.textContent = 'Connected to Room! 🌐';

    // HIDE ALL HOST CONTROLS & FOOTER (Play button and share links hidden from joiner)
    const hostView = document.getElementById('lobby-host-view');
    const hostFooter = document.getElementById('lobby-host-footer');
    const guestView = document.getElementById('lobby-guest-view');

    if (hostView) hostView.style.display = 'none';
    if (hostFooter) hostFooter.style.display = 'none';
    if (guestView) guestView.style.display = 'block';

    // Update guest view elements
    const codeEl = document.getElementById('lobby-guest-code-display');
    const hostNameEl = document.getElementById('lobby-guest-host-name');
    const hostHighlightEl = document.getElementById('guest-host-name-highlight');
    const hostAvatarEl = document.getElementById('lobby-guest-host-avatar');
    const modeBadgeEl = document.getElementById('lobby-guest-mode-badge');

    let cleanHostName = hostName || 'Host';
    if (typeof cleanHostName === 'string' && (cleanHostName.startsWith('data:') || cleanHostName.includes('base64') || cleanHostName.length > 25)) {
      cleanHostName = 'Host';
    }

    if (codeEl) codeEl.textContent = roomCode;
    if (hostNameEl) hostNameEl.textContent = cleanHostName;
    if (hostHighlightEl) hostHighlightEl.textContent = cleanHostName;
    if (hostAvatarEl) this.renderAvatarIntoElement(hostAvatarEl, window.multiplayerManager.hostAvatar || '👑', cleanHostName);

    const currentFmt = window.multiplayerManager.twoPlayerFormat || 'single';
    if (modeBadgeEl) {
      if (gameType === 'ludo') {
        modeBadgeEl.style.display = 'block';
        modeBadgeEl.textContent = currentFmt === 'double' ? '🎲 2 Players • Double (2 Colors Each)' : '🎲 2 Players • Single (1 Color Each)';
      } else {
        modeBadgeEl.style.display = 'none';
      }
    }

    this.updateActiveRoomHeader(gameType, roomCode);
    modal.classList.add('open');

    // When Host acknowledges handshake, update host info
    window.multiplayerManager.onHostAcknowledged = (hName, hAvatar, format, count) => {
      let cleanHName = hName || 'Host';
      if (typeof cleanHName === 'string' && (cleanHName.startsWith('data:') || cleanHName.includes('base64') || cleanHName.length > 25)) {
        cleanHName = 'Host';
      }
      if (hostNameEl) hostNameEl.textContent = cleanHName;
      if (hostHighlightEl) hostHighlightEl.textContent = cleanHName;
      if (hostAvatarEl) this.renderAvatarIntoElement(hostAvatarEl, hAvatar || '👑', cleanHName);
      const waitingHeading = document.getElementById('guest-waiting-heading');
      if (waitingHeading) {
        waitingHeading.innerHTML = `<span style="color:#10b981;font-weight:800;">🎉 Connected to ${this.escapeHtml(cleanHName)}'s Room!</span><br><small style="font-weight:600;font-size:0.8rem;color:var(--text-muted);">Waiting for ${this.escapeHtml(cleanHName)} to start match...</small>`;
      }
      const activeGame = window.multiplayerManager.gameType || gameType;
      const fmt = format || window.multiplayerManager.twoPlayerFormat || 'single';
      const cnt = count || window.multiplayerManager.playerCount || 2;
      this.pendingGameType = activeGame;
      this.updateActiveRoomHeader(activeGame, roomCode);
      if (modeBadgeEl && activeGame === 'ludo') {
        modeBadgeEl.style.display = 'block';
        if (cnt === 2) {
          modeBadgeEl.textContent = fmt === 'double' ? '🎲 2 Players • Double (2 Colors Each)' : '🎲 2 Players • Single (1 Color Each)';
        } else {
          modeBadgeEl.textContent = `🎲 ${cnt} Players Match`;
        }
      } else if (modeBadgeEl) {
        modeBadgeEl.style.display = 'none';
      }
    };

    // When Host launches the match, auto-close lobby and start!
    window.multiplayerManager.onMatchStarted = (payload) => {
      const activeRoom = window.multiplayerManager?.roomCode || roomCode;
      if (this._startedMatchRoom === activeRoom) return;
      this._startedMatchRoom = activeRoom;
      console.log('[App] Match started by host!', payload);
      const gType = payload?.gameType || window.multiplayerManager.gameType || gameType || 'ludo';
      const hName = payload?.hostName || window.multiplayerManager.hostName || hostName || 'Host';
      const gName = payload?.guestName || window.multiplayerManager.guestName || guestName || 'Friend';
      const format = payload?.twoPlayerFormat || window.multiplayerManager.twoPlayerFormat || 'single';
      const count = payload?.playerCount || window.multiplayerManager.playerCount || 2;
      this.showToast(`🚀 Match started by ${hName}! Let's Play!`, 'success');
      modal.classList.remove('open');
      this.startGameWithMode(gType, 'online', hName, gName, format, count);
    };
  }

  setupRoomLobbyModal() {
    const copyCodeBtn = document.getElementById('btn-copy-code-action');
    const copyLinkBtn = document.getElementById('btn-copy-link-action');
    const whatsappBtn = document.getElementById('btn-lobby-whatsapp-share') || document.getElementById('btn-share-whatsapp');
    const nativeShareBtn = document.getElementById('btn-native-share');
    const startNowBtn = document.getElementById('btn-start-room-now');

    if (copyCodeBtn) {
      copyCodeBtn.addEventListener('click', () => {
        const code = document.getElementById('lobby-room-code')?.textContent;
        if (code) {
          navigator.clipboard.writeText(code).then(() => {
            this.showToast(`📋 Room Code ${code} copied!`, 'success');
            window.soundEngine.playClick();
          });
        }
      });
    }

    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', () => {
        const link = document.getElementById('lobby-share-link-input')?.value;
        if (link) {
          navigator.clipboard.writeText(link).then(() => {
            this.showToast(`🔗 Share Link copied to clipboard!`, 'success');
            window.soundEngine.playClick();
          });
        }
      });
    }

    if (whatsappBtn) {
      whatsappBtn.addEventListener('click', () => {
        const code = document.getElementById('lobby-room-code')?.textContent || '';
        const link = document.getElementById('lobby-share-link-input')?.value || window.location.href;
        const hostName = window.multiplayerManager?.hostName || 'Player';
        const gameType = (this.pendingGameType || 'Ludo').toUpperCase();

        const inviteText = `🎮 Hey! Join my ${gameType} match on PlaySphere!\n\n` +
          `👑 Host: ${hostName}\n` +
          `🔑 Game Room Code: ${code}\n` +
          `👉 Direct Join Link: ${link}`;

        // Immediately copy the link to clipboard as a reliable backup
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(link).catch(() => {});
        }

        // Open WhatsApp Web / App directly
        const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(inviteText)}`;
        window.open(waUrl, '_blank');

        this.showToast('💬 WhatsApp opened & invite link copied!', 'success');
        window.soundEngine.playClick();
      });
    }

    if (nativeShareBtn) {
      nativeShareBtn.addEventListener('click', () => {
        const code = document.getElementById('lobby-room-code')?.textContent || '';
        const link = document.getElementById('lobby-share-link-input')?.value || window.location.href;
        const hostName = window.multiplayerManager?.hostName || 'Player';
        const gameType = (this.pendingGameType || 'Ludo').toUpperCase();

        const sharePayload = {
          title: `Play ${gameType} with ${hostName}!`,
          text: `Join ${hostName}'s ${gameType} match on PlaySphere! Room Code: ${code}`,
          url: link
        };

        if (navigator.share) {
          navigator.share(sharePayload).then(() => {
            this.showToast('📤 Invite shared successfully!', 'success');
          }).catch(() => {
            // If native share was canceled or unavailable, copy to clipboard
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(`${sharePayload.text}\n${sharePayload.url}`).then(() => {
                this.showToast('📋 Match link copied to clipboard!', 'info');
              });
            }
          });
        } else {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(`${sharePayload.text}\n${sharePayload.url}`).then(() => {
              this.showToast('📋 Match link copied to clipboard!', 'info');
              window.soundEngine.playClick();
            });
          }
        }
      });
    }

    const closeLobbyBtn = document.getElementById('btn-close-lobby-modal');
    const lobbyBackdrop = document.getElementById('lobby-modal-backdrop');

    const handleCloseLobby = () => {
      const modal = document.getElementById('modal-room-lobby');
      if (window.multiplayerManager && !window.multiplayerManager.connected) {
        window.multiplayerManager.leaveRoom(false);
        ['ludo', 'ttt', 'chess'].forEach(g => this.updateActiveRoomHeader(g, null));
        this.showToast('Room closed. You can create a new room anytime!', 'info');
      }
      modal?.classList.remove('open');
    };

    if (closeLobbyBtn) closeLobbyBtn.addEventListener('click', handleCloseLobby);
    if (lobbyBackdrop) lobbyBackdrop.addEventListener('click', handleCloseLobby);

    ['ludo', 'ttt', 'chess'].forEach(g => {
      const btn = document.getElementById(`btn-copy-${g}-room`);
      if (btn) {
        btn.addEventListener('click', () => {
          const code = window.multiplayerManager.roomCode;
          if (code) {
            const link = window.multiplayerManager.getShareableLink(code, g, window.multiplayerManager.hostName);
            navigator.clipboard.writeText(link).then(() => {
              this.showToast(`🔗 Room link copied!`, 'info');
            });
          }
        });
      }
    });
  }

  // =========================================================================
  // Join Game With Custom Player Name Modal
  // =========================================================================
  openJoinGameWithNameModal(roomCode, gameType, hostName = 'Friend', format = null, playerCount = null) {
    this.pendingGameType = gameType;
    if (format) {
      this.pendingTwoPlayerFormat = format;
      if (window.multiplayerManager) {
        window.multiplayerManager.twoPlayerFormat = format;
      }
    }
    if (playerCount) {
      if (window.multiplayerManager) {
        window.multiplayerManager.playerCount = playerCount;
      }
    }
    this.pendingJoinData = { roomCode, gameType, hostName, format, playerCount };

    const modal = document.getElementById('modal-join-game-with-name');
    const titleEl = document.getElementById('join-modal-title');
    const inviteText = document.getElementById('join-invite-text');
    const badgeEl = document.getElementById('join-invite-game-badge');
    const codeEl = document.getElementById('join-modal-room-code');
    const nameInput = document.getElementById('input-join-player-name');
    const errorHint = document.getElementById('join-name-error');

    const gameNames = { ludo: 'Ludo Championship', tictactoe: 'Tic-Tac-Toe Arena', chess: 'Tournament Chess' };

    const safeHostName = window.SecurityShield ? window.SecurityShield.sanitizeName(hostName, 'Friend', 24) : hostName;
    if (titleEl) titleEl.textContent = `Join ${gameNames[gameType] || 'Match'}! 🎮`;
    if (inviteText) inviteText.innerHTML = `<strong>${this.escapeHtml(safeHostName)}</strong> invited you to play!`;
    if (badgeEl) badgeEl.textContent = gameNames[gameType] || gameType.toUpperCase();
    if (codeEl) codeEl.textContent = roomCode;

    if (nameInput) {
      nameInput.value = '';
      nameInput.classList.remove('input-error');
      nameInput.placeholder = 'Your Name is Required';
    }
    if (errorHint) errorHint.style.display = 'none';

    if (modal) modal.classList.add('open');
    setTimeout(() => { nameInput?.focus(); }, 200);
  }

  setupJoinWithNameModal() {
    const confirmBtn = document.getElementById('btn-confirm-join-with-name');
    const nameInput = document.getElementById('input-join-player-name');
    const errorHint = document.getElementById('join-name-error');

    if (nameInput) {
      nameInput.addEventListener('input', () => {
        if (nameInput.value.trim()) {
          nameInput.classList.remove('input-error');
          if (errorHint) errorHint.style.display = 'none';
        }
      });
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          confirmBtn?.click();
        }
      });
    }

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (!this.pendingJoinData) return;
        const guestName = nameInput ? nameInput.value.trim() : '';

        if (!guestName) {
          if (nameInput) {
            nameInput.classList.add('input-error');
            nameInput.focus();
          }
          if (errorHint) errorHint.style.display = 'block';
          this.showToast('⚠️ Please enter your name to join the match!', 'warning');
          return;
        }

        const avatar = document.querySelector('.join-avatar-item.selected')?.dataset.avatar || '🦊';
        window.gameStorage.updateProfile({ name: guestName, avatar });
        this.updateHomeScreen();
        this.updateProfileScreen();
        this.updateStatsScreen();
        this.updateLeaderboardScreen();
    this.updateFriendRequestsVisibility();

        const { roomCode, gameType, hostName, format, playerCount } = this.pendingJoinData;
        const chosenFormat = format || this.pendingTwoPlayerFormat || window.multiplayerManager?.twoPlayerFormat || 'single';
        const chosenCount = playerCount || window.multiplayerManager?.playerCount || 2;
        document.getElementById('modal-join-game-with-name')?.classList.remove('open');

        this.showToast(`⚡ Connecting to ${hostName}'s room...`, 'info');
        window.multiplayerManager.joinRoom(roomCode, gameType, guestName, hostName, avatar, { twoPlayerFormat: chosenFormat, playerCount: chosenCount });
        this.openGuestLobbyModal(roomCode, gameType, hostName, guestName, avatar);
      });
    }

    document.querySelectorAll('.join-avatar-item').forEach(item => {
      item.addEventListener('click', () => {
        document.querySelectorAll('.join-avatar-item').forEach(i => i.classList.remove('selected'));
        item.classList.add('selected');
        window.soundEngine.playClick();
      });
    });

    // Close button & backdrop handlers for Join modal
    const closeBtn = document.getElementById('btn-close-join-modal');
    const declineBtn = document.getElementById('btn-decline-join-modal');
    const backdrop = document.getElementById('join-modal-backdrop');

    const handleDismissAttempt = () => {
      const guestName = nameInput ? nameInput.value.trim() : '';
      if (!guestName) {
        if (nameInput) {
          nameInput.classList.add('input-error');
          nameInput.focus();
        }
        if (errorHint) errorHint.style.display = 'block';
        this.showToast('⚠️ Please enter your name to join the match!', 'warning');
      } else {
        document.getElementById('modal-join-game-with-name')?.classList.remove('open');
      }
    };

    if (closeBtn) closeBtn.addEventListener('click', handleDismissAttempt);
    if (backdrop) backdrop.addEventListener('click', handleDismissAttempt);

    if (declineBtn) {
      declineBtn.addEventListener('click', () => {
        document.getElementById('modal-join-game-with-name')?.classList.remove('open');
        if (window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        this.navigate('home');
        this.showToast('Match invite dismissed. Enjoy browsing games!', 'info');
      });
    }
  }

  checkInviteUrlOnStart() {
    const safeParams = window.SecurityShield ? window.SecurityShield.getSafeUrlParams() : null;
    const params = new URLSearchParams(window.location.search);
    const room = safeParams ? safeParams.room : params.get('room');
    if (room) {
      const game = safeParams ? safeParams.game : (params.get('game') || 'ludo');
      const host = safeParams ? safeParams.host : (params.get('host') || 'Friend');
      const format = safeParams ? safeParams.format : (params.get('format') || 'single');
      const players = safeParams ? safeParams.players : parseInt(params.get('players') || '2', 10);
      if (window.multiplayerManager) {
        window.multiplayerManager.twoPlayerFormat = format;
        window.multiplayerManager.playerCount = players;
      }
      const ludoCountEl = document.getElementById('ludo-player-count');
      if (ludoCountEl) ludoCountEl.value = String(players);
      const singleRadio = document.querySelector('input[name="ludo-two-player-format"][value="single"]');
      const doubleRadio = document.querySelector('input[name="ludo-two-player-format"][value="double"]');
      if (format === 'double' && doubleRadio) doubleRadio.checked = true;
      else if (singleRadio) singleRadio.checked = true;

      setTimeout(() => {
        if (window.authManager && window.authManager.shouldShowLoginAfterLoader()) {
          this._deferredInviteAfterAuth = { room, game, host, format, players };
        } else {
          this.openJoinGameWithNameModal(room, game, host, format, players);
        }
      }, 50);
    }
  }

  setupMultiplayerLifecycle() {
    if (!window.multiplayerManager) return;

    // 1. Handle player left / quit notification
    window.multiplayerManager.onPlayerLeft = (payload) => {
      // ONLY trigger quit popup if the match is actually in progress!
      // In the room lobby, transient disconnects should never close the room or kick players out.
      if (!window.multiplayerManager.isMatchStarted) {
        console.log('[App] Opponent disconnected during lobby wait (ignored, keeping lobby open)');
        return;
      }

      const isHost = window.multiplayerManager.isHost;
      const sender = payload.sender || (isHost ? 'guest' : 'host');
      const name = payload.name || (sender === 'guest' ? (window.multiplayerManager.guestName || 'Opponent') : (window.multiplayerManager.hostName || 'Opponent'));

      // Deactivate ongoing game engines and clear all timers
      if (window.ludoGame) {
        window.ludoGame.gameActive = false;
        if (window.ludoGame.turnTimer) clearInterval(window.ludoGame.turnTimer);
        if (window.ludoGame.aiMoveTimeout) clearTimeout(window.ludoGame.aiMoveTimeout);
        if (window.ludoGame.activeStepInterval) clearInterval(window.ludoGame.activeStepInterval);
        if (window.ludoGame.activeReturnInterval) clearInterval(window.ludoGame.activeReturnInterval);
        window.ludoGame.isMovingPawn = false;
      }
      if (window.ticTacToeGame) {
        window.ticTacToeGame.gameActive = false;
      }
      if (window.chessGame) {
        window.chessGame.gameActive = false;
        if (window.chessGame.timerInterval) clearInterval(window.chessGame.timerInterval);
      }

      // Close all modals except alert popup
      document.querySelectorAll('.app-modal.open').forEach(m => {
        if (m.id !== 'modal-alert-popup') m.classList.remove('open');
      });

      console.log(`[App] Opponent (${name}) left/quit the match.`);
      this.showPopup({
        title: 'Opponent Quit the Match 🚪',
        message: `<strong>${name}</strong> has quit the match. The game is closed.`,
        type: 'warning',
        icon: '🚪',
        confirmText: 'OK',
        cancelText: null,
        onConfirm: () => {
          // [PlaySphere Enhancement]: Automatically move to Home screen when OK is clicked
          this.returnToHome(false);
        }
      });

      // Reset lobby UI if host lobby is open
      if (isHost) {
        const friendCard = document.getElementById('lobby-friend-card');
        const waitingText = document.getElementById('lobby-waiting-text');
        const statusDot = document.getElementById('lobby-status-dot');
        const startBtn = document.getElementById('btn-start-room-now');
        const startBtnText = document.getElementById('btn-start-room-text');

        if (friendCard) friendCard.style.display = 'none';
        if (waitingText) waitingText.innerHTML = `Waiting for friend to connect...`;
        if (statusDot) {
          statusDot.style.background = '#f59e0b';
          statusDot.style.boxShadow = '0 0 10px rgba(245, 158, 11, 0.4)';
        }
        if (startBtn) {
          startBtn.classList.remove('friend-ready');
          if (startBtnText) startBtnText.textContent = 'START MATCH WITH FRIEND 🚀';
        }
      }
    };

    // 2. Handle Re-Match Request on Friend / Opponent device (Shows Accept / Decline prompt)
    window.multiplayerManager.onRematchRequested = (payload) => {
      const gType = payload?.gameType || this.pendingGameType || this.currentScreen || 'ludo';
      const sender = payload?.senderName || payload?.hostName || 'Your friend';

      // If this player also clicked rematch, both want to play! Start immediately!
      if (this.hasPendingRematchRequest) {
        this.hasPendingRematchRequest = false;
        document.getElementById('modal-game-over')?.classList.remove('open');
        document.getElementById('modal-alert-popup')?.classList.remove('open');
        document.querySelectorAll('.app-popup-overlay').forEach(el => el.remove());
        const myName = window.multiplayerManager.isHost ? window.multiplayerManager.hostName : window.multiplayerManager.guestName;
        const format = payload?.twoPlayerFormat || window.multiplayerManager.twoPlayerFormat || window.ludoGame?.twoPlayerFormat || 'single';
        const count = payload?.playerCount || window.multiplayerManager.playerCount || (window.ludoGame?.players?.length === 2 ? 2 : 4);
        window.multiplayerManager.sendAction('REMATCH_ACCEPTED', {
          senderName: myName,
          twoPlayerFormat: format,
          playerCount: count,
          gameType: gType
        });
        this.showToast('🚀 Both agreed! Starting new match...', 'success');
        this.restartCurrentGame(gType, format, count);
        return;
      }

      // Close game over modal and prompt user to Accept or Decline
      this._incomingRematchPromptActive = true;
      document.getElementById('modal-game-over')?.classList.remove('open');
      document.getElementById('modal-alert-popup')?.classList.remove('open');
      document.querySelectorAll('.app-popup-overlay').forEach(el => el.remove());

      this.showConfirm(
        `<strong>${this.escapeHtml(sender)}</strong> wants to play a re-match! Do you want to accept and play again?`,
        'Re-Match Requested! ⚔️',
        () => {
          // User accepted rematch!
          this._incomingRematchPromptActive = false;
          this.hasPendingRematchRequest = false;
          const myName = window.multiplayerManager.isHost ? window.multiplayerManager.hostName : window.multiplayerManager.guestName;
          const format = payload?.twoPlayerFormat || window.multiplayerManager.twoPlayerFormat || window.ludoGame?.twoPlayerFormat || 'single';
          const count = payload?.playerCount || window.multiplayerManager.playerCount || (window.ludoGame?.players?.length === 2 ? 2 : 4);
          window.multiplayerManager.sendAction('REMATCH_ACCEPTED', {
            senderName: myName,
            twoPlayerFormat: format,
            playerCount: count,
            gameType: gType
          });
          this.showToast('🚀 Re-Match accepted! Starting game...', 'success');
          this.restartCurrentGame(gType, format, count, { preserveScores: true });
        },
        {
          type: 'success',
          icon: '⚔️',
          confirmText: 'Accept & Play Again 🚀',
          cancelText: 'Decline 🚪',
          onCancel: () => {
            // User declined rematch
            this._incomingRematchPromptActive = false;
            this.hasPendingRematchRequest = false;
            const myName = window.multiplayerManager.isHost ? window.multiplayerManager.hostName : window.multiplayerManager.guestName;
            window.multiplayerManager.sendAction('REMATCH_DECLINED', {
              senderName: myName,
              gameType: gType
            });
            this.hidePostGameDock();
            this.reopenGameOverIfInGame();
            this.showToast('Re-match declined. You can play again anytime!', 'info');
          }
        }
      );
    };

    // 3. Handle Re-Match Accepted on Requester's device
    window.multiplayerManager.onRematchAccepted = (payload) => {
      this._incomingRematchPromptActive = false;
      this.hasPendingRematchRequest = false;
      const gType = payload?.gameType || this.pendingGameType || this.currentScreen || 'ludo';
      const sender = payload?.senderName || payload?.guestName || 'Friend';
      const format = payload?.twoPlayerFormat || window.multiplayerManager.twoPlayerFormat || window.ludoGame?.twoPlayerFormat || 'single';
      const count = payload?.playerCount || window.multiplayerManager.playerCount || (window.ludoGame?.players?.length === 2 ? 2 : 4);
      document.getElementById('modal-game-over')?.classList.remove('open');
      document.getElementById('modal-alert-popup')?.classList.remove('open');
      document.querySelectorAll('.app-popup-overlay').forEach(el => el.remove());
      this.showToast(`🎉 ${sender} accepted re-match! Match starting! 🚀`, 'success');
      this.restartCurrentGame(gType, format, count, { preserveScores: true });
    };

    // 3b. Handle Re-Match Declined on Requester's device
    window.multiplayerManager.onRematchDeclined = (payload) => {
      this._incomingRematchPromptActive = false;
      this.hasPendingRematchRequest = false;
      document.getElementById('modal-alert-popup')?.classList.remove('open');
      const sender = payload?.senderName || 'Friend';
      this.hidePostGameDock();
      this.reopenGameOverIfInGame();
      this.showToast(`❌ ${sender} declined the re-match.`, 'warning');
    };

    // 4. Handle Match Started notification (when host starts the match)
    window.multiplayerManager.onMatchStarted = (payload) => {
      const activeRoom = window.multiplayerManager?.roomCode || '';
      if (activeRoom && this._startedMatchRoom === activeRoom) return;
      if (activeRoom) this._startedMatchRoom = activeRoom;
      console.log('[App] Match started by host!', payload);
      document.getElementById('modal-room-lobby')?.classList.remove('open');
      const gType = payload?.gameType || window.multiplayerManager.gameType || this.pendingGameType || 'ludo';
      const host = payload?.hostName || window.multiplayerManager.hostName || 'Host';
      const guest = payload?.guestName || window.multiplayerManager.guestName || 'Friend';
      const format = payload?.twoPlayerFormat || window.multiplayerManager.twoPlayerFormat || 'single';
      const count = payload?.playerCount || window.multiplayerManager.playerCount || 2;
      this.showToast(`🚀 Match started by ${host}! Let's Play!`, 'success');
      this.startGameWithMode(gType, 'online', host, guest, format, count);
    };

    // 5. Global handler when opponent connects
    window.multiplayerManager.onPlayerJoined = (guestName, guestAvatar) => {
      this.updateLobbyFriendConnected(guestName, guestAvatar);
    };
  }

  setupPostGameDock() {
    const rematchBtn = document.getElementById('btn-dock-rematch');
    const setupBtn = document.getElementById('btn-dock-setup');
    const homeBtn = document.getElementById('btn-dock-home');

    if (rematchBtn) {
      rematchBtn.addEventListener('click', () => {
        window.soundEngine?.playClick?.();
        this.requestRematch(this.currentScreen || this.pendingGameType);
      });
    }
    if (setupBtn) {
      setupBtn.addEventListener('click', () => {
        window.soundEngine?.playClick?.();
        this.hidePostGameDock();
        this.openGameSetup(this.currentScreen || this.pendingGameType || 'ludo');
      });
    }
    if (homeBtn) {
      homeBtn.addEventListener('click', () => {
        window.soundEngine?.playClick?.();
        this.hidePostGameDock();
        this.returnToHome(false);
      });
    }
  }

  showPostGameDock(gameType) {
    // Bottom post-game dock icons are kept hidden across all games
    this.hidePostGameDock();
  }

  hidePostGameDock() {
    const dock = document.getElementById('postgame-rematch-dock');
    if (!dock) return;
    dock.classList.remove('open');
    dock.hidden = true;
    dock.setAttribute('aria-hidden', 'true');
  }

  reopenGameOverIfInGame() {
    if (['ludo', 'tictactoe', 'chess'].includes(this.currentScreen)) {
      document.getElementById('modal-game-over')?.classList.add('open');
    }
  }

  showRematchWaitingDialog(type, oppName, format, count) {
    const sender = window.multiplayerManager.isHost ? window.multiplayerManager.hostName : window.multiplayerManager.guestName;
    this.showPopup({
      title: 'Waiting for Rematch... ⚔️',
      message: `Rematch request sent to <strong>${this.escapeHtml(oppName || 'your friend')}</strong>.<br>Waiting for them to accept!`,
      type: 'info',
      icon: '⏳',
      confirmText: 'Resend Request 🔄',
      cancelText: 'Cancel',
      onConfirm: () => {
        if (!this.hasPendingRematchRequest || !this.isGameInOnlineMode(type)) return;
        window.multiplayerManager.sendAction('REMATCH_REQUEST', {
          gameType: type,
          twoPlayerFormat: format,
          playerCount: count,
          senderName: sender,
          timestamp: Date.now()
        });
        this.showToast(`🔄 Rematch request re-sent to ${oppName || 'friend'}!`, 'info');
        // Keep waiting dialog open so options remain visible until opponent responds
        setTimeout(() => {
          if (this.hasPendingRematchRequest) {
            this.showRematchWaitingDialog(type, oppName, format, count);
          }
        }, 50);
      },
      onCancel: () => {
        this.hasPendingRematchRequest = false;
        this.hidePostGameDock();
        this.reopenGameOverIfInGame();
        this.showToast('Rematch waiting cancelled.', 'info');
      }
    });
  }

  requestRematch(gameType) {
    const type = gameType || this.pendingGameType || this.currentScreen || 'ludo';
    const isOnline = this.isGameInOnlineMode(type);
    if (isOnline) {
      const sender = window.multiplayerManager.isHost ? window.multiplayerManager.hostName : window.multiplayerManager.guestName;
      const oppName = window.multiplayerManager.isHost ? window.multiplayerManager.guestName : window.multiplayerManager.hostName;
      const format = window.multiplayerManager.twoPlayerFormat || window.ludoGame?.twoPlayerFormat || 'single';
      const count = window.multiplayerManager.playerCount || (window.ludoGame?.players?.length === 2 ? 2 : 4);
      this.hasPendingRematchRequest = true;
      document.getElementById('modal-game-over')?.classList.remove('open');
      this.hidePostGameDock();
      window.multiplayerManager.sendAction('REMATCH_REQUEST', {
        gameType: type,
        twoPlayerFormat: format,
        playerCount: count,
        senderName: sender,
        timestamp: Date.now()
      });
      this.showRematchWaitingDialog(type, oppName, format, count);
    } else {
      this.restartCurrentGame(type);
    }
  }

  restartCurrentGame(gameType, customFormat, customPlayerCount, extraOptions = {}) {
    const type = gameType || this.pendingGameType || this.currentScreen || 'ludo';
    const isOnline = this.isGameInOnlineMode(type);
    this.hasPendingRematchRequest = false;
    this._incomingRematchPromptActive = false;
    this.hidePostGameDock();

    // Always close Game Over modal, alert popup, and any confirmation overlays
    document.getElementById('modal-game-over')?.classList.remove('open');
    document.getElementById('modal-alert-popup')?.classList.remove('open');
    document.querySelectorAll('.app-popup-overlay').forEach(el => el.remove());

    if (isOnline) {
      const host = window.multiplayerManager.hostName || 'Player 1';
      const guest = window.multiplayerManager.guestName || 'Player 2';
      const format = customFormat || window.multiplayerManager.twoPlayerFormat || window.ludoGame?.twoPlayerFormat || 'single';
      const count = customPlayerCount || window.multiplayerManager.playerCount || (window.ludoGame?.players?.length === 2 ? 2 : 4);
      this.startGameWithMode(type, 'online', host, guest, format, count, extraOptions);
      this.showToast('🚀 New match started!', 'success');
      return;
    }

    if (type === 'ludo') {
      if (window.ludoGame) {
        window.ludoGame.restart();
      }
      this.showToast('🎲 Ludo match restarted!', 'success');
    } else if (type === 'tictactoe') {
      if (window.ticTacToeGame) {
        window.ticTacToeGame.restartRound(true);
      }
      this.showToast('⭕ Tic-Tac-Toe restarted!', 'success');
    } else if (type === 'chess') {
      if (window.chessGame) {
        const prevMax = window.chessGame.clocks ? window.chessGame.clocks.max : 600;
        const timerMins = prevMax > 0 ? Math.round(prevMax / 60) : 0;
        window.chessGame.setup({
          mode: window.chessGame.mode || 'ai',
          difficulty: window.chessGame.difficulty || 'medium',
          playerColor: window.chessGame.playerColor || 'w',
          timerMinutes: timerMins,
          whiteName: window.chessGame.whiteName || 'White',
          blackName: window.chessGame.blackName || 'Black'
        });
      }
      this.showToast('♟️ Chess match restarted!', 'success');
    }
  }

  updateActiveRoomHeader(gameType, code) {
    const badge = document.getElementById(`${gameType === 'tictactoe' ? 'ttt' : gameType}-online-indicator`);
    const codeSpan = document.getElementById(`${gameType === 'tictactoe' ? 'ttt' : gameType}-active-room-code`);
    if (badge) badge.style.display = code ? 'inline-flex' : 'none';
    if (codeSpan) codeSpan.textContent = code || '';
  }

  // =========================================================================
  // Fullscreen Video Loader & Flash Screen Transition (Before Main Page)
  // =========================================================================
  playAppIntroLoader(onComplete) {
    const overlay = document.getElementById('game-video-loader-overlay');
    const video = document.getElementById('game-loader-video-el');
    const backdropVideo = document.getElementById('game-loader-video-backdrop');
    const badgeIcon = document.getElementById('loader-badge-icon');
    const badgeName = document.getElementById('loader-badge-name');
    const statusText = document.getElementById('loader-status-text');
    const pctText = document.getElementById('loader-pct-text');
    const progressFill = document.getElementById('loader-progress-fill');
    const flashScreen = document.getElementById('loader-flash-screen');
    const soundBtn = document.getElementById('btn-loader-sound');
    const soundIcon = document.getElementById('loader-sound-icon');
    const soundText = document.getElementById('loader-sound-text');
    const skipBtn = document.getElementById('btn-loader-skip');

    if (!overlay || !video) {
      if (typeof onComplete === 'function') onComplete();
      return;
    }

    if (badgeName) badgeName.textContent = 'PlaySphere Arena';
    if (badgeIcon) badgeIcon.textContent = '🎮';

    // Reset UI states
    if (progressFill) progressFill.style.width = '0%';
    if (pctText) pctText.textContent = '0%';
    if (statusText) statusText.textContent = 'Allocating PlaySphere Engine & 3D Shaders...';
    if (flashScreen) flashScreen.classList.remove('flash-active');
    overlay.classList.remove('fade-out');
    overlay.style.display = 'flex';

    if (this._loaderPollInterval) {
      clearInterval(this._loaderPollInterval);
      this._loaderPollInterval = null;
    }

    let isCompleted = false;

    const finishAndOpenMainPage = () => {
      if (isCompleted) return;
      isCompleted = true;

      if (this._loaderPollInterval) {
        clearInterval(this._loaderPollInterval);
        this._loaderPollInterval = null;
      }

      if (progressFill) progressFill.style.width = '100%';
      if (pctText) pctText.textContent = '100%';
      if (statusText) statusText.innerHTML = '<span style="color:#22c55e; font-weight:800;">✓ Welcome! Entering PlaySphere...</span>';

      // 1. Radiant Flash Screen Burst ("looks flase screen then open")
      if (flashScreen) {
        flashScreen.classList.add('flash-active');
      }

      try {
        window.soundEngine?.playSuccess?.();
      } catch (e) {}

      // 2. Peak luminosity transition: reveal main page at 280ms
      setTimeout(() => {
        try {
          if (this.currentScreen === 'home') {
            document.body.classList.add('screen-is-home');
          }
          if (typeof onComplete === 'function') {
            onComplete();
          }
        } catch (err) {
          console.error('Error revealing main page after loader:', err);
        }
      }, 280);

      // 3. Fade out and cleanup loader overlay
      setTimeout(() => {
        overlay.classList.add('fade-out');
        setTimeout(() => {
          overlay.style.display = 'none';
          overlay.classList.remove('fade-out');
          try {
            video.pause();
            if (backdropVideo) backdropVideo.pause();
          } catch (e) {}
          if (flashScreen) flashScreen.classList.remove('flash-active');
        }, 400);
      }, 650);
    };

    const updateSoundUI = () => {
      if (!soundIcon || !soundText) return;
      if (video.muted) {
        soundIcon.className = 'fa-solid fa-volume-xmark';
        soundText.textContent = 'Muted';
      } else {
        soundIcon.className = 'fa-solid fa-volume-high';
        soundText.textContent = 'Sound';
      }
    };

    if (soundBtn) {
      soundBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        video.muted = !video.muted;
        updateSoundUI();
        window.soundEngine?.playClick?.();
      };
    }

    if (skipBtn) {
      skipBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        finishAndOpenMainPage();
      };
    }

    const updateProgress = () => {
      if (isCompleted) return;
      const duration = video.duration || 10;
      const current = video.currentTime || 0;
      let pct = Math.min(100, Math.round((current / duration) * 100));

      if (progressFill) progressFill.style.width = `${pct}%`;
      if (pctText) pctText.textContent = `${pct}%`;

      if (backdropVideo && Math.abs(backdropVideo.currentTime - current) > 0.35) {
        backdropVideo.currentTime = current;
      }

      if (statusText) {
        if (pct < 20) {
          statusText.textContent = 'Allocating PlaySphere Engine & 3D Shaders...';
        } else if (pct < 45) {
          statusText.textContent = 'Loading Game Arenas, Audio FX & Graphics...';
        } else if (pct < 70) {
          statusText.textContent = 'Synchronizing Online Network & Assets...';
        } else if (pct < 90) {
          statusText.textContent = 'Configuring Tournament Arenas & Player Profiles...';
        } else {
          statusText.textContent = 'Ready! Launching Main Arena...';
        }
      }
    };

    video.ontimeupdate = updateProgress;
    video.onended = () => {
      finishAndOpenMainPage();
    };

    video.currentTime = 0;
    if (backdropVideo) {
      backdropVideo.currentTime = 0;
      backdropVideo.muted = true;
    }
    // Start muted to satisfy browser autoplay policy cleanly without console warnings
    video.muted = true;
    updateSoundUI();

    const startBackdrop = () => {
      if (backdropVideo) {
        backdropVideo.play().catch(() => {});
      }
    };

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.then(startBackdrop).catch((err) => {
        console.warn('Autoplay unmuted blocked by browser policy, muting video:', err);
        video.muted = true;
        updateSoundUI();
        video.play().then(startBackdrop).catch(e => {
          console.warn('Video playback error:', e);
          let simPct = 0;
          this._loaderPollInterval = setInterval(() => {
            simPct += 5;
            if (simPct >= 100) {
              clearInterval(this._loaderPollInterval);
              this._loaderPollInterval = null;
              finishAndOpenMainPage();
            } else {
              if (progressFill) progressFill.style.width = `${simPct}%`;
              if (pctText) pctText.textContent = `${simPct}%`;
            }
          }, 150);
        });
      });
    }

    // Safety timeout to ensure main page opens even if video halts
    setTimeout(() => {
      if (!isCompleted) {
        finishAndOpenMainPage();
      }
    }, 11500);
  }

  playGameLoader(gameType, onComplete) {
    this.playAppIntroLoader(onComplete);
  }

  startGameWithMode(type, mode, customHostName, customGuestName, customTwoPlayerFormat, customPlayerCount, extraOptions = {}) {
    const isOnline = (mode === 'online');
    const targetType = type || this.pendingGameType || window.multiplayerManager?.gameType || 'ludo';
    this.hidePostGameDock();

    if (!isOnline && window.multiplayerManager && window.multiplayerManager.roomCode) {
      window.multiplayerManager.leaveRoom(false);
      ['ludo', 'ttt', 'chess'].forEach(g => this.updateActiveRoomHeader(g, null));
    }

    if (isOnline && window.multiplayerManager) {
      window.multiplayerManager.gameType = targetType;
      window.multiplayerManager.connected = true;
      window.multiplayerManager.isMatchStarted = true;
      if (customTwoPlayerFormat) {
        window.multiplayerManager.twoPlayerFormat = customTwoPlayerFormat;
      }
      if (customPlayerCount) {
        window.multiplayerManager.playerCount = customPlayerCount;
      }
      ['ludo', 'ttt', 'chess'].forEach(g => {
        this.updateActiveRoomHeader(g, window.multiplayerManager.roomCode);
      });
    }

    // Resolve player names
    const host = customHostName || window.multiplayerManager.hostName || document.getElementById('setup-player1-name')?.value.trim() || 'Player 1';
    const guest = customGuestName || window.multiplayerManager.guestName || document.getElementById('setup-player2-name')?.value.trim() || (mode === 'ai' ? 'Bot' : 'Player 2');

    if (targetType === 'ludo') {
      let battleMode = 'individual';
      let count = 4;
      let twoPlayerFormat = 'single';

      if (isOnline) {
        // ONLINE PLAY WITH FRIEND: Strictly driven by Player Count & Format from Room configuration
        const countInput = (customPlayerCount !== undefined && customPlayerCount !== null)
          ? customPlayerCount
          : (window.multiplayerManager?.playerCount || 2);
        count = parseInt(countInput, 10);
        if (isNaN(count)) count = 2;
        twoPlayerFormat = (count === 2)
          ? (customTwoPlayerFormat || window.multiplayerManager?.twoPlayerFormat || 'single')
          : 'standard';
        battleMode = (count === 2 && twoPlayerFormat === 'double') ? 'team' : 'individual';
      } else {
        // OFFLINE / AI PLAY:
        battleMode = document.querySelector('input[name="ludo-mode"]:checked')?.value || 'individual';
        count = (battleMode === 'team') ? 4 : parseInt(document.getElementById('ludo-player-count')?.value || '4', 10);
        twoPlayerFormat = (count === 2)
          ? (document.querySelector('input[name="ludo-two-player-format"]:checked')?.value || 'single')
          : 'standard';
      }

      const difficulty = document.getElementById('ludo-difficulty')?.value || 'medium';

      if (!isOnline && window.multiplayerManager && window.multiplayerManager.roomCode) {
      window.multiplayerManager.leaveRoom(false);
      ['ludo', 'ttt', 'chess'].forEach(g => this.updateActiveRoomHeader(g, null));
    }

    if (isOnline && window.multiplayerManager) {
        window.multiplayerManager.twoPlayerFormat = twoPlayerFormat;
      }

      const hostAvatar = isOnline ? (window.multiplayerManager?.hostAvatar || '🥷') : (document.querySelector('.profile-avatar')?.textContent || '🥷');
      const guestAvatar = isOnline ? (window.multiplayerManager?.guestAvatar || '🦊') : '🦊';

      let playersConfig;
      const isTwoPlayerDouble = (count === 2 && twoPlayerFormat === 'double');
      if (battleMode === 'team' || isTwoPlayerDouble) {
        battleMode = 'team'; // Team mode for 2 vs 2: Team A (Red & Yellow) vs Team B (Green & Blue)

        if (isOnline) {
          // Online match: Host controls Team A (Red & Yellow), Guest controls Team B (Green & Blue)
          playersConfig = {
            red: { isAI: false, name: `${host}`, avatar: hostAvatar },
            yellow: { isAI: false, name: `${host}`, avatar: hostAvatar },
            green: { isAI: false, name: `${guest}`, avatar: guestAvatar },
            blue: { isAI: false, name: `${guest}`, avatar: guestAvatar }
          };
        } else if (isTwoPlayerDouble) {
          // 2-Player Double (Red & Yellow vs Green & Blue): driven strictly by visible Slot 1 & Slot 2 checkboxes
          const p1AI = document.getElementById('ludo-p1-ai')?.checked || false;
          const p2AI = document.getElementById('ludo-p2-ai')?.checked || false;
          const team1Name = p1AI ? 'Bot Team 1' : `${host}`;
          const team2Name = p2AI ? 'Bot Team 2' : `${guest}`;

          playersConfig = {
            red: { isAI: p1AI, name: team1Name, avatar: hostAvatar },
            yellow: { isAI: p1AI, name: team1Name, avatar: hostAvatar },
            green: { isAI: p2AI, name: team2Name, avatar: guestAvatar },
            blue: { isAI: p2AI, name: team2Name, avatar: guestAvatar }
          };
        } else {
          // 4-Player Team Match (2 vs 2): Red & Yellow vs Green & Blue
          const p1AI = document.getElementById('ludo-p1-ai')?.checked || false;
          const p2AI = document.getElementById('ludo-p2-ai')?.checked || false;
          const p3AI = document.getElementById('ludo-p3-ai')?.checked || false;
          const p4AI = document.getElementById('ludo-p4-ai')?.checked || false;

          const p2Name = document.getElementById('setup-player2-name')?.value.trim() || 'Player 2';
          const p3Name = document.getElementById('setup-player3-name')?.value.trim() || 'Player 3';
          const p4Name = document.getElementById('setup-player4-name')?.value.trim() || 'Player 4';

          playersConfig = {
            red: { isAI: p1AI, name: p1AI ? 'Bot Red' : `${host}`, avatar: hostAvatar },
            yellow: { isAI: p2AI, name: p2AI ? 'Bot Yellow' : p2Name, avatar: '👑' },
            green: { isAI: p3AI, name: p3AI ? 'Bot Green' : p3Name, avatar: '🦊' },
            blue: { isAI: p4AI, name: p4AI ? 'Bot Blue' : p4Name, avatar: '🤖' }
          };
        }
      } else if (count === 2) {
        // 2-Player Duel: Red (Host / Slot 1) vs Yellow (Guest / Slot 2)
        const p1AI = !isOnline && (document.getElementById('ludo-p1-ai')?.checked || false);
        const p2AI = !isOnline && (document.getElementById('ludo-p2-ai')?.checked || false);
        playersConfig = {
          red: { isAI: p1AI, name: p1AI ? 'Bot Red' : `${host}`, avatar: hostAvatar },
          yellow: { isAI: p2AI, name: p2AI ? 'Bot Yellow' : `${guest}`, avatar: guestAvatar }
        };
      } else {
        // 3 or 4 Players: Turn order is Red (Host) -> Green (Guest/P2) -> Yellow (P3) -> Blue (P4)
        const p1AI = !isOnline && (document.getElementById('ludo-p1-ai')?.checked || false);
        const p2AI = !isOnline && (document.getElementById('ludo-p2-ai')?.checked || false);
        const p3AI = !isOnline ? (document.getElementById('ludo-p3-ai')?.checked || false) : true;
        const p4AI = !isOnline ? (document.getElementById('ludo-p4-ai')?.checked || false) : true;

        const p3Name = isOnline ? 'Bot Yellow' : (p3AI ? 'Bot Yellow' : (document.getElementById('setup-player3-name')?.value.trim() || 'Yellow'));
        const p4Name = isOnline ? 'Bot Blue' : (p4AI ? 'Bot Blue' : (document.getElementById('setup-player4-name')?.value.trim() || 'Blue'));

        playersConfig = {
          red: { isAI: p1AI, name: p1AI ? 'Bot Red' : `${host}`, avatar: hostAvatar },
          green: { isAI: p2AI, name: p2AI ? 'Bot Green' : `${guest}`, avatar: guestAvatar },
          yellow: { isAI: p3AI, name: p3Name, avatar: '👑' },
          blue: { isAI: p4AI, name: p4Name, avatar: '🤖' }
        };
      }

      this.navigate('ludo');
      window.ludoGame.setup({
        playerCount: battleMode === 'team' ? 4 : count,
        twoPlayerFormat,
        mode: battleMode,
        difficulty,
        isOnlineRoom: isOnline,
        playersConfig
      });
    } else if (targetType === 'tictactoe') {
      const difficulty = document.getElementById('ttt-difficulty')?.value || 'medium';
      const symbol = document.querySelector('input[name="ttt-symbol"]:checked')?.value || 'X';

      // In Online mode: Host is always X (Slot 1), Guest is always O (Slot 2)
      const playerX = host;
      const playerO = guest;

      this.navigate('tictactoe');
      window.ticTacToeGame.setup({
        mode: isOnline ? 'online' : mode,
        difficulty,
        humanSymbol: isOnline ? (window.multiplayerManager.isHost ? 'X' : 'O') : symbol,
        playerXName: playerX,
        playerOName: playerO,
        preserveScores: Boolean(extraOptions && extraOptions.preserveScores)
      });
    } else if (targetType === 'chess') {
      const difficulty = document.getElementById('chess-difficulty')?.value || 'medium';
      const color = isOnline ? (window.multiplayerManager.isHost ? 'w' : 'b') : (document.querySelector('input[name="chess-color"]:checked')?.value || 'w');
      const timer = isOnline
        ? (window.multiplayerManager?.chessTimerMinutes || document.getElementById('chess-timer-select')?.value || '10')
        : (document.getElementById('chess-timer-select')?.value || '10');

      // In Online mode: Host is always White (Slot 1), Guest is always Black (Slot 2)
      const whitePlayer = host;
      const blackPlayer = guest;

      this.navigate('chess');
      window.chessGame.setup({
        mode: isOnline ? 'online' : mode,
        difficulty,
        playerColor: color,
        timerMinutes: timer,
        whiteName: whitePlayer,
        blackName: blackPlayer
      });
    }

    this.updateInGameFriendRequestButtons();
  }

  // Game Over Modal
  showGameOverModal({ title, message, gameType, onPlayAgain, onRestart }) {
    const modal = document.getElementById('modal-game-over');
    if (!modal) return;

    // Detect effective game type to show each game's own respective background
    const currentScreen = this.currentScreen || 'ludo';
    const effectiveGameType = gameType || this.pendingGameType || currentScreen;

    modal.classList.remove('theme-chess', 'theme-tictactoe', 'theme-ludo');
    if (effectiveGameType === 'chess') {
      modal.classList.add('theme-chess');
    } else if (effectiveGameType === 'tictactoe') {
      modal.classList.add('theme-tictactoe');
    } else {
      modal.classList.add('theme-ludo');
    }

    const titleEl = document.getElementById('game-over-title');
    const msgEl = document.getElementById('game-over-message');

    if (titleEl) {
      titleEl.textContent = title;
    }

    if (msgEl) {
      let formatted = message.replace(
        /\b(Black|White|Team 1|Team 2|TEAM A|TEAM B|Player 1|Player 2)\b/gi,
        '<span class="chess-winner-gold">$1</span>'
      );
      msgEl.innerHTML = formatted;
    }

    const playAgainBtn = document.getElementById('btn-game-over-again');
    const restartBtn = document.getElementById('btn-game-over-restart');
    const homeBtn = document.getElementById('btn-game-over-home');
    const isOnlineModal = this.isGameInOnlineMode(effectiveGameType);

    if (playAgainBtn) {
      const labelSpan = playAgainBtn.querySelector('span');
      if (labelSpan) labelSpan.textContent = isOnlineModal ? 'Rematch' : 'Play Again';
      playAgainBtn.onclick = () => {
        modal.classList.remove('open');
        const isOnline = this.isGameInOnlineMode(effectiveGameType);
        if (isOnline) {
          window.soundEngine?.playClick();
          this.requestRematch(effectiveGameType);
          return;
        }
        window.soundEngine?.playClick?.();
        this.hidePostGameDock();
        if (onPlayAgain) {
          onPlayAgain();
        } else {
          this.restartCurrentGame(effectiveGameType);
        }
      };
    }

    if (restartBtn) {
      restartBtn.onclick = () => {
        modal.classList.remove('open');
        this.hidePostGameDock();
        window.soundEngine?.playClick?.();
        if (onRestart) {
          onRestart();
        } else {
          this.openGameSetup(effectiveGameType);
        }
      };
    }

    if (homeBtn) {
      homeBtn.onclick = () => {
        modal.classList.remove('open');
        this.hidePostGameDock();
        // [PlaySphere Enhancement]: Back to home from Game Over cleanly resets state & auto-refreshes
        this.returnToHome(true);
      };
    }

    this.showPostGameDock(effectiveGameType);
    // Do not open Game Over on top of an active incoming Rematch request prompt
    if (!this._incomingRematchPromptActive) {
      modal.classList.add('open');
    }
  }

  // Profile Fill & Check Methods
  openProfileFillModal(onComplete, isMandatory = false) {
    this.pendingProfileCallback = onComplete;
    const modal = document.getElementById('modal-edit-profile');
    const titleEl = document.getElementById('edit-profile-modal-title');
    const descEl = document.getElementById('profile-modal-desc');
    const cancelBtn = document.getElementById('btn-cancel-profile');
    const nameInput = document.getElementById('edit-profile-name');
    const bioInput = document.getElementById('edit-profile-bio');
    const errorHint = document.getElementById('profile-name-error');
    const previewEl = document.getElementById('profile-modal-avatar-preview');
    const typeLabel = document.getElementById('profile-photo-type-label');
    const removeBtn = document.getElementById('btn-remove-custom-photo');

    if (errorHint) errorHint.style.display = 'none';
    if (nameInput) nameInput.classList.remove('input-error');

    const profile = window.gameStorage.getProfile();
    const currentName = profile && profile.name && profile.name !== 'Player 1' && profile.name !== 'Guest' ? profile.name : '';
    if (nameInput) nameInput.value = currentName;
    if (bioInput) bioInput.value = profile.bio || '';

    // Initialize custom photo or avatar style
    const currentAvatar = profile.avatar || 'boy_hoodie';
    const isCustom = typeof currentAvatar === 'string' && (currentAvatar.startsWith('data:image/') || currentAvatar.startsWith('http') || currentAvatar.startsWith('blob:'));
    this.tempCustomPhoto = isCustom ? currentAvatar : null;

    if (removeBtn) removeBtn.style.display = isCustom ? 'inline-flex' : 'none';

    // Render artwork inside circle avatar picker items and set selected state across all categories
    let matchedItem = null;
    document.querySelectorAll('.avatar-picker-item').forEach(item => {
      const key = item.dataset.avatar;
      const isCartoon = item.dataset.category === 'cartoon' || item.closest('#profile-avatar-picker-grid');
      if (isCartoon && window.GameVerseAvatars && key && !item.querySelector('svg')) {
        item.innerHTML = window.GameVerseAvatars.render(key);
      }
      if (!isCustom && key === currentAvatar) {
        item.classList.add('selected');
        matchedItem = item;
      } else {
        item.classList.remove('selected');
      }
    });

    if (!isCustom && !matchedItem) {
      const first = document.querySelector('.avatar-picker-item');
      if (first) {
        first.classList.add('selected');
        matchedItem = first;
      }
    }

    if (typeLabel) {
      if (isCustom) {
        typeLabel.textContent = 'Custom Uploaded Photo';
      } else if (matchedItem) {
        const isEmoji = matchedItem.dataset.category === 'emoji' || ['🥷', '👑', '🦊', '🤖', '⚡', '🦄', '🧙‍♂️', '🐲'].includes(matchedItem.dataset.avatar);
        const title = matchedItem.getAttribute('title') || (isEmoji ? 'Emoji' : 'Gamer');
        typeLabel.textContent = isEmoji ? `3D Emoji Avatar (${title})` : `Cartoon Vector Avatar (${title})`;
      } else {
        typeLabel.textContent = 'Cartoon Vector Avatar';
      }
    }

    if (previewEl && window.GameVerseAvatars) {
      previewEl.innerHTML = window.GameVerseAvatars.render(this.tempCustomPhoto || currentAvatar, profile.name || 'Player');
    }

    // Photo Adjustment Box visibility & initialization
    const adjustBox = document.getElementById('custom-photo-adjust-box');
    const toggleAdjustBtn = document.getElementById('btn-toggle-photo-adjust');
    const labelAdjustText = document.getElementById('label-adjust-btn-text');
    const zoomSlider = document.getElementById('input-photo-zoom');
    const zoomVal = document.getElementById('label-photo-zoom-val');
    const btnCover = document.getElementById('btn-fit-cover');
    const btnContain = document.getElementById('btn-fit-contain');

    const isMobileMode = document.body.classList.contains('mobile-bezel-mode') || window.innerWidth <= 640;
    const badgeEl = document.getElementById('avatar-touch-adjust-badge');
    const hintEl = document.getElementById('photo-touch-hint');

    if (isCustom) {
      if (previewEl) previewEl.classList.add('has-custom-photo');
      if (badgeEl) badgeEl.style.display = 'flex';
      if (hintEl) hintEl.style.display = 'inline-flex';

      if (toggleAdjustBtn) {
        toggleAdjustBtn.style.display = 'inline-flex';
        toggleAdjustBtn.classList.remove('active');
        if (labelAdjustText) labelAdjustText.textContent = 'Adjust Photo';
      }

      // Hide all adjustment section by default on mobile device
      if (adjustBox) {
        if (isMobileMode) {
          adjustBox.style.display = 'none';
          adjustBox.classList.remove('is-open');
        } else {
          adjustBox.style.display = 'flex';
          adjustBox.classList.add('is-open');
        }
      }

      this.photoAdjust = { zoom: 1.0, panX: 0, panY: 0, mode: 'cover' };
      if (zoomSlider) zoomSlider.value = 1.0;
      if (zoomVal) zoomVal.textContent = '100%';
      btnCover?.classList.add('active');
      btnContain?.classList.remove('active');

      if (!this.rawUploadedImage) {
        const tempImg = new Image();
        tempImg.onload = () => {
          this.rawUploadedImage = tempImg;
        };
        tempImg.src = currentAvatar;
      }
    } else {
      if (previewEl) previewEl.classList.remove('has-custom-photo');
      if (badgeEl) badgeEl.style.display = 'none';
      if (hintEl) hintEl.style.display = 'none';
      if (toggleAdjustBtn) toggleAdjustBtn.style.display = 'none';
      if (adjustBox) {
        adjustBox.style.display = 'none';
        adjustBox.classList.remove('is-open');
      }
      this.rawUploadedImage = null;
    }

    if (titleEl) titleEl.textContent = isMandatory ? 'Setup Player Profile 👤' : 'Edit Player Profile';
    if (descEl) descEl.textContent = isMandatory ? 'Please enter your gamer name and pick an avatar before playing!' : 'Set your gamer name & avatar to play games and sync scores!';
    if (cancelBtn) cancelBtn.style.display = isMandatory ? 'none' : 'inline-block';

    if (modal) modal.classList.add('open');
    setTimeout(() => { nameInput?.focus(); }, 180);
  }

  ensureProfileBeforePlay(onComplete) {
    if (window.gameStorage && window.gameStorage.isProfileCompleted()) {
      if (onComplete) onComplete();
      return;
    }
    this.openProfileFillModal(onComplete, true);
  }

  // Render adjusted custom photo onto square canvas with user zoom/pan/mode
  renderAdjustedAvatarPreview() {
    if (!this.rawUploadedImage) return;
    const img = this.rawUploadedImage;
    const previewEl = document.getElementById('profile-modal-avatar-preview');
    const canvas = document.createElement('canvas');
    const size = 240;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Dark navy neon fill for transparent/contain borders
    ctx.fillStyle = '#090d29';
    ctx.fillRect(0, 0, size, size);

    const { zoom = 1.0, panX = 0, panY = 0, mode = 'cover' } = this.photoAdjust || {};

    let drawW, drawH;
    if (mode === 'contain') {
      const scale = Math.min(size / img.width, size / img.height) * zoom;
      drawW = img.width * scale;
      drawH = img.height * scale;
    } else {
      const scale = Math.max(size / img.width, size / img.height) * zoom;
      drawW = img.width * scale;
      drawH = img.height * scale;
    }

    const drawX = ((size - drawW) / 2) + panX;
    const drawY = ((size - drawH) / 2) + panY;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.90);
    this.tempCustomPhoto = dataUrl;

    if (previewEl) {
      previewEl.innerHTML = `<img src="${dataUrl}" alt="Profile Preview" class="gv-avatar-photo-img" draggable="false">`;
    }
  }

  // Profile Edit
  setupProfileEvents() {
    const editBtn = document.getElementById('btn-edit-profile');
    const modal = document.getElementById('modal-edit-profile');
    const saveBtn = document.getElementById('btn-save-profile');
    const cancelBtn = document.getElementById('btn-cancel-profile');
    const closeBtn = document.getElementById('btn-close-profile-modal');
    const backdrop = document.getElementById('edit-profile-backdrop');
    const nameInput = document.getElementById('edit-profile-name');
    const errorHint = document.getElementById('profile-name-error');

    // Upload, Adjust & Avatar preview elements
    const uploadBtn = document.getElementById('btn-trigger-upload-photo');
    const fileInput = document.getElementById('input-profile-photo-file');
    const removeBtn = document.getElementById('btn-remove-custom-photo');
    const toggleAdjustBtn = document.getElementById('btn-toggle-photo-adjust');
    const labelAdjustText = document.getElementById('label-adjust-btn-text');
    const previewEl = document.getElementById('profile-modal-avatar-preview');
    const typeLabel = document.getElementById('profile-photo-type-label');

    const adjustBox = document.getElementById('custom-photo-adjust-box');
    const zoomSlider = document.getElementById('input-photo-zoom');
    const zoomVal = document.getElementById('label-photo-zoom-val');
    const btnCover = document.getElementById('btn-fit-cover');
    const btnContain = document.getElementById('btn-fit-contain');
    const btnResetAdjust = document.getElementById('btn-reset-photo-adjust');

    const badgeEl = document.getElementById('avatar-touch-adjust-badge');
    const hintEl = document.getElementById('photo-touch-hint');

    const toggleAdjustBox = (forceState) => {
      if (!adjustBox) return;
      const isOpen = adjustBox.classList.contains('is-open');
      const willOpen = forceState !== undefined ? forceState : !isOpen;
      if (willOpen) {
        adjustBox.classList.add('is-open');
        adjustBox.style.display = 'flex';
        toggleAdjustBtn?.classList.add('active');
        if (labelAdjustText) labelAdjustText.textContent = 'Hide Adjustments';
        setTimeout(() => {
          adjustBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 60);
      } else {
        adjustBox.classList.remove('is-open');
        adjustBox.style.display = 'none';
        toggleAdjustBtn?.classList.remove('active');
        if (labelAdjustText) labelAdjustText.textContent = 'Adjust Photo';
      }
    };

    if (toggleAdjustBtn) {
      toggleAdjustBtn.addEventListener('click', () => {
        toggleAdjustBox();
      });
    }

    if (badgeEl) {
      badgeEl.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleAdjustBox();
        window.soundEngine?.playClick();
      });
    }

    if (hintEl) {
      hintEl.addEventListener('click', () => {
        toggleAdjustBox();
        window.soundEngine?.playClick();
      });
    }

    // Direct touch gesture & drag controls directly on avatar circle
    if (previewEl) {
      let isTouching = false;
      let isDragging = false;
      let startX = 0;
      let startY = 0;
      let initialPanX = 0;
      let initialPanY = 0;
      let initialDistance = 0;
      let initialZoom = 1.0;

      const getTouchDist = (t1, t2) => {
        const dx = t1.clientX - t2.clientX;
        const dy = t1.clientY - t2.clientY;
        return Math.hypot(dx, dy);
      };

      // Touch events for mobile devices
      previewEl.addEventListener('touchstart', (e) => {
        if (!this.rawUploadedImage && !this.tempCustomPhoto) return;
        if (e.touches.length === 1) {
          isTouching = true;
          isDragging = false;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          initialPanX = (this.photoAdjust && this.photoAdjust.panX) || 0;
          initialPanY = (this.photoAdjust && this.photoAdjust.panY) || 0;
        } else if (e.touches.length === 2) {
          isTouching = true;
          isDragging = true;
          initialDistance = getTouchDist(e.touches[0], e.touches[1]);
          initialZoom = (this.photoAdjust && this.photoAdjust.zoom) || 1.0;
        }
      }, { passive: false });

      previewEl.addEventListener('touchmove', (e) => {
        if (!isTouching) return;
        if (!this.rawUploadedImage && !this.tempCustomPhoto) return;
        e.preventDefault();

        if (e.touches.length === 1) {
          const curX = e.touches[0].clientX;
          const curY = e.touches[0].clientY;
          const dx = curX - startX;
          const dy = curY - startY;

          if (Math.hypot(dx, dy) > 5) {
            isDragging = true;
            previewEl.classList.add('is-dragging');
          }

          if (isDragging) {
            if (!this.photoAdjust) this.photoAdjust = {};
            this.photoAdjust.panX = Math.round(initialPanX + (dx * 3.6));
            this.photoAdjust.panY = Math.round(initialPanY + (dy * 3.6));
            this.renderAdjustedAvatarPreview();
          }
        } else if (e.touches.length === 2 && initialDistance > 0) {
          const currentDist = getTouchDist(e.touches[0], e.touches[1]);
          const pinchScale = currentDist / initialDistance;
          let newZoom = Math.min(2.5, Math.max(0.5, initialZoom * pinchScale));
          newZoom = Math.round(newZoom * 100) / 100;

          if (!this.photoAdjust) this.photoAdjust = {};
          this.photoAdjust.zoom = newZoom;
          if (zoomSlider) zoomSlider.value = newZoom;
          if (zoomVal) zoomVal.textContent = Math.round(newZoom * 100) + '%';
          this.renderAdjustedAvatarPreview();
        }
      }, { passive: false });

      const onTouchEnd = () => {
        if (!isTouching) return;
        isTouching = false;
        previewEl.classList.remove('is-dragging');

        if (!isDragging) {
          // Direct tap on avatar image circle toggles adjustment on mobile
          toggleAdjustBox();
          window.soundEngine?.playClick();
        }
        isDragging = false;
      };

      previewEl.addEventListener('touchend', onTouchEnd);
      previewEl.addEventListener('touchcancel', onTouchEnd);

      // Mouse drag support for desktop & mobile simulator
      previewEl.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (!this.rawUploadedImage && !this.tempCustomPhoto) return;
        let mouseMoved = false;
        const mStartX = e.clientX;
        const mStartY = e.clientY;
        const mInitPanX = (this.photoAdjust && this.photoAdjust.panX) || 0;
        const mInitPanY = (this.photoAdjust && this.photoAdjust.panY) || 0;

        const onMouseMove = (moveEvt) => {
          const dx = moveEvt.clientX - mStartX;
          const dy = moveEvt.clientY - mStartY;
          if (Math.hypot(dx, dy) > 5) {
            mouseMoved = true;
            previewEl.classList.add('is-dragging');
          }
          if (mouseMoved) {
            if (!this.photoAdjust) this.photoAdjust = {};
            this.photoAdjust.panX = Math.round(mInitPanX + (dx * 3.6));
            this.photoAdjust.panY = Math.round(mInitPanY + (dy * 3.6));
            this.renderAdjustedAvatarPreview();
          }
        };

        const onMouseUp = () => {
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('mouseup', onMouseUp);
          previewEl.classList.remove('is-dragging');
          if (!mouseMoved) {
            toggleAdjustBox();
            window.soundEngine?.playClick();
          }
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
      });

      previewEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleAdjustBox();
        }
      });
    }

    if (zoomSlider) {
      zoomSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value) || 1.0;
        if (!this.photoAdjust) this.photoAdjust = {};
        this.photoAdjust.zoom = val;
        if (zoomVal) zoomVal.textContent = Math.round(val * 100) + '%';
        this.renderAdjustedAvatarPreview();
      });
    }

    if (btnCover && btnContain) {
      btnCover.addEventListener('click', () => {
        if (!this.photoAdjust) this.photoAdjust = {};
        this.photoAdjust.mode = 'cover';
        btnCover.classList.add('active');
        btnContain.classList.remove('active');
        this.renderAdjustedAvatarPreview();
      });

      btnContain.addEventListener('click', () => {
        if (!this.photoAdjust) this.photoAdjust = {};
        this.photoAdjust.mode = 'contain';
        btnContain.classList.add('active');
        btnCover.classList.remove('active');
        this.renderAdjustedAvatarPreview();
      });
    }

    const panStep = 12;
    document.getElementById('btn-pan-up')?.addEventListener('click', () => {
      if (!this.photoAdjust) this.photoAdjust = {};
      this.photoAdjust.panY = (this.photoAdjust.panY || 0) - panStep;
      this.renderAdjustedAvatarPreview();
    });
    document.getElementById('btn-pan-down')?.addEventListener('click', () => {
      if (!this.photoAdjust) this.photoAdjust = {};
      this.photoAdjust.panY = (this.photoAdjust.panY || 0) + panStep;
      this.renderAdjustedAvatarPreview();
    });
    document.getElementById('btn-pan-left')?.addEventListener('click', () => {
      if (!this.photoAdjust) this.photoAdjust = {};
      this.photoAdjust.panX = (this.photoAdjust.panX || 0) - panStep;
      this.renderAdjustedAvatarPreview();
    });
    document.getElementById('btn-pan-right')?.addEventListener('click', () => {
      if (!this.photoAdjust) this.photoAdjust = {};
      this.photoAdjust.panX = (this.photoAdjust.panX || 0) + panStep;
      this.renderAdjustedAvatarPreview();
    });
    document.getElementById('btn-pan-center')?.addEventListener('click', () => {
      if (!this.photoAdjust) this.photoAdjust = {};
      this.photoAdjust.panX = 0;
      this.photoAdjust.panY = 0;
      this.renderAdjustedAvatarPreview();
    });

    if (btnResetAdjust) {
      btnResetAdjust.addEventListener('click', () => {
        this.photoAdjust = { zoom: 1.0, panX: 0, panY: 0, mode: 'cover' };
        if (zoomSlider) zoomSlider.value = 1.0;
        if (zoomVal) zoomVal.textContent = '100%';
        btnCover?.classList.add('active');
        btnContain?.classList.remove('active');
        this.renderAdjustedAvatarPreview();
      });
    }

    if (uploadBtn && fileInput) {
      uploadBtn.addEventListener('click', () => {
        fileInput.click();
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          this.showToast('Please select a valid image file (JPG, PNG, WebP).', 'warning');
          return;
        }

        const reader = new FileReader();
        reader.onload = (loadEvt) => {
          const img = new Image();
          img.onload = () => {
            this.rawUploadedImage = img;
            this.photoAdjust = { zoom: 1.0, panX: 0, panY: 0, mode: 'cover' };
            if (zoomSlider) zoomSlider.value = 1.0;
            if (zoomVal) zoomVal.textContent = '100%';
            btnCover?.classList.add('active');
            btnContain?.classList.remove('active');
            const isMobileMode = document.body.classList.contains('mobile-bezel-mode') || window.innerWidth <= 640;
            if (adjustBox) {
              if (isMobileMode) {
                adjustBox.style.display = 'none';
                adjustBox.classList.remove('is-open');
              } else {
                adjustBox.style.display = 'flex';
                adjustBox.classList.add('is-open');
              }
            }

            this.renderAdjustedAvatarPreview();

            if (toggleAdjustBtn) {
              toggleAdjustBtn.style.display = 'inline-flex';
              toggleAdjustBtn.classList.remove('active');
              if (labelAdjustText) labelAdjustText.textContent = 'Adjust Photo';
            }
            if (previewEl) previewEl.classList.add('has-custom-photo');
            if (badgeEl) badgeEl.style.display = 'flex';
            if (hintEl) hintEl.style.display = 'inline-flex';
            if (removeBtn) removeBtn.style.display = 'inline-flex';
            if (typeLabel) typeLabel.textContent = 'Custom Uploaded Photo';

            // Unselect vector avatar picker items
            document.querySelectorAll('.avatar-picker-item').forEach(i => i.classList.remove('selected'));
            this.showToast('📸 Photo loaded! Avatar fitted automatically.', 'success');
          };
          img.src = loadEvt.target.result;
        };
        reader.readAsDataURL(file);
        fileInput.value = '';
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        this.rawUploadedImage = null;
        this.tempCustomPhoto = null;
        if (adjustBox) {
          adjustBox.style.display = 'none';
          adjustBox.classList.remove('is-open');
        }
        if (toggleAdjustBtn) toggleAdjustBtn.style.display = 'none';
        if (previewEl) previewEl.classList.remove('has-custom-photo');
        if (badgeEl) badgeEl.style.display = 'none';
        if (hintEl) hintEl.style.display = 'none';
        removeBtn.style.display = 'none';
        if (typeLabel) typeLabel.textContent = 'Cartoon Vector Avatar';
        const firstItem = document.querySelector('.avatar-picker-item');
        if (firstItem) {
          document.querySelectorAll('.avatar-picker-item').forEach(i => i.classList.remove('selected'));
          firstItem.classList.add('selected');
          const key = firstItem.dataset.avatar || 'boy_hoodie';
          if (previewEl && window.GameVerseAvatars) {
            previewEl.innerHTML = window.GameVerseAvatars.render(key);
          }
        }
        this.showToast('Reverted to cartoon vector avatar.', 'info');
      });
    }

    // Avatar Category Switcher Pills
    document.querySelectorAll('.avatar-cat-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const filter = pill.dataset.filter;
        document.querySelectorAll('.avatar-cat-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');

        const blockCartoons = document.getElementById('block-cartoon-avatars');
        const blockEmojis = document.getElementById('block-emoji-avatars');

        if (filter === 'all') {
          blockCartoons?.classList.remove('is-hidden');
          blockEmojis?.classList.remove('is-hidden');
        } else if (filter === 'cartoons') {
          blockCartoons?.classList.remove('is-hidden');
          blockEmojis?.classList.add('is-hidden');
        } else if (filter === 'emojis') {
          blockCartoons?.classList.add('is-hidden');
          blockEmojis?.classList.remove('is-hidden');
        }
        window.soundEngine?.playClick();
      });
    });

    document.querySelectorAll('.avatar-picker-item').forEach(item => {
      item.addEventListener('click', () => {
        this.rawUploadedImage = null;
        this.tempCustomPhoto = null;
        if (adjustBox) {
          adjustBox.style.display = 'none';
          adjustBox.classList.remove('is-open');
        }
        if (toggleAdjustBtn) toggleAdjustBtn.style.display = 'none';
        if (previewEl) previewEl.classList.remove('has-custom-photo');
        if (badgeEl) badgeEl.style.display = 'none';
        if (hintEl) hintEl.style.display = 'none';
        if (removeBtn) removeBtn.style.display = 'none';

        const isEmoji = item.dataset.category === 'emoji' || ['🥷', '👑', '🦊', '🤖', '⚡', '🦄', '🧙‍♂️', '🐲'].includes(item.dataset.avatar);
        if (typeLabel) {
          const title = item.getAttribute('title') || (isEmoji ? 'Emoji' : 'Gamer');
          typeLabel.textContent = isEmoji ? `3D Emoji Avatar (${title})` : `Cartoon Vector Avatar (${title})`;
        }

        document.querySelectorAll('.avatar-picker-item').forEach(i => i.classList.remove('selected'));
        item.classList.add('selected');
        const key = item.dataset.avatar || 'boy_hoodie';
        if (previewEl && window.GameVerseAvatars) {
          previewEl.innerHTML = window.GameVerseAvatars.render(key);
          previewEl.classList.remove('pop-anim');
          void previewEl.offsetWidth;
          previewEl.classList.add('pop-anim');
        }
        window.soundEngine.playClick();
      });
    });

    if (nameInput) {
      nameInput.addEventListener('input', () => {
        if (nameInput.value.trim()) {
          nameInput.classList.remove('input-error');
          if (errorHint) errorHint.style.display = 'none';
        }
      });
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveBtn?.click();
        }
      });
    }

    if (editBtn) {
      editBtn.addEventListener('click', () => {
        window.soundEngine.playClick();
        this.openProfileFillModal(null, false);
      });
    }

    // Direct click on profile hero avatar circle opens edit modal too
    const profileBigAvatar = document.getElementById('profile-avatar');
    const profileAvatarWrap = document.querySelector('.profile-avatar-wrap');
    [profileBigAvatar, profileAvatarWrap].forEach(el => {
      if (el) {
        el.style.cursor = 'pointer';
        el.setAttribute('title', 'Click to change avatar');
        el.addEventListener('click', () => {
          window.soundEngine.playClick();
          this.openProfileFillModal(null, false);
        });
      }
    });

    const handleDismissProfile = () => {
      // If mandatory profile setup is required, prevent dismissing without filling
      if (!window.gameStorage.isProfileCompleted()) {
        const val = nameInput ? nameInput.value.trim() : '';
        if (!val) {
          if (nameInput) {
            nameInput.classList.add('input-error');
            nameInput.focus();
          }
          if (errorHint) errorHint.style.display = 'block';
          this.showToast('⚠️ Name is required to save your profile & play!', 'warning');
          return;
        }
      }
      modal?.classList.remove('open');
    };

    if (cancelBtn) cancelBtn.addEventListener('click', handleDismissProfile);
    if (closeBtn) closeBtn.addEventListener('click', handleDismissProfile);
    if (backdrop) backdrop.addEventListener('click', handleDismissProfile);

    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const name = nameInput ? nameInput.value.trim() : '';
        const bio = document.getElementById('edit-profile-bio')?.value.trim() || '';
        const selectedAvatarItem = document.querySelector('.avatar-picker-item.selected');
        const avatar = this.tempCustomPhoto || selectedAvatarItem?.dataset.avatar || 'boy_hoodie';

        if (!name) {
          if (nameInput) {
            nameInput.classList.add('input-error');
            nameInput.focus();
          }
          if (errorHint) errorHint.style.display = 'block';
          this.showToast('⚠️ Please enter your name to save & play!', 'warning');
          return;
        }

        // Save to localStorage
        window.gameStorage.updateProfile(name, avatar, bio);
        this.updateHomeScreen();
        this.updateProfileScreen();
        this.updateStatsScreen();
        this.updateLeaderboardScreen();
    this.updateFriendRequestsVisibility();

        const p1Input = document.getElementById('setup-player1-name');
        if (p1Input) p1Input.value = name;

        this.showToast(`🎉 Welcome ${name}! Profile saved to storage.`, 'success');
        modal.classList.remove('open');
        window.soundEngine.playClick();

        if (typeof this.pendingProfileCallback === 'function') {
          const cb = this.pendingProfileCallback;
          this.pendingProfileCallback = null;
          cb();
        }
      });
    }
  }

  // Settings Events
  setupSettingsEvents() {
    const soundToggle = document.getElementById('setting-sound');
    const musicToggle = document.getElementById('setting-music');
    const themeSelect = document.getElementById('setting-theme-select');
    const resetBtn = document.getElementById('btn-reset-stats');

    if (soundToggle) {
      soundToggle.addEventListener('change', (e) => {
        window.gameStorage.updateSettings({ sound: e.target.checked });
        window.soundEngine.setSoundEnabled(e.target.checked);
      });
    }

    if (musicToggle) {
      musicToggle.addEventListener('change', (e) => {
        window.gameStorage.updateSettings({ music: e.target.checked });
        window.soundEngine.setMusicEnabled(e.target.checked);
      });
    }

    if (themeSelect) {
      themeSelect.addEventListener('change', (e) => {
        this.applyTheme(e.target.value, true);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        this.showConfirm(
          'Are you sure you want to reset all game statistics, match logs, and XP? This action is permanent and cannot be undone.',
          'Reset Game Records? 🗑️',
          () => {
            window.gameStorage.resetAllStats();
            this.updateHomeScreen();
            this.updateStatsScreen();
            this.updateProfileScreen();
            this.updateLeaderboardScreen();
    this.updateFriendRequestsVisibility();
            this.showToast('All statistics have been reset to zero.', 'info', '🗑️');
          },
          { type: 'danger', icon: '🗑️', confirmText: 'Yes, Reset All' }
        );
      });
    }
  }

  // Rules & Game Guides Modal Opener
  openRulesGuideModal(tab = 'xp') {
    const modal = document.getElementById('modal-rules-guides');
    if (!modal) return;

    // Switch active tab button
    document.querySelectorAll('.rules-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    // Switch active pane
    document.querySelectorAll('.rules-tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === `pane-rules-${tab}`);
    });

    modal.classList.add('open');
    window.soundEngine?.playClick();
  }

  setupRulesGuidesEvents() {
    const modal = document.getElementById('modal-rules-guides');
    const closeBtn = document.getElementById('btn-close-rules-modal');
    const footerBtn = document.getElementById('btn-close-rules-guides-footer');
    const backdrop = document.getElementById('rules-guides-backdrop');

    const closeModal = () => {
      modal?.classList.remove('open');
      window.soundEngine?.playClick();
    };

    closeBtn?.addEventListener('click', closeModal);
    footerBtn?.addEventListener('click', closeModal);
    backdrop?.addEventListener('click', closeModal);

    // Tab buttons click handler inside modal
    document.querySelectorAll('.rules-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.rules-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        document.querySelectorAll('.rules-tab-pane').forEach(pane => {
          pane.classList.toggle('active', pane.id === `pane-rules-${tab}`);
        });
        window.soundEngine?.playClick();
      });
    });

    // Triggers from Home Screen & Profile Screen
    const homeXpContainer = document.getElementById('home-xp-container');
    if (homeXpContainer) {
      homeXpContainer.addEventListener('click', () => {
        this.openRulesGuideModal('xp');
      });
      homeXpContainer.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.openRulesGuideModal('xp');
        }
      });
    }

    const profileXpContainer = document.getElementById('profile-xp-container');
    if (profileXpContainer) {
      profileXpContainer.addEventListener('click', () => {
        this.openRulesGuideModal('xp');
      });
      profileXpContainer.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.openRulesGuideModal('xp');
        }
      });
    }

    const profileRulesBtn = document.getElementById('btn-profile-rules-guide');
    if (profileRulesBtn) {
      profileRulesBtn.addEventListener('click', () => {
        this.openRulesGuideModal('xp');
      });
    }
  }

  syncSettingsUI() {
    const s = window.gameStorage.getSettings();
    const soundToggle = document.getElementById('setting-sound');
    const musicToggle = document.getElementById('setting-music');
    const themeSelect = document.getElementById('setting-theme-select');

    if (soundToggle) soundToggle.checked = s.sound !== false;
    if (musicToggle) musicToggle.checked = s.music === true;
    if (themeSelect) themeSelect.value = s.theme || 'light';
  }

  // =========================================================================
  // Multi-Color Popup Dialog System
  // =========================================================================
  showPopup({
    title = 'Notification',
    message = '',
    type = 'info', // 'success', 'warning', 'danger', 'info', 'purple'
    icon = '🔔',
    confirmText = 'Got It! 👍',
    cancelText = null,
    onConfirm = null,
    onCancel = null
  }) {
    const modal = document.getElementById('modal-alert-popup');
    const dialog = document.getElementById('alert-popup-dialog');
    const iconEl = document.getElementById('alert-popup-icon');
    const titleEl = document.getElementById('alert-popup-title');
    const msgEl = document.getElementById('alert-popup-message');
    const confirmBtn = document.getElementById('btn-alert-confirm');
    const cancelBtn = document.getElementById('btn-alert-cancel');
    const backdrop = document.getElementById('alert-popup-backdrop');

    if (!modal) return;

    dialog.className = `modal-dialog alert-popup-dialog alert-theme-${type}`;
    if (iconEl) iconEl.textContent = icon;
    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.innerHTML = message;

    if (confirmBtn) {
      confirmBtn.textContent = confirmText;
      confirmBtn.onclick = () => {
        modal.classList.remove('open');
        window.soundEngine.playClick();
        if (onConfirm) onConfirm();
      };
    }

    if (cancelBtn) {
      if (cancelText) {
        cancelBtn.style.display = 'flex';
        cancelBtn.textContent = cancelText;
        cancelBtn.onclick = () => {
          modal.classList.remove('open');
          window.soundEngine.playClick();
          if (onCancel) onCancel();
        };
      } else {
        cancelBtn.style.display = 'none';
      }
    }

    if (backdrop) {
      backdrop.onclick = () => {
        modal.classList.remove('open');
        if (onCancel) {
          onCancel();
        } else if (!cancelText && onConfirm) {
          onConfirm();
        }
      };
    }

    modal.classList.add('open');
    if (type === 'success' || type === 'purple') {
      window.soundEngine.playWin();
    } else if (type === 'danger') {
      window.soundEngine.playLoss();
    } else {
      window.soundEngine.playClick();
    }
  }

  showAlert(message, title = 'Notice', type = 'info', icon = 'ℹ️') {
    this.showPopup({ title, message, type, icon, confirmText: 'Got It! 👍' });
  }

  showConfirm(message, title = 'Confirm Action', onConfirm, { type = 'warning', icon = '⚠️', confirmText = 'Yes, Proceed', cancelText = 'Cancel', onCancel } = {}) {
    this.showPopup({
      title,
      message,
      type,
      icon,
      confirmText,
      cancelText,
      onConfirm,
      onCancel
    });
  }

  renderAvatarIntoElement(el, avatarVal, name = 'Player') {
    if (!el) return;
    if (!avatarVal) {
      el.textContent = '👤';
      return;
    }
    // If it's a base64 custom photo, image URL, or raw base64
    if (typeof avatarVal === 'string' && (avatarVal.startsWith('data:image/') || avatarVal.startsWith('http') || avatarVal.startsWith('blob:') || /^[A-Za-z0-9+/=]{30,}$/.test(avatarVal.trim()))) {
      const rawSrc = (avatarVal.startsWith('data:') || avatarVal.startsWith('http') || avatarVal.startsWith('blob:')) ? avatarVal : `data:image/jpeg;base64,${avatarVal.trim()}`;
      const safeSrc = window.SecurityShield ? window.SecurityShield.sanitizeImageSrc(rawSrc) : rawSrc;
      if (!safeSrc) {
        el.textContent = '👤';
        return;
      }
      el.innerHTML = `<img src="${this.escapeHtml(safeSrc)}" alt="${this.escapeHtml(name)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;">`;
      return;
    }
    // If GameVerseAvatars is available
    if (window.GameVerseAvatars && typeof window.GameVerseAvatars.render === 'function') {
      const rendered = window.GameVerseAvatars.render(avatarVal, name);
      if (typeof rendered === 'string' && (rendered.startsWith('<img') || rendered.startsWith('<svg') || rendered.startsWith('<span'))) {
        el.innerHTML = rendered;
        return;
      }
    }
    // If it's an unrecognized long string (e.g. raw base64 or hash), never dump it as raw text
    if (typeof avatarVal === 'string' && avatarVal.length > 20) {
      el.textContent = '👤';
      return;
    }
    el.textContent = avatarVal;
  }

  // =========================================================================
  // Multi-Color Toast Notifications
  // =========================================================================
  showToast(message, type = 'info', customIcon = null) {
    const icons = {
      success: '🎉',
      warning: '⚠️',
      danger: '🛑',
      info: 'ℹ️',
      purple: '🏆'
    };
    const icon = customIcon || icons[type] || '✨';

    const toast = document.createElement('div');
    toast.className = `app-toast toast-${type}`;
    const iconSpan = document.createElement('span');
    iconSpan.className = 'toast-badge-icon';
    iconSpan.textContent = icon;
    const msgSpan = document.createElement('span');
    msgSpan.textContent = String(message || '');
    toast.appendChild(iconSpan);
    toast.appendChild(document.createTextNode(' '));
    toast.appendChild(msgSpan);
    document.body.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 20);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 2800);
  }
}

// Global button binds
function bindInGameControls() {
  const ludoCube = document.getElementById('ludo-dice-cube');
  const ludoDice = document.getElementById('ludo-dice-container');
  const ludoTray = document.getElementById('ludo-dice-tray');
  const ludoRollBtn = document.getElementById('ludo-roll-btn');
  if (ludoCube) ludoCube.addEventListener('click', () => window.ludoGame.rollDice());
  if (ludoDice) ludoDice.addEventListener('click', () => window.ludoGame.rollDice());
  if (ludoTray) ludoTray.addEventListener('click', () => window.ludoGame.rollDice());
  if (ludoRollBtn) ludoRollBtn.addEventListener('click', () => window.ludoGame.rollDice());

  const restartLudoHandler = () => {
    if (window.ludoGame?.isOnlineRoom && window.multiplayerManager && window.multiplayerManager.isConnected) {
      window.app.showConfirm(
        'Send a re-match / restart request to your friend?',
        'Restart Online Match? 🎲',
        () => {
          window.app.requestRematch();
        },
        { type: 'warning', icon: '🔄', confirmText: 'Yes, Request Restart 🚀', cancelText: 'No, Keep Playing' }
      );
      return;
    }
    window.app.showConfirm(
      'Are you sure you want to abandon the current match and restart Ludo with fresh boards?',
      'Restart Ludo Match? 🎲',
      () => {
        window.app.restartCurrentGame('ludo');
      },
      { type: 'warning', icon: '🔄', confirmText: 'Yes, Restart', cancelText: 'No, Keep Playing' }
    );
  };

  document.getElementById('btn-ludo-restart')?.addEventListener('click', restartLudoHandler);

  const toggleSoundHandler = () => {
    const settings = window.gameStorage.getSettings();
    settings.sound = !settings.sound;
    window.gameStorage.saveSettings(settings);
    window.soundEngine.setSoundEnabled(settings.sound);

    const icon = settings.sound ? '🔊' : '🔇';
    ['btn-ludo-sound', 'btn-ttt-sound', 'btn-chess-sound'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.textContent = icon;
    });

    window.app.showToast(settings.sound ? '🔊 Sound: ON' : '🔇 Sound: MUTED', 'info');
    if (settings.sound) window.soundEngine.playClick();
  };

  // Sync sound icons initially
  const initialSoundSetting = window.gameStorage.getSettings()?.sound ?? true;
  ['btn-ludo-sound', 'btn-ttt-sound', 'btn-chess-sound'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) btn.textContent = initialSoundSetting ? '🔊' : '🔇';
  });

  ['btn-ludo-sound', 'btn-ttt-sound', 'btn-chess-sound'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', toggleSoundHandler);
  });

  const restartTttHandler = () => {
    if (window.ticTacToeGame?.mode === 'online' && window.multiplayerManager && window.multiplayerManager.isConnected) {
      window.app.showConfirm(
        'Send a re-match / restart request to your friend?',
        'Restart Online Tic-Tac-Toe? ⭕',
        () => {
          window.app.requestRematch('tictactoe');
        },
        { type: 'warning', icon: '🔄', confirmText: 'Yes, Request Restart 🚀', cancelText: 'No, Keep Playing' }
      );
      return;
    }
    const hasMoves = window.ticTacToeGame?.board && window.ticTacToeGame.board.some(c => c !== null);
    if (hasMoves && window.ticTacToeGame?.gameActive) {
      window.app.showConfirm(
        'Are you sure you want to restart this round? Current board moves will be cleared.',
        'Restart Round? 🔄',
        () => {
          window.ticTacToeGame.restartRound();
        },
        { confirmText: 'Yes, Restart', cancelText: 'No, Keep Playing', type: 'warning', icon: '🔄' }
      );
    } else {
      window.ticTacToeGame.restartRound();
    }
  };

  const restartChessHandler = () => {
    if (window.chessGame?.mode === 'online' && window.multiplayerManager && window.multiplayerManager.isConnected) {
      window.app.showConfirm(
        'Send a re-match / restart request to your friend?',
        'Restart Online Chess Match? ♟️',
        () => {
          window.app.requestRematch();
        },
        { type: 'warning', icon: '🔄', confirmText: 'Yes, Request Restart 🚀', cancelText: 'No, Keep Playing' }
      );
      return;
    }
    window.app.showConfirm(
      'Reset the chessboard and restart the tournament timer clocks?',
      'Restart Chess Match? ♟️',
      () => {
        window.chessGame.setup({
          mode: window.chessGame.mode,
          difficulty: window.chessGame.difficulty,
          playerColor: window.chessGame.playerColor,
          whiteName: window.chessGame.whiteName,
          blackName: window.chessGame.blackName
        });
        window.app.showToast('Chess match restarted!', 'success', '♟️');
      },
      { type: 'warning', icon: '🔄', confirmText: 'Yes, Restart', cancelText: 'No, Keep Playing' }
    );
  };

  window.restartActiveLudoGame = restartLudoHandler;
  window.restartActiveTttGame = restartTttHandler;
  window.restartActiveChessGame = restartChessHandler;

  document.getElementById('btn-ttt-restart')?.addEventListener('click', restartTttHandler);
  document.getElementById('btn-chess-restart')?.addEventListener('click', restartChessHandler);

  // Floating Action Button Restart (Active for all games: Ludo, Tic-Tac-Toe, Chess)
  document.getElementById('btn-fab-restart')?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.soundEngine?.playClick();

    // Close floating controls menu
    const menu = document.getElementById('floating-controls-menu');
    const trigger = document.getElementById('btn-fab-game-toggle');
    if (menu) menu.classList.remove('open');
    if (trigger) {
      trigger.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
    }

    const currentScreen = window.app?.currentScreen || 'ludo';
    if (currentScreen === 'ludo') {
      restartLudoHandler();
    } else if (currentScreen === 'tictactoe') {
      restartTttHandler();
    } else if (currentScreen === 'chess') {
      restartChessHandler();
    }
  });

  document.getElementById('btn-ttt-new')?.addEventListener('click', () => {
    window.app.showConfirm(
      'Are you sure you want to reset current scores and start a fresh match?',
      'Reset Scores & Match? 🔄',
      () => {
        window.ticTacToeGame.newGame();
        window.app.showToast('Match and scores reset! 🔄', 'info', '🔄');
      },
      { confirmText: 'Yes, Reset', cancelText: 'No, Keep Playing', type: 'warning', icon: '🔄' }
    );
  });

  document.getElementById('btn-chess-undo')?.addEventListener('click', () => {
    window.chessGame.undoMove();
  });
  document.getElementById('btn-chess-resign')?.addEventListener('click', () => {
    window.app.showConfirm(
      'Are you sure you want to surrender and resign this match to your opponent?',
      'Resign Chess Game? 🏳️',
      () => {
        window.chessGame.resign();
      },
      { type: 'danger', icon: '🏳️', confirmText: 'Yes, Resign', cancelText: 'No, Keep Playing' }
    );
  });
  document.getElementById('btn-chess-guide')?.addEventListener('click', () => {
    if (window.pieceGuideEngine) window.pieceGuideEngine.open('chess');
  });

  document.getElementById('btn-ludo-guide')?.addEventListener('click', () => {
    if (window.pieceGuideEngine) window.pieceGuideEngine.open('ludo');
  });

  document.getElementById('btn-ttt-guide')?.addEventListener('click', () => {
    if (window.pieceGuideEngine) window.pieceGuideEngine.open('tictactoe');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
  bindInGameControls();
});
