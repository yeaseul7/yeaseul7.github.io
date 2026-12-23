import { tinyForestUrl } from "../data/tiny-forest";
import { MathUtils, Vector3 } from "three";
import type { Building } from "./forest-buildings";
import { angleDelta, createVillage, type Village } from "./forest-world";

const distance = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);

// Click destinations use a short grid search through the same colliders
// as manual movement. Remove intermediate nodes along unobstructed lines.
function findPath({ position, blocked }: Village, target: Vector3) {
  function clear(a: Vector3, b: Vector3) {
    const n = Math.ceil(distance(a, b) / 0.15);
    for (let i = 1; i <= n; i++)
      if (blocked(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n))
        return false;
    return true;
  }
  if (clear(position, target)) return [target];
  const cell = 0.4;
  const queue = [position.clone()];
  const prev = [-1],
    seen = new Set<string>();
  let best = 0;
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (distance(p, target) < distance(queue[best], target)) best = i;
    if (distance(p, target) < cell) break;
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      const v = new Vector3(p.x + dx * cell, 0, p.z + dz * cell);
      const key = Math.round(v.x / cell) + "," + Math.round(v.z / cell);
      if (seen.has(key)) continue;
      seen.add(key);
      if (blocked(v.x, v.z)) continue;
      queue.push(v);
      prev.push(i);
    }
  }
  const points: Vector3[] = [];
  if (clear(queue[best], target)) points.push(target);
  for (let i = best; i > 0; i = prev[i]) points.push(queue[i]);
  const route: Vector3[] = [];
  let from = position;
  while (points.length) {
    const i = points.findIndex((p) => clear(from, p));
    if (i === -1) break;
    from = points[i];
    route.push(from);
    points.length = i;
  }
  return route;
}
type Touch = {
  startX: number;
  startY: number;
  camera: boolean;
  lastX: number;
  lastY: number;
  dragged: boolean;
};
export function startGame(
  root: HTMLElement,
  motion: MediaQueryList,
  enter: (link: HTMLAnchorElement) => void,
  lose: () => void,
) {
  const world = root.querySelector<HTMLElement>(".world")!;
  const village = createVillage(world);
  if (!village) return;
  const game = village;
  const { view, pose, position, houses, blocked } = game;
  // In reduced motion mode the frame loop sleeps until the next input.
  for (const house of houses)
    if (house.cottage) house.cottage.assets.onLoad = wake;
  const locations = houses.map((h) => ({
    h,
    link: root.querySelector<HTMLAnchorElement>(
      ".place[data-key=" + h.key + "]",
    )!,
    dialog: root.querySelector<HTMLDialogElement>(
      "dialog[data-key=" + h.key + "]",
    )!,
  }));
  const menu = root.querySelector("details")!;
  const profile = root.querySelector<HTMLButtonElement>(".profile-tag")!;
  const hearts = root.querySelector<HTMLElement>(".puppy-hearts")!;
  const hint = root.querySelector<HTMLButtonElement>(".interact")!;
  const keys = new Set<string>(),
    pointers = new Map<number, Touch>();
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const stick = new Vector3();
  let pad: HTMLElement | undefined;
  let room: Building | undefined,
    dialog: HTMLDialogElement | undefined,
    near: Building | undefined;
  let route: Vector3[] = [],
    goal: Building | undefined;
  let stepToProp = false,
    exit = false,
    ignoreClick = false;
  let frame = 0,
    previous = 0,
    elapsed = 0,
    jump = 0;
  let landing = 0;
  const fadeOutMs = 360,
    holdMs = 100,
    fadeInMs = 520;
  let transition:
    | {
        next?: HTMLDialogElement;
        start: number;
        switched: boolean;
        from: number;
      }
    | undefined;
  let darkness = 0;
  const reduced = () => motion.matches;
  const reading = () => dialog?.classList.contains("reading") === true;
  function cancelWalk() {
    route = [];
    goal = undefined;
    stepToProp = false;
    pose.dogAction = null;
    exit = false;
  }
  function reset() {
    keys.clear();
    pointers.clear();
    stick.set(0, 0, 0);
    if (pad) pad.hidden = true;
    cancelWalk();
    jump = 0;
    pose.use = null;
    pose.lift = 0;
    pose.moving = false;
  }
  function paused() {
    return (
      transition ||
      pose.use !== null ||
      menu.open ||
      world.inert ||
      document.hidden ||
      reading()
    );
  }
  // Change the player pose, modal and camera together while fully covered.
  function place(next?: HTMLDialogElement) {
    const house = locations.find((o) => o.dialog === next)?.h;
    // A history reversal can arrive after the character crossed the
    // threshold but before the room dialog was opened.
    const old = room ?? game.houseAt(position);
    if (dialog !== next) {
      dialog?.classList.remove("reading", "within-reach");
      dialog?.close();
    }
    room = house;
    dialog = next;
    if (house) {
      house.cottage?.welcome();
      position.copy(house.inside);
      view.yaw = house.root.rotation.y;
      view.pitch = 0.29;
      pose.heading = view.yaw + Math.PI;
      if (!next?.open) next?.showModal();
      if (house.cottage && location.hash === "#profile") openPanel();
    } else if (old) {
      position.copy(old.outside);
      pose.heading = old.root.rotation.y;
      view.yaw = pose.heading + Math.PI;
      view.pitch = 0.14;
      root.querySelector<HTMLElement>(".place:focus")?.blur();
    }
    game.resetCamera();
  }
  function cover(amount: number) {
    darkness = amount;
    if (amount === 0) root.style.removeProperty("--blackout");
    else root.style.setProperty("--blackout", String(amount));
  }
  function travel(next?: HTMLDialogElement) {
    if (!transition && dialog === next) return;
    reset();
    if (reduced() || !previous) {
      transition = undefined;
      place(next);
      cover(0);
    } else {
      // Back/forward during a fade continues from its current brightness.
      transition = {
        next,
        start: performance.now(),
        switched: false,
        from: darkness,
      };
    }
    wake();
  }
  function advanceFade(now: number) {
    if (!transition) return;
    const { next, start, switched } = transition;
    const ms = Math.max(0, now - start);
    if (reduced()) {
      if (!switched) place(next);
      transition = undefined;
      cover(0);
    } else if (!switched) {
      cover(
        MathUtils.lerp(
          transition.from,
          1,
          MathUtils.smoothstep(ms, 0, fadeOutMs),
        ),
      );
      if (ms >= fadeOutMs) {
        place(next);
        transition.switched = true;
        transition.start = now;
      }
    } else {
      cover(1 - MathUtils.smoothstep(ms, holdMs, holdMs + fadeInMs));
      if (!darkness) transition = undefined;
    }
  }
  function visit(link: HTMLAnchorElement) {
    const h = locations.find((o) => o.link === link)!.h;
    if (transition) return;
    if (reduced()) return enter(link);
    reset();
    goal = h;
    route = [...findPath(game, h.outside), h.inside];
    root.classList.add("exploring");
    wake();
  }
  // Limit interaction to the working side of the prop, even for keyboard input.
  // Use one priority order for both the hint and the E key.
  function nearbyAction() {
    if (!room || paused() || stepToProp || pose.dogAction || jump || exit)
      return;
    const cottage = room.cottage;
    if (cottage) {
      if (
        distance(position, cottage.screen.getWorldPosition(new Vector3())) <
        1.85
      )
        return "computer";
      const bowl = distance(position, cottage.serveAt);
      if (bowl < 1.08 && bowl < distance(position, room.action)) return "feed";
      if (distance(position, cottage.worldPoint()) < 1.31) return "pet";
    }
    if (
      distance(position, room.prop) < 1.84 &&
      distance(position, room.action) < 1.15
    )
      return "prop";
  }
  function inReach() {
    return !!nearbyAction();
  }
  function feedDog() {
    if (!room?.cottage || paused() || jump) return;
    reset();
    const target = room.cottage.serveAt;
    pose.dogAction = "feed";
    if (distance(position, target) < 0.055) pose.use = 0;
    else {
      route = findPath(game, target);
      if (!route.length) cancelWalk();
    }
    wake();
  }
  function petDog() {
    if (!room?.cottage || paused() || jump) return;
    reset();
    const dog = room.cottage.worldPoint();
    const delta = position.clone().sub(dog).setY(0);
    if (delta.lengthSq() < 0.001)
      delta.set(Math.sin(view.yaw), 0, Math.cos(view.yaw));
    const target = dog.clone().add(delta.setLength(1.04));
    pose.dogAction = "pet";
    if (
      (reduced() || blocked(target.x, target.z)) &&
      distance(position, dog) < 1.35
    ) {
      pose.use = 0;
      wake();
      return;
    }
    route = findPath(game, target);
    if (!route.length) cancelWalk();
    wake();
  }
  function showProfile() {
    if (!room?.cottage || paused()) return;
    reset();
    dialog?.classList.remove("within-reach");
    openPanel();
    wake();
  }
  function drawCottage(house: Building) {
    if (!house.cottage) return;
    const tag = game.project(house.prop.clone().add(new Vector3(0, 0.63, 0)));
    const action = nearbyAction();
    profile.hidden =
      !tag || !!paused() || !!pose.dogAction || action === "prop";
    if (tag) {
      profile.style.left = tag.x + "px";
      profile.style.top = tag.y + "px";
    }
    const t = pose.use;
    const point = game.project(
      house.cottage.worldPoint().add(new Vector3(0, 1.14, 0)),
    );
    hearts.hidden =
      !point ||
      !pose.dogAction ||
      t === null ||
      t < (pose.dogAction === "feed" ? 0.64 : 0.21);
    if (point && !hearts.hidden) {
      hearts.style.left = point.x + "px";
      hearts.style.top = point.y + "px";
    }
    const label = dialog!.querySelector(".inspect span")!;
    const text =
      action === "computer"
        ? "Tiny Forest 플레이 ↗"
        : action === "feed"
          ? "강아지에게 간식 주기"
          : action === "pet"
            ? "강아지 쓰다듬기"
            : "프로필 보기";
    if (label.textContent !== text) label.textContent = text;
  }
  // Keep the final contact pose while reading. Closing plays the release
  // portion of the same animation before returning control to the player.
  const contact = 0.79;
  function openPanel() {
    if (!dialog || !room) return;
    const panel = dialog.querySelector<HTMLElement>(".panel")!;
    const source = game.project(room.readingPoint());
    panel.style.setProperty(
      "--source-x",
      source ? (source.x / world.clientWidth) * 100 + "%" : "50%",
    );
    panel.style.setProperty(
      "--source-y",
      source ? (source.y / world.clientHeight) * 100 + "%" : "50%",
    );
    dialog.classList.add("reading");
    dialog
      .querySelector<HTMLElement>(".dismiss")!
      .focus({ preventScroll: true });
  }
  function startUse(house: Building) {
    position.copy(house.action);
    pose.moving = false;
    pose.use = 0;
  }
  function read() {
    const action = nearbyAction();
    if (!room || !dialog || !action) return;
    if (action === "feed") return feedDog();
    if (action === "computer") return location.assign(tinyForestUrl);
    if (action === "pet") return petDog();
    if (room.cottage) return showProfile();
    reset();
    dialog.classList.remove("within-reach");
    if (reduced()) openPanel();
    else if (distance(position, room.action) > 0.05) {
      route = findPath(game, room.action);
      stepToProp = route.length > 0;
    } else startUse(room);
    wake();
  }
  function useItem(house: Building, dt: number) {
    if (pose.use === null) return;
    if (pose.dogAction && house.cottage) {
      const dog = house.cottage.worldPoint();
      const feeding = pose.dogAction === "feed";
      const heading = feeding
        ? house.facing +
          house.cottage.turnToDog * MathUtils.smoothstep(pose.use, 0.21, 0.55)
        : Math.atan2(dog.x - position.x, dog.z - position.z);
      pose.heading +=
        angleDelta(heading, pose.heading) *
        (reduced() ? 1 : 1 - Math.exp(-dt * 14));
      pose.use +=
        dt / (feeding ? (reduced() ? 1.8 : 3.3) : reduced() ? 1.25 : 2.25);
      if (pose.use >= 1) {
        pose.use = null;
        pose.dogAction = null;
      }
      return;
    }
    const approaching = pose.use < contact;
    pose.use = Math.min(approaching ? contact : 1, pose.use + dt / 2.35);
    pose.heading +=
      angleDelta(house.facing, pose.heading) * (1 - Math.exp(-dt * 12));
    if (approaching && (pose.use === contact || reduced())) {
      if (reduced()) pose.use = null;
      openPanel();
    } else if (pose.use === 1 || reduced()) {
      pose.use = null;
      restoreFocus();
    }
  }
  function dismiss() {
    if (!dialog || !reading()) return;
    if (room?.cottage && location.hash === "#profile")
      history.replaceState(history.state, "", "#cottage");
    dialog.classList.remove("reading");
    if (pose.use === null || reduced()) {
      pose.use = null;
      restoreFocus();
      if (room?.cottage && !inReach()) {
        profile.hidden = false;
        profile.focus({ preventScroll: true });
      }
    }
    wake();
  }
  function restoreFocus() {
    if (!dialog || !inReach()) return;
    dialog.classList.add("within-reach");
    dialog
      .querySelector<HTMLElement>(".inspect")!
      .focus({ preventScroll: true });
    wake();
  }
  function walkOut() {
    if (!room) return;
    reset();
    exit = true;
    route = [...findPath(game, room.inside), room.outside];
    wake();
  }
  function interact() {
    if (room) read();
    else if (near) visit(locations.find((o) => o.h === near)!.link);
  }

  function update(dt: number) {
    const down = (...names: string[]) => Number(names.some((k) => keys.has(k)));
    view.yaw += dt * 2.15 * (down("KeyQ") - down("KeyR"));
    const u = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft") + stick.x;
    const v = down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp") + stick.z;
    const dir = new Vector3(
      u * Math.cos(view.yaw) + v * Math.sin(view.yaw),
      0,
      v * Math.cos(view.yaw) - u * Math.sin(view.yaw),
    );
    const dest = route[0];
    let amount =
      dt * (room ? 3.75 : down("ShiftLeft", "ShiftRight") || dest ? 7.7 : 5.45);
    if (dest) {
      dir.set(dest.x - position.x, 0, dest.z - position.z);
      amount = Math.min(dir.length(), amount);
      if (goal || exit) {
        const heading = goal ? goal.root.rotation.y : viewForExit();
        const track =
          distance(position, dest) > 2.4 && !room
            ? Math.atan2(-dir.x, -dir.z)
            : heading;
        const turn = angleDelta(track, view.yaw) * (1 - Math.exp(-dt * 4.6));
        view.yaw += MathUtils.clamp(turn, -dt * 1.9, dt * 1.9);
        view.pitch = MathUtils.damp(view.pitch, room ? 0.31 : 0.14, 6, dt);
      }
    }
    function viewForExit() {
      return (room?.root.rotation.y ?? view.yaw - Math.PI) + Math.PI;
    }
    const old = position.clone();
    if (dir.lengthSq() > 0.0001) {
      const delta = dir.normalize().multiplyScalar(amount);
      const n = Math.max(1, Math.ceil(amount / 0.11));
      for (let i = 0; i < n; i++) {
        if (!blocked(position.x + delta.x / n, position.z))
          position.x += delta.x / n;
        if (!blocked(position.x, position.z + delta.z / n))
          position.z += delta.z / n;
      }
      const angle = Math.atan2(dir.x, dir.z);
      pose.heading +=
        angleDelta(angle, pose.heading) *
        (reduced() ? 1 : 1 - Math.exp(-dt * 17));
    }
    const length = distance(position, old);
    pose.moving = length > 1e-4;
    pose.stride += length * 3.1;
    jump = Math.max(0, jump - dt);
    pose.lift = reduced() ? 0 : Math.sin((jump / 0.64) * Math.PI) * 0.6;
    const at = game.houseAt(position);
    if (at !== room) {
      if (at) enter(locations.find((o) => o.h === at)!.link);
      else {
        history.replaceState(null, "", location.pathname + location.search);
        travel();
      }
      return;
    }
    if (dest && distance(position, dest) < 0.055) {
      route.shift();
      if (!route.length) {
        if (
          pose.dogAction &&
          room?.cottage &&
          (pose.dogAction === "feed"
            ? distance(position, room.cottage.serveAt) < 0.06
            : distance(position, room.cottage.worldPoint()) < 1.35)
        ) {
          pose.moving = false;
          pose.use = 0;
          return;
        }
        const inspect = stepToProp;
        cancelWalk();
        if (inspect && room && distance(position, room.action) < 0.06)
          startUse(room);
      }
    } else if (dest && !pose.moving && dt > 0) cancelWalk();
  }
  function draw(now: number) {
    frame = 0;
    if (document.hidden) return;
    const dt = Math.min(0.09, (now - previous) / 1000);
    const animating = pose.use !== null && !reading();
    if (
      !reduced() &&
      !transition &&
      !route.length &&
      !keys.size &&
      !pointers.size &&
      !jump &&
      !animating &&
      dt < 1 / 31
    ) {
      wake();
      return;
    }
    previous = now;
    if (!reduced()) elapsed += dt;
    if (transition) advanceFade(now);
    else if (room && animating) useItem(room, dt);
    else if (!paused()) update(dt);
    const descent =
      landing && !reduced() && world.inert
        ? Math.max(0, 1 - (now - landing) / 2430)
        : 0;
    game.draw(elapsed, dt, reduced(), room, descent * descent);
    near = room
      ? undefined
      : houses.find((h) => distance(position, h.door) < 2.65);
    hint.hidden = !near;
    if (near && hint.dataset.destination !== near.key) {
      hint.dataset.destination = near.key;
      hint.querySelector("span")!.textContent =
        locations.find((o) => o.h === near)!.link.textContent!.trim() +
        " 들어가기";
    }
    for (const { h, link } of locations) {
      const p = game.project(
        h.local(0, 0.35, h.key === "cottage" ? 3.65 : 3.79),
      );
      const show =
        !room &&
        !!p &&
        distance(position, h.door) < 33 &&
        position.clone().sub(h.door).dot(h.outside.clone().sub(h.door)) > 0;
      link.style.visibility = show ? "visible" : "hidden";
      if (p) {
        link.style.left = p.x + "px";
        link.style.top = p.y + "px";
      }
    }
    if (room) {
      drawCottage(room);
      dialog?.classList.toggle("within-reach", inReach());
    }
    if (
      !reduced() ||
      transition ||
      route.length ||
      keys.size ||
      pointers.size ||
      pose.moving ||
      (pose.use !== null && !reading()) ||
      jump
    )
      wake();
  }
  function wake() {
    if (!frame && !abort.signal.aborted) frame = requestAnimationFrame(draw);
  }
  function rotate(x: number, y: number) {
    view.yaw -= x * 0.006;
    view.pitch = MathUtils.clamp(view.pitch + y * 0.004, -0.33, 1.08);
    wake();
  }
  root.addEventListener(
    "pointerdown",
    (e) => {
      ignoreClick = false;
      if (
        paused() ||
        (e.target as HTMLElement).closest("button,.menu,summary,.panel")
      )
        return;
      const camera =
        e.pointerType === "mouse" || e.clientX > world.clientWidth * 0.45;
      pointers.set(e.pointerId, {
        startX: e.clientX,
        lastX: e.clientX,
        startY: e.clientY,
        lastY: e.clientY,
        camera,
        dragged: false,
      });
    },
    options,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.startX,
        dy = e.clientY - p.startY,
        len = Math.hypot(dx, dy);
      if (!p.dragged && len < 5) return;
      if (!p.dragged) (dialog ?? world).setPointerCapture(e.pointerId);
      p.dragged = ignoreClick = true;
      root.classList.add("exploring");
      cancelWalk();
      if (p.camera) rotate(e.clientX - p.lastX, e.clientY - p.lastY);
      else {
        stick.set(dx, 0, dy).divideScalar(Math.max(36, len));
        pad = (dialog ?? world).querySelector<HTMLElement>(".joystick")!;
        pad.hidden = false;
        pad.style.left = p.startX + "px";
        pad.style.top = p.startY + "px";
        pad.style.setProperty("--stick-x", stick.x * 30 + "px");
        pad.style.setProperty("--stick-y", stick.z * 30 + "px");
      }
      p.lastX = e.clientX;
      p.lastY = e.clientY;
      wake();
    },
    options,
  );
  function release(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (!p.camera) {
      stick.set(0, 0, 0);
      if (pad) pad.hidden = true;
    }
    pointers.delete(e.pointerId);
    wake();
  }
  document.addEventListener("pointerup", release, options);
  document.addEventListener("pointercancel", release, options);
  world.addEventListener("dragstart", (e) => e.preventDefault(), options);
  root.addEventListener(
    "contextmenu",
    (e) => {
      if (!paused()) e.preventDefault();
    },
    options,
  );
  root.addEventListener(
    "wheel",
    (e) => {
      if (paused() || e.ctrlKey) return;
      e.preventDefault();
      const pixels =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? world.clientHeight : 1);
      const delta = MathUtils.clamp(pixels * 0.0012, -0.14, 0.14);
      view.distance = MathUtils.clamp(
        view.distance * Math.exp(delta),
        room ? 3.2 / 0.575 : 3.65,
        10.5,
      );
      wake();
    },
    { ...options, passive: false },
  );
  root.addEventListener(
    "click",
    (e) => {
      if (transition || (ignoreClick && e.detail)) {
        e.preventDefault();
        e.stopPropagation();
        ignoreClick = false;
        return;
      }
      if (
        paused() ||
        (e.target as HTMLElement).closest("a,button,.panel,details")
      )
        return;
      const hit = game.pick(e.clientX, e.clientY);
      if (!hit) return;
      if (room) {
        if (hit.house === room && hit.computer)
          return location.assign(tinyForestUrl);
        if (hit.house === room && hit.bowl) return feedDog();
        if (hit.house === room && hit.dog) return petDog();
        if (hit.house === room && hit.feature) {
          if (room.cottage) return showProfile();
          if (inReach()) return read();
          if (stepToProp || jump) return;
          reset();
          route = findPath(game, room.action);
          wake();
          return;
        }
        if (distance(hit.point, room.door) < 1.45) return walkOut();
      } else if (hit.house)
        return visit(locations.find((o) => o.h === hit.house)!.link);
      reset();
      route = findPath(game, hit.point);
      root.classList.add("exploring");
      wake();
    },
    { ...options, capture: true },
  );
  profile.addEventListener("click", showProfile, options);
  hint.addEventListener("click", interact, options);
  for (const { dialog } of locations) {
    dialog.querySelector(".inspect")!.addEventListener("click", read, options);
    dialog
      .querySelector(".dismiss")!
      .addEventListener("click", dismiss, options);
  }
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
      if (
        e.code === "Escape" &&
        transition?.next &&
        !dialog &&
        history.state?.fromForest
      ) {
        e.preventDefault();
        history.back();
        return;
      }
      if (e.code === "Escape") {
        if (stepToProp || pose.dogAction || pose.use !== null)
          e.preventDefault();
        if (reading()) {
          dismiss();
          e.preventDefault();
          return;
        }
        reset();
        return;
      }
      if (paused()) return;
      if (e.code === "KeyE") {
        if (!e.repeat) interact();
      } else if (
        e.code === "Space" &&
        !(e.target as HTMLElement).closest(
          "button:focus-visible,a:focus-visible,summary:focus-visible",
        )
      ) {
        if (!e.repeat && jump === 0 && !stepToProp) jump = 0.64;
      } else if (
        /^(Key[WASDQR]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(
          e.code,
        )
      ) {
        (document.activeElement as HTMLElement)?.blur();
        root.classList.add("exploring");
        cancelWalk();
        keys.add(e.code);
      } else return;
      e.preventDefault();
      wake();
    },
    options,
  );
  document.addEventListener("keyup", (e) => keys.delete(e.code), options);
  window.addEventListener(
    "blur",
    () => {
      if (!reading()) reset();
    },
    options,
  );
  document.addEventListener("visibilitychange", wake, options);
  menu.addEventListener(
    "toggle",
    () => {
      reset();
      wake();
    },
    options,
  );
  motion.addEventListener(
    "change",
    () => {
      if (reduced() && reading()) pose.use = null;
      wake();
    },
    options,
  );
  const resizer = new ResizeObserver(() => {
    game.resize();
    wake();
  });
  resizer.observe(world);
  const sky = new MutationObserver(() => {
    if (root.classList.contains("falling") && !landing)
      landing = performance.now();
    if (!world.inert) landing = 0;
    wake();
  });
  sky.observe(root, { attributes: true, attributeFilter: ["class"] });
  if (root.classList.contains("falling")) landing = performance.now();
  world.classList.add("spatial");
  root.classList.add("playable", "painted");
  game.canvas.addEventListener(
    "webglcontextlost",
    () => {
      abort.abort();
      cancelAnimationFrame(frame);
      resizer.disconnect();
      sky.disconnect();
      cover(0);
      game.dispose();
      world.classList.remove("spatial");
      root.classList.remove("playable", "painted");
      hint.hidden = true;
      for (const { link } of locations) {
        link.style.removeProperty("visibility");
        link.style.removeProperty("left");
        link.style.removeProperty("top");
      }
      lose();
    },
    { once: true },
  );
  wake();
  return { travel, visit };
}
