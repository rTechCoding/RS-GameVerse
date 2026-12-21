/**
 * PlaySphere / GameVerse - Real-Time Player Chat & Voice Call System v1.0
 * Comprehensive In-Game Voice Streaming, Audio Visualizers, Fast Presets & Real-Time Emojis
 */

// Unicode Red Heart Helper (Ensures hearts are always vibrant red across all operating systems & devices)
function formatHeartEmojis(str) {
  if (!str || typeof str !== 'string') return '';
  return str.replace(/❤️|❤|💖|💘|💝|💕|💓/g, '<span class="emoji-heart-red" style="color: #ff2a5f !important; filter: drop-shadow(0 0 10px rgba(255,42,95,0.7)); display: inline-block;">$&</span>');
}

class ChatVoiceManager {
  constructor() {
    this.messages = [];
    this.sentMessageIds = new Set();
    this.isDrawerOpen = false;
    this.unreadCount = 0;

    // Voice states
    this.isVoiceConnected = false;
    this.isMicOn = false;
    this.isDeafened = false;
    this.localStream = null;
    this.remoteStream = null;
    this.mediaCall = null;
    this.audioCtx = null;
    this.analyser = null;
    this.analyserInterval = null;
    this.isLocalSpeaking = false;
    this.isRemoteSpeaking = false;
    this.lastSpeakingNotify = 0;

    // Pre-defined gaming AI responses for interactive single-player testing
    this.aiResponses = [
      'Good luck, have fun! 🍀',
      'Nice move! 🔥',
      'Thinking my strategy... ♟️',
      'Well played! 👏',
      'That was close! 😅',
      'Great match! 🎮',
      'My turn now! 🎲',
      'Rematch after this? ⚔️',
      'GG! 🏆'
    ];
  }

  init() {
    this.setupDrawerEvents();
    this.setupQuickChatEvents();
    this.setupReactionEvents();
    this.setupInputFormEvents();
    this.setupMultiplayerHooks();
    this.setupTopBarTriggers();
    this.renderWelcomeMessage();
  }

