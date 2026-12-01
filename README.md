# 🎮 PlaySphere (GameVerse) — Professional Multi-Game Gaming App (v4.0 Pro)

An authentic, modern, and production-ready **Multi-Game Gaming Application** built with a mobile-first app UI/UX, accurate realistic boards, peer-to-peer multiplayer room codes & shareable links, real-time voice chat, in-game esports messaging & floating emoji bursts, 3D animations, sound synthesis, and computer AI.

---

## 🌟 What's New in v4.0 Pro

### 📱 1. Ultra-Responsive Screen Fitting & Zero-Scroll Layout
- **100% Screen Height Fit**: Eliminated vertical scroll traps across all games. The active game viewport dynamically locks to `height: 100%; overflow: hidden;` so boards, player cards, timers, and action buttons are always in full view without requiring manual scrolling.
- **Dynamic 1:1 Chessboard Autoscaling**:
  - Automatically calculates maximum available square dimensions (`Math.min(availWidth, availHeight, maxCap)`) based on real-time screen viewport and player cards.
  - Sits comfortably between player cards with 1:1 aspect ratio on any device (iPhone SE, Galaxy Fold, iPad, Ultra-wide displays).
- **Non-Colliding Board Coordinates**:
  - Rank numbers (`1–8`) and file letters (`a–h`) styled with `z-index: 3`, high-contrast wood tones, and subtle drop-shadows.
  - Scaled piece footprint (`78%`) ensures pieces never collide with or obscure corner coordinates.
- **High-Contrast Player Cards**:
  - Emerald green active turn glow for local player; amber glow for opponent.
  - High-contrast white typography (`#f8fafc`) eliminating dark-on-dark readability issues.

---

### 🎛️ 2. Bottom-Left Floating Action Controls (FAB)
- **Compact Quick-Actions Toggle**:
  - Sleek circular trigger icon positioned at the bottom-left of the screen, active only during games (`body.in-game-screen`).
  - Smooth 90° rotation and cyan glow indicator when expanded.
- **Side-by-Side Dual Action Buttons**:
  - **Restart Button** (`fa-rotate-right`): Triggers the contextual restart confirmation dialog for the active game (Ludo match reset, Tic-Tac-Toe round reset, Chess rematch/board reset).
  - **Fullscreen Button** (`fa-expand` / `fa-compress`): Toggles document fullscreen mode with automatic icon state synchronization.
  - Styled with royal blue gradients, glowing light-blue borders, and drop-shadows matching native mobile gaming consoles.
  - Collapses smoothly on trigger tap, outside clicks, or pressing `Escape`.

---

### 💬 3. Real-Time Esports Chat & 3D Reaction Bursts
- **Match Chat Drawer (`#modal-game-chat`)**:
  - Accessible via top-bar header button across Ludo, Tic-Tac-Toe, Chess, and the matchmaking lobby.
  - Fast gaming quick-chat chips (*"Good game!"*, *"Nice move!"*, *"Rematch?"*).
- **Categorized 3D Apple-Style Emoji Picker**:
  - Drawer tabs: 😀 Faces, ❤️ Love, 🙌 Hands, 🔥 Vibes.
  - Accurate cursor text insertion into message inputs.
- **One-Tap Quick Reaction Bar**:
  - Instant reaction pills (🔥, 👏, 😂, ❤️, 🎉, 💀, 👑, ⚡).
  - Triggers **Instagram-style floating particle bursts** that float from bottom to top across left, center, and right zones with natural sway, rotation, and automatic cleanup.
- **In-Game Avatar Speech Bubbles**:
  - Messages and emoji reactions pop up directly above player avatars on active boards (Ludo player pods, Tic-Tac-Toe scorecards, Chess boxes).

---

### 🎙️ 4. Real-Time WebRTC Voice Chat
- **One-Tap Microphone Toggle**:
  - Top-bar mic button across every game allowing instantaneous microphone mute/unmute.
- **WebRTC Peer-to-Peer Audio Calls**:
  - Direct P2P audio stream routing via WebRTC (`#remote-voice-audio`) with deafen/mute controls.
- **Speaking Wave Halo Pulse**:
  - Real-time Web Audio Analyser detects voice levels and pulses glowing green/amber halo rings on speaking players' avatars across all 3 games.
- **Hardware-Free Fallback**:
  - Gracefully falls back to simulated voice mode if hardware mic permissions are unavailable or denied, ensuring zero console exceptions.

---

### 🌐 5. Instant Multiplayer & Room Code Sharing
- **6-Character Room Codes & Direct Links**:
  - Instant room generation (e.g. `57ESXW`) with direct URL invites (`?game=ludo&room=57ESXW`).
  - Guests open the link and land directly in the lobby with custom name and avatar entry.
- **Dual-Channel Synchronization**:
  - Uses `BroadcastChannel` and cross-tab storage detection for zero-latency local play, combined with public relay fallback.
  - Live friend connection status with automated ping/pong keep-alive heartbeats.

---

### 🎲 6. Real 3D Vector Ludo
- **Authentic Vector Board**:
  - 4 solid corner yards with inner white rounded boxes and 4 colored pawn sockets.
  - Center home diamond with 4 colored triangles meeting at golden trophy crest.
  - Official safe cells: 4 start cells + 4 star safe zones (`[0, 8, 13, 21, 26, 34, 39, 47]`).
