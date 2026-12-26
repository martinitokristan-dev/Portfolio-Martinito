// How the lizard lives. The page is its wall: scrolling moves the wall, and the lizard, holding on
// with its feet, runs back to where it wants to be. Distances are in lizard units; 1 unit = scale px.
import {
  AmbientLight, CanvasTexture, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, ShadowMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { BODY, BODY_GAP, buildLizard, LEG, TAIL, TAIL_GAP } from './lizardModel';
import { createTongue } from './lizardTongue';

const EYE_DISTANCE = 1500; // px from the viewer to the page
const TOP_SPEED = 1000; // px per second
const HIDE_AFTER = 26; // seconds of nothing happening
const HEAD_TURN = 1.25; // radians the neck allows each way
const NECK_GAP = 7;
const UP = Math.PI / 2;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const settle = (rate, dt) => 1 - Math.exp(-rate * dt);

// A dark studio with a few softboxes, for the copper to reflect.
const studio = (renderer) => {
  const room = new Scene();
  room.background = new Color('#2a1408');
  const box = (color, power, w, h, at) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  box('#ffd9ae', 9, 5, 3, [-4, 5, 6]);
  box('#ff9a4a', 5, 8, 2, [6, -1, 4]);
  box('#8fd0ff', 5, 2, 7, [-7, -2, 2]);
  box('#ffffff', 6, 1, 4, [2, 6, 5]);
  const pmrem = new PMREMGenerator(renderer);
  const { texture } = pmrem.fromScene(room, 0.03);
  pmrem.dispose();
  return texture;
};

const halo = () => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgb(255 138 31 / 0.34)');
  r.addColorStop(0.5, 'rgb(255 138 31 / 0.12)');
  r.addColorStop(1, 'rgb(255 138 31 / 0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};

export const bringToLife = ({ canvas, handle, bubble, calm, onSpot }) => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.environment = studio(renderer);
  const camera = new PerspectiveCamera(40, 1, 100, 4000);
  const world = new Group(); // scaled from lizard units to px
  scene.add(world);

  const model = buildLizard();
  const tongue = createTongue(model.flesh);
  world.add(model.root, tongue.group);

  scene.add(new AmbientLight('#ffb98a', 0.25));
  const sun = new DirectionalLight('#ffe2c2', 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0015;
  scene.add(sun, sun.target);
  // A pool of warm light on the page, with the lizard's shadow in it, shows that it is touching.
  const pool = new Mesh(new PlaneGeometry(330, 330), new MeshBasicMaterial({ map: halo(), transparent: true, depthWrite: false }));
  const ground = new Mesh(new PlaneGeometry(420, 420), new ShadowMaterial({ opacity: 0.55, depthWrite: false }));
  ground.receiveShadow = true;
  ground.position.z = 0.2;
  pool.renderOrder = -2;
  ground.renderOrder = -1;
  world.add(pool, ground);

  // ---- the window ----
  let view = {};
  const fit = () => {
    const small = window.innerWidth <= 860;
    const header = document.querySelector('.header').getBoundingClientRect().height;
    const gutter = document.querySelector('.header-name').getBoundingClientRect().left;
    const tabs = document.querySelector('.tabs');
    const menu = getComputedStyle(tabs).position === 'fixed' ? window.innerHeight - tabs.getBoundingClientRect().top : 0;
    const w = document.documentElement.clientWidth;
    const h = window.innerHeight;
    const scale = small ? 0.5 : clamp(gutter / 86, 0.62, 1.7);
    view = {
      small, header, gutter, w, h, scale,
      // Keeps its toes off the text, even if that means hanging half over the edge.
      lane: small ? 3 : Math.min(gutter / 2, gutter - 40 * scale),
      top: header + 62 * scale,
      bottom: h - menu - 62 * scale,
    };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = (Math.atan(h / 2 / EYE_DISTANCE) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    world.scale.setScalar(scale);
    handle.style.width = `${64 * scale}px`;
    handle.style.height = `${150 * scale}px`;
    const reach = 150 * scale;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 900 });
    sun.shadow.camera.updateProjectionMatrix();
  };
  fit();
  const wallY = (screenY) => -(screenY + window.scrollY) / view.scale;
  const screenY = (y) => -y * view.scale - window.scrollY;

  // ---- the body ----
  const pos = { x: 0, y: 0 };
  let heading = UP;
  let speed = 0;
  const spine = Array.from({ length: BODY + TAIL }, () => ({ x: 0, y: 0 }));
  const gap = (i) => (i < BODY ? BODY_GAP : TAIL_GAP);
  const feet = model.legs.map(({ side, front }) => ({
    side, front, x: 0, y: 0, z: 0, yaw: 0, from: null, t: 0, group: (side < 0) === front ? 0 : 1,
  }));
  const look = { yaw: 0, pitch: 0, jaw: 0, blink: 0 };
  let time = 0;
  let sway = 0;
  let headAngle = UP;

  const placeAt = (x, y, angle) => {
    pos.x = x;
    pos.y = y;
    heading = angle;
    spine.forEach((p, i) => {
      const back = i === 0 ? 0 : i < BODY ? i * BODY_GAP : (BODY - 1) * BODY_GAP + (i - BODY + 1) * TAIL_GAP;
      p.x = x - Math.cos(angle) * back;
      p.y = y - Math.sin(angle) * back;
    });
    feet.forEach((f) => {
      const h = homeOf(f);
      Object.assign(f, { x: h.x, y: h.y, z: 0, yaw: h.yaw, from: null });
    });
  };

  const axisAt = (i) => {
    const a = spine[Math.max(i - 1, 0)];
    const b = spine[Math.min(i + 1, spine.length - 1)];
    return Math.atan2(a.y - b.y, a.x - b.x);
  };
  const hipOf = (f) => {
    const i = f.front ? 1 : BODY - 2;
    const a = axisAt(i);
    return { x: spine[i].x + Math.sin(a) * f.side * 8, y: spine[i].y - Math.cos(a) * f.side * 8, a };
  };
  // Where a foot would like to stand.
  function homeOf(f) {
    const { x, y, a } = hipOf(f);
    const ahead = f.front ? 13 : -3;
    const out = 23 * f.side;
    return {
      x: x + Math.cos(a) * ahead + Math.sin(a) * out,
      y: y + Math.sin(a) * ahead - Math.cos(a) * out,
      yaw: a - f.side * (f.front ? 0.55 : 0.95),
    };
  }

  const walk = (dt) => {
    pos.x += Math.cos(heading) * speed * dt;
    pos.y += Math.sin(heading) * speed * dt;
    spine[0].x = pos.x;
    spine[0].y = pos.y;
    // Each joint is dragged by the one in front and bends only so far.
    let ahead = heading;
    const pace = clamp(speed / 300, 0, 1);
    for (let i = 1; i < spine.length; i++) {
      const p = spine[i];
      const q = spine[i - 1];
      let a = Math.atan2(q.y - p.y, q.x - p.x);
      const isTail = i >= BODY;
      let bend = clamp(wrap(a - ahead), isTail ? -0.42 : -0.24, isTail ? 0.42 : 0.24);
      if (isTail && !calm) {
        // At rest the tail tip curls up; at a run it whips from side to side.
        const n = (i - BODY) / TAIL;
        const curl = n > 0.45 ? 0.36 : 0.02 + Math.sin(time * 1.3 - i * 0.35) * 0.05;
        const whip = Math.sin(time * 21 - i * 0.55) * 0.13;
        bend += (curl * (1 - pace) + whip * pace - bend) * settle(2.2 + pace * 8, dt);
      }
      a = ahead + bend;
      p.x = q.x - Math.cos(a) * gap(i);
      p.y = q.y - Math.sin(a) * gap(i);
      ahead = a;
    }
    // Diagonal pairs take turns: one pair grips the page while the other reaches ahead.
    const stepTime = clamp(20 / Math.max(speed, 1), 0.05, 0.15);
    const lead = Math.min(13, speed * 0.05);
    feet.forEach((f) => {
      const home = homeOf(f);
      home.x += Math.cos(heading) * lead;
      home.y += Math.sin(heading) * lead;
      if (f.from) {
        f.t = Math.min(1, f.t + dt / stepTime);
        const e = f.t * f.t * (3 - 2 * f.t);
        f.x = f.from.x + (home.x - f.from.x) * e;
        f.y = f.from.y + (home.y - f.from.y) * e;
        f.z = Math.sin(f.t * Math.PI) * 7;
        f.yaw += wrap(home.yaw - f.yaw) * e;
        if (f.t === 1) Object.assign(f, { from: null, z: 0 });
      }
    });
    [0, 1].forEach((g) => {
      const pair = feet.filter((f) => f.group === g);
      const otherBusy = feet.some((f) => f.group !== g && f.from && f.t < 0.75);
      if (pair.some((f) => f.from)) return;
      const strain = Math.max(...pair.map((f) => {
        const h = homeOf(f);
        return Math.hypot(h.x - f.x, h.y - f.y);
      }));
      if (strain > (otherBusy ? 27 : speed > 40 ? 11 : 6)) {
        pair.forEach((f) => Object.assign(f, { from: { x: f.x, y: f.y }, t: 0 }));
        sway = g ? 1 : -1;
      }
    });
  };

  // ---- the mind ----
  const pointer = { x: view.w * 0.6, y: view.h * 0.5, moved: Infinity };
  let rest = Math.min(view.header + 175 * view.scale, view.bottom); // where on the screen it wants to be
  let running = false;
  let idle = 0;
  // First only its head comes over the top edge, beside the name, and looks around.
  let intro = calm ? null : 'in'; // 'in', 'look'
  let introFor = 0;
  const introScroll = window.scrollY;
  let hiding = null; // 'out', 'gone', 'peek'
  let hidingFor = 0;
  let shot = null; // { x, y, stage, t }
  let queued = null;
  let mood = '';
  let chatting = false;
  let talking = false;
  let nextBlink = 2;

  const steer = (tx, ty, dt, pace) => {
    const dx = tx - pos.x;
    const dy = ty - pos.y;
    const distance = Math.hypot(dx, dy);
    const off = wrap(Math.atan2(dy, dx) - heading);
    heading = wrap(heading + clamp(off, -11 * dt, 11 * dt));
    const wanted = clamp(distance * 4.5, 60, (TOP_SPEED / view.scale) * pace) * Math.max(0.12, Math.cos(off));
    speed += clamp(wanted - speed, -5200 * dt, 3000 * dt);
    return distance;
  };

  const brake = (dt) => {
    speed = Math.max(0, speed - 4200 * dt);
  };

  const think = (dt) => {
    const lane = view.lane / view.scale;
    if (intro && (queued || Math.abs(window.scrollY - introScroll) > 60)) intro = null;
    if (intro) {
      introFor += dt;
      if (intro === 'in') {
        // 50 units from chest to nose: the nose stops just inside the header.
        if (steer(lane, wallY(view.header - 10 - 50 * view.scale), dt, 0.16) < 3) [intro, introFor] = ['look', 0];
      } else {
        brake(dt);
        if (introFor > 3.6) intro = null;
      }
      return;
    }
    // Carried far off the screen by a jump: come back in over the nearest edge.
    const sy = screenY(pos.y);
    const margin = 190 * view.scale;
    if (!shot && sy < -margin) placeAt(lane, wallY(-margin), -UP);
    else if (!shot && sy > view.h + margin) placeAt(lane, wallY(view.h + margin), UP);

    if (!shot && queued) {
      shot = { ...queued, stage: 'brake', t: 0 };
      queued = null;
      hiding = null;
    }
    if (shot) {
      running = false;
      idle = 0;
      shot.t += dt;
      const off = wrap(Math.atan2(shot.y - pos.y, shot.x - pos.x) - heading);
      brake(dt);
      if (shot.stage === 'brake' && speed < 15) Object.assign(shot, { stage: 'aim', t: 0 });
      if (shot.stage === 'aim') {
        // Turn the body only as far as the neck cannot manage.
        const extra = off - clamp(off, -HEAD_TURN * 0.85, HEAD_TURN * 0.85);
        heading = wrap(heading + clamp(extra, -9 * dt, 9 * dt));
        const aimed = Math.abs(wrap(Math.atan2(shot.y - pos.y, shot.x - pos.x) - headAngle)) < 0.14;
        if ((aimed && shot.t > 0.12) || shot.t > 0.8) Object.assign(shot, { stage: 'fire', t: 0 });
      } else if (shot.stage === 'fire') {
        if (shot.t > 0.06 && !shot.thrown) {
          shot.thrown = true;
          tongue.shoot(mouth(), shot.x, shot.y);
        } else if (shot.thrown && !tongue.busy()) Object.assign(shot, { stage: 'swallow', t: 0 });
      } else if (shot.stage === 'swallow' && shot.t > 0.22) shot = null;
      return;
    }

    if (hiding) {
      hidingFor += dt;
      if (hiding === 'out') {
        if (steer(-150, pos.y, dt, 0.7) < 25) [hiding, hidingFor] = ['gone', 0];
      } else if (hiding === 'gone') {
        brake(dt);
        if (hidingFor > 2.4) [hiding, hidingFor] = ['peek', 0];
      } else if (pos.x < -14) steer(-6, pos.y, dt, 0.35);
      else {
        brake(dt);
        if (hidingFor > 3.6) hiding = null;
      }
      if (Math.abs(screenY(pos.y) - rest) > 160) hiding = null;
      return;
    }

    // Wander up or down to the cursor once the cursor has settled somewhere else.
    if (!chatting && time - pointer.moved > 0.7 && Math.abs(pointer.y - rest) > 230) rest = pointer.y;
    rest = clamp(rest, view.top, Math.max(view.top, view.bottom));
    const goal = wallY(rest);
    const far = Math.hypot(lane - pos.x, goal - pos.y);
    if (!running && far > 34) running = true;
    if (running) {
      idle = 0;
      // Head for a point ahead in the lane, so it runs along the edge and not across the text.
      const dy = goal - pos.y;
      const drift = lane - pos.x;
      const aimY = pos.y + clamp(dy, -60, 60);
      steer(pos.x + clamp(drift * 1.4, -45, 45), aimY, dt, clamp(Math.abs(dy) * 0.006, 0.1, 1));
      if (Math.abs(dy) < 9 && (Math.abs(drift) < 9 || Math.abs(dy) < 3)) running = false;
    } else {
      brake(dt);
      idle += dt;
      // Lie along the edge, leaning a little towards the cursor.
      const base = Math.sin(heading) >= 0 ? UP : -UP;
      const lean = clamp(wrap(Math.atan2(wallY(pointer.y) - pos.y, pointer.x / view.scale - pos.x) - base), -0.22, 0.22);
      heading = wrap(heading + clamp(wrap(base + lean - heading), -2.4 * dt, 2.4 * dt));
      if (chatting) idle = 0;
      if (idle > HIDE_AFTER) {
        idle = 0;
        [hiding, hidingFor] = ['out', 0];
      }
    }
  };

  // ---- posing the model ----
  const v1 = new Vector3();
  const v2 = new Vector3();
  const v3 = new Vector3();
  const yAxis = new Vector3(0, 1, 0);
  const q = new Quaternion();
  function mouth() {
    world.updateMatrixWorld(true);
    return world.worldToLocal(model.jawPivot.localToWorld(new Vector3(0, 27, 2)));
  }

  const bone = (mesh, from, to) => {
    mesh.position.copy(from);
    v3.subVectors(to, from).normalize();
    mesh.quaternion.setFromUnitVectors(yAxis, v3);
  };

  const pose = (dt) => {
    const pace = clamp(speed / 260, 0, 1);
    const breath = calm ? 0 : Math.sin(time * 2.6) * 0.018 * (1 - pace);
    model.sway = (model.sway ?? 0) + (sway * pace - (model.sway ?? 0)) * settle(16, dt);
    const shift = (i) => Math.sin(i * 0.75) * model.sway * 2.6;
    model.body.forEach((g, i) => {
      const a = axisAt(i);
      g.position.set(spine[i].x - Math.sin(a) * shift(i), spine[i].y + Math.cos(a) * shift(i), pace * 1.2);
      g.rotation.z = a - UP + Math.cos(i * 0.75) * model.sway * 0.12;
      g.scale.set(1 + breath, 1, 1 + breath * 2);
    });
    model.tail.forEach((g, i) => {
      const a = axisAt(BODY + i);
      g.position.set(spine[BODY + i].x, spine[BODY + i].y, 0);
      g.rotation.z = a - UP;
    });

    // Head: at the target while shooting, down the road while running, at the cursor otherwise.
    const tx = shot ? shot.x : pointer.x / view.scale;
    const ty = shot ? shot.y : wallY(pointer.y);
    const toTarget = wrap(Math.atan2(ty - pos.y, tx - pos.x) - heading);
    // Anything behind it is out of reach of the neck, so look ahead instead.
    const wantYaw = calm || (running && !shot) ? 0 : Math.abs(toTarget) > 2.5 && !shot ? 0 : clamp(toTarget, -HEAD_TURN, HEAD_TURN);
    const scan = Math.sin(introFor * 3) * 0.75;
    look.yaw += ((intro === 'look' ? scan : intro ? 0 : wantYaw) - look.yaw) * settle(shot ? 20 : 7, dt);
    const open = shot?.stage === 'fire' ? 1 : 0;
    const chew = shot?.stage === 'swallow' ? Math.abs(Math.sin(shot.t * 28)) * 0.35 : 0;
    const chat = talking ? 0.22 + Math.sin(time * 26) * 0.2 : 0;
    look.jaw += (Math.max(open, chew, chat) - look.jaw) * settle(34, dt);

    let x = pos.x;
    let y = pos.y;
    let a = heading;
    model.neck.forEach((g, i) => {
      a = heading + look.yaw * (0.3 + i * 0.32);
      x += Math.cos(a) * NECK_GAP;
      y += Math.sin(a) * NECK_GAP;
      g.position.set(x, y, 0.4);
      g.rotation.z = a - UP;
    });
    headAngle = heading + look.yaw;
    model.head.position.set(x + Math.cos(headAngle) * 6, y + Math.sin(headAngle) * 6, 0.6 + (calm ? 0 : Math.sin(time * 2.6) * 0.4));
    model.head.rotation.z = headAngle - UP;
    model.skullPivot.rotation.x = 0.04 + look.jaw * 0.5;
    model.jawPivot.rotation.x = -look.jaw * 0.1;

    // Eyes roll towards the target but always stay turned a little to the viewer.
    if (time > nextBlink) nextBlink = time + 2 + Math.random() * 3.5;
    look.blink = calm ? 0 : clamp(1.4 - Math.abs(nextBlink - time - 0.12) / 0.075, 0, 1);
    model.eyes.forEach(({ side, ball, lid }) => {
      const eyeTo = Math.atan2(ty - model.head.position.y, tx - model.head.position.x) - headAngle + UP;
      v1.set(Math.cos(eyeTo) * 0.75 + side * 0.4, Math.sin(eyeTo) * 0.75, 0.95).normalize();
      q.setFromUnitVectors(yAxis, v1);
      ball.quaternion.slerp(q, calm ? 1 : settle(14, dt));
      v2.set(-side * 0.8, -0.3, -0.75).lerp(v1.set(side * 0.55, 0.1, 0.9), look.blink).normalize();
      lid.quaternion.setFromUnitVectors(yAxis, v2);
      lid.scale.setScalar(look.blink > 0.05 ? 1 : 0.9);
    });

    // Legs: two bones that always meet the planted foot.
    model.legs.forEach((leg, i) => {
      const f = feet[i];
      const h = hipOf(f);
      const hip = v1.set(h.x, h.y, 8 + pace);
      const ankle = v2.set(f.x, f.y, 2.4 + f.z);
      const dx = ankle.x - hip.x;
      const dy = ankle.y - hip.y;
      const dz = ankle.z - hip.z;
      const d = clamp(Math.hypot(dx, dy, dz), 8, LEG.upper + LEG.lower - 0.2);
      const along = (d * d + LEG.upper ** 2 - LEG.lower ** 2) / (2 * d);
      const rise = Math.sqrt(Math.max(0, LEG.upper ** 2 - along * along));
      // Elbows point back, knees point forward, both raised off the page.
      const bendA = h.a + (leg.front ? Math.PI : 0);
      const px = Math.cos(bendA) * 0.8;
      const py = Math.sin(bendA) * 0.8;
      const inv = 1 / d;
      const dot = (px * dx + py * dy + 0.75 * dz) * inv * inv;
      const pole = new Vector3(px - dx * dot, py - dy * dot, 0.75 - dz * dot).normalize();
      const knee = new Vector3(hip.x + dx * inv * along, hip.y + dy * inv * along, hip.z + dz * inv * along).addScaledVector(pole, rise);
      bone(leg.upper, hip, knee);
      bone(leg.lower, knee, ankle);
      leg.foot.position.set(f.x, f.y, f.z);
      leg.foot.rotation.set(f.z * -0.05, 0, f.yaw - UP);
    });

    pool.position.set(spine[3].x, spine[3].y, 0);
    ground.position.set(spine[3].x, spine[3].y, 0.2);
    sun.target.position.set(spine[3].x * view.scale, spine[3].y * view.scale, 0);
    sun.position.copy(sun.target.position).add(v1.set(-170, 230, 420));
  };

  // ---- the loop ----
  let frame = 0;
  let last = performance.now();
  let hidden = '';
  let seenScroll = -1;
  let stopped = false;
  const tick = (stamp) => {
    frame = requestAnimationFrame(tick);
    // Lying still it only breathes and looks around: 30 frames a second are plenty.
    const still = speed < 1 && !shot && !queued && !running && window.scrollY === seenScroll;
    if (still && stamp - last < 31) return;
    seenScroll = window.scrollY;
    const dt = clamp((stamp - last) / 1000, 0.001, 0.04);
    last = stamp;
    time += dt;
    if (calm) placeAt(view.lane / view.scale, wallY(rest), UP);
    else {
      think(dt);
      walk(dt);
    }
    pose(dt);
    if (tongue.busy()) tongue.update(dt, mouth());

    camera.position.set(view.w / 2, -(window.scrollY + view.h / 2), EYE_DISTANCE);
    renderer.render(scene, camera);

    const sx = pos.x * view.scale;
    const sy = screenY(pos.y);
    handle.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%) rotate(${UP - heading}rad)`;
    if (bubble.current) {
      const box = bubble.current;
      // Grows upwards from its head, to stay off the text below.
      const y = clamp(sy + 40 - box.offsetHeight, view.header + 10, Math.max(view.header + 10, view.bottom + 50 - box.offsetHeight));
      box.style.transform = `translate(${view.small ? 36 : Math.max(view.gutter, sx + 46 * view.scale)}px, ${y}px)`;
    }
    const next = intro ? `intro-${intro}` : shot ? shot.stage : hiding ? `hide-${hiding}` : running ? 'run' : 'rest';
    if (next !== mood) {
      mood = next;
      handle.dataset.mood = next;
    }
    const away = hiding || intro === 'in' ? 'away' : 'here';
    if (away !== hidden) {
      hidden = away;
      onSpot(away === 'here');
    }
  };

  const reachFor = (x, y) => {
    if (calm) return;
    queued = { x: x / view.scale, y: wallY(y) };
  };
  const onMove = (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.moved = time;
  };
  const onClick = (e) => {
    if (e.detail === 0 || e.target.closest?.('.lizard-handle, .lizard-bubble, input, textarea, dialog')) return;
    onMove(e);
    reachFor(e.clientX, e.clientY);
  };
  const onResize = () => {
    const old = view.scale;
    fit();
    placeAt(view.lane / view.scale, (pos.y * old) / view.scale, heading);
    rest = clamp(rest, view.top, Math.max(view.top, view.bottom));
  };

  placeAt(view.lane / view.scale, wallY(calm ? rest : -62 * view.scale), -UP);
  pose(0.02);
  // Prepare the shaders in the background so the page never freezes.
  tongue.group.visible = true;
  renderer.compileAsync(scene, camera).then(() => {
    tongue.group.visible = tongue.busy();
    if (stopped) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  });
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('click', onClick);
  window.addEventListener('resize', onResize);

  return {
    setChatting: (on) => {
      chatting = on;
    },
    setTalking: (on) => {
      talking = on;
    },
    // A lick straight across the page, for the chat.
    lick: () => reachFor(Math.min(view.w * 0.8, view.lane + 620), screenY(pos.y) + 150),
    stop: () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      scene.environment.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      renderer.dispose();
    },
  };
};
