import * as THREE from 'three';

export class AnimationController {
  constructor(rig) {
    this.rig = rig;
    this.state = 'idle';
    this.stateTimer = 0;
    this.blinkTimer = 0;
    this.nextBlink = 2.6;
    this.mouse = { x: 0, y: 0 };

    window.addEventListener('pointermove', (e) => {
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });
  }

  setState(nextState) {
    this.state = nextState;
    this.stateTimer = 0;
  }

  getState() {
    return this.state;
  }

  update(dt, t) {
    const rig = this.rig;
    this.stateTimer += dt;
    this.blinkTimer += dt;

    // 1. 眼睛與眉毛表情控制
    const isHappy = this.state === 'happy' || this.state === 'jump';
    const isSurprised = this.state === 'surprised';

    rig.eyeBalls.forEach((b, i) => {
      b.visible = !isHappy;
      rig.happyEyes[i].visible = isHappy;
      rig.eyelids[i].visible = !isHappy;
      const targetEyeScale = isSurprised ? 1.18 : 1.0;
      b.scale.setScalar(THREE.MathUtils.damp(b.scale.x, targetEyeScale, 14, dt));
    });

    if (!isHappy) {
      let lidAngle = -Math.PI * 0.52;
      if (this.state === 'speak') {
        lidAngle = -Math.PI * 0.44;
      }
      if (!isSurprised && this.blinkTimer > this.nextBlink) {
        const p = (this.blinkTimer - this.nextBlink) / 0.15;
        if (p < 1) {
          lidAngle = -Math.PI * 0.52 + Math.sin(p * Math.PI) * (Math.PI * 0.52);
        } else {
          this.blinkTimer = 0;
          this.nextBlink = 2.4 + Math.random() * 2.8;
        }
      }
      rig.eyelids.forEach(l => { l.rotation.x = lidAngle; });
    }

    rig.eyebrows.forEach(({ mesh, sign, baseY, baseRotZ }) => {
      let targetY = baseY;
      let targetRotZ = baseRotZ;
      if (isSurprised) {
        targetY = baseY + 0.045;
        targetRotZ = sign * 0.14;
      } else if (isHappy) {
        targetY = baseY + 0.025;
        targetRotZ = sign * 0.12;
      } else if (this.state === 'speak') {
        targetY = baseY + Math.abs(Math.sin(this.stateTimer * 7)) * 0.018;
      }
      mesh.position.y = THREE.MathUtils.damp(mesh.position.y, targetY, 14, dt);
      mesh.rotation.z = THREE.MathUtils.damp(mesh.rotation.z, targetRotZ, 14, dt);
    });

    // 2. 身體、手臂與雙腿目標姿勢
    let rootY = 0.0;
    // 站在右側時微幅向左轉向鏡頭與黑板
    let rootRotY = -0.22 + Math.sin(t * 0.7) * 0.05;
    let bodyScaleY = 1 + Math.sin(t * 2.5) * 0.016;
    let bodyScaleX = 1 - Math.sin(t * 2.5) * 0.010;
    let headRotX = -this.mouse.y * 0.13 + Math.sin(t * 1.4) * 0.03;
    let headRotY = this.mouse.x * 0.24;
    let headRotZ = Math.sin(t * 1.1) * 0.04;
    let wingLZ = -0.14 + Math.sin(t * 2.5) * 0.03;
    let wingRZ =  0.14 - Math.sin(t * 2.5) * 0.03;
    let wingRX = 0;
    let legLX = 0;
    let legRX = 0;
    let beakOpen = 0;

    if (this.state === 'wave') {
      wingRZ = 2.05 + Math.sin(this.stateTimer * 14) * 0.32;
      wingLZ = -0.22;
      headRotZ = -0.12;
      headRotY = 0.12;
      beakOpen = Math.abs(Math.sin(this.stateTimer * 14)) * 0.34;
      if (this.stateTimer > 2.6) this.state = 'idle';
    } else if (this.state === 'speak') {
      wingRZ = 1.25 + Math.sin(this.stateTimer * 6.5) * 0.22;
      wingRX = -0.35;
      wingLZ = -0.26 + Math.sin(this.stateTimer * 5) * 0.08;
      beakOpen = Math.abs(Math.sin(this.stateTimer * 15)) * 0.40;
      headRotX = Math.sin(this.stateTimer * 8) * 0.09;
      headRotZ = Math.sin(this.stateTimer * 4) * 0.08;
      if (this.stateTimer > 3.8) this.state = 'idle';
    } else if (this.state === 'jump') {
      const jumpWave = Math.abs(Math.sin(this.stateTimer * 7.2));
      rootY = jumpWave * 0.44;
      bodyScaleY = 1 + (jumpWave - 0.3) * 0.12;
      bodyScaleX = 1 - (jumpWave - 0.3) * 0.08;
      wingLZ = -1.35 - Math.sin(this.stateTimer * 14) * 0.35;
      wingRZ =  1.35 + Math.sin(this.stateTimer * 14) * 0.35;
      legLX =  jumpWave * 0.38;
      legRX = -jumpWave * 0.38;
      beakOpen = 0.22;
      if (this.stateTimer > 1.8) this.state = 'idle';
    } else if (this.state === 'happy') {
      bodyScaleY = 1 + Math.sin(this.stateTimer * 10) * 0.04;
      headRotZ = Math.sin(this.stateTimer * 6) * 0.15;
      wingLZ = -0.75 + Math.sin(this.stateTimer * 12) * 0.2;
      wingRZ =  0.75 - Math.sin(this.stateTimer * 12) * 0.2;
      beakOpen = 0.18;
      if (this.stateTimer > 2.4) this.state = 'idle';
    } else if (this.state === 'surprised') {
      rootY = Math.max(0, Math.sin(Math.min(this.stateTimer * 9, Math.PI)) * 0.18);
      headRotZ = 0.16;
      headRotX = -0.08;
      wingLZ = -0.95;
      wingRZ =  0.95;
      beakOpen = 0.32;
      if (this.stateTimer > 2.4) this.state = 'idle';
    }

    // 3. 阻尼平滑更新
    rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, rootY, 12, dt);
    rig.root.rotation.y = THREE.MathUtils.damp(rig.root.rotation.y, rootRotY, 8, dt);
    rig.bodyPivot.scale.set(
      THREE.MathUtils.damp(rig.bodyPivot.scale.x, bodyScaleX, 12, dt),
      THREE.MathUtils.damp(rig.bodyPivot.scale.y, bodyScaleY, 12, dt),
      THREE.MathUtils.damp(rig.bodyPivot.scale.z, bodyScaleX, 12, dt)
    );
    rig.headPivot.rotation.x = THREE.MathUtils.damp(rig.headPivot.rotation.x, headRotX, 8, dt);
    rig.headPivot.rotation.y = THREE.MathUtils.damp(rig.headPivot.rotation.y, headRotY, 8, dt);
    rig.headPivot.rotation.z = THREE.MathUtils.damp(rig.headPivot.rotation.z, headRotZ, 8, dt);
    rig.leftWingPivot.rotation.z  = THREE.MathUtils.damp(rig.leftWingPivot.rotation.z, wingLZ, 14, dt);
    rig.rightWingPivot.rotation.z = THREE.MathUtils.damp(rig.rightWingPivot.rotation.z, wingRZ, 14, dt);
    rig.rightWingPivot.rotation.x = THREE.MathUtils.damp(rig.rightWingPivot.rotation.x, wingRX, 12, dt);
    rig.leftLegPivot.rotation.x   = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, legLX, 14, dt);
    rig.rightLegPivot.rotation.x  = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, legRX, 14, dt);
    rig.lowerBeakPivot.rotation.x = THREE.MathUtils.damp(rig.lowerBeakPivot.rotation.x, beakOpen, 20, dt);

    // 4. 接觸陰影動態貼地（跳躍時陰影留在地面並微縮）
    if (rig.contactShadow) {
      rig.contactShadow.position.y = -rig.root.position.y + 0.022;
      const s = Math.max(0.55, 1 - rig.root.position.y * 0.75);
      rig.contactShadow.scale.set(s, s, 1);
    }

    // 5. 次級物理動態
    rig.tasselPivot.rotation.z = -rig.headPivot.rotation.z * 1.4 - 0.11 + Math.sin(t * 2.8) * 0.06;
    rig.tailPivot.rotation.x = Math.sin(t * 2.2) * 0.06;
  }
}
