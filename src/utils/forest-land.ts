import {
  BackSide,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { random, PI, type Atelier, type XYZ } from "./forest-model";
import { type Building } from "./forest-buildings";

function ease(n: number) {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
}
export const river = (z: number) =>
  12.65 - 0.46 * z + 0.27 * Math.sin(z * 0.85);
export function height(x: number, z: number) {
  const hill = 0.98 * ease((-z - 0.32) / 5.7);
  const edge = ease((Math.hypot(x, z) - 18) / 11);
  const bank = Math.abs(x - river(z));
  return (
    hill +
    edge * (3 + Math.sin(x * 0.55) * 1.22 + Math.cos(z * 0.29)) -
    1.1 * (1 - ease((bank - 0.91) / 1.21)) * ease((x - 8) / 2.4)
  );
}

function pathDistance(x: number, z: number, houses: Building[]) {
  let d = Math.abs(x - 0.56 * Math.sin(z * 0.55)) - 0.42;
  for (const { door, outside } of houses) {
    const t = Math.min(1, Math.max(0, x / door.x));
    const dz = z - (outside.z + 1.28 * (1 - t) - 0.91 * t ** 5);
    d = Math.min(d, Math.hypot(x - door.x * t, dz));
  }
  return d;
}

export function landscape(scene: Scene, art: Atelier, houses: Building[]) {
  const seed = random(46323);
  const inHouse = (x: number, z: number, padding = 0.55) =>
    houses.some((h) => {
      const p = h.root.worldToLocal(new Vector3(x, 0, z));
      return Math.abs(p.x) < 4 + padding && p.z < padding && p.z > -8 - padding;
    });
  const pick = (values: string[]) => values[Math.floor(seed() * values.length)];
  const group = new Group();
  scene.add(group);
  const env = art.batch(group, false);
  const flora = art.batch(group);
  const sky = new Mesh(
    new SphereGeometry(147, 48, 26),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
      void main(){ ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 ray;
      void main(){
        vec3 v=normalize(ray);
        float h=smoothstep(-.04,.48,v.y);
        vec3 color=mix(vec3(1.,.61,.39),vec3(.39,.28,.55),smoothstep(.0,.37,v.y));
        color=mix(color,vec3(.066,.103,.32),smoothstep(.23,.72,v.y));
        float s=distance(v,normalize(vec3(-.022,.29,-1.)));
        color+=vec3(1.,.52,.18)*(.38*exp(-s*5.)+1.7*exp(-s*22.));
        color+=vec3(1.,1.,.73)*(1.-smoothstep(.039,.041,s));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  scene.add(sky);
  // Interleaved ridgelines and sunlit cloud banks surround the entire valley.
  for (let i = 0; i < 86; i++) {
    const a = i * 0.337,
      dist = 49 + seed() * 47;
    const x = dist * Math.sin(a),
      z = dist * Math.cos(a);
    if (Math.abs(x) < 9 && z < 0) continue;
    env.put(
      "rock",
      pick(["#565987", "#6b6690", "#496083"]),
      [x, -4, z],
      [28 + seed() * 33, 25 + seed() * 19, 33],
    );
    if (i % 3 === 0 && Math.abs(x) > 12)
      for (let k = 0; k < 6; k++)
        env.put(
          "crown",
          pick(["#f6b29c", "#ffccad", "#eea4a0"]),
          [x + k * 4, 15 + 4 * Math.sin(i) + 2 * seed(), z],
          [14 + seed() * 8, 1 + seed() * 3, 8],
        );
  }
  // A small beacon above the far ridge.
  env.rod("#685277", [0, 1, -44], [0, 11, -44], 0.44);
  env.rod("#ffcc95", [0, 10.6, -44], [0, 14, -44], 0.09);
  for (let i = 0; i < 4; i++)
    env.put(
      "post",
      i % 2 ? "#55557d" : "#e47656",
      [0, 9.1 + i * 0.4, -44],
      [2, 0.36, 2],
    );
  env.put("ember", "#fff4c1", [0, 14, -44], [0.28, 0.28, 0.28]);
  const land = new PlaneGeometry(70, 70, 208, 208);
  land.rotateX(-PI / 2);
  const points = land.attributes.position;
  const colors = [];
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i);
    const y = height(x, z);
    const d = pathDistance(x, z, houses);
    const blend = ease((d + seed() * 0.29 - 1.14) * 1.5);
    points.setY(i, inHouse(x, z, -0.18) ? -0.18 : y - 0.037);
    const color = new Color("#dfa874").lerp(new Color("#638a51"), blend);
    color.multiplyScalar(
      0.86 +
        0.09 * Math.sin(x * 1.4 + z) +
        0.09 * Math.cos(z * 2.14) +
        seed() * 0.19,
    );
    if (Math.abs(x - river(z)) < 1.72 && x > 9) color.set("#485467");
    colors.push(color.r, color.g, color.b);
  }
  land.setAttribute("color", new Float32BufferAttribute(colors, 3));
  land.computeVertexNormals();
  const ground = new Mesh(
    land,
    new MeshLambertMaterial({ vertexColors: true }),
  );
  ground.receiveShadow = true;
  scene.add(ground);

  const stream = new PlaneGeometry(1, 1, 1, 100);
  const v = stream.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const z = 14 - Math.floor(i / 2) * 0.24;
    v.setXYZ(i, river(z) + (i % 2 ? 1 : -1) * 1.99, -0.345, z);
  }
  stream.computeVertexNormals();
  const water = new Mesh(
    stream,
    new MeshLambertMaterial({ color: "#489ba8", side: DoubleSide }),
  );
  scene.add(water);
  const ripple = new Group();
  scene.add(ripple);
  const r = art.batch(ripple, false);
  for (let i = 0; i < 184; i++) {
    const z = seed() * 16 - 3;
    const x = river(z) + (seed() - 0.5) * 2;
    r.box(
      pick(["#a7e1d0", "#81b9b6", "#f7c587"]),
      x,
      -0.33,
      z,
      seed() * 0.58 + 0.07,
      0.017,
      0.042,
      -0.22,
    );
    if (i % 2 === 0 && z < 13 && !inHouse(river(z), z, 2)) {
      const s = i % 4 === 0 ? 1 : -1;
      env.put(
        "rock",
        "#717885",
        [river(z) + 1.52 * s, -0.26, z],
        [0.75, seed() * 0.81 + 0.32, 0.73],
      );
    }
  }
  r.finish();
  const trunks = ["#56333b", "#573537", "#694137"];
  const greens = ["#256255", "#336c52", "#467844", "#648c4d", "#337664"];
  function tree(
    x: number,
    z: number,
    size: number,
    pine: boolean,
    near: boolean,
  ) {
    const b = near ? flora : env;
    const y = height(x, z) - 0.32;
    const bark = pick(trunks);
    const offset = (seed() - 0.5) * size * 0.19;
    b.rod(
      bark,
      [x, y, z],
      [x + offset, y + 0.73 * size, z],
      size * 0.046,
      "post",
    );
    if (near) b.block(x, z, 0.62, 0.62, size, y);
    if (pine) {
      for (let k = 0; k < 4; k++) {
        const w = size * (0.58 - k * 0.095);
        b.put(
          "cone",
          ["#184451", "#21584e", "#307465", "#559065"][k],
          [x + offset, y + size * (0.41 + k * 0.147), z],
          [w, size * 0.419, w],
          [0, k * 0.7, 0],
        );
      }
    } else {
      const autumn = seed() < 0.19;
      for (let k = 0; k < 7; k++) {
        const a = k * 2.38;
        const l = k ? size * (0.12 + seed() * 0.14) : 0;
        const q: XYZ = [
          x + offset + Math.cos(a) * l,
          y + size * (k ? 0.62 + seed() * 0.23 : 0.94),
          z + Math.sin(a) * l,
        ];
        if (near) b.rod(bark, [x, y + size * 0.37, z], q, size * 0.024, "post");
        b.put(
          "crown",
          autumn ? pick(["#b15e42", "#e78548", "#d95442"]) : pick(greens),
          q,
          [size * 0.49, size * 0.36, size * 0.48],
          [seed() * 0.5, a, 0],
        );
      }
    }
  }
  for (let k = 0; k < 133; k++) {
    const a = k * 2.4,
      rad = 20 + seed() * 13;
    const x = rad * Math.sin(a),
      z = rad * Math.cos(a);
    if ((Math.abs(x) < 7 && z < 24) || inHouse(x, z, 6)) continue;
    tree(x, z, 4.8 + seed() * 9, k % 3 !== 0, false);
  }
  for (const [x, z, h] of [
    [-14, 11, 10],
    [-11, 14, 8],
    [-10, -6, 9],
    [-16, -3, 7],
    [15, -7, 8],
    [12, 11, 9],
    [12, 17, 7],
    [-12, 17, 7],
    [10, 20, 8],
    [-14, -11, 9],
    [15, -2, 9],
    [-16, 6, 8],
    [15, 6, 10],
    [16, 15, 7],
  ])
    tree(x, z, h, false, true);
  // Low vegetation is planted around, never across, the paths or room floors.

  for (let i = 0; i < 6300; i++) {
    const x = seed() * 39 - 19.5,
      z = seed() * 37 - 18;
    const y = height(x, z);
    const d = pathDistance(x, z, houses);
    if (inHouse(x, z, 1.09) || y < -0.15) continue;
    if (d < 1.3) {
      if (i % 2 === 0)
        env.put(
          "rock",
          pick(["#edbc8b", "#bf8f68", "#e8b783"]),
          [x, y - 0.028, z],
          [0.15 + seed() * 0.32, 0.055, 0.12 + seed() * 0.25],
        );
      continue;
    }
    const size = seed() * 0.29 + 0.14;
    for (let k = 0; k < 3; k++)
      env.put(
        "twig",
        pick(["#88a84c", "#97b64e", "#517542", "#688c43"]),
        [x + k * 0.051, y + size * 0.28, z],
        [0.065, size, 0.065],
        [0.17, i, -0.35 + k * 0.35],
      );
    if (i % 6 === 0) {
      const petal = pick(["#ffc1a3", "#ffe09c", "#fff4de", "#e595e5"]);
      for (let k = 0; k < 4; k++)
        env.put(
          "rock",
          petal,
          [x + seed() * 0.27, y + 0.13 + seed() * 0.17, z + seed() * 0.32],
          [0.1, 0.1, 0.094],
        );
    }
    if (d > 2.45 && i % 15 === 0) {
      for (let j = 0; j < 3; j++)
        env.put(
          "rock",
          pick(greens),
          [x + seed() * 0.72, y + 0.12, z + seed() * 0.62],
          [0.89, 0.58 + seed() * 0.65, 0.96],
        );
    }
  }
  // The promenade leads uphill between the houses.
  for (let i = 0; i < 100; i++) {
    const z = i * 0.237 - 8,
      x = 0.56 * Math.sin(z * 0.55) + (seed() - 0.5) * 1.7;
    if (inHouse(x, z)) continue;
    env.put(
      "post",
      pick(["#cc9f7c", "#edc395", "#d8ae89"]),
      [x, height(x, z) - 0.018, z],
      [0.52 + seed() * 0.45, 0.085, 0.42 + seed() * 0.21],
      [0, seed(), 0],
    );
  }
  for (const [x, z] of [
    [-2.3, 10],
    [2.6, 9.45],
    [-2.65, 2.7],
    [2.4, 2],
    [-2.2, -5],
    [2, -5],
    [-4, 14],
    [5, 13],
  ]) {
    const y = height(x, z);
    flora.block(x, z, 0.28, 0.28, 2.6, y);
    flora.box("#59393b", x, y + 1.22, z, 0.17, 2.62, 0.17);
    flora.box("#653b35", x, y + 2.43, z, 0.95, 0.11, 0.134);
    flora.put("light", "#ffdd85", [x + 0.34, y + 2.08, z], [0.32, 0.44, 0.32]);
    for (const dy of [1.84, 2.32])
      flora.box("#523547", x + 0.34, y + dy, z, 0.43, 0.08, 0.43);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = side * (3.25 + i * 1.38),
        z = 10.4 + 0.29 * i,
        y = height(x, z);
      if (y < -0.2) continue;
      flora.box("#784538", x, y + 0.49, z, 0.18, 1.1, 0.19);
      for (const h of [0.32, 0.77])
        flora.box(
          "#995b3e",
          x + side * 0.67,
          y + h,
          z + 0.14,
          1.48,
          0.13,
          0.13,
          -side * 0.21,
        );
      flora.block(x + side * 0.68, z + 0.14, 1.47, 0.29, 1, y);
    }
  }
  env.finish();
  flora.finish();
  const chimney = houses.find((h) => h.key === "cottage")!;
  const vapor = Array.from({ length: 7 }, () => {
    const puff = new Mesh(
      new SphereGeometry(1, 8, 6),
      new MeshLambertMaterial({
        color: "#efd9cf",
        transparent: true,
        depthWrite: false,
      }),
    );
    scene.add(puff);
    return puff;
  });
  const dust = new BufferGeometry();
  const fireflies = [];
  for (let i = 0; i < 188; i++)
    fireflies.push(seed() * 35 - 17, seed() * 3.1 + 0.3, seed() * 31 - 13);
  dust.setAttribute("position", new Float32BufferAttribute(fireflies, 3));
  const sparkles = new Points(
    dust,
    new PointsMaterial({ size: 0.047, color: "#fff397", transparent: true }),
  );
  scene.add(sparkles);
  return {
    ground,
    sky,
    animate(time: number) {
      vapor.forEach((puff, i) => {
        const t = (i / 7 + time * 0.21) % 1;
        puff.position.copy(
          chimney.local(-2.48 + t * t * 2, -4.7, 7.57 + t * 3.5),
        );
        puff.scale.setScalar(0.2 + t * 0.78);
        puff.material.opacity = 0.41 * (1 - t);
      });
      ripple.position.z = 0.15 * Math.sin(time * 1.4);
      sparkles.position.set(
        Math.cos(time * 0.57) * 0.25,
        Math.sin(time * 0.74) * 0.21,
        Math.sin(time * 0.46) * 0.23,
      );
      sparkles.material.opacity = 0.52 + 0.37 * Math.sin(time * 1.8);
    },
  };
}
