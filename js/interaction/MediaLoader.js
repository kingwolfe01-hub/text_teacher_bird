import { CONFIG } from '../config.js';

/**
 * 本地圖片與音檔載入器（對應 ./sf1~sf8/{images, vocab-audio, sentence-audio, story-audio} 架構）
 * 自動依序嘗試：
 * 1. {rootDir}/{bookId}/{subdir}/{filename}   (例如 ./sf1/vocab-audio/ant.mp3)
 * 2. {rootDir}/{subdir}/{bookId}/{filename}   (備援：./vocab-audio/sf1/ant.mp3)
 * 3. {rootDir}/{subdir}/{filename}            (備援：./vocab-audio/ant.mp3)
 * 皆無檔案時，圖片降級為 Emoji，音檔降級為瀏覽器語音合成。
 */
export class MediaLoader {
  constructor() {
    this.imageCache = new Map();
    this.currentAudio = null;
    this.playToken = 0;
  }

  getAudioSubdir(category) {
    const dirs = CONFIG.media?.audioSubdirs || {};
    return dirs[category] || dirs.default || 'vocab-audio';
  }

  getCandidatePaths(subdir, bookId, filename) {
    if (!filename) return [];
    const cleanFile = String(filename).trim();
    if (!cleanFile) return [];

    if (/^(https?:|\/|\.)/.test(cleanFile)) {
      return [cleanFile];
    }

    const root = (CONFIG.media?.rootDir || '.').replace(/\/+$/, '');
    const paths = [];
    if (bookId) {
      // 最優先：./sf1/images/xxx.webp 或 ./sf1/vocab-audio/xxx.mp3
      paths.push(`${root}/${bookId}/${subdir}/${cleanFile}`);
      // 備援：./images/sf1/xxx.webp
      paths.push(`${root}/${subdir}/${bookId}/${cleanFile}`);
    }
    paths.push(`${root}/${subdir}/${cleanFile}`);
    return paths;
  }

  loadImage(bookId, filename) {
    const cacheKey = `${bookId || ''}/${filename || ''}`;
    if (!filename) return Promise.resolve(null);
    if (this.imageCache.has(cacheKey)) {
      return Promise.resolve(this.imageCache.get(cacheKey));
    }

    const subdir = CONFIG.media?.imageSubdir || 'images';
    const candidates = this.getCandidatePaths(subdir, bookId, filename);
    if (candidates.length === 0) return Promise.resolve(null);

    return new Promise((resolve) => {
      const tryNext = (idx) => {
        if (idx >= candidates.length) {
          this.imageCache.set(cacheKey, null);
          resolve(null);
          return;
        }
        const img = new Image();
        img.onload = () => {
          this.imageCache.set(cacheKey, img);
          resolve(img);
        };
        img.onerror = () => tryNext(idx + 1);
        img.src = candidates[idx];
      };
      tryNext(0);
    });
  }

  stopAudio() {
    this.playToken += 1;
    if (this.currentAudio) {
      this.currentAudio.onended = null;
      this.currentAudio.onerror = null;
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
  }

  playAudio(bookId, filename, { category = 'vocabularyUnits', onEnded, onFallback } = {}) {
    this.stopAudio();
    const token = this.playToken;

    const subdir = this.getAudioSubdir(category);
    const candidates = this.getCandidatePaths(subdir, bookId, filename);
    if (candidates.length === 0) {
      onFallback?.();
      return;
    }

    const tryNext = (idx) => {
      if (token !== this.playToken) return;
      if (idx >= candidates.length) {
        this.currentAudio = null;
        onFallback?.();
        return;
      }

      const audio = new Audio(candidates[idx]);
      this.currentAudio = audio;

      let settled = false;
      audio.onended = () => {
        if (token !== this.playToken || settled) return;
        settled = true;
        this.currentAudio = null;
        onEnded?.();
      };
      audio.onerror = () => {
        if (token !== this.playToken || settled) return;
        settled = true;
        tryNext(idx + 1);
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (token !== this.playToken || settled) return;
          settled = true;
          tryNext(idx + 1);
        });
      }
    };

    tryNext(0);
  }
}
