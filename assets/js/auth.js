/**
 * ============================================================================
 * GameVerse (PlaySphere) — Separate Auth, Guest ID & Real Human Identity Module
 * ============================================================================
 * Handles: 
 *  - Post-loader Login / Sign Up / Forgot Password / Social / Guest ID screen
 *  - Unique Human Player ID generation (GV-XXXX or GUEST-XXXX)
 *  - Level 0 initialization for any newly created human or guest account
 *  - Real-human directory & cross-tab BroadcastChannel Human Friend signaling
 */

class AuthManager {
  constructor() {
    this.SESSION_KEY = 'playsphere_auth_session_v1';
    this.USERS_KEY = 'playsphere_auth_users_v1';
    this.DIRECTORY_KEY = 'playsphere_human_directory_v1';
    this.PRESENCE_KEY = 'playsphere_online_presence_v1';
    this.mode = 'login'; // 'login' | 'signup' | 'forgot'
    this.previewGuestId = this.generateGuestId();
    this.friendChannel = null;
    this.personalEventSource = null;
    this.personalCloudId = null;
    this.personalPollTimer = null;
    this.isPollingPersonalCloud = false;
    this.personalPeer = null;
    this.personalPeerId = null;
    this.peerOutboxMap = new Map();
    this.presenceTimer = null;
    this.remotePresenceMap = new Map();
    this.processedPersonalMsgIds = new Set();
    this.queuedRequestBanners = [];
    this.pendingOtpSignup = null;
    this.otpResendTimer = null;
    this.onAuthCompleteCallback = null;

    this.initFriendChannel();
    this.initStorageSignalListener();
    this.initVisibilityCatchup();
    this.startOnlinePresenceHeartbeat();
  }

  normalizePlayerId(id) {
    return String(id || '').trim().toUpperCase().replace(/^(GV|GUEST)_/, '$1-');
  }

