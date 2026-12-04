import type { DatabaseSync } from 'node:sqlite';
import type { GameAction, GameSettings } from '@dimat/engine';

export interface StoredGameMeta {
  id: string;
  seed: number;
  settings: GameSettings;
  seats: unknown[];
  lifecycle: string;
}

export interface StoredGame extends StoredGameMeta {
  actions: GameAction[];
}

/**
 * SQLite persistence for rooms. Game metadata lives in `games`; the action log is append-only in
 * `game_actions`, so each action costs one small insert instead of rewriting the whole log.
 * Rows written by older versions keep their log in `games.actions` and are migrated on load.
 */
export class GameStore {
  constructor(private readonly db: DatabaseSync) {
    db.exec("CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, seed INTEGER NOT NULL, settings TEXT NOT NULL, actions TEXT NOT NULL, seats TEXT NOT NULL DEFAULT '[]', lifecycle TEXT NOT NULL DEFAULT 'lobby', updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
    db.exec('CREATE TABLE IF NOT EXISTS game_actions (game_id TEXT NOT NULL, idx INTEGER NOT NULL, action TEXT NOT NULL, PRIMARY KEY (game_id, idx))');
  }

  /** Insert or update the metadata row (seed, settings, seats, lifecycle). */
  saveMeta(game: StoredGameMeta): void {
    this.db.prepare("INSERT INTO games(id,seed,settings,actions,seats,lifecycle,updated_at) VALUES(?,?,?,'[]',?,?,CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET seed=excluded.seed,settings=excluded.settings,seats=excluded.seats,lifecycle=excluded.lifecycle,updated_at=CURRENT_TIMESTAMP")
      .run(game.id, game.seed, JSON.stringify(game.settings), JSON.stringify(game.seats), game.lifecycle);
  }

  /** Append action number `index` (0-based) and update the metadata atomically. */
  appendAction(game: StoredGameMeta, index: number, action: GameAction): void {
    this.transaction(() => {
      this.db.prepare('INSERT INTO game_actions(game_id,idx,action) VALUES(?,?,?)').run(game.id, index, JSON.stringify(action));
      this.saveMeta(game);
    });
  }

  /** Every stored game with its full action log, migrating legacy inline logs to `game_actions`. */
  loadAll(): Array<StoredGame | { id: string; error: string }> {
    const rows = this.db.prepare('SELECT id,seed,settings,actions,seats,lifecycle FROM games').all() as Array<{ id: string; seed: number; settings: string; actions: string; seats: string; lifecycle: string }>;
    const select = this.db.prepare('SELECT action FROM game_actions WHERE game_id=? ORDER BY idx');
    return rows.map(row => {
      try {
        const legacy = JSON.parse(row.actions) as GameAction[];
        if (legacy.length) this.migrateLegacy(row.id, legacy);
        const actions = (select.all(row.id) as Array<{ action: string }>).map(entry => JSON.parse(entry.action) as GameAction);
        return { id: row.id, seed: row.seed, settings: JSON.parse(row.settings) as GameSettings, seats: JSON.parse(row.seats) as unknown[], lifecycle: row.lifecycle, actions };
      } catch (error) {
        return { id: row.id, error: error instanceof Error ? error.message : String(error) };
      }
    });
  }

  private migrateLegacy(id: string, actions: GameAction[]): void {
    this.transaction(() => {
      const existing = (this.db.prepare('SELECT COUNT(*) AS n FROM game_actions WHERE game_id=?').get(id) as { n: number }).n;
      if (existing) throw new Error(`game ${id} has both an inline and an append-only action log`);
      const insert = this.db.prepare('INSERT INTO game_actions(game_id,idx,action) VALUES(?,?,?)');
      actions.forEach((action, index) => insert.run(id, index, JSON.stringify(action)));
      this.db.prepare("UPDATE games SET actions='[]' WHERE id=?").run(id);
    });
  }

  private transaction(work: () => void): void {
    this.db.exec('BEGIN');
    try { work(); this.db.exec('COMMIT'); } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }
}
