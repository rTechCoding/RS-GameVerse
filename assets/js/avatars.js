/**
 * GameVerse High-Quality Cartoon Vector Avatars 
 * Authentic Styling Matching GameVerse mobile App designs.
 */

window.GameVerseAvatars = (function () {
  const avatars = {
    boy_hoodie: `
      <svg viewBox="0 0 100 100" class="gv-avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="bg-hoodie" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#3b82f6"/>
            <stop offset="100%" stop-color="#1e3a8a"/>
          </radialGradient>
          <linearGradient id="skin-1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fde047"/>
            <stop offset="100%" stop-color="#f59e0b"/>
          </linearGradient>
          <linearGradient id="hoodie-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#1d4ed8"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#bg-hoodie)"/>
        <!-- Body / Blue Hoodie -->
        <path d="M 22 100 C 22 76, 34 70, 50 70 C 66 70, 78 76, 78 100 Z" fill="url(#hoodie-grad)"/>
        <!-- Hoodie Collar & Strings -->
        <path d="M 38 72 Q 50 82 62 72 Q 50 88 38 72 Z" fill="#1e40af"/>
        <line x1="45" y1="78" x2="44" y2="92" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
        <line x1="55" y1="78" x2="56" y2="92" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
        <!-- Neck -->
        <rect x="44" y="58" width="12" height="14" rx="3" fill="#eab308"/>
        <!-- Head -->
        <ellipse cx="50" cy="46" rx="20" ry="22" fill="#fde047"/>
        <!-- Ears -->
        <circle cx="30" cy="47" r="5" fill="#fde047"/>
        <circle cx="70" cy="47" r="5" fill="#fde047"/>
        <!-- Hair (Modern Quiff) -->
        <path d="M 28 42 C 28 26, 42 20, 52 20 C 68 20, 72 30, 72 40 C 68 35, 60 32, 50 32 C 40 32, 32 36, 28 42 Z" fill="#1e293b"/>
        <path d="M 36 28 C 44 18, 62 20, 68 28 C 60 22, 45 22, 36 28 Z" fill="#0f172a"/>
        <!-- Eyebrows -->
        <path d="M 38 38 Q 43 36 46 39" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M 54 39 Q 57 36 62 38" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <!-- Eyes -->
        <circle cx="42" cy="45" r="3" fill="#0f172a"/>
        <circle cx="43" cy="44" r="1" fill="#ffffff"/>
        <circle cx="58" cy="45" r="3" fill="#0f172a"/>
        <circle cx="59" cy="44" r="1" fill="#ffffff"/>
        <!-- Nose -->
        <path d="M 50 46 Q 51 51 49 52" stroke="#d97706" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        <!-- Smile -->
        <path d="M 43 56 Q 50 63 57 56" stroke="#b45309" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      </svg>
    `,

    boy_glasses: `
      <svg viewBox="0 0 100 100" class="gv-avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="bg-glasses" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#10b981"/>
            <stop offset="100%" stop-color="#064e3b"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#bg-glasses)"/>
        <!-- Shirt -->
        <path d="M 22 100 C 22 78, 34 72, 50 72 C 66 72, 78 78, 78 100 Z" fill="#0284c7"/>
        <path d="M 42 72 L 50 84 L 58 72 Z" fill="#0369a1"/>
        <!-- Neck -->
        <rect x="44" y="58" width="12" height="16" rx="3" fill="#f59e0b"/>
        <!-- Head -->
        <ellipse cx="50" cy="46" rx="20" ry="22" fill="#fde047"/>
        <!-- Ears -->
        <circle cx="30" cy="47" r="5" fill="#fde047"/>
        <circle cx="70" cy="47" r="5" fill="#fde047"/>
        <!-- Hair -->
        <path d="M 29 40 C 29 25, 42 22, 52 22 C 68 22, 71 30, 71 40 C 67 34, 59 32, 50 32 C 40 32, 33 35, 29 40 Z" fill="#18181b"/>
        <!-- Eyebrows -->
        <path d="M 37 36 Q 42 34 47 37" stroke="#18181b" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M 53 37 Q 58 34 63 36" stroke="#18181b" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <!-- Glasses Frames -->
        <rect x="36" y="40" width="12" height="11" rx="3.5" fill="none" stroke="#09090b" stroke-width="2.5"/>
        <rect x="52" y="40" width="12" height="11" rx="3.5" fill="none" stroke="#09090b" stroke-width="2.5"/>
        <line x1="48" y1="44" x2="52" y2="44" stroke="#09090b" stroke-width="2.5"/>
        <line x1="31" y1="43" x2="36" y2="43" stroke="#09090b" stroke-width="2"/>
        <line x1="64" y1="43" x2="69" y2="43" stroke="#09090b" stroke-width="2"/>
        <!-- Eyes -->
        <circle cx="42" cy="45" r="2.5" fill="#09090b"/>
        <circle cx="58" cy="45" r="2.5" fill="#09090b"/>
        <!-- Smile -->
        <path d="M 44 56 Q 50 62 56 56" stroke="#b45309" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      </svg>
    `,

    girl_wavy: `
      <svg viewBox="0 0 100 100" class="gv-avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="zoya-bg-grad" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#1e1b4b"/>
            <stop offset="100%" stop-color="#020617"/>
          </radialGradient>
          <radialGradient id="zoya-skin" cx="45%" cy="38%" r="65%">
            <stop offset="0%" stop-color="#fff1ee"/>
            <stop offset="60%" stop-color="#fed7aa"/>
            <stop offset="100%" stop-color="#fbcfe8"/>
          </radialGradient>
          <linearGradient id="zoya-hair" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#5c2612"/>
            <stop offset="100%" stop-color="#2d1206"/>
          </linearGradient>
          <linearGradient id="zoya-headband" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#ec4899"/>
            <stop offset="50%" stop-color="#f43f5e"/>
            <stop offset="100%" stop-color="#db2777"/>
          </linearGradient>
          <linearGradient id="zoya-shirt" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#f43f5e"/>
            <stop offset="100%" stop-color="#be123c"/>
          </linearGradient>
        </defs>
        <!-- Background -->
        <circle cx="50" cy="50" r="48" fill="url(#zoya-bg-grad)"/>
        <!-- Wavy Back Hair Layers -->
        <path d="M 22 56 C 14 74, 18 92, 32 98 C 38 92, 36 78, 30 68 Z" fill="url(#zoya-hair)"/>
        <path d="M 78 56 C 86 74, 82 92, 68 98 C 62 92, 64 78, 70 68 Z" fill="url(#zoya-hair)"/>
        <!-- Pink Shirt / Dress -->
        <path d="M 22 100 C 22 78, 34 74, 50 74 C 66 74, 78 78, 78 100 Z" fill="url(#zoya-shirt)"/>
        <path d="M 40 74 Q 50 83 60 74 Z" fill="#fecdd3"/>
        <!-- Neck -->
        <rect x="44" y="60" width="12" height="15" rx="3" fill="url(#zoya-skin)"/>
        <!-- Face/Head -->
        <ellipse cx="50" cy="48" rx="21" ry="23" fill="url(#zoya-skin)"/>
        <!-- Pink Headband across hair -->
        <path d="M 24 45 C 24 23, 76 23, 76 45" fill="none" stroke="url(#zoya-headband)" stroke-width="5" stroke-linecap="round"/>
        <!-- Glossy Highlight on Headband -->
        <path d="M 30 34 C 38 25, 62 25, 70 34" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.6"/>
        <!-- Front Curly Bangs / Hair Fringe -->
        <path d="M 25 43 C 25 22, 42 16, 52 16 C 68 16, 75 25, 75 43 C 70 32, 62 30, 52 30 C 42 30, 32 34, 25 43 Z" fill="url(#zoya-hair)"/>
        <path d="M 34 32 C 40 22, 58 24, 66 32 C 58 26, 45 26, 34 32 Z" fill="#3b1505"/>
        <path d="M 23 45 Q 26 58 22 65 Q 28 62 30 52 Z" fill="url(#zoya-hair)"/>
        <!-- Cheeks -->
        <ellipse cx="34" cy="54" rx="4.5" ry="2.8" fill="#fb7185" opacity="0.5"/>
        <ellipse cx="66" cy="54" rx="4.5" ry="2.8" fill="#fb7185" opacity="0.5"/>
        <!-- Big Expressive 3D Eyes -->
        <ellipse cx="39" cy="48" rx="3.5" ry="4.5" fill="#2d1206"/>
        <ellipse cx="61" cy="48" rx="3.5" ry="4.5" fill="#2d1206"/>
        <!-- Eye Catchlights -->
        <circle cx="40.5" cy="46.5" r="1.8" fill="#ffffff"/>
        <circle cx="38" cy="50" r="0.9" fill="#ffffff"/>
        <circle cx="62.5" cy="46.5" r="1.8" fill="#ffffff"/>
        <circle cx="60" cy="50" r="0.9" fill="#ffffff"/>
        <!-- Cute Eyebrows -->
        <path d="M 34 40 Q 39 37 44 40" stroke="#3b1505" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M 56 40 Q 61 37 66 40" stroke="#3b1505" stroke-width="2" stroke-linecap="round" fill="none"/>
        <!-- Small Nose -->
        <path d="M 50 50 Q 51 53 49 53" stroke="#f43f5e" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.7"/>
        <!-- Warm Happy Smile -->
        <path d="M 44 57 Q 50 63 56 57" stroke="#e11d48" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      </svg>
    `,

    boy_collar: `
      <svg viewBox="0 0 100 100" class="gv-avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="bg-collar" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#60a5fa"/>
            <stop offset="100%" stop-color="#1d4ed8"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#bg-collar)"/>
        <!-- Shirt -->
        <path d="M 22 100 C 22 78, 34 72, 50 72 C 66 72, 78 78, 78 100 Z" fill="#3b82f6"/>
        <path d="M 40 72 L 50 86 L 60 72 Z" fill="#1e40af"/>
        <!-- Neck -->
        <rect x="44" y="58" width="12" height="16" rx="3" fill="#f59e0b"/>
        <!-- Head -->
        <ellipse cx="50" cy="46" rx="20" ry="22" fill="#fde047"/>
        <!-- Ears -->
        <circle cx="30" cy="47" r="5" fill="#fde047"/>
        <circle cx="70" cy="47" r="5" fill="#fde047"/>
        <!-- Hair -->
        <path d="M 28 42 C 28 26, 42 20, 52 20 C 68 20, 72 30, 72 40 C 67 35, 59 32, 50 32 C 40 32, 33 36, 28 42 Z" fill="#1e293b"/>
        <!-- Eyebrows -->
        <path d="M 37 38 Q 42 36 46 39" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M 54 39 Q 58 36 63 38" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <!-- Eyes -->
        <circle cx="42" cy="45" r="3" fill="#0f172a"/>
        <circle cx="43" cy="44" r="1" fill="#ffffff"/>
        <circle cx="58" cy="45" r="3" fill="#0f172a"/>
        <circle cx="59" cy="44" r="1" fill="#ffffff"/>
        <!-- Smile -->
        <path d="M 43 56 Q 50 63 57 56" stroke="#b45309" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      </svg>
    `,

    cyber_ninja: `
      <svg viewBox="0 0 100 100" class="gv-avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="bg-ninja" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#090d29"/>
          </radialGradient>
          <linearGradient id="visor-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#00f0ff"/>
            <stop offset="100%" stop-color="#7000ff"/>
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#bg-ninja)"/>
        <!-- Ninja Hood / Mask -->
        <path d="M 22 100 C 22 75, 34 70, 50 70 C 66 70, 78 75, 78 100 Z" fill="#0f172a"/>
        <ellipse cx="50" cy="46" rx="22" ry="24" fill="#0f172a"/>
        <!-- Face Opening -->
        <ellipse cx="50" cy="45" rx="14" ry="11" fill="#1e293b"/>
        <!-- Cyber Visor / Eyes -->
        <rect x="38" y="41" width="24" height="7" rx="3.5" fill="url(#visor-grad)"/>
        <line x1="40" y1="44.5" x2="60" y2="44.5" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>
        <!-- Headband Badge -->
        <rect x="44" y="27" width="12" height="5" rx="2" fill="#00f0ff"/>
      </svg>
    `,

    gamer_girl: `
      <svg viewBox="0 0 100 100" class="gv-avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="bg-ggirl" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#f43f5e"/>
            <stop offset="100%" stop-color="#4c0519"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#bg-ggirl)"/>
        <!-- Pink Gamer Headset -->
        <path d="M 24 48 C 24 24, 76 24, 76 48" fill="none" stroke="#ec4899" stroke-width="5" stroke-linecap="round"/>
        <rect x="20" y="44" width="8" height="15" rx="4" fill="#f43f5e"/>
        <rect x="72" y="44" width="8" height="15" rx="4" fill="#f43f5e"/>
        <!-- Hair -->
        <path d="M 28 44 C 28 26, 42 22, 50 22 C 68 22, 72 32, 72 44 C 67 36, 60 34, 50 34 C 40 34, 33 36, 28 44 Z" fill="#831843"/>
        <!-- Head & Face -->
        <ellipse cx="50" cy="48" rx="19" ry="21" fill="#fed7aa"/>
        <circle cx="42" cy="47" r="2.8" fill="#4c0519"/>
        <circle cx="58" cy="47" r="2.8" fill="#4c0519"/>
        <path d="M 44 56 Q 50 62 56 56" stroke="#e11d48" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <!-- Mic -->
        <path d="M 24 54 Q 28 66 38 66" fill="none" stroke="#ec4899" stroke-width="2.5" stroke-linecap="round"/>
        <circle cx="39" cy="66" r="2.5" fill="#f43f5e"/>
      </svg>
    `,

    golden_king: `
      <svg viewBox="0 0 100 100" class="gv-avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="bg-king" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#fbbf24"/>
            <stop offset="100%" stop-color="#451a03"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#bg-king)"/>
        <!-- Cape -->
        <path d="M 22 100 C 22 75, 34 70, 50 70 C 66 70, 78 75, 78 100 Z" fill="#78350f"/>
        <!-- Head -->
        <ellipse cx="50" cy="50" rx="19" ry="21" fill="#fde047"/>
        <!-- Beard -->
        <path d="M 36 54 C 36 68, 64 68, 64 54 C 58 64, 42 64, 36 54 Z" fill="#b45309"/>
        <!-- Eyes & Smile -->
        <circle cx="43" cy="48" r="2.5" fill="#451a03"/>
        <circle cx="57" cy="48" r="2.5" fill="#451a03"/>
        <path d="M 45 57 Q 50 61 55 57" stroke="#78350f" stroke-width="2" stroke-linecap="round" fill="none"/>
        <!-- Gold Crown with Gems -->
        <path d="M 32 36 L 35 22 L 43 30 L 50 18 L 57 30 L 65 22 L 68 36 Z" fill="#f59e0b" stroke="#d97706" stroke-width="1.5"/>
        <circle cx="50" cy="27" r="2" fill="#ef4444"/>
        <circle cx="39" cy="30" r="1.5" fill="#3b82f6"/>
        <circle cx="61" cy="30" r="1.5" fill="#10b981"/>
      </svg>
    `,

    robot_neon: `
      <svg viewBox="0 0 100 100" class="gv-avatar-svg" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="bg-robot" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#06b6d4"/>
            <stop offset="100%" stop-color="#022c22"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#bg-robot)"/>
        <!-- Antenna -->
        <line x1="50" y1="20" x2="50" y2="30" stroke="#00f0ff" stroke-width="3"/>
        <circle cx="50" cy="18" r="4" fill="#00f0ff"/>
        <!-- Head Chassis -->
        <rect x="30" y="30" width="40" height="34" rx="8" fill="#0f172a" stroke="#00f0ff" stroke-width="2"/>
        <!-- Glowing LED Eyes -->
        <rect x="37" y="40" width="9" height="7" rx="3" fill="#00f0ff"/>
        <rect x="54" y="40" width="9" height="7" rx="3" fill="#00f0ff"/>
        <!-- Digital Mouth -->
        <line x1="41" y1="55" x2="59" y2="55" stroke="#10b981" stroke-width="3" stroke-linecap="round"/>
      </svg>
    `
  };

  return {
    get(key) {
      if (avatars[key]) return avatars[key];
      // Map common avatars, colors, or legacy keys to high quality vector SVGs
      if (key === 'red' || key === 'host' || key === 'hoodie') return avatars.boy_hoodie;
      if (key === 'green' || key === 'guest') return avatars.boy_glasses;
      if (key === 'yellow') return avatars.girl_wavy;
      if (key === 'blue' || key === 'casual') return avatars.boy_collar;
      if (key === 'cyber_ninja' || key === 'ninja') return avatars.cyber_ninja;
      if (key === 'gamer_girl' || key === 'gamer') return avatars.gamer_girl;
      if (key === 'golden_king' || key === 'crown') return avatars.golden_king;
      if (key === 'robot_neon' || key === 'robot') return avatars.robot_neon;
      return avatars.boy_hoodie;
    },
    getByColor(color, isHost = false) {
      if (color === 'red') return avatars.boy_hoodie;
      if (color === 'green') return avatars.boy_glasses;
      if (color === 'yellow') return avatars.girl_wavy;
      if (color === 'blue') return avatars.boy_collar;
      return isHost ? avatars.boy_hoodie : avatars.boy_glasses;
    },
    render(val, name = 'User', extraClass = '') {
      if (!val) return avatars.boy_hoodie;
      // If it's an uploaded custom photo, data URL, blob, HTTP URL, or raw base64 string
      if (typeof val === 'string' && (val.startsWith('data:image/') || val.startsWith('http') || val.startsWith('blob:') || /^[A-Za-z0-9+/=]{30,}$/.test(val.trim()))) {
        const src = (val.startsWith('data:') || val.startsWith('http') || val.startsWith('blob:')) ? val : `data:image/jpeg;base64,${val.trim()}`;
        return `<img src="${src}" alt="${name}" class="gv-avatar-photo-img ${extraClass}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;">`;
      }
      // If it's an emoji avatar (direct unicode emoji or emoji: prefix)
      if (typeof val === 'string') {
        if (val.startsWith('emoji:')) {
          const em = val.substring(6);
          return `<span class="gv-avatar-emoji-wrap ${extraClass}">${em}</span>`;
        }
        const emojiList = ['🥷', '👑', '🦊', '🤖', '⚡', '🦄', '🧙‍♂️', '🐲', '🎮', '🔥', '⭐', '🚀'];
        if (emojiList.includes(val)) {
          return `<span class="gv-avatar-emoji-wrap ${extraClass}">${val}</span>`;
        }
        if (avatars[val]) {
          return avatars[val];
        }
        if (val.length <= 4 && !['red', 'green', 'yellow', 'blue', 'host', 'guest'].includes(val)) {
          return `<span class="gv-avatar-emoji-wrap ${extraClass}">${val}</span>`;
        }
        // Fallback for long strings to prevent leaking onto the screen
        if (val.length > 15) {
          return avatars.boy_hoodie;
        }
      }
      return this.get(val);
    }
  };
})();
