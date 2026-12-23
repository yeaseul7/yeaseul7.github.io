import {
  CapsuleGeometry,
  Group,
  Quaternion,
  Vector3,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
} from "three";

export type Gesture = {
  weight: number;
  lean: number;
  nod: number;
  gaze?: number;
  hands: [Vector3 | undefined, Vector3?];
};

const upper = 0.202,
  lower = 0.19;
const down = new Vector3(0, -1, 0);

// Solve both joints in torso space. The pole keeps each elbow on its own side.
function reach(
  arm: Group,
  wrist: Group,
  side: number,
  target: Vector3,
  weight: number,
) {
  const delta = arm.parent!.worldToLocal(target.clone()).sub(arm.position);
  const length = Math.max(
    upper - lower + 0.001,
    Math.min(delta.length(), upper + lower - 0.001),
  );
  const axis = delta.normalize();
  const along =
    (upper * upper - lower * lower + length * length) / (2 * length);
  const pole = new Vector3(side * 0.8, -1, -0.45);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  const elbow = pole
    .multiplyScalar(Math.sqrt(upper * upper - along * along))
    .addScaledVector(axis, along);
  const shoulder = new Quaternion().setFromUnitVectors(
    down,
    elbow.clone().normalize(),
  );
  const forearm = new Quaternion().setFromUnitVectors(
    down,
    axis.multiplyScalar(length).sub(elbow).normalize(),
  );
  arm.quaternion.slerp(shoulder, weight);
  wrist.quaternion.slerp(shoulder.invert().multiply(forearm), weight);
}

// One unit is the character's standing height. Limb pivots sit at the joints.
export function createPlayer() {
  const root = new Group(),
    body = new Group(),
    hips = new Group(),
    pivot = new Group();
  root.add(pivot);
  pivot.add(body, hips);
  const ink = new MeshStandardMaterial({ color: "#25223a", roughness: 0.79 });
  const cream = new MeshStandardMaterial({ color: "#fff4cf" });
  const coral = new MeshStandardMaterial({
    color: "#ff5122",
    emissive: "#6d1803",
  });
  const honey = new MeshStandardMaterial({
    color: "#ffbb42",
    emissive: "#672509",
  });
  const eye = new MeshBasicMaterial({ color: "#21182c" });
  const ball = new SphereGeometry(1, 24, 16);
  function oval(
    parent: Group,
    material: MeshStandardMaterial | MeshBasicMaterial,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    const mesh = new Mesh(ball, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const head = new Group();
  body.add(head);
  head.position.y = 0.805;
  oval(head, cream, 0, 0, 0, 0.204, 0.195, 0.2);
  const eyes = [-1, 1].map((s) =>
    oval(head, eye, s * 0.066, 0.003, 0.19, 0.018, 0.038, 0.013),
  );
  const blush = new MeshBasicMaterial({ color: "#ff9873" });
  for (const s of [-1, 1])
    oval(head, blush, s * 0.108, -0.038, 0.166, 0.03, 0.014, 0.009);
  function bone(
    parent: Group,
    x: number,
    y: number,
    length: number,
    r: number,
  ) {
    const group = new Group();
    group.position.set(x, y, 0);
    parent.add(group);
    const bone = new Mesh(new CapsuleGeometry(r, length, 5, 10), ink);
    bone.position.y = -length / 2;
    group.add(bone);
    return group;
  }
  bone(body, 0, 0.62, 0.27, 0.057);
  const limbs = [-1, 1].map((s) => {
    const arm = bone(body, 0.086 * s, 0.57, upper, 0.035);
    const wrist = bone(arm, 0, -upper, lower, 0.031);
    oval(wrist, ink, 0, -lower, 0, 0.05);
    const leg = bone(hips, 0.049 * s, 0.337, 0.145, 0.043);
    const shin = bone(leg, 0, -0.145, 0.145, 0.037);
    oval(shin, ink, 0, -0.145, 0.022, 0.054, 0.05, 0.082);
    return { arm, wrist, leg, shin, s };
  });
  oval(body, coral, 0, 0.607, 0, 0.151, 0.061, 0.123);
  oval(body, honey, 0, 0.629, 0, 0.143, 0.028, 0.122);
  const scarf = new Group();
  scarf.position.set(0.086, 0.61, -0.074);
  body.add(scarf);
  oval(scarf, coral, 0.078, -0.1, -0.058, 0.056, 0.17, 0.03).rotation.z = 0.54;
  oval(scarf, honey, 0.03, -0.085, -0.093, 0.042, 0.117, 0.025).rotation.z =
    0.24;

  const shadow = new Group();
  root.add(shadow);
  for (let i = 0; i < 5; i++) {
    const shade = new MeshBasicMaterial({
      color: "#160f24",
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    oval(shadow, shade, 0, 0, 0, 0.13 + i * 0.055, 0.009, 0.1 + i * 0.033);
  }
  const ring = new Mesh(
    new RingGeometry(0.37, 0.395, 48),
    new MeshBasicMaterial({
      color: "#ffe6a2",
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  root.add(ring);
  function pose(
    time: number,
    stride: number,
    yaw: number,
    walking: boolean,
    lift: number,
    gesture: Gesture | undefined,
    reduced: boolean,
  ) {
    const swing = walking && !reduced ? Math.sin(stride) : 0;
    const breath = reduced ? 0 : Math.sin(time * 3);
    pivot.rotation.y = yaw;
    const weight = gesture?.weight ?? 0;
    const lean = weight * (gesture?.lean ?? 0);
    hips.position.y = lift + 0.032 * Math.abs(swing) + 0.008 * breath;
    body.position.set(
      0,
      hips.position.y + 0.337 * (1 - Math.cos(lean)),
      -0.337 * Math.sin(lean),
    );
    body.rotation.x = 0.09 * Math.abs(swing) + lean;
    head.rotation.x = -0.09 + weight * ((gesture?.nod ?? 0) + 0.09);
    head.rotation.y = weight * (gesture?.gaze ?? 0);
    head.rotation.z = -0.05 * swing + 0.055 * breath;
    for (const e of eyes)
      e.scale.y = !reduced && time % 4.3 > 4.17 ? 0.004 : 0.038;
    for (const { arm, wrist, leg, shin, s } of limbs) {
      arm.rotation.set(0.72 * s * swing + 0.17, 0, s * (0.23 + lift * 2.3));
      wrist.rotation.set(-0.55 - 0.12 * Math.abs(swing), 0, 0);
      const hand = gesture?.hands[s < 0 ? 0 : 1];
      if (hand) reach(arm, wrist, s, hand, weight);
      leg.rotation.z = s * 0.119;
      leg.rotation.x = -0.68 * s * swing - 0.48 * lift;
      shin.rotation.x = Math.max(0, -s * swing) * 0.66 + lift;
    }
    scarf.rotation.x = 0.4 + 0.88 * Math.abs(swing) + 0.14 * breath;
    shadow.scale.setScalar(1 - lift * 0.82);
    ring.visible = walking || lift > 0;
  }
  return { root, pose };
}
