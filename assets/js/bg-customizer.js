/**
 * GameVerse Background & Card Styles Studio
 * 100% identical drop-in to rTechCoding Animated Background Headers (Header-Desinge)
 * Features exact color presets, canvas particle dynamics & multiple-choice targets:
 * 1. Home Screen (Wallpaper & Hero Canvas)
 * 2. All Cards (Profile, Games & Matches)
 * 3. Top Nav & Footer (Header & Bottom Bar Gradient)
 * Fully Responsive With Seamless Light Mode and dark Mode Support. 
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'gameverse_bg_customizer_settings';

  // EXACT Presets from UI-UX Degine/header-desinge/app.js with rich Gradients for Home, Cards & Nav
  const PRESETS = {
    vibrant: {
      id: 'vibrant',
      name: 'Vibrant',
      icon: '✨',
      tag: 'Original',
      count: 6,
      size: { min: 650, max: 1100, pulse: 0 },
      speed: { x: { min: 0.1, max: 0.3 }, y: { min: 0.1, max: 0.3 } },
      colors: {
        background: '#9138e5',
        particles: ['#6bd6ff', '#ffcb57', '#ff333d']
      },
      homeGradient: 'linear-gradient(135deg, #1f0836 0%, #4a126d 50%, #8724b5 100%)',
      cardBg: 'linear-gradient(135deg, rgba(82, 22, 133, 0.92) 0%, rgba(42, 8, 74, 0.95) 100%)',
      navBg: 'linear-gradient(135deg, rgba(82, 22, 133, 0.96) 0%, rgba(42, 8, 74, 0.98) 100%)',
      cardBorder: '#ffcb57',
      cardGlow: 'rgba(255, 203, 87, 0.45)',
      cardAccent: 'rgba(107, 214, 255, 0.25)',
      blending: 'overlay',
      opacity: { center: 1, edge: 0.1 },
      skew: 0,
      shapes: ['c']
    },
    rtechcyber: {
      id: 'rtechcyber',
      name: 'Cyber',
      icon: '⚡',
      tag: 'Flagship',
      count: 7,
      size: { min: 550, max: 950, pulse: 0.25 },
      speed: { x: { min: 0.15, max: 0.35 }, y: { min: 0.15, max: 0.35 } },
      colors: {
        background: '#050918',
        particles: ['#00E5FF', '#2878FF', '#B323FF', '#00FFA3']
      },
      homeGradient: 'linear-gradient(135deg, #030612 0%, #07102e 50%, #0c1c4f 100%)',
      cardBg: 'linear-gradient(135deg, rgba(8, 14, 38, 0.94) 0%, rgba(4, 7, 22, 0.96) 100%)',
      navBg: 'linear-gradient(135deg, rgba(8, 14, 38, 0.96) 0%, rgba(4, 7, 22, 0.98) 100%)',
      cardBorder: '#00E5FF',
      cardGlow: 'rgba(0, 229, 255, 0.45)',
      cardAccent: 'rgba(179, 35, 255, 0.25)',
      blending: 'screen',
      opacity: { center: 0.9, edge: 0.05 },
      skew: 0,
      shapes: ['c']
    },
    night: {
      id: 'night',
      name: 'Night',
      icon: '🌙',
      tag: 'Dark',
      count: 8,
      size: { min: 500, max: 900, pulse: 0.1 },
      speed: { x: { min: 0.1, max: 0.4 }, y: { min: 0.1, max: 0.4 } },
      colors: {
        background: '#080c18',
        particles: ['#142850', '#27496d', '#0c7b93', '#00a8cc']
      },
      homeGradient: 'linear-gradient(135deg, #050811 0%, #0c1833 50%, #142850 100%)',
      cardBg: 'linear-gradient(135deg, rgba(12, 28, 56, 0.94) 0%, rgba(6, 14, 30, 0.96) 100%)',
      navBg: 'linear-gradient(135deg, rgba(12, 28, 56, 0.96) 0%, rgba(6, 14, 30, 0.98) 100%)',
      cardBorder: '#00a8cc',
      cardGlow: 'rgba(0, 168, 204, 0.45)',
      cardAccent: 'rgba(12, 123, 147, 0.25)',
      blending: 'screen',
      opacity: { center: 0.8, edge: 0 },
      skew: 0,
      shapes: ['c']
    },
    universe: {
      id: 'universe',
      name: 'Universe',
      icon: '🪐',
      tag: 'Cosmic',
      count: 10,
      size: { min: 350, max: 750, pulse: 0.35 },
      speed: { x: { min: 0.1, max: 0.45 }, y: { min: 0.1, max: 0.45 } },
      colors: {
        background: '#030712',
        particles: ['#4f46e5', '#7c3aed', '#db2777', '#22d3ee']
      },
      homeGradient: 'linear-gradient(135deg, #040212 0%, #170a35 50%, #2f0d57 100%)',
      cardBg: 'linear-gradient(135deg, rgba(17, 10, 43, 0.94) 0%, rgba(6, 3, 18, 0.96) 100%)',
      navBg: 'linear-gradient(135deg, rgba(17, 10, 43, 0.96) 0%, rgba(6, 3, 18, 0.98) 100%)',
      cardBorder: '#7c3aed',
      cardGlow: 'rgba(124, 58, 237, 0.45)',
      cardAccent: 'rgba(219, 39, 119, 0.25)',
      blending: 'screen',
      opacity: { center: 0.8, edge: 0.05 },
      skew: 0,
      shapes: ['c', 't']
    },
    summer: {
      id: 'summer',
      name: 'Sunset',
      icon: '🌅',
      tag: 'Warm',
      count: 6,
      size: { min: 550, max: 950, pulse: 0.1 },
      speed: { x: { min: 0.15, max: 0.35 }, y: { min: 0.1, max: 0.3 } },
      colors: {
        background: '#4c0519',
        particles: ['#f43f5e', '#fb923c', '#fde047']
      },
      homeGradient: 'linear-gradient(135deg, #28030d 0%, #52061b 50%, #831828 100%)',
      cardBg: 'linear-gradient(135deg, rgba(92, 10, 34, 0.94) 0%, rgba(51, 3, 17, 0.96) 100%)',
      navBg: 'linear-gradient(135deg, rgba(92, 10, 34, 0.96) 0%, rgba(51, 3, 17, 0.98) 100%)',
      cardBorder: '#f43f5e',
      cardGlow: 'rgba(244, 63, 94, 0.45)',
      cardAccent: 'rgba(251, 146, 60, 0.25)',
      blending: 'screen',
      opacity: { center: 0.9, edge: 0.1 },
      skew: 0,
      shapes: ['c']
    },
    bubbles: {
      id: 'bubbles',
      name: 'Bubbles',
      icon: '🫧',
      tag: 'Playful',
      count: 22,
      size: { min: 25, max: 70, pulse: 0.5 },
      speed: { x: { min: 0.2, max: 0.8 }, y: { min: 0.3, max: 1.1 } },
      colors: {
        background: '#0f172a',
        particles: ['#38bdf8', '#818cf8', '#34d399', '#f43f5e']
      },
      homeGradient: 'linear-gradient(135deg, #090e1a 0%, #0f172a 50%, #1e293b 100%)',
      cardBg: 'linear-gradient(135deg, rgba(20, 32, 60, 0.94) 0%, rgba(10, 16, 32, 0.96) 100%)',
      navBg: 'linear-gradient(135deg, rgba(20, 32, 60, 0.96) 0%, rgba(10, 16, 32, 0.98) 100%)',
      cardBorder: '#38bdf8',
      cardGlow: 'rgba(56, 189, 248, 0.45)',
      cardAccent: 'rgba(129, 140, 248, 0.25)',
      blending: 'screen',
      opacity: { center: 0.85, edge: 0.15 },
      skew: 0,
      shapes: ['c', 's', 't']
    },
    smooth: {
      id: 'smooth',
      name: 'Lavender',
      icon: '🔮',
      tag: 'Soft',
      count: 5,
      size: { min: 450, max: 800, pulse: 0.2 },
      speed: { x: { min: 0.1, max: 0.25 }, y: { min: 0.1, max: 0.25 } },
      colors: {
        background: '#1e1b4b',
        particles: ['#818cf8', '#c084fc', '#f472b6']
      },
      homeGradient: 'linear-gradient(135deg, #100e2b 0%, #1e1b4b 50%, #312e81 100%)',
      cardBg: 'linear-gradient(135deg, rgba(38, 33, 99, 0.94) 0%, rgba(18, 15, 54, 0.96) 100%)',
      navBg: 'linear-gradient(135deg, rgba(38, 33, 99, 0.96) 0%, rgba(18, 15, 54, 0.98) 100%)',
      cardBorder: '#c084fc',
      cardGlow: 'rgba(192, 132, 252, 0.45)',
      cardAccent: 'rgba(244, 114, 182, 0.25)',
      blending: 'screen',
      opacity: { center: 0.7, edge: 0.05 },
      skew: 0,
      shapes: ['c']
    },
    subtle: {
      id: 'subtle',
      name: 'Minimal',
      icon: '🌿',
      tag: 'Clean',
      count: 4,
      size: { min: 700, max: 1100, pulse: 0 },
      speed: { x: { min: 0.05, max: 0.15 }, y: { min: 0.05, max: 0.15 } },
      colors: {
        background: '#0b0f19',
        particles: ['#1f2937', '#374151', '#2563eb']
      },
      homeGradient: 'linear-gradient(135deg, #060910 0%, #0b0f19 50%, #151d30 100%)',
      cardBg: 'linear-gradient(135deg, rgba(20, 28, 48, 0.94) 0%, rgba(9, 13, 24, 0.96) 100%)',
      navBg: 'linear-gradient(135deg, rgba(20, 28, 48, 0.96) 0%, rgba(9, 13, 24, 0.98) 100%)',
      cardBorder: '#2563eb',
      cardGlow: 'rgba(37, 99, 235, 0.4)',
      cardAccent: 'rgba(55, 65, 81, 0.25)',
      blending: 'lighten',
      opacity: { center: 0.5, edge: 0 },
      skew: 0,
      shapes: ['c']
    },
    professional: {
      id: 'professional',
      name: 'Blue',
      icon: '💎',
      tag: 'Pro',
      count: 5,
      size: { min: 550, max: 950, pulse: 0 },
      speed: { x: { min: 0.1, max: 0.2 }, y: { min: 0.1, max: 0.2 } },
      colors: {
        background: '#0f172a',
        particles: ['#1e3a8a', '#0284c7', '#0d9488']
      },
      homeGradient: 'linear-gradient(135deg, #070d18 0%, #0e1c3a 50%, #162c5c 100%)',
      cardBg: 'linear-gradient(135deg, rgba(16, 36, 74, 0.94) 0%, rgba(8, 18, 40, 0.96) 100%)',
      navBg: 'linear-gradient(135deg, rgba(16, 36, 74, 0.96) 0%, rgba(8, 18, 40, 0.98) 100%)',
      cardBorder: '#0284c7',
      cardGlow: 'rgba(2, 132, 199, 0.45)',
      cardAccent: 'rgba(13, 148, 136, 0.25)',
      blending: 'overlay',
      opacity: { center: 0.85, edge: 0.05 },
      skew: 0,
      shapes: ['c']
    },
    parallax: {
      id: 'parallax',
      name: 'Parallax',
      icon: '💫',
      tag: 'Glow',
      count: 9,
      size: { min: 400, max: 800, pulse: 0.3 },
      speed: { x: { min: 0.2, max: 0.6 }, y: { min: 0.2, max: 0.6 } },
      colors: {
        background: '#18181b',
        particles: ['#a855f7', '#ec4899', '#3b82f6', '#06b6d4']
      },
      homeGradient: 'linear-gradient(135deg, #0e0d13 0%, #1d1828 50%, #2e1d42 100%)',
      cardBg: 'linear-gradient(135deg, rgba(32, 22, 54, 0.94) 0%, rgba(14, 10, 24, 0.96) 100%)',
      navBg: 'linear-gradient(135deg, rgba(32, 22, 54, 0.96) 0%, rgba(14, 10, 24, 0.98) 100%)',
      cardBorder: '#a855f7',
      cardGlow: 'rgba(168, 85, 247, 0.45)',
      cardAccent: 'rgba(236, 72, 153, 0.25)',
      blending: 'color-dodge',
      opacity: { center: 0.6, edge: 0 },
      skew: 0,
      shapes: ['c', 's']
    }
  };

  class BackgroundCustomizer {
    constructor() {
      this.syncBothModes = false; // Default: independent background options for Light & Dark mode
      this.currentPreset = 'rtechcyber';
      this.applyToHome = true;
      this.applyToCards = true;
      this.applyToModals = true;
      this.applyToNav = true;
      this.animMode = 'confetti'; // 'mesh', 'particles', 'confetti', 'bubbles', 'emojis', 'stars', 'hearts'
      this.customGradStart = null;
      this.customGradEnd = null;
      this.homeHeaderEngine = null;
      this.customAnimLoop = null;
      this.cardHeaderEngines = [];

      this.darkSettings = {
        preset: 'rtechcyber',
        applyToHome: true,
        applyToCards: true,
        applyToModals: true,
        applyToNav: true,
        animMode: 'confetti',
        customGradStart: null,
        customGradEnd: null
      };

      this.lightSettings = {
        preset: 'bubbles',
        applyToHome: false,
        applyToCards: false,
        applyToModals: false,
        applyToNav: false,
        animMode: 'bubbles',
        customGradStart: null,
        customGradEnd: null
      };

      this.loadSettings();
      this.init();
    }

    isLightMode() {
      return document.documentElement.getAttribute('data-theme') === 'light' || 
             document.body.classList.contains('light-theme');
    }

    getActiveModeKey() {
      return this.isLightMode() ? 'lightSettings' : 'darkSettings';
    }

    loadCurrentModeSettings() {
      const currentKey = this.getActiveModeKey();
      const current = this[currentKey] || (this.isLightMode() ? this.lightSettings : this.darkSettings);
      this.currentPreset = current.preset || (this.isLightMode() ? 'bubbles' : 'rtechcyber');
      this.applyToHome = current.applyToHome !== false;
      this.applyToCards = current.applyToCards !== false;
      this.applyToModals = current.applyToModals !== false;
      this.applyToNav = current.applyToNav !== false;
      this.animMode = current.animMode || (this.isLightMode() ? 'bubbles' : 'confetti');
      if (this.animMode === 'canvas') this.animMode = 'particles';
      if (this.animMode === 'static') this.animMode = 'stars';
      this.customGradStart = current.customGradStart || null;
      this.customGradEnd = current.customGradEnd || null;
    }

    syncActiveToModeSettings() {
      const state = {
        preset: this.currentPreset,
        applyToHome: this.applyToHome,
        applyToCards: this.applyToCards,
        applyToModals: this.applyToModals,
        applyToNav: this.applyToNav,
        animMode: this.animMode,
        customGradStart: this.customGradStart,
        customGradEnd: this.customGradEnd
      };

      if (this.syncBothModes) {
        this.darkSettings = Object.assign({}, state);
        this.lightSettings = Object.assign({}, state);
      } else {
        const currentKey = this.getActiveModeKey();
        this[currentKey] = Object.assign({}, state);
      }
    }

    loadSettings() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          this.syncBothModes = parsed.syncBothModes === true;

          if (parsed.darkSettings) {
            this.darkSettings = Object.assign({}, this.darkSettings, parsed.darkSettings);
          } else if (parsed.preset) {
            this.darkSettings = {
              preset: parsed.preset || 'rtechcyber',
              applyToHome: parsed.applyToHome !== false,
              applyToCards: parsed.applyToCards !== false,
              applyToModals: parsed.applyToModals !== false,
              applyToNav: parsed.applyToNav !== false,
              animMode: parsed.animMode || 'confetti',
              customGradStart: parsed.customGradStart || null,
              customGradEnd: parsed.customGradEnd || null
            };
          }

          if (parsed.lightSettings) {
            this.lightSettings = Object.assign({}, this.lightSettings, parsed.lightSettings);
          } else if (this.syncBothModes) {
            this.lightSettings = Object.assign({}, this.darkSettings);
          }

          this.loadCurrentModeSettings();
        } else {
          this.loadCurrentModeSettings();
        }
      } catch (err) {
        console.warn('Failed loading bg customizer settings', err);
        this.loadCurrentModeSettings();
      }
    }

    saveSettings() {
      try {
        this.syncActiveToModeSettings();
        const data = {
          syncBothModes: this.syncBothModes,
          preset: this.currentPreset,
          applyToHome: this.applyToHome,
          applyToCards: this.applyToCards,
          applyToModals: this.applyToModals,
          applyToNav: this.applyToNav,
          animMode: this.animMode,
          customGradStart: this.customGradStart,
          customGradEnd: this.customGradEnd,
          darkSettings: this.darkSettings,
          lightSettings: this.lightSettings
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (err) {
        console.warn('Failed saving bg customizer settings', err);
      }
    }

    getGradStart() {
      if (this.customGradStart) return this.customGradStart;
      const p = PRESETS[this.currentPreset] || PRESETS.vibrant;
      return p.colors.background || '#9138e5';
    }

    getGradEnd() {
      if (this.customGradEnd) return this.customGradEnd;
      const p = PRESETS[this.currentPreset] || PRESETS.vibrant;
      return (p.colors.particles && p.colors.particles[0]) || '#38bdf8';
    }

    getActiveGradient() {
      if (this.customGradStart && this.customGradEnd) {
        return `linear-gradient(135deg, ${this.customGradStart} 0%, ${this.customGradEnd} 100%)`;
      }
      const p = PRESETS[this.currentPreset] || PRESETS.vibrant;
      return p.homeGradient || p.cardBg || `linear-gradient(135deg, ${p.colors.background} 0%, ${p.colors.particles[0]} 100%)`;
    }

    init() {
      this.createTriggerButton();
      this.createModalDialog();
      this.bindEvents();

      // Apply initial saved state after DOM loaded
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this.applyCurrentStyles());
      } else {
        setTimeout(() => this.applyCurrentStyles(), 150);
      }

      // Theme Change Observer (Syncs light/dark mode changes instantly)
      if (window.MutationObserver) {
        const themeObserver = new MutationObserver(() => {
          if (!this.syncBothModes) {
            this.loadCurrentModeSettings();
          }
          this.applyCurrentStyles();
          this.updateStudioUI();
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      }
    }

    createTriggerButton() {
      let btn = document.getElementById('bg-customizer-trigger');
      const container = document.querySelector('.app-mobile-container') || document.body;
      if (!btn) {
        btn = document.createElement('button');
        btn.id = 'bg-customizer-trigger';
        btn.className = 'bg-customizer-trigger';
        btn.setAttribute('aria-label', 'Open Styles & Background Customizer');
        btn.setAttribute('title', 'Background & Card Styles Studio');
        btn.innerHTML = `
          <div class="trigger-pulse-ring"></div>
          <span class="trigger-icon">🎨</span>
          <span class="trigger-tooltip">Styles Studio</span>
        `;
        container.appendChild(btn);
      } else if (btn.parentElement !== container) {
        container.appendChild(btn);
      }

      this.updateTriggerVisibility();
    }

    updateTriggerVisibility() {
      const btn = document.getElementById('bg-customizer-trigger');
      if (!btn) return;
      const modal = document.getElementById('modal-bg-customizer');
      const isModalActive = modal && modal.classList.contains('active');
      if (isModalActive || document.body.classList.contains('customizer-open')) {
        btn.style.setProperty('display', 'none', 'important');
        return;
      }
      const homeScreen = document.getElementById('screen-home');
      const isHomeActive = homeScreen && homeScreen.classList.contains('active');
      const isGameScreen = document.body.classList.contains('in-game-screen') || document.body.classList.contains('screen-is-ludo');
      const shouldShow = isHomeActive && !isGameScreen;
      btn.style.setProperty('display', shouldShow ? 'flex' : 'none', 'important');
      document.body.classList.toggle('screen-is-home', isHomeActive);
    }

    createModalDialog() {
      if (document.getElementById('modal-bg-customizer')) return;

      const modal = document.createElement('div');
      modal.id = 'modal-bg-customizer';
      modal.className = 'bg-customizer-modal';
      modal.innerHTML = `
        <div class="bg-customizer-backdrop" id="bg-customizer-backdrop"></div>
        <div class="bg-customizer-panel" role="dialog" aria-modal="true">
          <!-- Header -->
          <div class="customizer-header">
            <div class="customizer-title-block">
              <span class="customizer-badge"><span class="badge-dot"></span> LIVE STUDIO</span>
              <h3>Styles &amp; Theme</h3>
            </div>
            <button class="customizer-close-btn" id="btn-close-bg-customizer" title="Close Studio">✕</button>
          </div>

          <!-- Body -->
          <div class="customizer-body">
            
            <!-- Section 0: Mode Sync & Independent Theme Switcher -->
            <div class="customizer-section mode-sync-section">
              <div class="mode-sync-card">
                <div class="mode-sync-left">
                  <div class="mode-sync-title-row">
                    <span class="mode-sync-icon">🌓</span>
                    <span class="mode-sync-title">Same Background for Both</span>
                    <button type="button" class="mode-sync-badge ${this.isLightMode() ? 'badge-light' : 'badge-dark'}" id="customizer-mode-badge" title="Tap to toggle Light / Dark Mode preview">
                      <span class="badge-mode-icon" id="badge-mode-icon">${this.isLightMode() ? '☀️' : '🌙'}</span>
                      <span class="badge-mode-text" id="badge-mode-text">${this.isLightMode() ? 'Light Mode' : 'Dark Mode'}</span>
                    </button>
                  </div>
                  <div class="mode-sync-desc" id="mode-sync-desc">
                    ${this.syncBothModes ? '<strong>ON:</strong> Both Dark &amp; Light modes share this same background' : (this.isLightMode() ? '<strong>OFF:</strong> Customizing ☀️ <strong>Light Mode</strong> background only' : '<strong>OFF:</strong> Customizing 🌙 <strong>Dark Mode</strong> background only')}
                  </div>
                </div>
                <div class="mode-sync-right">
                  <label class="customizer-switch" title="Toggle Same Background for Both Modes">
                    <input type="checkbox" id="toggle-sync-both-modes" ${this.syncBothModes ? 'checked' : ''}>
                    <span class="customizer-slider"></span>
                  </label>
                </div>
              </div>
            </div>

            <!-- Section 1: Multiple Choices Targets (Home, Cards, Nav & Footer) -->
            <div class="customizer-section">
              <div class="section-label-row">
                <span class="section-label">🎯 Targets</span>
                <span class="section-subtext">Toggle any</span>
              </div>

              <div class="targets-selection-grid">
                <!-- Choice 1: Home Screen -->
                <div class="target-choice-card ${this.applyToHome ? 'active' : ''}" id="target-choice-home" data-target="home">
                  <div class="target-card-header">
                    <span class="target-card-icon">🏠</span>
                    <div class="target-checkbox-custom">✓</div>
                  </div>
                  <div class="target-info-wrap">
                    <span class="target-title">Home</span>
                    <span class="target-desc">Screen</span>
                  </div>
                </div>

                <!-- Choice 2: Cards Background (Game & Profile Cards) -->
                <div class="target-choice-card ${this.applyToCards ? 'active' : ''}" id="target-choice-cards" data-target="cards">
                  <div class="target-card-header">
                    <span class="target-card-icon">🃏</span>
                    <div class="target-checkbox-custom">✓</div>
                  </div>
                  <div class="target-info-wrap">
                    <span class="target-title">Cards</span>
                    <span class="target-desc">Game Cards</span>
                  </div>
                </div>

                <!-- Choice 3: Modal Popups Background -->
                <div class="target-choice-card ${this.applyToModals ? 'active' : ''}" id="target-choice-modals" data-target="modals">
                  <div class="target-card-header">
                    <span class="target-card-icon">💬</span>
                    <div class="target-checkbox-custom">✓</div>
                  </div>
                  <div class="target-info-wrap">
                    <span class="target-title">Modals</span>
                    <span class="target-desc">All Popups</span>
                  </div>
                </div>

                <!-- Choice 4: Top Nav & Footer -->
                <div class="target-choice-card ${this.applyToNav ? 'active' : ''}" id="target-choice-nav" data-target="nav">
                  <div class="target-card-header">
                    <span class="target-card-icon">🧭</span>
                    <div class="target-checkbox-custom">✓</div>
                  </div>
                  <div class="target-info-wrap">
                    <span class="target-title">Nav Bar</span>
                    <span class="target-desc">Top/Bottom</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Section 2: Preset Styles Gallery -->
            <div class="customizer-section">
              <div class="section-label-row">
                <span class="section-label">✨ Presets</span>
                <span class="section-subtext">Tap to preview</span>
              </div>

              <div class="presets-scroll-grid" id="customizer-presets-grid">
                ${Object.values(PRESETS).map(p => `
                  <div class="preset-chip ${p.id === this.currentPreset ? 'active' : ''}" data-preset-id="${p.id}">
                    <div class="preset-chip-preview" style="background: ${p.homeGradient || p.cardBg};"></div>
                    <div class="preset-chip-text">
                      <span class="preset-chip-name">${p.icon || '🎨'} ${p.name}</span>
                      <span class="preset-chip-tag">${p.tag}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Section 3: Live Palette & Gradient Customizer -->
            <div class="customizer-section">
              <div class="section-label-row">
                <span class="section-label">🎨 Gradient &amp; Colors</span>
                <span class="section-subtext">Live Tuning</span>
              </div>

              <div class="colors-control-box">
                <!-- Live Gradient Preview Bar -->
                <div class="gradient-preview-wrap">
                  <span class="color-label-side">Active:</span>
                  <div class="gradient-preview-bar" id="customizer-gradient-preview" style="background: ${this.getActiveGradient()};"></div>
                </div>

                <!-- Gradient Start and End Color Pickers -->
                <div class="color-inputs-duo">
                  <div class="color-input-col">
                    <span class="color-mini-label">Start</span>
                    <div class="color-picker-wrap">
                      <div class="color-swatch-btn" id="customizer-grad-start-swatch" style="background-color: ${this.getGradStart()};">
                        <input type="color" id="input-customizer-grad-start" value="${this.getGradStart()}">
                      </div>
                      <span class="color-hex-badge" id="customizer-grad-start-hex">${this.getGradStart().toUpperCase()}</span>
                    </div>
                  </div>

                  <div class="color-input-col">
                    <span class="color-mini-label">End</span>
                    <div class="color-picker-wrap">
                      <div class="color-swatch-btn" id="customizer-grad-end-swatch" style="background-color: ${this.getGradEnd()};">
                        <input type="color" id="input-customizer-grad-end" value="${this.getGradEnd()}">
                      </div>
                      <span class="color-hex-badge" id="customizer-grad-end-hex">${this.getGradEnd().toUpperCase()}</span>
                    </div>
                  </div>
                </div>

                <!-- One-Click Preset Gradients Palette -->
                <div class="preset-gradients-row">
                  <span class="color-mini-label">Quick:</span>
                  <div class="preset-gradients-chips" id="customizer-quick-gradients">
                    <button type="button" class="grad-chip" data-start="#00e5ff" data-end="#b323ff" title="Cyber Wave" style="background: linear-gradient(135deg, #00e5ff, #b323ff);"></button>
                    <button type="button" class="grad-chip" data-start="#ff7a00" data-end="#f43f5e" title="Sunset Blaze" style="background: linear-gradient(135deg, #ff7a00, #f43f5e);"></button>
                    <button type="button" class="grad-chip" data-start="#8b5cf6" data-end="#ec4899" title="Royal Amethyst" style="background: linear-gradient(135deg, #8b5cf6, #ec4899);"></button>
                    <button type="button" class="grad-chip" data-start="#10b981" data-end="#06b6d4" title="Emerald Mint" style="background: linear-gradient(135deg, #10b981, #06b6d4);"></button>
                    <button type="button" class="grad-chip" data-start="#2563eb" data-end="#00e5ff" title="Cosmic Blue" style="background: linear-gradient(135deg, #2563eb, #00e5ff);"></button>
                    <button type="button" class="grad-chip" data-start="#4c0519" data-end="#f43f5e" title="Ruby Glow" style="background: linear-gradient(135deg, #4c0519, #f43f5e);"></button>
                    <button type="button" class="grad-chip" data-start="#1e1b4b" data-end="#6366f1" title="Deep Indigo" style="background: linear-gradient(135deg, #1e1b4b, #6366f1);"></button>
                    <button type="button" class="grad-chip" data-start="#0f172a" data-end="#334155" title="Dark Slate" style="background: linear-gradient(135deg, #0f172a, #334155);"></button>
                  </div>
                </div>

                <!-- Particle Palette Swatches -->
                <div class="color-input-row" style="margin-top: 8px;">
                  <span class="color-label-side">Dots:</span>
                  <div class="color-picker-wrap" id="customizer-particles-row">
                    ${(PRESETS[this.currentPreset]?.colors.particles || []).map(c => `
                      <div class="color-swatch-btn" style="background-color: ${c}; width: 22px; height: 22px;"></div>
                    `).join('')}
                  </div>
                </div>
              </div>
            </div>

            <!-- Section 4: Background Animation (Live Motion 6 Cards Matching User Image) -->
            <div class="customizer-section">
              <div class="section-label-row">
                <span class="section-label">BACKGROUND ANIMATION</span>
                <span class="section-subtext">Live Motion</span>
              </div>
              <div class="bg-anim-grid" id="customizer-bg-anim-grid">
                <button type="button" class="bg-anim-card ${this.animMode === 'mesh' ? 'active' : ''}" data-anim-mode="mesh">
                  <span class="bg-anim-icon">🌈</span>
                  <span class="bg-anim-name">Mesh</span>
                </button>
                <button type="button" class="bg-anim-card ${this.animMode === 'particles' ? 'active' : ''}" data-anim-mode="particles">
                  <span class="bg-anim-icon">✨</span>
                  <span class="bg-anim-name">Particles</span>
                </button>
                <button type="button" class="bg-anim-card ${this.animMode === 'confetti' ? 'active' : ''}" data-anim-mode="confetti">
                  <span class="bg-anim-icon">🎉</span>
                  <span class="bg-anim-name">Confetti</span>
                </button>
                <button type="button" class="bg-anim-card ${this.animMode === 'bubbles' ? 'active' : ''}" data-anim-mode="bubbles">
                  <span class="bg-anim-icon">🫧</span>
                  <span class="bg-anim-name">Bubbles</span>
                </button>
                <button type="button" class="bg-anim-card ${this.animMode === 'emojis' ? 'active' : ''}" data-anim-mode="emojis">
                  <span class="bg-anim-icon">😍</span>
                  <span class="bg-anim-name">Emojis</span>
                </button>
                <button type="button" class="bg-anim-card ${this.animMode === 'stars' ? 'active' : ''}" data-anim-mode="stars">
                  <span class="bg-anim-icon">⭐</span>
                  <span class="bg-anim-name">Stars</span>
                </button>
                <button type="button" class="bg-anim-card ${this.animMode === 'hearts' ? 'active' : ''}" data-anim-mode="hearts">
                  <span class="bg-anim-icon">💜</span>
                  <span class="bg-anim-name">Hearts</span>
                </button>
              </div>
            </div>

          </div>

          <!-- Footer Actions: Light/Dark Mode Switch, Apply & Reset -->
          <div class="customizer-footer">
            <button class="btn-customizer-theme" id="btn-customizer-theme" type="button" title="Switch Light / Dark Theme" aria-label="Toggle Light and Dark Mode">
              <span class="customizer-theme-icon" id="customizer-theme-icon">${document.documentElement.getAttribute('data-theme') === 'light' || document.body.classList.contains('light-theme') ? '☀️' : '🌙'}</span>
              <span class="customizer-theme-text" id="customizer-theme-text">${document.documentElement.getAttribute('data-theme') === 'light' || document.body.classList.contains('light-theme') ? 'Light' : 'Dark'}</span>
            </button>
            <button class="btn-customizer-apply" id="btn-customizer-apply" type="button">
              <span>🚀 Apply</span>
            </button>
            <button class="btn-customizer-reset" id="btn-customizer-reset" type="button">
              <span>🔄 Reset</span>
            </button>
          </div>
        </div>
      `;

      const mountTarget = document.querySelector('.app-mobile-container') || document.querySelector('.app-wrapper') || document.body;
      mountTarget.appendChild(modal);
    }

    bindEvents() {
      // Switch button for "Same Background for Both Modes" vs "Independent Themes"
      const syncToggle = document.getElementById('toggle-sync-both-modes');
      if (syncToggle) {
        syncToggle.addEventListener('change', (e) => {
          this.syncBothModes = e.target.checked;
          if (this.syncBothModes) {
            this.syncActiveToModeSettings();
          }
          this.saveSettings();
          this.updateStudioUI();
          this.applyCurrentStyles();
          window.soundEngine?.playClick();
        });
      }

      // Mode Badge click: Toggles between Light & Dark Mode preview directly inside Studio
      const modeBadge = document.getElementById('customizer-mode-badge');
      if (modeBadge) {
        modeBadge.addEventListener('click', () => {
          const isLight = this.isLightMode();
          const nextTheme = isLight ? 'dark' : 'light';

          if (window.app && typeof window.app.applyTheme === 'function') {
            window.app.applyTheme(nextTheme, true);
          } else {
            document.documentElement.setAttribute('data-theme', nextTheme);
            document.body.classList.toggle('light-theme', nextTheme === 'light');
            if (window.gameStorage) window.gameStorage.updateSettings({ theme: nextTheme });
          }

          if (!this.syncBothModes) {
            this.loadCurrentModeSettings();
          }
          this.updateStudioUI();
          this.applyCurrentStyles();
          window.soundEngine?.playClick();
        });
      }

      // Light / Dark Mode Toggle Button in Footer
      const btnTheme = document.getElementById('btn-customizer-theme');
      if (btnTheme) {
        btnTheme.addEventListener('click', () => {
          const isLight = this.isLightMode();
          const nextTheme = isLight ? 'dark' : 'light';

          if (window.app && typeof window.app.applyTheme === 'function') {
            window.app.applyTheme(nextTheme, true);
          } else {
            document.documentElement.setAttribute('data-theme', nextTheme);
            document.body.classList.toggle('light-theme', nextTheme === 'light');
            if (window.gameStorage) window.gameStorage.updateSettings({ theme: nextTheme });
          }

          if (!this.syncBothModes) {
            this.loadCurrentModeSettings();
          }
          this.updateStudioUI();
          this.applyCurrentStyles();
          window.soundEngine?.playClick();
        });
      }

      // Open Studio Dialog
      const trigger = document.getElementById('bg-customizer-trigger');
      if (trigger) {
        trigger.addEventListener('click', () => this.openStudio());
      }

      // Observer & Click Listener to ensure trigger is ONLY visible on Home Screen
      const homeScreen = document.getElementById('screen-home');
      if (homeScreen && window.MutationObserver) {
        const observer = new MutationObserver(() => this.updateTriggerVisibility());
        observer.observe(homeScreen, { attributes: true, attributeFilter: ['class', 'style'] });
      }

      document.addEventListener('click', (e) => {
        if (e.target.closest('[data-navigate]') || e.target.closest('.nav-item') || e.target.closest('[data-screen]') || e.target.closest('.btn-back-home')) {
          setTimeout(() => this.updateTriggerVisibility(), 60);
        }
      });

      // Close Studio Dialog
      const closeBtn = document.getElementById('btn-close-bg-customizer');
      const backdrop = document.getElementById('bg-customizer-backdrop');
      if (closeBtn) closeBtn.addEventListener('click', () => this.closeStudio());
      if (backdrop) backdrop.addEventListener('click', () => this.closeStudio());

      // Target selection toggles (Multiple Choices: Home, Cards, Modals, Nav)
      const targetHome = document.getElementById('target-choice-home');
      const targetCards = document.getElementById('target-choice-cards');
      const targetModals = document.getElementById('target-choice-modals');
      const targetNav = document.getElementById('target-choice-nav');

      if (targetHome) {
        targetHome.addEventListener('click', () => {
          this.applyToHome = !this.applyToHome;
          targetHome.classList.toggle('active', this.applyToHome);
          this.syncActiveToModeSettings();
          this.saveSettings();
          window.soundEngine?.playClick();
          this.applyCurrentStyles();
        });
      }

      if (targetCards) {
        targetCards.addEventListener('click', () => {
          this.applyToCards = !this.applyToCards;
          targetCards.classList.toggle('active', this.applyToCards);
          this.syncActiveToModeSettings();
          this.saveSettings();
          window.soundEngine?.playClick();
          this.applyCurrentStyles();
        });
      }

      if (targetModals) {
        targetModals.addEventListener('click', () => {
          this.applyToModals = !this.applyToModals;
          targetModals.classList.toggle('active', this.applyToModals);
          this.syncActiveToModeSettings();
          this.saveSettings();
          window.soundEngine?.playClick();
          this.applyCurrentStyles();
        });
      }

      if (targetNav) {
        targetNav.addEventListener('click', () => {
          this.applyToNav = !this.applyToNav;
          targetNav.classList.toggle('active', this.applyToNav);
          this.syncActiveToModeSettings();
          this.saveSettings();
          window.soundEngine?.playClick();
          this.applyCurrentStyles();
        });
      }

      // Preset Clicks
      const presetsGrid = document.getElementById('customizer-presets-grid');
      if (presetsGrid) {
        presetsGrid.addEventListener('click', (e) => {
          const chip = e.target.closest('.preset-chip');
          if (!chip) return;
          const presetId = chip.dataset.presetId;
          if (presetId && PRESETS[presetId]) {
            this.customGradStart = null;
            this.customGradEnd = null;
            this.selectPreset(presetId);
          }
        });
      }

      // Background Animation Mode Selection (Mesh, Particles, Confetti, Bubbles, Stars, Hearts)
      const animGrid = document.getElementById('customizer-bg-anim-grid');
      if (animGrid) {
        animGrid.addEventListener('click', (e) => {
          const card = e.target.closest('.bg-anim-card');
          if (!card) return;
          const mode = card.dataset.animMode;
          if (!mode) return;

          this.animMode = mode;
          this.syncActiveToModeSettings();
          this.saveSettings();
          this.updateStudioUI();
          window.soundEngine?.playClick();
          this.applyCurrentStyles();
        });
      }

      // Gradient Start Color picker change
      const startInput = document.getElementById('input-customizer-grad-start');
      if (startInput) {
        startInput.addEventListener('input', (e) => {
          this.customGradStart = e.target.value;
          this.syncActiveToModeSettings();
          this.saveSettings();
          this.updateGradientUI();
          this.applyCurrentStyles();
        });
      }

      // Gradient End Color picker change
      const endInput = document.getElementById('input-customizer-grad-end');
      if (endInput) {
        endInput.addEventListener('input', (e) => {
          this.customGradEnd = e.target.value;
          this.syncActiveToModeSettings();
          this.saveSettings();
          this.updateGradientUI();
          this.applyCurrentStyles();
        });
      }

      // One-click quick gradients
      const quickGrads = document.getElementById('customizer-quick-gradients');
      if (quickGrads) {
        quickGrads.addEventListener('click', (e) => {
          const chip = e.target.closest('.grad-chip');
          if (!chip) return;
          this.customGradStart = chip.dataset.start;
          this.customGradEnd = chip.dataset.end;
          this.syncActiveToModeSettings();
          this.saveSettings();
          this.updateGradientUI();
          window.soundEngine?.playClick();
          this.applyCurrentStyles();
        });
      }

      // Apply & Close
      const btnApply = document.getElementById('btn-customizer-apply');
      if (btnApply) {
        btnApply.addEventListener('click', () => {
          window.soundEngine?.playSuccess?.();
          this.applyCurrentStyles();
          this.saveSettings();
          this.closeStudio();
        });
      }

      // Reset
      const btnReset = document.getElementById('btn-customizer-reset');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          this.resetToDefaults();
        });
      }
    }

    openStudio() {
      const modal = document.getElementById('modal-bg-customizer');
      const trigger = document.getElementById('bg-customizer-trigger');
      if (trigger) {
        trigger.style.setProperty('display', 'none', 'important');
      }
      document.body.classList.add('customizer-open');

      const mountTarget = document.querySelector('.app-mobile-container') || document.querySelector('.app-wrapper') || document.body;
      if (modal && modal.parentElement !== mountTarget) {
        mountTarget.appendChild(modal);
      }
      if (modal) {
        const header = document.getElementById('main-app-header') || document.querySelector('.app-header');
        const nav = document.querySelector('.app-bottom-nav');
        if (header && header.offsetHeight) {
          modal.style.top = `${header.offsetHeight}px`;
        }
        if (nav && nav.offsetHeight) {
          modal.style.bottom = `${nav.offsetHeight}px`;
        }
        modal.classList.add('active');
        if (!this.syncBothModes) {
          this.loadCurrentModeSettings();
        }
        this.updateStudioUI();
        window.soundEngine?.playClick();
      }
    }

    updateThemeButtonUI() {
      const isLight = this.isLightMode();
      const icon = document.getElementById('customizer-theme-icon');
      const text = document.getElementById('customizer-theme-text');
      const btn = document.getElementById('btn-customizer-theme');
      if (icon) icon.textContent = isLight ? '☀️' : '🌙';
      if (text) text.textContent = isLight ? 'Light' : 'Dark';
      if (btn) {
        btn.setAttribute('title', isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode');
        btn.classList.toggle('is-light', isLight);
      }
    }

    updateStudioUI() {
      const isLight = this.isLightMode();

      // Update sync switch
      const syncToggle = document.getElementById('toggle-sync-both-modes');
      if (syncToggle) {
        syncToggle.checked = this.syncBothModes;
      }

      // Update mode badge
      const badgeIcon = document.getElementById('badge-mode-icon');
      const badgeText = document.getElementById('badge-mode-text');
      const badgeBtn = document.getElementById('customizer-mode-badge');
      if (badgeIcon) badgeIcon.textContent = isLight ? '☀️' : '🌙';
      if (badgeText) badgeText.textContent = isLight ? 'Light Mode' : 'Dark Mode';
      if (badgeBtn) {
        badgeBtn.classList.toggle('badge-light', isLight);
        badgeBtn.classList.toggle('badge-dark', !isLight);
      }

      // Update sync description
      const syncDesc = document.getElementById('mode-sync-desc');
      if (syncDesc) {
        if (this.syncBothModes) {
          syncDesc.innerHTML = '<strong>ON:</strong> Both Dark &amp; Light modes share this same background';
        } else {
          syncDesc.innerHTML = isLight 
            ? '<strong>OFF:</strong> Customizing ☀️ <strong>Light Mode</strong> background only'
            : '<strong>OFF:</strong> Customizing 🌙 <strong>Dark Mode</strong> background only';
        }
      }

      // Update target cards
      const targetHome = document.getElementById('target-choice-home');
      const targetCards = document.getElementById('target-choice-cards');
      const targetModals = document.getElementById('target-choice-modals');
      const targetNav = document.getElementById('target-choice-nav');
      if (targetHome) targetHome.classList.toggle('active', this.applyToHome);
      if (targetCards) targetCards.classList.toggle('active', this.applyToCards);
      if (targetModals) targetModals.classList.toggle('active', this.applyToModals);
      if (targetNav) targetNav.classList.toggle('active', this.applyToNav);

      // Update preset chips
      document.querySelectorAll('.preset-chip').forEach(chip => {
        chip.classList.toggle('active', chip.dataset.presetId === this.currentPreset);
      });

      // Update animation cards
      const animGrid = document.getElementById('customizer-bg-anim-grid');
      if (animGrid) {
        animGrid.querySelectorAll('.bg-anim-card').forEach(c => {
          c.classList.toggle('active', c.dataset.animMode === this.animMode);
        });
      }

      // Update gradient swatches and particle swatches
      this.updateGradientUI();

      const p = PRESETS[this.currentPreset] || PRESETS.vibrant;
      const particlesRow = document.getElementById('customizer-particles-row');
      if (particlesRow) {
        particlesRow.innerHTML = (p.colors.particles || []).map(c => `
          <div class="color-swatch-btn" style="background-color: ${c}; width: 22px; height: 22px;"></div>
        `).join('');
      }

      this.updateThemeButtonUI();
    }

    closeStudio() {
      const modal = document.getElementById('modal-bg-customizer');
      document.body.classList.remove('customizer-open');
      if (modal) {
        modal.classList.remove('active');
      }
      this.updateTriggerVisibility();
    }

    updateGradientUI() {
      const grad = this.getActiveGradient();
      const start = this.getGradStart();
      const end = this.getGradEnd();

      const preview = document.getElementById('customizer-gradient-preview');
      if (preview) preview.style.background = grad;

      const startSwatch = document.getElementById('customizer-grad-start-swatch');
      const startHex = document.getElementById('customizer-grad-start-hex');
      const startInput = document.getElementById('input-customizer-grad-start');
      if (startSwatch) startSwatch.style.backgroundColor = start;
      if (startHex) startHex.textContent = start.toUpperCase();
      if (startInput) startInput.value = start;

      const endSwatch = document.getElementById('customizer-grad-end-swatch');
      const endHex = document.getElementById('customizer-grad-end-hex');
      const endInput = document.getElementById('input-customizer-grad-end');
      if (endSwatch) endSwatch.style.backgroundColor = end;
      if (endHex) endHex.textContent = end.toUpperCase();
      if (endInput) endInput.value = end;
    }

    selectPreset(presetId) {
      if (!PRESETS[presetId]) return;
      this.currentPreset = presetId;
      this.syncActiveToModeSettings();
      this.saveSettings();
      this.updateStudioUI();
      window.soundEngine?.playClick();
      this.applyCurrentStyles();
    }

    applyCurrentStyles() {
      const p = PRESETS[this.currentPreset] || PRESETS.vibrant;
      const isLight = document.documentElement.getAttribute('data-theme') === 'light' || document.body.classList.contains('light-theme');
      const activeGrad = this.getActiveGradient();

      // 1. HOME SCREEN BACKGROUND TARGET (Applies rich gradient if Home target is toggled)
      const homeScreen = document.getElementById('screen-home');
      if (homeScreen) {
        if (this.applyToHome) {
          homeScreen.classList.add('has-custom-bg');
          homeScreen.style.setProperty('background', activeGrad, 'important');
          homeScreen.style.setProperty('background-image', activeGrad, 'important');
          document.documentElement.style.setProperty('--custom-home-bg', p.colors.background);
          document.documentElement.style.setProperty('--custom-home-bg-gradient', activeGrad);
        } else {
          homeScreen.classList.remove('has-custom-bg');
          homeScreen.style.removeProperty('background');
          homeScreen.style.removeProperty('background-image');
          document.documentElement.style.removeProperty('--custom-home-bg');
          document.documentElement.style.removeProperty('--custom-home-bg-gradient');
        }

        // Live Background Animation is always active and dynamically renders in both Dark & Light themes
        this.mountHomeCanvasAnimation(p);
      }

      // 2. CARDS TARGET (Applies matching gradient to profile and recent game cards - slider section excluded)
      const targetCards = document.querySelectorAll(
        '.profile-card, .recent-match-card, .gv-recent-card'
      );

      // Strictly ensure slider / carousel banner section has background color class removed
      const sliderElements = document.querySelectorAll(
        '.welcome-banner, .gv-carousel-banner, #gv-banner-carousel, .carousel-slide, .slide-welcome, .slide-footer'
      );
      sliderElements.forEach(el => {
        el.classList.remove('custom-card-styled', 'custom-card-mesh-animated');
      });

      // 3. MODALS & POPUPS TARGET (Applies matching gradient to all game setup & popup modals)
      const targetModals = document.querySelectorAll(
        '.modal-dialog, .notif-modal-dialog, .friend-modal-dialog, .share-link-dialog, .rules-guides-dialog, .piece-guide-dialog'
      );

      const cardBg = this.customGradStart && this.customGradEnd 
        ? `linear-gradient(135deg, ${this.customGradStart}e6 0%, ${this.customGradEnd}f2 100%)`
        : p.cardBg;

      if (this.applyToCards || this.applyToModals) {
        document.documentElement.style.setProperty('--custom-card-bg-gradient', cardBg);
        document.documentElement.style.setProperty('--custom-card-border-color', p.cardBorder);
        document.documentElement.style.setProperty('--custom-card-glow', p.cardGlow);
        document.documentElement.style.setProperty('--custom-card-accent-tint', p.cardAccent);
      } else {
        document.documentElement.style.removeProperty('--custom-card-bg-gradient');
        document.documentElement.style.removeProperty('--custom-card-border-color');
        document.documentElement.style.removeProperty('--custom-card-glow');
        document.documentElement.style.removeProperty('--custom-card-accent-tint');
      }

      if (this.applyToCards) {
        targetCards.forEach(card => {
          card.classList.add('custom-card-styled');
          if (this.animMode === 'mesh') {
            card.classList.add('custom-card-mesh-animated');
          } else {
            card.classList.remove('custom-card-mesh-animated');
          }
        });

        if (this.animMode === 'canvas') {
          this.mountCardCanvasAnimations(p);
        } else {
          this.unmountCardCanvasAnimations();
        }
      } else {
        targetCards.forEach(card => {
          card.classList.remove('custom-card-styled', 'custom-card-mesh-animated');
        });
        if (!this.applyToModals) {
          this.unmountCardCanvasAnimations();
        }
      }

      if (this.applyToModals) {
        targetModals.forEach(modal => {
          modal.classList.add('custom-card-styled');
          if (this.animMode === 'mesh') {
            modal.classList.add('custom-card-mesh-animated');
          } else {
            modal.classList.remove('custom-card-mesh-animated');
          }
        });
      } else {
        targetModals.forEach(modal => {
          modal.classList.remove('custom-card-styled', 'custom-card-mesh-animated');
        });
      }

      // 4. TOP NAV & FOOTER BACKGROUND TARGET (Applies matching gradient to Header & Bottom Bar)
      const navElements = document.querySelectorAll('.app-header, #main-app-header, .app-bottom-nav');
      if (this.applyToNav) {
        const navBg = this.customGradStart && this.customGradEnd
          ? `linear-gradient(135deg, ${this.customGradStart}f2 0%, ${this.customGradEnd}f7 100%)`
          : (p.navBg || p.cardBg);

        const solidSurfaceMatch = String(navBg || '').match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/);
        const navSurface = this.customGradStart || (solidSurfaceMatch ? solidSurfaceMatch[0] : '#141c30');

        document.documentElement.style.setProperty('--custom-nav-bg-gradient', navBg);
        document.documentElement.style.setProperty('--custom-nav-surface', navSurface);
        document.documentElement.style.setProperty('--custom-nav-border-color', p.cardBorder);
        document.documentElement.style.setProperty('--custom-nav-glow', p.cardGlow);

        navElements.forEach(el => {
          el.classList.add('custom-nav-styled');
        });
      } else {
        navElements.forEach(el => {
          el.classList.remove('custom-nav-styled');
        });
        document.documentElement.style.removeProperty('--custom-nav-bg-gradient');
        document.documentElement.style.removeProperty('--custom-nav-surface');
        document.documentElement.style.removeProperty('--custom-nav-border-color');
        document.documentElement.style.removeProperty('--custom-nav-glow');
      }
    }

    unmountHomeCanvasAnimation() {
      if (this.customAnimLoop) {
        cancelAnimationFrame(this.customAnimLoop);
        this.customAnimLoop = null;
      }
      if (this._canvasResizeHandler) {
        window.removeEventListener('resize', this._canvasResizeHandler);
        this._canvasResizeHandler = null;
      }
      if (this.homeHeaderEngine && typeof this.homeHeaderEngine.destroy === 'function') {
        try { this.homeHeaderEngine.destroy(); } catch (e) {}
        this.homeHeaderEngine = null;
      }
      const canvasContainer = document.getElementById('home-animated-canvas-bg');
      if (canvasContainer) {
        canvasContainer.innerHTML = '';
      }
    }

    mountHomeCanvasAnimation(preset) {
      const homeScreen = document.getElementById('screen-home');
      if (!homeScreen) return;

      let canvasContainer = document.getElementById('home-animated-canvas-bg');
      if (!canvasContainer) {
        canvasContainer = document.createElement('div');
        canvasContainer.id = 'home-animated-canvas-bg';
        canvasContainer.className = 'home-animated-canvas-bg';
        homeScreen.insertBefore(canvasContainer, homeScreen.firstChild);
      }

      this.unmountHomeCanvasAnimation();

      const isLight = document.documentElement.getAttribute('data-theme') === 'light' || document.body.classList.contains('light-theme');
      const mode = this.animMode || 'confetti';

      // Create high-res canvas for custom canvas modes (confetti, bubbles, stars, hearts, mesh, particles)
      const canvas = document.createElement('canvas');
      canvasContainer.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let width = 0;
      let height = 0;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const resize = () => {
        const rect = homeScreen.getBoundingClientRect();
        width = Math.max(rect.width, homeScreen.clientWidth, canvasContainer.clientWidth, 320);
        height = Math.max(rect.height, homeScreen.clientHeight, canvasContainer.clientHeight, 400);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();

      this._canvasResizeHandler = () => {
        resize();
      };
      window.addEventListener('resize', this._canvasResizeHandler);

      let items = [];
      const particleColors = (preset && preset.colors && preset.colors.particles) || ['#a855f7', '#ec4899', '#3b82f6', '#06b6d4'];

      if (mode === 'confetti') {
        const confettiColors = isLight
          ? ['#e11d48', '#d946ef', '#7c3aed', '#0284c7', '#059669', '#d97706', '#ea580c']
          : ['#f43f5e', '#ec4899', '#a855f7', '#3b82f6', '#06b6d4', '#10b981', '#fbbf24', '#f97316'];
        for (let i = 0; i < 45; i++) {
          items.push({
            x: Math.random() * width,
            y: Math.random() * height,
            w: 8 + Math.random() * 8,
            h: 4 + Math.random() * 6,
            color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
            vy: 1.2 + Math.random() * 2.2,
            vx: (Math.random() - 0.5) * 1.5,
            angle: Math.random() * Math.PI * 2,
            vAngle: (Math.random() - 0.5) * 0.08,
            swayPhase: Math.random() * Math.PI * 2,
            swaySpeed: 0.02 + Math.random() * 0.03
          });
        }
      } else if (mode === 'bubbles') {
        for (let i = 0; i < 30; i++) {
          items.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 7 + Math.random() * 20,
            vy: 0.6 + Math.random() * 1.4,
            swayPhase: Math.random() * Math.PI * 2,
            swaySpeed: 0.015 + Math.random() * 0.025,
            color: particleColors[i % particleColors.length],
            alpha: 0.3 + Math.random() * 0.45
          });
        }
      } else if (mode === 'emojis') {
        const emojiPool = ['😍', '🔥', '❤️', '😂', '🎉', '⭐', '⚡', '👑', '🥳', '😎', '💯', '✨'];
        for (let i = 0; i < 24; i++) {
          const char = emojiPool[i % emojiPool.length];
          const isHeart = char === '❤️';
          items.push({
            x: Math.random() * width,
            y: Math.random() * height,
            char,
            isHeart,
            r: 14 + Math.random() * 16,
            fontSize: 16 + Math.random() * 16,
            vy: 0.6 + Math.random() * 1.3,
            swayPhase: Math.random() * Math.PI * 2,
            swaySpeed: 0.015 + Math.random() * 0.03,
            color: particleColors[i % particleColors.length],
            alpha: isLight ? (0.65 + Math.random() * 0.3) : (0.55 + Math.random() * 0.4)
          });
        }
      } else if (mode === 'stars') {
        const starColors = isLight
          ? ['#d97706', '#7c3aed', '#0284c7', '#e11d48', '#2563eb']
          : ['#fbbf24', '#67e8f9', '#ffffff', '#c084fc', '#f472b6'];
        for (let i = 0; i < 55; i++) {
          items.push({
            x: Math.random() * width,
            y: Math.random() * height,
            size: 2.5 + Math.random() * 4.5,
            pulsePhase: Math.random() * Math.PI * 2,
            pulseSpeed: 0.03 + Math.random() * 0.05,
            color: starColors[i % starColors.length],
            isCross: Math.random() > 0.35
          });
        }
      } else if (mode === 'hearts') {
        const heartColors = isLight
          ? ['#e11d48', '#db2777', '#9333ea', '#c026d3', '#f43f5e']
          : ['#f43f5e', '#ec4899', '#a855f7', '#d946ef', '#fb7185'];
        for (let i = 0; i < 24; i++) {
          items.push({
            x: Math.random() * width,
            y: Math.random() * height,
            size: 11 + Math.random() * 16,
            vy: 0.5 + Math.random() * 1.2,
            swayPhase: Math.random() * Math.PI * 2,
            swaySpeed: 0.02 + Math.random() * 0.03,
            color: heartColors[Math.floor(Math.random() * heartColors.length)],
            alpha: isLight ? (0.55 + Math.random() * 0.35) : (0.4 + Math.random() * 0.45)
          });
        }
      } else if (mode === 'mesh') {
        const meshColors = isLight
          ? ['#818cf8', '#38bdf8', '#f472b6', '#34d399', '#fbbf24']
          : particleColors;
        for (let i = 0; i < 5; i++) {
          items.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 140 + Math.random() * 180,
            vx: (Math.random() - 0.5) * 0.8,
            vy: (Math.random() - 0.5) * 0.8,
            color: meshColors[i % meshColors.length]
          });
        }
      } else if (mode === 'particles') {
        const pColors = isLight 
          ? ['#0284c7', '#8b5cf6', '#ec4899', '#06b6d4', '#2563eb'] 
          : particleColors;
        for (let i = 0; i < 30; i++) {
          items.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 6 + Math.random() * 15,
            vx: (Math.random() - 0.5) * 0.9,
            vy: (Math.random() - 0.5) * 0.9,
            pulsePhase: Math.random() * Math.PI * 2,
            pulseSpeed: 0.02 + Math.random() * 0.03,
            color: pColors[i % pColors.length],
            alpha: isLight ? 0.55 : 0.45
          });
        }
      }

      const render = () => {
        ctx.clearRect(0, 0, width, height);

        if (mode === 'confetti') {
          for (let c of items) {
            c.y += c.vy;
            c.x += Math.sin(c.swayPhase) * 1.2 + c.vx;
            c.swayPhase += c.swaySpeed;
            c.angle += c.vAngle;

            if (c.y > height + 20) {
              c.y = -20;
              c.x = Math.random() * width;
            }
            if (c.x < -20) c.x = width + 20;
            if (c.x > width + 20) c.x = -20;

            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.rotate(c.angle);
            ctx.fillStyle = c.color;
            ctx.shadowColor = c.color;
            ctx.shadowBlur = isLight ? 3 : 6;
            ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
            ctx.restore();
          }
        } else if (mode === 'bubbles') {
          for (let b of items) {
            b.y -= b.vy;
            b.x += Math.sin(b.swayPhase) * 0.8;
            b.swayPhase += b.swaySpeed;

            if (b.y < -30) {
              b.y = height + 30;
              b.x = Math.random() * width;
            }

            ctx.save();
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fillStyle = isLight ? `rgba(14, 165, 233, 0.15)` : `rgba(255, 255, 255, ${b.alpha * 0.22})`;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = isLight ? `rgba(2, 132, 199, 0.5)` : `rgba(255, 255, 255, ${b.alpha * 0.65})`;
            ctx.stroke();

            // Specular reflection highlight
            ctx.beginPath();
            ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.25, 0, Math.PI * 2);
            ctx.fillStyle = isLight ? `rgba(255, 255, 255, 0.85)` : `rgba(255, 255, 255, ${b.alpha * 0.85})`;
            ctx.fill();
            ctx.restore();
          }
        } else if (mode === 'emojis') {
          for (let em of items) {
            em.y -= em.vy;
            em.x += Math.sin(em.swayPhase) * 1.1;
            em.swayPhase += em.swaySpeed;

            if (em.y < -45) {
              em.y = height + 45;
              em.x = Math.random() * width;
            }

            ctx.save();
            ctx.globalAlpha = em.alpha;

            // Translucent glowing glass bubble around emoji (matching bubbles animation!)
            ctx.beginPath();
            ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
            ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.12)';
            ctx.fill();
            ctx.lineWidth = 1.3;
            ctx.strokeStyle = isLight ? 'rgba(14, 165, 233, 0.55)' : 'rgba(255, 255, 255, 0.4)';
            ctx.stroke();

            // Bubble specular reflection shine
            ctx.beginPath();
            ctx.arc(em.x - em.r * 0.35, em.y - em.r * 0.35, em.r * 0.25, 0, Math.PI * 2);
            ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.9)' : 'rgba(255, 255, 255, 0.75)';
            ctx.fill();

            // Centered Emoji Glyph
            ctx.font = `${em.fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            if (em.isHeart) {
              ctx.shadowColor = '#ff2a5f';
              ctx.shadowBlur = 10;
            }
            ctx.fillText(em.char, em.x, em.y + 1);

            ctx.restore();
          }
        } else if (mode === 'stars') {
          for (let s of items) {
            s.pulsePhase += s.pulseSpeed;
            const alpha = 0.35 + 0.65 * Math.abs(Math.sin(s.pulsePhase));

            ctx.save();
            ctx.fillStyle = s.color;
            ctx.shadowColor = s.color;
            ctx.shadowBlur = isLight ? 4 : s.size * 3;
            ctx.globalAlpha = alpha;

            if (s.isCross) {
              // Draw 4-point cross star
              const len = s.size * 2.2;
              ctx.beginPath();
              ctx.moveTo(s.x, s.y - len);
              ctx.lineTo(s.x, s.y + len);
              ctx.moveTo(s.x - len, s.y);
              ctx.lineTo(s.x + len, s.y);
              ctx.lineWidth = 1.4;
              ctx.strokeStyle = s.color;
              ctx.stroke();
            } else {
              ctx.beginPath();
              ctx.arc(s.x, s.y, s.size * 0.8, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        } else if (mode === 'hearts') {
          for (let h of items) {
            h.y -= h.vy;
            h.x += Math.sin(h.swayPhase) * 1.1;
            h.swayPhase += h.swaySpeed;

            if (h.y < -30) {
              h.y = height + 30;
              h.x = Math.random() * width;
            }

            ctx.save();
            ctx.globalAlpha = h.alpha;
            ctx.fillStyle = h.color;
            ctx.shadowColor = h.color;
            ctx.shadowBlur = isLight ? 5 : 10;

            const s = h.size;
            const hx = h.x;
            const hy = h.y;
            ctx.beginPath();
            ctx.moveTo(hx, hy + s * 0.3);
            ctx.bezierCurveTo(hx, hy, hx - s / 2, hy, hx - s / 2, hy + s * 0.3);
            ctx.bezierCurveTo(hx - s / 2, hy + (s * 1.3) / 2, hx, hy + s * 0.9, hx, hy + s);
            ctx.bezierCurveTo(hx, hy + s * 0.9, hx + s / 2, hy + (s * 1.3) / 2, hx + s / 2, hy + s * 0.3);
            ctx.bezierCurveTo(hx + s / 2, hy, hx, hy, hx, hy + s * 0.3);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        } else if (mode === 'mesh') {
          ctx.save();
          ctx.globalCompositeOperation = isLight ? 'multiply' : 'screen';
          for (let m of items) {
            m.x += m.vx;
            m.y += m.vy;
            if (m.x < -m.r) m.vx = Math.abs(m.vx);
            if (m.x > width + m.r) m.vx = -Math.abs(m.vx);
            if (m.y < -m.r) m.vy = Math.abs(m.vy);
            if (m.y > height + m.r) m.vy = -Math.abs(m.vy);

            const grad = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
            grad.addColorStop(0, m.color + (isLight ? '44' : 'bb'));
            grad.addColorStop(0.6, m.color + (isLight ? '18' : '44'));
            grad.addColorStop(1, 'transparent');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (mode === 'particles') {
          for (let p of items) {
            p.x += p.vx;
            p.y += p.vy;
            p.pulsePhase += p.pulseSpeed;

            if (p.x < 0) p.vx = Math.abs(p.vx);
            if (p.x > width) p.vx = -Math.abs(p.vx);
            if (p.y < 0) p.vy = Math.abs(p.vy);
            if (p.y > height) p.vy = -Math.abs(p.vy);

            const r = p.r * (0.8 + 0.3 * Math.sin(p.pulsePhase));
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
            grad.addColorStop(0, p.color);
            grad.addColorStop(1, 'transparent');

            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = grad;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = isLight ? 4 : 10;
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        this.customAnimLoop = requestAnimationFrame(render);
      };

      this.customAnimLoop = requestAnimationFrame(render);
    }

    mountCardCanvasAnimations(preset) {
      this.unmountCardCanvasAnimations();

      const EngineClass = window.RTechCodingHeader || window.FinisherHeader;
      if (!EngineClass) return;

      // Mount into Profile Card only (slider section strictly excluded)
      const specialCards = document.querySelectorAll('.profile-card');

      specialCards.forEach((card, idx) => {
        let box = card.querySelector('.card-animated-canvas-box');
        if (!box) {
          box = document.createElement('div');
          box.className = 'card-animated-canvas-box finisher-header rtechcoding-header';
          box.style.position = 'absolute';
          box.style.inset = '0';
          box.style.width = '100%';
          box.style.height = '100%';
          box.style.pointerEvents = 'none';
          box.style.zIndex = '0';
          box.style.opacity = '0.78';
          card.insertBefore(box, card.firstChild);
        }

        try {
          const cardConfig = {
            element: box,
            count: Math.min(preset.count, 4),
            size: { min: 140, max: 280, pulse: 0.2 },
            speed: { x: { min: 0.1, max: 0.3 }, y: { min: 0.1, max: 0.3 } },
            colors: {
              background: 'transparent',
              particles: preset.colors.particles
            },
            blending: preset.blending || 'screen',
            opacity: { center: 0.9, edge: 0.1 },
            skew: 0,
            shapes: preset.shapes || ['c']
          };

          const instance = new EngineClass(cardConfig);
          this.cardHeaderEngines.push(instance);
        } catch (err) {
          console.warn('Card canvas init failed', err);
        }
      });
    }

    unmountCardCanvasAnimations() {
      this.cardHeaderEngines = [];
      const canvasBoxes = document.querySelectorAll('.card-animated-canvas-box');
      canvasBoxes.forEach(box => box.remove());
    }

    resetToDefaults() {
      if (this.syncBothModes) {
        this.currentPreset = 'rtechcyber';
        this.applyToHome = false;
        this.applyToCards = false;
        this.applyToModals = false;
        this.applyToNav = false;
        this.animMode = 'confetti';
        this.customGradStart = null;
        this.customGradEnd = null;
        this.darkSettings = {
          preset: 'rtechcyber',
          applyToHome: false,
          applyToCards: false,
          applyToModals: false,
          applyToNav: false,
          animMode: 'confetti',
          customGradStart: null,
          customGradEnd: null
        };
        this.lightSettings = {
          preset: 'rtechcyber',
          applyToHome: false,
          applyToCards: false,
          applyToModals: false,
          applyToNav: false,
          animMode: 'confetti',
          customGradStart: null,
          customGradEnd: null
        };
      } else {
        const isLight = this.isLightMode();
        if (isLight) {
          this.lightSettings = {
            preset: 'bubbles',
            applyToHome: false,
            applyToCards: false,
            applyToModals: false,
            applyToNav: false,
            animMode: 'bubbles',
            customGradStart: null,
            customGradEnd: null
          };
        } else {
          this.darkSettings = {
            preset: 'rtechcyber',
            applyToHome: false,
            applyToCards: false,
            applyToModals: false,
            applyToNav: false,
            animMode: 'confetti',
            customGradStart: null,
            customGradEnd: null
          };
        }
        this.loadCurrentModeSettings();
      }

      this.saveSettings();
      this.updateStudioUI();
      this.applyCurrentStyles();
      this.closeStudio();
      window.soundEngine?.playSuccess?.();
    }
  }

  // Initialize and attach to window
  window.backgroundCustomizer = new BackgroundCustomizer();

})();
