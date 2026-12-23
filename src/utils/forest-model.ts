import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DataTexture,
  RepeatWrapping,
  LinearMipmapLinearFilter,
  LinearFilter,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Plane,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";

export const PI = Math.PI;
export function random(seed: number) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

export type XYZ = [number, number, number];
export const up = new Vector3(0, 1, 0);
export type Block = {
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  bottom: number;
  top: number;
  cos: number;
  sin: number;
};

// The same oriented boxes define the walkable space and camera obstruction.
export function localPoint(b: Block, x: number, z: number) {
  return [
    (x - b.x) * b.cos - (z - b.z) * b.sin,
    (x - b.x) * b.sin + (z - b.z) * b.cos,
  ];
}

export function primitives() {
  const shapes = {
    box: new BoxGeometry(),
    light: new BoxGeometry(),
    orb: new SphereGeometry(0.5, 16, 12),
    ember: new SphereGeometry(0.5, 10, 8),
    rock: new DodecahedronGeometry(0.5, 0),
    crown: new DodecahedronGeometry(0.5, 1),
    rod: new CylinderGeometry(0.5, 0.5, 1, 12),
    post: new CylinderGeometry(0.5, 0.5, 1, 8),
    cone: new ConeGeometry(0.5, 1, 10),
    twig: new ConeGeometry(0.5, 1, 4),
    bell: new CylinderGeometry(0.25, 0.5, 1, 12),
    ring: new TorusGeometry(0.48, 0.02, 6, 32),
    dome: new SphereGeometry(0.5, 32, 14, 0, 2 * PI, 0, PI / 2),
  };
  // A cool shaded underside and sunlit tips give foliage a painted gradient.
  for (const g of [shapes.crown, shapes.rock, shapes.twig, shapes.cone]) {
    const p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) + 0.5;
      colors.push(0.42 + t * 0.91, 0.51 + t * 0.71, 0.71 + t * 0.25);
    }
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  }
  return shapes;
}
type Shape = keyof ReturnType<typeof primitives>;
export function atelier() {
  const geometry = primitives();
  // A subtle, tileable two-scale grain softens the broad planes of the
  // timbers and plaster. It is applied in the local UVs of every piece.
  const seed = random(903),
    grain = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const x = i % 128,
      y = Math.floor(i / 128);
    const stripe = Math.sin(y * 0.98175 + Math.sin(x * 0.09817) * 0.8);
    const v =
      229 +
      stripe * 7 +
      seed() * 13 +
      5 * Math.sin(y * 0.29452 + Math.cos(x * 0.14726));
    grain.set([v, v, v, 255], i * 4);
  }
  const pigment = new DataTexture(grain, 128, 128);
  pigment.wrapS = pigment.wrapT = RepeatWrapping;
  pigment.magFilter = LinearFilter;
  pigment.minFilter = LinearMipmapLinearFilter;
  pigment.generateMipmaps = true;
  pigment.needsUpdate = true;
  const matte = new MeshLambertMaterial({ map: pigment });
  const tinted = new MeshLambertMaterial({ vertexColors: true });
  const glow = new MeshBasicMaterial();
  // Only scenery can be cut away. The character, ground and sky keep
  // their original camera projection even when a wall is very close.
  const sightline = new Plane();
  for (const material of [matte, tinted, glow])
    material.clippingPlanes = [sightline];
  const blocks: Block[] = [];
  function batch(group: Group, cast = true) {
    const data = new Map<Shape, { matrix: Matrix4; color: Color }[]>();
    function put(
      type: Shape,
      color: string | Color,
      p: XYZ,
      size: XYZ,
      rotation: XYZ | Quaternion = [0, 0, 0],
    ) {
      if (!data.has(type)) data.set(type, []);
      const q =
        rotation instanceof Quaternion
          ? rotation
          : new Quaternion().setFromEuler(new Euler(...rotation, "YXZ"));
      data.get(type)!.push({
        matrix: new Matrix4().compose(
          new Vector3(...p),
          q,
          new Vector3(...size),
        ),
        color: new Color(color),
      });
    }
    function box(
      color: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      ry = 0,
      rx = 0,
      rz = 0,
    ) {
      put("box", color, [x, y, z], [w, h, d], [rx, ry, rz]);
    }
    function rod(
      color: string,
      a: XYZ,
      b: XYZ,
      r: number,
      type: Shape = "rod",
    ) {
      const pos = new Vector3(...a),
        dir = new Vector3(...b).sub(pos);
      put(
        type,
        color,
        pos.addScaledVector(dir, 0.5).toArray(),
        [r * 2, dir.length(), r * 2],
        new Quaternion().setFromUnitVectors(up, dir.normalize()),
      );
    }
    function block(
      x: number,
      z: number,
      w: number,
      d: number,
      h: number,
      bottom = 0,
    ) {
      const center = group.localToWorld(new Vector3(x, bottom, z));
      const yaw = group.rotation.y;
      blocks.push({
        x: center.x,
        z: center.z,
        halfX: w / 2,
        halfZ: d / 2,
        bottom: center.y,
        top: center.y + h,
        cos: Math.cos(yaw),
        sin: Math.sin(yaw),
      });
    }
    function finish() {
      for (const [key, list] of data) {
        const g: BufferGeometry = geometry[key];
        const material =
          key === "light" || key === "ember"
            ? glow
            : g.attributes.color
              ? tinted
              : matte;
        const mesh = new InstancedMesh(g, material, list.length);
        list.forEach(({ matrix, color }, i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, color);
        });
        mesh.castShadow = cast && material !== glow;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      data.clear();
    }
    return { put, box, rod, block, finish };
  }
  return { batch, blocks, sightline, dispose: () => pigment.dispose() };
}
export type Atelier = ReturnType<typeof atelier>;