  // =========================================================================
  // 1. UI Event Setup
  // =========================================================================
  setupDrawerEvents() {
    const modal = document.getElementById('modal-game-chat') || document.getElementById('drawer-game-chat');
    const backdrop = document.getElementById('chat-modal-backdrop') || document.getElementById('chat-drawer-backdrop');
    const btnClose = document.getElementById('btn-close-chat-modal') || document.getElementById('btn-close-chat-drawer');
    const btnMin = document.getElementById('btn-minimize-chat');

    const closeHandler = () => this.closeChatDrawer();
    btnClose?.addEventListener('click', closeHandler);
    btnMin?.addEventListener('click', closeHandler);
    backdrop?.addEventListener('click', closeHandler);

    // Escape key to close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isDrawerOpen) {
        this.closeChatDrawer();
      }
    });

    // Emoji Picker toggle button
    const btnEmojiInsert = document.getElementById('btn-quick-emoji-insert');
    btnEmojiInsert?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleEmojiPicker();
    });

    // Emoji Picker items click - insert into input at cursor
    const pickerPanel = document.getElementById('chat-emoji-picker-panel');
    pickerPanel?.addEventListener('click', (e) => {
      const item = e.target.closest('.chat-emoji-item');
      if (!item) return;
      e.stopPropagation();
      const emoji = item.getAttribute('data-emoji');
      const input = document.getElementById('game-chat-input');
      if (input && emoji) {
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? input.value.length;
        input.value = input.value.substring(0, start) + emoji + input.value.substring(end);
        input.selectionStart = input.selectionEnd = start + emoji.length;
        input.focus();
        try { window.soundEngine?.playClick(); } catch(err) {}
      }
    });

    // Close emoji picker when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#chat-emoji-picker-panel') && !e.target.closest('#btn-quick-emoji-insert')) {
        this.toggleEmojiPicker(false);
      }
    });

    // Voice controls inside drawer (if present)
    const btnMic = document.getElementById('btn-toggle-mic');
    btnMic?.addEventListener('click', () => this.toggleMicrophone());

    const btnDeafen = document.getElementById('btn-toggle-deafen');
    btnDeafen?.addEventListener('click', () => this.toggleDeafen());
  }

  setupTopBarTriggers() {
    // Delegated click handler for all in-game chat & voice buttons
    document.addEventListener('click', (e) => {
      const chatBtn = e.target.closest('.btn-game-chat-trigger');
      if (chatBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.toggleChatDrawer();
        return;
      }

      const voiceBtn = e.target.closest('.btn-game-voice-trigger');
      if (voiceBtn) {
        e.preventDefault();
        e.stopPropagation();
        this.toggleMicrophone();
        return;
      }
    });
  }

  setupQuickChatEvents() {
    const container = document.getElementById('quick-chat-presets');
    if (!container) return;

    container.querySelectorAll('.quick-chat-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const msg = chip.getAttribute('data-msg');
        if (msg) {
          this.sendChatMessage(msg, 'preset');
          window.soundEngine?.playClick();
        }
      });
    });
  }

  setupReactionEvents() {
    const container = document.getElementById('reactions-emojis-row');
    if (!container) return;

    container.querySelectorAll('.btn-reaction').forEach(btn => {
      btn.addEventListener('click', () => {
        const emoji = btn.getAttribute('data-emoji');
        if (emoji) {
          this.sendReaction(emoji);
          window.soundEngine?.playClick();
        }
      });
    });
  }

  setupInputFormEvents() {
    const form = document.getElementById('game-chat-form');
    const input = document.getElementById('game-chat-input');

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!input) return;
      const text = input.value.trim();
      if (text) {
        this.sendChatMessage(text, 'text');
        input.value = '';
        input.focus();
        this.toggleEmojiPicker(false);
      }
    });
  }

  toggleEmojiPicker(forceState) {
    const picker = document.getElementById('chat-emoji-picker-panel');
    if (!picker) return;
    const isCurrentlyOpen = picker.classList.contains('open') && picker.style.display !== 'none';
    const shouldOpen = typeof forceState === 'boolean' ? forceState : !isCurrentlyOpen;
    if (shouldOpen) {
      picker.style.display = 'block';
      requestAnimationFrame(() => picker.classList.add('open'));
    } else {
      picker.classList.remove('open');
      setTimeout(() => {
        if (!picker.classList.contains('open')) picker.style.display = 'none';
      }, 150);
    }
  }

  // =========================================================================
  // 2. Chat Popup Modal Open / Close & Unread Badges
  // =========================================================================
  openChatDrawer() {
    const modal = document.getElementById('modal-game-chat') || document.getElementById('drawer-game-chat');
    if (!modal) return;

    modal.classList.add('open');
    this.isDrawerOpen = true;
    this.resetUnreadBadge();
    this.scrollToBottom();
    this.syncVoiceBarUI();

    // Auto-focus text input for swift typing
    setTimeout(() => {
      const input = document.getElementById('game-chat-input');
      input?.focus();
    }, 120);

    window.soundEngine?.playClick();
  }

  closeChatDrawer() {
    const modal = document.getElementById('modal-game-chat') || document.getElementById('drawer-game-chat');
    if (!modal) return;

    modal.classList.remove('open');
    this.isDrawerOpen = false;
    this.toggleEmojiPicker(false);
    window.soundEngine?.playClick();
  }

  toggleChatDrawer() {
    if (this.isDrawerOpen) {
      this.closeChatDrawer();
    } else {
      this.openChatDrawer();
    }
  }

  incrementUnreadBadge() {
    this.unreadCount++;
    document.querySelectorAll('.chat-unread-badge').forEach(badge => {
      badge.textContent = this.unreadCount > 9 ? '9+' : this.unreadCount;
      badge.style.display = 'flex';
    });
  }

  resetUnreadBadge() {
    this.unreadCount = 0;
    document.querySelectorAll('.chat-unread-badge').forEach(badge => {
      badge.textContent = '0';
      badge.style.display = 'none';
    });
  }

  scrollToBottom() {
    const container = document.getElementById('chat-messages-container');
    if (container) {
      setTimeout(() => {
        container.scrollTop = container.scrollHeight;
      }, 30);
    }
  }

  // =========================================================================
  // 3. Multiplayer Integration & Real-Time Listeners
  // =========================================================================
  setupMultiplayerHooks() {
    // Multiplayer manager routes CHAT_MESSAGE, CHAT_REACTION, and VOICE_STATE
    // directly to window.chatVoiceManager.handleRemoteSignal()
    window.chatVoiceManager = this;
  }

  handleRemoteSignal(data) {
    if (!data || !data.action) return;

    // Prevent echoing own sent message
    if (data.payload?.id && this.sentMessageIds && this.sentMessageIds.has(data.payload.id)) {
      return;
    }

    const mySlot = window.multiplayerManager?.localPlayerSlot || 1;
    if (data.senderSlot && data.senderSlot === mySlot) return; // Ignore own echoes

    if (data.action === 'CHAT_MESSAGE') {
      this.onReceiveRemoteMessage(data.payload);
    } else if (data.action === 'CHAT_REACTION') {
      this.onReceiveRemoteReaction(data.payload);
    } else if (data.action === 'VOICE_STATE') {
      this.onReceiveVoiceState(data.payload);
    }
  }

  // =========================================================================
  // 4. Message & Reaction Sending
  // =========================================================================
  sendChatMessage(text, type = 'text') {
    if (window.SecurityShield) {
      if (!window.SecurityShield.checkRateLimit('local_chat_send', 8, 4000)) {
        this.showToastNotification('⏳ Please slow down sending messages.');
        return;
      }
      text = window.SecurityShield.sanitizeText(text, 180);
      if (!text) return;
    }
    const profile = window.gameStorage?.getProfile() || { name: 'Player', avatar: '🥷' };
    const mySlot = window.multiplayerManager?.localPlayerSlot || 1;
    const isOnline = !!(window.multiplayerManager && window.multiplayerManager.roomCode);

    let safeSender = profile.name || 'You';
    if (safeSender.startsWith('data:image/') || /^[A-Za-z0-9+/=]{20,}$/.test(safeSender) || safeSender.length > 25) {
      safeSender = 'You';
    }

    const messageData = {
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      sender: safeSender,
      avatar: profile.avatar || '🥷',
      slot: mySlot,
      text,
      type,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSelf: true
    };

    this.sentMessageIds.add(messageData.id);

    // Render locally immediately in chat drawer
    this.appendMessage(messageData);
    this.scrollToBottom();

    // Show floating speech bubble over local avatar on board
    const isOnlyEmoji = (typeof text === 'string' && /^(\p{Extended_Pictographic}|\u200d|\uFE0F|\s)+$/u.test(text.trim()));
    this.showLocalAvatarSpeechBubble(text, isOnlyEmoji);
    // Note: Local sender screen stays clean; floating emoji bursts only appear on receiver screen

    // Broadcast across multiplayer
    if (isOnline) {
      const wireAvatar = (profile.avatar && typeof profile.avatar === 'string' && (profile.avatar.startsWith('data:image/') || profile.avatar.length > 30))
        ? 'custom_photo'
        : (profile.avatar || '🥷');

      window.multiplayerManager.sendAction('CHAT_MESSAGE', {
        id: messageData.id,
        sender: messageData.sender,
        avatar: wireAvatar,
        slot: mySlot,
        text,
        type,
        time: messageData.time
      });
    } else {
      // Offline / Single player AI simulation
      this.simulateAiReply();
    }
  }

  sendReaction(emoji) {
    if (window.SecurityShield) {
      if (!window.SecurityShield.checkRateLimit('local_react_send', 10, 3500)) {
        return;
      }
      emoji = window.SecurityShield.sanitizeEmoji(emoji, '🔥');
    }
    const profile = window.gameStorage?.getProfile() || { name: 'Player', avatar: '🥷' };
    const mySlot = window.multiplayerManager?.localPlayerSlot || 1;
    const isOnline = !!(window.multiplayerManager && window.multiplayerManager.roomCode);

    let safeSender = profile.name || 'You';
    if (safeSender.startsWith('data:image/') || /^[A-Za-z0-9+/=]{20,}$/.test(safeSender) || safeSender.length > 25) {
      safeSender = 'You';
    }

    // Also append reaction emoji to chat feed
    const messageData = {
      id: 'react_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      sender: safeSender,
      avatar: profile.avatar || '🥷',
      slot: mySlot,
      text: emoji,
      type: 'emoji',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSelf: true
    };

    this.sentMessageIds.add(messageData.id);
    this.appendMessage(messageData);
    this.scrollToBottom();

    // Show floating speech bubble over local avatar on board
    this.showLocalAvatarSpeechBubble(emoji, true);
    // Note: Local sender screen stays clean; floating emoji bursts only appear on receiver screen

    // Broadcast across multiplayer
    if (isOnline) {
      const wireAvatar = (profile.avatar && typeof profile.avatar === 'string' && (profile.avatar.startsWith('data:image/') || profile.avatar.length > 30))
        ? 'custom_photo'
        : (profile.avatar || '🥷');

      window.multiplayerManager.sendAction('CHAT_REACTION', {
        id: messageData.id,
        emoji,
        sender: safeSender,
        avatar: wireAvatar,
        slot: mySlot
      });
    } else {
      // In single player / offline mode, AI Bot responds with a reaction so receiver screen animates
      setTimeout(() => {
        const aiEmojis = ['🔥', '👏', '🎯', '😂', '👑', '⚡', '🎲', '❤️'];
        const randomEmoji = aiEmojis[Math.floor(Math.random() * aiEmojis.length)];
        this.onReceiveRemoteReaction({
          emoji: randomEmoji,
          sender: 'AI Bot',
          avatar: '🤖',
          slot: 2
        });
      }, 600);
    }
  }

  onReceiveRemoteMessage(payload) {
    if (!payload || typeof payload !== 'object') return;
    if (typeof payload.text !== 'string') return;
    const cleanText = payload.text.trim();
    if (!cleanText || cleanText.length === 0 || cleanText.length > 180) return;

    // Reject data URLs, machine hashes, raw base64, or non-human scrambled packets
    if (cleanText.startsWith('data:image/') || /^[A-Za-z0-9+/=]{25,}$/.test(cleanText) || /^[A-Fa-f0-9]{25,}$/.test(cleanText)) {
      console.warn('[ChatVoice] Discarded non-human scrambled/data-url packet:', cleanText.slice(0, 50));
      return;
    }

    const resolvedAvatar = (payload.avatar && payload.avatar !== 'custom_photo' && !payload.avatar.startsWith('data:image/'))
      ? payload.avatar
      : (payload.slot === 1 
          ? (window.multiplayerManager?.hostAvatar || '🥷') 
          : (window.multiplayerManager?.guestAvatar || '🦊'));

    const messageData = {
      id: payload.id || 'msg_' + Date.now(),
      sender: payload.sender || 'Opponent',
      avatar: resolvedAvatar,
      slot: payload.slot || 2,
      text: cleanText,
      type: payload.type || 'text',
      time: payload.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSelf: false
    };

    this.appendMessage(messageData);

    // Play subtle notification chime
    try {
      window.soundEngine?.playClick();
    } catch(e) {}

    // Always increment unread badge so user sees it on chat button
    this.incrementUnreadBadge();

    // If message is purely emojis, also burst them on screen as in old code
    const isOnlyEmoji = typeof cleanText === 'string' && /^(\p{Extended_Pictographic}|\u200d|\uFE0F|\s)+$/u.test(cleanText);
    if (isOnlyEmoji) {
      this.spawnEmojiBurst(cleanText);
    }

    // Show non-intrusive floating in-game toast banner
    this.showInGameToast(messageData.sender, messageData.avatar, messageData.text, isOnlyEmoji);

    // Also show floating avatar speech bubble on active board
    this.showAvatarSpeechBubble(messageData.sender, messageData.text, false);

    if (this.isDrawerOpen) {
      this.scrollToBottom();
    }
  }

  onReceiveRemoteReaction(payload) {
    if (!payload || !payload.emoji) return;

    const resolvedAvatar = (payload.avatar && payload.avatar !== 'custom_photo' && !payload.avatar.startsWith('data:image/'))
      ? payload.avatar
      : (payload.slot === 1 
          ? (window.multiplayerManager?.hostAvatar || '🥷') 
          : (window.multiplayerManager?.guestAvatar || '🦊'));

    // Append opponent reaction to chat feed
    const messageData = {
      id: payload.id || 'react_' + Date.now(),
      sender: payload.sender || 'Opponent',
      avatar: resolvedAvatar,
      slot: payload.slot || 2,
      text: payload.emoji,
      type: 'emoji',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSelf: false
    };
    this.appendMessage(messageData);
    this.incrementUnreadBadge();
    if (this.isDrawerOpen) {
      this.scrollToBottom();
    }

    // Burst emoji across screen (ambient, non-distracting)
    this.spawnEmojiBurst(payload.emoji);

    // Floating reaction toast (non-intrusive)
    this.showInGameToast(payload.sender || 'Opponent', messageData.avatar, payload.emoji, true);

    // Floating speech bubble on board
    this.showAvatarSpeechBubble(payload.sender || 'Opponent', payload.emoji, true);

    try {
      window.soundEngine?.playClick();
    } catch(e) {}
  }

  simulateAiReply() {
    setTimeout(() => {
      const text = this.aiResponses[Math.floor(Math.random() * this.aiResponses.length)];
      this.onReceiveRemoteMessage({
        sender: 'AI Bot',
        avatar: '🤖',
        slot: 2,
        text
      });
    }, 1200 + Math.random() * 800);
  }

  // =========================================================================
  // 5. Message Rendering & Toast Notifications
  // =========================================================================
  renderAvatarHtml(avatar, name = 'Player', sizeClass = 'chat-avatar-pic') {
    if (!avatar) return '👤';
    if (typeof avatar === 'string') {
      const trimmed = avatar.trim();
      if (trimmed.startsWith('data:image/') || trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:')) {
        const safeSrc = window.SecurityShield ? window.SecurityShield.sanitizeImageSrc(trimmed) : trimmed;
        if (!safeSrc) return '👤';
        return `<img src="${this.escapeHtml(safeSrc)}" alt="${this.escapeHtml(name)}" class="${sizeClass}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">`;
      }
      if (/^[A-Za-z0-9+/=]{30,}$/.test(trimmed)) {
        const rawSrc = `data:image/jpeg;base64,${trimmed}`;
        const safeSrc = window.SecurityShield ? window.SecurityShield.sanitizeImageSrc(rawSrc) : rawSrc;
        if (!safeSrc) return '👤';
        return `<img src="${this.escapeHtml(safeSrc)}" alt="${this.escapeHtml(name)}" class="${sizeClass}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">`;
      }
    }
    // If GameVerseAvatars is available
    if (window.GameVerseAvatars && typeof window.GameVerseAvatars.render === 'function') {
      const rendered = window.GameVerseAvatars.render(avatar, name);
      if (typeof rendered === 'string' && (rendered.startsWith('<img') || rendered.startsWith('<svg') || rendered.startsWith('<span'))) {
        return rendered;
      }
      if (typeof rendered === 'string' && rendered.length <= 10) {
        return rendered;
      }
    }
    // If it's an unrecognized long text string (like raw base64 or hash), NEVER render it as text!
    if (typeof avatar === 'string' && avatar.length > 15) {
      return '👤';
    }
    return this.escapeHtml(avatar);
  }

  appendMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    // Reject data URLs or long machine scrambled text
    if (typeof msg.text === 'string' && (msg.text.startsWith('data:image/') || /^[A-Za-z0-9+/=]{25,}$/.test(msg.text.trim()))) {
      return;
    }

    let safeSender = msg.sender || (msg.isSelf ? 'You' : 'Opponent');
    if (typeof safeSender === 'string') {
      if (safeSender.startsWith('data:') || safeSender.includes('base64') || /^[A-Za-z0-9+/=]{15,}$/.test(safeSender) || safeSender.length > 25) {
        safeSender = msg.isSelf ? 'You' : 'Opponent';
      }
    } else {
      safeSender = msg.isSelf ? 'You' : 'Opponent';
    }
    msg.sender = safeSender;

    this.messages.push(msg);
    const container = document.getElementById('chat-messages-container');
    if (!container) return;

    const msgEl = document.createElement('div');
    const roleClass = msg.isSelf ? 'msg-self' : (msg.isSystem ? 'msg-system' : 'msg-other');
    msgEl.className = `chat-msg ${roleClass}`;

    if (msg.isSystem) {
      msgEl.innerHTML = `<div class="chat-bubble">${this.escapeHtml(msg.text)}</div>`;
    } else if (msg.type === 'emoji') {
      const avatarHtml = this.renderAvatarHtml(msg.avatar, safeSender);
      const isHeart = typeof msg.text === 'string' && (msg.text.includes('❤️') || msg.text.includes('❤'));
      const safeEmoji = window.SecurityShield ? window.SecurityShield.sanitizeEmoji(msg.text, '🔥') : this.escapeHtml(msg.text);
      const textHtml = isHeart
        ? `<span class="emoji-heart-red" style="color:#ff2a5f !important; filter: drop-shadow(0 0 14px rgba(255,42,95,0.9));">❤️</span>`
        : this.escapeHtml(safeEmoji);
      msgEl.innerHTML = `
        <div class="chat-msg-meta">
          <span class="meta-avatar">${avatarHtml}</span>
          <span class="meta-sender">${this.escapeHtml(safeSender)}</span>
          <span class="meta-time">${this.escapeHtml(msg.time)}</span>
        </div>
        <div class="chat-bubble chat-bubble-emoji" style="font-size: 1.85rem; padding: 4px 10px; background: transparent !important; box-shadow: none !important;">${textHtml}</div>
      `;
    } else {
      const avatarHtml = this.renderAvatarHtml(msg.avatar, safeSender);
      const rawText = this.escapeHtml(msg.text);
      const formattedText = formatHeartEmojis(rawText);
      msgEl.innerHTML = `
        <div class="chat-msg-meta">
          <span class="meta-avatar">${avatarHtml}</span>
          <span class="meta-sender">${this.escapeHtml(safeSender)}</span>
          <span class="meta-time">${this.escapeHtml(msg.time)}</span>
        </div>
        <div class="chat-bubble">${formattedText}</div>
      `;
    }

    container.appendChild(msgEl);
  }

  renderWelcomeMessage() {
    this.appendMessage({
      isSystem: true,
      text: '💬 Match Chat Ready! Tap quick emojis or type below to send messages.'
    });
  }

  showToastNotification(text) {
    if (window.app && typeof window.app.showToast === 'function') {
      window.app.showToast(text, 'info');
      return;
    }
    const container = document.getElementById('game-chat-toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'game-toast-bubble in-game-chat-pill system-toast-pill';
    toast.innerHTML = `
      <div class="toast-avatar-ring"><span class="toast-emoji-icon">ℹ️</span></div>
      <div class="toast-content-col">
        <span class="toast-text-val">${this.escapeHtml(text)}</span>
      </div>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('toast-dismissing');
      setTimeout(() => toast.remove(), 350);
    }, 2500);
  }

  showInGameToast(sender, avatar, text, isReaction = false) {
    const container = document.getElementById('game-chat-toast-container');
    if (!container) return;

    let safeSender = sender || 'Opponent';
    if (typeof safeSender === 'string' && (safeSender.startsWith('data:') || safeSender.includes('base64') || safeSender.length > 25)) {
      safeSender = 'Opponent';
    }

    // Clear previous toasts so they never stack down over the game board
    container.innerHTML = '';

    const toast = document.createElement('div');
    toast.className = 'game-toast-bubble in-game-chat-pill';

    const avatarMarkup = this.renderAvatarHtml(avatar, safeSender, 'toast-avatar-pic');
    const isHeart = typeof text === 'string' && (text.includes('❤️') || text.includes('❤'));
    const heartStyled = isHeart
      ? `<span class="emoji-heart-red" style="color:#ff2a5f !important; filter: drop-shadow(0 0 10px rgba(255,42,95,0.7));">❤️</span>`
      : this.escapeHtml(text);

    toast.innerHTML = `
      <div class="toast-avatar-ring">${avatarMarkup}</div>
      <div class="toast-content-col">
        <div class="toast-sender-row">
          <span class="toast-sender-name">${this.escapeHtml(safeSender)}</span>
          <span class="toast-chat-tag">💬 CHAT</span>
        </div>
        <div class="toast-msg-row">
          ${isReaction
            ? `<span class="toast-reaction-val">${heartStyled}</span>`
            : `<span class="toast-text-val">${formatHeartEmojis(this.escapeHtml(text))}</span>`
          }
        </div>
      </div>
    `;

    // Note: NEVER add click listeners that open modals or block gameplay!
    // The toast has pointer-events: none so it NEVER intercepts board clicks or dice taps.
    container.appendChild(toast);

    // Auto-remove after 3.2s
    setTimeout(() => {
      if (toast && toast.parentNode) {
        toast.classList.add('toast-dismissing');
        setTimeout(() => toast.remove(), 350);
      }
    }, 3200);
  }

  getOpponentElement() {
    const currentScreen = window.app?.currentScreen;
    const mySlot = window.multiplayerManager?.localPlayerSlot || 1;
    const isHost = window.multiplayerManager?.isHost ?? (mySlot === 1);

    if (currentScreen === 'tictactoe') {
      // In Tic-Tac-Toe:
      // Host is Slot 1 (X). Guest is Slot 2 (O).
      // If I am Host (X), opponent is Slot 2 (player-o-card).
      // If I am Guest (O), opponent is Slot 1 (player-x-card).
      const oppCard = isHost 
        ? document.querySelector('.player-o-card') 
        : document.querySelector('.player-x-card');
      return oppCard || document.getElementById('ttt-turn-indicator') || document.getElementById('ttt-top-bar');
    }
    if (currentScreen === 'chess') {
      return document.getElementById('chess-box-top') ||
             document.querySelector('.meta-top') ||
             document.querySelector('.chess-header-player-pill');
    }
    if (currentScreen === 'ludo') {
      return document.querySelector('.player-pod.pod-is-opp') || 
             document.querySelector('.player-pod:not(.pod-is-local)') || 
             document.getElementById('ludo-players-pods');
    }
    return null;
  }

  getLocalElement() {
    const currentScreen = window.app?.currentScreen;
    const mySlot = window.multiplayerManager?.localPlayerSlot || 1;
    const isHost = window.multiplayerManager?.isHost ?? (mySlot === 1);

    if (currentScreen === 'tictactoe') {
      // If I am Host (X), my card is Slot 1 (.player-x-card).
      // If I am Guest (O), my card is Slot 2 (.player-o-card).
      const myCard = isHost 
        ? document.querySelector('.player-x-card') 
        : document.querySelector('.player-o-card');
      return myCard || document.getElementById('ttt-turn-indicator') || document.getElementById('ttt-top-bar');
    }
    if (currentScreen === 'chess') {
      return document.getElementById('chess-box-bottom') || 
             document.querySelector('.meta-bottom') ||
             document.getElementById('chess-clock-bottom-pill');
    }
    if (currentScreen === 'ludo') {
      return document.querySelector('.player-pod.pod-is-local') || 
             document.querySelector('.player-pod') || 
             document.getElementById('ludo-players-pods');
    }
    return null;
  }

  showLocalAvatarSpeechBubble(text, isReaction = false) {
    const targetEl = this.getLocalElement();
    if (!targetEl) return;

    // Clean up existing speech bubble
    const oldBubble = targetEl.querySelector('.in-game-speech-bubble');
    if (oldBubble) oldBubble.remove();

    const isHeart = typeof text === 'string' && (text.includes('❤️') || text.includes('❤'));
    const reactionDisplay = isHeart
      ? `<span class="bubble-reaction emoji-heart-red" style="color:#ff2a5f !important; filter: drop-shadow(0 0 10px rgba(255,42,95,0.7));">❤️</span>`
      : `<span class="bubble-reaction">${this.escapeHtml(text)}</span>`;

    const isEmojiStyle = isReaction || (typeof text === 'string' && /^(\p{Extended_Pictographic}|\u200d|\uFE0F|\s)+$/u.test(text.trim()));
    const bubble = document.createElement('div');
    bubble.className = `in-game-speech-bubble local-speech-bubble`;
    bubble.innerHTML = `
      <div class="bubble-arrow-point"></div>
      <div class="bubble-inner">
        ${isEmojiStyle ? reactionDisplay : `<span class="bubble-text">${formatHeartEmojis(this.escapeHtml(text))}</span>`}
      </div>
    `;

    const computedPos = window.getComputedStyle(targetEl).position;
    if (computedPos === 'static') {
      targetEl.style.position = 'relative';
    }

    targetEl.appendChild(bubble);

    // Auto dismiss after 2.8s
    setTimeout(() => {
      if (bubble && bubble.parentNode) {
        bubble.classList.add('bubble-leaving');
        setTimeout(() => bubble.remove(), 300);
      }
    }, 2800);
  }

  showAvatarSpeechBubble(sender, text, isReaction = false) {
    const targetEl = this.getOpponentElement();
    if (!targetEl) return;

    // Clean up existing speech bubble
    const oldBubble = targetEl.querySelector('.in-game-speech-bubble');
    if (oldBubble) oldBubble.remove();

    const isHeart = typeof text === 'string' && (text.includes('❤️') || text.includes('❤'));
    const reactionDisplay = isHeart
      ? `<span class="bubble-reaction emoji-heart-red" style="color:#ff2a5f !important; filter: drop-shadow(0 0 10px rgba(255,42,95,0.7));">❤️</span>`
      : `<span class="bubble-reaction">${this.escapeHtml(text)}</span>`;

    const isEmojiStyle = isReaction || (typeof text === 'string' && /^(\p{Extended_Pictographic}|\u200d|\uFE0F|\s)+$/u.test(text.trim()));
    const bubble = document.createElement('div');
    bubble.className = `in-game-speech-bubble`;
    bubble.innerHTML = `
      <div class="bubble-arrow-point"></div>
      <div class="bubble-inner">
        ${isEmojiStyle ? reactionDisplay : `<span class="bubble-text">${formatHeartEmojis(this.escapeHtml(text))}</span>`}
      </div>
    `;

    const computedPos = window.getComputedStyle(targetEl).position;
    if (computedPos === 'static') {
      targetEl.style.position = 'relative';
    }

    targetEl.appendChild(bubble);

    // Auto dismiss after 2.8s
    setTimeout(() => {
      if (bubble && bubble.parentNode) {
        bubble.classList.add('bubble-leaving');
        setTimeout(() => bubble.remove(), 300);
      }
    }, 2800);
  }

  // Instagram & Social Media live-stream floating emoji burst (Left, Center & Right distribution)
  spawnEmojiBurst(emoji) {
    if (!emoji) return;

    const parentEl = document.querySelector('.app-mobile-container') || document.body;
    let container = document.getElementById('emoji-burst-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'emoji-burst-container';
      container.className = 'emoji-burst-container';
      parentEl.appendChild(container);
    } else if (container.parentElement !== parentEl) {
      parentEl.appendChild(container);
    }

    const emojiMatches = (typeof emoji === 'string') 
      ? (emoji.match(/\p{Extended_Pictographic}|\u200d|\uFE0F|❤️|❤/gu) || [emoji.trim()])
      : [String(emoji)];

    // Spawn multiple floating emojis across left, center, and right zones
    const count = 26;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      const curEmoji = emojiMatches[i % emojiMatches.length] || '❤️';
      const isHeart = curEmoji.includes('❤️') || curEmoji.includes('❤');

      el.className = isHeart ? 'flying-emoji-particle emoji-heart-red' : 'flying-emoji-particle';
      if (isHeart) {
        el.innerHTML = '<span style="color:#ff2a5f !important; filter: drop-shadow(0 0 16px rgba(255,42,95,0.95)); display:inline-block;">❤️</span>';
      } else {
        el.textContent = curEmoji;
      }

      // Distribute across Left, Center, and Right
      const zone = i % 3; // 0: Left, 1: Center, 2: Right
      let baseLeftPercent;
      if (zone === 0) {
        baseLeftPercent = 8 + Math.random() * 24; // 8% - 32% (Left)
      } else if (zone === 1) {
        baseLeftPercent = 38 + Math.random() * 24; // 38% - 62% (Center)
      } else {
        baseLeftPercent = 68 + Math.random() * 24; // 68% - 92% (Right)
      }

      const startY = 88 + Math.random() * 8; // Bottom of screen
      const driftX = (Math.random() - 0.5) * 60; // Natural sway
      const rot1 = (Math.random() * 28 - 14).toFixed(1) + 'deg';
      const rot2 = (Math.random() * 28 - 14).toFixed(1) + 'deg';
      const delay = (i * 0.075 + Math.random() * 0.05).toFixed(2);
      const duration = (2.4 + Math.random() * 0.7).toFixed(2);
      const scale = (0.85 + Math.random() * 0.55).toFixed(2);

      el.style.left = `${baseLeftPercent.toFixed(1)}%`;
      el.style.top = `${startY}%`;
      el.style.animationDelay = `${delay}s`;
      el.style.animationDuration = `${duration}s`;
      el.style.setProperty('--tx', `${driftX.toFixed(1)}px`);
      el.style.setProperty('--rot-1', rot1);
      el.style.setProperty('--rot-2', rot2);
      el.style.setProperty('--target-scale', scale);

      container.appendChild(el);

      setTimeout(() => {
        if (el && el.parentNode) el.remove();
      }, (parseFloat(delay) + parseFloat(duration) + 0.3) * 1000);
    }
  }

  // =========================================================================
  // 6. WebRTC Voice Call & Microphone Engine
  // =========================================================================
  async toggleMicrophone() {
    if (!this.isMicOn) {
      const ok = await this.startMicrophone();
      if (ok) {
        this.showToastNotification('🎙️ Voice Microphone Active (Streaming)');
      }
    } else {
      this.muteMicrophone();
      this.showToastNotification('🔇 Voice Microphone Muted');
    }
    this.syncVoiceBarUI();
  }

  getSilentAudioStream() {
    try {
      if (this._silentStream) return this._silentStream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.audioCtx) this.audioCtx = new AudioCtx();
      const dest = this.audioCtx.createMediaStreamDestination();
      const oscillator = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      gain.gain.value = 0;
      oscillator.connect(gain);
      gain.connect(dest);
      oscillator.start();
      this._silentStream = dest.stream;
      return this._silentStream;
    } catch (e) {
      return null;
    }
  }

  async startMicrophone() {
    try {
      // Ensure peer listener is ready so we can hear opponent even before/while mic starts
      if (window.multiplayerManager?.peer) {
        this.bindPeerVoiceListener(window.multiplayerManager.peer);
      }

      if (!this.localStream) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          const reason = !window.isSecureContext
            ? '⚠️ Voice mic requires HTTPS (or localhost). Listening mode active.'
            : '⚠️ Microphone API unavailable in this browser.';
          this.showToastNotification(reason);
          this.connectPeerVoiceCall();
          return false;
        }

        this.localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        });
      }

      if (this.localStream) {
        this.localStream.getAudioTracks().forEach(t => { t.enabled = true; });
        this.isMicOn = true;
        this.startVoiceVolumeMeter(this.localStream);

        // Upgrade any already-open PeerJS MediaCall from silent track to real mic track
        this.replaceOutgoingAudioTrack(this.localStream);

        // Notify opponent of mic status & Peer ID
        this.broadcastVoiceState({
          isMicOn: true,
          isSpeaking: false,
          peerId: window.multiplayerManager?.peer?.id || null
        });
        this.connectPeerVoiceCall();
        window.soundEngine?.playClick();
        return true;
      }
      return false;
    } catch (err) {
      console.warn('[VoiceChat] Microphone access failed:', err);
      this.isMicOn = false;
      const msg = (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'))
        ? '⚠️ Microphone permission denied. Allow mic in browser settings.'
        : (!window.isSecureContext
          ? '⚠️ Mic blocked on HTTP. Open via HTTPS or localhost to talk.'
          : '⚠️ No working microphone found. Listening only.');
      this.showToastNotification(msg);
      // Still allow listening to opponent's voice stream
      this.connectPeerVoiceCall();
      return false;
    }
  }

  replaceOutgoingAudioTrack(stream) {
    try {
      const newTrack = stream?.getAudioTracks?.()[0];
      if (!newTrack || !this.mediaCall || !this.mediaCall.peerConnection) return;
      const senders = this.mediaCall.peerConnection.getSenders ? this.mediaCall.peerConnection.getSenders() : [];
      const audioSender = senders.find(s => s.track && s.track.kind === 'audio') || senders[0];
      if (audioSender && typeof audioSender.replaceTrack === 'function') {
        audioSender.replaceTrack(newTrack).catch(() => {});
      }
    } catch (e) {}
  }

  muteMicrophone() {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(t => { t.enabled = false; });
    }
    this.isMicOn = false;
    this.setLocalSpeaking(false);
    this.broadcastVoiceState({
      isMicOn: false,
      isSpeaking: false,
      peerId: window.multiplayerManager?.peer?.id || null
    });
    window.soundEngine?.playClick();
  }

  toggleDeafen() {
    this.isDeafened = !this.isDeafened;
    const remoteAudio = document.getElementById('remote-voice-audio');
    if (remoteAudio) {
      remoteAudio.muted = this.isDeafened;
    }
    this.syncVoiceBarUI();
    window.soundEngine?.playClick();
  }

  startVoiceVolumeMeter(stream) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.audioCtx) this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const source = this.audioCtx.createMediaStreamSource(stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 128;
      source.connect(this.analyser);

      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      if (this.analyserInterval) clearInterval(this.analyserInterval);
      this.analyserInterval = setInterval(() => {
        if (!this.isMicOn) {
          this.setLocalSpeaking(false);
          return;
        }

        this.analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;

        const isSpeakingNow = avg > 18;
        if (isSpeakingNow !== this.isLocalSpeaking) {
          this.setLocalSpeaking(isSpeakingNow);
          // Throttled voice packet
          const now = Date.now();
          if (now - this.lastSpeakingNotify > 300) {
            this.broadcastVoiceState({ isMicOn: true, isSpeaking: isSpeakingNow });
            this.lastSpeakingNotify = now;
          }
        }
      }, 100);
    } catch (e) {
      console.warn('[VoiceChat] Audio analyser error:', e);
    }
  }

  setLocalSpeaking(val) {
    this.isLocalSpeaking = !!val;
    const ring = document.getElementById('voice-ring-local');
    const wave = document.getElementById('voice-live-wave');
    const micTriggers = document.querySelectorAll('.btn-game-voice-trigger');

    if (ring) ring.classList.toggle('is-speaking', this.isLocalSpeaking);
    if (wave) wave.classList.toggle('speaking', this.isLocalSpeaking || this.isRemoteSpeaking);

    micTriggers.forEach(btn => {
      btn.classList.toggle('speaking-pulse', this.isLocalSpeaking);
    });

    this.updateInGameBoardHalos(1, this.isLocalSpeaking);
  }

  setRemoteSpeaking(val) {
    this.isRemoteSpeaking = !!val;
    const ring = document.getElementById('voice-ring-remote');
    const wave = document.getElementById('voice-live-wave');

    if (ring) ring.classList.toggle('is-speaking', this.isRemoteSpeaking);
    if (wave) wave.classList.toggle('speaking', this.isLocalSpeaking || this.isRemoteSpeaking);

    this.updateInGameBoardHalos(2, this.isRemoteSpeaking);
  }

  broadcastVoiceState(state) {
    if (window.multiplayerManager && window.multiplayerManager.roomCode) {
      window.multiplayerManager.sendAction('VOICE_STATE', state);
    }
  }

  onReceiveVoiceState(payload) {
    if (!payload) return;

    const mp = window.multiplayerManager;
    if (payload.peerId && typeof payload.peerId === 'string' && mp) {
      if (mp.isHost) {
        mp.guestPeerId = payload.peerId;
      } else {
        mp.hostPeerId = payload.peerId;
      }
    }

    if (typeof payload.isSpeaking === 'boolean') {
      this.setRemoteSpeaking(payload.isSpeaking);
    }

    const remoteStateIcon = document.getElementById('voice-remote-state');
    if (remoteStateIcon) {
      remoteStateIcon.innerHTML = payload.isMicOn
        ? '<i class="fa-solid fa-microphone text-green-400"></i>'
        : '<i class="fa-solid fa-microphone-slash text-slate-400"></i>';
    }

    // If opponent turned on mic and we haven't established audio call yet, ensure listener / call syncs
    if (payload.isMicOn && mp?.peer) {
      this.bindPeerVoiceListener(mp.peer);
      if (this.localStream && (!this.mediaCall || !this.mediaCall.open)) {
        this.connectPeerVoiceCall();
      }
    }
  }

  bindPeerVoiceListener(peer) {
    if (!peer || peer._voiceCallBound) return;
    peer.on('call', (call) => {
      console.log('[VoiceChat] Incoming WebRTC voice call from:', call.peer);
      const mp = window.multiplayerManager;
      if (mp && mp.isHost && call.peer) {
        mp.guestPeerId = call.peer;
      }
      this.mediaCall = call;
      call.on('stream', (remoteStream) => {
        this.attachRemoteStream(remoteStream);
      });
      call.on('close', () => {
        if (this.mediaCall === call) {
          this.mediaCall = null;
          this.isVoiceConnected = false;
          this.syncVoiceBarUI();
        }
      });
      // Answer with real mic if active, otherwise silent audio track so two-way channel opens!
      const answerStream = this.localStream || this.getSilentAudioStream();
      try {
        call.answer(answerStream || undefined);
      } catch (e) {
        try { call.answer(); } catch (err) {}
      }
    });
    peer._voiceCallBound = true;
  }

  // Connects PeerJS MediaCall bidirectionally between room host and guest
  connectPeerVoiceCall() {
    const mp = window.multiplayerManager;
    if (!mp || !mp.peer || mp.peer.destroyed) return;

    this.bindPeerVoiceListener(mp.peer);

    if (!mp.peer.open) {
      if (!this._waitingPeerOpen) {
        this._waitingPeerOpen = true;
        mp.peer.once('open', () => {
          this._waitingPeerOpen = false;
          this.connectPeerVoiceCall();
        });
      }
      return;
    }

    // If an active call is already open, upgrade track rather than dropping the call
    if (this.mediaCall && this.mediaCall.open) {
      if (this.localStream) {
        this.replaceOutgoingAudioTrack(this.localStream);
      }
      return;
    }

    const remotePeerId = mp.isHost
      ? (mp.guestPeerId || mp.conn?.peer || null)
      : (mp.hostPeerId || (mp.roomCode ? `playsphere-${mp.getCleanCode(mp.roomCode)}-host` : null));

    const outgoingStream = this.localStream || this.getSilentAudioStream();
    if (!remotePeerId || !outgoingStream) return;

    try {
      console.log('[VoiceChat] Calling peer for voice audio:', remotePeerId);
      const call = mp.peer.call(remotePeerId, outgoingStream);
      if (call) {
        this.mediaCall = call;
        call.on('stream', (remoteStream) => {
          this.attachRemoteStream(remoteStream);
        });
        call.on('error', (err) => {
          console.warn('[VoiceChat] MediaCall error:', err);
          if (this.mediaCall === call) this.mediaCall = null;
          if (!this._voiceRetryCount || this._voiceRetryCount < 3) {
            this._voiceRetryCount = (this._voiceRetryCount || 0) + 1;
            setTimeout(() => {
              if (this.isMicOn && (!this.mediaCall || !this.mediaCall.open)) {
                this.connectPeerVoiceCall();
              }
            }, 1500);
          }
        });
        call.on('close', () => {
          if (this.mediaCall === call) {
            this.mediaCall = null;
            this.isVoiceConnected = false;
            this.syncVoiceBarUI();
          }
        });
      }
    } catch (e) {
      console.warn('[VoiceChat] Peer call failed:', e);
    }
  }

  attachRemoteStream(stream) {
    if (!stream) return;
    this.remoteStream = stream;
    const audioEl = document.getElementById('remote-voice-audio');
    if (audioEl) {
      audioEl.srcObject = stream;
      audioEl.volume = 1.0;
      audioEl.muted = !!this.isDeafened;
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Browser autoplay block: unlock audio immediately on user's next tap/click
          this.showToastNotification('🔊 Tap anywhere to hear friend\'s voice audio');
          const unlockAudio = () => {
            audioEl.muted = !!this.isDeafened;
            audioEl.play().catch(() => {});
          };
          document.addEventListener('click', unlockAudio, { once: true });
          document.addEventListener('touchstart', unlockAudio, { once: true });
        });
      }
    }
    this.isVoiceConnected = true;
    this.syncVoiceBarUI();
  }

  closeVoiceCall() {
    if (this.mediaCall) {
      try { this.mediaCall.close(); } catch (e) {}
      this.mediaCall = null;
    }
    const audioEl = document.getElementById('remote-voice-audio');
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.srcObject = null;
      } catch (e) {}
    }
    this.remoteStream = null;
    this.isVoiceConnected = false;
    this.setRemoteSpeaking(false);
    this.syncVoiceBarUI();
  }

  // Updates speaking glowing halos on in-game avatars
  updateInGameBoardHalos(slot, isSpeaking) {
    // 1. Ludo Player Pods
    const ludoPod = document.querySelector(slot === 1 ? '.player-pod.pod-is-local' : '.player-pod.pod-is-opp') ||
                    document.getElementById(slot === 1 ? 'ludo-name-red' : 'ludo-name-green');
    ludoPod?.classList.toggle('avatar-speaking-pulse', isSpeaking);

    // 2. Tic-Tac-Toe Player Cards
    const tttCard = document.querySelector(slot === 1 ? '.player-x-card' : '.player-o-card');
    tttCard?.classList.toggle('avatar-speaking-pulse', isSpeaking);

    // 3. Chess Player Boxes
    const chessBox = document.getElementById(slot === 1 ? 'chess-box-bottom' : 'chess-box-top') ||
                     document.querySelector(slot === 1 ? '.chess-bottom-player-pill' : '.chess-top-player-pill');
    chessBox?.classList.toggle('avatar-speaking-pulse', isSpeaking);
  }

  syncVoiceBarUI() {
    const profile = window.gameStorage?.getProfile() || { name: 'You', avatar: '🥷' };
    const myNameEl = document.getElementById('voice-name-local');
    const myAvatarEl = document.getElementById('voice-avatar-local');
    const remoteNameEl = document.getElementById('voice-name-remote');
    const remoteAvatarEl = document.getElementById('voice-avatar-remote');

    if (myNameEl) myNameEl.textContent = profile.name || 'You';
    if (myAvatarEl) myAvatarEl.textContent = profile.avatar || '🥷';

    const opponent = window.multiplayerManager?.isHost
      ? (window.multiplayerManager?.guestName || 'Friend')
      : (window.multiplayerManager?.hostName || 'Host');
    const oppAvatar = window.multiplayerManager?.isHost
      ? (window.multiplayerManager?.guestAvatar || '🦊')
      : (window.multiplayerManager?.hostAvatar || '👑');

    if (remoteNameEl) remoteNameEl.textContent = opponent;
    if (remoteAvatarEl) remoteAvatarEl.textContent = oppAvatar;

    // Mic button
    const btnMic = document.getElementById('btn-toggle-mic');
    if (btnMic) {
      btnMic.className = `btn-voice-toggle mic-btn ${this.isMicOn ? 'active' : 'muted'}`;
      btnMic.innerHTML = this.isMicOn
        ? '<i class="fa-solid fa-microphone"></i> <span class="mic-label">Mic On</span>'
        : '<i class="fa-solid fa-microphone-slash"></i> <span class="mic-label">Muted</span>';
    }

    // Top-bar mic triggers
    document.querySelectorAll('.btn-game-voice-trigger').forEach(btn => {
      btn.className = `btn-icon-action btn-game-voice-trigger ${this.isMicOn ? 'voice-active' : ''}`;
      const isLobbyPill = Boolean(btn.closest('.lobby-chat-voice-actions'));
      const iconHtml = this.isMicOn
        ? '<i class="fa-solid fa-microphone"></i>'
        : '<i class="fa-solid fa-microphone-slash"></i>';
      btn.innerHTML = isLobbyPill
        ? `${iconHtml} <span>${this.isMicOn ? 'Mic On' : 'Voice Mic'}</span>`
        : iconHtml;
      btn.title = this.isMicOn ? 'Microphone Active (Tap to Mute)' : 'Microphone Muted (Tap to Unmute)';
    });

    // Deafen button
    const btnDeafen = document.getElementById('btn-toggle-deafen');
    if (btnDeafen) {
      btnDeafen.className = `btn-voice-toggle deafen-btn ${this.isDeafened ? 'active' : ''}`;
      btnDeafen.innerHTML = this.isDeafened
        ? '<i class="fa-solid fa-volume-xmark"></i>'
        : '<i class="fa-solid fa-volume-high"></i>';
      btnDeafen.title = this.isDeafened ? 'Deafened (Sound Off)' : 'Sound Normal (Tap to Deafen)';
    }

    // Status dot & text
    const statusDot = document.getElementById('voice-status-dot');
    const statusText = document.getElementById('voice-status-text');
    if (statusDot) {
      statusDot.className = `voice-pulse-dot ${this.isMicOn ? '' : 'muted'}`;
    }
    if (statusText) {
      statusText.textContent = this.isMicOn
        ? (this.isVoiceConnected ? '🟢 Voice Channel: Connected' : '🟡 Voice Channel: Ready')
        : '⚪ Voice Channel: Mic Muted';
    }
  }

  escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

// Global instance
window.chatVoiceManager = new ChatVoiceManager();
document.addEventListener('DOMContentLoaded', () => {
  window.chatVoiceManager.init();
});
