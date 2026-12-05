import { describe, expect, it } from 'vitest';
import { gridToScreen, screenToGrid } from './projection';
import { Level } from '../world/level';
import { collides, moveWithCollision } from '../world/collision';
import { directionOf } from '../core/direction';

describe('projection', () => {
  it('round-trips grid <-> screen', () => {
    const s = gridToScreen(3.25, 7.5);
    const g = screenToGrid(s.x, s.y);
    expect(g.x).toBeCloseTo(3.25);
    expect(g.y).toBeCloseTo(7.5);
  });
  it('moving +x in grid goes right and down on screen', () => {
    const a = gridToScreen(0, 0);
    const b = gridToScreen(1, 0);
    expect(b.x).toBeGreaterThan(a.x);
    expect(b.y).toBeGreaterThan(a.y);
  });
});

describe('collision', () => {
  const level = new Level(['###', '#.#', '###']);
  it('treats walls and out-of-bounds as solid', () => {
    expect(collides(level, 1.5, 1.5, 0.25)).toBe(false);
    expect(collides(level, 0.5, 0.5, 0.25)).toBe(true);
    expect(collides(level, -5, 1, 0.1)).toBe(true);
  });
  it('blocks movement into walls', () => {
    const p = moveWithCollision(level, 1.5, 1.5, 2, 0, 0.25);
    expect(p.x).toBe(1.5);
  });
  it('slides along a wall', () => {
    const open = new Level(['####', '#..#', '#..#', '####']);
    const p = moveWithCollision(open, 1.5, 1.5, 5, 0.3, 0.25);
    expect(p.x).toBe(1.5);
    expect(p.y).toBeCloseTo(1.8);
  });
});

describe('direction', () => {
  it('snaps to 8 directions', () => {
    expect(directionOf(1, 0)).toBe('E');
    expect(directionOf(0, -1)).toBe('N');
    expect(directionOf(-1, 1)).toBe('SW');
    expect(directionOf(1, -0.3)).toBe('E');
  });
});
