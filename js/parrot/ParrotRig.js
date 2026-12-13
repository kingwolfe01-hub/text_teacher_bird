import * as THREE from 'three';
import { GeometryFactory } from './GeometryFactory.js';

export class ParrotRig {
  constructor(mats) {
    this.mats = mats;
    this.root = new THREE.Group();
    // 移至舞台右側前方，完全不遮擋中央的 3D 綠黑板與單字閃卡
    this.root.position.set(0.92, 0.0, 0.28);

    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.y = 0.22;
    this.root.add(this.bodyPivot);

    this.buildContactShadow();
    this.buildLegsAndShoes();
    this.buildTorsoAndOutfit();
    this.buildTail();
    this.buildHead();
    this.buildWingArms();
    this.tagHitZones();
  }

  // 為 3D 部位標記點擊區域（Raycaster 互動用）
  tagHitZones() {
    this.bodyPivot.traverse((obj) => {
      if (obj.isMesh) obj.userData.hitZone = 'body';
    });
    if (this.headPivot) {
      this.headPivot.traverse((obj) => {
        if (obj.isMesh) obj.userData.hitZone = 'head';
      });
    }
  }

  // 0. 腳底柔和接觸陰影（跳躍時會留在地面並隨高度縮放淡化）
  buildContactShadow() {
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.72),
      this.mats.contactShadow
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(0, 0.022, 0.03);
    this.root.add(this.contactShadow);
  }

  // 1. 動森二頭身短胖雙腿 + 圓頭小皮鞋
  buildLegsAndShoes() {
    const makeLeg = (xPos) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(xPos, 0.24, 0.0);

      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.062, 0.056, 0.16, 16),
        this.mats.legYellow
      );
      leg.position.y = -0.08;
      leg.castShadow = true;
      legPivot.add(leg);

      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, -0.18, 0.045);

      const shoeUpper = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 20, 16),
        this.mats.shoeLeather
      );
      shoeUpper.scale.set(0.95, 0.72, 1.32);
      shoeUpper.castShadow = true;
      shoeGroup.add(shoeUpper);

      const sole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.10, 0.032, 20),
        this.mats.shoeSole
      );
      sole.scale.set(0.96, 1, 1.3);
      sole.position.y = -0.045;
      shoeGroup.add(sole);

      legPivot.add(shoeGroup);
      return legPivot;
    };

    this.leftLegPivot = makeLeg(-0.16);
    this.rightLegPivot = makeLeg(0.16);
    this.root.add(this.leftLegPivot, this.rightLegPivot);
  }

  // 2. 鐘罩形軀幹 + 學院風針織背心 + 立體 V 領滾邊 + 木頭圓釦 + 白襯衫領片 + 紅蝴蝶結 + ABC 勳章
  buildTorsoAndOutfit() {
    const torso = new THREE.Mesh(
      GeometryFactory.createVillagerTorsoGeometry(),
      this.mats.sweaterVest
    );
    torso.rotation.y = -Math.PI / 2;
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyPivot.add(torso);

    // 3D 立體 V 領金色滾邊條（服裝立體層次）
    const vTrimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, 0.65, 0.24),
      new THREE.Vector3(-0.08, 0.56, 0.31),
      new THREE.Vector3(0.0,   0.48, 0.345),
      new THREE.Vector3(0.08,  0.56, 0.31),
      new THREE.Vector3(0.15,  0.65, 0.24)
    ]);
    const vTrim = new THREE.Mesh(
      new THREE.TubeGeometry(vTrimCurve, 20, 0.015, 10, false),
      this.mats.vestTrimGold
    );
    this.bodyPivot.add(vTrim);

    // 兩顆立體小木頭圓釦（位於 V 領下方正中）
    [
      { y: 0.38, z: 0.385 },
      { y: 0.24, z: 0.405 }
    ].forEach(pos => {
      const btnGroup = new THREE.Group();
      btnGroup.position.set(0, pos.y, pos.z);
      btnGroup.rotation.x = Math.PI / 2 - 0.14;

      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.034, 0.016, 18),
        this.mats.woodButton
      );
      btn.castShadow = true;
      btnGroup.add(btn);

      // 鈕扣上的兩點縫線孔
      [-0.009, 0.009].forEach(hx => {
        const hole = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), this.mats.pupil);
        hole.position.set(hx, 0.008, 0);
        btnGroup.add(hole);
      });
      this.bodyPivot.add(btnGroup);
    });

    // 立體白襯衫雙領片
    [-1, 1].forEach(sign => {
      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.08, 0.03),
        this.mats.whiteShirt
      );
      collar.position.set(sign * 0.09, 0.67, 0.25);
      collar.rotation.set(-0.35, sign * 0.35, sign * -0.42);
      this.bodyPivot.add(collar);
    });

    // 亮紅色蝴蝶領結
    const bowtie = new THREE.Group();
    bowtie.position.set(0, 0.62, 0.315);
    const bowGeo = GeometryFactory.createBowWingGeometry();
    const bowL = new THREE.Mesh(bowGeo, this.mats.bowtieRed);
    bowL.position.x = -0.095;
    bowL.rotation.z = 0.08;
    const bowR = new THREE.Mesh(bowGeo, this.mats.bowtieRed);
    bowR.position.x = 0.095;
    bowR.rotation.y = Math.PI;
    bowR.rotation.z = 0.08;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 16), this.mats.bowtieRed);
    knot.scale.set(0.85, 1.05, 0.8);
    bowtie.add(bowL, bowR, knot);
    this.bodyPivot.add(bowtie);

    // 胸口 ABC 勳章
    const badgeGroup = new THREE.Group();
    badgeGroup.position.set(0.195, 0.42, 0.345);
    badgeGroup.rotation.set(-0.12, 0.45, -0.06);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.025, 32), [
      this.mats.gold, this.mats.badgeFace, this.mats.gold
    ]);
    disc.rotation.x = Math.PI / 2;
    disc.rotation.y = -Math.PI / 2;
    badgeGroup.add(disc);

    [-0.032, 0.032].forEach((rx, i) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.01), this.mats.bowtieRed);
      rib.position.set(rx, -0.11, -0.01);
      rib.rotation.z = i === 0 ? -0.18 : 0.18;
      badgeGroup.add(rib);
    });
    this.bodyPivot.add(badgeGroup);
  }

  // 3. 背後小尾羽
  buildTail() {
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.15, -0.37);
    this.bodyPivot.add(this.tailPivot);

    const fGeo = GeometryFactory.createFeatherGeometry(0.46, 0.10, 0.02);
    [-0.26, 0, 0.26].forEach((ang, i) => {
      const mat = i === 1 ? this.mats.blueFeather : this.mats.redPlumage;
      const f = new THREE.Mesh(fGeo, mat);
      f.rotation.set(-Math.PI * 0.72, 0, ang);
      this.tailPivot.add(f);
    });
  }

  // 4. Q 版大頭（絨毛 sheen + 烘焙 AO + 打破圓球剪影的臉頰絨毛尖 + 動態眉毛 + 眼睛 + 勾狀喙 + 眼鏡 + 學士帽）
  buildHead() {
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.70, 0.02);
    this.bodyPivot.add(this.headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 48, 36), this.mats.headFace);
    head.scale.set(1.05, 0.98, 0.98);
    head.position.y = 0.44;
    head.rotation.y = -Math.PI / 2;
    head.castShadow = true;
    this.headPivot.add(head);

    // 頭頂 3 根可愛紅呆毛
    const tuftGeo = GeometryFactory.createFeatherGeometry(0.22, 0.068, 0.02);
    [
      { pos: [0, 0.89, 0.10], rot: [0.32, 0, -0.06], s: 1.0 },
      { pos: [-0.06, 0.87, 0.08], rot: [0.22, 0, 0.34], s: 0.76 },
      { pos: [0.06, 0.88, 0.09], rot: [0.38, 0, -0.38], s: 0.72 }
    ].forEach(cfg => {
      const t = new THREE.Mesh(tuftGeo, this.mats.redPlumage);
      t.position.set(...cfg.pos);
      t.rotation.set(...cfg.rot);
      t.scale.setScalar(cfg.s);
      this.headPivot.add(t);
    });

    // 打破完美圓球剪影：兩側臉頰邊緣各加 3 撮微翹小絨毛尖
    const cheekTuftGeo = GeometryFactory.createFeatherGeometry(0.145, 0.048, 0.016);
    [-1, 1].forEach(sign => {
      [
        { y: 0.36, z: 0.10, rz: -1.15, ry: -0.22, s: 0.95 },
        { y: 0.29, z: 0.14, rz: -1.42, ry: -0.15, s: 1.05 },
        { y: 0.22, z: 0.15, rz: -1.68, ry: -0.10, s: 0.82 }
      ].forEach(cfg => {
        const cf = new THREE.Mesh(cheekTuftGeo, this.mats.redPlumage);
        cf.position.set(sign * 0.445, cfg.y, cfg.z);
        cf.rotation.set(0.08, sign * cfg.ry, sign * cfg.rz);
        cf.scale.setScalar(cfg.s);
        this.headPivot.add(cf);
      });
    });

    // 動森大眼 + 動態眉毛
    this.eyelids = [];
    this.happyEyes = [];
    this.eyeBalls = [];
    this.eyebrows = [];

    [-1, 1].forEach(sign => {
      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(sign * 0.178, 0.46, 0.445);
      eyeSocket.rotation.y = sign * 0.24;
      this.headPivot.add(eyeSocket);

      const eyeball = new THREE.Group();
      eyeSocket.add(eyeball);
      this.eyeBalls.push(eyeball);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.108, 24, 24), this.mats.sclera);
      sclera.scale.set(0.95, 1.06, 0.58);
      eyeball.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.080, 24, 24), this.mats.iris);
      iris.scale.set(0.95, 1.06, 0.45);
      iris.position.z = 0.038;
      eyeball.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.054, 20, 20), this.mats.pupil);
      pupil.scale.set(0.95, 1.06, 0.42);
      pupil.position.z = 0.054;
      eyeball.add(pupil);

      const hi1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), this.mats.eyeHighlight);
      hi1.position.set(0.025, 0.032, 0.072);
      const hi2 = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), this.mats.eyeHighlight);
      hi2.position.set(-0.022, -0.024, 0.072);
      eyeball.add(hi1, hi2);

      const lidPivot = new THREE.Group();
      const lidMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        this.mats.creamFace
      );
      lidMesh.scale.set(0.96, 1.07, 0.62);
      lidPivot.add(lidMesh);
      lidPivot.rotation.x = -Math.PI * 0.52;
      eyeSocket.add(lidPivot);
      this.eyelids.push(lidPivot);

      const happyArc = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.016, 12, 24, Math.PI),
        this.mats.pupil
      );
      happyArc.position.set(0, -0.01, 0.068);
      happyArc.visible = false;
      eyeSocket.add(happyArc);
      this.happyEyes.push(happyArc);

      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.065, -0.01, 0),
        new THREE.Vector3(0, 0.016, 0.01),
        new THREE.Vector3(0.065, -0.012, 0)
      ]);
      const brow = new THREE.Mesh(
        new THREE.TubeGeometry(browCurve, 12, 0.017, 8, false),
        this.mats.eyebrow
      );
      brow.position.set(0, 0.145, 0.035);
      brow.rotation.z = sign * -0.08;
      eyeSocket.add(brow);
      this.eyebrows.push({ mesh: brow, sign, baseY: 0.145, baseRotZ: sign * -0.08 });
    });

    // 勾狀上喙 + 密合式可張合下喙
    const upperBeak = new THREE.Mesh(GeometryFactory.createHookedBeakGeometry(), this.mats.beak);
    upperBeak.position.set(0, 0.375, 0.445);
    upperBeak.castShadow = true;
    this.headPivot.add(upperBeak);

    // 口腔內縮藏於上喙下方，閉合時完全不可見
    const mouthInner = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 16), this.mats.mouthInner);
    mouthInner.scale.set(0.9, 0.55, 0.85);
    mouthInner.position.set(0, 0.325, 0.455);
    this.headPivot.add(mouthInner);

    this.lowerBeakPivot = new THREE.Group();
    this.lowerBeakPivot.position.set(0, 0.335, 0.445);
    this.headPivot.add(this.lowerBeakPivot);

    const lowerBeak = new THREE.Mesh(GeometryFactory.createLowerBeakGeometry(), this.mats.beak);
    this.lowerBeakPivot.add(lowerBeak);

    // 玳瑁紋圓框眼鏡
    const glasses = new THREE.Group();
    glasses.position.set(0, 0.46, 0.515);
    this.headPivot.add(glasses);

    [-1, 1].forEach(sign => {
      const rimWrap = new THREE.Group();
      rimWrap.position.set(sign * 0.188, 0, -0.015);
      rimWrap.rotation.y = sign * 0.20;

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.021, 16, 40), this.mats.tortoiseFrame);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.141, 32), this.mats.glassLens);
      rimWrap.add(rim, lens);
      glasses.add(rimWrap);

      const templeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * 0.33, 0.01, -0.04),
        new THREE.Vector3(sign * 0.48, 0.01, -0.22),
        new THREE.Vector3(sign * 0.50, -0.03, -0.45)
      ]);
      glasses.add(new THREE.Mesh(
        new THREE.TubeGeometry(templeCurve, 12, 0.015, 8, false),
        this.mats.tortoiseFrame
      ));
    });

    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.045, 0.015, 0.01),
      new THREE.Vector3(0, 0.042, 0.026),
      new THREE.Vector3(0.045, 0.015, 0.01)
    ]);
    glasses.add(new THREE.Mesh(
      new THREE.TubeGeometry(bridgeCurve, 10, 0.015, 8, false),
      this.mats.tortoiseFrame
    ));

    // 導角絨布學士帽與物理流蘇
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.88, -0.03);
    capGroup.rotation.set(-0.08, 0, 0.11);
    this.headPivot.add(capGroup);

    const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.33, 0.19, 32), this.mats.capFabric);
    capBase.position.y = 0.04;
    capGroup.add(capBase);

    const capBoard = new THREE.Mesh(
      GeometryFactory.createRoundedSquareGeometry(0.74, 0.07, 0.03),
      this.mats.capFabric
    );
    capBoard.position.y = 0.15;
    capBoard.rotation.y = Math.PI / 4;
    capBoard.castShadow = true;
    capGroup.add(capBoard);

    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 16), this.mats.gold);
    btn.position.y = 0.17;
    capGroup.add(btn);

    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.17, 0),
      new THREE.Vector3(-0.25, 0.175, 0.04),
      new THREE.Vector3(-0.44, 0.14, 0.06)
    ]);
    capGroup.add(new THREE.Mesh(
      new THREE.TubeGeometry(cordCurve, 12, 0.012, 8, false),
      this.mats.gold
    ));

    this.tasselPivot = new THREE.Group();
    this.tasselPivot.position.set(-0.44, 0.14, 0.06);
    capGroup.add(this.tasselPivot);

    const tasselStr = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.27, 8), this.mats.gold);
    tasselStr.position.y = -0.135;
    const tasselKnot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), this.mats.gold);
    tasselKnot.position.y = -0.26;
    const tasselSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.13, 14), this.mats.gold);
    tasselSkirt.position.y = -0.34;
    this.tasselPivot.add(tasselStr, tasselKnot, tasselSkirt);
  }

  // 5. 手臂化短袖翅膀（含立體袖口羅紋環）+ 右手掛載迷你星星教鞭
  buildWingArms() {
    const makeWingArm = (isRight) => {
      const sign = isRight ? 1 : -1;
      const pivot = new THREE.Group();
      pivot.position.set(sign * 0.31, 0.56, 0.02);

      // 白襯衫短袖
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.115, 0.16, 20),
        this.mats.whiteShirt
      );
      sleeve.position.set(sign * 0.04, -0.06, 0);
      sleeve.rotation.z = sign * 0.28;
      sleeve.castShadow = true;
      pivot.add(sleeve);

      // 立體袖口羅紋環
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.112, 0.016, 12, 24),
        this.mats.vestTrimGold
      );
      cuff.position.set(sign * 0.062, -0.132, 0);
      cuff.rotation.x = Math.PI / 2;
      cuff.rotation.y = sign * -0.28;
      pivot.add(cuff);

      // 向下自然垂放的分層羽翼「手臂」
      const wingArmGroup = new THREE.Group();
      wingArmGroup.position.set(sign * 0.07, -0.12, 0);
      pivot.add(wingArmGroup);

      const layers = [
        { mat: this.mats.blueFeather,   count: 4, len: 0.34, wid: 0.075, yOff: -0.05, zOff: -0.03, spread: 0.22 },
        { mat: this.mats.yellowFeather, count: 3, len: 0.25, wid: 0.075, yOff: -0.02, zOff:  0.00, spread: 0.18 },
        { mat: this.mats.redPlumage,    count: 3, len: 0.18, wid: 0.080, yOff:  0.01, zOff:  0.03, spread: 0.16 }
      ];

      layers.forEach(L => {
        const geo = GeometryFactory.createFeatherGeometry(L.len, L.wid, 0.018);
        for (let i = 0; i < L.count; i++) {
          const frac = (i / (L.count - 1 || 1)) - 0.5;
          const f = new THREE.Mesh(geo, L.mat);
          f.rotation.z = Math.PI + sign * (-0.25 - frac * L.spread * L.count * 0.45);
          f.rotation.y = sign * 0.15;
          f.position.set(sign * (0.02 + Math.abs(frac) * 0.02), L.yOff, L.zOff + i * 0.005);
          f.castShadow = true;
          wingArmGroup.add(f);
        }
      });

      if (isRight) {
        this.handSlot = new THREE.Group();
        this.handSlot.position.set(0.12, -0.26, 0.08);
        this.handSlot.rotation.set(0.35, 0.1, -0.45);
        wingArmGroup.add(this.handSlot);

        const stick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.013, 0.018, 0.52, 12),
          this.mats.pointerWood
        );
        stick.position.y = 0.22;
        stick.castShadow = true;
        this.handSlot.add(stick);

        const star = new THREE.Mesh(
          GeometryFactory.createStarGeometry(0.068, 0.032, 0.018),
          this.mats.gold
        );
        star.position.y = 0.49;
        this.handSlot.add(star);
      }

      return pivot;
    };

    this.leftWingPivot = makeWingArm(false);
    this.rightWingPivot = makeWingArm(true);
    this.bodyPivot.add(this.leftWingPivot, this.rightWingPivot);
  }
}
