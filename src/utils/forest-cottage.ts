import {
  Group,
  MathUtils,
  LoadingManager,
  Vector3,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import tinyForest from "../assets/portfolio/tiny-forest.webp?url";
import { PI, type Atelier } from "./forest-model";
import type { Gesture } from "./forest-player";

const cream = "#fffcf4",
  chestnut = "#723b30",
  oak = "#d8b996",
  jam = "#ba4040",
  leaf = "#427764",
  brass = "#edb454";
type Batch = ReturnType<Atelier["batch"]>;

export function furnishCottage(room: Batch, profile: Batch) {
  const { put, box, rod, block } = room;
  // Matte wallpaper, flush baseboards and a recessed ceiling light.
  const white = "#fffefb",
    trim = "#eceae5",
    metal = "#a5a7a8";
  box(white, 0, 3.804, -4, 7.62, 0.085, 7.76);
  box(trim, 0, 3.735, -3.81, 2.38, 0.082, 1.29);
  put("light", "#fffdf4", [0, 3.683, -3.81], [2.32, 0.024, 1.23]);
  for (const s of [-1, 1]) {
    box(white, 3.73 * s, 1.93, -4, 0.09, 3.78, 7.73);
    box(trim, 3.666 * s, 0.144, -4, 0.055, 0.18, 7.71);
    box(white, 2.53 * s, 1.93, -0.25, 2.32, 3.78, 0.105);
    box(trim, 1.32 * s, 1.75, -0.29, 0.135, 3.48, 0.1);
    box(white, 2.89 * s, 1.91, -7.78, 1.84, 3.77, 0.12);
    box(trim, 2.89 * s, 0.14, -7.67, 1.84, 0.16, 0.08);
    // Sliding glass panels with a slim central overlap and full-height curtains.
    box(trim, s * 1.99, 2, -7.76, 0.13, 3.33, 0.29);
    box(metal, 0.031 * s, 1.97, -7.76, 0.036, 2.86, 0.09);
    box(white, 0.024 * s, 1.97, -7.69, 0.044, 2.86, 0.084);
    for (let i = 0; i < 6; i++) {
      const x = s * (1.47 + i * 0.106);
      const tint = i % 2 ? "#f1ede4" : "#fffdf6";
      put(
        "rod",
        tint,
        [x, 1.97, -7.45 + 0.054 * (i % 2)],
        [0.176, 3.59, 0.148],
      );
    }
    box(trim, 3.59 * s, 3.68, -4, 0.21, 0.15, 7.4);
    put("light", "#fff3d1", [3.58 * s, 3.592, -4], [0.1, 0.015, 7.31]);
  }
  box(white, 0, 3.63, -0.245, 2.81, 0.37, 0.11);
  box(trim, 0, 3.415, -0.286, 2.79, 0.12, 0.12);
  for (const y of [0.275, 3.58]) box(white, 0, y, -7.81, 4.06, 0.45, 0.25);
  for (const y of [0.52, 3.38]) box(trim, 0, y, -7.7, 4.1, 0.095, 0.25);
  box(white, 0, 3.65, -7.36, 4.49, 0.18, 0.39);
  // Compact split air conditioner and a framed landscape above the bed.
  box("#e7e6e1", -2.84, 3.18, -7.51, 1.55, 0.55, 0.39);
  box(white, -2.84, 3.21, -7.3, 1.52, 0.424, 0.084);
  box("#756f6a", -2.84, 2.977, -7.307, 1.31, 0.046, 0.071);
  put("ember", "#6abca7", [-2.25, 3.13, -7.245], [0.042, 0.034, 0.024]);
  box(oak, -3.632, 2.25, -3.91, 0.092, 1.56, 1.17);
  box(white, -3.567, 2.25, -3.91, 0.044, 1.48, 1.09);
  box("#c2dce6", -3.537, 2.25, -3.91, 0.02, 1.24, 0.86);
  put("orb", "#ffbc75", [-3.516, 2.56, -3.8], [0.025, 0.29, 0.29]);
  put("orb", "#86a89b", [-3.51, 2.03, -4.045], [0.024, 0.63, 0.596]);
  put("orb", "#597785", [-3.49, 1.92, -3.817], [0.024, 0.56, 0.66]);
  box("#d4e7e8", -3.465, 1.78, -3.91, 0.014, 0.32, 0.86);
  // Low-pile neutral rug with a woven edge.
  put("rod", "#ded6c9", [0, 0.072, -3.47], [4.65, 0.039, 4.65]);
  for (const d of [4.52, 4.37])
    put("ring", "#f7f3eb", [0, 0.094, -3.47], [d, d, 0.25], [PI / 2, 0, 0]);
  // Computer and keyboard on the left.
  const ink = "#30343c";
  box(ink, -2.35, 1.15, -6.74, 0.73, 0.08, 0.38);
  box(ink, -2.35, 1.38, -6.82, 0.14, 0.54, 0.12);
  box(ink, -2.35, 1.96, -6.82, 1.77, 1.13, 0.15);
  box("#48505c", -3.41, 1.68, -6.52, 0.45, 1.17, 0.83);
  for (const y of [1.42, 1.9]) {
    put("ring", "#99ded5", [-3.41, y, -6.09], [0.34, 0.34, 1]);
    put("ember", "#8ce5da", [-3.41, y, -6.08], [0.105, 0.105, 0.04]);
  }
  box(ink, -2.31, 1.14, -6.06, 1.15, 0.08, 0.38);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 3; j++)
      box(
        i % 6 ? cream : leaf,
        -2.82 + 0.091 * i,
        1.19,
        -6.18 + 0.104 * j,
        0.08,
        0.045,
        0.086,
      );
  put("orb", cream, [-1.52, 1.17, -6.09], [0.18, 0.16, 0.3]);

  // Flush white kitchen cabinets, narrow backsplash and task light.
  box("#b5afa7", 2.49, 0.56, -6.49, 2.21, 0.94, 1.19);
  for (const x of [1.97, 3.01]) {
    box("#f2f0eb", x, 0.57, -5.88, 1.02, 0.836, 0.065);
    box(white, x, 2.945, -7.42, 1.02, 1.07, 0.59);
    box(trim, x, 2.96, -7.095, 1.003, 1.07, 0.057);
  }
  box(oak, 2.49, 2.374, -7.36, 2.06, 0.061, 0.7);
  put("light", "#fff9d9", [2.49, 2.327, -7.24], [1.96, 0.039, 0.13]);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      box(
        "#e1e4df",
        1.74 + 0.522 * i,
        1.351 + j * 0.366,
        -7.12,
        0.51,
        0.358,
        0.069,
      );
  box("#cccbc6", 2.49, 1.08, -6.55, 2.36, 0.09, 1.48);
  // Two serving plates, angled toward the entry for the grill marks and claws.
  for (const x of [2.04, 3.12]) {
    put("rod", cream, [x, 1.15, -6.19], [1.08, 0.1, 0.99]);
    put("ring", brass, [x, 1.205, -6.19], [1.02, 0.94, 0.56], [PI / 2, 0, 0]);
  }
  put("orb", "#642e25", [2, 1.32, -6.13], [0.9, 0.31, 0.7], [0, -0.29, 0]);
  put("orb", "#a55033", [2, 1.39, -6.13], [0.83, 0.24, 0.68], [0, -0.29, 0]);
  for (let i = -2; i <= 2; i++) {
    const y = 1.505 - i * i * 0.011;
    box(
      "#572721",
      2 + 0.126 * i,
      y,
      -6.13,
      0.04,
      0.025,
      0.51 - 0.04 * i * i,
      0.48,
    );
  }
  box("#ffe086", 1.91, 1.544, -6.14, 0.19, 0.067, 0.16, 0.28);
  for (let i = 0; i < 3; i++)
    put(
      "orb",
      jam,
      [2.26 + 0.105 * i, 1.28, -6.43 + i * 0.1],
      [0.15, 0.16, 0.16],
    );
  const red = "#da3820",
    orange = "#ff7131";
  put("orb", orange, [3.12, 1.42, -6.21], [0.61, 0.33, 0.46]);
  put("orb", red, [3.12, 1.47, -6.2], [0.57, 0.27, 0.4]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = -6.53 + 0.164 * i;
      const x = 3.12 + s * (0.48 + 0.048 * Math.sin(i));
      rod(
        orange,
        [3.12 + 0.19 * s, 1.37, -6.32 + 0.093 * i],
        [x, 1.49, z],
        0.047,
      );
      rod(red, [x, 1.49, z], [x + s * 0.1, 1.27, z + 0.07], 0.041);
      rod(
        orange,
        [x + s * 0.1, 1.27, z + 0.07],
        [x + s * 0.07, 1.21, z + 0.145],
        0.022,
      );
    }
    put("orb", ink, [3.12 + 0.108 * s, 1.506, -6.001], [0.052, 0.066, 0.041]);
    const claw = 3.12 + 0.34 * s;
    rod(orange, [3.12 + 0.21 * s, 1.37, -6.08], [claw, 1.49, -5.88], 0.051);
    put("orb", red, [claw, 1.53, -5.88], [0.21, 0.21, 0.16]);
    for (const j of [-1, 1])
      put(
        "orb",
        orange,
        [claw + 0.062 * j, 1.645, -5.87],
        [0.088, 0.193, 0.095],
        [0, 0, -0.34 * j],
      );
  }

  // Wooden single bed, folded gingham duvet and pillow.
  block(-3.08, -3.28, 1.46, 3.04, 1.02);
  box(oak, -3.08, 0.32, -3.28, 1.46, 0.4, 3.04);
  box(oak, -3.08, 0.64, -4.77, 1.51, 1.16, 0.14);
  box(cream, -3.08, 0.59, -3.27, 1.44, 0.24, 2.91);
  put("orb", "#fff5e6", [-3.08, 0.825, -4.33], [1.36, 0.36, 0.74], [0.1, 0, 0]);
  const checks = ["#ffefcf", "#ead2b2", "#d0ac87"];
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 10; j++) {
      const c = checks[(i % 2) + (j % 2)];
      const x = -3.08 + (i - 2.5) * 0.25,
        z = -4.06 + (j + 0.5) * 0.24;
      box(c, x, 0.734, z, 0.251, 0.132, 0.241);
      if (i === 5) box(c, x + 0.115, 0.598, z, 0.031, 0.34, 0.241);
      if (j === 9) box(c, x, 0.596, z + 0.11, 0.251, 0.354, 0.033);
    }
  }
  box("#fde8c5", -3.08, 0.81, -3.96, 1.53, 0.128, 0.25);
  box(oak, -3.08, 0.379, -1.624, 1.53, 0.33, 0.096);

  // A compact stretch mat, dumbbells and a timber-framed standing mirror.
  block(3.54, -3.56, 0.51, 1.65, 2.68);
  box("#758ba4", 2.94, 0.114, -3.5, 1.15, 0.042, 2.21);
  for (const z of [-4.46, -2.54])
    box("#dde3dc", 2.94, 0.14, z, 1.11, 0.01, 0.03);
  for (const z of [-2.72, -3.07]) {
    rod("#d3cacc", [2.59, 0.26, z], [3.22, 0.26, z], 0.046);
    for (const x of [2.66, 3.15])
      put("post", ink, [x, 0.26, z], [0.26, 0.15, 0.26], [0, 0, PI / 2]);
  }
  put(
    "rod",
    "#8e7388",
    [3.08, 0.26, -4.39],
    [0.26, 0.94, 0.26],
    [0, 0, PI / 2],
  );
  box("#cfbc9d", 3.47, 1.44, -3.67, 1.37, 2.62, 0.1, -1.24);
  box("#ddd6c7", 3.414, 1.44, -3.65, 1.26, 2.5, 0.026, -1.24);
  block(3.09, -1.47, 1.22, 1.31, 0.49);
  put("orb", "#bba99c", [3.09, 0.25, -1.47], [1.42, 0.43, 1.38]);
  put("orb", cream, [3.09, 0.368, -1.47], [1.24, 0.27, 1.16]);

  put("rod", "#ad8663", [-0.82, 1.102, -5.13], [1.19, 0.022, 0.99]);
  profile.box("#cf7e2f", 0.77, 1.67, -5.25, 1.13, 1.16, 0.13);
  profile.box("#cf7e2f", 0.49, 2.27, -5.25, 0.54, 0.12, 0.13);
  profile.box(cream, 0.77, 1.68, -5.16, 1, 1.035, 0.06);
  profile.box(brass, 0.77, 1.26, -5.1, 1.15, 0.34, 0.07);
  profile.box(chestnut, 0.76, 2.18, -5.1, 0.36, 0.105, 0.07);
  profile.put("orb", leaf, [0.56, 1.94, -5.11], [0.18, 0.18, 0.05]);
  profile.put("dome", leaf, [0.56, 1.72, -5.11], [0.34, 0.27, 0.05]);
  for (let i = 0; i < 3; i++)
    profile.box(
      chestnut,
      1,
      1.98 - 0.11 * i,
      -5.11,
      i === 2 ? 0.2 : 0.33,
      0.038,
      0.02,
    );
  profile.box("#af9066", 0.77, 1.57, -5.11, 0.73, 0.04, 0.02);
}

