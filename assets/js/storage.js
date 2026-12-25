/**
 * Storage & Game Data Manager
 * Handles persistent profile, achievements, stats, leaderboard, and settings.
 */
class GameStorage {
  constructor() {
    this.STORAGE_KEY = 'aura_game_hub_data_v1';
    this.data = this.load();
  }

  switchPlayerScope(playerId) {
    const cleanId = playerId ? String(playerId).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') : '';
    if (!cleanId) return;
    const scopedKey = `aura_game_hub_data_v1_${cleanId}`;
    if (this.STORAGE_KEY === scopedKey) return;
    this.STORAGE_KEY = scopedKey;
    try {
      const existingScoped = localStorage.getItem(scopedKey);
      if (!existingScoped) {
        // Migrate legacy shared data ONLY if it already belongs to this same playerId
        const legacyRaw = localStorage.getItem('aura_game_hub_data_v1');
        if (legacyRaw) {
          const parsed = JSON.parse(legacyRaw);
          if (parsed?.profile?.playerId && String(parsed.profile.playerId).toUpperCase() === cleanId) {
            localStorage.setItem(scopedKey, legacyRaw);
          }
        }
      }
    } catch (e) {}
    this.data = this.load();
  }

  getDefaultData() {
    return {
      profile: {
        name: 'Rahat 11',
        playerId: null,
        accountType: 'guest',
        avatar: 'boy_hoodie',
        customPhoto: null,
        photoType: 'vector',
        bio: 'Pro strategist & board game conqueror 🎮',
        level: 0,
        xp: 0,
        streak: 0,
        maxStreak: 0,
        coins: 1590,
        gems: 245
      },
      notifications: [
        {
          id: 'notif_1',
          type: 'tourney',
          tag: 'Welcome',
          icon: 'fa-trophy',
          title: 'Welcome to GameVerse! 🎮',
          desc: 'Start playing Ludo, Chess, or Tic-Tac-Toe to earn XP, Coins, and level up from <strong>Level 0</strong>!',
          createdAt: Date.now(),
          time: this.formatNotificationDateTime(Date.now()),
          read: false,
          markedReadTime: null
        }
      ],
      notifMarkedAllTime: null,
      friendRequests: [],
      acceptedFriends: [],
      removedFriendIds: [],
      stats: {
        ludo: { played: 0, won: 0, lost: 0 },
        tictactoe: { played: 0, won: 0, lost: 0, draw: 0 },
        chess: { played: 0, won: 0, lost: 0, draw: 0 }
      },
      recentMatches: [],
      historyLastResetTime: Date.now(),
      settings: {
        theme: 'light',
        sound: true,
        music: false,
        animationSpeed: 'smooth',
        frameMode: 'mobile' // 'mobile' or 'desktop'
      },
      achievements: [
        { id: 'first_win', name: 'First Glory', desc: 'Win your first game', icon: '🏆', unlocked: false },
        { id: 'ludo_champ', name: 'Ludo Master', desc: 'Win 3 Ludo matches', icon: '🎲', unlocked: false },
        { id: 'ttt_master', name: 'Grid Prodigy', desc: 'Win 5 Tic-Tac-Toe games', icon: '❌', unlocked: false },
        { id: 'chess_grandmaster', name: 'Grandmaster', desc: 'Win a Chess match', icon: '♟️', unlocked: false },
        { id: 'triple_threat', name: 'Triple Threat', desc: 'Play all 3 games', icon: '⚡', unlocked: false },
        { id: 'streak_master', name: 'On Fire', desc: 'Achieve a 5-win streak', icon: '🔥', unlocked: false }
      ],
      leaderboards: {
        allTime: [
          { rank: 1, name: 'Alex Vance', avatar: '👑', wins: 142, points: 8940, badge: 'Grand Champion' },
          { rank: 2, name: 'Elena Rostova', avatar: '🦊', wins: 29, points: 2180, badge: 'Elite' },
          { rank: 3, name: 'ShadowByte', avatar: '🤖', wins: 25, points: 1950, badge: 'Pro' },
          { rank: 4, name: 'Kira Knight', avatar: '🦄', wins: 21, points: 1680, badge: 'Veteran' },
          { rank: 5, name: 'Nova Phoenix', avatar: '⚡', wins: 18, points: 1420, badge: 'Rising Star' },
          { rank: 6, name: 'Rahat 11', avatar: '🥷', wins: 0, points: 0, badge: 'Rookie', isUser: true }
        ],
        monthly: [
          { rank: 1, name: 'Elena Rostova', avatar: '🦊', wins: 16, points: 1290, badge: 'Challenger' },
          { rank: 2, name: 'ShadowByte', avatar: '🤖', wins: 14, points: 1120, badge: 'Contender' },
          { rank: 3, name: 'Alex Vance', avatar: '👑', wins: 11, points: 940, badge: 'Pro' },
          { rank: 4, name: 'Rahat 11', avatar: '🥷', wins: 0, points: 0, badge: 'Rookie', isUser: true }
        ],
        weekly: [
          { rank: 1, name: 'Nova Phoenix', avatar: '⚡', wins: 6, points: 490, badge: 'Runner-up' },
          { rank: 2, name: 'Kira Knight', avatar: '🦄', wins: 5, points: 410, badge: 'Podium' },
          { rank: 3, name: 'Elena Rostova', avatar: '🦊', wins: 3, points: 260, badge: 'Contender' },
          { rank: 4, name: 'Rahat 11', avatar: '🥷', wins: 0, points: 0, badge: 'Rookie', isUser: true }
        ]
      }
    };
  }

