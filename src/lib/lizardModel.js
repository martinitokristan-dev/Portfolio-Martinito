// A robot gecko built from code: no model file and no pictures.
// Every part is modelled facing +Y with its back towards +Z, lying on the page (z = 0).
import {
  BufferGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SphereGeometry,
  SRGBColorSpace, TorusGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const BODY = 7; // trunk plates
export const TAIL = 17;
export const BODY_GAP = 9.5;
export const TAIL_GAP = 6.4;
export const LEG = { upper: 19, lower: 21 };

const pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;

// Skins a tube over cross-sections: [y, half width, bottom z, top z].
const loft = (sections, sides = 20, square = 0.8) => {
  const position = [];
  const uv = [];
  const index = [];
  sections.forEach(([y, w, bottom, top], row) => {
    const mid = (bottom + top) / 2;
    const half = (top - bottom) / 2;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
      position.push(w * pow(Math.cos(a), square), y, mid + half * pow(Math.sin(a), square));
      uv.push(i / sides, row / (sections.length - 1));
    }
  });
  const ring = sides + 1;
  for (let r = 0; r < sections.length - 1; r++) {
    for (let i = 0; i < sides; i++) {
      const a = r * ring + i;
      index.push(a, a + ring, a + 1, a + 1, a + ring, a + ring + 1);
    }
  }
  [0, sections.length - 1].forEach((r) => {
    const [y, , bottom, top] = sections[r];
    const centre = position.length / 3;
    position.push(0, y, (bottom + top) / 2);
    uv.push(0.5, r ? 1 : 0);
    for (let i = 0; i < sides; i++) {
      const a = r * ring + i;
      if (r) index.push(centre, a + 1, a);
      else index.push(centre, a, a + 1);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};

const texture = (size, paint) => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  paint(canvas.getContext('2d'), size);
  return new CanvasTexture(canvas);
};

// Panel seams and fine scratches, so the copper does not look like plastic.
const wear = () => {
  const t = texture(256, (c, s) => {
    c.fillStyle = '#b4b4b4';
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      c.strokeStyle = `rgb(${Math.random() > 0.5 ? '255 255 255' : '60 60 60'} / 0.12)`;
      const x = Math.random() * s;
      const y = Math.random() * s;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.random() * 6 - 3, y + Math.random() * 26);
      c.stroke();
    }
    c.fillStyle = '#1c1c1c';
    for (let i = 0; i < 8; i++) c.fillRect((i * s) / 8 + 14, 0, 5, s);
  });
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  return t;
};

const iris = () => {
  const t = texture(256, (c, s) => {
    const m = s / 2;
    const g = c.createRadialGradient(m, m, 6, m, m, m);
    g.addColorStop(0, '#f2fbff');
    g.addColorStop(0.45, '#7cc9f2');
    g.addColorStop(0.8, '#1f6796');
    g.addColorStop(1, '#0b1c28');
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
    c.strokeStyle = 'rgb(8 40 66 / 0.55)';
    c.lineWidth = 3;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      c.beginPath();
      c.moveTo(m + Math.cos(a) * 34, m + Math.sin(a) * 34);
      c.lineTo(m + Math.cos(a) * 118, m + Math.sin(a) * 118);
      c.stroke();
    }
    c.fillStyle = '#080301';
    c.beginPath();
    c.ellipse(m, m, 24, 84, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(m - 34, m - 40, 13, 0, Math.PI * 2);
    c.fill();
  });
  t.colorSpace = SRGBColorSpace;
  return t;
};

