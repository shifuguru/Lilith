import { describe, expect, it } from 'vitest';
import { gridToScreen, screenToGrid } from './projection';
import { Level } from '../world/level';
import { collides, moveWithCollision } from '../world/collision';
import { directionOf } from '../core/direction';
import { createLevel, createPrimordialBasin } from '../world/areas/primordialBasin';
import { zoneAt } from '../world/areas/areaTypes';
import { footprintOf } from '../world/props';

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

describe('obstacles', () => {
  const level = new Level(['....', '....', '....', '....'], [{ x: 1.5, y: 1.5, w: 1, h: 1 }]);
  it('blocks movement into an obstacle rect and slides along it', () => {
    expect(collides(level, 2, 2, 0.25)).toBe(true);
    expect(collides(level, 0.5, 0.5, 0.25)).toBe(false);
    const p = moveWithCollision(level, 0.5, 1.5, 0.8, 0, 0.25);
    expect(p.x).toBeLessThan(1.0);
    const q = moveWithCollision(level, 0.5, 1.5, 0.8, 0.3, 0.25);
    expect(q.x).toBeLessThan(1.0);
    expect(q.y).toBeCloseTo(1.8);
  });
  it('treats water and chasm tiles as solid', () => {
    const l = new Level(['.w', 'x.']);
    expect(l.isSolid(1, 0)).toBe(true);
    expect(l.isSolid(0, 1)).toBe(true);
    expect(l.isSolid(0, 0)).toBe(false);
  });
});

describe('primordial basin', () => {
  const area = createPrimordialBasin();
  const level = createLevel(area);

  it('is deterministic and spawns in the open', () => {
    expect(createPrimordialBasin().props.length).toBe(area.props.length);
    expect(collides(level, area.spawn.x, area.spawn.y, 0.25)).toBe(false);
  });

  it('derives collision from prop footprints', () => {
    const blockers = area.props.map(footprintOf).filter(Boolean);
    expect(level.obstacles.length).toBe(blockers.length);
    const wall = area.props.find((p) => p.kind === 'wall_x')!;
    expect(collides(level, wall.x, wall.y, 0.1)).toBe(true);
  });

  it('lets Lilith walk from spawn to every landmark', () => {
    const step = 0.25;
    const seen = new Set<string>();
    const queue: [number, number][] = [[area.spawn.x, area.spawn.y]];
    const key = (x: number, y: number) => `${Math.round(x / step)},${Math.round(y / step)}`;
    seen.add(key(area.spawn.x, area.spawn.y));
    while (queue.length) {
      const [x, y] = queue.pop()!;
      for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (seen.has(key(nx, ny)) || collides(level, nx, ny, 0.25)) continue;
        seen.add(key(nx, ny));
        queue.push([nx, ny]);
      }
    }
    const landmarks: [number, number][] = [[30.5, 16.5], [20.5, 20], [10.5, 33], [15.5, 17.5], [34, 33], [11.5, 36.5]];
    for (const [x, y] of landmarks) expect(seen.has(key(x, y)), `landmark ${x},${y}`).toBe(true);
  });

  it('resolves named zones', () => {
    expect(zoneAt(area, 30.5, 14.5).id).toBe('sanctum');
    expect(zoneAt(area, 22.5, 25.5).id).toBe('basin');
  });
});
