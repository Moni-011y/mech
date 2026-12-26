/// <reference lib="webworker" />
// Runs the OpenCascade reconstruction off the main thread so the page stays responsive.
import { initOC } from './occ';
import { buildFromViewsAsync, type ReconInput } from './solidFromViews';

self.onmessage = async (e: MessageEvent<ReconInput>) => {
  try {
    await initOC();
    const r = await buildFromViewsAsync(e.data);
    self.postMessage({ ok: true, result: r });
  } catch (err) {
    self.postMessage({ ok: false, error: (err as Error).message || String(err), stack: (err as Error).stack });
  }
};
