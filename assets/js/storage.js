/**
 * Storage & Game Data Manager
 * Handles persistent profile, achievements, stats, leaderboard, and settings.
 */ 

class GameStorage {
  constructor() {
    this.STORAGE_KEY = 'aura_game_hub_data_v1';
    this.data = this.load();
  }

  getDefaultData() {
    return {
      profile: {
        name: 'Rahat 11',
        avatar: 'boy_hoodie',
        customPhoto: null,
        photoType: 'vector',
        bio: 'Pro strategist & board game conqueror 🎮',
        level: 9,
        xp: 3255,
        streak: 2,
        maxStreak: 5,
        coins: 1590,
        gems: 245
      },
      notifications: [
        {
          id: 'notif_1',
          type: 'tourney',
          tag: 'Tournament',
          icon: 'fa-trophy',
          title: 'Victory Reward Claimed! 🏆',
          desc: 'You earned 1st rank in the Weekend Arena! <strong>+500 Coins</strong> and <strong>+25 Gems</strong> added to your vault.',
          time: '10m ago',
          read: false,
          markedReadTime: null
        },
        {
          id: 'notif_2',
          type: 'friend',
          tag: 'Friend',
          icon: 'fa-user-plus',
          title: 'Friend Request from Rahat Gamer 👥',
          desc: '<strong>Rahat Pro Gamer</strong> wants to connect and play online with you! Accept in Friend Requests to share play links.',
          time: '1h ago',
          read: false,
          markedReadTime: null
        },
        {
          id: 'notif_3',
          type: 'streak',
          tag: 'Streak',
          icon: 'fa-fire',
          title: 'Streak Milestone Achieved! 🔥',
          desc: '3-Day Win Streak active! You unlocked the <em>On Fire</em> badge and received <strong>+100 Coins</strong> bonus.',
          time: '3h ago',
          read: false,
          markedReadTime: null
        }
      ],
      notifMarkedAllTime: null,
      friendRequests: [
        {
          id: 'freq_1',
          name: 'Rahat Pro Gamer',
          avatar: 'boy_hoodie',
          level: 5,
          badge: 'Ludo Specialist',
          status: 'Online',
          challengeGame: 'ludo',
          time: '25m ago'
        }
      ],
      acceptedFriends: [
        {
          id: 'freq_2',
          name: 'Zoya Master',
          avatar: 'girl_wavy',
          level: 4,
          badge: 'Chess Strategist',
          status: 'Online',
          challengeGame: 'chess',
          online: true,
          canPlayTogether: true,
          acceptedAt: Date.now() - 3600000
        }
      ],
      stats: {
        ludo: { played: 14, won: 10, lost: 4 },
        tictactoe: { played: 22, won: 17, lost: 3, draw: 2 },
        chess: { played: 9, won: 6, lost: 3, draw: 0 }
      },
      recentMatches: [
        { id: 1, game: 'Ludo', gameKey: 'ludo', mode: '4-Player Team', result: 'You Won', timestamp: Date.now() - 2 * 3600 * 1000, date: '2h ago', score: '+150 XP' },
        { id: 2, game: 'Tic-Tac-Toe', gameKey: 'tictactoe', mode: 'vs AI (Hard)', result: 'Draw', timestamp: Date.now() - 3 * 3600 * 1000, date: '3h ago', score: '+25 XP' },
        { id: 3, game: 'Chess', gameKey: 'chess', mode: 'vs AI (Hard)', result: 'You Won', timestamp: Date.now() - 5 * 3600 * 1000, date: '5h ago', score: '+120 XP' }
      ],
      historyLastResetTime: Date.now(),
      settings: {
        theme: 'dark',
        sound: true,
        music: false,
        animationSpeed: 'smooth',
        frameMode: 'mobile' // 'mobile' or 'desktop'
      },
      achievements: [
        { id: 'first_win', name: 'First Glory', desc: 'Win your first game', icon: '🏆', unlocked: true },
        { id: 'ludo_champ', name: 'Ludo Master', desc: 'Win 3 Ludo matches', icon: '🎲', unlocked: true },
        { id: 'ttt_master', name: 'Grid Prodigy', desc: 'Win 5 Tic-Tac-Toe games', icon: '❌', unlocked: true },
        { id: 'chess_grandmaster', name: 'Grandmaster', desc: 'Win a Chess match', icon: '♟️', unlocked: true },
        { id: 'triple_threat', name: 'Triple Threat', desc: 'Play all 3 games', icon: '⚡', unlocked: true },
        { id: 'streak_master', name: 'On Fire', desc: 'Achieve a 5-win streak', icon: '🔥', unlocked: false }
      ],
      leaderboards: {
        allTime: [
          { rank: 1, name: 'Alex Vance', avatar: '👑', wins: 142, points: 8940, badge: 'Grand Champion' },
          { rank: 2, name: 'Rahat Gamer', avatar: '🥷', wins: 33, points: 2470, badge: 'Master', isUser: true },
          { rank: 3, name: 'Elena Rostova', avatar: '🦊', wins: 29, points: 2180, badge: 'Elite' },
          { rank: 4, name: 'ShadowByte', avatar: '🤖', wins: 25, points: 1950, badge: 'Pro' },
          { rank: 5, name: 'Kira Knight', avatar: '🦄', wins: 21, points: 1680, badge: 'Veteran' },
          { rank: 6, name: 'Nova Phoenix', avatar: '⚡', wins: 18, points: 1420, badge: 'Rising Star' }
        ],
        monthly: [
          { rank: 1, name: 'Rahat Gamer', avatar: '🥷', wins: 19, points: 1540, badge: 'Monthly Leader', isUser: true },
          { rank: 2, name: 'Elena Rostova', avatar: '🦊', wins: 16, points: 1290, badge: 'Challenger' },
          { rank: 3, name: 'ShadowByte', avatar: '🤖', wins: 14, points: 1120, badge: 'Contender' },
          { rank: 4, name: 'Alex Vance', avatar: '👑', wins: 11, points: 940, badge: 'Pro' }
        ],
        weekly: [
          { rank: 1, name: 'Rahat Gamer', avatar: '🥷', wins: 8, points: 680, badge: 'Weekly Ace', isUser: true },
          { rank: 2, name: 'Nova Phoenix', avatar: '⚡', wins: 6, points: 490, badge: 'Runner-up' },
          { rank: 3, name: 'Kira Knight', avatar: '🦄', wins: 5, points: 410, badge: 'Podium' },
          { rank: 4, name: 'Elena Rostova', avatar: '🦊', wins: 3, points: 260, badge: 'Contender' }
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
        if (data.profile) {
          if (!data.profile.coins || data.profile.coins === 12450 || data.profile.coins === 970) data.profile.coins = 1590;
          if (!data.profile.gems) data.profile.gems = 245;
          if (data.profile.level === 1 || data.profile.level === 12) data.profile.level = 9;
          if (!data.profile.xp || data.profile.xp === 680) data.profile.xp = 3255;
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
        if (!Array.isArray(data.acceptedFriends) || data.acceptedFriends.length === 0) {
          data.acceptedFriends = this.getDefaultData().acceptedFriends;
        }
        // Default to GameVerse dark neon theme
        if (!data.settings) data.settings = {};
        if (localStorage.getItem('playsphere_theme_customized') !== 'true') {
          data.settings.theme = 'dark';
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

  // =========================================================================
  // Notifications Management (Auto-delete after 1 minute of Mark All as Read)
  // =========================================================================
  cleanExpiredNotifications() {
    if (!Array.isArray(this.data.notifications)) {
      this.data.notifications = this.getDefaultData().notifications;
    }
    const now = Date.now();
    const AUTO_DELETE_MS = 60 * 1000; // 1 minute (60,000ms)

    // Check if global mark-all-time is expired
    if (this.data.notifMarkedAllTime && (now - this.data.notifMarkedAllTime) >= AUTO_DELETE_MS) {
      this.data.notifications = this.data.notifications.filter(n => !n.read);
      this.data.notifMarkedAllTime = null;
      this.save();
    } else {
      // Check individual markedReadTime
      const initialCount = this.data.notifications.length;
      this.data.notifications = this.data.notifications.filter(n => {
        if (n.read && n.markedReadTime && (now - n.markedReadTime) >= AUTO_DELETE_MS) {
          return false;
        }
        return true;
      });
      if (this.data.notifications.length !== initialCount) {
        this.save();
      }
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
    this.data.notifMarkedAllTime = now;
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
    if (!this.data.notifMarkedAllTime) return 0;
    const elapsed = Date.now() - this.data.notifMarkedAllTime;
    const remaining = Math.max(0, Math.ceil((60000 - elapsed) / 1000));
    return remaining;
  }

  // =========================================================================
  // Friend Requests & Play with Friends System
  // =========================================================================
  getFriendRequests() {
    if (!Array.isArray(this.data.friendRequests)) {
      this.data.friendRequests = this.getDefaultData().friendRequests;
    }
    return this.data.friendRequests;
  }

  getAcceptedFriends() {
    if (!Array.isArray(this.data.acceptedFriends)) {
      this.data.acceptedFriends = [];
    }
    return this.data.acceptedFriends;
  }

  getFriendRequestCount() {
    return this.getFriendRequests().length;
  }

  acceptFriendRequest(requestId) {
    const requests = this.getFriendRequests();
    const reqIndex = requests.findIndex(r => r.id === requestId);
    if (reqIndex !== -1) {
      const acceptedFriend = Object.assign({}, requests[reqIndex], {
        acceptedAt: Date.now(),
        canPlayTogether: true,
        online: true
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
    const initialLen = this.data.acceptedFriends.length;
    this.data.acceptedFriends = this.data.acceptedFriends.filter(f => f.id !== friendId);
    this.save();
    return this.data.acceptedFriends.length < initialLen;
  }

  addCustomFriend(friendName, avatar = 'boy_hoodie') {
    const newFriend = {
      id: 'friend_' + Date.now(),
      name: String(friendName).trim(),
      avatar: avatar,
      level: Math.floor(Math.random() * 5) + 2,
      badge: 'Game Partner',
      status: 'Online',
      acceptedAt: Date.now(),
      canPlayTogether: true,
      online: true
    };
    if (!Array.isArray(this.data.acceptedFriends)) this.data.acceptedFriends = [];
    this.data.acceptedFriends.unshift(newFriend);
    this.save();
    return newFriend;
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

    // Check level up (every 500 XP)
    this.data.profile.level = Math.floor(this.data.profile.xp / 400) + 1;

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
    this.data.profile.level = 1;
    this.data.profile.streak = 0;
    this.updateUserInLeaderboard();
    this.save();
  }

  // =========================================================================
  // Notifications Management (Auto-delete after 1 minute of Mark All as Read)
  // =========================================================================
  cleanExpiredNotifications() {
    if (!Array.isArray(this.data.notifications)) {
      this.data.notifications = this.getDefaultData().notifications;
    }
    const now = Date.now();
    const AUTO_DELETE_MS = 60 * 1000; // 1 minute (60,000ms)

    // Check if global mark-all-time is expired
    if (this.data.notifMarkedAllTime && (now - this.data.notifMarkedAllTime) >= AUTO_DELETE_MS) {
      this.data.notifications = this.data.notifications.filter(n => !n.read);
      this.data.notifMarkedAllTime = null;
      this.save();
    } else {
      // Check individual markedReadTime
      const initialCount = this.data.notifications.length;
      this.data.notifications = this.data.notifications.filter(n => {
        if (n.read && n.markedReadTime && (now - n.markedReadTime) >= AUTO_DELETE_MS) {
          return false;
        }
        return true;
      });
      if (this.data.notifications.length !== initialCount) {
        this.save();
      }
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
    this.data.notifMarkedAllTime = now;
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
    if (!this.data.notifMarkedAllTime) return 0;
    const elapsed = Date.now() - this.data.notifMarkedAllTime;
    const remaining = Math.max(0, Math.ceil((60000 - elapsed) / 1000));
    return remaining;
  }

  // =========================================================================
  // Friend Requests & Play with Friends System
  // =========================================================================
  getFriendRequests() {
    if (!Array.isArray(this.data.friendRequests)) {
      this.data.friendRequests = this.getDefaultData().friendRequests;
    }
    return this.data.friendRequests;
  }

  getAcceptedFriends() {
    if (!Array.isArray(this.data.acceptedFriends)) {
      this.data.acceptedFriends = [];
    }
    return this.data.acceptedFriends;
  }

  getFriendRequestCount() {
    return this.getFriendRequests().length;
  }

  acceptFriendRequest(requestId) {
    const requests = this.getFriendRequests();
    const reqIndex = requests.findIndex(r => r.id === requestId);
    if (reqIndex !== -1) {
      const acceptedFriend = Object.assign({}, requests[reqIndex], {
        acceptedAt: Date.now(),
        canPlayTogether: true,
        online: true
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
    const initialLen = this.data.acceptedFriends.length;
    this.data.acceptedFriends = this.data.acceptedFriends.filter(f => f.id !== friendId);
    this.save();
    return this.data.acceptedFriends.length < initialLen;
  }

  addCustomFriend(friendName, avatar = 'boy_hoodie') {
    const newFriend = {
      id: 'friend_' + Date.now(),
      name: String(friendName).trim(),
      avatar: avatar,
      level: Math.floor(Math.random() * 5) + 2,
      badge: 'Game Partner',
      status: 'Online',
      acceptedAt: Date.now(),
      canPlayTogether: true,
      online: true
    };
    if (!Array.isArray(this.data.acceptedFriends)) this.data.acceptedFriends = [];
    this.data.acceptedFriends.unshift(newFriend);
    this.save();
    return newFriend;
  }
}

window.gameStorage = new GameStorage();
