// Main game controller for 龙腾 · Lóngténg

import { DRAGON_TIERS, getDragonTierByPoints, renderDragonPreview } from './dragons.js?v=4';
import { getBiomeForAltitude } from './biomes.js?v=4';
import { WorldRenderer } from './renderer.js?v=4';
import { soundFX } from './audio.js?v=4';
import {
  matchAnswer,
  getSuggestions,
  pickRareExamples,
  getDailyPrompts,
  getFreePrompts,
  getLocalDateKey
} from './matcher.js?v=4';

const STORAGE_KEY = 'longteng_save_v1';
const ROUND_SECONDS = 35;

const DEFAULT_SAVE = {
  bestAltitude: 0,
  gamesPlayed: 0,
  streak: 0,
  lastDailyDate: null,
  dailyResults: {},
  dragonCounts: {
    liyu: 0,
    jiaolong: 0,
    fucanglong: 0,
    qinglong: 0,
    yinglong: 0,
    huanglong: 0
  },
  muted: false,
  freeTheme: 'mixed',
  freeTimer: 'timed',
  answerLang: 'culture_fr',
  recentPromptIds: []
};

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      dragonCounts: { ...DEFAULT_SAVE.dragonCounts, ...(parsed.dragonCounts || {}) },
      dailyResults: parsed.dailyResults || {}
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

function persistSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore private mode / quota errors
  }
}

class LongtengApp {
  constructor() {
    this.save = loadSave();
    soundFX.setMuted(this.save.muted);

    this.els = {
      worldCanvas: document.getElementById('world-canvas'),
      hudBrand: document.getElementById('hud-brand'),
      hudAltitude: document.getElementById('hud-altitude'),
      hudRoundPill: document.getElementById('hud-round-pill'),
      hudBiome: document.getElementById('hud-biome'),
      biomeBanner: document.getElementById('biome-banner'),
      biomeBannerKicker: document.getElementById('biome-banner-kicker'),
      biomeBannerTitle: document.getElementById('biome-banner-title'),

      btnBestiary: document.getElementById('btn-bestiary'),
      btnOpenBestiaryHome: document.getElementById('btn-open-bestiary-home'),
      btnCloseBestiary: document.getElementById('btn-close-bestiary'),
      modalBestiary: document.getElementById('modal-bestiary'),
      bestiaryGrid: document.getElementById('bestiary-grid'),

      btnSound: document.getElementById('btn-sound'),
      soundIcon: document.getElementById('sound-icon'),
      btnFullscreen: document.getElementById('btn-fullscreen'),
      toastMsg: document.getElementById('toast-msg'),

      viewHome: document.getElementById('view-home'),
      viewPlay: document.getElementById('view-play'),
      viewReveal: document.getElementById('view-reveal'),
      viewSummary: document.getElementById('view-summary'),

      homeDragonCanvas: document.getElementById('home-dragon-canvas'),
      btnDaily: document.getElementById('btn-daily'),
      dailyDateLabel: document.getElementById('daily-date-label'),
      dailyStatusText: document.getElementById('daily-status-text'),
      btnFree: document.getElementById('btn-free'),
      statBestAlt: document.getElementById('stat-best-alt'),
      statStreak: document.getElementById('stat-streak'),
      statDragons: document.getElementById('stat-dragons'),

      playCategoryBadge: document.getElementById('play-category-badge'),
      playFormatBadge: document.getElementById('play-format-badge'),
      timerPill: document.getElementById('timer-pill'),
      timerText: document.getElementById('timer-text'),
      timerTrack: document.getElementById('timer-track'),
      timerBar: document.getElementById('timer-bar'),
      promptQuestion: document.getElementById('prompt-question'),
      promptHint: document.getElementById('prompt-hint'),
      answerForm: document.getElementById('answer-form'),
      autocompleteList: document.getElementById('autocomplete-list'),
      answerInput: document.getElementById('answer-input'),
      btnSubmit: document.getElementById('btn-submit'),
      inputFeedback: document.getElementById('input-feedback'),
      btnSkip: document.getElementById('btn-skip'),

      revealDragonBox: document.querySelector('.reveal-dragon-box'),
      revealDragonCanvas: document.getElementById('reveal-dragon-canvas'),
      revealTierBadge: document.getElementById('reveal-tier-badge'),
      revealPts: document.getElementById('reveal-pts'),
      revealDragonName: document.getElementById('reveal-dragon-name'),
      revealDragonLore: document.getElementById('reveal-dragon-lore'),
      revealAnswerBox: document.getElementById('reveal-answer-box'),
      revealHanzi: document.getElementById('reveal-hanzi'),
      revealPinyin: document.getElementById('reveal-pinyin'),
      revealFr: document.getElementById('reveal-fr'),
      revealNote: document.getElementById('reveal-note'),
      revealRareList: document.getElementById('reveal-rare-list'),
      btnNextRound: document.getElementById('btn-next-round'),

      summaryDragonCanvas: document.getElementById('summary-dragon-canvas'),
      summaryAltitude: document.getElementById('summary-altitude'),
      summarySubtitle: document.getElementById('summary-subtitle'),
      summaryRounds: document.getElementById('summary-rounds'),
      btnShare: document.getElementById('btn-share'),
      btnReplay: document.getElementById('btn-replay'),
      btnHome: document.getElementById('btn-home'),
      shareFeedback: document.getElementById('share-feedback')
    };

    this.currentView = 'home';
    this.isComposing = false;
    this.suggestions = [];
    this.activeSuggestionIdx = -1;
    this.timerInterval = null;
    this.bannerTimeout = null;
    this.toastTimeout = null;
    this.climbTimeout = null;
    this.bestiaryCanvases = [];

    this.session = null;
    this.lastSummaryData = null;
    this.revealTierId = 'jiaolong';
    this.summaryTierId = 'huanglong';

    this.world = new WorldRenderer(this.els.worldCanvas, {
      onBiomeChange: (biome) => this.showBiomeBanner(biome),
      onAltitudeDisplay: (alt, biome) => {
        this.els.hudAltitude.textContent = alt.toLocaleString('fr-FR');
        this.els.hudBiome.textContent = `${biome.hanzi} · ${biome.name}`;
      }
    });

    this.bindEvents();
    this.syncSettingsUI();
    this.refreshHomeStats();
    this.world.snapAltitude(0);
    this.world.setDragonYRatio(0.20);
    this.world.summonDragon('qinglong', 0);
    this.world.start();
    this.startPreviewLoop();
  }

