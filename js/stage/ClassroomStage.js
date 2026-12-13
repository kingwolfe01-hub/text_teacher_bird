import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CONFIG } from '../config.js';
import { TextureFactory } from '../parrot/TextureFactory.js';

export class ClassroomStage {
  constructor(container, mats) {
    this.container = container;
    this.mats = mats;
    this.flowers = [];
    this.clouds = [];
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = null;
    this.cameraGoal = null;
    this.targetGoal = null;
    this.isBoardFocused = false;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      CONFIG.camera.fov,
      window.innerWidth / window.innerHeight,
      0.1,
      60
    );
    this.camera.position.set(...CONFIG.camera.position);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.48;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...CONFIG.camera.target);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI / 1.95;
    this.controls.minDistance = CONFIG.camera.minDistance;
    this.controls.maxDistance = CONFIG.camera.maxDistance;
    this.controls.addEventListener('start', () => {
      this.cameraGoal = null;
      this.targetGoal = null;
    });

    this.setupLights();
    this.buildIslandDiorama();
    this.buildChalkboard();
    this.buildBushesAndFlowers();
    this.buildClouds();
    this.buildDustParticles();

    window.addEventListener('resize', () => this.onResize());
  }

  // 晴天島嶼暖光（暗部偏暖高明度，展現活潑氣色）
  setupLights() {
    this.scene.add(new THREE.HemisphereLight(0xfffbeb, 0x86efac, 1.08));

    const sunLight = new THREE.DirectionalLight(0xfff5e4, 1.68);
    sunLight.position.set(3.4, 6.2, 4.6);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 16;
    const d = 3.2;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    this.scene.add(sunLight);

    // 暖橘色底部反射補光（防止下巴與陰影發灰）
    const bounceLight = new THREE.DirectionalLight(0xffedd5, 0.55);
    bounceLight.position.set(-2.5, 1.2, 3.0);
    this.scene.add(bounceLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.72);
    rimLight.position.set(-4.0, 3.8, -3.5);
    this.scene.add(rimLight);
  }

  buildIslandDiorama() {
    const grassTop = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.22, 0.22, 48),
      this.mats.grass
    );
    grassTop.position.y = -0.11;
    grassTop.receiveShadow = true;
    this.scene.add(grassTop);

    const soilBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.22, 1.92, 0.36, 48),
      this.mats.soil
    );
    soilBase.position.y = -0.40;
    this.scene.add(soilBase);

    const rugOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.78, 0.018, 36),
      this.mats.rugTrim
    );
    rugOuter.position.set(0.92, 0.006, 0.28);
    rugOuter.receiveShadow = true;
    this.scene.add(rugOuter);

    const rugInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.022, 36),
      this.mats.rug
    );
    rugInner.position.set(0.92, 0.008, 0.28);
    rugInner.receiveShadow = true;
    this.scene.add(rugInner);
  }

  buildChalkboard() {
    const boardGroup = new THREE.Group();
    // 放大並置於中央偏左，完全不被左側收合選單或右側 Polly 遮擋
    boardGroup.position.set(-0.46, 0.0, -0.58);
    boardGroup.rotation.y = 0.14;
    boardGroup.scale.setScalar(1.24);
    this.boardGroup = boardGroup;

    [-0.58, 0.58].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 1.55, 12), this.mats.woodFrame);
      leg.position.set(lx, 0.77, 0);
      leg.castShadow = true;
      boardGroup.add(leg);

      // 黑板腳架底部接觸陰影
      const legShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), this.mats.contactShadow);
      legShadow.rotation.x = -Math.PI / 2;
      legShadow.position.set(lx, 0.004, 0);
      boardGroup.add(legShadow);
    });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.92, 0.07), this.mats.woodFrame);
    frame.position.set(0, 1.18, 0);
    frame.castShadow = true;
    frame.receiveShadow = true;
    boardGroup.add(frame);

    const slate = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.78), this.mats.chalkboard);
    slate.position.set(0, 1.18, 0.038);
    boardGroup.add(slate);

    const tray = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.045, 0.12), this.mats.woodFrame);
    tray.position.set(0, 0.72, 0.06);
    boardGroup.add(tray);

    const chalkW = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8), this.mats.whiteShirt);
    chalkW.rotation.z = Math.PI / 2;
    chalkW.position.set(-0.22, 0.755, 0.08);
    const chalkY = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), this.mats.flowerYellow);
    chalkY.rotation.z = Math.PI / 2;
    chalkY.position.set(-0.08, 0.755, 0.085);
    boardGroup.add(chalkW, chalkY);

    boardGroup.traverse((obj) => {
      if (obj.isMesh) obj.userData.hitZone = 'board';
    });
    this.scene.add(boardGroup);
  }

  buildBushesAndFlowers() {
    const makeBush = (x, z, scale = 1.0) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.scale.setScalar(scale);

      const blobs = [
        { pos: [0, 0.24, 0],        r: 0.30, mat: this.mats.bushGreen },
        { pos: [-0.22, 0.18, 0.08], r: 0.22, mat: this.mats.bushLight },
        { pos: [0.22, 0.20, 0.05],  r: 0.23, mat: this.mats.bushLight },
        { pos: [0.02, 0.34, 0.12],  r: 0.21, mat: this.mats.bushLight }
      ];
      blobs.forEach(b => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(b.r, 18, 16), b.mat);
        m.position.set(...b.pos);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
      });

      const bushShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8), this.mats.contactShadow);
      bushShadow.rotation.x = -Math.PI / 2;
      bushShadow.position.y = 0.004;
      g.add(bushShadow);

      this.scene.add(g);
    };

    makeBush(1.42, -0.82, 1.05);
    makeBush(1.75, -0.05, 0.68);
    makeBush(-1.65, 0.18, 0.72);

    const makeFlower = (x, z, petalMat) => {
      const f = new THREE.Group();
      f.position.set(x, 0, z);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.18, 8), this.mats.bushGreen);
      stem.position.y = 0.09;
      f.add(stem);

      const head = new THREE.Group();
      head.position.y = 0.19;
      head.rotation.x = 0.35;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), petalMat);
        p.scale.set(1, 0.45, 1.2);
        p.position.set(Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045);
        head.add(p);
      }
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), this.mats.gold);
      head.add(center);
      f.add(head);

      this.scene.add(f);
      this.flowers.push(f);
    };

    makeFlower(1.58, 0.62, this.mats.flowerYellow);
    makeFlower(1.74, 0.35, this.mats.flowerWhite);
    makeFlower(-1.18, 0.62, this.mats.flowerYellow);
    makeFlower(-1.38, 0.44, this.mats.flowerWhite);
  }

  // 動森蓬鬆棉花糖白雲（背景慢速漂浮）
  buildClouds() {
    const makeCloud = (x, y, z, scale = 1.0, speed = 0.08) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.scale.setScalar(scale);

      const puffs = [
        { pos: [0, 0, 0],          r: 0.42 },
        { pos: [-0.38, -0.06, 0.04], r: 0.32 },
        { pos: [0.40, -0.05, -0.02], r: 0.34 },
        { pos: [0.16, 0.18, 0.02],   r: 0.30 },
        { pos: [-0.16, 0.14, -0.03], r: 0.26 }
      ];
      puffs.forEach(p => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(p.r, 18, 16), this.mats.cloud);
        m.position.set(...p.pos);
        m.scale.set(1.1, 0.85, 0.82);
        g.add(m);
      });

      this.scene.add(g);
      this.clouds.push({ group: g, baseX: x, baseY: y, speed, phase: Math.random() * Math.PI * 2 });
    };

    makeCloud(-2.4, 2.55, -4.4, 1.15, 0.14);
    makeCloud(2.6,  2.85, -4.8, 1.0,  0.11);
    makeCloud(0.2,  3.15, -5.6, 0.82, 0.09);
  }

  buildDustParticles() {
    const dustCount = 32;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3]     = (Math.random() - 0.5) * 5.2;
      dustPos[i * 3 + 1] = 0.3 + Math.random() * 2.8;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 3.0 - 0.4;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    this.dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.05,
      transparent: true,
      opacity: 0.72
    }));
    this.scene.add(this.dust);
  }

  updateChalkboard(data) {
    const tex = this.mats.chalkboard?.map;
    if (!tex || !tex.image) return;
    TextureFactory.drawChalkboard(tex.image, data);
    tex.needsUpdate = true;
  }

  add(object3D) {
    this.scene.add(object3D);
  }

  setBoardFocus(focused) {
    this.isBoardFocused = focused;
    if (focused) {
      this.cameraGoal = new THREE.Vector3(...CONFIG.camera.boardFocusPosition);
      this.targetGoal = new THREE.Vector3(...CONFIG.camera.boardFocusTarget);
    } else {
      this.cameraGoal = new THREE.Vector3(...CONFIG.camera.position);
      this.targetGoal = new THREE.Vector3(...CONFIG.camera.target);
    }
  }

  getHitZone(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    for (const hit of hits) {
      let cur = hit.object;
      while (cur) {
        if (cur.userData && cur.userData.hitZone) {
          return { zone: cur.userData.hitZone, point: hit.point };
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  enableInteraction(onHit) {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointerup', (e) => {
      if (!this.pointerDownPos) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      this.pointerDownPos = null;
      // 區分拖曳轉鏡頭與輕點互動
      if (dist > 6) return;
      const hit = this.getHitZone(e.clientX, e.clientY);
      if (hit) onHit?.(hit.zone, hit.point);
    });

    dom.addEventListener('pointermove', (e) => {
      const hit = this.getHitZone(e.clientX, e.clientY);
      dom.style.cursor = hit ? 'pointer' : 'grab';
    });
  }

  update(elapsedTime, dt = 0.016) {
    this.flowers.forEach((f, idx) => {
      f.rotation.z = Math.sin(elapsedTime * 2.0 + idx * 1.4) * 0.08;
    });
    this.clouds.forEach(c => {
      c.group.position.x = c.baseX + Math.sin(elapsedTime * c.speed + c.phase) * 0.55;
      c.group.position.y = c.baseY + Math.cos(elapsedTime * c.speed * 1.3 + c.phase) * 0.06;
    });
    if (this.dust) {
      this.dust.position.y = Math.sin(elapsedTime * 0.6) * 0.07;
    }

    // 平滑鏡頭聚焦動畫（放大黑板 / 回復全景）
    if (this.cameraGoal && this.targetGoal) {
      const alpha = 1 - Math.exp(-7 * dt);
      this.camera.position.lerp(this.cameraGoal, alpha);
      this.controls.target.lerp(this.targetGoal, alpha);
      if (
        this.camera.position.distanceTo(this.cameraGoal) < 0.015 &&
        this.controls.target.distanceTo(this.targetGoal) < 0.015
      ) {
        this.cameraGoal = null;
        this.targetGoal = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