- **Pawn Capture & Kill Rules**:
  - Landing on opponent pawns kills them back to their yard socket and grants an immediate extra turn.
  - Roll a 6 to exit yard; extra rolls on 6, captures, and home goals.
- **3D Rolling Tray Stadium**:
  - Rotating 3D dice cube with physics and full-width one-tap roll buttons.

---

### ♟️ 7. Tournament Wooden Chess
- **Authentic Staunton Vector Pieces**:
  - Custom high-detail SVGs for King, Queen, Rook, Bishop, Knight, and Pawn.
  - 3D piece elevation on selection with emerald legal move dots and crimson capture rings.
- **Tournament Tools**:
  - Dual 10-minute countdown timers, undo last move, match resignation, and live move history scroll list.
  - Pulse check warning on King when under attack.

---

### ❌⭕ 8. Neon Grid Tic-Tac-Toe
- **Cyberpunk Neon Arena**:
  - Frosted-glass 3×3 grid with glowing neon borders.
  - Animated electric cyan `X` and sunset rose `O` glyphs.
  - Unbeatable Minimax AI bot mode, PvP, and real-time multiplayer duels.

---

### 🎨 9. Studio Background & Theme Customizer
- **Animated Canvas Particles**:
  - 5 interactive presets: Vibrant, Cyber, Cyberpunk, Obsidian, and Cosmic.
  - Dynamic gradient pickers for Home Wallpaper, Cards, and Navigation bars.
  - Instant Light Mode and Dark Mode support with synchronized theme toggles.

---

### 🛡️ 10. Separate Anti-Hacker & Anti-Cheat Security Shield (`security-shield.js`)
- **XSS & HTML/URI Injection Defense**: Strict HTML entity escaping, Unicode BiDi override stripping, URL parameter sanitization, and SVG/script image upload blocking across chat, player pods, avatars, and invite modals.
- **Prototype Pollution & Safe JSON Guard**: Deep-strips `__proto__`, `constructor`, and `prototype` keys from JSON payloads, storage objects, and network frames.
- **LocalStorage Integrity Protection**: Signs persistent storage (`aura_game_hub_data_v1`) with an anti-tamper integrity checksum and enforces numeric bounds on coins, gems, XP, levels, and match stats.
- **Multiplayer Packet Firewall & Anti-Cheat**: Enforces a strict multiplayer action whitelist, packet size limits, sliding-window anti-flood rate limiting, and coordinate/dice bounds checks for Ludo, Chess, and Tic-Tac-Toe.
- **Clickjacking & Runtime DOM Watchdog**: Cross-origin frame-busting defense, drag-drop payload filtering, Self-XSS console warnings, and a `MutationObserver` watchdog blocking unauthorized `<script>` or `<iframe>` injections.

---

## 📁 Project Structure

```text
UI-UX Degine/app-game/
├── index.html                   # Main application entry point & screens
├── README.md                    # Project documentation & release notes
└── assets/
    ├── css/
    │   ├── style.css            # Core responsive UI, game screens & floating controls
    │   └── chat-voice.css       # Esports chat modal, emoji drawer & voice wave styles
    ├── js/
    │   ├── security-shield.js   # Standalone anti-hacker, XSS, anti-cheat & tamper guard
    │   ├── app.js               # Application router, modals, fullscreen & FAB controls
    │   ├── ludo.js              # Vector Ludo game engine, rules & 3D dice physics
    │   ├── chess.js             # Tournament Chess engine, piece SVGs & autoscaling
    │   ├── tictactoe.js         # Tic-Tac-Toe engine & Minimax AI bot
    │   ├── chat-voice.js        # Esports chat, 3D emojis, floating bursts & WebRTC voice
    │   ├── multiplayer.js       # P2P room codes, invite links & network sync
    │   ├── audio.js             # Web Audio API procedural sound synthesizer
    │   ├── avatars.js           # GameVerse 3D avatar generator
    │   ├── confetti.js          # Fullscreen celebratory particle confetti
    │   ├── storage.js           # LocalStorage settings, profile & statistics
    │   ├── bg-customizer.js     # Background & particle canvas studio
    │   ├── piece-guide.js       # Interactive piece movement simulator
    │   └── rtechcoding-header.js# Dynamic brand header integration
    └── images/                  # Game backgrounds, icons & assets
```

---

## 🚀 How to Run & Play

1. Open [`index.html`](file:///c:/Users/91821/.gemini/antigravity/scratch/all_rahat_project/UI-UX%20Degine/app-game/index.html) directly in any modern browser (Chrome, Edge, Firefox, Safari, Brave).
2. Or serve via any local static server:
   ```bash
   # Using VS Code Live Server extension, or Python:
   python -m http.server 8080
   # Open http://localhost:8080 in your browser
   ```
3. **Multiplayer Play**:
   - Tap **Play with Friends** $\rightarrow$ **Create Room**.
   - Copy the share link or room code and send to a friend.
   - Enjoy real-time board gameplay, in-game chat, and voice calls!
