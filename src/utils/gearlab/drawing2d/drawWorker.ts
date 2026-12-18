/// <reference lib="webworker" />
// Runs the projection off the main thread so the page stays responsive on large models.
import { initOC } from '../occ';
import { projectMesh, projectStep } from './project';
import type { ProjectionRequest } from './types';

self.onmessage = async (e: MessageEvent<ProjectionRequest>) => {
  try {
    const req = e.data;
    let result;
    if (req.kind === 'step') {
      await initOC();
      result = await projectStep(req.text, req.views);
    } else {
      result = projectMesh(req.positions, req.views);
    }
    self.postMessage({ ok: true, result });
  } catch (err) {
    self.postMessage({ ok: false, error: (err as Error).message || String(err) });
  }
};
