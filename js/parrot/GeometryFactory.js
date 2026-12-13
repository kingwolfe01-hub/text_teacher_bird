import * as THREE from 'three';

export const GeometryFactory = {
  // 動森村民標誌性的「圓潤鐘罩形」衣服軀幹（上窄下寬，挺括可愛）
  createVillagerTorsoGeometry() {
    const pts = [];
    const height = 0.72;
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = t * height;
      let r;
      if (t < 0.12) {
        const lt = t / 0.12;
        r = Math.sin(lt * Math.PI * 0.5) * 0.41;
      } else if (t < 0.88) {
        const lt = (t - 0.12) / 0.76;
        r = 0.41 - lt * 0.13 + Math.sin(lt * Math.PI) * 0.035;
      } else {
        const lt = (t - 0.88) / 0.12;
        r = 0.28 * Math.cos(lt * Math.PI * 0.45);
      }
      pts.push(new THREE.Vector2(Math.max(0.002, r), y));
    }
    const geo = new THREE.LatheGeometry(pts, 40);
    geo.computeVertexNormals();
    return geo;
  },

  // 升級版上喙：底部微平，自然包覆下喙
  createHookedBeakGeometry() {
    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0, 0.04, 0.0),
      new THREE.Vector3(0, 0.075, 0.17),
      new THREE.Vector3(0, -0.015, 0.27),
      new THREE.Vector3(0, -0.155, 0.21)
    );
    const segs = 20;
    const radSegs = 18;
    const positions = [];
    const indices = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const pt = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const right = new THREE.Vector3(-1, 0, 0);
      const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

      const taper = Math.pow(1 - t, 0.6);
      const rx = 0.125 * taper + 0.008;
      const ry = 0.115 * taper + 0.008;

      for (let j = 0; j <= radSegs; j++) {
        const ang = (j / radSegs) * Math.PI * 2;
        const cx = Math.cos(ang) * rx;
        // 底部壓平，讓上喙呈現自然的扣蓋形狀
        let cy = Math.sin(ang) * ry;
        if (cy < 0) cy *= 0.42;

        positions.push(
          pt.x + right.x * cx + normal.x * cy,
          pt.y + right.y * cx + normal.y * cy,
          pt.z + right.z * cx + normal.z * cy
        );
      }
    }

    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < radSegs; j++) {
        const a = i * (radSegs + 1) + j;
        const b = (i + 1) * (radSegs + 1) + j;
        const c = (i + 1) * (radSegs + 1) + (j + 1);
        const d = i * (radSegs + 1) + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  },

  // 新增：與上喙同源的微彎勺狀下喙（閉合時收納於上喙內側）
  createLowerBeakGeometry() {
    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0, 0.0, 0.0),
      new THREE.Vector3(0, -0.045, 0.07),
      new THREE.Vector3(0, -0.04, 0.14),
      new THREE.Vector3(0, -0.005, 0.165)
    );
    const segs = 14;
    const radSegs = 14;
    const positions = [];
    const indices = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const pt = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const right = new THREE.Vector3(-1, 0, 0);
      const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

      const taper = Math.pow(1 - t, 0.55);
      // 寬度略小於上喙，確保閉合時完美內縮不穿幫
      const rx = 0.095 * taper + 0.006;
      const ry = 0.072 * taper + 0.006;

      for (let j = 0; j <= radSegs; j++) {
        const ang = (j / radSegs) * Math.PI * 2;
        const cx = Math.cos(ang) * rx;
        // 上緣壓平，與上喙底部密合
        let cy = Math.sin(ang) * ry;
        if (cy > 0) cy *= 0.25;

        positions.push(
          pt.x + right.x * cx + normal.x * cy,
          pt.y + right.y * cx + normal.y * cy,
          pt.z + right.z * cx + normal.z * cy
        );
      }
    }

    for (let i = 0; i < segs; i++) {
      for (let j = 0; j < radSegs; j++) {
        const a = i * (radSegs + 1) + j;
        const b = (i + 1) * (radSegs + 1) + j;
        const c = (i + 1) * (radSegs + 1) + (j + 1);
        const d = i * (radSegs + 1) + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  },

  // 單片微彎導角羽毛（亦用於臉頰小絨毛尖與呆毛）
  createFeatherGeometry(length = 0.36, width = 0.11, depth = 0.022) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(width, length * 0.35, width * 0.55, length * 0.82);
    s.quadraticCurveTo(0, length * 1.05, -width * 0.55, length * 0.82);
    s.quadraticCurveTo(-width, length * 0.35, 0, 0);

    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.013,
      bevelSize: 0.011,
      bevelSegments: 3
    });
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const z = pos.getZ(i);
      pos.setZ(i, z - Math.pow(y / length, 2) * 0.032);
    }
    geo.computeVertexNormals();
    return geo;
  },

  // 圓角方形學士帽頂板
  createRoundedSquareGeometry(size = 0.72, radius = 0.08, thickness = 0.03) {
    const h = size / 2;
    const s = new THREE.Shape();
    s.moveTo(-h + radius, -h);
    s.lineTo(h - radius, -h);
    s.quadraticCurveTo(h, -h, h, -h + radius);
    s.lineTo(h, h - radius);
    s.quadraticCurveTo(h, h, h - radius, h);
    s.lineTo(-h + radius, h);
    s.quadraticCurveTo(-h, h, -h, h - radius);
    s.lineTo(-h, -h + radius);
    s.quadraticCurveTo(-h, -h, -h + radius, -h);

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.016,
      bevelSegments: 4
    });
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  },

  // 圓潤蝴蝶結翼片
  createBowWingGeometry() {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.05, 0.095, 0.18, 0.12, 0.19, 0.0);
    s.bezierCurveTo(0.18, -0.12, 0.05, -0.095, 0, 0);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 4
    });
    geo.center();
    return geo;
  },

  // 迷你星星（教鞭頂端裝飾）
  createStarGeometry(outerR = 0.068, innerR = 0.032, depth = 0.018) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2
    });
    geo.center();
    return geo;
  }
};
