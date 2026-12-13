export class QuizManager {
  constructor({ overlayEl, progressEl, optionsEl, btnReplay, btnSkip, btnExit, speechUI }) {
    this.overlayEl = overlayEl;
    this.progressEl = progressEl;
    this.optionsEl = optionsEl;
    this.speechUI = speechUI;

    this.active = false;
    this.questionCount = 0;
    this.currentTarget = null;
    this.locked = false;
    this.nextTimer = null;

    btnReplay?.addEventListener('click', () => this.playQuestionAudio(false));
    btnSkip?.addEventListener('click', () => this.nextQuestion());
    btnExit?.addEventListener('click', () => this.stop());
  }

  isActive() {
    return this.active;
  }

  start() {
    const items = this.speechUI.currentItems || [];
    if (items.length < 2) {
      this.speechUI.showDialog('這個單元至少需要 2 筆資料才能進行聽音搶答喔！請先切換其他單元。');
      return false;
    }
    this.speechUI.stopStoryPlayback();
    this.active = true;
    this.questionCount = 0;
    this.overlayEl.style.display = 'flex';
    this.nextQuestion();
    return true;
  }

  stop() {
    if (!this.active) return;
    this.active = false;
    clearTimeout(this.nextTimer);
    this.overlayEl.style.display = 'none';
    this.speechUI.mediaLoader.stopAudio();
    window.speechSynthesis?.cancel();
    this.speechUI.onQuizStateChange?.(false);
    // 回復原本黑板顯示
    if (this.speechUI.currentItems.length > 0) {
      this.speechUI.selectItemByIndex(this.speechUI.currentIndex, false);
    }
    this.speechUI.showDialog('Good job! 隨時可以再按「🎯 聽音搶答」挑戰喔！');
  }

  getDistractors(target) {
    const targetText = (target.word || target.sentence || '').trim();
    const targetLower = targetText.toLowerCase();
    const pool = [];
    const seen = new Set([targetLower]);

    const addCandidate = (text) => {
      const clean = String(text || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      pool.push(clean);
    };

    // 1. 優先活用資料內的 similarWords（易混淆發音／拼字干擾項）
    if (Array.isArray(target.similarWords) && target.similarWords.length > 0) {
      const shuffledSim = [...target.similarWords].sort(() => Math.random() - 0.5);
      shuffledSim.slice(0, 3).forEach(addCandidate);
    }

    // 2. 不足 3 個時，從目前單元其他題目補齊
    const unitPool = [...(this.speechUI.currentItems || [])].sort(() => Math.random() - 0.5);
    for (const item of unitPool) {
      if (pool.length >= 3) break;
      addCandidate(item.word || item.sentence);
    }

    // 3. 若單一單元題數少於 4 題，從同一冊同分類的其他單元補齊
    if (pool.length < 3 && this.speechUI.currentBook) {
      const catUnits = this.speechUI.currentBook.practiceSets[this.speechUI.currentCategory] || {};
      const allCatItems = Object.values(catUnits).flat().sort(() => Math.random() - 0.5);
      for (const item of allCatItems) {
        if (pool.length >= 3) break;
        addCandidate(item.word || item.sentence);
      }
    }

    return pool.slice(0, 3);
  }

  nextQuestion() {
    clearTimeout(this.nextTimer);
    this.locked = false;

    const items = this.speechUI.currentItems || [];
    if (items.length < 2) {
      this.stop();
      return;
    }

    // 避免連續兩題抽到同一個單字
    let nextItem = items[Math.floor(Math.random() * items.length)];
    if (this.currentTarget && items.length > 1) {
      let guard = 0;
      while (nextItem === this.currentTarget && guard < 8) {
        nextItem = items[Math.floor(Math.random() * items.length)];
        guard++;
      }
    }
    this.currentTarget = nextItem;
    this.questionCount += 1;
    this.progressEl.textContent = `🎯 聽音搶答 第 ${this.questionCount} 題`;

    const correctText = (nextItem.word || nextItem.sentence || '').trim();
    const distractors = this.getDistractors(nextItem);
    const choices = [correctText, ...distractors].sort(() => Math.random() - 0.5);

    this.renderOptions(choices, correctText);
    this.updateQuizBoard(false);
    this.playQuestionAudio(false);
  }

  updateQuizBoard(revealed) {
    const item = this.currentTarget;
    if (!item) return;
    const bookId = this.speechUI.currentBook?.bookId || '';
    const answerText = item.sentence || item.word || '';

    const payload = revealed
      ? {
          word: answerText,
          phonetic: '✅ 正確答案！',
          subtitle: item.meaning || '',
          emoji: '🎉',
          imageEl: null
        }
      : {
          word: '❓ Listen!',
          phonetic: `🎯 聽音搶答 #${this.questionCount}`,
          subtitle: '仔細聽發音，選出正確答案！',
          emoji: '🎧',
          imageEl: null
        };

    this.speechUI.onBoardUpdate?.(payload);

    // 若單字有本地閃卡圖，提問時一併貼上當視覺提示（答對後也會保留）
    if (item.image) {
      const token = ++this.speechUI.boardRenderToken;
      this.speechUI.mediaLoader.loadImage(bookId, item.image).then((imgEl) => {
        if (imgEl && token === this.speechUI.boardRenderToken) {
          this.speechUI.onBoardUpdate?.({ ...payload, imageEl: imgEl });
        }
      });
    }
  }

  playQuestionAudio(slower = false) {
    const item = this.currentTarget;
    if (!item) return;
    const bookId = this.speechUI.currentBook?.bookId || '';
    const text = (item.sentence || item.word || '').replace(/\//g, ', ').replace(/…/g, '');
    const promptMsg = slower
      ? 'Listen carefully and try again! 🎧'
      : 'Listen! Which one did Teacher Polly say? 🎧';

    this.speechUI.speakAndAct(
      promptMsg,
      slower ? 'surprised' : 'speak',
      {
        bookId,
        filename: item.audio || null,
        category: this.speechUI.currentCategory,
        ttsText: text
      },
      slower ? 0.76 : null
    );
  }

  renderOptions(choices, correctText) {
    this.optionsEl.innerHTML = '';
    choices.forEach((choice) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt-btn';
      btn.textContent = choice;
      btn.addEventListener('click', () => this.handleAnswer(btn, choice, correctText));
      this.optionsEl.appendChild(btn);
    });
  }

  handleAnswer(btn, chosen, correctText) {
    if (this.locked) return;

    if (chosen === correctText) {
      this.locked = true;
      btn.classList.add('correct');
      this.optionsEl.querySelectorAll('button').forEach(b => { b.disabled = true; });
      this.updateQuizBoard(true);
      this.speechUI.rewardCorrect(`Awesome! It's "${correctText}"! ⭐`);
      this.nextTimer = setTimeout(() => {
        if (this.active) this.nextQuestion();
      }, 1700);
    } else {
      btn.classList.add('wrong');
      btn.disabled = true;
      this.speechUI.resetCombo();
      this.playQuestionAudio(true);
    }
  }
}
