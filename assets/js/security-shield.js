/**
 * ============================================================================
 * GameVerse (PlaySphere) — Anti-Hacker & Anti-Cheat Security Shield (v1.0)
 * ============================================================================
 * Standalone defensive security layer protecting against:
 *  1. Cross-Site Scripting (XSS) & HTML/Attribute Injection
 *  2. Prototype Pollution (__proto__, constructor, prototype)
 *  3. Clickjacking & Unauthorized Frame Embedding
 *  4. LocalStorage Tampering & Economy/Stat Manipulation (Integrity Checksum)
 *  5. Multiplayer Packet Spoofing, Oversized Payloads & Flood/DDoS Attacks
 *  6. Game Move Forgery & Out-of-Bounds Cheat Packets (Ludo, Chess, TTT)
 *  7. Unsafe URL Parameters & Malicious Image Data-URLs (SVG/JS payloads)
 *  8. Runtime DOM Script/Event Injection (MutationObserver Watchdog)
 *  9. Self-XSS Console Warnings & Drag-Drop Script Hijacking
 */
(function (global) {
  'use strict';

  const SHIELD_SALT = 'GV_SHIELD_2026_9f3a7c2e_SECURE';
  const STORAGE_SIG_KEY = 'aura_game_hub_sec_sig_v1';
  const MAX_PACKET_BYTES = 24576; // 24 KB max incoming multiplayer message
  const MAX_OBJECT_DEPTH = 8;
  const MAX_CUSTOM_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

  // Strict Multiplayer Action Whitelist
  const ALLOWED_ACTIONS = new Set([
    'PING',
    'HOST_PING',
    'PLAYER_JOINED',
    'HOST_ACK',
    'START_ONLINE_MATCH',
    'PLAYER_LEFT',
    'PLAYER_QUIT_MATCH',
    'REMATCH_REQUEST',
    'REMATCH_ACCEPTED',
    'START_REMATCH',
    'REMATCH_DECLINED',
    'CHAT_MESSAGE',
    'CHAT_REACTION',
    'VOICE_STATE',
    'LUDO_DICE_ROLLED',
    'LUDO_TOKEN_MOVED',
    'LUDO_TOKEN_KILLED',
    'LUDO_PASS_TURN',
    'LUDO_RESTART',
    'CHESS_MOVE',
    'CHESS_RESIGN',
    'CHESS_RESTART',
    'TTT_MOVE',
    'TTT_RESTART',
    'TTT_NEW_GAME',
    'FRIEND_REQUEST_HUMAN',
    'FRIEND_ACCEPT_HUMAN'
  ]);

  // Trusted external hosts for scripts / assets
  const TRUSTED_SCRIPT_ORIGINS = [
    'unpkg.com',
    'cdn.jsdelivr.net',
    'cdnjs.cloudflare.com',
    'fonts.googleapis.com'
  ];

  // Dangerous keys for prototype pollution
  const POISON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  // Sliding-window rate limit buckets
  const rateBuckets = new Map();
  const securityEvents = [];

  function logThreat(category, detail) {
    const entry = {
      ts: Date.now(),
      category: String(category || 'SECURITY'),
      detail: String(detail || '').slice(0, 160)
    };
    securityEvents.push(entry);
    if (securityEvents.length > 50) securityEvents.shift();
    if (global.console && typeof global.console.warn === 'function') {
      console.warn(`[SecurityShield:${entry.category}] ${entry.detail}`);
    }
  }

  // =========================================================================
  // 1. Clickjacking / Frame-Busting Defense
  // =========================================================================
  function enforceAntiClickjacking() {
    try {
      if (global.self !== global.top) {
        let sameOrigin = false;
        try {
          sameOrigin = global.top.location.host === global.self.location.host;
        } catch (e) {
          sameOrigin = false;
        }
        if (!sameOrigin) {
          logThreat('CLICKJACKING', 'Blocked unauthorized cross-origin iframe embedding.');
          try {
            global.top.location.replace(global.self.location.href);
          } catch (navErr) {
            // If sandboxed iframe blocks top navigation, lock interactive body
            document.addEventListener('DOMContentLoaded', () => {
              document.body.innerHTML =
                '<div style="padding:32px;text-align:center;font-family:sans-serif;color:#fff;background:#0f172a;height:100vh;">' +
                '<h2>🛡️ Security Protection Active</h2>' +
                '<p>PlaySphere cannot run inside an untrusted embedded frame. Please open it directly.</p>' +
                '</div>';
            });
          }
        }
      }
    } catch (e) {}
  }

  // =========================================================================
  // 2. XSS & HTML/Attribute Injection Sanitizers
  // =========================================================================
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/`/g, '&#96;');
  }

  function stripControlAndBidi(str) {
    if (typeof str !== 'string') return '';
    // Strip ASCII control chars (except \n and \t) and Unicode BiDi override exploits (U+202A..U+202E, U+2066..U+2069)
    return str.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '');
  }

  function sanitizeText(value, maxLen = 180) {
    if (value === null || value === undefined) return '';
    let s = stripControlAndBidi(String(value));
    // Neutralize script/dangerous protocol sequences
    s = s
      .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
      .replace(/<\/?[^>]+(>|$)/g, '')
      .replace(/(?:javascript|vbscript|data\s*:\s*text\/html)\s*:/gi, '')
      .trim();
    if (s.length > maxLen) {
      s = s.slice(0, maxLen);
    }
    return s;
  }

  function sanitizeName(name, fallback = 'Player', maxLen = 24) {
    let clean = sanitizeText(name, maxLen);
    if (
      !clean ||
      clean.startsWith('data:') ||
      /^[A-Za-z0-9+/=]{20,}$/.test(clean) ||
      /^[A-Fa-f0-9]{20,}$/.test(clean)
    ) {
      return fallback;
    }
    return clean;
  }

  function sanitizeEmoji(val, fallback = '🔥') {
    if (typeof val !== 'string') return fallback;
    const cleaned = stripControlAndBidi(val).replace(/[<>'"`&\\]/g, '').trim();
    if (!cleaned || cleaned.length > 24) return fallback;
    // Allow pictographic emojis, variation selectors, ZWJ, or short symbol tokens
    if (/^(\p{Extended_Pictographic}|\u200d|\uFE0F|\u20E3|\s|❤️|❤|⭐|⚡|✨|🎲|♟️|❌|⭕)+$/u.test(cleaned)) {
      return cleaned;
    }
    return fallback;
  }

  function sanitizeRoomCode(code) {
    if (typeof code !== 'string') return '';
    const cleaned = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length < 3 || cleaned.length > 16) return '';
    return cleaned;
  }

  function sanitizeImageSrc(src) {
    if (typeof src !== 'string') return null;
    const trimmed = src.trim();
    if (!trimmed || trimmed.length > MAX_CUSTOM_IMAGE_BYTES) return null;

    // Strictly forbid SVG data URLs (can execute JS) and javascript:/vbscript:
    if (/^(javascript|vbscript):/i.test(trimmed)) {
      logThreat('XSS_URI', 'Blocked dangerous URI protocol in image source.');
      return null;
    }
    if (/^data:image\/svg/i.test(trimmed)) {
      logThreat('XSS_SVG', 'Blocked SVG data URL upload/avatar.');
      return null;
    }
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
      return trimmed;
    }
    if (trimmed.startsWith('blob:') || trimmed.startsWith('assets/')) {
      return trimmed.replace(/["'<>]/g, '');
    }
    if (/^https:\/\/[^\s"'<>]+$/i.test(trimmed)) {
      return trimmed;
    }
    return null;
  }

  // =========================================================================
  // 3. Prototype Pollution & Safe JSON Parser
  // =========================================================================
  function stripPrototypePollution(obj, depth = 0) {
    if (depth > MAX_OBJECT_DEPTH || obj === null || typeof obj !== 'object') {
      return obj;
    }
    if (Array.isArray(obj)) {
      return obj.slice(0, 200).map((item) => stripPrototypePollution(item, depth + 1));
    }
    const clean = {};
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (POISON_KEYS.has(k)) {
        logThreat('PROTO_POLLUTION', `Stripped forbidden key "${k}" from object.`);
        continue;
      }
      clean[k] = stripPrototypePollution(obj[k], depth + 1);
    }
    return clean;
  }

  function safeJsonParse(raw, fallback = null) {
    if (typeof raw !== 'string' || !raw.trim()) return fallback;
    if (raw.length > 512000) {
      logThreat('OVERSIZE_JSON', 'Blocked oversized JSON parse attempt.');
      return fallback;
    }
    try {
      const parsed = JSON.parse(raw, (key, value) => {
        if (POISON_KEYS.has(key)) {
          logThreat('PROTO_POLLUTION', `Blocked "${key}" inside JSON payload.`);
          return undefined;
        }
        return value;
      });
      return stripPrototypePollution(parsed);
    } catch (e) {
      return fallback;
    }
  }

  // =========================================================================
  // 4. LocalStorage Anti-Tamper Integrity Signer & Schema Enforcer
  // =========================================================================
  function computeHash(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x1000193;
    const input = SHIELD_SALT + '|' + str;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 = (Math.imul(h2, 33) ^ ch) >>> 0;
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0'));
  }

  function clampNumber(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.floor(n)));
  }

  function enforceStorageSchema(data) {
    if (!data || typeof data !== 'object') return null;
    const clean = stripPrototypePollution(data);

    if (clean.profile && typeof clean.profile === 'object') {
      clean.profile.name = sanitizeName(clean.profile.name, 'Player', 25);
      clean.profile.bio = sanitizeText(clean.profile.bio || '', 120);
      clean.profile.level = clampNumber(clean.profile.level, 0, 999999, 0);
      clean.profile.xp = clampNumber(clean.profile.xp, 0, 99999999, 0);
      clean.profile.coins = clampNumber(clean.profile.coins, 0, 99999999, 0);
      clean.profile.gems = clampNumber(clean.profile.gems, 0, 9999999, 0);
      clean.profile.streak = clampNumber(clean.profile.streak, 0, 9999, 0);
      clean.profile.maxStreak = clampNumber(clean.profile.maxStreak, 0, 9999, 0);
      if (clean.profile.customPhoto) {
        clean.profile.customPhoto = sanitizeImageSrc(clean.profile.customPhoto);
      }
    }

    if (clean.stats && typeof clean.stats === 'object') {
      ['ludo', 'tictactoe', 'chess'].forEach((g) => {
        if (clean.stats[g] && typeof clean.stats[g] === 'object') {
          clean.stats[g].played = clampNumber(clean.stats[g].played, 0, 999999, 0);
          clean.stats[g].won = clampNumber(clean.stats[g].won, 0, 999999, 0);
          clean.stats[g].lost = clampNumber(clean.stats[g].lost, 0, 999999, 0);
          if (typeof clean.stats[g].draw !== 'undefined') {
            clean.stats[g].draw = clampNumber(clean.stats[g].draw, 0, 999999, 0);
          }
        }
      });
    }

    const BLOCKED_BOT_OR_FAKE_NAMES = new Set([
      'bot', 'ai', 'cpu', 'computer', 'ai bot', 'chess bot', 'ludo bot',
      'zoya master', 'rahat pro gamer', 'alex vance', 'elena rostova',
      'shadowbyte', 'kira knight', 'nova phoenix'
    ]);

    function isValidHumanFriendEntry(entry) {
      if (!entry || typeof entry !== 'object') return false;
      if (entry.isBot === true || entry.source === 'bot' || entry.source === 'seeded') {
        return false;
      }
      if (entry.verifiedHuman !== true) return false;
      const idStr = String(entry.id || '').trim().toLowerCase();
      if (idStr === 'freq_1' || idStr === 'freq_2' || idStr.startsWith('bot_')) {
        return false;
      }
      const rawName = sanitizeName(entry.name, '', 25);
      const nameLower = rawName.toLowerCase();
      if (!rawName || BLOCKED_BOT_OR_FAKE_NAMES.has(nameLower) || /\b(bot|cpu|ai)\b/i.test(nameLower)) {
        return false;
      }
      return true;
    }

    if (Array.isArray(clean.acceptedFriends)) {
      clean.acceptedFriends = clean.acceptedFriends
        .slice(0, 100)
        .filter(isValidHumanFriendEntry)
        .map((f) => {
          f.name = sanitizeName(f.name, 'Friend', 25);
          return f;
        });
    } else {
      clean.acceptedFriends = [];
    }

    if (Array.isArray(clean.friendRequests)) {
      clean.friendRequests = clean.friendRequests
        .slice(0, 100)
        .filter(isValidHumanFriendEntry)
        .map((f) => {
          f.name = sanitizeName(f.name, 'Player', 25);
          return f;
        });
    } else {
      clean.friendRequests = [];
    }

    return clean;
  }

  function signStorageData(data) {
    try {
      const sanitized = enforceStorageSchema(data);
      const serialized = JSON.stringify(sanitized);
      const sig = computeHash(serialized);
      localStorage.setItem(STORAGE_SIG_KEY, sig);
      return sanitized;
    } catch (e) {
      return data;
    }
  }

  function verifyStorageData(rawJson, parsedData) {
    try {
      const expectedSig = localStorage.getItem(STORAGE_SIG_KEY);
      if (!expectedSig) {
        // First-time baseline signature on existing clean data
        const sanitized = enforceStorageSchema(parsedData);
        signStorageData(sanitized);
        return { valid: true, data: sanitized };
      }
      const actualSig = computeHash(rawJson);
      if (actualSig !== expectedSig) {
        logThreat('STORAGE_TAMPER', 'Detected direct localStorage modification; enforcing schema bounds.');
        const repaired = enforceStorageSchema(parsedData);
        return { valid: false, data: repaired, tampered: true };
      }
      return { valid: true, data: enforceStorageSchema(parsedData) };
    } catch (e) {
      return { valid: true, data: enforceStorageSchema(parsedData) };
    }
  }

  // =========================================================================
  // 5. Rate Limiter & Multiplayer Anti-Cheat Packet Firewall
  // =========================================================================
  function checkRateLimit(bucketKey, maxCount, windowMs) {
    const now = Date.now();
    let timestamps = rateBuckets.get(bucketKey);
    if (!timestamps) {
      timestamps = [];
      rateBuckets.set(bucketKey, timestamps);
    }
    while (timestamps.length > 0 && now - timestamps[0] > windowMs) {
      timestamps.shift();
    }
    if (timestamps.length >= maxCount) {
      return false;
    }
    timestamps.push(now);
    return true;
  }

  function isValidBoardIndex(val, min, max) {
    return Number.isInteger(val) && val >= min && val <= max;
  }

  function validateIncomingPacket(rawData, expectedRoomCode, localPlayerSlot) {
    if (!rawData || typeof rawData !== 'object') {
      return { allowed: false, reason: 'invalid_object' };
    }

    // Size verification
    try {
      const size = JSON.stringify(rawData).length;
      if (size > MAX_PACKET_BYTES) {
        logThreat('PACKET_FLOOD', `Dropped oversized packet (${size} bytes).`);
        return { allowed: false, reason: 'oversized_packet' };
      }
    } catch (e) {
      return { allowed: false, reason: 'unserializable' };
    }

    // Strip prototype pollution recursively
    const data = stripPrototypePollution(rawData);

    // Verify action whitelist
    const action = typeof data.action === 'string' ? data.action : (typeof data.type === 'string' ? data.type : '');
    if (!action || !ALLOWED_ACTIONS.has(action)) {
      logThreat('UNKNOWN_ACTION', `Blocked unrecognized packet action: "${String(action).slice(0, 32)}"`);
      return { allowed: false, reason: 'disallowed_action' };
    }

    // Room verification
    const cleanRoom = sanitizeRoomCode(String(data.roomCode || data.code || data.payload?.roomCode || ''));
    const cleanExpected = sanitizeRoomCode(String(expectedRoomCode || ''));
    if (!cleanRoom || !cleanExpected || cleanRoom !== cleanExpected) {
      return { allowed: false, reason: 'room_mismatch' };
    }

    // Prevent self-echo spoofing
    if (data.senderSlot && localPlayerSlot && data.senderSlot === localPlayerSlot) {
      return { allowed: false, reason: 'self_echo' };
    }

    // Anti-Flood Rate Limiting (Skip PING/HOST_PING from strict burst lock)
    if (action !== 'PING' && action !== 'HOST_PING') {
      if (!checkRateLimit(`global_${cleanRoom}`, 45, 3000)) {
        logThreat('RATE_LIMIT', 'Blocked multiplayer flood burst.');
        return { allowed: false, reason: 'rate_limit_global' };
      }
    }

    const hasPayloadObj = Boolean(data.payload && typeof data.payload === 'object');
    const payload = hasPayloadObj ? data.payload : {};

    // Action-Specific Anti-Cheat & Sanitization
    if (action === 'CHAT_MESSAGE') {
      if (!checkRateLimit(`chat_${cleanRoom}`, 10, 4000)) {
        return { allowed: false, reason: 'rate_limit_chat' };
      }
      if (typeof payload.text !== 'string') return { allowed: false, reason: 'invalid_chat' };
      payload.text = sanitizeText(payload.text, 180);
      if (!payload.text) return { allowed: false, reason: 'empty_chat' };
      payload.sender = sanitizeName(payload.sender, 'Opponent', 25);
      payload.time = sanitizeText(payload.time || '', 16);
    }

    if (action === 'CHAT_REACTION') {
      if (!checkRateLimit(`react_${cleanRoom}`, 10, 3500)) {
        return { allowed: false, reason: 'rate_limit_reaction' };
      }
      payload.emoji = sanitizeEmoji(payload.emoji, '🔥');
      payload.sender = sanitizeName(payload.sender, 'Opponent', 25);
    }

    if (action === 'PLAYER_JOINED' || action === 'HOST_ACK' || action === 'START_ONLINE_MATCH') {
      if (payload.hostName) payload.hostName = sanitizeName(payload.hostName, 'Host', 25);
      if (payload.guestName) payload.guestName = sanitizeName(payload.guestName, 'Guest', 25);
      if (data.hostName) data.hostName = sanitizeName(data.hostName, 'Host', 25);
      if (data.guestName) data.guestName = sanitizeName(data.guestName, 'Guest', 25);
    }

    if (action === 'TTT_MOVE') {
      if (!isValidBoardIndex(payload.index, 0, 8)) {
        logThreat('CHEAT_ATTEMPT', `Invalid TTT_MOVE index: ${payload.index}`);
        return { allowed: false, reason: 'invalid_ttt_move' };
      }
    }

    if (action === 'CHESS_MOVE' && payload.move) {
      const m = payload.move;
      if (
        !isValidBoardIndex(m.fromR, 0, 7) ||
        !isValidBoardIndex(m.fromC, 0, 7) ||
        !isValidBoardIndex(m.toR, 0, 7) ||
        !isValidBoardIndex(m.toC, 0, 7)
      ) {
        logThreat('CHEAT_ATTEMPT', 'Invalid CHESS_MOVE coordinates detected.');
        return { allowed: false, reason: 'invalid_chess_move' };
      }
    }

    if (action === 'LUDO_DICE_ROLLED') {
      const diceVal = payload.diceValue ?? payload.dice ?? payload.value;
      if (!isValidBoardIndex(diceVal, 1, 6)) {
        logThreat('CHEAT_ATTEMPT', `Forged Ludo dice value blocked: ${diceVal}`);
        return { allowed: false, reason: 'invalid_ludo_dice' };
      }
    }

    if (action === 'LUDO_TOKEN_MOVED') {
      const idx = payload.tokenId ?? payload.tokenIndex ?? payload.tokenIdx;
      if (typeof idx !== 'undefined' && !isValidBoardIndex(idx, 0, 3)) {
        logThreat('CHEAT_ATTEMPT', `Invalid Ludo token index blocked: ${idx}`);
        return { allowed: false, reason: 'invalid_ludo_token' };
      }
    }

    if (action === 'FRIEND_REQUEST_HUMAN' || action === 'FRIEND_ACCEPT_HUMAN') {
      if (payload.isBot === true || payload.source === 'bot') {
        logThreat('BOT_FRIEND_BLOCKED', 'Blocked bot friend request packet.');
        return { allowed: false, reason: 'bot_friend_blocked' };
      }
      const oppName = String(payload.name || payload.senderName || '');
      if (/\b(bot|cpu|ai)\b/i.test(oppName)) {
        logThreat('BOT_FRIEND_BLOCKED', 'Blocked bot-named friend request packet.');
        return { allowed: false, reason: 'bot_friend_blocked' };
      }
      if (payload.name) payload.name = sanitizeName(payload.name, 'Player', 25);
      if (payload.senderName) payload.senderName = sanitizeName(payload.senderName, 'Player', 25);
      if (payload.playerId) payload.playerId = sanitizeText(String(payload.playerId), 24).toUpperCase();
    }

    if (hasPayloadObj) {
      data.payload = payload;
    }
    return { allowed: true, data };
  }

  // =========================================================================
  // 6. URL Parameter Sanitization
  // =========================================================================
  function getSafeUrlParams() {
    const params = new URLSearchParams(global.location.search);
    const rawRoom = params.get('room');
    const rawGame = params.get('game') || 'ludo';
    const rawHost = params.get('host') || 'Friend';
    const rawFormat = params.get('format') || 'single';
    const rawPlayers = parseInt(params.get('players') || '2', 10);

    const allowedGames = new Set(['ludo', 'tictactoe', 'chess']);
    const game = allowedGames.has(rawGame.toLowerCase()) ? rawGame.toLowerCase() : 'ludo';
    const room = rawRoom ? sanitizeRoomCode(rawRoom) : '';
    const host = sanitizeName(rawHost, 'Friend', 24);
    const format = rawFormat === 'double' ? 'double' : 'single';
    const players = Number.isInteger(rawPlayers) && (rawPlayers === 2 || rawPlayers === 3 || rawPlayers === 4) ? rawPlayers : 2;

    return { room, game, host, format, players };
  }

  // =========================================================================
  // 7. Runtime DOM Script & Event Handler Watchdog (MutationObserver)
  // =========================================================================
  function isTrustedScriptSrc(src) {
    if (!src) return false;
    if (src.startsWith('assets/') || src.startsWith('./assets/') || src.startsWith('/assets/')) return true;
    try {
      const u = new URL(src, global.location.href);
      if (u.origin === global.location.origin) return true;
      return TRUSTED_SCRIPT_ORIGINS.some((host) => u.hostname === host || u.hostname.endsWith('.' + host));
    } catch (e) {
      return false;
    }
  }

  function scrubElementAttributes(el) {
    if (!el || el.nodeType !== 1) return;
    const attrs = el.attributes;
    if (!attrs) return;
    for (let i = attrs.length - 1; i >= 0; i--) {
      const attrName = attrs[i].name.toLowerCase();
      const attrVal = attrs[i].value || '';
      // Remove dynamically injected inline on* handlers in chat/user areas
      if (attrName.startsWith('on') && el.closest('#chat-messages-container, #game-chat-toast-container, #ludo-players-pods, .gv-meta-card')) {
        logThreat('DOM_XSS', `Stripped injected "${attrName}" attribute from <${el.tagName.toLowerCase()}>.`);
        el.removeAttribute(attrs[i].name);
      }
      if ((attrName === 'href' || attrName === 'src') && /^\s*(javascript|vbscript|data\s*:\s*text\/html):/i.test(attrVal)) {
        logThreat('DOM_XSS', `Blocked dangerous ${attrName}="${attrVal.slice(0, 40)}".`);
        el.removeAttribute(attrs[i].name);
      }
    }
  }

  function startDomWatchdog() {
    if (typeof MutationObserver === 'undefined') return;
    const target = document.documentElement || document.body;
    if (!target) return;

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'childList') {
          m.addedNodes.forEach((node) => {
            if (node.nodeType !== 1) return;
            const tag = node.tagName ? node.tagName.toUpperCase() : '';
            if (tag === 'SCRIPT') {
              const src = node.getAttribute('src');
              if (!src || !isTrustedScriptSrc(src)) {
                logThreat('SCRIPT_INJECT', `Blocked unauthorized <script> injection (${src || 'inline'}).`);
                node.remove();
                return;
              }
            }
            if (tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
              logThreat('DOM_INJECT', `Blocked unauthorized <${tag.toLowerCase()}> element.`);
              node.remove();
              return;
            }
            scrubElementAttributes(node);
            if (node.querySelectorAll) {
              node.querySelectorAll('script, iframe, object, embed, img, svg, a').forEach((child) => {
                const cTag = child.tagName.toUpperCase();
                if (cTag === 'SCRIPT' && !isTrustedScriptSrc(child.getAttribute('src'))) {
                  child.remove();
                } else if (cTag === 'IFRAME' || cTag === 'OBJECT' || cTag === 'EMBED') {
                  child.remove();
                } else {
                  scrubElementAttributes(child);
                }
              });
            }
          });
        } else if (m.type === 'attributes') {
          scrubElementAttributes(m.target);
        }
      }
    });

    observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'src', 'href']
    });
  }

  // =========================================================================
  // 8. Drag-Drop Hijack Guard & Self-XSS Console Warning
  // =========================================================================
  function hardenWindowInteractions() {
    // Prevent attackers tricking users into dragging malicious javascript: links into the app
    global.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      if (dt && dt.types && (dt.types.includes('text/uri-list') || dt.types.includes('text/html'))) {
        const uri = dt.getData('text/uri-list') || '';
        if (/^\s*(javascript|data:text\/html)/i.test(uri)) {
          e.preventDefault();
          e.stopPropagation();
          logThreat('DROP_XSS', 'Blocked malicious drag-and-drop payload.');
        }
      }
    }, true);

    // Styled Self-XSS Console Banner (Discord/Meta standard protection)
    try {
      if (global.console && typeof global.console.log === 'function') {
        console.log(
          '%c🛡️ STOP! SECURITY SHIELD ACTIVE',
          'color:#ef4444;font-size:22px;font-weight:900;text-shadow:0 1px 0 #000;'
        );
        console.log(
          '%cThis browser console is for developers. Never paste unknown code here—hackers can use Self-XSS to tamper with your matches or steal room sessions.',
          'color:#38bdf8;font-size:13px;font-weight:600;'
        );
      }
    } catch (e) {}
  }

  // =========================================================================
  // Initialize & Expose Frozen Public API
  // =========================================================================
  enforceAntiClickjacking();
  hardenWindowInteractions();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startDomWatchdog, { once: true });
  } else {
    startDomWatchdog();
  }

  const SecurityShield = Object.freeze({
    version: '1.0.0',
    escapeHtml,
    sanitizeText,
    sanitizeName,
    sanitizeEmoji,
    sanitizeRoomCode,
    sanitizeImageSrc,
    stripPrototypePollution,
    safeJsonParse,
    signStorageData,
    verifyStorageData,
    enforceStorageSchema,
    isValidHumanFriendEntry(entry) {
      if (!entry || typeof entry !== 'object') return false;
      if (entry.isBot === true || entry.source === 'bot' || entry.source === 'seeded') return false;
      if (entry.verifiedHuman !== true) return false;
      const idStr = String(entry.id || '').trim().toLowerCase();
      if (idStr === 'freq_1' || idStr === 'freq_2' || idStr.startsWith('bot_')) return false;
      const rawName = sanitizeName(entry.name, '', 25);
      const lower = rawName.toLowerCase();
      if (!rawName || /\b(bot|cpu|ai)\b/i.test(lower)) return false;
      if (['zoya master', 'rahat pro gamer', 'alex vance', 'elena rostova', 'shadowbyte', 'kira knight', 'nova phoenix'].includes(lower)) return false;
      return true;
    },
    validateIncomingPacket,
    checkRateLimit,
    getSafeUrlParams,
    getSecurityReport() {
      return {
        active: true,
        version: '1.0.0',
        blockedCount: securityEvents.length,
        recentEvents: securityEvents.slice(-15)
      };
    }
  });

  Object.defineProperty(global, 'SecurityShield', {
    value: SecurityShield,
    writable: false,
    configurable: false,
    enumerable: true
  });
})(window);
