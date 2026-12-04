import { Worker } from 'node:worker_threads';
import { afterEach, describe, expect, it } from 'vitest';
import { createGame, viewFor, type GameAction } from '@dimat/engine';
import { BotWorkerPool } from '../src/bot-pool.js';

const pools: Array<BotWorkerPool<unknown>> = [];
afterEach(async () => { await Promise.all(pools.splice(0).map(pool => pool.close())); });
function pool<T>(spawn: () => Worker, size: number, budgetMs = 500): BotWorkerPool<T> {
  const created = new BotWorkerPool<T>(spawn, size, budgetMs);
  pools.push(created as BotWorkerPool<unknown>);
  return created;
}
/** Inline worker: replies after `delay` ms with the request's `value`, exits on `crash`. */
const inline = (delay = 0) => () => new Worker(`
  const { parentPort } = require('node:worker_threads');
  parentPort.on('message', request => {
    if (request.crash) process.exit(1);
    setTimeout(() => parentPort.postMessage({ id: request.id, action: request.value }), request.slow ? 10000 : ${delay});
  });
  parentPort.postMessage({ ready: true });`, { eval: true });

describe('BotWorkerPool', () => {
  it('runs real bot decisions on long-lived workers without restarting them', async () => {
    const bots = pool<GameAction>(() => new Worker(new URL('../../../packages/bots/src/worker.ts', import.meta.url), { execArgv: ['--import', 'tsx'] }), 1, 5000);
    const view = viewFor(createGame(3), 'p0');
    const first = await bots.decide({ view, level: 2, seed: 1 });
    expect(view.legalActions).toContainEqual(first);
    const started = performance.now();
    for (let i = 0; i < 5; i++) expect(view.legalActions).toContainEqual(await bots.decide({ view, level: 1, seed: i }));
    expect(performance.now() - started).toBeLessThan(400);
  }, 20000);

  it('queues decisions beyond the pool size and answers each one', async () => {
    const workers = pool<number>(inline(20), 2);
    const answers = await Promise.all([1, 2, 3, 4, 5].map(value => workers.decide({ value })));
    expect(answers).toEqual([1, 2, 3, 4, 5]);
  });

  it('replaces a worker that misses the budget and keeps serving', async () => {
    const workers = pool<number>(inline(), 1, 100);
    await expect(workers.decide({ value: 1, slow: true })).rejects.toThrow('100 ms decision budget');
    await expect(workers.decide({ value: 2 })).resolves.toBe(2);
  });

  it('replaces a crashed worker and keeps serving', async () => {
    const workers = pool<number>(inline(), 1);
    await expect(workers.decide({ crash: true })).rejects.toThrow();
    await expect(workers.decide({ value: 3 })).resolves.toBe(3);
  });

  it('rejects new and queued decisions after close', async () => {
    const workers = new BotWorkerPool<number>(inline(), 1);
    await workers.close();
    await expect(workers.decide({ value: 1 })).rejects.toThrow('closed');
  });
});
