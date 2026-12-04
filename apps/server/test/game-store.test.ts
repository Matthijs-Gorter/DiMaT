import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import type { GameAction, GameSettings } from '@dimat/engine';
import { GameStore } from '../src/game-store.js';

const settings = { playerCount: 3 } as unknown as GameSettings;
const meta = { id: 'room-1', seed: 7, settings, seats: [{ playerId: 'p0' }], lifecycle: 'started' };
const action = (n: number): GameAction => ({ playerId: `p${n % 3}`, type: 'endTurn' }) as GameAction;

describe('GameStore', () => {
  it('appends actions one row at a time and loads them in order', () => {
    const db = new DatabaseSync(':memory:');
    const store = new GameStore(db);
    store.saveMeta(meta);
    for (let i = 0; i < 5; i++) store.appendAction({ ...meta, lifecycle: i === 4 ? 'finished' : 'started' }, i, action(i));

    expect((db.prepare('SELECT COUNT(*) AS n FROM game_actions').get() as { n: number }).n).toBe(5);
    expect((db.prepare('SELECT actions FROM games').get() as { actions: string }).actions).toBe('[]');
    const [game] = store.loadAll();
    expect(game).toMatchObject({ id: 'room-1', seed: 7, lifecycle: 'finished', seats: [{ playerId: 'p0' }] });
    expect(game && 'actions' in game ? game.actions : []).toEqual([0, 1, 2, 3, 4].map(action));
  });

  it('rejects a duplicate action index without changing the stored game', () => {
    const store = new GameStore(new DatabaseSync(':memory:'));
    store.saveMeta(meta);
    store.appendAction(meta, 0, action(0));
    expect(() => store.appendAction({ ...meta, lifecycle: 'finished' }, 0, action(1))).toThrow();
    const [game] = store.loadAll();
    expect(game).toMatchObject({ lifecycle: 'started', actions: [action(0)] });
  });

  it('migrates a legacy inline action log to the append-only table', () => {
    const db = new DatabaseSync(':memory:');
    db.exec("CREATE TABLE games (id TEXT PRIMARY KEY, seed INTEGER NOT NULL, settings TEXT NOT NULL, actions TEXT NOT NULL, seats TEXT NOT NULL DEFAULT '[]', lifecycle TEXT NOT NULL DEFAULT 'lobby', updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
    db.prepare('INSERT INTO games(id,seed,settings,actions,seats,lifecycle) VALUES(?,?,?,?,?,?)').run('old', 3, JSON.stringify(settings), JSON.stringify([action(0), action(1)]), '[]', 'started');
    const store = new GameStore(db);
    expect(store.loadAll()).toMatchObject([{ id: 'old', actions: [action(0), action(1)] }]);
    store.appendAction({ ...meta, id: 'old', seed: 3 }, 2, action(2));
    expect(new GameStore(db).loadAll()).toMatchObject([{ id: 'old', actions: [action(0), action(1), action(2)] }]);
  });

  it('reports an unreadable row instead of throwing', () => {
    const db = new DatabaseSync(':memory:');
    const store = new GameStore(db);
    db.prepare('INSERT INTO games(id,seed,settings,actions,seats,lifecycle) VALUES(?,?,?,?,?,?)').run('bad', 1, '{not json', '[]', '[]', 'lobby');
    store.saveMeta(meta);
    const loaded = store.loadAll();
    expect(loaded.find(game => game.id === 'bad')).toHaveProperty('error');
    expect(loaded.find(game => game.id === 'room-1')).toHaveProperty('actions');
  });
});
