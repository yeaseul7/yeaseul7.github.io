import {
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  PerspectiveCamera,
  Points,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  PCFShadowMap,
  MathUtils,
} from "three";
import type { DogAction } from "./forest-cottage";
import { createPlayer } from "./forest-player";
import { atelier, localPoint, type Block } from "./forest-model";
import {
  buildHouse,
  sites,
  type HouseKey,
  type Building,
} from "./forest-buildings";
import { height, landscape } from "./forest-land";

const clamp = MathUtils.clamp;
export const angleDelta = (to: number, from: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));
export function createVillage(world: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.className = "village3d";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) return;
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true });
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new Scene();
  scene.background = new Color("#ffc092");
  scene.fog = new FogExp2("#dfacaa", 0.022);
  const sun = new DirectionalLight("#ffdbab", 2.28);
  sun.position.set(-18, 25, 9);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    top: 22,
    bottom: -22,
    near: 0.5,
    far: 74,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.038;
  sun.shadow.bias = -0.0003;
  const ambient = new HemisphereLight("#ffe2ed", "#af8a99", 1.77);
  scene.add(sun, ambient);
  const art = atelier();
  const houses = Object.entries(sites).map(([key, [x, z]]) => {
    const h = buildHouse(key as HouseKey, art, height(x, z));
    scene.add(h.root);
    return h;
  });
  const land = landscape(scene, art, houses);
  const actor = createPlayer();
  actor.root.scale.setScalar(1.53);
  scene.add(actor.root);
  const camera = new PerspectiveCamera(51, 1, 0.055, 192);
  const ray = new Raycaster();
  const position = new Vector3(0, 0, 13.6);
  const view = { yaw: 0, pitch: 0.11, distance: 7.1 };
  const pose = {
    heading: Math.PI,
    stride: 0,
    lift: 0,
    use: null as number | null,
    moving: false,
    dogAction: null as DogAction,
  };
  const focus = new Vector3(),
    axis = new Vector3();
  // Input changes the target. The rendered view follows it independently.
  const orbit = { ...view };
  let framing = 0;
  let snap = true;
  let visibleDepth = view.distance;
  function resetCamera() {
    snap = true;
  }
  let width = 0,
    heightPx = 0;
  function resize() {
    width = world.clientWidth;
    heightPx = world.clientHeight;
    if (!width || !heightPx) return;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.75, 2100 / Math.max(width, heightPx)),
    );
    renderer.setSize(width, heightPx, false);
    camera.aspect = width / heightPx;
    camera.fov = clamp(64 / camera.aspect ** 0.34, 55, 77);
    camera.updateProjectionMatrix();
  }
  resize();
  function houseAt(p: Vector3) {
    return houses.find((h) => {
      const v = h.root.worldToLocal(p.clone());
      return Math.abs(v.x) < 3.94 && v.z < -0.04 && v.z > -8;
    });
  }
  function floor(p: Vector3) {
    const h = houseAt(p);
    return h ? h.door.y + 0.1 : height(p.x, p.z);
  }
  function blocked(x: number, z: number) {
    if (Math.abs(x) > 15.9 || z > 17 || z < -16.8 || height(x, z) < -0.16)
      return true;
    for (const b of art.blocks) {
      if (b.bottom > 2.65) continue;
      const [u, v] = localPoint(b, x, z);
      if (Math.abs(u) < b.halfX + 0.31 && Math.abs(v) < b.halfZ + 0.31)
        return true;
    }
    return false;
  }
  // Find the first obstruction in the obstacle's own coordinate frame.
  // Its distance controls the scenery cutaway, never the zoom.
  function hit(b: Block, start: Vector3, dir: Vector3, max: number) {
    const [x, z] = localPoint(b, start.x, start.z);
    const ro = [x, start.y - (b.top + b.bottom) / 2, z];
    const rd = [
      dir.x * b.cos - dir.z * b.sin,
      dir.y,
      dir.x * b.sin + dir.z * b.cos,
    ];
    const ext = [b.halfX + 0.17, (b.top - b.bottom) / 2 + 0.17, b.halfZ + 0.17];
    let min = 0,
      end = max;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(rd[i]) < 0.00001) {
        if (Math.abs(ro[i]) > ext[i]) return max;
      } else {
        const a = (-ext[i] - ro[i]) / rd[i],
          c = (ext[i] - ro[i]) / rd[i];
        min = Math.max(min, Math.min(a, c));
        end = Math.min(end, Math.max(a, c));
        if (end < min) return max;
      }
    }
    return min;
  }
  function draw(
    time: number,
    dt: number,
    reduced: boolean,
    room?: Building,
    descent = 0,
  ) {
    const indoor = !!room;
    const apartment = !!room?.cottage;
    ambient.color.setHex(apartment ? 0xfffefa : 0xffe2ed);
    ambient.groundColor.setHex(apartment ? 0xe1e4ee : 0xaf8a99);
    ambient.intensity = apartment ? 2.36 : 1.77;
    sun.intensity = apartment ? 0.82 : 2.28;
    const base = floor(position);
    actor.root.position.set(position.x, base + 0.018, position.z);
    const gesture = room?.cottage?.tick(
      time,
      dt,
      position,
      pose.dogAction,
      pose.use ?? 0,
      reduced,
    );
    // Stroke with the arm nearest the camera so the body never hides the hand.
    if (
      gesture &&
      pose.dogAction === "pet" &&
      Math.sin(view.yaw - pose.heading) > 0
    )
      gesture.hands = [undefined, gesture.hands[0]];
    actor.pose(
      time,
      pose.stride,
      pose.heading,
      pose.moving,
      pose.lift,
      gesture ?? room?.animate(pose.use ?? 0),
      reduced,
    );
    const distance = indoor
      ? Math.max(3.2, view.distance * 0.575) *
        (room?.cottage ? clamp(0.68 / camera.aspect, 1, 1.32) : 1)
      : view.distance;
    if (snap || reduced) {
      framing = 0;
      Object.assign(orbit, view, { distance });
    } else {
      // A temporary side view keeps the hands readable without changing movement controls.
      framing =
        pose.use !== null
          ? MathUtils.smoothstep(pose.use, 0, 0.44)
          : MathUtils.damp(framing, 0, 3, dt);
      const side = room
        ? angleDelta(
            view.yaw,
            room.cottage ? pose.heading - Math.PI : room.root.rotation.y,
          )
        : 0;
      const angle = room?.cottage
        ? 1.36
        : room?.key === "observatory"
          ? 0.97
          : 1.52;
      const offset =
        pose.dogAction === "feed" && room
          ? angleDelta(room.root.rotation.y - 0.46, view.yaw)
          : (side < -0.03 ? -1 : 1) * Math.max(0, angle - Math.abs(side));
      if (pose.dogAction === "feed" && pose.use !== null)
        framing *= 1 - MathUtils.smoothstep(pose.use, 0.8, 1);
      const turn =
        (view.yaw + framing * offset - orbit.yaw) * (1 - Math.exp(-dt * 16));
      const limit = dt * (framing > 0.01 ? 1.8 : 4);
      orbit.yaw += clamp(turn, -limit, limit);
      const pitch = MathUtils.lerp(
        view.pitch,
        room?.key === "observatory" ? 0.21 : 0.38,
        framing,
      );
      orbit.pitch = MathUtils.damp(orbit.pitch, pitch, 14, dt);
      // Bound relative scale change, including large wheel or trackpad bursts.
      const delta =
        Math.log(distance / orbit.distance) * (1 - Math.exp(-dt * 7));
      orbit.distance *= Math.exp(clamp(delta, -dt * 0.92, dt * 0.92));
    }
    const pitch = MathUtils.lerp(orbit.pitch, 1.12, descent);
    const radius = orbit.distance + descent * 25;
    axis.set(
      Math.sin(orbit.yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(orbit.yaw) * Math.cos(pitch),
    );
    focus.x = position.x;
    focus.z = position.z;
    if (room && room.key !== "observatory" && framing) {
      const target = room.cottage?.worldPoint() ?? room.prop;
      focus.x += (target.x - position.x) * framing * 0.29;
      focus.z += (target.z - position.z) * framing * 0.29;
    }
    const aim =
      base +
      (room?.cottage ? 1.44 - 0.42 * framing : indoor ? 1.44 : 1.57) +
      pose.lift * 0.43;
    focus.y = snap || reduced ? aim : MathUtils.damp(focus.y, aim, 11, dt);
    camera.position.copy(focus).addScaledVector(axis, radius);
    // Lift the camera above rising terrain instead of pushing it toward the player.
    camera.position.y = Math.max(
      camera.position.y,
      height(camera.position.x, camera.position.z) + 0.38,
    );
    axis.subVectors(camera.position, focus).normalize();
    let clear = camera.position.distanceTo(focus);
    if (!descent) {
      for (const b of art.blocks) clear = hit(b, focus, axis, clear);
    }
    // Cut away the front wall even when the camera looks through the open doorway.
    if (room?.cottage) {
      const local = room.root.worldToLocal(position.clone());
      const towardDoor = Math.cos(orbit.yaw - room.root.rotation.y);
      if (towardDoor > 0)
        clear = Math.min(clear, Math.max(1.25, (-local.z - 0.78) / towardDoor));
      if (framing) clear = Math.min(clear, MathUtils.lerp(3.2, 1.3, framing));
    }
    // The tall shelves line both sides of the reading table. Cut them away
    // before their near edges cross the frame as the camera swings around.
    if (room?.key === "library" && framing) {
      clear = MathUtils.lerp(
        clear,
        Math.min(clear, 1.9),
        MathUtils.smoothstep(framing, 0.18, 0.68),
      );
    }
    visibleDepth =
      snap || reduced || clear < visibleDepth || descent
        ? clear
        : MathUtils.damp(visibleDepth, clear, 10, dt);
    art.sightline.normal.copy(axis).negate();
    art.sightline.constant = axis.dot(focus) + visibleDepth;
    snap = false;
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    land.sky.position.copy(camera.position);
    land.animate(time);
    for (const h of houses) {
      const opening = clamp(
        (3.7 - Math.hypot(position.x - h.door.x, position.z - h.door.z)) / 1.24,
        0,
        1,
      );
      // Sliding leaves keep the line of sight clear when the camera
      // is still outside the door, even if the player is already inside.
      h.doors.forEach(
        (door, i) =>
          (door.position.x =
            (i ? 1 : -1) * (1.21 + (room === h ? 1 : opening) * 1.21)),
      );
      h.wheel.rotation.x = time * 0.34;
      if (h.cottage) h.cottage.mirror.visible = room === h;

      h.lamp.intensity = room === h ? (h.cottage ? 8 : 16) : 10;
    }
    renderer.render(scene, camera);
  }
  function project(point: Vector3) {
    const v = point.clone().project(camera);
    if (Math.abs(v.x) > 0.94 || Math.abs(v.y) > 0.91 || Math.abs(v.z) > 1)
      return;
    return { x: ((v.x + 1) * width) / 2, y: ((1 - v.y) * heightPx) / 2 };
  }
  function pick(x: number, y: number) {
    ray.setFromCamera(
      new Vector2((x / width) * 2 - 1, 1 - (y / heightPx) * 2),
      camera,
    );
    const hit = ray
      .intersectObjects([land.ground, ...houses.map((h) => h.root)], true)
      .find(
        ({ point, object }) =>
          object === land.ground || art.sightline.distanceToPoint(point) >= 0,
      );
    if (!hit) return;
    let obj = hit.object;
    while (obj.parent && obj.parent !== scene) obj = obj.parent;
    const house = houses.find((h) => h.root === obj);
    return {
      house,
      point: hit.point,
      computer: hit.object === house?.cottage?.screen,
      bowl: !!house?.cottage?.bowl.getObjectById(hit.object.id),
      dog: !!house?.cottage?.puppy.getObjectById(hit.object.id),
      feature: !!house?.feature.getObjectById(hit.object.id),
    };
  }
  function dispose() {
    canvas.remove();
    for (const house of houses) house.cottage?.dispose();
    scene.traverse((obj) => {
      if (obj instanceof Mesh || obj instanceof Points) {
        obj.geometry.dispose();
        obj.material.dispose();
        if (obj instanceof InstancedMesh) obj.dispose();
      }
    });
    art.dispose();
    sun.shadow.dispose();
    renderer.dispose();
  }
  world.prepend(canvas);
  return {
    canvas,
    houses,
    position,
    pose,
    view,
    houseAt,
    resetCamera,
    draw,
    resize,
    blocked,
    pick,
    project,
    dispose,
  };
}
export type Village = NonNullable<ReturnType<typeof createVillage>>;
