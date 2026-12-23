import { createCottage, furnishCottage } from "./forest-cottage";
import type { Gesture } from "./forest-player";
import { Group, MathUtils, PointLight, Vector3 } from "three";
import { PI, random, type Atelier, type XYZ } from "./forest-model";

export const sites = {
  library: [-5.1, -6.8, 0.14],
  observatory: [5.1, -6.8, -0.14],
  cottage: [-7.6, 6.1, 0.46],
  workshop: [7.6, 6.1, -0.46],
};
export type HouseKey = keyof typeof sites;
export type Building = ReturnType<typeof buildHouse>;
export function buildHouse(key: HouseKey, art: Atelier, altitude: number) {
  const [x, z, yaw] = sites[key];
  const root = new Group();
  root.name = key;
  root.position.set(x, altitude, z);
  root.rotation.y = yaw;
  const local = (x: number, z: number, y = 0) =>
    root.localToWorld(new Vector3(x, y, z));
  const room = art.batch(root);
  const { put, box, block, rod, finish } = room;
  const rand = random(key.length * 458);
  const home = key === "cottage",
    mill = key === "workshop",
    stars = key === "observatory",
    books = key === "library";
  const wood = "#764639",
    dark = "#482e35",
    cedar = "#ab6644",
    gold = "#e9aa51",
    ivory = "#ffdead",
    copper = "#975745";
  const plaster = home
    ? "#ffd69a"
    : books
      ? "#d98963"
      : mill
        ? "#ebb975"
        : "#b1bed0";
  const roof = home
    ? "#324467"
    : books
      ? "#703654"
      : mill
        ? "#a84934"
        : "#277480";
  const light = "#ffda7a";

  const doors: Group[] = [];
  const wheel = new Group();
  const feature = new Group();
  const object = art.batch(feature);
  root.add(feature);
  const lamp = new PointLight(home ? "#fff7e9" : "#ffaf60", 15, 8, 1.6);
  lamp.position.set(0, home ? 3.57 : 3.1, -3.4);
  root.add(lamp);

  // House coordinates start at the threshold. The doorway is open in both
  // the model and the collision hull, including when the player walks out.
  box(dark, 0, -0.24, -4, 8.13, 0.48, 8.1);
  for (let i = 0; i < 24; i++) {
    box(
      (home
        ? ["#e1c69f", "#e9cfaf", "#e4caa8"]
        : ["#a26144", "#985340", "#ae704c"])[i % 3],
      0,
      0.01,
      -(i + 0.5) / 3,
      8,
      0.08,
      0.33,
    );
  }
  if (!stars) box(dark, 0, 4.29, -4, 8.18, 0.18, 8.1);
  else {
    put("dome", "#203055", [0, 4.64, -4], [7.96, 7.27, 7.96]);
    for (let i = 0; i < 14; i++) {
      const a = (i * PI) / 7;
      rod(
        gold,
        [3.78 * Math.cos(a), 4.14, -4 + 3.78 * Math.sin(a)],
        [0, 7.68, -4],
        0.026,
      );
    }
    block(0, -4, 8, 8, 0.15, 4.36);
  }
  if (!stars) block(0, -4, 8, 8, 0.24, 4.14);
  for (const s of [-1, 1]) {
    const face = s * 2.66;
    box(plaster, face, 2.05, 0, 2.68, 4.25, 0.26);
    if (books) {
      for (let i = 0; i < 14; i++)
        for (let j = 0; j < 4; j++) {
          const dx = j * 0.63 - 0.94 + (i % 2 ? 0.12 : -0.1);
          box(
            ["#aa5742", "#bb684e", "#b45946", "#b05a42"][(i * 5 + j) % 4],
            face + dx,
            0.53 + i * 0.24,
            0.121,
            0.606,
            0.218,
            0.055,
          );
        }
    }
    if (mill)
      for (let i = 0; i < 14; i++)
        box(
          i % 2 ? "#ba724c" : "#d9955a",
          face,
          0.51 + i * 0.243,
          0.116,
          2.61,
          0.211,
          0.069,
        );
    block(face, 0, 2.68, 0.26, 4.3);
    box(wood, s * 3.94, 2, -4, 0.25, 4.25, 8.1);
    block(s * 3.94, -4, 0.25, 8.1, 4.25);
    for (let k = 0; k < 4; k++) {
      const z = -1 - k * 2;
      box(plaster, 3.94 * s, 2, z, 0.31, 3.82, 1.84);
      box(dark, 3.94 * s, 2, z + 1, 0.4, 4.16, 0.19);
      if (k % 2 === 0) {
        put("light", light, [3.95 * s, 2.12, z], [0.36, 1.73, 1.43]);
        for (let j = -2; j <= 2; j++)
          box(wood, 3.95 * s, 2.12, z + j * 0.36, 0.43, 1.86, 0.064);
        for (let j = -1; j < 2; j++)
          box(wood, 3.95 * s, 2.12 + j * 0.86, z, 0.43, 0.075, 1.52);
      }
    }
    for (const dx of [1.28, 3.94]) box(dark, s * dx, 2.08, 0, 0.24, 4.28, 0.42);
    for (const y of [0.24, 0.58, 3.45, 4])
      box(wood, face, y, 0, 2.68, 0.16, 0.43);
    for (let i = 0; i < 7; i++)
      box(
        i % 2 ? "#796175" : "#917d81",
        s * (1.43 + i * 0.4),
        0.23,
        0.07,
        0.385,
        0.47,
        0.46,
      );
    // Deep timber window casings, warm glass and planters.
    put("light", light, [face, 2.09, 0.16], [1.72, 1.78, 0.06]);
    for (let i = -2; i <= 2; i++)
      box(wood, face + i * 0.43, 2.09, 0.24, i % 2 ? 0.06 : 0.11, 1.94, 0.18);
    for (const y of [1.19, 1.76, 2.53, 3])
      box(wood, face, y, 0.24, 1.87, 0.105, 0.17);
    box(dark, face, 3.11, 0.32, 2.11, 0.14, 0.68, 0, 0.16);
    box(cedar, face, 1, 0.4, 2, 0.34, 0.53);
    for (let j = 0; j < 14; j++) {
      const x = face + rand() * 1.84 - 0.92;
      put(
        "rock",
        j % 2 ? "#40825c" : "#7ba548",
        [x, 1.22, 0.48],
        [0.34, 0.39, 0.4],
      );
      put(
        "orb",
        j % 3 ? "#ff9a91" : "#ffe2a0",
        [x, 1.3 + rand() * 0.14, 0.63],
        [0.15, 0.16, 0.15],
      );
    }
    const leaf = new Group();
    leaf.position.set(s * 1.21, 0, 0.1);
    root.add(leaf);
    doors.push(leaf);
    const d = art.batch(leaf, false);
    d.box(wood, -s * 0.6, 1.68, 0, 1.19, 3.34, 0.115);
    for (let i = 0; i < 5; i++)
      d.box(cedar, -s * (0.125 + 0.233 * i), 1.7, 0, 0.213, 3.2, 0.135);
    for (const y of [0.24, 1.32, 3.14])
      d.box(dark, -s * 0.6, y, 0, 1.2, 0.15, 0.19);
    d.put("light", light, [-s * 0.6, 2.23, 0], [0.89, 1.38, 0.18]);
    for (let i = -1; i <= 1; i++)
      d.box(wood, -s * 0.6 + i * 0.24, 2.23, 0, 0.052, 1.4, 0.24);
    for (const y of [1.85, 2.55])
      d.box(wood, -s * 0.6, y, 0, 1.09, 0.055, 0.24);
    d.put("orb", gold, [-s, 1.18, 0], [0.14, 0.14, 0.38]);
    d.finish();
    box(dark, s * 1.21, 3.25, 0.52, 0.13, 0.15, 0.99);
    put("ember", light, [s * 1.21, 2.87, 0.83], [0.35, 0.56, 0.35]);
    for (const y of [2.6, 3.14]) box(dark, s * 1.21, y, 0.83, 0.36, 0.07, 0.36);
    if (home) continue;
    box(stars ? "#253261" : plaster, s * 2.7, 2, -8, 2.7, 4.15, 0.3);
    box(dark, s * 2.63, 0.28, -7.79, 2.71, 0.34, 0.13);
    if (books) {
      for (let j = 0; j < 5; j++)
        box(wood, s * (1.43 + j * 0.57), 2, -7.81, 0.07, 3.99, 0.09);
    }
    if (stars) {
      for (let j = 0; j < 32; j++) {
        const x = s * (1.58 + rand() * 2.18),
          y = 0.42 + rand() * 3.37;
        put("ember", light, [x, y, -7.82], [0.046, 0.055, 0.04]);
        if (j % 6 === 0)
          put("light", gold, [x, y, -7.83], [0.018, 0.16, 0.018]);
      }
      put("ring", gold, [s * 2.6, 2, -7.71], [1.84, 1.84, 1]);
      put(
        "orb",
        s < 0 ? "#b57043" : "#517dc0",
        [s * 2.6, 2, -7.75],
        [0.7, 0.7, 0.36],
      );
    }
    if (mill) {
      for (let i = 0; i < 2; i++) {
        const z = -4.56 - i * 1.34;
        put("rod", cedar, [s * 3.12, 0.61, z], [1.04, 1.16, 1.04]);
        for (const y of [0.27, 0.9, 1.18])
          put("rod", dark, [s * 3.12, y, z], [1.087, 0.09, 1.087]);
        block(s * 3.12, z, 1.08, 1.1, 1.24);
      }
    }
    box(wood, s * 1.34, 2, -8, 0.17, 4.15, 0.39);
  }
  box(wood, 0, 3.85, 0, 2.72, 0.85, 0.32);
  block(0, 0, 2.7, 0.85, 0.85, 3.43);
  block(0, -8, 8, 0.3, 4.28);
  if (!home) {
    for (const y of [0.64, 3.56]) box(plaster, 0, y, -8, 2.68, 1.28, 0.27);
    for (let i = -2; i <= 2; i++)
      box(wood, i * 0.478, 2.07, -8, 0.055, 2.09, 0.18);
    for (const y of [1.25, 2.94]) box(dark, 0, y, -8, 2.89, 0.15, 0.4);
  }
  for (let i = 0; i < 5; i++) box(wood, 0, 3.96, -i * 2, 8.4, 0.26, 0.29);
  if (!stars) box(dark, 0, 4.17, -4, 9, 0.26, 9.3);
  // Observatory skylight, tiled hip roof and gables are separate silhouettes.
  if (stars) {
    put("ring", copper, [0, 4.47, -4], [8.1, 8.1, 13], [PI / 2, 0, 0]);
    put("dome", roof, [0, 4.64, -4], [8, 7.3, 8]);
    for (let k = 0; k < 12; k++) {
      const a = (k * PI) / 6;
      const pt = (t: number): XYZ => [
        4.03 * Math.sin(a) * Math.cos(t),
        4.63 + 3.68 * Math.sin(t),
        -4 + 4.03 * Math.cos(a) * Math.cos(t),
      ];
      for (let j = 0; j < 10; j++)
        rod(gold, pt((j * PI) / 20), pt(((j + 1) * PI) / 20), 0.045);
    }
    rod(gold, [0, 8.1, -4], [0, 8.9, -4], 0.095);
    put("ring", gold, [0, 9, -4], [0.96, 0.96, 0.96]);
    put("ember", light, [0, 9, -4], [0.35, 0.35, 0.35]);
  } else if (home) {
    for (let side = 0; side < 4; side++) {
      const a = (PI * side) / 2;
      const eave = (u: number, t: number): XYZ => {
        const x = u * (2.15 + 2.56 * t),
          z = 4.74 * t;
        return [
          x * Math.cos(a) + z * Math.sin(a),
          6.62 - 2.26 * (1 - (1 - t) ** 1.72) + 0.32 * u * u,
          -4 + z * Math.cos(a) - x * Math.sin(a),
        ];
      };
      for (let j = 0; j < 8; j++) {
        const t = (j + 0.5) / 8;
        const p = eave(0, t);
        // Keep the four slopes joined at the hips.
        put(
          "box",
          roof,
          p,
          [4.42 + 5.12 * t, 0.27, 0.8],
          [Math.atan(0.82 * (1 - t) ** 0.72), a, 0],
        );
        for (let k = -13; k <= 13; k++) {
          const pt = (v: number) => eave(k / 13, v);
          rod(k % 3 ? "#425678" : "#51648a", pt(j / 8), pt((j + 1) / 8), 0.135);
        }
      }
    }
    box(roof, 0, 6.61, -4, 4.7, 0.28, 4.7);
    box("#885050", -2.48, 6.34, -4.7, 0.82, 2.4, 0.84);
    box(dark, -2.48, 7.46, -4.7, 1, 0.27, 1.06);
  } else {
    const peak = books ? 3.84 : 2.25;
    for (const s of [-1, 1]) {
      const len = Math.hypot(peak, 4.76);
      const angle = -s * Math.atan2(peak, 4.76);
      box(roof, s * 2.38, 4.25 + peak / 2, -4, len, 0.32, 9.72, 0, 0, angle);
      for (let j = 0; j < 12; j++) {
        const t = (j + 0.5) / 12;
        box(
          j % 3 ? roof : books ? "#934961" : "#c16042",
          s * 4.76 * t,
          4.48 + peak * (1 - t),
          -4,
          len / 12 + 0.03,
          0.14,
          9.75,
          0,
          0,
          angle + 0.13 * s,
        );
      }
      for (const z of [0.83, -8.83])
        box(
          dark,
          s * 2.38,
          4.18 + peak / 2,
          z,
          len + 0.14,
          0.32,
          0.23,
          0,
          0,
          angle,
        );
    }
    for (let j = 0; j < 20; j++)
      box(
        plaster,
        0,
        4.24 + (peak * j) / 20,
        -4,
        8 * (1 - j / 20),
        peak / 19,
        8.06,
      );
    box(wood, 0, 4.59 + peak, -4, 0.34, 0.3, 9.93);
    const y = 4.48 + peak * 0.33;
    put("ember", light, [0, y, 0.07], [1.4, 1.4, 0.14]);
    put("ring", wood, [0, y, 0.19], [1.56, 1.56, 2]);
    box(wood, 0, y, 0.18, 0.11, 1.51, 0.12);
    box(wood, 0, y, 0.18, 1.48, 0.11, 0.12);
  }
  // Distinct eaves and joinery also read from the front path.
  if (books || mill) {
    for (const s of [-1, 1]) {
      rod(
        wood,
        [0, books ? 7.87 : 6.36, 0.18],
        [s * 3.94, 4.28, 0.18],
        0.105,
        "box",
      );
      rod(
        cedar,
        [s * 0.99, 4.29, 0.19],
        [s * 2.6, books ? 5.69 : 5.06, 0.19],
        0.087,
        "box",
      );
    }
  }
  if (books) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 46; i++) {
        const dx = rand() * 1.56;
        put(
          "rock",
          i % 2 ? "#47855b" : "#80a348",
          [s * (3.92 - dx), 4.31 - rand() * (1.8 - dx), 0.53],
          [0.39, 0.33, 0.34],
        );
      }
    }
  }
  // Contents share the building transform. Their footprints leave a loop
  // around the featured prop, with a clear aisle back to the door.
  const deskZ = -4.82;
  let cottage: ReturnType<typeof createCottage> | undefined;
  let action: Vector3;
  // Projection point for the transition from the moving prop into its contents.
  let readingPoint: () => Vector3;
  let facing = yaw + PI;
  let move: (progress: number, weight: number) => Gesture | undefined;
  function animate(t: number) {
    // Reach, work, release. Both the prop and the hands use the same clock.
    const weight =
      MathUtils.smoothstep(t, 0.06, 0.29) *
      (1 - MathUtils.smoothstep(t, 0.79, 1));
    return move(MathUtils.smoothstep(t, 0.29, 0.79), weight);
  }
  const palette = [
    "#b55539",
    "#42756b",
    "#daad4c",
    "#425279",
    "#8d3442",
    "#577584",
  ];
  function table(x: number, z: number, w: number, d: number) {
    box(home ? "#dbbd99" : cedar, x, 1, z, w, home ? 0.12 : 0.18, d);
    box(home ? "#d3c3b1" : dark, x, 0.89, z, w - 0.12, 0.1, d - 0.14);
    block(x, z, w, d, 1.1);
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        box(
          home ? "#dfc6a4" : wood,
          x + s * (w / 2 - 0.17),
          0.49,
          z + t * (d / 2 - 0.16),
          0.14,
          1,
          0.14,
        );
  }
  if (!mill && !home)
    put("rod", stars ? "#253363" : "#913540", [0, 0.071, -4], [5.8, 0.03, 5.8]);
  if (!mill && !home)
    for (const d of [5.52, 5.18, 3.73])
      put("ring", gold, [0, 0.094, -4], [d, d, 0.27], [PI / 2, 0, 0]);
  if (!mill && !home)
    for (let i = 0; i < 20; i++)
      box(
        gold,
        2.06 * Math.sin((i * PI) / 10),
        0.098,
        -4 + 2.06 * Math.cos((i * PI) / 10),
        0.12,
        0.01,
        0.12,
        (i * PI) / 10 + PI / 4,
      );
  if (books) {
    for (const s of [-1, 1]) {
      block(s * 3.47, -4, 0.91, 7.6, 3.8);
      for (let j = 0; j < 4; j++) {
        const z = -1 - j * 1.94;
        box(wood, s * 3.43, 1.87, z, 0.72, 3.75, 1.9);
        for (let k = 0; k <= 5; k++) {
          const y = 0.18 + k * 0.68;
          box(cedar, s * 3.39, y, z, 0.95, 0.095, 1.91);
          if (k === 5) continue;
          for (let n = 0; n < 10; n++) {
            const h = 0.33 + rand() * 0.25;
            box(
              palette[Math.floor(rand() * 6)],
              s * 3.18,
              y + h / 2 + 0.05,
              z - 0.81 + n * 0.18,
              0.49,
              h,
              0.165,
            );
            box(
              gold,
              s * 2.925,
              y + 0.16,
              z - 0.81 + n * 0.18,
              0.016,
              0.02,
              0.15,
            );
          }
        }
      }
    }
    table(0, deskZ, 3.83, 1.58);
    action = local(0, -3.62);
    const bookZ = deskZ + 0.32;
    readingPoint = () => local(0, bookZ, 1.24);
    const leaf = new Group();
    leaf.position.set(0, 1.235, bookZ);
    feature.add(leaf);
    const page = art.batch(leaf, false);
    page.box("#fff2cd", 0.33, 0, 0, 0.66, 0.014, 0.76);
    for (const s of [-1, 1]) {
      object.box(
        wood,
        s * 0.34,
        1.127,
        bookZ,
        0.69,
        0.066,
        0.85,
        0,
        0,
        s * 0.09,
      );
      object.box(
        ivory,
        s * 0.332,
        1.195,
        bookZ,
        0.66,
        0.118,
        0.77,
        0,
        0,
        s * 0.09,
      );
      for (let i = 0; i < 6; i++) {
        const z = i * 0.1 - 0.26,
          w = i === 5 ? 0.28 : 0.46;
        object.box(
          copper,
          s * 0.33,
          1.257,
          bookZ + z,
          w,
          0.008,
          0.017,
          0,
          0,
          s * 0.09,
        );
        page.box(copper, 0.33, s * 0.009, z, w, 0.006, 0.017);
      }
    }
    page.finish();
    move = (p, weight) => {
      leaf.visible = weight > 0;
      leaf.rotation.z = 0.09 + (PI - 0.18) * p;
      if (!weight) return;
      return {
        weight,
        lean: 0.18,
        nod: 0.32,
        gaze: 0.24 * (2 * p - 1),
        hands: [
          leaf.localToWorld(new Vector3(0.15, 0.022, 0.392)),
          local(-0.32, bookZ + 0.38, 1.29),
        ],
      };
    };
    for (let i = 0; i < 5; i++)
      box(
        palette[i],
        1.37,
        1.16 + i * 0.142,
        deskZ - 0.24,
        0.67,
        0.13,
        0.88,
        i * 0.12,
      );
    rod(gold, [-1.36, 1, deskZ], [-1.36, 1.98, deskZ], 0.05);
    put("dome", "#308570", [-1.36, 1.94, deskZ], [1, 0.78, 0.77]);
    put("ember", light, [-1.36, 1.91, deskZ], [0.89, 0.12, 0.61]);
  } else if (stars) {
    block(0, deskZ, 2.5, 1.45, 2.35);
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        rod(gold, [s * 0.8, 0, deskZ + t * 0.57], [0, 1.64, deskZ], 0.059);
    const angle = -0.68;
    facing += angle;
    action = local(Math.sin(angle) * 1.52, deskZ + Math.cos(angle) * 1.52);
    feature.position.set(0, 1.77, deskZ);
    readingPoint = () => feature.localToWorld(new Vector3(0, 0, 1.06));
    for (let i = 0; i < 6; i++) {
      const z = 1.06 - i * 0.42;
      object.rod(
        i % 2 ? gold : "#885434",
        [0, 0, z],
        [0, 0, z - 0.42],
        0.096 + i * 0.041,
      );
      object.rod(gold, [0, 0, z], [0, 0, z - 0.064], 0.127 + i * 0.041);
    }
    object.rod("#173666", [0, 0, -1.46], [0, 0, -1.49], 0.28);
    object.rod(dark, [-0.18, -0.12, 1], [0.18, -0.12, 1], 0.053);
    move = (p, weight) => {
      const tilt = 0.46 - weight * (0.15 + 0.018 * Math.sin(p * PI * 2));
      feature.rotation.set(tilt, angle, 0, "YXZ");
      if (!weight) return;
      const handle = (x: number) =>
        feature.localToWorld(new Vector3(x, -0.12, 1));
      return {
        weight,
        lean: 0.18,
        nod: -tilt - 0.18,
        hands: [handle(0.15), handle(-0.15)],
      };
    };
    table(-2.94, -6, 1.1, 1.36);
    put("orb", "#326a94", [-2.94, 1.62, -6], [1, 1, 1]);
    put("ring", gold, [-2.94, 1.62, -6], [1.48, 1.48, 1], [1, 0.23, 0.3]);
    for (let i = 0; i < 115; i++) {
      const a = rand() * PI * 2,
        b = rand() * 1.37,
        rad = 0.034 + rand() * 0.05;
      put(
        "ember",
        light,
        [
          Math.sin(a) * Math.cos(b) * 3.72,
          4.5 + Math.sin(b) * 3.4,
          -4 + Math.cos(a) * Math.cos(b) * 3.72,
        ],
        [rad, rad, rad],
      );
    }
  } else if (home) {
    table(0, -5.35, 3.12, 1.34);
    for (const s of [-1, 1]) table(s * 2.48, -6.55, 2.36, 1.43);
    furnishCottage(room, object);
    cottage = createCottage(root, art);
    action = local(0.67, -3.87);
    readingPoint = () => local(0.77, -5.08, 1.79);
    move = () => undefined;
  } else {
    table(0, deskZ, 4.14, 1.86);
    object.box("#447998", 0, 1.11, deskZ + 0.25, 2.62, 0.04, 1.26);
    for (let i = -6; i <= 6; i++)
      object.box(ivory, i * 0.176, 1.134, deskZ + 0.25, 0.012, 0.008, 1.21);
    for (let i = 0; i < 6; i++)
      object.box(ivory, 0, 1.135, deskZ + i * 0.18 - 0.19, 2.6, 0.008, 0.012);
    for (const s of [-1, 1])
      object.rod(
        ivory,
        [s * 1.32, 1.23, deskZ - 0.44],
        [s * 1.32, 1.23, deskZ + 0.92],
        0.124,
      );
    action = local(0, -3.54);
    readingPoint = () => local(0, deskZ + 0.4, 1.15);
    const pencil = new Group();
    feature.add(pencil);
    const pen = art.batch(pencil, false);
    pen.rod(dark, [0, 0, 0], [0, 0.08, 0], 0.018);
    pen.rod("#ffac21", [0, 0.08, 0], [0, 0.48, 0], 0.036);
    pen.rod("#ea6046", [0, 0.48, 0], [0, 0.55, 0], 0.038);
    pen.finish();
    const lines = [-1, 1].map((sign) => {
      const line = new Group();
      feature.add(line);
      const ink = art.batch(line, false);
      ink.box("#ffbe43", 0.5, 0, 0, 1, 0.014, 0.036);
      ink.finish();
      line.position.set(
        sign < 0 ? -0.14 : 0.13,
        1.148,
        sign < 0 ? -4.02 : -4.18,
      );
      line.rotation.y = sign < 0 ? 0.535 : -0.535;
      return line;
    });
    move = (p, weight) => {
      const draw = p * 2;
      lines.forEach((line, i) => {
        line.scale.x = MathUtils.clamp(draw - i, 0, 1) * 0.314;
        line.visible = weight > 0 && line.scale.x > 0;
      });
      const grip = MathUtils.smoothstep(weight, 0.67, 1);
      pencil.position.set(
        MathUtils.lerp(0.22, -0.14 + 0.54 * p, grip),
        1.18 - 0.03 * grip,
        -4.02 - 0.16 * (1 - Math.abs(draw - 1)),
      );
      pencil.rotation.set(
        0.47 * grip,
        0,
        MathUtils.lerp(-PI / 2, 0.32 * p - 0.11, grip),
      );
      if (!weight) return;
      return {
        weight,
        lean: 0.34,
        nod: 0.41,
        gaze: 0.15 - 0.45 * p,
        hands: [
          pencil.localToWorld(new Vector3(0, 0.166, 0)),
          local(-0.38, -3.97, 1.18),
        ],
      };
    };
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.59;
      box(ivory, x, 1.38, deskZ - 0.31, 0.52, 0.52, 0.59);
      put("cone", roof, [x, 1.84, deskZ - 0.31], [0.9, 0.59, 0.95]);
      box(wood, x, 1.3, deskZ, 0.18, 0.35, 0.05);
    }
    for (let j = 0; j < 4; j++) {
      const y = j % 2 ? 2.9 : 2.1;
      const x = j < 2 ? -2.44 : 2.44;
      put("ring", gold, [x, y, -7.73], [1.55, 1.55, 3]);
      for (let i = 0; i < 12; i++)
        box(
          copper,
          x + 0.78 * Math.cos((i * PI) / 6),
          y + 0.78 * Math.sin((i * PI) / 6),
          -7.7,
          0.24,
          0.22,
          0.24,
          0,
          0,
          (i * PI) / 6,
        );
    }
    root.add(wheel);
    wheel.position.set(4.71, 1.57, -2.84);
    block(4.71, -2.84, 1.32, 3.72, 3.6, -0.4);
    const w = art.batch(wheel, false);
    for (const s of [-1, 1]) {
      w.put("ring", dark, [s * 0.39, 0, 0], [3.58, 3.58, 3.88], [0, PI / 2, 0]);
      for (let i = 0; i < 8; i++)
        w.box(wood, s * 0.39, 0, 0, 0.12, 0.16, 3.59, 0, (i * PI) / 8);
    }
    for (let i = 0; i < 16; i++)
      w.box(
        cedar,
        0,
        1.77 * Math.cos((i * PI) / 8),
        1.77 * Math.sin((i * PI) / 8),
        1.01,
        0.13,
        0.53,
        0,
        (i * PI) / 8,
      );
    w.rod(dark, [-1.33, 0, 0], [0.61, 0, 0], 0.21);
    w.finish();
  }
  if (!home)
    for (const s of [-1, 1]) {
      rod(dark, [s * 2.36, 4.1, -1.2], [s * 2.36, 3.38, -1.2], 0.02);
      put("ember", light, [s * 2.36, 3.14, -1.2], [0.51, 0.58, 0.51]);
      for (const y of [2.88, 3.41])
        put("rod", gold, [s * 2.36, y, -1.2], [0.47, 0.08, 0.47]);
    }
  animate(0);
  object.finish();
  finish();
  return {
    root,
    key,
    local,
    doors,
    wheel,
    feature,
    lamp,
    door: local(0, 0),
    outside: local(0, 1.64),
    inside: local(0, -2.46),
    action,
    readingPoint,
    facing,
    animate,
    cottage,
    prop: home ? readingPoint() : local(0, deskZ, 1.2),
  };
}