export const buildLizard = () => {
  const bump = wear();
  // All metal is one material; the tone is painted on the corners, so each part is a single draw.
  const metal = new MeshStandardMaterial({
    vertexColors: true, metalness: 1, roughness: 0.33, bumpMap: bump, bumpScale: 1.6,
  });
  const copper = new Color('#b9622a');
  const dark = new Color('#2c1408');
  const bright = new Color('#e9a469');
  const throat = new Color('#7a1626');
  const glow = new MeshBasicMaterial({ color: new Color('#8fdcff') });
  const flesh = new MeshStandardMaterial({ color: '#e2455a', roughness: 0.2, metalness: 0, emissive: '#5a0c18' });

  // Collects pieces and welds those of one material together, to keep drawing cheap.
  const kit = () => {
    const bins = new Map();
    const add = (tone, geometry, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) => {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
      const material = tone.isColor ? metal : tone;
      if (tone.isColor) {
        const paint = Array.from({ length: g.attributes.position.count }, () => tone.toArray()).flat();
        g.setAttribute('color', new Float32BufferAttribute(paint, 3));
      }
      bins.set(material, [...(bins.get(material) ?? []), g]);
    };
    const done = () => {
      const group = new Group();
      bins.forEach((list, material) => {
        const mesh = new Mesh(mergeGeometries(list), material);
        mesh.castShadow = material !== glow;
        mesh.receiveShadow = material !== glow;
        mesh.frustumCulled = false;
        group.add(mesh);
      });
      return group;
    };
    return { add, done };
  };

  const root = new Group();

  // Trunk: overlapping plates with two rows of lights and a crest of spikes.
  const widths = [8.6, 10.6, 11.6, 12, 11.6, 10.2, 8.4];
  const tops = [13, 14.5, 15.5, 16, 15.3, 14, 12.4];
  const body = widths.map((w, i) => {
    const top = tops[i];
    const k = kit();
    k.add(dark, loft([[-7, w * 0.84, 2.5, top - 2.2], [7, w * 0.84, 2.5, top - 2.2]]));
    k.add(copper, loft([
      [-6.4, w * 1.04, 2, top + 0.6], [-5.4, w * 1.07, 2, top + 0.9], [0, w, 2.2, top], [4.2, w * 0.93, 2.6, top - 0.9],
      [4.6, w * 0.88, 3, top - 1.6],
    ]));
    [-1, 1].forEach((side) => {
      k.add(glow, new CylinderGeometry(1.35, 1.6, 1, 6), [side * w * 0.44, -0.6, top - 0.5], [Math.PI / 2, side * 0.32, 0]);
      k.add(bright, new CylinderGeometry(0.8, 0.8, 0.8, 8), [side * w * 0.82, -3, top * 0.7], [Math.PI / 2, side * 0.9, 0]);
    });
    k.add(bright, new ConeGeometry(1.7, 9.5 - Math.abs(i - 3) * 0.8, 5), [0, -3.4, top + 2.4], [-0.95 + Math.PI, 0, 0]);
    const g = k.done();
    root.add(g);
    return g;
  });

  const tail = Array.from({ length: TAIL }, (_, i) => {
    const r = 6.6 * (1 - i / TAIL) ** 0.85 + 1;
    const k = kit();
    k.add(dark, loft([[-4.4, r * 0.7, 1.6, 1.6 + r * 1.35], [4.4, r * 0.78, 1.6, 1.6 + r * 1.35]], 12));
    k.add(copper, loft([[-3, r * 1.03, 1, 1.4 + r * 1.75], [-2, r * 1.06, 1, 1.5 + r * 1.8], [2.4, r * 0.92, 1.2, 1 + r * 1.6]], 14));
    if (i < 9) k.add(bright, new ConeGeometry(1.2, 6 - i * 0.4, 4), [0, -2, 2.4 + r * 1.8], [-0.95 + Math.PI, 0, 0]);
    if (i % 2 === 0 && i < 13) k.add(glow, new SphereGeometry(Math.max(0.5, 1 - i * 0.04), 8, 6), [0, 1.6, 1 + r * 1.6]);
    const g = k.done();
    root.add(g);
    return g;
  });

  const neck = [0, 1].map((i) => {
    const w = 8.2 - i * 0.5;
    const k = kit();
    k.add(dark, loft([[-6, w * 0.8, 2.6, 10.5], [6, w * 0.8, 2.6, 10.5]]));
    k.add(copper, loft([[-4, w, 2.4, 12], [-3, w * 1.03, 2.4, 12.3], [2.6, w * 0.92, 2.8, 11.3]]));
    k.add(glow, new CylinderGeometry(1, 1.2, 0.8, 6), [0, -0.4, 12.1], [Math.PI / 2, 0, 0]);
    const g = k.done();
    root.add(g);
    return g;
  });

  // Head: the origin is the joint with the neck.
  const head = new Group();
  const skullPivot = new Group();
  const jawPivot = new Group();
  skullPivot.position.set(0, 2, 6);
  jawPivot.position.set(0, 2, 5);
  {
    const k = kit();
    k.add(copper, loft([
      [-6, 6.6, 0, 6.5], [-2, 9.8, -0.6, 8.2], [4, 11.4, -0.8, 9], [10, 10.4, -0.8, 8.2], [16, 7.8, -0.8, 6],
      [22, 6, -0.8, 4.4], [27, 4.6, -0.8, 3.4], [29.4, 2.6, -0.4, 2.2],
    ], 28));
    // Armour ridge down the snout.
    [[1, 5, 8.7], [6.4, 4.4, 8.4], [11.4, 3.6, 7.4], [16, 2.9, 5.7], [20.4, 2.3, 4.6]].forEach(([y, w, z]) => {
      k.add(bright, loft([[y - 2.2, w, z - 1.4, z + 0.7], [y + 2, w * 0.84, z - 1.8, z + 0.2]], 10));
    });
    [-1, 1].forEach((side) => {
      k.add(dark, new TorusGeometry(1.15, 0.55, 8, 14), [side * 2.9, 25.6, 2.9], [0.2, side * 0.6, 0]);
      k.add(bright, new CylinderGeometry(0.8, 0.8, 0.8, 8), [side * 5.3, 19.5, 3.6], [Math.PI / 2, side * 0.7, 0]);
      k.add(dark, new CylinderGeometry(2.5, 2.7, 1.2, 16), [side * 8.6, -2.2, 5], [Math.PI / 2, side * 0.95, 0]);
      k.add(glow, new CylinderGeometry(1.4, 1.4, 1.5, 12), [side * 8.8, -2.2, 5.2], [Math.PI / 2, side * 0.95, 0]);
      k.add(dark, new CylinderGeometry(6.2, 6.6, 3, 24), [side * 7.7, 7, 6.6], [Math.PI / 2, side * 0.72, 0]);
      for (let i = 0; i < 7; i++) {
        const y = 12 + i * 2.35;
        k.add(bright, new ConeGeometry(0.65, 2.7, 5), [side * (9.6 - i * 0.83), y, -1.6], [-Math.PI / 2, side * 0.5, 0]);
      }
    });
    k.add(throat, loft([[-2, 8, -1.3, -0.7], [10, 8.6, -1.3, -0.7], [27, 3.6, -1.3, -0.7]], 12));
    skullPivot.add(k.done());
  }
  {
    const k = kit();
    k.add(copper, loft([
      [-5, 7, -3.4, 0], [4, 10.6, -3.6, 0.2], [14, 8.8, -3.4, 0.2], [24, 5.8, -3, 0.2], [30, 3.8, -2.6, 0.2], [32.4, 1.8, -1.8, 0],
    ], 22));
    k.add(throat, loft([[-2, 8, 0, 0.5], [14, 7.6, 0, 0.5], [29, 3, 0, 0.5]], 12));
    jawPivot.add(k.done());
  }
  const eyeMap = iris();
  const lidMetal = new MeshStandardMaterial({ color: copper, metalness: 1, roughness: 0.33 });
  const eyes = [-1, 1].map((side) => {
    const socket = new Group();
    socket.position.set(side * 8.4, 7, 7.6);
    const k = kit();
    k.add(dark, new SphereGeometry(5.1, 24, 16));
    // The segmented ring round the eye.
    const ring = kit();
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      ring.add(copper, new CapsuleGeometry(1.25, 1.9, 4, 10), [Math.cos(a) * 5.7, Math.sin(a) * 5.7, 0], [0, 0, a]);
    }
    const ringGroup = ring.done();
    ringGroup.rotation.y = side * 0.72;
    ringGroup.position.set(side * 0.7, 0, 0.8);
    // The iris is a cap of the eyeball, mapped flat so the slit stays a slit.
    const cap = new SphereGeometry(5.35, 28, 14, 0, Math.PI * 2, 0, 0.92);
    const p = cap.attributes.position;
    const uv = cap.attributes.uv;
    const reach = 5.35 * Math.sin(0.92) * 2;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / reach, 0.5 - p.getZ(i) / reach);
    const ball = new Mesh(cap, new MeshStandardMaterial({
      map: eyeMap, emissiveMap: eyeMap, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.12,
    }));
    const lid = new Mesh(new SphereGeometry(5.6, 22, 10, 0, Math.PI * 2, 0, 1.45), lidMetal);
    socket.add(k.done(), ball, ringGroup, lid);
    skullPivot.add(socket);
    return { side, ball, lid };
  });
  head.add(skullPivot, jawPivot);
  root.add(head);

  const limb = (length, thick) => {
    const k = kit();
    k.add(dark, new SphereGeometry(thick * 1.12, 16, 12));
    k.add(dark, new CylinderGeometry(thick * 0.5, thick * 0.6, length, 10), [0, length / 2, 0]);
    k.add(copper, new CylinderGeometry(thick * 0.78, thick * 1.02, length * 0.62, 14), [0, length * 0.46, 0]);
    k.add(bright, new CylinderGeometry(thick * 0.86, thick * 0.86, 1, 14), [0, length * 0.72, 0]);
    k.add(bright, new CylinderGeometry(0.55, 0.55, length * 0.7, 6), [0, length * 0.46, thick * 1.05]);
    const g = k.done();
    root.add(g);
    return g;
  };

  const foot = () => {
    const k = kit();
    k.add(bright, new SphereGeometry(2.7, 16, 12), [0, 0, 1.6]);
    k.add(copper, new CylinderGeometry(3.1, 3.7, 1.8, 14), [0, 1.2, 0.9], [Math.PI / 2, 0, 0]);
    [-1.15, -0.56, 0, 0.56, 1.15].forEach((a, i) => {
      const len = [6.2, 7.8, 8.6, 7.8, 6.2][i];
      const at = (d, z) => [Math.sin(a) * d, 1 + Math.cos(a) * d, z];
      k.add(copper, new CylinderGeometry(0.85, 1.15, len * 0.7, 8), at(2.4 + len * 0.35, 1.1), [0, 0, -a]);
      k.add(bright, new SphereGeometry(1.35, 10, 8), at(2.4 + len * 0.72, 1.2));
      // Sticky pad, then the claw.
      k.add(dark, new CylinderGeometry(1.9, 2.1, 0.5, 12), at(2.4 + len * 0.72, 0.3), [Math.PI / 2, 0, 0]);
      k.add(bright, new ConeGeometry(0.85, 4, 7), at(4.2 + len * 0.86, 0.9), [0, 0, -a]);
    });
    const g = k.done();
    root.add(g);
    return g;
  };

  // front left, front right, hind left, hind right
  const legs = [[-1, true], [1, true], [-1, false], [1, false]].map(([side, front]) => ({
    side,
    front,
    upper: limb(LEG.upper, front ? 3.5 : 4),
    lower: limb(LEG.lower, front ? 2.8 : 3.1),
    foot: foot(),
  }));

  return { root, body, tail, neck, head, skullPivot, jawPivot, eyes, legs, flesh, glow };
};
