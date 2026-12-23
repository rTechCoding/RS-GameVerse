# 🎮 PlaySphere (GameVerse) — Professional Multi-Game Gaming App

An authentic, modern, mobile-first **Multi-Game Gaming Application** featuring realistic vector **Ludo**, **Tournament Chess**, and **Neon Tic-Tac-Toe**, backed by peer-to-peer WebRTC multiplayer & room sharing, voice & emoji chat, an Auth & Email OTP system, Light/Dark themes, local vendor bundling, and an anti-cheat Security Shield. 

---
 
## ✨ Key Features

### 📱 1. Curved Animated Footer Navigation & Responsive Layout
- **Curved Wave-Notch Bottom Bar (`#app-bottom-nav`)**:
  - 5 clean outline SVG tabs (**Home**, **Games**, **Stats**, **Leaderboard**, **Profile**) with an animated SVG wave dome (`#nav-wave-bump`) that glides smoothly to the active tab.
  - Tactile click spring (`navCircleSpring`), icon pop (`navIconPop`), and ripple ring (`navClickRipple`) animations.
  - Distinct high-contrast active color themes in **Light Mode** (Royal Blue → Indigo gradient) and **Dark Mode** (Sky Cyan → Royal Blue gradient), automatically hidden inside active game arenas (`body.in-game-screen`).
- **Zero-Scroll Game Viewports & Bezel/Desktop Modes**:
  - Toggle seamlessly between **Mobile Bezel Mode** and **Expanded Desktop View** (`#btn-toggle-frame`).
  - Dynamic 1:1 Chessboard autoscaling (`fitBoardToScreen()`), non-colliding board coordinates, and single-screen fit across Ludo, Chess, and Tic-Tac-Toe.

---

### 🔐 2. Authentication, Guest ID & Real Human Friends (`auth.js`, `email-otp.js`)
- **Post-Loader Login & Sign-Up Screen**:
  - Email & Password authentication (8-character minimum password validation).
  - **4-Digit Email OTP Verification** via `email-otp.js` (supports Webhook, EmailJS REST API, FormSubmit over `http/https`, plus Test OTP fallback on `file://`).
  - One-tap **Guest ID** mode (`GUEST-XXXX` / `GV-XXXX`) and quick social sign-in UI.
- **Verified Human-Only Friends & Challenges**:
  - Bot and seeded fake friend requests are blocked by `SecurityShield.isValidHumanFriendEntry()`.
  - Real players can share Player IDs, send/accept/decline friend requests, see live online/offline status, send direct **Friend Challenges** (`Accept & Open Game` / `Decline`), and invite non-friend human opponents in-game.
- **Interactive Game Notifications**:
  - Timestamped notifications showing date & time, swipe right-to-left delete confirmation, and `"Mark All as Read"` (converts highlight to read state without auto-deletion).

---

### 🎲 3. Real 3D Vector Ludo (`ludo.js`)
- **Authentic Vector Board**:
  - 4 colored corner yards with white rounded boxes and pawn sockets, central home triangles, and safe star squares.
  - Supports **2–4 Players** (Single & Double token formats) and **2v2 Team Mode**, vs smart tactical AI bots (`evaluateBotMoveScore`) or online friends.
- **Full Official Rules**:
  - Roll a `6` to exit yard, bonus rolls on `6`, captures, and reaching home, plus smart dice pacing (`getSmartDiceValue`) and step-by-step animated pawn movement.

---

### ♟️ 4. Tournament Chess (`chess.js`)
- **Authentic Staunton Vector Pieces**:
  - Custom SVG Chess pieces with legal move indicators, capture highlights, check warnings, promotion support, Undo move, Resign, and scrolling move history.
- **Competitive AI Engine**:
  - Alpha-beta minimax search (`alphaBeta`) with move ordering and quiescence search (`quiescenceSearch`), paired with dual countdown clocks (`10:00` default / configurable timer).

---

### ❌⭕ 5. Neon Grid Tic-Tac-Toe (`tictactoe.js`)
- Glowing 3×3 grid with animated `X` and `O` symbols, score tracker (`Wins`, `Draws`, `Losses`), unbeatable **Minimax AI** (`getBestMoveMinimax`), local Pass & Play, and live online duels.

---

### 💬 6. Real-Time Esports Chat, 3D Emoji Bursts & Voice Chat (`chat-voice.js`)
- **In-Game Chat Modal (`#modal-game-chat`)**:
  - Quick-chat phrases, categorized 3D Apple-style emoji drawer (`Faces`, `Love`, `Hands`, `Vibes`), and one-tap quick reaction pills.
  - Floating bottom-to-top emoji animations across left, center, and right screen zones plus in-game avatar speech bubbles.
- **WebRTC Voice Chat**:
  - Bidirectional `PeerJS` `MediaCall` audio routing with mute/unmute toggle, Web Audio level detection (`AudioContext` analyser) driving speaking halos on player avatars, and a safe fallback when mic hardware is unavailable.

---

### 🌐 7. Online Room Sync & Rematch Flow (`multiplayer.js`, `app.js`)
- **Instant 6-Character Room Codes & Direct Links** (`?game=...&room=...`) with WhatsApp / clipboard sharing.
- **Hybrid Real-Time Sync**:
  - `BroadcastChannel` + local storage sync for instant multi-tab play, alongside PeerJS WebRTC P2P (`assets/vendor/peerjs.min.js`) and `ntfy.sh` cloud relay with offline checks and exponential backoff.
