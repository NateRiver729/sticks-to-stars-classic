// Undo and redo. Each command knows how to undo and redo itself.
// Commands that can no longer apply (the building is gone, the person left) return false and are skipped.

export interface Command {
  label: string;
  undo: () => boolean;
  redo: () => boolean;
}

export class History {
  private past: Command[] = [];
  private future: Command[] = [];
  constructor(public limit = 100) {}

  push(c: Command) {
    this.past.push(c);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }

  undo(): Command | null {
    while (this.past.length) {
      const c = this.past.pop()!;
      if (c.undo()) { this.future.push(c); return c; }
    }
    return null;
  }

  redo(): Command | null {
    while (this.future.length) {
      const c = this.future.pop()!;
      if (c.redo()) { this.past.push(c); return c; }
    }
    return null;
  }

  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }
  peekUndo() { return this.past[this.past.length - 1]?.label; }
  peekRedo() { return this.future[this.future.length - 1]?.label; }
  clear() { this.past = []; this.future = []; }
}
