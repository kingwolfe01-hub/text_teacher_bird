import { CONFIG } from '../config.js';
import { MediaLoader } from './MediaLoader.js';

export class SpeechUI {
  constructor({
    bubbleEl, scoreEl, comboEl, vocabListEl, dictInput, btnSearch,
    bookSelect, categoryTabs, unitSelect,
    storyControls, btnPrevLine, btnPlayStory, btnNextLine,
    buttons, onAction, onSpeechEnd, onBoardUpdate, onStarBurst, onToggleZoom, onQuizToggle
  }) {
    this.bubbleEl = bubbleEl;
    this.scoreEl = scoreEl;
    this.comboEl = comboEl;
    this.vocabListEl = vocabListEl;
    this.dictInput = dictInput;
    this.btnSearch = btnSearch;
    this.bookSelect = bookSelect;
    this.categoryTabs = categoryTabs;
    this.unitSelect = unitSelect;
    this.storyControls = storyControls;
    this.btnPrevLine = btnPrevLine;
    this.btnPlayStory = btnPlayStory;
    this.btnNextLine = btnNextLine;
    this.btnMic = buttons.btnMic;
    this.btnQuiz = buttons.btnQuiz;
    this.btnZoomBoard = buttons.btnZoomBoard;

    this.onAction = onAction;
    this.onSpeechEnd = onSpeechEnd;
    this.onBoardUpdate = onBoardUpdate;
    this.onStarBurst = onStarBurst;
    this.onToggleZoom = onToggleZoom;
    this.onQuizToggle = onQuizToggle;

    this.typeInterval = null;
    this.score = 0;
    this.combo = 0;
    this.isListening = false;
    this.isPlayingStory = false;
    this.isZoomed = false;

    this.mediaLoader = new MediaLoader();
    this.boardRenderToken = 0;
    this.bookCache = new Map();
    this.currentBook = null;
    this.currentCategory = 'vocabularyUnits';
    this.currentUnitName = '';
    this.currentItems = [];
    this.currentIndex = 0;
    this.currentItem = null;
    this.quizManager = null;

    this.bindEvents(buttons);
    this.setupSpeechRecognition();
    this.loadBook(1);
  }

  setQuizManager(qm) {
    this.quizManager = qm;
  }

  onQuizStateChange(active) {
    this.btnQuiz?.classList.toggle('active', active);
    if (this.btnQuiz) {
      this.btnQuiz.textContent = active ? '🎯 搶答中' : '🎯 聽音搶答';
    }
  }

  // 答對統一獎勵：加星 + 連擊 + 3D 星星噴發 + 跳躍讚美
  rewardCorrect(message) {
    this.score += 1;
    this.combo += 1;
    if (this.scoreEl) {
      this.scoreEl.textContent = `⭐ ${this.score}`;
      this.scoreEl.classList.remove('bump');
      void this.scoreEl.offsetWidth;
      this.scoreEl.classList.add('bump');
    }
    if (this.comboEl) {
      if (this.combo >= 2) {
        this.comboEl.style.display = 'inline-block';
        this.comboEl.textContent = `🔥 Combo x${this.combo}`;
      } else {
        this.comboEl.style.display = 'none';
      }
    }
    this.onStarBurst?.();
    this.playChirp(880);
    this.speakAndAct(message, 'jump');
  }

  resetCombo() {
    this.combo = 0;
    if (this.comboEl) this.comboEl.style.display = 'none';
  }

  // 處理 3D 場景點擊互動（點頭、點身體、點黑板）
  handle3DTouch(zone) {
    if (zone === 'board') {
      if (this.quizManager?.isActive()) {
        this.quizManager.playQuestionAudio(false);
      } else if (this.currentItem) {
        this.selectItemByIndex(this.currentIndex, true);
      }
      return;
    }

    if (this.quizManager?.isActive()) return;

    if (zone === 'head') {
      const list = CONFIG.touchPhrases.head;
      const line = list[Math.floor(Math.random() * list.length)];
      this.stopStoryPlayback();
      this.speakAndAct(line, 'happy');
    } else if (zone === 'body') {
      const list = CONFIG.touchPhrases.body;
      const line = list[Math.floor(Math.random() * list.length)];
      this.stopStoryPlayback();
      this.speakAndAct(line, 'jump');
    }
  }

