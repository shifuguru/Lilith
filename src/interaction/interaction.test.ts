import { describe, expect, it } from 'vitest';
import { Identity } from '../identity/identity';
import { DialogueRunner, type DialogueGraph } from './dialogue';
import { examinedFlag, nearestInteractable } from './interactable';
import { BASIN_INTERACTABLES } from '../world/areas/basinInteractions';
import { createLevel, createPrimordialBasin } from '../world/areas/primordialBasin';
import { BASIN_LIGHT_RESPONSES, lightBoosts } from '../world/responses';
import { collides } from '../world/collision';

const graph: DialogueGraph = {
  id: 't',
  entry: [{ node: 'seen', when: { flags: ['seen'] } }, { node: 'a' }],
  nodes: {
    a: {
      text: [{ text: 'grim', when: { all: { exile: 'strong' } } }, { text: 'plain' }],
      choices: [
        { text: 'kind', effects: { firstWoman: 10 }, next: 'end' },
        { text: 'defy', effects: { exile: 10, unfallen: -5 }, setFlags: ['seen'], next: 'end' },
        { text: 'secret', when: { all: { unfallen: 'faint' } }, next: 'end' },
      ],
    },
    end: { text: [{ text: 'fin' }], next: 'tail' },
    tail: { text: [{ text: 'tail' }] },
    seen: { text: [{ text: 'again' }] },
  },
};

describe('dialogue runner', () => {
  it('applies choice effects quietly and moves through nodes', () => {
    const id = new Identity();
    const r = new DialogueRunner(id, graph);
    expect(r.view()).toEqual({ text: 'plain', choices: ['kind', 'defy'], canContinue: false });
    r.choose(1);
    expect(id.get('exile')).toBe(10);
    expect(id.hasFlag('seen')).toBe(true);
    expect(r.view()?.canContinue).toBe(true);
    r.advance();
    expect(r.view()?.text).toBe('tail');
    r.advance();
    expect(r.done).toBe(true);
  });

  it('never exposes numbers in the view', () => {
    const v = new DialogueRunner(new Identity(), graph).view()!;
    expect(JSON.stringify(v)).not.toMatch(/\d/);
  });

  it('lets identity change the text, open options and pick a different entry', () => {
    const id = new Identity();
    id.apply({ exile: 30, unfallen: 12 });
    const r = new DialogueRunner(id, graph);
    expect(r.view()?.text).toBe('grim');
    expect(r.view()?.choices).toContain('secret');
    id.setFlag('seen');
    expect(new DialogueRunner(id, graph).view()?.text).toBe('again');
  });

  it('ignores choose() with an out-of-range index', () => {
    const id = new Identity();
    const r = new DialogueRunner(id, graph);
    r.choose(7);
    expect(id.get('exile')).toBe(0);
    expect(r.done).toBe(false);
  });
});

describe('basin interactions', () => {
  const area = createPrimordialBasin();
  const level = createLevel(area);

  it('are all reachable: Lilith can stand in range of every one without being inside an obstacle', () => {
    for (const i of BASIN_INTERACTABLES) {
      expect(collides(level, i.x, i.y, 0.25), i.id).toBe(false);
      expect(nearestInteractable(BASIN_INTERACTABLES, i.x, i.y)?.id).toBe(i.id);
    }
    expect(area.interactables).toBe(BASIN_INTERACTABLES);
  });

  it('are out of range from the spawn point', () => {
    expect(nearestInteractable(BASIN_INTERACTABLES, area.spawn.x, area.spawn.y)).toBeNull();
  });

  it('every authored choice only references existing nodes and has a first-visit and revisit entry', () => {
    for (const i of BASIN_INTERACTABLES) {
      const g = i.dialogue;
      expect(g.entry.length).toBeGreaterThanOrEqual(2);
      for (const e of g.entry) expect(g.nodes[e.node], `${i.id}:${e.node}`).toBeDefined();
      for (const n of Object.values(g.nodes)) {
        for (const c of n.choices ?? []) if (c.next) expect(g.nodes[c.next], `${i.id}→${c.next}`).toBeDefined();
        if (n.next) expect(g.nodes[n.next]).toBeDefined();
      }
    }
  });

  it('each choice nudges identity, and a choice leaves different affinities than its siblings', () => {
    const skull = BASIN_INTERACTABLES.find((i) => i.id === 'rejected_skull')!;
    const outcomes = [0, 1, 2, 3].map((n) => {
      const id = new Identity();
      new DialogueRunner(id, skull.dialogue).choose(n);
      return id.snapshot().affinities;
    });
    expect(new Set(outcomes.map((o) => JSON.stringify(o))).size).toBe(4);
  });

  it('colours revisit text by who Lilith has become', () => {
    const pool = BASIN_INTERACTABLES.find((i) => i.id === 'weeping_pool')!;
    const textFor = (setup: (id: Identity) => void): string => {
      const id = new Identity();
      id.setFlag(examinedFlag(pool.id));
      setup(id);
      return new DialogueRunner(id, pool.dialogue).view()!.text;
    };
    const plain = textFor(() => undefined);
    const gentle = textFor((id) => id.apply({ firstWoman: 40 }));
    const defiant = textFor((id) => id.apply({ exile: 40 }));
    expect(new Set([plain, gentle, defiant]).size).toBe(3);
  });

  it('opens an identity-gated option only for the matching Lilith', () => {
    const pool = BASIN_INTERACTABLES.find((i) => i.id === 'weeping_pool')!;
    const fresh = new DialogueRunner(new Identity(), pool.dialogue).view()!;
    const id = new Identity();
    id.apply({ firstWoman: 35 });
    const gentle = new DialogueRunner(id, pool.dialogue).view()!;
    expect(gentle.choices.length).toBe(fresh.choices.length + 1);
  });

  it('can build overlapping identities from several interactions', () => {
    const id = new Identity();
    const pick = (name: string, n: number) =>
      new DialogueRunner(id, BASIN_INTERACTABLES.find((i) => i.id === name)!.dialogue).choose(n);
    pick('weeping_pool', 0); // listen (firstWoman)
    pick('stone_tree', 0); // ear (firstWoman + unfallen)
    pick('sanctum_obelisk', 0); // palm (unfallen)
    pick('broken_gate', 1); // words (unfallen)
    expect(id.strong()).toEqual(expect.arrayContaining(['firstWoman', 'unfallen']));
    expect(id.resonates('exile', 'faint')).toBe(false);
  });
});

describe('world responses', () => {
  it('brightens landmark lights only once an affinity has taken hold', () => {
    const id = new Identity();
    expect(lightBoosts(id, BASIN_LIGHT_RESPONSES).get(0)).toBe(1);
    id.apply({ unfallen: 35 });
    expect(lightBoosts(id, BASIN_LIGHT_RESPONSES).get(0)).toBeGreaterThan(1);
    expect(lightBoosts(id, BASIN_LIGHT_RESPONSES).get(1)).toBe(1);
  });
});
