import * as THREE from 'three';
import { GeometryFactory } from '../parrot/GeometryFactory.js';

export class StarParticles {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.starGeo = GeometryFactory.createStarGeometry(0.085, 0.04, 0.024);
    this.starColors = [0xfbbf24, 0xfde047, 0xf97316, 0x38bdf8, 0xf472b6];
  }

  burst(origin = new THREE.Vector3(0.88, 1.78, 0.32), count = 16) {
    for (let i = 0; i < count; i++) {
      const color = this.starColors[i % this.starColors.length];
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.35,
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(this.starGeo, mat);
      mesh.position.copy(origin);

      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const speed = 1.15 + Math.random() * 1.15;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        1.65 + Math.random() * 1.35,
        Math.sin(angle) * speed * 0.75
      );
      const rotVel = new THREE.Vector3(
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 9
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vel,
        rotVel,
        age: 0,
        life: 0.95 + Math.random() * 0.4
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 4.6 * dt; // 輕快重力
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;

      const t = p.age / p.life;
      const scale = t < 0.2 ? (t / 0.2) * 1.15 : Math.max(0.01, (1 - t) * 1.15);
      p.mesh.scale.setScalar(scale);
      p.mat.opacity = Math.max(0, 1 - Math.pow(t, 1.8));
    }
  }
}
