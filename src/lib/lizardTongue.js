// The tongue: a wet rope with weight, thrown at a point, stuck to it, then reeled in.
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry, SphereGeometry, Vector3 } from 'three';

const NODES = 26;
const SIDES = 10;
const HOLD = 0.12;

export const createTongue = (material) => {
  const now = Array.from({ length: NODES }, () => new Vector3());
  const before = Array.from({ length: NODES }, () => new Vector3());
  const positions = new Float32Array(NODES * SIDES * 3);
  const normals = new Float32Array(NODES * SIDES * 3);
  const index = [];
  for (let r = 0; r < NODES - 1; r++) {
    for (let i = 0; i < SIDES; i++) {
      const a = r * SIDES + i;
      const b = r * SIDES + ((i + 1) % SIDES);
      index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setIndex(index);
  const rope = new Mesh(geometry, material);
  const bulb = new Mesh(new SphereGeometry(1, 20, 14), material);
  const splat = new Mesh(new RingGeometry(0.8, 1, 32), new MeshBasicMaterial({ color: '#8fdcff', transparent: true }));
  rope.frustumCulled = false;
  rope.castShadow = true;
  bulb.castShadow = true;
  const group = new Group();
  group.add(rope, bulb, splat);
  group.visible = false;

  const target = new Vector3();
  const tip = new Vector3();
  const dir = new Vector3();
  const side = new Vector3();
  const up = new Vector3();
  const step = new Vector3();
  let phase = 'in';
  let t = 0;
  let reach = 0;
  let speed = 0;

  const shoot = (mouth, x, y) => {
    target.set(x, y, 3);
    now.forEach((n, i) => {
      n.copy(mouth);
      before[i].copy(mouth);
    });
    phase = 'out';
    t = 0;
    reach = 0;
    group.visible = true;
  };

  const skin = (stretch) => {
    for (let r = 0; r < NODES; r++) {
      const a = now[Math.max(r - 1, 0)];
      const b = now[Math.min(r + 1, NODES - 1)];
      dir.subVectors(b, a);
      if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0);
      dir.normalize();
      side.set(-dir.y, dir.x, 0).normalize();
      up.crossVectors(dir, side);
      const f = r / (NODES - 1);
      // Thick at the root, thin where it stretches, swelling into the sticky end.
      const radius = (3.4 - 1.7 * Math.sin(Math.min(f * 1.25, 1) * Math.PI * 0.5) + 1.7 * f ** 7) * stretch;
      for (let i = 0; i < SIDES; i++) {
        const angle = (i / SIDES) * Math.PI * 2;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const o = (r * SIDES + i) * 3;
        for (let k = 0; k < 3; k++) {
          const n = side.getComponent(k) * c + up.getComponent(k) * s;
          normals[o + k] = n;
          positions[o + k] = now[r].getComponent(k) + n * radius;
        }
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
  };

  // Returns false once it is back in the mouth.
  const update = (dt, mouth) => {
    if (phase === 'in') return false;
    t += dt;
    const distance = mouth.distanceTo(target);
    if (phase === 'out') {
      reach = Math.min(1, reach + (dt * (2600 + distance * 4)) / Math.max(distance, 1));
      if (reach === 1) {
        phase = 'stuck';
        t = 0;
      }
    } else if (phase === 'stuck' && t > HOLD) {
      phase = 'back';
      t = 0;
      speed = 0;
    } else if (phase === 'back') {
      speed += dt * 60;
      reach -= dt * (1.5 + speed);
      if (reach <= 0.02) {
        phase = 'in';
        group.visible = false;
        return false;
      }
    }
    tip.lerpVectors(mouth, target, reach);
    if (phase === 'back') tip.z += Math.sin(reach * Math.PI) * 16;

    // Verlet rope: gravity, momentum, then pull the links back to length.
    const slack = { out: 1, stuck: 1.004, back: 1.04 }[phase];
    const link = (mouth.distanceTo(tip) * slack) / (NODES - 1);
    const stiffness = 1 - Math.exp(-dt * { out: 120, stuck: 60, back: 60 }[phase]);
    for (let i = 1; i < NODES - 1; i++) {
      step.subVectors(now[i], before[i]).multiplyScalar(0.9);
      before[i].copy(now[i]);
      now[i].add(step);
      now[i].y -= 900 * dt * dt;
      // It is muscle, not string: it keeps pulling itself straight.
      now[i].lerp(step.lerpVectors(mouth, tip, i / (NODES - 1)), stiffness);
    }
    for (let pass = 0; pass < 14; pass++) {
      now[0].copy(mouth);
      now[NODES - 1].copy(tip);
      for (let i = 0; i < NODES - 1; i++) {
        step.subVectors(now[i + 1], now[i]);
        const length = step.length() || 1;
        step.multiplyScalar(((length - link) / length) * 0.5);
        if (i > 0) now[i].add(step);
        if (i < NODES - 2) now[i + 1].sub(step);
      }
    }
    for (let i = 0; i < NODES; i++) now[i].z = Math.max(now[i].z, 2);
    skin(Math.max(0.72, 1.12 - distance * reach * 0.0005));

    const squash = phase === 'stuck' ? 1 + Math.sin(Math.min(t / HOLD, 1) * Math.PI) * 0.55 : 1;
    bulb.position.copy(tip);
    bulb.scale.set(4.6 * squash, 4.6 * squash, 4 / squash);
    splat.visible = phase !== 'out';
    splat.position.set(target.x, target.y, 1);
    const ring = phase === 'stuck' ? t : HOLD + t;
    splat.scale.setScalar(5 + ring * 90);
    splat.material.opacity = Math.max(0, 0.9 - ring * 3.4);
    return true;
  };

  return { group, shoot, update, busy: () => phase !== 'in' };
};