  generateGuestId() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `GUEST-${num}`;
  }

  generateHumanId() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `GV-${num}`;
  }

  simpleHash(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  getSession() {
    try {
      // Check tab-isolated sessionStorage first so multiple tabs in the same browser keep distinct Guest/User IDs
      const tabRaw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(this.SESSION_KEY) : null;
      const raw = tabRaw || localStorage.getItem(this.SESSION_KEY);
      if (!raw) return null;
      const parsed = window.SecurityShield
        ? window.SecurityShield.safeJsonParse(raw, null)
        : JSON.parse(raw);
      if (parsed && parsed.authenticated && parsed.playerId) {
        if (!tabRaw && typeof sessionStorage !== 'undefined') {
          try { sessionStorage.setItem(this.SESSION_KEY, raw); } catch (e) {}
        }
        return parsed;
      }
    } catch (e) {}
    return null;
  }

  isAuthenticated() {
    return Boolean(this.getSession());
  }

  shouldShowLoginAfterLoader() {
    return !this.isAuthenticated();
  }

  getUsers() {
    try {
      const raw = localStorage.getItem(this.USERS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  saveUsers(users) {
    try {
      localStorage.setItem(this.USERS_KEY, JSON.stringify(users.slice(0, 100)));
    } catch (e) {}
  }

  getHumanDirectory() {
    try {
      const raw = localStorage.getItem(this.DIRECTORY_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  registerInHumanDirectory(entry) {
    if (!entry || !entry.playerId || entry.isBot) return;
    const dir = this.getHumanDirectory().filter(u => u && u.playerId && u.playerId !== entry.playerId);
    dir.unshift({
      playerId: String(entry.playerId).toUpperCase(),
      name: String(entry.name || 'Player').slice(0, 25),
      avatar: entry.avatar || 'boy_hoodie',
      accountType: entry.accountType || 'human',
      level: typeof entry.level === 'number' ? entry.level : 0,
      verifiedHuman: true,
      isBot: false,
      lastSeen: Date.now()
    });
    try {
      localStorage.setItem(this.DIRECTORY_KEY, JSON.stringify(dir.slice(0, 100)));
    } catch (e) {}
  }

  findHumanInDirectory(playerId) {
    const clean = String(playerId || '').trim().toUpperCase();
    if (!/^(GV|GUEST)-[A-Z0-9]{4,12}$/.test(clean)) return null;
    const found = this.getHumanDirectory().find(u => String(u.playerId).toUpperCase() === clean);
    if (!found || found.isBot === true || found.verifiedHuman !== true) return null;
    return found;
  }

  initStorageSignalListener() {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    window.addEventListener('storage', (e) => {
      const mySession = this.getSession();
      if (!mySession || !mySession.playerId) return;
      const myId = this.normalizePlayerId(mySession.playerId);
      if (e.key === `playsphere_human_inbox_${myId}` && e.newValue) {
        this.pullPendingInboxRequests();
      } else if (e.key === this.PRESENCE_KEY) {
        window.app?.refreshFriendModalUI?.();
      }
    });
  }

  initVisibilityCatchup() {
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && this.personalCloudId) {
          this.pullPendingInboxRequests();
          this.pollPersonalCloudRelay(this.personalCloudId, '15m', true);
          this.flushQueuedRequestBanners();
        }
      });
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('focus', () => {
        if (this.personalCloudId) {
          this.pullPendingInboxRequests();
          this.pollPersonalCloudRelay(this.personalCloudId, '15m', true);
          this.flushQueuedRequestBanners();
        }
      });
    }
  }

  flushQueuedRequestBanners() {
    if (!window.app) return;
    const loginOverlay = typeof document !== 'undefined' ? document.getElementById('auth-screen-overlay') : null;
    if (loginOverlay && loginOverlay.classList.contains('open')) return;
    if (this.queuedRequestBanners.length > 0) {
      const next = this.queuedRequestBanners.shift();
      window.app.updateFriendRequestsVisibility?.();
      window.app.refreshFriendModalUI?.();
      window.app.refreshNotificationsUI?.();
      window.app.updateInGameFriendRequestButtons?.();
      window.app.showInGameFriendRequestNotification?.(next);
    }
  }

  startOnlinePresenceHeartbeat() {
    const mySession = this.getSession();
    if (mySession && mySession.playerId) {
      if (window.gameStorage) {
        window.gameStorage.switchPlayerScope?.(mySession.playerId);
      }
      this.touchOnlinePresence();
      this.initPersonalCloudRelay(mySession.playerId);
      this.pullPendingInboxRequests();
    }
    if (this.presenceTimer) clearInterval(this.presenceTimer);
    this.presenceTimer = setInterval(() => {
      const sess = this.getSession();
      if (sess && sess.authenticated && sess.playerId) {
        this.touchOnlinePresence();
        this.pullPendingInboxRequests();
        const friends = window.gameStorage?.getAcceptedFriends?.() || [];
        if (friends.length > 0) {
          this.pingFriendsPresence(friends);
        }
      }
    }, 6000);
  }

  touchOnlinePresence() {
    const sess = this.getSession();
    if (!sess || !sess.authenticated || !sess.playerId) return;
    const profile = window.gameStorage?.getProfile?.() || {};
    const entry = {
      playerId: String(sess.playerId).toUpperCase(),
      name: profile.name || sess.name || 'Player',
      avatar: profile.avatar || 'boy_hoodie',
      lastSeen: Date.now()
    };
    try {
      const raw = localStorage.getItem(this.PRESENCE_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[entry.playerId] = entry;
      // Prune entries older than 5 minutes
      const cutoff = Date.now() - 300000;
      Object.keys(map).forEach(k => {
        if (!map[k] || map[k].lastSeen < cutoff) delete map[k];
      });
      localStorage.setItem(this.PRESENCE_KEY, JSON.stringify(map));
    } catch (e) {}

    this.remotePresenceMap.set(entry.playerId, entry.lastSeen);
    try {
      this.friendChannel?.postMessage({
        type: 'ONLINE_HEARTBEAT',
        msgId: `hb_${entry.playerId}_${Date.now()}`,
        playerId: entry.playerId,
        name: entry.name,
        lastSeen: entry.lastSeen
      });
    } catch (e) {}
  }

  isFriendOnline(friend) {
    if (!friend) return false;
    let fid = friend.playerId ? String(friend.playerId).trim().toUpperCase() : '';
    const fname = friend.name ? String(friend.name).trim().toLowerCase() : '';
    if (!fid && /^guest_\d{3,10}$/i.test(fname)) {
      fid = fname.replace('_', '-').toUpperCase();
    }
    const now = Date.now();
    const ONLINE_WINDOW_MS = 30000;

    // 1. Live connected in current multiplayer room
    const mp = window.multiplayerManager;
    if (mp && mp.connected) {
      if (fid && mp.opponentPlayerId && String(mp.opponentPlayerId).toUpperCase() === fid) return true;
      const oppName = String(mp.isHost ? mp.guestName : mp.hostName || '').trim().toLowerCase();
      if (fname && oppName && oppName === fname) return true;
    }

    // 2. Remote Cloud / BroadcastChannel heartbeat map
    if (fid && this.remotePresenceMap.has(fid)) {
      if ((now - this.remotePresenceMap.get(fid)) <= ONLINE_WINDOW_MS) return true;
    }

    // 3. Same-browser multi-tab localStorage presence map
    try {
      const raw = localStorage.getItem(this.PRESENCE_KEY);
      if (raw) {
        const map = JSON.parse(raw);
        if (fid && map[fid] && (now - map[fid].lastSeen) <= ONLINE_WINDOW_MS) return true;
        if (fname) {
          const matched = Object.values(map).find(u => u && String(u.name || '').toLowerCase() === fname && (now - u.lastSeen) <= ONLINE_WINDOW_MS);
          if (matched) return true;
        }
      }
    } catch (e) {}

    return false;
  }

  pingFriendsPresence(friends = []) {
    const sess = this.getSession();
    const profile = window.gameStorage?.getProfile?.() || {};
    if (!sess || !sess.playerId || !Array.isArray(friends)) return;
    if (!this._lastPresencePingMap) this._lastPresencePingMap = new Map();
    const myId = String(sess.playerId).toUpperCase();
    const now = Date.now();
    friends.forEach(f => {
      if (!f) return;
      let targetPid = f.playerId ? String(f.playerId).trim().toUpperCase() : '';
      if (!targetPid && f.name && /^guest_\d{3,10}$/i.test(String(f.name).trim())) {
        targetPid = String(f.name).trim().replace('_', '-').toUpperCase();
      }
      if (!targetPid || targetPid === myId) return;
      if (f.isBot === true || f.verifiedHuman !== true) return;
      const lastPinged = this._lastPresencePingMap.get(targetPid) || 0;
      if (now - lastPinged < 4500) return;
      this._lastPresencePingMap.set(targetPid, now);
      this.sendToPlayer(targetPid, {
        type: 'PRESENCE_PING',
        msgId: `pping_${myId}_${targetPid}_${Math.floor(now / 4500)}`,
        fromPlayerId: myId,
        fromName: profile.name || sess.name || 'Player',
        fromAvatar: profile.avatar || 'boy_hoodie',
        fromLevel: typeof profile.level === 'number' ? profile.level : 0,
        fromAccountType: profile.accountType || sess.accountType || 'human',
        targetPlayerId: targetPid,
        mutualFriendSync: true,
        verifiedHuman: true,
        isBot: false,
        lastSeen: now
      }, false);
    });
  }

  pollPersonalCloudRelay(cleanId, sinceWindow = '20s', force = false) {
    if (!cleanId || (this.isPollingPersonalCloud && !force) || typeof fetch === 'undefined') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (!force && Date.now() < (this._personalPollNextAllowedAt || 0)) return;
    this.isPollingPersonalCloud = true;
    const topic = `playsphere_player_${cleanId}`;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 2200) : null;
    fetch(`https://ntfy.sh/${topic}/json?poll=1&since=${sinceWindow}`, controller ? { signal: controller.signal } : undefined)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP_${res.status}`);
        this._personalPollErrors = 0;
        this._personalPollNextAllowedAt = 0;
        return res.text();
      })
      .then(text => {
        if (timeoutId) clearTimeout(timeoutId);
        this.isPollingPersonalCloud = false;
        if (!text) return;
        text.trim().split('\n').forEach(line => {
          if (!line.trim()) return;
          try {
            const item = JSON.parse(line);
            let inner = item;
            if (item && item.event === 'message' && item.message) {
              inner = typeof item.message === 'object' ? item.message : JSON.parse(item.message);
            } else if (item && item.message && !item.type) {
              inner = typeof item.message === 'object' ? item.message : JSON.parse(item.message);
            }
            if (inner && inner.type) {
              this.handleIncomingPersonalSignal(inner);
            }
          } catch (e) {}
        });
      })
      .catch(() => {
        if (timeoutId) clearTimeout(timeoutId);
        this.isPollingPersonalCloud = false;
        this._personalPollErrors = (this._personalPollErrors || 0) + 1;
        const backoffMs = Math.min(60000, 5000 * Math.pow(2, Math.min(4, this._personalPollErrors - 1)));
        this._personalPollNextAllowedAt = Date.now() + backoffMs;
      });
  }

  initPersonalCloudRelay(playerId) {
    const cleanId = String(playerId || '').trim().toLowerCase();
    if (!cleanId) return;
    if (this.personalCloudId === cleanId && (this.personalEventSource || this.personalPollTimer)) return;
    if (this.personalEventSource) {
      try { this.personalEventSource.close(); } catch (e) {}
      this.personalEventSource = null;
    }
    if (this.personalPollTimer) {
      clearInterval(this.personalPollTimer);
      this.personalPollTimer = null;
    }
    this.personalCloudId = cleanId;
    this._personalSseErrors = 0;
    this._personalPollErrors = 0;
    this._personalPollNextAllowedAt = 0;

    if (!this._personalOnlineBound && typeof window !== 'undefined') {
      this._personalOnlineBound = true;
      window.addEventListener('online', () => {
        this._personalSseErrors = 0;
        this._personalPollErrors = 0;
        this._personalPollNextAllowedAt = 0;
      });
    }

    try {
      if (typeof EventSource !== 'undefined' && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        const topic = `playsphere_player_${cleanId}`;
        this.personalEventSource = new EventSource(`https://ntfy.sh/${topic}/sse`);
        this.personalEventSource.onopen = () => {
          this._personalSseErrors = 0;
        };
        this.personalEventSource.onmessage = (event) => {
          try {
            if (!event.data) return;
            const parsed = JSON.parse(event.data);
            if (parsed && parsed.message) {
              const inner = typeof parsed.message === 'object' ? parsed.message : JSON.parse(parsed.message);
              if (inner && inner.type) {
                this.handleIncomingPersonalSignal(inner);
              }
            }
          } catch (e) {}
        };
        this.personalEventSource.onerror = () => {
          this._personalSseErrors = (this._personalSseErrors || 0) + 1;
          if (this._personalSseErrors >= 2 && this.personalEventSource) {
            try { this.personalEventSource.close(); } catch (e) {}
            this.personalEventSource = null;
          }
        };
      }
    } catch (e) {}

    // Immediate catch-up + reliable cross-device / file:/// polling fallback
    this.initPersonalPeerInbox(cleanId);
    this.pollPersonalCloudRelay(cleanId, '60s');
    this.personalPollTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      this.pollPersonalCloudRelay(cleanId, '25s');
    }, 3500);
  }

  initPersonalPeerInbox(cleanId) {
    if (typeof Peer === 'undefined' || !cleanId) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const targetPeerId = `gv-player-${cleanId.replace(/[^a-z0-9_-]/g, '')}`;
    if (this.personalPeer && !this.personalPeer.destroyed && this.personalPeerId === targetPeerId) return;
    if (this.personalPeer) {
      try { this.personalPeer.destroy(); } catch (e) {}
      this.personalPeer = null;
    }
    this.personalPeerId = targetPeerId;
    try {
      this.personalPeer = new Peer(targetPeerId, {
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' }
          ]
        }
      });
      this.personalPeer.on('connection', (conn) => {
        conn.on('data', (raw) => {
          const msg = (typeof raw === 'string') ? JSON.parse(raw) : raw;
          if (msg && msg.type) this.handleIncomingPersonalSignal(msg);
        });
      });
      this.personalPeer.on('error', () => {});
    } catch (e) {}
  }

  sendViaPersonalPeer(cleanTarget, payload) {
    if (!this.personalPeer || this.personalPeer.destroyed || !cleanTarget) return;
    const destPeerId = `gv-player-${cleanTarget.toLowerCase().replace(/[^a-z0-9_-]/g, '')}`;
    try {
      const existing = this.peerOutboxMap.get(destPeerId);
      if (existing && existing.open) {
        existing.send(payload);
        return;
      }
      const conn = this.personalPeer.connect(destPeerId, { reliable: true });
      this.peerOutboxMap.set(destPeerId, conn);
      conn.on('open', () => {
        try { conn.send(payload); } catch (e) {}
      });
      conn.on('data', (raw) => {
        const msg = (typeof raw === 'string') ? JSON.parse(raw) : raw;
        if (msg && msg.type) this.handleIncomingPersonalSignal(msg);
      });
      conn.on('close', () => {
        if (this.peerOutboxMap.get(destPeerId) === conn) this.peerOutboxMap.delete(destPeerId);
      });
      conn.on('error', () => {});
    } catch (e) {}
  }

  sendToPlayer(targetPlayerId, payload, writeInbox = true) {
    const cleanTarget = targetPlayerId ? String(targetPlayerId).trim().toUpperCase() : '';
    const enriched = Object.assign({
      msgId: payload.msgId || `${payload.type || 'MSG'}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now()
    }, payload);

    try {
      this.friendChannel?.postMessage(enriched);
    } catch (e) {}

    if (cleanTarget) {
      if (writeInbox) {
        try {
          const inboxKey = `playsphere_human_inbox_${cleanTarget}`;
          const existing = JSON.parse(localStorage.getItem(inboxKey) || '[]');
          existing.unshift(enriched);
          localStorage.setItem(inboxKey, JSON.stringify(existing.slice(0, 20)));
        } catch (e) {}
      }

      // Direct P2P via PeerJS (no CORS or cloud rate limits)
      this.sendViaPersonalPeer(cleanTarget, enriched);

      // Cloud Relay via ntfy.sh (zero custom headers -> no CORS preflight; skip frequent background pings to avoid 429)
      const isFrequentPresence = (enriched.type === 'PRESENCE_PING' || enriched.type === 'PRESENCE_PONG');
      let allowCloudPost = true;
      if (isFrequentPresence) {
        if (!this._lastCloudPresenceMap) this._lastCloudPresenceMap = new Map();
        const key = `${enriched.type}_${cleanTarget}`;
        const last = this._lastCloudPresenceMap.get(key) || 0;
        if (Date.now() - last < 25000) allowCloudPost = false;
        else this._lastCloudPresenceMap.set(key, Date.now());
      }

      if (allowCloudPost && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        try {
          if (typeof fetch !== 'undefined') {
            fetch(`https://ntfy.sh/playsphere_player_${cleanTarget.toLowerCase()}`, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain' },
              body: JSON.stringify(enriched)
            }).catch(() => {});
          }
        } catch (e) {}
      }
    }
    return enriched;
  }

  handleIncomingPersonalSignal(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.isBot === true) return;

    const mySession = this.getSession();
    if (!mySession || !window.gameStorage) return;

    if (msg.msgId) {
      if (this.processedPersonalMsgIds.has(msg.msgId)) return;
      this.processedPersonalMsgIds.add(msg.msgId);
      if (this.processedPersonalMsgIds.size > 200) {
        const first = this.processedPersonalMsgIds.values().next().value;
        this.processedPersonalMsgIds.delete(first);
      }
    }

    if (msg.type === 'ONLINE_HEARTBEAT' || msg.type === 'PRESENCE_PONG') {
      const pid = String(msg.playerId || msg.fromPlayerId || '').toUpperCase();
      if (pid && pid !== mySession.playerId) {
        const prevOnline = this.remotePresenceMap.has(pid) && (Date.now() - this.remotePresenceMap.get(pid) <= 30000);
        this.remotePresenceMap.set(pid, msg.lastSeen || Date.now());
        // If our friend entry didn't have playerId stored yet, backfill it cleanly
        if (window.gameStorage?.data?.acceptedFriends) {
          const matched = window.gameStorage.data.acceptedFriends.find(f =>
            f && !f.playerId && f.name && msg.fromName && f.name.toLowerCase() === String(msg.fromName).toLowerCase()
          );
          if (matched) {
            matched.playerId = pid;
            window.gameStorage.save();
          }
        }
        if (!prevOnline) {
          window.app?.refreshFriendModalUI?.();
          window.app?.updateSharePlayFriendStatusUI?.();
        }
      }
      return;
    }

    if (msg.type === 'PRESENCE_PING' && (!msg.targetPlayerId || String(msg.targetPlayerId).toUpperCase() === String(mySession.playerId).toUpperCase())) {
      const senderId = msg.fromPlayerId ? String(msg.fromPlayerId).toUpperCase() : '';
      if (senderId && senderId !== String(mySession.playerId).toUpperCase()) {
        this.remotePresenceMap.set(senderId, Date.now());

        // If sender already has us as an accepted friend, ensure 2nd screen also has them (unless deliberately removed)
        let syncedNewFriend = false;
        if (
          msg.mutualFriendSync === true &&
          msg.verifiedHuman === true &&
          msg.isBot !== true &&
          !window.gameStorage.isAlreadyFriend?.(msg.fromName, senderId, null) &&
          !window.gameStorage.isRemovedFriend?.(senderId, `hfriend_${senderId}`)
        ) {
          const added = window.gameStorage.addRealHumanFriend({
            id: `hfriend_${senderId}`,
            playerId: senderId,
            name: msg.fromName || senderId,
            avatar: msg.fromAvatar || 'boy_hoodie',
            level: typeof msg.fromLevel === 'number' ? msg.fromLevel : 0,
            badge: msg.fromAccountType === 'guest' ? 'Guest Player' : 'Verified Player',
            source: 'human_id',
            isBot: false,
            verifiedHuman: true
          });
          if (added) syncedNewFriend = true;
        }

        const profile = window.gameStorage?.getProfile?.() || {};
        this.sendToPlayer(senderId, {
          type: 'PRESENCE_PONG',
          msgId: `ppong_${mySession.playerId}_${senderId}_${Math.floor(Date.now() / 4000)}`,
          fromPlayerId: mySession.playerId,
          fromName: profile.name || mySession.name || 'Player',
          fromAvatar: profile.avatar || 'boy_hoodie',
          fromLevel: typeof profile.level === 'number' ? profile.level : 0,
          fromAccountType: profile.accountType || mySession.accountType || 'human',
          targetPlayerId: senderId,
          verifiedHuman: true,
          isBot: false,
          lastSeen: Date.now()
        }, false);

        if (syncedNewFriend) {
          window.app?.updateFriendRequestsVisibility?.();
        }
        window.app?.refreshFriendModalUI?.();
      }
      return;
    }

    const targetsMeById = msg.targetPlayerId && String(msg.targetPlayerId).toUpperCase() === String(mySession.playerId).toUpperCase();
    const targetsMeByName = !msg.targetPlayerId && msg.targetName && String(msg.targetName).toLowerCase() === String(mySession.name || '').toLowerCase();
    if (!targetsMeById && !targetsMeByName) return;

    if (msg.fromPlayerId) {
      this.remotePresenceMap.set(String(msg.fromPlayerId).toUpperCase(), Date.now());
    }

    if (msg.type === 'HUMAN_FRIEND_REQUEST') {
      if (msg.verifiedHuman !== true) return;
      const res = window.gameStorage.receiveHumanFriendRequest({
        id: msg.requestId,
        playerId: msg.fromPlayerId,
        name: msg.fromName,
        avatar: msg.fromAvatar || 'boy_hoodie',
        level: typeof msg.fromLevel === 'number' ? msg.fromLevel : 0,
        badge: msg.fromAccountType === 'guest' ? 'Guest Player' : 'Verified Player',
        source: 'human_id',
        isBot: false,
        verifiedHuman: true
      });
      if (res && res.ok) {
        const loginOpen = typeof document !== 'undefined' && document.getElementById('auth-screen-overlay')?.classList.contains('open');
        if (window.app && !loginOpen) {
          window.app.updateFriendRequestsVisibility?.();
          window.app.refreshFriendModalUI?.();
          window.app.refreshNotificationsUI?.();
          window.app.updateInGameFriendRequestButtons?.();
          window.app.showInGameFriendRequestNotification?.(res.request);
        } else {
          this.queuedRequestBanners.push(res.request);
        }
      }
      return;
    }

    if (msg.type === 'HUMAN_FRIEND_ACCEPTED') {
      if (msg.verifiedHuman !== true) return;
      const added = window.gameStorage.addRealHumanFriend({
        id: `hfriend_${msg.fromPlayerId}`,
        playerId: msg.fromPlayerId,
        name: msg.fromName,
        avatar: msg.fromAvatar || 'boy_hoodie',
        level: typeof msg.fromLevel === 'number' ? msg.fromLevel : 0,
        badge: msg.fromAccountType === 'guest' ? 'Guest Player' : 'Verified Player',
        source: 'human_id',
        isBot: false,
        verifiedHuman: true
      });
      if (added && window.app) {
        window.app.updateFriendRequestsVisibility?.();
        window.app.refreshFriendModalUI?.();
        window.app.refreshNotificationsUI?.();
        window.app.updateInGameFriendRequestButtons?.();
        window.app.showInGameFriendAcceptedNotification?.(added);
      }
      return;
    }

    if (msg.type === 'MATCH_INVITE_CHALLENGE') {
      // Ignore stale invites older than 90 seconds
      if (typeof msg.timestamp === 'number' && (Date.now() - msg.timestamp) > 90000) return;
      window.app?.showIncomingMatchChallengeModal?.(msg);
      return;
    }

    if (msg.type === 'MATCH_INVITE_ACCEPTED') {
      window.app?.handleDirectChallengeAccepted?.(msg);
      return;
    }

    if (msg.type === 'MATCH_INVITE_DECLINED') {
      window.app?.handleDirectChallengeDeclined?.(msg);
    }
  }

  sendMatchChallenge(friend, roomCode, gameType, twoPlayerFormat = 'single', playerCount = 2) {
    const sess = this.getSession();
    const profile = window.gameStorage?.getProfile?.() || {};
    const myId = sess?.playerId || window.gameStorage?.getHumanPlayerId?.();
    let targetPid = friend?.playerId ? String(friend.playerId).trim().toUpperCase() : '';
    if (!targetPid && friend?.name && /^guest_\d{3,10}$/i.test(String(friend.name).trim())) {
      targetPid = String(friend.name).trim().replace('_', '-').toUpperCase();
    }
    const payload = {
      type: 'MATCH_INVITE_CHALLENGE',
      inviteId: `inv_${roomCode}_${Date.now()}`,
      targetPlayerId: targetPid,
      targetName: friend?.name || '',
      fromPlayerId: myId,
      fromName: profile.name || sess?.name || 'Host',
      fromAvatar: profile.avatar || 'boy_hoodie',
      fromLevel: typeof profile.level === 'number' ? profile.level : 0,
      roomCode,
      gameType: gameType || 'ludo',
      twoPlayerFormat,
      playerCount,
      verifiedHuman: true,
      isBot: false,
      timestamp: Date.now()
    };
    return this.sendToPlayer(payload.targetPlayerId, payload, true);
  }

  respondToMatchChallenge(invite, accepted) {
    const sess = this.getSession();
    const profile = window.gameStorage?.getProfile?.() || {};
    const myId = sess?.playerId || window.gameStorage?.getHumanPlayerId?.();
    return this.sendToPlayer(invite?.fromPlayerId, {
      type: accepted ? 'MATCH_INVITE_ACCEPTED' : 'MATCH_INVITE_DECLINED',
      inviteId: invite?.inviteId,
      targetPlayerId: invite?.fromPlayerId || '',
      targetName: invite?.fromName || '',
      fromPlayerId: myId,
      fromName: profile.name || sess?.name || 'Friend',
      fromAvatar: profile.avatar || 'fox',
      fromLevel: typeof profile.level === 'number' ? profile.level : 0,
      roomCode: invite?.roomCode,
      gameType: invite?.gameType || 'ludo',
      twoPlayerFormat: invite?.twoPlayerFormat || 'single',
      playerCount: invite?.playerCount || 2,
      verifiedHuman: true,
      isBot: false,
      timestamp: Date.now()
    }, true);
  }

  initFriendChannel() {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      this.friendChannel = new BroadcastChannel('playsphere_human_friends_v1');
      this.friendChannel.onmessage = (event) => {
        this.handleIncomingPersonalSignal(event.data);
      };
    } catch (e) {}
  }

  sendHumanFriendRequestById(targetPlayerId) {
    const cleanTarget = String(targetPlayerId || '').trim().toUpperCase().replace(/^(GV|GUEST)_/, '$1-');
    const mySession = this.getSession();
    const myId = mySession?.playerId || window.gameStorage?.getHumanPlayerId?.();

    if (!/^(GV|GUEST)-[A-Z0-9]{3,12}$/.test(cleanTarget)) {
      return { ok: false, message: 'Enter a valid Player ID (e.g. GV-1234 or GUEST-1234).' };
    }
    if (cleanTarget === myId) {
      return { ok: false, message: 'You cannot send a friend request to yourself.' };
    }
    if (/\b(BOT|AI|CPU|COMPUTER)\b/i.test(cleanTarget)) {
      return { ok: false, message: 'Bot friend requests are blocked. Only real humans are allowed.' };
    }

    const humanUser = this.findHumanInDirectory(cleanTarget);
    const profile = window.gameStorage?.getProfile?.() || {};
    const requestId = `hreq_${Date.now()}`;
    const payload = {
      type: 'HUMAN_FRIEND_REQUEST',
      requestId,
      targetPlayerId: cleanTarget,
      fromPlayerId: myId,
      fromName: profile.name || mySession?.name || 'Player',
      fromAvatar: profile.avatar || 'boy_hoodie',
      fromLevel: typeof profile.level === 'number' ? profile.level : 0,
      fromAccountType: profile.accountType || mySession?.accountType || 'human',
      verifiedHuman: true,
      isBot: false,
      timestamp: Date.now()
    };

    try {
      this.sendToPlayer(cleanTarget, payload, true);
    } catch (e) {}

    // If connected in a live online room and target matches opponent (or live room active), relay via WebRTC/Cloud too
    if (window.multiplayerManager && window.multiplayerManager.connected && window.multiplayerManager.roomCode) {
      if (!window.multiplayerManager.opponentPlayerId || window.multiplayerManager.opponentPlayerId === cleanTarget) {
        window.multiplayerManager.sendAction('FRIEND_REQUEST_HUMAN', {
          requestId,
          playerId: myId,
          peerId: window.multiplayerManager.isHost ? window.multiplayerManager.hostPeerId : window.multiplayerManager.guestPeerId,
          roomCode: window.multiplayerManager.roomCode,
          name: profile.name || mySession?.name || 'Player',
          avatar: profile.avatar || 'boy_hoodie',
          level: typeof profile.level === 'number' ? profile.level : 0,
          badge: profile.accountType === 'guest' ? 'Guest Player' : 'Verified Player',
          verifiedHuman: true,
          isBot: false
        });
      }
    }

    const displayName = humanUser ? `${humanUser.name} (${cleanTarget})` : cleanTarget;
    return { ok: true, message: `Friend request sent to ${displayName}!` };
  }

  pullPendingInboxRequests() {
    const mySession = this.getSession();
    const myId = this.normalizePlayerId(mySession?.playerId || window.gameStorage?.getHumanPlayerId?.());
    if (!myId || !window.gameStorage) return;

    try {
      const inboxKey = `playsphere_human_inbox_${myId}`;
      const raw = localStorage.getItem(inboxKey);
      if (!raw) return;
      const items = JSON.parse(raw);
      localStorage.removeItem(inboxKey);
      if (!Array.isArray(items)) return;

      items.forEach(msg => {
        if (!msg || msg.isBot === true) return;
        this.handleIncomingPersonalSignal(msg);
      });
    } catch (e) {}
  }

  notifyRequestAccepted(acceptedFriend) {
    const mySession = this.getSession();
    const profile = window.gameStorage?.getProfile?.() || {};
    const myId = mySession?.playerId || window.gameStorage?.getHumanPlayerId?.();
    if (!acceptedFriend) return;

    if (acceptedFriend.playerId && /^(GV|GUEST)-/i.test(acceptedFriend.playerId)) {
      const payload = {
        type: 'HUMAN_FRIEND_ACCEPTED',
        targetPlayerId: String(acceptedFriend.playerId).trim().toUpperCase(),
        fromPlayerId: myId,
        fromName: profile.name || mySession?.name || 'Player',
        fromAvatar: profile.avatar || 'boy_hoodie',
        fromLevel: typeof profile.level === 'number' ? profile.level : 0,
        fromAccountType: profile.accountType || mySession?.accountType || 'human',
        verifiedHuman: true,
        isBot: false,
        timestamp: Date.now()
      };
      try {
        this.sendToPlayer(acceptedFriend.playerId, payload, true);
      } catch (e) {}
    }

    if (window.multiplayerManager && window.multiplayerManager.connected) {
      window.multiplayerManager.sendAction('FRIEND_ACCEPT_HUMAN', {
        id: `hfriend_${myId}`,
        playerId: myId,
        roomCode: window.multiplayerManager.roomCode,
        name: profile.name || mySession?.name || 'Player',
        avatar: profile.avatar || 'boy_hoodie',
        level: typeof profile.level === 'number' ? profile.level : 0,
        badge: profile.accountType === 'guest' ? 'Guest Player' : 'Verified Player',
        verifiedHuman: true,
        isBot: false
      });
    }
  }

  applyAuthenticatedProfile(session, isBrandNewUser = false) {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
      }
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    } catch (e) {}

    if (window.gameStorage) {
      window.gameStorage.switchPlayerScope?.(session.playerId);
      if (isBrandNewUser) {
        window.gameStorage.resetAllStats();
      }
      window.gameStorage.updateProfile({
        name: session.name,
        playerId: session.playerId,
        accountType: session.accountType,
        email: session.email || '',
        bio: session.accountType === 'guest'
          ? `Guest Challenger (${session.playerId}) 🎮`
          : (session.provider === 'google' && session.email
              ? `Google Gamer (${session.email}) 🎮`
              : 'Verified GameVerse Strategist 🎮')
      });
      this.registerInHumanDirectory({
        playerId: session.playerId,
        name: session.name,
        avatar: window.gameStorage.getProfile().avatar,
        accountType: session.accountType,
        level: window.gameStorage.getProfile().level
      });
      this.touchOnlinePresence();
      this.initPersonalCloudRelay(session.playerId);
      this.pullPendingInboxRequests();
    }

    if (window.app) {
      window.app.updateHomeScreen?.();
      window.app.updateProfileScreen?.();
      window.app.updateStatsScreen?.();
      window.app.updateLeaderboardScreen?.();
      window.app.updateFriendRequestsVisibility?.();
      window.app.refreshFriendModalUI?.();
      window.app.refreshNotificationsUI?.();
    }
  }

  completeAuthAndEnterApp(session, isBrandNewUser = false) {
    this.applyAuthenticatedProfile(session, isBrandNewUser);
    this.hideLoginOverlay();
    setTimeout(() => this.flushQueuedRequestBanners(), 420);
    window.soundEngine?.playSuccess?.();
    window.app?.showToast?.(
      session.accountType === 'guest'
        ? `🎮 Entered as ${session.name} (${session.playerId}) • Level ${window.gameStorage?.getProfile()?.level ?? 0}`
        : (session.provider === 'google' && session.email
            ? `👑 Signed in with Gmail (${session.email}) • ${session.playerId}`
            : `👑 Welcome, ${session.name}! (${session.playerId})`),
      'success'
    );
    if (typeof this.onAuthCompleteCallback === 'function') {
      const cb = this.onAuthCompleteCallback;
      this.onAuthCompleteCallback = null;
      cb(session);
    }
  }

  showLoginOverlay(onComplete) {
    this.onAuthCompleteCallback = typeof onComplete === 'function' ? onComplete : null;
    const overlay = document.getElementById('auth-screen-overlay');
    if (!overlay) {
      if (this.onAuthCompleteCallback) this.onAuthCompleteCallback(null);
      return;
    }
    this.setMode('login');
    this.refreshGuestPreviewTag();
    overlay.classList.remove('closing');
    overlay.classList.add('open');
  }

  hideLoginOverlay() {
    const overlay = document.getElementById('auth-screen-overlay');
    if (!overlay) return;
    overlay.classList.add('closing');
    setTimeout(() => {
      overlay.classList.remove('open', 'closing');
    }, 360);
  }

  logout() {
    try {
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(this.SESSION_KEY);
      localStorage.removeItem(this.SESSION_KEY);
    } catch (e) {}
    this.previewGuestId = this.generateGuestId();
    this.showLoginOverlay();
  }

  refreshGuestPreviewTag() {
    const tagEl = document.getElementById('auth-guest-id-preview');
    if (tagEl) tagEl.textContent = this.previewGuestId;
  }

  setError(msg) {
    const errEl = document.getElementById('auth-error-msg');
    if (errEl) errEl.textContent = msg || '';
  }

  setStatusSuccess(msg) {
    const el = document.getElementById('auth-success-msg');
    if (!el) return;
    if (msg) {
      el.textContent = msg;
      el.style.display = 'block';
    } else {
      el.textContent = '';
      el.style.display = 'none';
    }
  }

  setMode(mode) {
    this.mode = mode;
    this.setError('');
    this.setStatusSuccess('');
    const titleEl = document.getElementById('auth-card-title');
    const subEl = document.getElementById('auth-card-subtitle');
    const nameRow = document.getElementById('auth-signup-name-row');
    const passRow = document.getElementById('auth-password-row');
    const forgotRow = document.getElementById('auth-forgot-row');
    const submitText = document.getElementById('auth-submit-text');
    const footerSwitch = document.getElementById('auth-footer-switch-text');
    const switchBtn = document.getElementById('auth-btn-switch-mode');
    const identifierInput = document.getElementById('auth-identifier-input');

    if (mode === 'signup') {
      if (titleEl) titleEl.textContent = 'Create Account';
      if (subEl) subEl.textContent = 'Sign up with Email + 4-digit OTP (Level 0)';
      if (nameRow) nameRow.style.display = 'flex';
      if (passRow) passRow.style.display = 'flex';
      const passInput = document.getElementById('auth-password-input');
      if (passInput) passInput.placeholder = 'Password (min 8 chars)';
      if (forgotRow) forgotRow.style.display = 'flex';
      if (submitText) submitText.textContent = 'Send Email OTP';
      if (footerSwitch) footerSwitch.textContent = 'Already have an account?';
      if (switchBtn) switchBtn.textContent = 'Login';
      if (identifierInput) identifierInput.placeholder = 'Email Address (e.g. name@gmail.com)';
    } else if (mode === 'forgot') {
      if (titleEl) titleEl.textContent = 'Reset Password';
      if (subEl) subEl.textContent = 'Enter your registered email';
      if (nameRow) nameRow.style.display = 'none';
      if (passRow) passRow.style.display = 'flex';
      const passInput = document.getElementById('auth-password-input');
      if (passInput) passInput.placeholder = 'New Password (min 8 chars)';
      if (forgotRow) forgotRow.style.display = 'flex';
      if (submitText) submitText.textContent = 'Update Password';
      if (footerSwitch) footerSwitch.textContent = 'Remembered it?';
      if (switchBtn) switchBtn.textContent = 'Back to Login';
    } else {
      if (titleEl) titleEl.textContent = 'Welcome Back';
      if (subEl) subEl.textContent = 'Login to continue your journey';
      if (nameRow) nameRow.style.display = 'none';
      if (passRow) passRow.style.display = 'flex';
      const passInput = document.getElementById('auth-password-input');
      if (passInput) passInput.placeholder = 'Password';
      if (forgotRow) forgotRow.style.display = 'flex';
      if (submitText) submitText.textContent = 'Login';
      if (footerSwitch) footerSwitch.textContent = "Don't have an account?";
      if (switchBtn) switchBtn.textContent = 'Sign Up';
      if (identifierInput) identifierInput.placeholder = 'Email or Username';
    }
  }

  generateEmailOtpCode() {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return String(1000 + (arr[0] % 9000));
    }
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  getOtpDigitInputs() {
    return ['auth-otp-d1', 'auth-otp-d2', 'auth-otp-d3', 'auth-otp-d4']
      .map(id => document.getElementById(id))
      .filter(Boolean);
  }

  setOtpDeliveryStatus(state, text, fallbackCode = '') {
    const statusEl = document.getElementById('auth-otp-delivery-status');
    const pillEl = document.getElementById('auth-otp-inbox-pill');
    const previewEl = document.getElementById('auth-otp-preview-code');
    if (statusEl) {
      statusEl.className = `auth-otp-status ${state || 'sending'}`;
      statusEl.textContent = text || '';
    }
    if (pillEl) {
      if (fallbackCode) {
        pillEl.style.display = 'flex';
        if (previewEl) previewEl.textContent = fallbackCode;
      } else {
        pillEl.style.display = 'none';
        if (previewEl) previewEl.textContent = '----';
      }
    }
  }

  async dispatchEmailOtp(pendingData) {
    this.setOtpDeliveryStatus('sending', `⏳ Sending 4-digit OTP to ${pendingData.email}...`);
    const svc = window.emailOtpService;
    if (!svc) {
      const code = this.generateEmailOtpCode();
      this.pendingOtpSignup = {
        ...pendingData,
        otpHash: this.simpleHash(code),
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0
      };
      this.setOtpDeliveryStatus('fallback', 'Email module not loaded. Use Test OTP below:', code);
      return { ok: true, delivered: false, otpCode: code };
    }

    const res = await svc.sendOtpEmail({
      email: pendingData.email,
      name: pendingData.name,
      passwordHash: pendingData.passwordHash,
      provider: pendingData.provider || 'password',
      purpose: pendingData.purpose || 'signup'
    });

    if (res && res.ok) {
      if (res.delivered) {
        this.setOtpDeliveryStatus('sent', `✅ ${res.message}`, '');
      } else {
        this.setOtpDeliveryStatus('fallback', res.message || 'Use Test OTP below:', res.otpCode || '');
      }
    } else {
      this.setOtpDeliveryStatus('fallback', res?.error || 'Could not send OTP email.');
    }
    return res;
  }

  startEmailOtpVerification(pendingData) {
    this.pendingOtpSignup = {
      name: pendingData.name,
      email: pendingData.email,
      passwordHash: pendingData.passwordHash || '',
      provider: pendingData.provider || 'password',
      purpose: pendingData.purpose || 'signup'
    };

    const sheet = document.getElementById('auth-otp-sheet');
    const subEl = document.getElementById('auth-otp-subtitle');
    const errEl = document.getElementById('auth-otp-error');
    const cfgBox = document.getElementById('auth-otp-config-box');
    const verifyTextEl = document.getElementById('auth-otp-verify-text');

    if (subEl) subEl.textContent = `Enter the 4-digit OTP sent to ${pendingData.email}`;
    if (errEl) errEl.textContent = '';
    if (cfgBox) cfgBox.style.display = 'none';
    if (verifyTextEl) {
      verifyTextEl.textContent = pendingData.purpose === 'social_login'
        ? 'Verify & Sign In'
        : 'Verify & Register';
    }

    const inputs = this.getOtpDigitInputs();
    inputs.forEach(inp => {
      inp.value = '';
      inp.classList?.remove('filled');
    });

    if (sheet) {
      sheet.classList.add('open');
      sheet.setAttribute('aria-hidden', 'false');
    }

    this.startOtpResendCooldown(30);
    setTimeout(() => inputs[0]?.focus(), 80);
    return this.dispatchEmailOtp(this.pendingOtpSignup);
  }

  startOtpResendCooldown(seconds = 30) {
    if (this.otpResendTimer) {
      clearInterval(this.otpResendTimer);
      this.otpResendTimer = null;
    }
    const btn = document.getElementById('auth-otp-resend-btn');
    if (!btn) return;
    let left = seconds;
    btn.disabled = true;
    btn.textContent = `Resend OTP (${left}s)`;
    this.otpResendTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(this.otpResendTimer);
        this.otpResendTimer = null;
        btn.disabled = false;
        btn.textContent = 'Resend OTP';
      } else {
        btn.textContent = `Resend OTP (${left}s)`;
      }
    }, 1000);
  }

  resendEmailOtp() {
    if (!this.pendingOtpSignup) return;
    const errEl = document.getElementById('auth-otp-error');
    if (errEl) errEl.textContent = '';
    const inputs = this.getOtpDigitInputs();
    inputs.forEach(inp => {
      inp.value = '';
      inp.classList?.remove('filled');
    });
    inputs[0]?.focus();
    this.startOtpResendCooldown(30);
    return this.dispatchEmailOtp(this.pendingOtpSignup);
  }

  closeOtpSheet() {
    const sheet = document.getElementById('auth-otp-sheet');
    if (sheet) {
      sheet.classList.remove('open');
      sheet.setAttribute('aria-hidden', 'true');
    }
    if (this.otpResendTimer) {
      clearInterval(this.otpResendTimer);
      this.otpResendTimer = null;
    }
  }

  verifyEmailOtp() {
    const errEl = document.getElementById('auth-otp-error');
    if (errEl) errEl.textContent = '';

    const inputs = this.getOtpDigitInputs();
    const entered = inputs.map(i => (i.value || '').replace(/\D/g, '')).join('');

    let verifiedPayload = null;
    if (window.emailOtpService && window.emailOtpService.pendingOtp) {
      const check = window.emailOtpService.verifyOtpCode(entered);
      if (!check.ok) {
        if (errEl) errEl.textContent = check.error || 'Invalid 4-digit OTP.';
        return false;
      }
      verifiedPayload = check.data;
    } else {
      if (!this.pendingOtpSignup || !this.pendingOtpSignup.otpHash) {
        if (errEl) errEl.textContent = 'OTP session missing. Please submit Sign Up again.';
        return false;
      }
      if (!/^\d{4}$/.test(entered)) {
        if (errEl) errEl.textContent = 'Please fill all 4 numeric OTP digits.';
        return false;
      }
      if (Date.now() > this.pendingOtpSignup.expiresAt) {
        if (errEl) errEl.textContent = 'OTP expired. Click Resend OTP.';
        return false;
      }
      if (this.simpleHash(entered) !== this.pendingOtpSignup.otpHash) {
        if (errEl) errEl.textContent = 'Invalid 4-digit OTP. Please try again.';
        return false;
      }
      verifiedPayload = this.pendingOtpSignup;
    }

    const users = this.getUsers();
    const emailKey = verifiedPayload.email;
    const verifiedProvider = verifiedPayload.provider || 'password';
    const isSocialLogin = verifiedPayload.purpose === 'social_login';

    if (isSocialLogin) {
      let existing = users.find(u =>
        u && u.provider === verifiedProvider && (u.email === emailKey || u.username === emailKey)
      );
      let isNew = false;
      if (!existing) {
        existing = {
          playerId: this.generateHumanId(),
          name: verifiedPayload.name,
          username: emailKey,
          email: emailKey,
          emailVerified: true,
          provider: verifiedProvider,
          accountType: 'human',
          hasLoggedInBefore: true,
          createdAt: Date.now()
        };
        users.push(existing);
        isNew = true;
      } else {
        existing.emailVerified = true;
        if (verifiedPayload.name && verifiedPayload.name !== existing.name) {
          existing.name = verifiedPayload.name;
        }
        existing.hasLoggedInBefore = true;
      }
      this.saveUsers(users);
      this.pendingOtpSignup = null;
      this.closeOtpSheet();
      this.completeAuthAndEnterApp({
        authenticated: true,
        accountType: 'human',
        provider: verifiedProvider,
        playerId: existing.playerId,
        name: existing.name,
        username: existing.username,
        email: existing.email || emailKey,
        verifiedHuman: true,
        isBot: false,
        createdAt: existing.createdAt
      }, isNew);
      return true;
    }

    if (users.some(u => u && (u.email === emailKey || u.username === emailKey))) {
      this.closeOtpSheet();
      this.pendingOtpSignup = null;
      this.setMode('login');
      this.setError('Account already registered. Please Login.');
      return false;
    }

    const newUser = {
      playerId: this.generateHumanId(),
      name: verifiedPayload.name,
      username: emailKey,
      email: emailKey,
      passwordHash: verifiedPayload.passwordHash,
      emailVerified: true,
      provider: 'password',
      accountType: 'human',
      createdAt: Date.now()
    };
    users.push(newUser);
    this.saveUsers(users);

    const registeredEmail = newUser.email;
    this.pendingOtpSignup = null;
    this.closeOtpSheet();

    // Switch back to Login with registered email prefilled so user signs in with their same email & password
    this.setMode('login');
    const idInput = document.getElementById('auth-identifier-input');
    const passInput = document.getElementById('auth-password-input');
    if (idInput) idInput.value = registeredEmail;
    if (passInput) {
      passInput.value = '';
      passInput.focus();
    }
    this.setStatusSuccess(`✅ Email verified & registered! Login with ${registeredEmail} and your password.`);
    window.app?.showToast?.('✅ Email verified! Now Login with your email & password.', 'success');
    return true;
  }

  openProviderSheet(provider = 'google') {
    this.activeSocialProvider = provider;
    const sheet = document.getElementById('auth-provider-sheet');
    const logoEl = document.getElementById('auth-provider-logo');
    const titleEl = document.getElementById('auth-provider-title');
    const subEl = document.getElementById('auth-provider-subtitle');
    const emailInput = document.getElementById('auth-provider-email-input');
    const nameInput = document.getElementById('auth-provider-name-input');
    const submitText = document.getElementById('auth-provider-submit-text');
    const errEl = document.getElementById('auth-provider-error');
    const listEl = document.getElementById('auth-saved-accounts-list');

    if (!sheet) return;

    const providerMap = {
      google: {
        title: 'Sign in with Google',
        sub: 'Choose or enter your Gmail account to continue',
        placeholder: 'yourname@gmail.com',
        cta: 'Continue with Gmail',
        svg: `<svg width="24" height="24" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`
      },
      apple: {
        title: 'Sign in with Apple',
        sub: 'Enter your Apple ID email to continue',
        placeholder: 'name@icloud.com',
        cta: 'Continue with Apple',
        svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="#000000"><path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z"/></svg>`
      },
      facebook: {
        title: 'Sign in with Facebook',
        sub: 'Enter your Facebook email to continue',
        placeholder: 'email@example.com',
        cta: 'Continue with Facebook',
        svg: `<svg width="26" height="26" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#1877F2"/><path fill="#FFFFFF" d="M26.7 39V26.2h4.3l.64-4.98H26.7v-3.18c0-1.44.4-2.42 2.47-2.42h2.64v-4.46c-.46-.06-2.02-.2-3.85-.2-3.81 0-6.42 2.33-6.42 6.6v3.66H17.2v4.98h4.34V39h5.16z"/></svg>`
      }
    };
    const meta = providerMap[provider] || providerMap.google;

    if (logoEl) logoEl.innerHTML = meta.svg;
    if (titleEl) titleEl.textContent = meta.title;
    if (subEl) subEl.textContent = meta.sub;
    if (submitText) submitText.textContent = meta.cta;
    if (errEl) errEl.textContent = '';

    const mainIdentifier = (document.getElementById('auth-identifier-input')?.value || '').trim();
    if (emailInput) {
      emailInput.placeholder = meta.placeholder;
      emailInput.value = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mainIdentifier) ? mainIdentifier : '';
    }
    if (nameInput) nameInput.value = '';

    if (listEl) {
      listEl.innerHTML = '';
      const saved = this.getUsers().filter(u => u && u.provider === provider && u.email && u.emailVerified === true);
      saved.slice(0, 4).forEach(acc => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'auth-saved-acct-btn';

        const av = document.createElement('span');
        av.className = 'auth-saved-acct-avatar';
        av.textContent = String(acc.name || acc.email || 'U').charAt(0).toUpperCase();

        const info = document.createElement('span');
        info.className = 'auth-saved-acct-info';
        const st = document.createElement('strong');
        st.textContent = acc.name || acc.email;
        const sm = document.createElement('span');
        sm.textContent = acc.email;
        info.appendChild(st);
        info.appendChild(sm);

        btn.appendChild(av);
        btn.appendChild(info);
        btn.addEventListener('click', () => {
          this.closeProviderSheet();
          this.completeAuthAndEnterApp({
            authenticated: true,
            accountType: 'human',
            provider,
            playerId: acc.playerId,
            name: acc.name,
            username: acc.username,
            email: acc.email,
            verifiedHuman: true,
            isBot: false,
            createdAt: acc.createdAt
          }, false);
        });
        listEl.appendChild(btn);
      });
    }

    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    setTimeout(() => emailInput?.focus(), 80);
  }

  closeProviderSheet() {
    const sheet = document.getElementById('auth-provider-sheet');
    if (!sheet) return;
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
  }

  submitProviderSignIn() {
    const provider = this.activeSocialProvider || 'google';
    const emailEl = document.getElementById('auth-provider-email-input');
    const nameEl = document.getElementById('auth-provider-name-input');
    const errEl = document.getElementById('auth-provider-error');
    const rawEmail = (emailEl?.value || '').trim().toLowerCase();
    const rawName = (nameEl?.value || '').trim();

    if (errEl) errEl.textContent = '';

    const validation = window.emailOtpService
      ? window.emailOtpService.validateProviderEmail(rawEmail, rawName, provider)
      : {
          ok: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(rawEmail) &&
            (provider !== 'google' || /@(gmail|googlemail)\.com$/i.test(rawEmail)) &&
            !/\b(bot|cpu|ai_bot)\b/i.test(rawEmail) &&
            !/\b(bot|cpu|ai_bot)\b/i.test(rawName),
          email: rawEmail,
          error: provider === 'google'
            ? 'Please enter a valid @gmail.com address.'
            : 'Please enter a valid email address.'
        };

    if (!validation.ok) {
      if (errEl) errEl.textContent = validation.error;
      return;
    }

    const derived = rawEmail.split('@')[0].replace(/[._-]+/g, ' ').trim();
    const displayCandidate = rawName || (derived ? derived.replace(/\b\w/g, c => c.toUpperCase()) : 'Player');
    const cleanName = window.SecurityShield
      ? window.SecurityShield.sanitizeName(displayCandidate, 'Player', 25)
      : displayCandidate.slice(0, 25);

    this.closeProviderSheet();
    return this.startEmailOtpVerification({
      name: cleanName,
      email: validation.email || rawEmail,
      passwordHash: '',
      provider,
      purpose: 'social_login'
    });
  }

  bindEvents() {
    const form = document.getElementById('auth-login-form');
    const togglePassBtn = document.getElementById('auth-toggle-password');
    const passInput = document.getElementById('auth-password-input');
    const switchBtn = document.getElementById('auth-btn-switch-mode');
    const forgotBtn = document.getElementById('auth-btn-forgot');
    const guestBtn = document.getElementById('auth-btn-guest');
    const shuffleGuestBtn = document.getElementById('auth-btn-shuffle-guest');
    const socialBtns = document.querySelectorAll('.auth-social-btn[data-auth-provider]');

    if (togglePassBtn && passInput) {
      togglePassBtn.addEventListener('click', () => {
        const isPass = passInput.type === 'password';
        passInput.type = isPass ? 'text' : 'password';
        const icon = togglePassBtn.querySelector('i');
        if (icon) {
          icon.className = isPass ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
        }
      });
    }

    if (switchBtn) {
      switchBtn.addEventListener('click', () => {
        window.soundEngine?.playClick?.();
        this.setMode(this.mode === 'signup' ? 'login' : (this.mode === 'forgot' ? 'login' : 'signup'));
      });
    }

    if (forgotBtn) {
      forgotBtn.addEventListener('click', () => {
        window.soundEngine?.playClick?.();
        this.setMode(this.mode === 'forgot' ? 'login' : 'forgot');
      });
    }

    if (shuffleGuestBtn) {
      shuffleGuestBtn.addEventListener('click', () => {
        window.soundEngine?.playClick?.();
        this.previewGuestId = this.generateGuestId();
        this.refreshGuestPreviewTag();
      });
    }

    if (guestBtn) {
      guestBtn.addEventListener('click', () => {
        const guestId = this.previewGuestId || this.generateGuestId();
        const guestName = guestId.replace('-', '_');
        const session = {
          authenticated: true,
          accountType: 'guest',
          provider: 'guest',
          playerId: guestId,
          name: guestName,
          username: guestId.toLowerCase(),
          verifiedHuman: true,
          isBot: false,
          createdAt: Date.now()
        };
        this.completeAuthAndEnterApp(session, true);
      });
    }

    socialBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        window.soundEngine?.playClick?.();
        const provider = btn.getAttribute('data-auth-provider') || 'google';
        this.openProviderSheet(provider);
      });
    });

    const providerSheet = document.getElementById('auth-provider-sheet');
    const providerClose = document.getElementById('auth-provider-close');
    const providerForm = document.getElementById('auth-provider-form');
    if (providerClose) {
      providerClose.addEventListener('click', () => this.closeProviderSheet());
    }
    if (providerSheet) {
      providerSheet.addEventListener('click', (e) => {
        if (e.target === providerSheet) this.closeProviderSheet();
      });
    }
    if (providerForm) {
      providerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.submitProviderSignIn();
      });
    }

    const otpSheet = document.getElementById('auth-otp-sheet');
    const otpClose = document.getElementById('auth-otp-close');
    const otpForm = document.getElementById('auth-otp-form');
    const otpResend = document.getElementById('auth-otp-resend-btn');
    const otpCfgToggle = document.getElementById('auth-otp-config-toggle');
    const otpCfgBox = document.getElementById('auth-otp-config-box');
    const otpEjSaveBtn = document.getElementById('auth-ej-save-btn');
    if (otpClose) {
      otpClose.addEventListener('click', () => this.closeOtpSheet());
    }
    if (otpSheet) {
      otpSheet.addEventListener('click', (e) => {
        if (e.target === otpSheet) this.closeOtpSheet();
      });
    }
    if (otpResend) {
      otpResend.addEventListener('click', () => {
        if (!otpResend.disabled) this.resendEmailOtp();
      });
    }
    if (otpCfgToggle && otpCfgBox) {
      otpCfgToggle.addEventListener('click', () => {
        const open = otpCfgBox.style.display === 'flex';
        otpCfgBox.style.display = open ? 'none' : 'flex';
        if (!open && window.emailOtpService?.config?.emailjs) {
          const ej = window.emailOtpService.config.emailjs;
          const sEl = document.getElementById('auth-ej-service');
          const tEl = document.getElementById('auth-ej-template');
          const pEl = document.getElementById('auth-ej-pubkey');
          if (sEl && ej.serviceId) sEl.value = ej.serviceId;
          if (tEl && ej.templateId) tEl.value = ej.templateId;
          if (pEl && ej.publicKey) pEl.value = ej.publicKey;
        }
      });
    }
    if (otpEjSaveBtn) {
      otpEjSaveBtn.addEventListener('click', () => {
        const serviceId = document.getElementById('auth-ej-service')?.value?.trim() || '';
        const templateId = document.getElementById('auth-ej-template')?.value?.trim() || '';
        const publicKey = document.getElementById('auth-ej-pubkey')?.value?.trim() || '';
        window.emailOtpService?.saveEmailJsConfig({ serviceId, templateId, publicKey });
        if (otpCfgBox) otpCfgBox.style.display = 'none';
        this.resendEmailOtp();
      });
    }
    if (otpForm) {
      otpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.verifyEmailOtp();
      });
    }

    const otpDigits = this.getOtpDigitInputs();
    otpDigits.forEach((inp, idx) => {
      inp.addEventListener('input', (e) => {
        const clean = String(e.target.value || '').replace(/\D/g, '');
        if (clean.length > 1) {
          clean.slice(0, 4).split('').forEach((ch, off) => {
            if (otpDigits[idx + off]) {
              otpDigits[idx + off].value = ch;
              otpDigits[idx + off].classList.add('filled');
            }
          });
          const nextFocus = otpDigits[Math.min(idx + clean.length, otpDigits.length - 1)];
          nextFocus?.focus();
          return;
        }
        e.target.value = clean;
        e.target.classList.toggle('filled', Boolean(clean));
        if (clean && idx < otpDigits.length - 1) {
          otpDigits[idx + 1].focus();
        }
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !inp.value && idx > 0) {
          otpDigits[idx - 1].value = '';
          otpDigits[idx - 1].classList.remove('filled');
          otpDigits[idx - 1].focus();
        }
      });
      inp.addEventListener('paste', (e) => {
        const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 4);
        if (!pasted) return;
        e.preventDefault();
        pasted.split('').forEach((ch, i) => {
          if (otpDigits[i]) {
            otpDigits[i].value = ch;
            otpDigits[i].classList.add('filled');
          }
        });
        otpDigits[Math.min(pasted.length, otpDigits.length - 1)]?.focus();
      });
    });

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.setError('');
        this.setStatusSuccess('');
        const identifier = (document.getElementById('auth-identifier-input')?.value || '').trim();
        const password = document.getElementById('auth-password-input')?.value || '';
        const displayNameInput = (document.getElementById('auth-name-input')?.value || '').trim();

        if (!identifier || identifier.length < 2) {
          this.setError(this.mode === 'signup' ? 'Please enter your Email address.' : 'Please enter your registered Email.');
          return;
        }
        if (/\b(bot|cpu|ai_bot)\b/i.test(identifier)) {
          this.setError('Bot accounts are not allowed. Enter a real player account.');
          return;
        }
        if (!password || password.length < 8) {
          this.setError('Password must be at least 8 characters (mandatory).');
          return;
        }

        const users = this.getUsers();
        const normKey = identifier.toLowerCase();

        if (this.mode === 'signup') {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normKey)) {
            this.setError('Please enter a valid Email address for OTP verification.');
            return;
          }
          if (users.some(u => u && (u.username === normKey || u.email === normKey))) {
            this.setError('Account already registered! Please Login instead.');
            return;
          }
          const cleanName = window.SecurityShield
            ? window.SecurityShield.sanitizeName(displayNameInput || identifier.split('@')[0], 'Player', 25)
            : (displayNameInput || identifier.split('@')[0]).slice(0, 25);

          this.startEmailOtpVerification({
            name: cleanName,
            email: normKey,
            passwordHash: this.simpleHash(password)
          });
          return;
        }

        if (this.mode === 'forgot') {
          const user = users.find(u => u && (u.username === normKey || u.email === normKey));
          if (!user) {
            this.setError('No registered account found for that Email.');
            return;
          }
          user.passwordHash = this.simpleHash(password);
          this.saveUsers(users);
          this.setMode('login');
          this.setStatusSuccess('🔐 Password updated! Login with your email and new password.');
          window.app?.showToast?.('🔐 Password updated! You can now log in.', 'success');
          return;
        }

        // Strict Login Mode: Account MUST be registered first via Sign Up + OTP verification
        const existingUser = users.find(u => u && (u.username === normKey || u.email === normKey));
        if (!existingUser) {
          this.setError('Not registered! Please Sign Up with Email & OTP first.');
          return;
        }
        if (existingUser.provider === 'password' && existingUser.emailVerified === false) {
          this.setError('Email not verified. Please complete Sign Up OTP verification.');
          return;
        }
        if (existingUser.passwordHash && existingUser.passwordHash !== this.simpleHash(password)) {
          this.setError('Incorrect password. Enter the password you registered with.');
          return;
        }

        const isFirstLogin = !existingUser.hasLoggedInBefore;
        if (isFirstLogin) {
          existingUser.hasLoggedInBefore = true;
          this.saveUsers(users);
        }

        this.completeAuthAndEnterApp({
          authenticated: true,
          accountType: 'human',
          provider: existingUser.provider || 'password',
          playerId: existingUser.playerId,
          name: existingUser.name,
          username: existingUser.username,
          email: existingUser.email || existingUser.username,
          verifiedHuman: true,
          isBot: false,
          createdAt: existingUser.createdAt
        }, isFirstLogin);
      });
    }
  }
}

window.authManager = new AuthManager();
document.addEventListener('DOMContentLoaded', () => {
  window.authManager.bindEvents();
  window.authManager.refreshGuestPreviewTag();
});
