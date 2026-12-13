import * as THREE from 'three';

export const TextureFactory = {
  // 1. 高解析度頭部平順融合貼圖（暖色漸層紅羽 + 奶油白臉面具 + 蜜桃氣色腮紅 + 手繪烘焙 AO 陰影）
  createHeadFaceTexture() {
    const w = 1024;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    // 仿次表面散射暖色垂直漸層（頭頂亮暖珊瑚紅 -> 下緣深莓紅，避免暗部發灰）
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0.0, '#ff6352');
    baseGrad.addColorStop(0.45, '#e94343');
    baseGrad.addColorStop(0.85, '#cf2e39');
    baseGrad.addColorStop(1.0, '#a82230');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // 方向性柔和羽絨筆觸（順著頭型往下排列）
    ctx.lineCap = 'round';
    for (let row = 0; row < 20; row++) {
      for (let col = -1; col < 32; col++) {
        const x = col * 34 + (row % 2) * 17;
        const y = row * 28;
        ctx.strokeStyle = row % 2 === 0 ? 'rgba(255, 195, 175, 0.16)' : 'rgba(155, 24, 34, 0.18)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0.18 * Math.PI, 0.82 * Math.PI);
        ctx.stroke();
      }
    }

    const cx = w * 0.5;
    const cy = h * 0.52;

    // 奶油白臉部面具（柔和模糊邊界，徹底消除球體接縫）
    const drawSoftMask = (mx, my, rx, ry, blur = 10) => {
      ctx.save();
      ctx.filter = `blur(${blur}px)`;
      ctx.fillStyle = '#fff9ee';
      ctx.beginPath();
      ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    drawSoftMask(cx - 72, cy - 4, 90, 94, 9);
    drawSoftMask(cx + 72, cy - 4, 90, 94, 9);
    drawSoftMask(cx, cy + 44, 120, 78, 9);

    // 額頭中央小紅瀏海尖角
    ctx.save();
    ctx.filter = 'blur(5px)';
    ctx.fillStyle = '#eb4644';
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 104);
    ctx.quadraticCurveTo(cx, cy - 44, cx + 34, cy - 104);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 仿次表面散射蜜桃氣色（眼下微暖粉 + 動森漸層腮紅）
    const drawRadialTint = (tx, ty, rInner, rOuter, rgba0, rgbaMid) => {
      const g = ctx.createRadialGradient(tx, ty, rInner, tx, ty, rOuter);
      g.addColorStop(0, rgba0);
      g.addColorStop(0.55, rgbaMid);
      g.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(tx, ty, rOuter, rOuter * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    // 雙側蜜桃腮紅
    [-104, 104].forEach(dx => {
      drawRadialTint(cx + dx, cy + 34, 4, 48, 'rgba(251, 113, 133, 0.58)', 'rgba(253, 164, 175, 0.24)');
    });
    // 鼻樑上方淡淡暖氣色
    drawRadialTint(cx, cy - 10, 2, 34, 'rgba(255, 180, 150, 0.22)', 'rgba(255, 180, 150, 0.06)');

    // === 手繪烘焙柔和陰影（Baked AO）===
    // 1. 學士帽帽簷下方柔和暗影
    const capShadow = ctx.createLinearGradient(0, 0, 0, 118);
    capShadow.addColorStop(0.0, 'rgba(72, 16, 26, 0.42)');
    capShadow.addColorStop(0.65, 'rgba(72, 16, 26, 0.16)');
    capShadow.addColorStop(1.0, 'rgba(72, 16, 26, 0)');
    ctx.fillStyle = capShadow;
    ctx.fillRect(0, 0, w, 118);

    // 2. 雙眼眼窩柔和 AO
    [-70, 70].forEach(dx => {
      const eyeAO = ctx.createRadialGradient(cx + dx, cy - 16, 14, cx + dx, cy - 16, 56);
      eyeAO.addColorStop(0, 'rgba(130, 78, 52, 0.22)');
      eyeAO.addColorStop(0.6, 'rgba(130, 78, 52, 0.08)');
      eyeAO.addColorStop(1, 'rgba(130, 78, 52, 0)');
      ctx.fillStyle = eyeAO;
      ctx.beginPath();
      ctx.arc(cx + dx, cy - 16, 56, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. 鳥喙下方柔和 AO
    const beakAO = ctx.createRadialGradient(cx, cy + 40, 8, cx, cy + 44, 52);
    beakAO.addColorStop(0, 'rgba(120, 62, 36, 0.30)');
    beakAO.addColorStop(0.65, 'rgba(120, 62, 36, 0.10)');
    beakAO.addColorStop(1, 'rgba(120, 62, 36, 0)');
    ctx.fillStyle = beakAO;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 44, 52, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4. 下巴與脖子交界 AO
    const neckAO = ctx.createLinearGradient(0, h - 90, 0, h);
    neckAO.addColorStop(0, 'rgba(84, 24, 34, 0)');
    neckAO.addColorStop(1, 'rgba(84, 24, 34, 0.38)');
    ctx.fillStyle = neckAO;
    ctx.fillRect(0, h - 90, w, 90);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  // 2. 方向性羽絨凹凸貼圖（取代隨機砂紙雜點）
  createFeatherBumpTexture() {
    const w = 256;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);

    // 順向細微羽絲流向（垂直略帶弧度）
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const len = 10 + Math.random() * 18;
      const v = i % 2 === 0 ? 158 : 102;
      ctx.strokeStyle = `rgba(${v},${v},${v},0.45)`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 4, y + len * 0.5, x, y + len);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  },

  // 3. 羽毛粗糙度貼圖（羽尖微亮、羽根偏霧）
  createFeatherRoughnessTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c8c8c8'; // 基礎高粗糙度
    ctx.fillRect(0, 0, 256, 256);

    for (let row = 0; row < 12; row++) {
      for (let col = -1; col < 10; col++) {
        const x = col * 30 + (row % 2) * 15;
        const y = row * 24;
        const g = ctx.createRadialGradient(x, y + 6, 2, x, y + 6, 15);
        g.addColorStop(0, '#a8a8a8'); // 羽尖稍平滑
        g.addColorStop(1, '#dcdcdc'); // 羽根較霧面
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y + 6, 15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  },

  // 4. V 字型真實針織毛線凹凸貼圖（專給學院風背心使用）
  createKnitBumpTexture() {
    const w = 256;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#6e6e6e';
    ctx.fillRect(0, 0, w, h);

    const colW = 16;
    const rowH = 14;
    ctx.lineCap = 'round';
    for (let y = 0; y < h + rowH; y += rowH) {
      for (let x = 0; x < w + colW; x += colW) {
        // 左股毛線
        ctx.strokeStyle = '#d4d4d4';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 4);
        ctx.lineTo(x, y + 5);
        ctx.stroke();

        // 右股毛線
        ctx.strokeStyle = '#bcbcbc';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(x + 4, y - 4);
        ctx.lineTo(x, y + 5);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 4);
    return tex;
  },

  // 5. 學院風英倫格紋針織背心 + 白襯衫 V 領 + 烘焙領口/衣擺 AO
  createSweaterVestTexture() {
    const w = 512;
    const h = 512;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#253c6b';
    ctx.fillRect(0, 0, w, h);

    // 溫潤英倫菱格紋
    const step = 64;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        ctx.fillStyle = ((x / step + y / step) % 2 === 0) ? '#314f8a' : '#1f335c';
        ctx.beginPath();
        ctx.moveTo(x + step / 2, y);
        ctx.lineTo(x + step, y + step / 2);
        ctx.lineTo(x + step / 2, y + step);
        ctx.lineTo(x, y + step / 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 細緻金黃交叉縫線
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - h, h); ctx.stroke();
    }
    ctx.setLineDash([]);

    // 底部羅紋鬆緊衣擺（金白雙條紋）
    ctx.fillStyle = '#192847';
    ctx.fillRect(0, h - 72, w, 72);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, h - 66, w, 8);
    ctx.fillStyle = '#fff9ee';
    ctx.fillRect(0, h - 52, w, 6);

    // 上方白襯衫領口
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, 58);

    // 正面 V 領白襯衫
    const cx = w * 0.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 56, 46);
    ctx.lineTo(cx, 174);
    ctx.lineTo(cx + 56, 46);
    ctx.closePath();
    ctx.fill();

    // V 領金邊滾條
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx - 58, 46);
    ctx.lineTo(cx, 178);
    ctx.lineTo(cx + 58, 46);
    ctx.stroke();

    // 烘焙領口下方與下擺陰影 AO
    const topAO = ctx.createLinearGradient(0, 0, 0, 96);
    topAO.addColorStop(0, 'rgba(15, 23, 42, 0.35)');
    topAO.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = topAO;
    ctx.fillRect(0, 0, w, 96);

    const botAO = ctx.createLinearGradient(0, h - 60, 0, h);
    botAO.addColorStop(0, 'rgba(15, 23, 42, 0)');
    botAO.addColorStop(1, 'rgba(15, 23, 42, 0.42)');
    ctx.fillStyle = botAO;
    ctx.fillRect(0, h - 60, w, 60);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  // 6. 彩色羽毛紋理
  createFeatherTexture(baseHex, accentHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.25;
    for (let row = 0; row < 10; row++) {
      for (let col = -1; col < 9; col++) {
        const x = col * 32 + (row % 2) * 16;
        const y = row * 28;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  },

  // 7. 玳瑁鏡框紋理
  createTortoiseTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4a2511';
    ctx.fillRect(0, 0, 256, 256);
    const colors = ['#92400e', '#d97706', '#291509', '#b45309'];
    for (let i = 0; i < 65; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * 256, Math.random() * 256,
        10 + Math.random() * 22, 6 + Math.random() * 14,
        Math.random() * Math.PI, 0, Math.PI * 2
      );
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  },

  // 8. 柔和絨布凹凸貼圖（帽子、地毯、領結用）
  createFeltBumpTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2000; i++) {
      const v = 108 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  },

  // 9. ABC 胸章貼圖
  createBadgeTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.arc(128, 128, 90, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '900 76px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ABC', 128, 134);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  // 10. 柔和接觸陰影貼圖（腳底與黑板腳架用）
  createContactShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0.0, 'rgba(62, 42, 26, 0.42)');
    g.addColorStop(0.55, 'rgba(62, 42, 26, 0.18)');
    g.addColorStop(1.0, 'rgba(62, 42, 26, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  },

  // 11. 動森經典三角草皮貼圖
  createGrassTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#6cc644';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#84d85b';
    const step = 48;
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 12; col++) {
        const x = col * step + (row % 2) * (step / 2);
        const y = row * step;
        ctx.beginPath();
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x + 11, y + 9);
        ctx.lineTo(x - 11, y + 9);
        ctx.closePath();
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  },

  // 12. 島嶼泥土斷面貼圖
  createSoilTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#a87043';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#8f5b32';
    ctx.fillRect(0, 64, 256, 64);
    ctx.fillStyle = '#a87043';
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath();
      ctx.arc(x, 64, 16, 0, Math.PI);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    return tex;
  },

  // 13. 動態教室粉筆小黑板繪製（支援本地閃卡圖片釘選 + 長句子自動換行）
  drawChalkboard(canvas, { word = 'Super Fun', phonetic = '', subtitle = 'Hello! :)', emoji = '📚', imageEl = null } = {}) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#244f3b';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(18, 18, w - 36, h - 36);

    const wrapLines = (text, maxWidth, isCjk = false) => {
      const tokens = isCjk ? Array.from(text) : text.split(' ');
      const lines = [];
      let line = '';
      for (const tok of tokens) {
        const test = line ? (isCjk ? line + tok : line + ' ' + tok) : tok;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = tok;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      return lines;
    };

    const hasImg = Boolean(imageEl && imageEl.complete && imageEl.naturalWidth > 0);
    const textMaxW = hasImg ? (w - 235) : (word.length > 16 ? (w - 76) : (w - 150));

    let fontSize;
    if (hasImg) {
      fontSize = word.length > 16 ? 32 : (word.length > 10 ? 40 : 54);
    } else {
      fontSize = word.length > 36 ? 30 : (word.length > 22 ? 36 : (word.length > 12 ? 46 : 64));
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.font = `bold ${fontSize}px "Comic Sans MS", "Nunito", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const enLines = wrapLines(word, textMaxW, false).slice(0, 3);
    const lineH = fontSize * 1.18;
    let curY = (word.length > 16 && !hasImg) ? 38 : 50;
    enLines.forEach(ln => {
      ctx.fillText(ln, 36, curY);
      curY += lineH;
    });

    // 若有本地單字圖檔，在黑板右側畫一張可愛的白邊閃卡（附紅色磁鐵）
    if (hasImg) {
      const cardW = 166;
      const cardH = 166;
      const cardX = w - cardW - 30;
      const cardY = 48;

      ctx.save();
      ctx.translate(cardX + cardW / 2, cardY + cardH / 2);
      ctx.rotate(0.04);

      // 閃卡陰影與白底圓角外框
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath();
      ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 16);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // 等比例置中繪製圖片（object-fit: contain）
      const pad = 12;
      const boxW = cardW - pad * 2;
      const boxH = cardH - pad * 2;
      const scale = Math.min(boxW / imageEl.naturalWidth, boxH / imageEl.naturalHeight);
      const drawW = imageEl.naturalWidth * scale;
      const drawH = imageEl.naturalHeight * scale;
      ctx.drawImage(imageEl, -drawW / 2, -drawH / 2, drawW, drawH);

      // 上方小紅磁鐵圖釘
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -cardH / 2 + 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(-2, -cardH / 2 + 2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else if (emoji && word.length <= 16) {
      ctx.font = '64px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(emoji, w - 34, 48);
    }

    // 音標或單元標籤
    if (phonetic) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.95)';
      ctx.font = 'bold 22px "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      const tagLines = wrapLines(phonetic, textMaxW, false).slice(0, 1);
      ctx.fillText(tagLines[0] || '', 38, curY + 4);
      curY += 32;
    }

    // 中文翻譯（自動換行最多兩行）
    if (subtitle) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.95)';
      ctx.font = 'bold 28px "Microsoft JhengHei", "Comic Sans MS", sans-serif';
      ctx.textAlign = 'left';
      const zhLines = wrapLines(subtitle, textMaxW, true).slice(0, 2);
      zhLines.forEach((ln, idx) => {
        ctx.fillText(ln, 38, curY + 8 + idx * 34);
      });
    }

    // 底部粉筆虛線
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(36, h - 40);
    ctx.lineTo(w - 36, h - 40);
    ctx.stroke();
    ctx.setLineDash([]);
  },

  createChalkboardTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 340;
    this.drawChalkboard(c);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
};