  load() {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = window.SecurityShield
          ? window.SecurityShield.safeJsonParse(stored, null)
          : JSON.parse(stored);
        if (!parsed || typeof parsed !== 'object') {
          this.data = this.getDefaultData();
          this.save();
          return this.data;
        }
        let verifiedParsed = parsed;
        let wasTampered = false;
        if (window.SecurityShield) {
          const check = window.SecurityShield.verifyStorageData(stored, parsed);
          verifiedParsed = check.data || parsed;
          wasTampered = Boolean(check.tampered);
        }
        const data = Object.assign(this.getDefaultData(), verifiedParsed);
        // Reset untouched legacy dummy seed so users start cleanly at Level 0
        const isLegacySeed = Boolean(
          data.profile &&
          data.profile.xp === 3255 &&
          data.stats?.ludo?.played === 14 &&
          data.stats?.tictactoe?.played === 22 &&
          data.stats?.chess?.played === 9
        );
        if (isLegacySeed) {
          const freshDefaults = this.getDefaultData();
          data.stats = freshDefaults.stats;
          data.recentMatches = [];
          data.achievements = freshDefaults.achievements;
          data.leaderboards = freshDefaults.leaderboards;
          data.profile.level = 0;
          data.profile.xp = 0;
          data.profile.streak = 0;
          data.profile.maxStreak = 0;
        }
        if (data.profile) {
          if (data.profile.coins === undefined || data.profile.coins === null || data.profile.coins === 12450 || data.profile.coins === 970) data.profile.coins = 1590;
          if (data.profile.gems === undefined || data.profile.gems === null) data.profile.gems = 245;
          if (typeof data.profile.xp !== 'number' || data.profile.xp < 0) data.profile.xp = 0;
          const s = data.stats || {};
          const totalWins = (s.ludo?.won || 0) + (s.tictactoe?.won || 0) + (s.chess?.won || 0);
          data.profile.level = Math.max(0, totalWins);
          if (data.profile.name === 'Rahat Ansari' || data.profile.name === 'Rahat Gamer') data.profile.name = 'Rahat 11';
          // Sanitize profile name: prevent base64, data URLs, machine strings, or corrupted long text
          if (!data.profile.name || 
              typeof data.profile.name !== 'string' || 
              data.profile.name.startsWith('data:image/') || 
              /^[A-Za-z0-9+/=]{20,}$/.test(data.profile.name.trim()) || 
              data.profile.name.trim().length > 25) {
            data.profile.name = 'Rahat 11';
          }
          if (!data.profile.avatar) data.profile.avatar = 'boy_hoodie';
        }
        // Enforce strict Human-Only friend lists (strip any seeded fake, random, or bot entries)
        data.friendRequests = Array.isArray(data.friendRequests)
          ? data.friendRequests.filter((r) => this.isValidHumanPlayer(r))
          : [];
        data.acceptedFriends = Array.isArray(data.acceptedFriends)
          ? data.acceptedFriends.filter((f) => this.isValidHumanPlayer(f))
          : [];
        if (Array.isArray(data.notifications)) {
          data.notifications = data.notifications.filter((n) => n && n.id !== 'notif_2');
        }
        // Default to clean Light theme unless user explicitly customized theme
        if (!data.settings) data.settings = {};
        if (localStorage.getItem('playsphere_theme_customized') !== 'true') {
          data.settings.theme = 'light';
        }
        this.data = window.SecurityShield ? window.SecurityShield.enforceStorageSchema(data) : data;
        this.cleanExpiredMatches();
        if (wasTampered) this.save();
        return this.data;
      }
    } catch (e) {
      console.warn('Could not read from localStorage, using defaults', e);
    }
    this.data = this.getDefaultData();
    this.cleanExpiredMatches();
    return this.data;
  }

  save() {
    try {
      if (window.SecurityShield) {
        this.data = window.SecurityShield.signStorageData(this.data);
      }
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.warn('Could not write to localStorage', e);
    }
  }

  /* 24-Hour Match History Expiration & Automatic Reset */
  cleanExpiredMatches() {
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    const now = Date.now();

    if (!this.data) return [];
    if (!this.data.historyLastResetTime) {
      this.data.historyLastResetTime = now;
    }

    // If 24 hours have passed since last history reset: reset all history!
    if (now - this.data.historyLastResetTime >= ONE_DAY_MS) {
      this.data.recentMatches = [];
      this.data.historyLastResetTime = now;
      this.save();
      return [];
    }

    // Filter out any individual match older than 24 hours
    if (Array.isArray(this.data.recentMatches)) {
      const initialCount = this.data.recentMatches.length;
      this.data.recentMatches = this.data.recentMatches.filter(m => {
        const t = typeof m.timestamp === 'number' ? m.timestamp : (now - 2 * 3600 * 1000);
        return (now - t) < ONE_DAY_MS;
      });
      if (this.data.recentMatches.length !== initialCount) {
        this.save();
      }
    }
    return this.data.recentMatches;
  }

  getRecentMatches() {
    return this.cleanExpiredMatches();
  }

  resetMatchHistory() {
    this.data.recentMatches = [];
    this.data.historyLastResetTime = Date.now();
    this.save();
  }

  getProfile() {
    if (this.data.profile) {
      const n = this.data.profile.name;
      if (!n || typeof n !== 'string' || n.startsWith('data:image/') || /^[A-Za-z0-9+/=]{20,}$/.test(n.trim()) || n.trim().length > 25) {
        this.data.profile.name = 'Rahat 11';
      }
    }
    return this.data.profile;
  }

  isProfileCompleted() {
    try {
      const completed = localStorage.getItem('playsphere_profile_completed') === 'true';
      const name = this.data.profile && this.data.profile.name ? this.data.profile.name.trim() : '';
      return Boolean(name) && name !== 'Player 1' && name !== 'Guest';
    } catch (e) {
      return true;
    }
  }

  updateProfile(nameOrObj, avatar, bio) {
    let cleanName = '';
    let cleanAvatar = null;
    let cleanBio = undefined;

    if (typeof nameOrObj === 'object' && nameOrObj !== null) {
      if (nameOrObj.name) cleanName = String(nameOrObj.name).trim();
      if (nameOrObj.avatar) cleanAvatar = nameOrObj.avatar;
      if (nameOrObj.bio !== undefined) cleanBio = String(nameOrObj.bio).trim();
      if (nameOrObj.playerId) this.data.profile.playerId = String(nameOrObj.playerId).trim().toUpperCase();
      if (nameOrObj.accountType) this.data.profile.accountType = String(nameOrObj.accountType);
    } else {
      if (nameOrObj) cleanName = String(nameOrObj).trim();
      if (avatar) cleanAvatar = avatar;
      if (bio !== undefined) cleanBio = String(bio).trim();
    }

    // Never save base64 / data URLs as player name
    if (cleanName) {
      if (cleanName.startsWith('data:image/') || /^[A-Za-z0-9+/=]{20,}$/.test(cleanName) || cleanName.length > 25) {
        cleanName = this.data.profile.name || 'Rahat 11';
      }
      this.data.profile.name = cleanName;
    }
    if (cleanAvatar) this.data.profile.avatar = cleanAvatar;
    if (cleanBio !== undefined) this.data.profile.bio = cleanBio;

    try {
      localStorage.setItem('playsphere_profile_completed', 'true');
    } catch (e) {}
    this.updateUserInLeaderboard();
    this.save();
  }

  formatNotificationDateTime(ts) {
    const d = new Date(typeof ts === 'number' ? ts : Date.now());
    try {
      const datePart = d.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
      const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
      return `${datePart} • ${timePart}`;
    } catch (e) {
      return d.toLocaleString();
    }
  }

  // =========================================================================
  // Notifications Management (Mark All as Read converts highlight to normal; manual swipe-to-delete)
  // =========================================================================
  cleanExpiredNotifications() {
    if (!Array.isArray(this.data.notifications)) {
      this.data.notifications = this.getDefaultData().notifications;
    }
    const now = Date.now();
    let changed = false;
    this.data.notifications.forEach(n => {
      if (n && !n.createdAt) {
        n.createdAt = now;
        n.time = this.formatNotificationDateTime(n.createdAt);
        changed = true;
      }
    });

    // 1-minute auto-delete disabled/commented out: read notifications stay in normal state until manually deleted
    if (this.data.notifMarkedAllTime) {
      this.data.notifMarkedAllTime = null;
      changed = true;
    }
    /*
    const AUTO_DELETE_MS = 60 * 1000;
    if (this.data.notifMarkedAllTime && (now - this.data.notifMarkedAllTime) >= AUTO_DELETE_MS) {
      this.data.notifications = this.data.notifications.filter(n => !n.read);
      this.data.notifMarkedAllTime = null;
      changed = true;
    }
    */
    if (changed) {
      this.save();
    }
    return this.data.notifications;
  }

  deleteNotification(notifId) {
    if (!Array.isArray(this.data.notifications)) return [];
    const before = this.data.notifications.length;
    this.data.notifications = this.data.notifications.filter(n => n && n.id !== notifId);
    if (this.data.notifications.length !== before) {
      if (this.data.notifications.length === 0) {
        this.data.notifMarkedAllTime = null;
      }
      this.save();
    }
    return this.data.notifications;
  }

  getNotifications() {
    return this.cleanExpiredNotifications();
  }

  getUnreadNotificationCount() {
    return this.cleanExpiredNotifications().filter(n => !n.read).length;
  }

  markAllNotificationsRead() {
    const now = Date.now();
    // Auto-delete after 1min disabled: only mark read so highlight turns normal
    this.data.notifMarkedAllTime = null;
    if (Array.isArray(this.data.notifications)) {
      this.data.notifications.forEach(n => {
        n.read = true;
        if (!n.markedReadTime) n.markedReadTime = now;
      });
    }
    this.save();
    return this.data.notifications;
  }

  clearReadNotifications() {
    if (Array.isArray(this.data.notifications)) {
      this.data.notifications = this.data.notifications.filter(n => !n.read);
    }
    this.data.notifMarkedAllTime = null;
    this.save();
    return this.data.notifications;
  }

  getNotifRemainingSeconds() {
    // 1-minute auto-delete disabled
    /*
    if (!this.data.notifMarkedAllTime) return 0;
    const elapsed = Date.now() - this.data.notifMarkedAllTime;
    return Math.max(0, Math.ceil((60000 - elapsed) / 1000));
    */
    return 0;
  }

  getStats() {
    return this.data.stats;
  }

  getTotalStats() {
    const s = this.data.stats;
    const totalPlayed = s.ludo.played + s.tictactoe.played + s.chess.played;
    const totalWins = s.ludo.won + s.tictactoe.won + s.chess.won;
    const totalLosses = s.ludo.lost + s.tictactoe.lost + s.chess.lost;
    const winRate = totalPlayed > 0 ? Math.round((totalWins / totalPlayed) * 100) : 0;
    
    // Find favorite game
    let fav = 'Ludo';
    let maxP = s.ludo.played;
    if (s.tictactoe.played > maxP) {
      fav = 'Tic-Tac-Toe';
      maxP = s.tictactoe.played;
    }
    if (s.chess.played > maxP) {
      fav = 'Chess';
    }

    return { totalPlayed, totalWins, totalLosses, winRate, favorite: fav };
  }

  recordMatch(gameKey, result, details = '') {
    // gameKey: 'ludo' | 'tictactoe' | 'chess'
    // result: 'win' | 'loss' | 'draw'
    const gameNames = { ludo: 'Ludo', tictactoe: 'Tic-Tac-Toe', chess: 'Chess' };
    const stats = this.data.stats[gameKey];
    if (stats) {
      stats.played++;
      if (result === 'win') stats.won++;
      else if (result === 'loss') stats.lost++;
      else if (result === 'draw') stats.draw = (stats.draw || 0) + 1;
    }

    let xpGained = result === 'win' ? 100 : result === 'draw' ? 30 : 15;
    this.data.profile.xp += xpGained;
    this.data.profile.coins += result === 'win' ? 50 : 10;

    if (result === 'win') {
      this.data.profile.streak = (this.data.profile.streak || 0) + 1;
      if (this.data.profile.streak > (this.data.profile.maxStreak || 0)) {
        this.data.profile.maxStreak = this.data.profile.streak;
      }
    } else if (result === 'loss') {
      this.data.profile.streak = 0;
    }

    // Level starts at 0 and increases strictly according to total game wins
    this.data.profile.level = Math.max(0, this.getTotalStats().totalWins);

    // Format result string
    const resultText = result === 'win' ? 'You Won' : result === 'draw' ? 'Draw' : 'Defeat';

    // Record recent match with exact timestamp
    this.data.recentMatches.unshift({
      id: Date.now(),
      game: gameNames[gameKey] || gameKey,
      gameKey: gameKey,
      mode: details || 'Match',
      result: resultText,
      timestamp: Date.now(),
      date: 'Just now',
      score: `+${xpGained} XP`
    });

    // Automatically purge matches older than 24h & keep maximum 10 matches
    this.cleanExpiredMatches();
    if (this.data.recentMatches.length > 10) {
      this.data.recentMatches.pop();
    }

    // Check achievements
    this.checkAchievements();
    this.updateUserInLeaderboard();
    this.save();

    // Live update Home Screen, Stats & Profile in real-time!
    if (window.app) {
      window.app.updateHomeScreen();
      window.app.updateStatsScreen();
      window.app.updateProfileScreen();
    }
  }

  checkAchievements() {
    const s = this.data.stats;
    const totals = this.getTotalStats();

    this.unlockAchievement('triple_threat', s.ludo.played > 0 && s.tictactoe.played > 0 && s.chess.played > 0);
    this.unlockAchievement('first_win', totals.totalWins >= 1);
    this.unlockAchievement('ludo_champ', s.ludo.won >= 3);
    this.unlockAchievement('ttt_master', s.tictactoe.won >= 5);
    this.unlockAchievement('chess_grandmaster', s.chess.won >= 1);
    this.unlockAchievement('streak_master', (this.data.profile.maxStreak || 0) >= 5);
  }

  unlockAchievement(id, condition) {
    if (!condition) return;
    const item = this.data.achievements.find(a => a.id === id);
    if (item && !item.unlocked) {
      item.unlocked = true;
      if (window.app) {
        window.app.showToast(`🏆 Achievement Unlocked: ${item.name}!`, 'success');
      }
    }
  }

  updateUserInLeaderboard() {
    const totals = this.getTotalStats();
    ['allTime', 'monthly', 'weekly'].forEach(tab => {
      const userEntry = this.data.leaderboards[tab].find(u => u.isUser);
      if (userEntry) {
        userEntry.name = this.data.profile.name;
        userEntry.avatar = this.data.profile.avatar;
        userEntry.wins = totals.totalWins;
        userEntry.points = this.data.profile.xp;
      }
      this.data.leaderboards[tab].sort((a, b) => b.points - a.points);
      this.data.leaderboards[tab].forEach((item, index) => {
        item.rank = index + 1;
      });
    });
  }

  getSettings() {
    return this.data.settings;
  }

  updateSettings(newSettings) {
    this.data.settings = Object.assign(this.data.settings, newSettings);
    this.save();
  }

  resetAllStats() {
    this.data.stats = {
      ludo: { played: 0, won: 0, lost: 0 },
      tictactoe: { played: 0, won: 0, lost: 0, draw: 0 },
      chess: { played: 0, won: 0, lost: 0, draw: 0 }
    };
    this.data.recentMatches = [];
    this.data.profile.xp = 0;
    this.data.profile.level = 0;
    this.data.profile.streak = 0;
    this.data.profile.maxStreak = 0;
    this.updateUserInLeaderboard();
    this.save();
  }

  formatNotificationDateTime(ts) {
    const d = new Date(typeof ts === 'number' ? ts : Date.now());
    try {
      const datePart = d.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' });
      const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
      return `${datePart} • ${timePart}`;
    } catch (e) {
      return d.toLocaleString();
    }
  }

  // =========================================================================
  // Notifications Management (Mark All as Read converts highlight to normal; manual swipe-to-delete)
  // =========================================================================
  cleanExpiredNotifications() {
    if (!Array.isArray(this.data.notifications)) {
      this.data.notifications = this.getDefaultData().notifications;
    }
    const now = Date.now();
    let changed = false;
    this.data.notifications.forEach(n => {
      if (n && !n.createdAt) {
        n.createdAt = now;
        n.time = this.formatNotificationDateTime(n.createdAt);
        changed = true;
      }
    });

    // 1-minute auto-delete disabled/commented out: read notifications stay in normal state until manually deleted
    if (this.data.notifMarkedAllTime) {
      this.data.notifMarkedAllTime = null;
      changed = true;
    }
    /*
    const AUTO_DELETE_MS = 60 * 1000;
    if (this.data.notifMarkedAllTime && (now - this.data.notifMarkedAllTime) >= AUTO_DELETE_MS) {
      this.data.notifications = this.data.notifications.filter(n => !n.read);
      this.data.notifMarkedAllTime = null;
      changed = true;
    }
    */
    if (changed) {
      this.save();
    }
    return this.data.notifications;
  }

  deleteNotification(notifId) {
    if (!Array.isArray(this.data.notifications)) return [];
    const before = this.data.notifications.length;
    this.data.notifications = this.data.notifications.filter(n => n && n.id !== notifId);
    if (this.data.notifications.length !== before) {
      if (this.data.notifications.length === 0) {
        this.data.notifMarkedAllTime = null;
      }
      this.save();
    }
    return this.data.notifications;
  }

  getNotifications() {
    return this.cleanExpiredNotifications();
  }

  getUnreadNotificationCount() {
    return this.cleanExpiredNotifications().filter(n => !n.read).length;
  }

  markAllNotificationsRead() {
    const now = Date.now();
    // Auto-delete after 1min disabled: only mark read so highlight turns normal
    this.data.notifMarkedAllTime = null;
    if (Array.isArray(this.data.notifications)) {
      this.data.notifications.forEach(n => {
        n.read = true;
        if (!n.markedReadTime) n.markedReadTime = now;
      });
    }
    this.save();
    return this.data.notifications;
  }

  clearReadNotifications() {
    if (Array.isArray(this.data.notifications)) {
      this.data.notifications = this.data.notifications.filter(n => !n.read);
    }
    this.data.notifMarkedAllTime = null;
    this.save();
    return this.data.notifications;
  }

  getNotifRemainingSeconds() {
    // 1-minute auto-delete disabled
    /*
    if (!this.data.notifMarkedAllTime) return 0;
    const elapsed = Date.now() - this.data.notifMarkedAllTime;
    return Math.max(0, Math.ceil((60000 - elapsed) / 1000));
    */
    return 0;
  }

  // =========================================================================
  // Human-Only Friend Requests & Play with Friends System
  // (Random requests & Bot friend requests are strictly blocked)
  // =========================================================================
  getHumanPlayerId() {
    if (!this.data.profile) this.data.profile = this.getDefaultData().profile;
    if (!this.data.profile.playerId || !/^(GV|GUEST)-[A-Z0-9]{4,12}$/i.test(String(this.data.profile.playerId))) {
      const prefix = this.data.profile.accountType === 'human' ? 'GV' : 'GUEST';
      const num = Math.floor(1000 + Math.random() * 9000);
      this.data.profile.playerId = `${prefix}-${num}`;
      this.save();
    }
    return this.data.profile.playerId;
  }

  isValidHumanPlayer(candidate) {
    if (!candidate || typeof candidate !== 'object') return false;
    if (window.SecurityShield && typeof window.SecurityShield.isValidHumanFriendEntry === 'function') {
      return window.SecurityShield.isValidHumanFriendEntry(candidate);
    }
    if (candidate.isBot === true || candidate.source === 'bot' || candidate.source === 'seeded') {
      return false;
    }
    if (candidate.verifiedHuman !== true) return false;
    const idLower = String(candidate.id || '').toLowerCase();
    if (idLower === 'freq_1' || idLower === 'freq_2' || idLower.startsWith('bot_')) {
      return false;
    }
    const nameLower = String(candidate.name || '').trim().toLowerCase();
    if (!nameLower || /\b(bot|cpu|ai)\b/i.test(nameLower)) return false;
    if (['zoya master', 'rahat pro gamer', 'alex vance', 'elena rostova', 'shadowbyte', 'kira knight', 'nova phoenix'].includes(nameLower)) {
      return false;
    }
    return true;
  }

  isAlreadyFriend(name, playerId, roomCode) {
    const friends = this.getAcceptedFriends();
    const cleanId = playerId ? String(playerId).trim().toUpperCase().replace(/^(GV|GUEST)_/, '$1-') : '';
    const cleanName = name ? String(name).trim().toLowerCase() : '';
    const cleanNameAsId = name ? String(name).trim().toUpperCase().replace(/^(GV|GUEST)_/, '$1-') : '';
    return friends.some(f => {
      const fPid = f.playerId ? String(f.playerId).trim().toUpperCase().replace(/^(GV|GUEST)_/, '$1-') : '';
      const fName = f.name ? String(f.name).trim().toLowerCase() : '';
      const fNameAsId = f.name ? String(f.name).trim().toUpperCase().replace(/^(GV|GUEST)_/, '$1-') : '';
      if (cleanId && (fPid === cleanId || fNameAsId === cleanId)) return true;
      if (cleanName && (fName === cleanName || (cleanNameAsId && fPid === cleanNameAsId))) return true;
      if (roomCode && f.roomCode && String(f.roomCode).toUpperCase() === String(roomCode).toUpperCase()) return true;
      return false;
    });
  }

  getFriendRequests() {
    if (!Array.isArray(this.data.friendRequests)) {
      this.data.friendRequests = [];
    }
    const clean = this.data.friendRequests.filter(r => this.isValidHumanPlayer(r));
    if (clean.length !== this.data.friendRequests.length) {
      this.data.friendRequests = clean;
      this.save();
    }
    return this.data.friendRequests;
  }

  getAcceptedFriends() {
    if (!Array.isArray(this.data.acceptedFriends)) {
      this.data.acceptedFriends = [];
    }
    const clean = this.data.acceptedFriends.filter(f => this.isValidHumanPlayer(f));
    if (clean.length !== this.data.acceptedFriends.length) {
      this.data.acceptedFriends = clean;
      this.save();
    }
    return this.data.acceptedFriends;
  }

  getFriendRequestCount() {
    return this.getFriendRequests().length;
  }

  receiveHumanFriendRequest(requestData) {
    if (!requestData || typeof requestData !== 'object') return { ok: false, reason: 'invalid_request' };
    const normalized = {
      id: String(requestData.id || `hreq_${Date.now()}`),
      playerId: requestData.playerId ? String(requestData.playerId).trim().toUpperCase() : '',
      peerId: requestData.peerId ? String(requestData.peerId).trim() : '',
      roomCode: requestData.roomCode ? String(requestData.roomCode).trim().toUpperCase() : '',
      name: String(requestData.name || '').trim(),
      avatar: requestData.avatar || 'boy_hoodie',
      level: typeof requestData.level === 'number' && requestData.level >= 0 ? requestData.level : 0,
      badge: requestData.badge || 'Verified Player',
      status: 'Online',
      source: requestData.source || 'online_peer',
      isBot: Boolean(requestData.isBot),
      verifiedHuman: Boolean(requestData.verifiedHuman !== false && !requestData.isBot),
      challengeGame: requestData.challengeGame || 'ludo',
      time: 'Just now'
    };

    if (!this.isValidHumanPlayer(normalized)) {
      return { ok: false, reason: 'bot_or_random_blocked' };
    }

    const myId = this.getHumanPlayerId();
    if (normalized.playerId && myId && normalized.playerId === myId) {
      return { ok: false, reason: 'self_request_blocked' };
    }

    const existingReq = this.getFriendRequests().find(
      r => (normalized.playerId && r.playerId === normalized.playerId) || r.id === normalized.id
    );
    const existingFriend = this.getAcceptedFriends().find(
      f => (normalized.playerId && f.playerId === normalized.playerId) || (normalized.peerId && f.peerId === normalized.peerId)
    );
    if (existingReq || existingFriend) {
      return { ok: false, reason: 'already_exists' };
    }

    this.data.friendRequests.unshift(normalized);
    if (!Array.isArray(this.data.notifications)) this.data.notifications = [];
    const notifTs = Date.now();
    this.data.notifications.unshift({
      id: 'notif_hreq_' + notifTs,
      requestId: normalized.id,
      type: 'friend',
      tag: 'Human Friend',
      icon: 'fa-user-plus',
      title: `Friend Request from ${normalized.name}`,
      desc: `Real player <strong>${normalized.name}</strong> (${normalized.playerId || normalized.roomCode}) sent you a friend request.`,
      createdAt: notifTs,
      time: this.formatNotificationDateTime(notifTs),
      read: false,
      markedReadTime: null
    });
    this.save();
    return { ok: true, request: normalized };
  }

  acceptFriendRequest(requestId) {
    const requests = this.getFriendRequests();
    const reqIndex = requests.findIndex(r => r.id === requestId);
    if (reqIndex !== -1) {
      const candidate = requests[reqIndex];
      if (!this.isValidHumanPlayer(candidate)) {
        requests.splice(reqIndex, 1);
        this.save();
        return null;
      }
      const acceptedFriend = Object.assign({}, candidate, {
        acceptedAt: Date.now(),
        canPlayTogether: true,
        online: true,
        verifiedHuman: true,
        isBot: false
      });
      requests.splice(reqIndex, 1);
      if (!Array.isArray(this.data.acceptedFriends)) this.data.acceptedFriends = [];
      this.data.acceptedFriends.unshift(acceptedFriend);
      this.save();
      return acceptedFriend;
    }
    return null;
  }

  declineFriendRequest(requestId) {
    const requests = this.getFriendRequests();
    this.data.friendRequests = requests.filter(r => r.id !== requestId);
    this.save();
    return true;
  }

  removeFriend(friendId) {
    if (!Array.isArray(this.data.acceptedFriends)) return false;
    const target = this.data.acceptedFriends.find(f => f.id === friendId);
    if (target) {
      if (!Array.isArray(this.data.removedFriendIds)) this.data.removedFriendIds = [];
      if (target.playerId) this.data.removedFriendIds.push(String(target.playerId).toUpperCase());
      if (target.id) this.data.removedFriendIds.push(String(target.id));
    }
    const initialLen = this.data.acceptedFriends.length;
    this.data.acceptedFriends = this.data.acceptedFriends.filter(f => f.id !== friendId);
    this.save();
    return this.data.acceptedFriends.length < initialLen;
  }

  isRemovedFriend(playerId, id) {
    const list = Array.isArray(this.data.removedFriendIds) ? this.data.removedFriendIds : [];
    const pid = playerId ? String(playerId).toUpperCase() : '';
    const rawId = id ? String(id) : '';
    return (pid && list.includes(pid)) || (rawId && list.includes(rawId));
  }

  addRealHumanFriend(player) {
    const entry = {
      id: String(player?.id || `hfriend_${Date.now()}`),
      playerId: player?.playerId ? String(player.playerId).trim().toUpperCase() : '',
      peerId: player?.peerId ? String(player.peerId).trim() : '',
      roomCode: player?.roomCode ? String(player.roomCode).trim().toUpperCase() : '',
      name: String(player?.name || '').trim(),
      avatar: player?.avatar || 'boy_hoodie',
      level: typeof player?.level === 'number' && player.level >= 0 ? player.level : 0,
      badge: player?.badge || 'Verified Player',
      status: 'Online',
      source: player?.source || 'online_peer',
      isBot: Boolean(player?.isBot),
      verifiedHuman: Boolean(player?.verifiedHuman !== false && !player?.isBot),
      acceptedAt: Date.now(),
      canPlayTogether: true,
      online: true
    };
    if (!this.isValidHumanPlayer(entry)) {
      return null;
    }
    if (!Array.isArray(this.data.acceptedFriends)) this.data.acceptedFriends = [];
    const exists = this.data.acceptedFriends.find(
      f => (entry.playerId && f.playerId === entry.playerId) || (entry.peerId && f.peerId === entry.peerId)
    );
    if (exists) return exists;
    this.data.acceptedFriends.unshift(entry);
    this.save();
    return entry;
  }
}

window.gameStorage = new GameStorage();