export type DogAction = "pet" | "feed" | null;

const biscuitStart = new Vector3(-0.8, 1.53, -4.95);
const feedingSpot = new Vector3(0.41, 0.11, -4.0);

function createBowl(root: Group, art: Atelier) {
  const bowl = new Group(),
    biscuit = new Group();
  root.add(bowl);
  bowl.add(biscuit);
  const dish = art.batch(bowl),
    loose = art.batch(biscuit, false);
  dish.put(
    "bell",
    leaf,
    [-0.82, 1.284, -5.13],
    [0.91, 0.322, 0.78],
    [PI, 0, 0],
  );
  dish.put(
    "ring",
    cream,
    [-0.82, 1.453, -5.13],
    [0.935, 0.808, 1.36],
    [PI / 2, 0, 0],
  );
  dish.put("orb", "#935028", [-0.82, 1.438, -5.13], [0.86, 0.15, 0.71]);
  dish.put("orb", cream, [-0.82, 1.31, -4.822], [0.159, 0.111, 0.04]);
  for (let i = 0; i < 3; i++)
    dish.put(
      "orb",
      cream,
      [-0.82 + 0.084 * (i - 1), 1.388 - 0.016 * Math.abs(i - 1), -4.776],
      [0.052, 0.064, 0.039],
    );
  // Keep the front biscuit separate so it can move from bowl to muzzle.
  for (const [batch, x, y, z, a, color] of [
    [loose, 0, 0, 0, 0, "#e8a448"],
    [dish, -1, 1.66, -5.21, -0.95, "#d78431"],
    [dish, -0.62, 1.7, -5.2, 1.04, "#efaf5a"],
  ] as const) {
    batch.box(color, x, y, z, 0.43, 0.124, 0.122, 0, 0, a);
    for (const s of [-1, 1])
      for (const j of [-1, 1])
        batch.put(
          "orb",
          color,
          [
            x + s * 0.208 * Math.cos(a) - j * 0.063 * Math.sin(a),
            y + s * 0.208 * Math.sin(a) + j * 0.063 * Math.cos(a),
            z,
          ],
          [0.166, 0.149, 0.144],
        );
  }
  dish.finish();
  loose.finish();
  biscuit.position.copy(biscuitStart);
  biscuit.rotation.z = 0.12;
  return { bowl, biscuit };
}