  pickRandomItem() {
    this.quizManager?.stop();
    this.stopStoryPlayback();
    if (!this.currentItems || this.currentItems.length === 0) return;

    let nextIdx = Math.floor(Math.random() * this.currentItems.length);
    if (this.currentItems.length > 1) {
      let guard = 0;
      while (nextIdx === this.currentIndex && guard < 8) {
        nextIdx = Math.floor(Math.random() * this.currentItems.length);
        guard++;
      }
    }
    this.selectItemByIndex(nextIdx, true);
  }

  async loadBook(bookNum) {
    this.quizManager?.stop();
    this.stopStoryPlayback();
    this.showDialog(`Loading Super Fun ${bookNum}...`);
    try {
      let book = this.bookCache.get(bookNum);
      if (!book) {
        const mod = await import(`../../data/book${bookNum}.js`);
        book = mod.default;
        this.bookCache.set(bookNum, book);
      }
      this.currentBook = book;
      this.updateCategoryTabs();
      this.populateUnits();
      this.showDialog(`Welcome to ${book.title} (${book.grade}${book.semester})!`);
    } catch (err) {
      console.error(err);
      this.showDialog(`無法載入 Super Fun ${bookNum}，請確認 data/book${bookNum}.js 是否存在。`);
    }
  }

  updateCategoryTabs() {
    const sets = this.currentBook.practiceSets;
    const tabBtns = this.categoryTabs.querySelectorAll('.tab-btn');
    let firstAvailable = null;

    tabBtns.forEach(btn => {
      const cat = btn.dataset.cat;
      const unitsObj = sets[cat] || {};
      const hasUnits = Object.keys(unitsObj).length > 0;
      btn.classList.toggle('hidden', !hasUnits);
      if (hasUnits && !firstAvailable) firstAvailable = cat;
    });

    const curObj = sets[this.currentCategory] || {};
    if (Object.keys(curObj).length === 0 && firstAvailable) {
      this.currentCategory = firstAvailable;
    }

    tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.cat === this.currentCategory);
    });
  }

  populateUnits() {
    const unitsObj = this.currentBook.practiceSets[this.currentCategory] || {};
    const unitNames = Object.keys(unitsObj);
    this.unitSelect.innerHTML = '';

    unitNames.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      this.unitSelect.appendChild(opt);
    });

    this.currentUnitName = unitNames[0] || '';
    this.storyControls.style.display = this.currentCategory === 'storyUnits' ? 'flex' : 'none';
    this.renderItemList();
  }

  renderItemList() {
    const unitsObj = this.currentBook.practiceSets[this.currentCategory] || {};
    this.currentItems = unitsObj[this.currentUnitName] || [];
    this.vocabListEl.innerHTML = '';

    this.currentItems.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'vocab-item' + (idx === 0 ? ' active' : '');
      const prefix = item.no ? `${item.no}. ` : '';
      const displayEn = item.word || item.sentence || '';
      row.innerHTML = `<div class="en-line">${prefix}${displayEn}</div><div class="zh">${item.meaning || ''}</div>`;
      row.addEventListener('click', () => {
        this.quizManager?.stop();
        this.stopStoryPlayback();
        this.selectItemByIndex(idx, true);
      });
      this.vocabListEl.appendChild(row);
    });

    if (this.currentItems.length > 0) {
      this.selectItemByIndex(0, false);
    }
  }

  inferAction(item) {
    const text = (item.sentence || item.word || '').toLowerCase();
    if (text.includes('hello') || text.includes('hi,') || text.includes('good morning') || text.includes('goodbye') || text.includes('welcome')) return 'wave';
    if (text.includes('wow') || text.includes('oh no') || text.includes('oh,') || text.includes('what?') || text.includes('wait')) return 'surprised';
    if (text.includes('hooray') || text.includes('happy') || text.includes('great') || text.includes('good job') || text.includes('thank')) return 'happy';
    return 'speak';
  }

  selectItemByIndex(idx, shouldSpeak = true) {
    if (idx < 0 || idx >= this.currentItems.length) return;
    this.currentIndex = idx;
    this.currentItem = this.currentItems[idx];

    const rows = this.vocabListEl.querySelectorAll('.vocab-item');
    rows.forEach((r, i) => r.classList.toggle('active', i === idx));
    rows[idx]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

    const text = this.currentItem.sentence || this.currentItem.word || '';
    const tag = this.currentItem.no
      ? `${this.currentUnitName} (#${this.currentItem.no})`
      : (this.currentItem.category === 'phonics' ? 'Phonics' : this.currentUnitName);

    const emojiMap = {
      vocabularyUnits: '🔤',
      sentenceUnits: '💬',
      dailyTalkUnits: '🗣️',
      storyUnits: '📖'
    };

    const bookId = this.currentBook?.bookId || '';
    const boardPayload = {
      word: text,
      phonetic: tag,
      subtitle: this.currentItem.meaning || '',
      emoji: emojiMap[this.currentCategory] || '📚',
      imageEl: null
    };
    this.onBoardUpdate?.(boardPayload);

    const renderToken = ++this.boardRenderToken;
    if (this.currentItem.image) {
      this.mediaLoader.loadImage(bookId, this.currentItem.image).then((imgEl) => {
        if (imgEl && renderToken === this.boardRenderToken) {
          this.onBoardUpdate?.({ ...boardPayload, imageEl: imgEl });
        }
      });
    }

    if (shouldSpeak) {
      const speakText = text.replace(/\//g, ', ').replace(/…/g, '');
      const action = this.inferAction(this.currentItem);
      const localAudio = this.currentItem.audio || null;
      this.speakAndAct(speakText, action, { bookId, filename: localAudio, category: this.currentCategory }, null, () => {
        if (this.isPlayingStory) {
          if (this.currentIndex + 1 < this.currentItems.length) {
            setTimeout(() => {
              if (this.isPlayingStory) this.selectItemByIndex(this.currentIndex + 1, true);
            }, 450);
          } else {
            this.stopStoryPlayback();
            this.speakAndAct('Great story! Good job everyone!', 'happy');
          }
        }
      });
    }
  }

  toggleStoryPlayback() {
    if (this.isPlayingStory) {
      this.stopStoryPlayback();
    } else {
      this.quizManager?.stop();
      this.isPlayingStory = true;
      this.btnPlayStory.classList.add('playing');
      this.btnPlayStory.textContent = '⏹ 停止播放';
      this.selectItemByIndex(this.currentIndex, true);
    }
  }

  stopStoryPlayback() {
    this.isPlayingStory = false;
    this.mediaLoader?.stopAudio();
    if (this.btnPlayStory) {
      this.btnPlayStory.classList.remove('playing');
      this.btnPlayStory.textContent = '▶ 自動說故事';
    }
  }

  bindEvents({ btnWave, btnJump, btnSpeak, btnHappy, btnMic, btnRandom, btnZoomBoard, btnQuiz }) {
    this.bookSelect?.addEventListener('change', (e) => {
      this.loadBook(Number(e.target.value));
    });

    this.categoryTabs?.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (!btn) return;
      this.quizManager?.stop();
      this.stopStoryPlayback();
      this.currentCategory = btn.dataset.cat;
      this.categoryTabs.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      this.populateUnits();
    });

    this.unitSelect?.addEventListener('change', (e) => {
      this.quizManager?.stop();
      this.stopStoryPlayback();
      this.currentUnitName = e.target.value;
      this.renderItemList();
    });

    this.btnPrevLine?.addEventListener('click', () => {
      this.stopStoryPlayback();
      this.selectItemByIndex(Math.max(0, this.currentIndex - 1), true);
    });
    this.btnNextLine?.addEventListener('click', () => {
      this.stopStoryPlayback();
      this.selectItemByIndex(Math.min(this.currentItems.length - 1, this.currentIndex + 1), true);
    });
    this.btnPlayStory?.addEventListener('click', () => this.toggleStoryPlayback());

    btnQuiz?.addEventListener('click', () => {
      this.onQuizToggle?.();
    });

    btnRandom?.addEventListener('click', () => {
      this.pickRandomItem();
    });

    btnZoomBoard?.addEventListener('click', () => {
      this.isZoomed = !this.isZoomed;
      btnZoomBoard.classList.toggle('active', this.isZoomed);
      btnZoomBoard.textContent = this.isZoomed ? '🔭 回復全景' : '🔍 放大黑板';
      this.onToggleZoom?.(this.isZoomed);
    });

    btnWave?.addEventListener('click', () => {
      this.quizManager?.stop();
      this.stopStoryPlayback();
      this.speakAndAct(CONFIG.actions.wave, 'wave');
    });
    btnJump?.addEventListener('click', () => {
      this.quizManager?.stop();
      this.stopStoryPlayback();
      this.speakAndAct(CONFIG.actions.jump, 'jump');
    });
    btnSpeak?.addEventListener('click', () => {
      this.quizManager?.stop();
      this.stopStoryPlayback();
      if (this.currentItem) this.selectItemByIndex(this.currentIndex, true);
    });
    btnHappy?.addEventListener('click', () => {
      this.quizManager?.stop();
      this.stopStoryPlayback();
      this.speakAndAct(CONFIG.actions.happy, 'happy');
    });
    btnMic?.addEventListener('click', () => {
      this.quizManager?.stop();
      this.stopStoryPlayback();
      this.toggleListening();
    });

    const handleSearch = () => {
      const query = this.dictInput?.value.trim();
      if (query) {
        this.quizManager?.stop();
        this.stopStoryPlayback();
        this.lookupDictionary(query);
      }
    };
    this.btnSearch?.addEventListener('click', handleSearch);
    this.dictInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleSearch();
    });
  }

  async lookupDictionary(rawWord) {
    const word = rawWord.replace(/[^a-zA-Z-]/g, '');
    if (!word) return;

    this.showDialog(`Looking up "${word}" on the board...`);
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
      if (!res.ok) throw new Error('Not found');
      const data = await res.json();
      const entry = data[0];
      const phonetic = entry.phonetic || entry.phonetics?.find(p => p.text)?.text || '';
      const audioUrl = entry.phonetics?.find(p => p.audio)?.audio || '';
      const def = entry.meanings?.[0]?.definitions?.[0]?.definition || 'English word';
      const displayWord = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();

      this.currentItem = { word: displayWord, sentence: displayWord, meaning: def };
      this.onBoardUpdate?.({ word: displayWord, phonetic, subtitle: def, emoji: '🔍' });
      this.speakAndAct(`${displayWord}! ${def}`, 'speak', { directUrl: audioUrl });
    } catch (_) {
      this.onAction?.('surprised');
      this.showDialog(`Oops! I couldn't find "${word}". Try another English word!`);
    }
  }

  // 將語音辨識回傳的阿拉伯數字（如 "21", "6:50", "120"）統一轉成英文單字，避免與課本英文拼字不符
  numberToWords(num) {
    const n = parseInt(num, 10);
    if (isNaN(n) || n < 0 || n > 999) return String(num);
    const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
      'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

    if (n < 20) return ones[n];
    if (n < 100) {
      return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    }
    const rem = n % 100;
    return ones[Math.floor(n / 100)] + ' hundred' + (rem ? ' ' + this.numberToWords(rem) : '');
  }

  normalizeForSpeech(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[’']/g, '')
      // 處理時間格式（例如 7:00 -> 7 o clock, 6:50 -> 6 50）
      .replace(/\b(\d{1,2}):00\b/g, (_, h) => `${this.numberToWords(h)} oclock`)
      .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => `${this.numberToWords(h)} ${this.numberToWords(m)}`)
      // 處理一般數字（例如 21 -> twenty one）
      .replace(/\b\d+\b/g, (m) => this.numberToWords(m))
      .replace(/\bo\s+clock\b/g, 'oclock')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  isSpeechMatched(heardList, targetRaw) {
    const targetClean = this.normalizeForSpeech(targetRaw.split('/')[0]);
    const targetTokens = targetClean.split(/\s+/).filter(Boolean);

    return heardList.some(heard => {
      const heardClean = this.normalizeForSpeech(heard);
      if (!heardClean) return false;
      if (targetTokens.length <= 2) {
        return heardClean.includes(targetClean);
      }
      const heardSet = new Set(heardClean.split(/\s+/));
      const hits = targetTokens.filter(t => heardSet.has(t)).length;
      return (hits / targetTokens.length) >= 0.65;
    });
  }

  setupSpeechRecognition() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      this.recognition = null;
      return;
    }
    this.recognition = new SpeechRec();
    this.recognition.lang = 'en-US';
    this.recognition.interimResults = false;
    this.recognition.maxAlternatives = 3;

    this.recognition.onstart = () => {
      this.isListening = true;
      this.btnMic?.classList.add('listening');
      if (this.btnMic) this.btnMic.textContent = '🎤 聆聽中...';
      const target = this.currentItem?.sentence || this.currentItem?.word || '';
      this.showDialog(`Listening... Say: "${target}"`);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.btnMic?.classList.remove('listening');
      if (this.btnMic) this.btnMic.textContent = '🎤 跟著唸';
    };

    this.recognition.onerror = (e) => {
      this.isListening = false;
      this.btnMic?.classList.remove('listening');
      if (this.btnMic) this.btnMic.textContent = '🎤 跟著唸';
      if (e.error === 'not-allowed') {
        this.showDialog('請允許瀏覽器使用麥克風權限，才能跟 Polly 練習口說喔！');
      } else {
        this.showDialog('沒聽清楚聲音，請再按一次「🎤 跟著唸」試試看！');
      }
    };

    this.recognition.onresult = (event) => {
      const results = Array.from(event.results[0]).map(r => r.transcript.trim());
      const heard = results[0] || '';
      const target = this.currentItem?.sentence || this.currentItem?.word || '';

      if (this.isSpeechMatched(results, target)) {
        this.rewardCorrect(`Awesome! Great job saying "${target}"!`);
      } else {
        this.resetCombo();
        this.playChirp(420);
        this.speakAndAct(`I heard "${heard}". Let's try again: ${target}`, 'surprised', null, 0.78);
      }
    };
  }

  toggleListening() {
    if (!this.recognition) {
      this.showDialog('此瀏覽器不支援免費語音辨識，建議使用 Chrome 或 Edge 開啟！');
      return;
    }
    if (this.isListening) {
      this.recognition.stop();
    } else {
      this.mediaLoader?.stopAudio();
      window.speechSynthesis?.cancel();
      this.recognition.start();
    }
  }

  playChirp(freq = 680) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ac = new AudioCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, ac.currentTime + 0.09);
      gain.gain.setValueAtTime(0.08, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.13);
    } catch (_) {}
  }

  showDialog(text) {
    clearInterval(this.typeInterval);
    this.bubbleEl.textContent = '';
    let i = 0;
    this.typeInterval = setInterval(() => {
      this.bubbleEl.textContent += text[i++];
      if (i >= text.length) clearInterval(this.typeInterval);
    }, CONFIG.speech.typewriterSpeedMs);
  }

  speakAndAct(bubbleText, nextState, audioSpec = null, rateOverride = null, onDone = null) {
    const freqMap = { jump: 780, surprised: 840, happy: 720 };
    this.playChirp(freqMap[nextState] || 640);
    this.showDialog(bubbleText);
    this.onAction?.(nextState);

    this.mediaLoader.stopAudio();
    window.speechSynthesis?.cancel();

    const finish = () => {
      this.onSpeechEnd?.();
      onDone?.();
    };

    const ttsFallbackText = (typeof audioSpec === 'object' && audioSpec?.ttsText)
      ? audioSpec.ttsText
      : bubbleText;

    if (audioSpec) {
      const targetFile = typeof audioSpec === 'string'
        ? audioSpec
        : (audioSpec.directUrl || audioSpec.filename);
      const bookId = typeof audioSpec === 'object' ? audioSpec.bookId : '';
      const category = typeof audioSpec === 'object' ? audioSpec.category : 'vocabularyUnits';

      if (targetFile) {
        this.mediaLoader.playAudio(bookId, targetFile, {
          category,
          onEnded: finish,
          onFallback: () => this.speakTTS(ttsFallbackText, rateOverride, finish)
        });
        return;
      }
    }

    this.speakTTS(ttsFallbackText, rateOverride, finish);
  }

  speakTTS(text, rateOverride = null, onDone = null) {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = CONFIG.speech.lang;
      utter.rate = rateOverride || CONFIG.speech.rate;
      utter.pitch = CONFIG.speech.pitch;
      utter.onend = () => onDone?.();
      window.speechSynthesis.speak(utter);
    } else {
      onDone?.();
    }
  }
}
