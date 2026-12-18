/** Lazy-loads the OpenCascade WASM kernel (about 20 MB, only when a drawing is reconstructed). */
let ready: Promise<void> | null = null;
export function initOC(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const [{ setOC }, oc, wasm] = await Promise.all([import('replicad'), import('replicad-opencascadejs'), import('replicad-opencascadejs/wasm?url')]);
      const init = oc.default as unknown as (o: { locateFile: () => string }) => Promise<Parameters<typeof setOC>[0]>;
      setOC(await init({ locateFile: () => wasm.default }));
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}