export function createCottage(root: Group, art: Atelier) {
  const assets = new LoadingManager();
  const texture = new TextureLoader(assets).load(tinyForest);
  texture.colorSpace = SRGBColorSpace;
  const screen = new Mesh(
    new PlaneGeometry(1.65, 0.952),
    new MeshBasicMaterial({ map: texture, clippingPlanes: [art.sightline] }),
  );
  screen.position.set(-2.35, 1.963, -6.736);
  const mirror = new Reflector(new PlaneGeometry(1.2, 2.44), {
    textureWidth: 384,
    textureHeight: 512,
    multisample: 0,
    color: 0x98989a,
  });
  mirror.position.set(3.39, 1.44, -3.64);
  mirror.rotation.y = -1.24;
  root.add(screen, mirror);
  function dispose() {
    texture.dispose();
    mirror.dispose();
  }
  const { bowl, biscuit } = createBowl(root, art);
  const stand = new Vector3(-0.82, 0, -4.32);
  const turnToDog =
    Math.atan2(feedingSpot.x - stand.x, feedingSpot.z - stand.z) - PI;
  return {
    assets,
    screen,
    mirror,
    dispose,
    bowl,
    serveAt: root.localToWorld(stand),
    turnToDog,
    ...createPuppy(root, art, biscuit),
  };
}

