import { Worker } from 'node:worker_threads';

type Reply<T> = { id?: number; ready?: boolean; action?: T; error?: string };
type Job<T> = { id: number; payload: object; resolve: (value: T) => void; reject: (error: Error) => void };
type Slot<T> = { worker: Worker; ready: boolean; job: Job<T> | null; timer: ReturnType<typeof setTimeout> | undefined };

/**
 * A fixed pool of long-lived bot workers. Starting a worker (and loading the bot code through tsx)
 * costs about 90 ms, which used to be paid on every bot decision inside its 500 ms budget.
 * Each worker runs one decision at a time; the budget starts when a decision is handed to a ready
 * worker, not while it waits in the queue. A worker that misses the budget or crashes is replaced.
 */
export class BotWorkerPool<T> {
  private readonly slots: Array<Slot<T>> = [];
  private readonly queue: Array<Job<T>> = [];
  private nextId = 1;
  private closed = false;

  constructor(private readonly spawn: () => Worker, size: number, private readonly budgetMs = 500) {
    for (let i = 0; i < size; i++) this.slots.push(this.start());
  }

  decide(payload: object): Promise<T> {
    if (this.closed) return Promise.reject(new Error('Bot pool is closed'));
    return new Promise((resolve, reject) => { this.queue.push({ id: this.nextId++, payload, resolve, reject }); this.pump(); });
  }

  async close(): Promise<void> {
    this.closed = true;
    for (const job of this.queue.splice(0)) job.reject(new Error('Bot pool is closed'));
    await Promise.all(this.slots.map(slot => { clearTimeout(slot.timer); slot.job?.reject(new Error('Bot pool is closed')); return slot.worker.terminate(); }));
  }

  private start(): Slot<T> {
    const slot: Slot<T> = { worker: this.spawn(), ready: false, job: null, timer: undefined };
    slot.worker.on('message', (reply: Reply<T>) => {
      if (reply.ready) { slot.ready = true; this.pump(); return; }
      const job = slot.job;
      if (!job || reply.id !== job.id) return;
      clearTimeout(slot.timer); slot.job = null;
      if (reply.error) job.reject(new Error(reply.error));
      else if (reply.action !== undefined) job.resolve(reply.action);
      else job.reject(new Error('Bot returned no action'));
      this.pump();
    });
    slot.worker.on('error', (error: unknown) => this.replace(slot, error instanceof Error ? error : new Error(String(error))));
    slot.worker.on('exit', () => { if (!this.closed && this.slots.includes(slot)) this.replace(slot, new Error('Bot worker exited')); });
    return slot;
  }

  private replace(slot: Slot<T>, error: Error): void {
    const index = this.slots.indexOf(slot);
    if (index < 0) return;
    clearTimeout(slot.timer);
    const job = slot.job; slot.job = null;
    this.slots.splice(index, 1);
    void slot.worker.terminate();
    job?.reject(error);
    if (!this.closed) { this.slots.splice(index, 0, this.start()); this.pump(); }
  }

  private pump(): void {
    for (const slot of this.slots) {
      if (!this.queue.length) return;
      if (!slot.ready || slot.job) continue;
      const job = this.queue.shift()!;
      slot.job = job;
      slot.timer = setTimeout(() => this.replace(slot, new Error(`Bot exceeded its ${this.budgetMs} ms decision budget`)), this.budgetMs);
      slot.worker.postMessage({ id: job.id, ...job.payload });
    }
  }
}