  bindEvents() {
    window.addEventListener('resize', () => this.world.resize());

    // Tablet virtual keyboard adaptation via visualViewport
    if (window.visualViewport) {
      const updateViewport = () => {
        const vv = window.visualViewport;
        const kbOffset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
        document.documentElement.style.setProperty('--kb-offset', `${kbOffset}px`);
        document.body.classList.toggle('keyboard-open', kbOffset > 120);
      };
      window.visualViewport.addEventListener('resize', updateViewport);
      window.visualViewport.addEventListener('scroll', updateViewport);
    }

    // Navigation & HUD
    this.els.hudBrand.addEventListener('click', () => {
      soundFX.playClick();
      this.goHome();
    });

    this.els.btnSound.addEventListener('click', () => {
      this.save.muted = !this.save.muted;
      soundFX.setMuted(this.save.muted);
      persistSave(this.save);
      this.syncSettingsUI();
      if (!this.save.muted) soundFX.playClick();
    });

    this.els.btnFullscreen.addEventListener('click', () => {
      soundFX.playClick();
      this.toggleFullscreen();
    });

    this.els.btnBestiary.addEventListener('click', () => {
      soundFX.playClick();
      this.openBestiary();
    });

    this.els.btnOpenBestiaryHome.addEventListener('click', () => {
      soundFX.playClick();
      this.openBestiary();
    });

    this.els.btnCloseBestiary.addEventListener('click', () => {
      soundFX.playClick();
      this.closeBestiary();
    });

    this.els.modalBestiary.addEventListener('click', (e) => {
      if (e.target === this.els.modalBestiary) {
        this.closeBestiary();
      }
    });

    // Segmented selectors for Mode Libre
    document.querySelectorAll('.seg-btn[data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        this.save.freeTheme = btn.dataset.theme;
        persistSave(this.save);
        this.syncSettingsUI();
      });
    });

    document.querySelectorAll('.seg-btn[data-timer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        this.save.freeTimer = btn.dataset.timer;
        persistSave(this.save);
        this.syncSettingsUI();
      });
    });

    document.querySelectorAll('.seg-btn[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        this.save.answerLang = btn.dataset.lang;
        persistSave(this.save);
        this.syncSettingsUI();
      });
    });

    // Start buttons
    this.els.btnDaily.addEventListener('click', () => {
      soundFX.playClick();
      this.startDailyOrShowResult();
    });

    this.els.btnFree.addEventListener('click', () => {
      soundFX.playClick();
      this.startGame('free');
    });

    // Chinese IME composition tracking & autocomplete navigation
    this.els.answerInput.addEventListener('compositionstart', () => {
      this.isComposing = true;
    });
    this.els.answerInput.addEventListener('compositionend', () => {
      this.isComposing = false;
      this.renderSuggestions();
    });
    this.els.answerInput.addEventListener('input', () => {
      if (this.isComposing) return;
      this.renderSuggestions();
    });
    this.els.answerInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.isComposing || this.isComposing || e.keyCode === 229)) {
        e.preventDefault();
        return;
      }
      if (!this.suggestions.length || this.els.autocompleteList.classList.contains('hidden')) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx = (this.activeSuggestionIdx + 1) % this.suggestions.length;
        this.updateActiveSuggestion(nextIdx);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prevIdx = this.activeSuggestionIdx <= 0
          ? this.suggestions.length - 1
          : this.activeSuggestionIdx - 1;
        this.updateActiveSuggestion(prevIdx);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.hideSuggestions();
      } else if (e.key === 'Enter' && this.activeSuggestionIdx >= 0) {
        const chosen = this.suggestions[this.activeSuggestionIdx];
        if (chosen) {
          e.preventDefault();
          this.acceptSuggestion(chosen);
        }
      }
    });

    this.els.answerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.isComposing) return;
      this.hideSuggestions();
      this.handleSubmitAnswer();
    });

    this.els.btnSkip.addEventListener('click', () => {
      this.finishRound(null, 'skipped');
    });

    this.els.btnNextRound.addEventListener('click', () => {
      soundFX.playClick();
      this.advanceRound();
    });

    this.els.btnShare.addEventListener('click', () => {
      soundFX.playClick();
      this.shareResult();
    });

    this.els.btnReplay.addEventListener('click', () => {
      soundFX.playClick();
      this.startGame('free');
    });

    this.els.btnHome.addEventListener('click', () => {
      soundFX.playClick();
      this.goHome();
    });
  }

  syncSettingsUI() {
    this.els.soundIcon.textContent = this.save.muted ? '🔇' : '🔊';
    document.querySelectorAll('.seg-btn[data-theme]').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.theme === this.save.freeTheme);
    });
    document.querySelectorAll('.seg-btn[data-timer]').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.timer === this.save.freeTimer);
    });
    document.querySelectorAll('.seg-btn[data-lang]').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.lang === this.save.answerLang);
    });
  }

  isFrenchAllowed(prompt) {
    if (this.save.answerLang === 'all_fr') return true;
    if (this.save.answerLang === 'zh_only') return false;
    return prompt.category === 'culture';
  }

  refreshHomeStats() {
    const today = getLocalDateKey();
    const todayFormatted = new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short'
    });
    this.els.dailyDateLabel.textContent = todayFormatted;

    const doneToday = this.save.dailyResults[today];
    if (doneToday) {
      this.els.dailyStatusText.textContent = `Terminé aujourd'hui (${doneToday.altitude.toLocaleString('fr-FR')} m) · Voir`;
    } else {
      this.els.dailyStatusText.textContent = 'Même série pour tous · 7 manches';
    }

    this.els.statBestAlt.textContent = `${this.save.bestAltitude.toLocaleString('fr-FR')} m`;
    this.els.statStreak.textContent = String(this.save.streak || 0);
    const unlockedDragons = DRAGON_TIERS.filter((t) => (this.save.dragonCounts[t.id] || 0) > 0).length;
    this.els.statDragons.textContent = `${unlockedDragons}/${DRAGON_TIERS.length}`;
  }

  switchView(name) {
    this.currentView = name;
    this.els.viewHome.classList.toggle('hidden', name !== 'home');
    this.els.viewPlay.classList.toggle('hidden', name !== 'play');
    this.els.viewReveal.classList.toggle('hidden', name !== 'reveal');
    this.els.viewSummary.classList.toggle('hidden', name !== 'summary');
    this.els.hudRoundPill.classList.toggle('hidden', name !== 'play' && name !== 'reveal');
    this.world.setDragonYRatio(name === 'home' ? 0.20 : 0.30);
  }

  goHome() {
    this.stopTimer();
    this.hideSuggestions();
    this.session = null;
    this.refreshHomeStats();
    this.world.snapAltitude(0);
    this.world.summonDragon('qinglong', 0);
    this.switchView('home');
  }

  startDailyOrShowResult() {
    const today = getLocalDateKey();
    const existing = this.save.dailyResults[today];
    if (existing) {
      this.showSummaryFromData(existing);
      return;
    }
    this.startGame('daily');
  }

  startGame(mode) {
    this.stopTimer();
    const today = getLocalDateKey();
    const prompts =
      mode === 'daily'
        ? getDailyPrompts(today)
        : getFreePrompts(this.save.freeTheme, this.save.recentPromptIds);

    const timed = mode === 'daily' ? true : this.save.freeTimer === 'timed';

    this.session = {
      mode,
      dateKey: today,
      timed,
      prompts,
      roundIdx: 0,
      altitude: 0,
      points: 0,
      results: []
    };

    this.world.snapAltitude(0);
    this.world.summonDragon('jiaolong', 0);
    this.loadCurrentRound();
  }

  loadCurrentRound() {
    const { prompts, roundIdx, timed } = this.session;
    const prompt = prompts[roundIdx];
    const allowFr = this.isFrenchAllowed(prompt);

    this.els.hudRoundPill.textContent = `${roundIdx + 1}/${prompts.length}`;
    this.els.playCategoryBadge.textContent =
      prompt.category === 'vocab' ? 'VOCABULAIRE' : 'CULTURE CHINOISE';
    this.els.playCategoryBadge.className = `pixel-tag ${
      prompt.category === 'vocab' ? 'tag-celadon' : 'tag-vermilion'
    }`;

    this.els.playFormatBadge.textContent = allowFr ? '汉字 · Pinyin · FR' : '汉字 · Pinyin';
    this.els.answerInput.placeholder = allowFr
      ? 'Tape en 汉字, pinyin ou français...'
      : 'Tape en 汉字 ou pinyin...';

    this.els.promptQuestion.textContent = prompt.question;
    this.els.promptHint.textContent = prompt.hint;
    this.els.answerInput.value = '';
    this.hideSuggestions();
    this.els.inputFeedback.textContent = '';
    this.els.inputFeedback.className = 'input-feedback';

    this.switchView('play');
    this.startRoundTimer(timed);

    // Slight delay ensures keyboard focus settles cleanly on mobile/tablet
    setTimeout(() => {
      if (this.currentView === 'play') {
        this.els.answerInput.focus();
      }
    }, 60);
  }

  startRoundTimer(timed) {
    this.stopTimer();
    if (!timed) {
      this.els.timerText.textContent = '∞ Détente';
      this.els.timerPill.classList.remove('is-urgent');
      this.els.timerBar.style.width = '100%';
      this.els.timerBar.classList.remove('is-urgent');
      return;
    }

    const totalMs = ROUND_SECONDS * 1000;
    const endAt = performance.now() + totalMs;

    const updateTimer = () => {
      const remMs = Math.max(0, endAt - performance.now());
      const sec = Math.ceil(remMs / 1000);
      const pct = Math.max(0, Math.min(100, (remMs / totalMs) * 100));

      this.els.timerText.textContent = `${sec}s`;
      this.els.timerBar.style.width = `${pct}%`;

      const urgent = sec <= 8;
      this.els.timerPill.classList.toggle('is-urgent', urgent);
      this.els.timerBar.classList.toggle('is-urgent', urgent);

      if (remMs <= 0) {
        this.finishRound(null, 'timeout');
      }
    };

    updateTimer();
    this.timerInterval = setInterval(updateTimer, 100);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  handleSubmitAnswer() {
    if (!this.session || this.currentView !== 'play') return;
    const prompt = this.session.prompts[this.session.roundIdx];
    const raw = this.els.answerInput.value;
    const allowFr = this.isFrenchAllowed(prompt);

    const res = matchAnswer(prompt, raw, { allowFrench: allowFr });
    if (res.matched) {
      this.finishRound(res.answer, res.matchType);
      return;
    }

    // Invalid answer does NOT end the round — shake & let player retry
    soundFX.playInvalid();
    this.els.answerInput.classList.remove('shake');
    void this.els.answerInput.offsetWidth;
    this.els.answerInput.classList.add('shake');

    if (res.reason === 'empty') {
      this.els.inputFeedback.textContent = allowFr
        ? 'Écris un mot en 汉字, pinyin ou français !'
        : 'Écris un mot en 汉字 ou en pinyin !';
      this.els.inputFeedback.className = 'input-feedback';
    } else if (res.reason === 'french_hint') {
      this.els.inputFeedback.textContent =
        'Bonne réponse en français ! Ici réponds en 汉字 ou pinyin (ou active « FR partout »).';
      this.els.inputFeedback.className = 'input-feedback is-hint';
    } else {
      this.els.inputFeedback.textContent = 'Non reconnu pour cette question — essaie une autre réponse !';
      this.els.inputFeedback.className = 'input-feedback';
    }

    this.els.answerInput.focus();
  }

  hideSuggestions() {
    this.suggestions = [];
    this.activeSuggestionIdx = -1;
    if (this.els.autocompleteList) {
      this.els.autocompleteList.innerHTML = '';
      this.els.autocompleteList.classList.add('hidden');
    }
    if (this.els.answerInput) {
      this.els.answerInput.removeAttribute('aria-activedescendant');
    }
  }

  updateActiveSuggestion(idx) {
    this.activeSuggestionIdx = idx;
    const items = this.els.autocompleteList.querySelectorAll('.autocomplete-item');
    items.forEach((el, i) => {
      const active = i === idx;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) {
        this.els.answerInput.setAttribute('aria-activedescendant', el.id);
      }
    });
    if (idx < 0 || idx >= items.length) {
      this.els.answerInput.removeAttribute('aria-activedescendant');
    }
  }

  acceptSuggestion(suggestion) {
    if (!suggestion) return;
    this.els.answerInput.value = suggestion.submitValue;
    this.hideSuggestions();
    this.handleSubmitAnswer();
  }

  renderSuggestions() {
    if (!this.session || this.currentView !== 'play' || this.isComposing) return;
    const prompt = this.session.prompts[this.session.roundIdx];
    const allowFr = this.isFrenchAllowed(prompt);
    const list = getSuggestions(prompt, this.els.answerInput.value, {
      allowFrench: allowFr,
      limit: 5,
    });

    if (!list.length) {
      this.hideSuggestions();
      return;
    }

    this.suggestions = list;
    this.activeSuggestionIdx = -1;
    this.els.answerInput.removeAttribute('aria-activedescendant');

    const box = this.els.autocompleteList;
    box.innerHTML = '';

    const hasTypoFallback = list.some((s) => s.isTypoFallback);
    const cue = document.createElement('div');
    cue.className = 'autocomplete-cue';
    cue.textContent = hasTypoFallback
      ? 'Orthographe proche — touche pour valider'
      : 'Suggestions — touche pour valider';
    box.appendChild(cue);

    list.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'autocomplete-item';
      btn.id = `ac-opt-${idx}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', 'false');

      const primary = document.createElement('span');
      primary.className = 'autocomplete-primary';
      primary.textContent = item.hanzi;
      btn.appendChild(primary);

      const secondary = document.createElement('span');
      secondary.className = 'autocomplete-secondary';
      secondary.textContent = item.fr ? `${item.pinyin} · ${item.fr}` : item.pinyin;
      btn.appendChild(secondary);

      if (item.isTypoFallback) {
        const tag = document.createElement('span');
        tag.className = 'autocomplete-typo-tag';
        tag.textContent = 'proche';
        btn.appendChild(tag);
      }

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.acceptSuggestion(item);
      });
      btn.addEventListener('click', (e) => {
        if (e.detail === 0) {
          this.acceptSuggestion(item);
        }
      });

      box.appendChild(btn);
    });

    box.classList.remove('hidden');
  }

  finishRound(matchedAnswer, status) {
    if (!this.session || this.currentView !== 'play') return;
    this.stopTimer();
    this.hideSuggestions();
    this.els.answerInput.blur();

    const prompt = this.session.prompts[this.session.roundIdx];
    const points = matchedAnswer ? matchedAnswer.points : 0;
    const tier = getDragonTierByPoints(points);

    this.session.points += points;
    this.session.altitude += tier.meters;
    this.session.results.push({
      promptId: prompt.id,
      question: prompt.question,
      category: prompt.category,
      tierId: tier.id,
      tierEmoji: tier.emoji,
      tierTitle: tier.title,
      tierHanzi: tier.hanzi,
      points,
      meters: tier.meters,
      answer: matchedAnswer
        ? {
            hanzi: matchedAnswer.hanzi,
            pinyin: matchedAnswer.pinyin,
            fr: matchedAnswer.fr,
            note: matchedAnswer.note || ''
          }
        : null,
      status
    });

    // Update dragon summon count immediately
    this.save.dragonCounts[tier.id] = (this.save.dragonCounts[tier.id] || 0) + 1;
    persistSave(this.save);

    // Trigger visual ascent + sound
    soundFX.playDragonSummon(points);
    this.world.summonDragon(tier.id, tier.meters);
    this.world.setTargetAltitude(this.session.altitude, true);

    if (tier.meters > 0 && this.els.hudAltitude) {
      this.els.hudAltitude.classList.remove('is-climbing');
      void this.els.hudAltitude.offsetWidth;
      this.els.hudAltitude.classList.add('is-climbing');
      clearTimeout(this.climbTimeout);
      this.climbTimeout = setTimeout(() => {
        this.els.hudAltitude.classList.remove('is-climbing');
      }, 1200);
    }

    this.renderRoundReveal(prompt, matchedAnswer, tier, status);
    this.switchView('reveal');
  }

  renderRoundReveal(prompt, matchedAnswer, tier, status) {
    this.revealTierId = tier.id;
    if (this.els.revealDragonBox) {
      this.els.revealDragonBox.classList.toggle('is-rare', tier.points >= 60);
    }
    this.els.revealTierBadge.textContent = `${tier.tierLabel.toUpperCase()} · ${tier.hanzi}`;
    this.els.revealTierBadge.className = `pixel-tag ${tier.tagClass}`;
    this.els.revealPts.textContent = `+${tier.points} pts · +${tier.meters} m`;
    this.els.revealDragonName.textContent = `${tier.hanzi} ${tier.pinyin} — ${tier.title}`;
    this.els.revealDragonLore.textContent = tier.lore;

    if (matchedAnswer) {
      this.els.revealHanzi.textContent = matchedAnswer.hanzi;
      this.els.revealPinyin.textContent = matchedAnswer.pinyin;
      const isFuzzy = status === 'fuzzy' || status === 'fuzzy_fr';
      this.els.revealFr.textContent = `${matchedAnswer.fr}${
        isFuzzy ? ' (corrigé automatiquement)' : ''
      }`;
      if (matchedAnswer.note) {
        this.els.revealNote.textContent = matchedAnswer.note;
        this.els.revealNote.classList.remove('hidden');
      } else {
        this.els.revealNote.classList.add('hidden');
      }
    } else {
      this.els.revealHanzi.textContent = status === 'timeout' ? '时间到' : '跳过';
      this.els.revealPinyin.textContent = status === 'timeout' ? 'shíjiān dào' : 'tiàoguò';
      this.els.revealFr.textContent =
        status === 'timeout' ? 'Temps écoulé — la carpe attend la prochaine vague !' : 'Manche passée';
      this.els.revealNote.classList.add('hidden');
    }

    // Rare examples to learn
    const rares = pickRareExamples(prompt, matchedAnswer ? matchedAnswer.hanzi : null, 3);
    this.els.revealRareList.innerHTML = '';
    for (const r of rares) {
      const li = document.createElement('li');
      li.className = 'reveal-rare-item';
      li.innerHTML = `
        <span class="rare-left">
          <span class="rare-zh" lang="zh-Hans"></span>
          <span class="rare-py"></span>
          <span class="rare-fr"></span>
        </span>
        <span class="rare-pts">+${r.points}</span>
      `;
      li.querySelector('.rare-zh').textContent = r.hanzi;
      li.querySelector('.rare-py').textContent = r.pinyin;
      li.querySelector('.rare-fr').textContent = `— ${r.fr}`;
      this.els.revealRareList.appendChild(li);
    }

    const isLast = this.session.roundIdx >= this.session.prompts.length - 1;
    this.els.btnNextRound.textContent = isLast ? 'Voir mon ascension →' : 'Manche suivante →';
  }

  advanceRound() {
    if (!this.session) return;
    if (this.session.roundIdx < this.session.prompts.length - 1) {
      this.session.roundIdx += 1;
      this.loadCurrentRound();
    } else {
      this.completeGame();
    }
  }

  completeGame() {
    const s = this.session;
    const peakBiome = getBiomeForAltitude(s.altitude);

    // Find highest dragon summoned this game
    let bestTier = DRAGON_TIERS[0];
    for (const r of s.results) {
      const t = getDragonTierByPoints(r.points);
      if (t.points >= bestTier.points) {
        bestTier = t;
      }
    }

    const summaryData = {
      mode: s.mode,
      dateKey: s.dateKey,
      altitude: s.altitude,
      points: s.points,
      biomeName: `${peakBiome.hanzi} · ${peakBiome.name}`,
      bestTierId: bestTier.id,
      results: s.results
    };

    // Update persistent stats
    this.save.gamesPlayed += 1;
    if (s.altitude > this.save.bestAltitude) {
      this.save.bestAltitude = s.altitude;
    }

    // Track recent prompt IDs to reduce repeats in Mode Libre
    const usedIds = s.prompts.map((p) => p.id);
    this.save.recentPromptIds = [...usedIds, ...(this.save.recentPromptIds || [])].slice(0, 21);

    if (s.mode === 'daily') {
      const prevDate = this.save.lastDailyDate;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = getLocalDateKey(yesterday);
      if (prevDate === yKey) {
        this.save.streak = (this.save.streak || 0) + 1;
      } else if (prevDate !== s.dateKey) {
        this.save.streak = 1;
      }
      this.save.lastDailyDate = s.dateKey;
      this.save.dailyResults[s.dateKey] = summaryData;
    }

    persistSave(this.save);
    this.showSummaryFromData(summaryData);
  }

  showSummaryFromData(data) {
    this.lastSummaryData = data;
    this.summaryTierId = data.bestTierId || 'jiaolong';
    this.world.summonDragon(this.summaryTierId, 0);
    this.world.setTargetAltitude(data.altitude, false);

    this.els.summaryAltitude.textContent = `${data.altitude.toLocaleString('fr-FR')} m`;
    this.els.summarySubtitle.textContent = `${data.points} / 700 pts · ${data.biomeName}`;
    this.els.shareFeedback.textContent = '';

    this.els.summaryRounds.innerHTML = '';
    data.results.forEach((r, idx) => {
      const li = document.createElement('li');
      li.className = 'summary-round-item';
      const ansText = r.answer
        ? `${r.answer.hanzi} (${r.answer.pinyin}) — ${r.answer.fr}`
        : 'Aucune réponse';
      li.innerHTML = `
        <div class="summary-round-left">
          <div class="summary-round-q"></div>
          <div class="summary-round-a" lang="zh-Hans"></div>
        </div>
        <div class="summary-round-right">
          <span class="summary-round-pts"></span>
          <span class="summary-round-tier"></span>
        </div>
      `;
      li.querySelector('.summary-round-q').textContent = `${idx + 1}. ${r.question}`;
      li.querySelector('.summary-round-a').textContent = ansText;
      li.querySelector('.summary-round-pts').textContent = `+${r.points} pts`;
      li.querySelector('.summary-round-tier').textContent = `${r.tierEmoji} ${r.tierHanzi}`;
      this.els.summaryRounds.appendChild(li);
    });

    this.switchView('summary');
  }

  async shareResult() {
    if (!this.lastSummaryData) return;
    const d = this.lastSummaryData;
    const emojis = d.results.map((r) => r.tierEmoji).join('');
    const title = d.mode === 'daily' ? `Défi du ${d.dateKey}` : 'Mode Libre';
    const text = [
      `🐉 龙腾 Lóngténg · ${title}`,
      `⛰️ ${d.altitude.toLocaleString('fr-FR')} m (${d.points}/700 pts)`,
      `📍 ${d.biomeName}`,
      emojis,
      window.location.href.split('#')[0]
    ].join('\n');

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        this.els.shareFeedback.textContent = 'Résultat copié dans le presse-papier !';
        const prev = this.els.btnShare.textContent;
        this.els.btnShare.textContent = 'Copié ! ✓';
        setTimeout(() => {
          this.els.btnShare.textContent = prev;
        }, 2000);
        return;
      }
    } catch {
      // Fallback below
    }
    this.els.shareFeedback.textContent = text.replace(/\n/g, ' · ');
  }

  openBestiary() {
    this.els.bestiaryGrid.innerHTML = '';
    this.bestiaryCanvases = [];

    for (const tier of DRAGON_TIERS) {
      const card = document.createElement('article');
      card.className = 'bestiary-card';
      const count = this.save.dragonCounts[tier.id] || 0;

      card.innerHTML = `
        <div class="bestiary-canvas-wrap">
          <canvas class="bestiary-canvas" width="188" height="98"></canvas>
        </div>
        <div class="bestiary-head">
          <h3 class="bestiary-name"></h3>
          <span class="pixel-tag ${tier.tagClass}">${tier.points} pts · +${tier.meters}m</span>
        </div>
        <p class="bestiary-lore"></p>
        <div class="bestiary-count"></div>
      `;

      card.querySelector('.bestiary-name').textContent = `${tier.hanzi} ${tier.pinyin} · ${tier.title}`;
      card.querySelector('.bestiary-lore').textContent = tier.lore;
      card.querySelector('.bestiary-count').textContent =
        count > 0 ? `Invoqué ${count} fois` : 'Pas encore invoqué';

      const c = card.querySelector('.bestiary-canvas');
      this.bestiaryCanvases.push({ canvas: c, tierId: tier.id });
      this.els.bestiaryGrid.appendChild(card);
    }

    this.els.modalBestiary.classList.remove('hidden');
  }

  closeBestiary() {
    this.els.modalBestiary.classList.add('hidden');
    this.bestiaryCanvases = [];
  }

  toggleFullscreen() {
    const doc = document;
    const el = document.documentElement;
    const isFs = doc.fullscreenElement || doc.webkitFullscreenElement;

    if (isFs) {
      const exit = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (exit) exit.call(doc).catch?.(() => {});
      return;
    }

    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) {
      Promise.resolve(req.call(el)).catch(() => {
        this.showToast(
          "Astuce tablette : touche Partager → « Sur l'écran d'accueil » pour jouer en plein écran !"
        );
      });
    } else {
      this.showToast(
        "Astuce tablette : touche Partager → « Sur l'écran d'accueil » pour jouer en vrai plein écran !"
      );
    }
  }

  showBiomeBanner(biome) {
    soundFX.playBiomeUnlock();
    const banner = this.els.biomeBanner;
    banner.style.setProperty('--biome-accent', biome.accent || '#f4c542');
    if (this.els.biomeBannerKicker) {
      this.els.biomeBannerKicker.textContent = `Nouveau monde · ${biome.minAlt.toLocaleString('fr-FR')} m+`;
    }
    this.els.biomeBannerTitle.textContent = `${biome.hanzi} · ${biome.name}`;
    banner.classList.remove('hidden');
    // Restart banner animation cleanly on consecutive transitions
    void banner.offsetWidth;
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => {
      banner.classList.add('hidden');
    }, 3400);
  }

  showToast(msg) {
    this.els.toastMsg.textContent = msg;
    this.els.toastMsg.classList.remove('hidden');
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      this.els.toastMsg.classList.add('hidden');
    }, 5200);
  }

  startPreviewLoop() {
    const start = performance.now();
    const step = (now) => {
      const t = (now - start) / 1000;
      if (this.currentView === 'home') {
        renderDragonPreview(this.els.homeDragonCanvas, 'huanglong', t);
      } else if (this.currentView === 'reveal') {
        renderDragonPreview(this.els.revealDragonCanvas, this.revealTierId, t);
      } else if (this.currentView === 'summary') {
        renderDragonPreview(this.els.summaryDragonCanvas, this.summaryTierId, t);
      }
      if (!this.els.modalBestiary.classList.contains('hidden')) {
        for (const item of this.bestiaryCanvases) {
          renderDragonPreview(item.canvas, item.tierId, t);
        }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new LongtengApp();
});
