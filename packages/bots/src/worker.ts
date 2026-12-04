import { parentPort, workerData } from 'node:worker_threads';
import type { GameAction, PlayerView } from '@dimat/engine';
import { chooseHeuristicAction } from './heuristic.js';
import { chooseRandomAction } from './random.js';

type Request = { view: PlayerView; level: 1 | 2; seed: number };

function decide(input: Request): { action?: GameAction; error?: string } {
  try { return { action: input.level === 1 ? chooseRandomAction(input.view, input.seed) : chooseHeuristicAction(input.view) }; }
  catch (error) { return { error: error instanceof Error ? error.message : 'Bot failed' }; }
}

if (workerData) {
  // One-shot mode: a single decision passed as workerData.
  parentPort?.postMessage(decide(workerData as Request));
} else {
  // Long-lived mode: answer `{ id, view, level, seed }` requests; announce readiness once loaded.
  parentPort?.on('message', (request: Request & { id: number }) => parentPort?.postMessage({ id: request.id, ...decide(request) }));
  parentPort?.postMessage({ ready: true });
}