// All gait and head motion is local to the dog. The hand target follows its crown.
function createPuppy(root: Group, art: Atelier, biscuit: Group) {
  const puppy = new Group(),
    head = new Group(),
    tail = new Group();
  root.add(puppy);
  puppy.add(head, tail);
  const fur = "#ffffff",
    ears = "#f3f4ff",
    nose = "#30202b";
  const body = art.batch(puppy, false);
  body.put("orb", fur, [0, 0.418, -0.06], [0.59, 0.54, 0.89]);
  body.put("orb", fur, [0, 0.41, 0.19], [0.51, 0.48, 0.43]);
  body.put("rod", leaf, [0, 0.585, 0.23], [0.51, 0.135, 0.47]);
  body.put("orb", brass, [0, 0.48, 0.46], [0.129, 0.14, 0.12]);
  body.put("orb", "#baac9d", [0, 0.002, 0], [0.72, 0.018, 0.93]);
  body.finish();
  const face = art.batch(head, false);
  face.put("orb", fur, [0, 0, 0], [0.76, 0.66, 0.66]);
  for (const s of [-1, 1]) {
    face.put(
      "orb",
      ears,
      [s * 0.342, -0.028, -0.015],
      [0.238, 0.51, 0.37],
      [0.26, 0, s * 0.31],
    );
    face.put("orb", nose, [s * 0.147, 0.019, 0.297], [0.089, 0.108, 0.056]);
    face.put(
      "ember",
      "#fff8e6",
      [s * 0.147 - 0.012, 0.039, 0.324],
      [0.03, 0.031, 0.014],
    );
    face.put("orb", "#ff9e79", [s * 0.209, -0.07, 0.26], [0.105, 0.052, 0.035]);
    face.put("orb", fur, [s * 0.063, -0.084, 0.303], [0.188, 0.154, 0.165]);
  }
  face.put("orb", nose, [0, -0.045, 0.385], [0.11, 0.083, 0.067]);
  face.put("orb", "#ee6576", [0, -0.16, 0.347], [0.083, 0.109, 0.044]);
  face.finish();
  tail.position.set(0, 0.47, -0.37);
  const tuft = art.batch(tail, false);
  tuft.put("orb", ears, [0, 0.12, -0.114], [0.19, 0.4, 0.19], [-0.73, 0, 0]);
  tuft.put("orb", fur, [0, 0.274, -0.22], [0.18, 0.235, 0.18], [-0.33, 0, 0]);
  tuft.finish();
  const legs: { leg: Group; phase: number }[] = [];
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const leg = new Group();
      puppy.add(leg);
      leg.position.set(x * 0.164, 0.34, z * 0.231 - 0.046);
      const paw = art.batch(leg, false);
      paw.put("orb", fur, [0, -0.11, 0], [0.168, 0.36, 0.178]);
      paw.put("orb", fur, [0, -0.25, 0.028], [0.19, 0.174, 0.226]);
      paw.finish();
      legs.push({ leg, phase: x * z });
    }
  // Stay on the open part of the rug. Reverse at a blocked crossing.
  const path = [
    [-1.32, -3.49],
    [-1.55, -2.12],
    [-0.84, -1.45],
    [1.35, -1.52],
    [1.61, -2.88],
    [1.29, -3.78],
    [-0.57, -3.78],
  ];
  let next = 1,
    sign = 1,
    rest = 0,
    stride = 0;
  function welcome() {
    puppy.position.set(path[0][0], 0.11, path[0][1]);
    puppy.rotation.y = 0.47;
    next = sign = 1;
    rest = stride = 0;
  }
  welcome();
  const worldPoint = () => puppy.getWorldPosition(new Vector3());
  function tick(
    time: number,
    dt: number,
    player: Vector3,
    action: DogAction,
    t: number,
    reduced: boolean,
  ): Gesture | undefined {
    const guest = root.worldToLocal(player.clone());
    const p = puppy.position;
    const feeding = action === "feed" && t > 0;
    const [x, z] = feeding ? [feedingSpot.x, feedingSpot.z] : path[next];
    const dx = x - p.x,
      dz = z - p.z;
    const dist = Math.hypot(dx, dz);
    const gx = guest.x - p.x,
      gz = guest.z - p.z;
    let step = 0;
    if (feeding) {
      // Approach across the open rug while the player reaches for the treat.
      step = reduced ? dist : Math.min(dist, dt * 2.65);
      if (dist > 0) p.lerp(feedingSpot, step / dist);
      rest = 0.8;
    } else if (!action && !reduced) {
      rest = Math.max(0, rest - dt);
      if (!rest) {
        if (
          dist < 0.04 ||
          (Math.hypot(gx, gz) < 1.01 && dx * gx + dz * gz > 0)
        ) {
          if (dist >= 0.04) sign *= -1;
          next = (next + sign + path.length) % path.length;
          rest = 1.08;
        } else {
          step = Math.min(dist, dt * 0.82);
          p.x += (step * dx) / dist;
          p.z += (step * dz) / dist;
        }
      }
    }
    stride += step * 11;
    const lookAtPlayer = feeding
      ? dist < 0.16 || reduced
      : action || rest || reduced;
    const angle = lookAtPlayer ? Math.atan2(gx, gz) : Math.atan2(dx, dz);
    const diff = angle - puppy.rotation.y;
    puppy.rotation.y +=
      Math.atan2(Math.sin(diff), Math.cos(diff)) *
      (reduced ? 1 : 1 - Math.exp(-dt * 8));
    const gait = step && !reduced ? Math.sin(stride) : 0;
    for (const { leg, phase } of legs) leg.rotation.x = gait * phase * 0.57;
    const offer = MathUtils.smoothstep(t, 0.21, 0.57);
    const bite = MathUtils.smoothstep(t, 0.61, 0.78);
    const chew = feeding && !reduced ? Math.sin(bite * 4 * PI) : 0;
    const weight = reduced
      ? 0
      : MathUtils.smoothstep(t, 0, 0.26) *
        (1 - MathUtils.smoothstep(t, 0.79, 1));
    const stroke =
      (1 - Math.cos(PI * 4 * MathUtils.smoothstep(t, 0.23, 0.84))) * 0.5;
    const wag = reduced ? 0 : Math.sin(time * 8 + t * (feeding ? 32 : 19));
    tail.rotation.z = wag * (0.59 + 0.45 * weight);
    tail.rotation.y = wag * 0.38;
    head.position.set(
      0,
      0.823 +
        Math.abs(gait) * 0.042 +
        weight * (feeding ? 0.045 * chew : 0.052 - 0.047 * stroke),
      0.23,
    );
    head.rotation.set(
      feeding
        ? weight * (-0.19 * offer - 0.14 * chew)
        : weight * (-0.24 + 0.16 * stroke) - (rest ? 0.13 : 0),
      0,
      weight * (feeding ? 0.06 : 0.21) + wag * 0.039,
    );
    if (feeding) {
      // The hand and the biscuit follow the same arc, then the muzzle takes over.
      const mouth = root.worldToLocal(
        head.localToWorld(new Vector3(0, -0.14, 0.4)),
      );
      const hand = biscuit.position.copy(biscuitStart);
      const lift = MathUtils.smoothstep(t, 0.2, 0.41);
      hand.lerp(new Vector3(-0.21, 1.25, -4.27), lift);
      hand.y += 0.16 * Math.sin(PI * lift);
      hand.lerp(mouth, MathUtils.smoothstep(t, 0.41, 0.61));
      biscuit.rotation.set(0, -offer * 0.65, 0.12 + offer * 0.47 + 0.14 * chew);
      biscuit.scale.setScalar(1 - 0.28 * offer - 0.72 * bite);
      return {
        weight:
          MathUtils.smoothstep(t, 0, 0.2) *
          (1 - MathUtils.smoothstep(t, 0.61, 0.82)),
        lean: 0.41,
        nod: 0.26 * offer,
        hands: [root.localToWorld(hand.clone())],
      };
    }
    biscuit.position.copy(biscuitStart);
    biscuit.rotation.set(0, 0, 0.12);
    biscuit.scale.setScalar(1);
    if (!weight) return;
    return {
      weight,
      lean: 0.29,
      nod: 0.31,
      hands: [head.localToWorld(new Vector3(0, 0.31, 0.18 - 0.14 * stroke))],
    };
  }
  return { puppy, worldPoint, tick, welcome };
}
