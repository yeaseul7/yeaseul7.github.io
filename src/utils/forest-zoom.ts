// The static map links and the content dialogs stay usable during loading,
// and on devices that cannot initialise a WebGL2 context.
export function createWindowZoom(
  root: HTMLElement,
  motion: MediaQueryList,
  enter: (link: HTMLAnchorElement) => void,
) {
  let game: ReturnType<typeof import("./forest-game").startGame>;
  let active: HTMLDialogElement | undefined;
  function travel(next?: HTMLDialogElement) {
    // WebGL owns its dialogs so the outgoing room stays visible until black.
    if (game) game.travel(next);
    else {
      if (active !== next) active?.close();
      if (next && !next.open) next.showModal();
    }
    active = next;
  }
  const start = () =>
    import("./forest-game")
      .then((module) => {
        game = module.startGame(root, motion, enter, () => {
          game = undefined;
          active =
            root.querySelector<HTMLDialogElement>("dialog[open]") ?? undefined;
          travel(
            [...root.querySelectorAll<HTMLDialogElement>("dialog")].find(
              (d) =>
                d.dataset.key ===
                (location.hash === "#profile"
                  ? "cottage"
                  : location.hash.slice(1)),
            ),
          );
        });
        game?.travel(active);
      })
      .catch((error) => console.warn("3D 마을을 불러오지 못했습니다.", error));
  // Keep the lightweight illustrated map and direct reading on touch-only devices.
  const touchOnly = matchMedia(
    "(pointer: coarse) and (any-hover: none)",
  ).matches;
  if (touchOnly) {
    const walk = root.querySelector<HTMLButtonElement>(".start-walk")!;
    walk.hidden = false;
    walk.addEventListener(
      "click",
      () => {
        walk.hidden = true;
        void start();
      },
      { once: true },
    );
  }
  return {
    ready: touchOnly ? Promise.resolve() : start(),
    travel,
    visit(link: HTMLAnchorElement) {
      if (game) game.visit(link);
      else enter(link);
    },
  };
}