- **Unified Game Over & Online Rematch (`#modal-game-over`)**:
  - Clean Game Over dialog (`Play Again` / `Rematch`, `New Setup`, `Back to Home`) with online Rematch request/accept/decline handling (bottom post-game dock kept hidden).
- **Bottom-Left Quick Controls (FAB)**:
  - Compact sliders toggle (`#floating-game-controls`) revealing Restart & Fullscreen buttons during active matches.

---

### 🎨 8. Studio Themes, Light/Dark Modes & Clean Console Diagnostics
- **Light Mode (Default) & Dark Mode**:
  - Authentic Light Mode wallpapers (`bg_light_radiant.jpg`, `bg_light_blue_streak.jpg`, `bg_light_blue_wave.jpg`) paired with WCAG-checked text contrast across all 9 screens (`Home`, `Games`, `Stats`, `Leaderboard`, `Profile`, `Settings`, `Ludo`, `Tic-Tac-Toe`, `Chess`).
- **Studio Background Customizer (`bg-customizer.js`)**:
  - Animated Home background canvas presets, custom card/header gradients, and Dark/Light theme switching.
- **Zero-Tracking-Warning Local Vendor Assets**:
  - `peerjs@1.5.4` and `Font Awesome 6.4.0` are bundled locally under `assets/vendor/`, avoiding third-party CDN Tracking Prevention warnings.
  - User-gesture-gated `AudioContext` initialization (`audio.js`) and muted video loader startup (`app.js`) keep browser DevTools clean of autoplay and audio warnings.

---

### 🛡️ 9. Standalone Security Shield (`security-shield.js`)
- **XSS & URI Sanitization**: HTML escaping, BiDi/control character stripping, URL parameter sanitization, and blocking `javascript:` / `vbscript:` / `data:image/svg` payloads.
- **Prototype Pollution & JSON Guard**: Strips `__proto__`, `constructor`, and `prototype` keys recursively.
- **Storage Integrity Checksum**: Signs local storage state (`aura_game_hub_data_v1`) and enforces bounds on coins, gems, XP, levels (starting at `Level 0` for new players), and stats.
- **Multiplayer Firewall & DOM Watchdog**: Strict action whitelist (`ALLOWED_ACTIONS`), 24 KB packet cap, rate limiting, game move/dice bounds verification, clickjacking frame-buster, and `MutationObserver` injection guard.

---

## 📁 Project Structure

```text
UI-UX Degine/app-game/
├── index.html                        # Main app shell, screens, modals & curved bottom nav
├── README.md                         # Project documentation
└── assets/
    ├── css/
    │   ├── style.css                 # Core responsive layout, themes, games & footer styles
    │   ├── auth.css                  # Login, Sign-Up, Email OTP & friend/notification UI
    │   ├── bg-customizer.css         # Background & Card Styles Studio styles
    │   └── chat-voice.css            # Esports chat modal, emoji drawer & voice halo UI
    ├── js/
    │   ├── security-shield.js        # Anti-hacker XSS, tamper, packet firewall & DOM watchdog
    │   ├── audio.js                  # Gesture-gated Web Audio procedural SFX & music engine
    │   ├── confetti.js               # Celebratory particle confetti
    │   ├── storage.js                # LocalStorage persistence, XP/Level 0 & notifications
    │   ├── multiplayer.js            # WebRTC PeerJS, BroadcastChannel & cloud relay sync
    │   ├── chat-voice.js             # In-game chat, floating emoji bursts & WebRTC voice
    │   ├── avatars.js                # SVG player avatars
    │   ├── tictactoe.js              # Tic-Tac-Toe engine & Minimax AI
    │   ├── chess.js                  # Tournament Chess engine, alpha-beta AI & autoscaling
    │   ├── ludo.js                   # Vector Ludo engine, 3D dice & tactical bot AI
    │   ├── piece-guide.js            # Interactive piece movement rules & guide
    │   ├── rtechcoding-header.js     # Animated header canvas integration
    │   ├── bg-customizer.js          # Studio theme & animated backdrop customizer
    │   ├── email-otp.js              # Email OTP delivery service (EmailJS / FormSubmit / Test)
    │   ├── auth.js                   # Auth, Guest ID, human friend requests & challenges
    │   └── app.js                    # Router, curved nav wave controller, modals & game flow
    ├── vendor/
    │   ├── peerjs.min.js             # Local PeerJS v1.5.4 bundle
    │   └── fontawesome/              # Local Font Awesome 6.4.0 CSS & webfonts
    ├── images/                       # Wallpapers, game cards, login artwork & brand assets
    ├── banner-slider-video.mp4       # Home carousel promo video
    └── game-loader-video.mp4         # App intro splash video
```

---

## 🚀 How to Run & Play

1. **Open Directly**: Open [index.html](file:///c:/Users/91821/.gemini/antigravity/scratch/all_rahat_project/UI-UX%20Degine/app-game/index.html) in Chrome, Edge, Firefox, or Safari.
2. **Or Serve Locally** (recommended for live Email OTP & cross-device testing):
   ```bash
   python -m http.server 8080
   # Open http://localhost:8080/UI-UX%20Degine/app-game/index.html
   ```
3. **Play Solo or With Friends**:
   - Sign in with Email + 4-digit OTP, or tap **Login via Guest ID** for instant access.
   - Launch **Ludo**, **Tic-Tac-Toe**, or **Chess** vs AI Bots, Local Pass & Play, or share a 6-character Room Code / direct invite link with a friend.
