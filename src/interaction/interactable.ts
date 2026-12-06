import type { Condition } from '../identity/conditions';
import type { DialogueGraph } from './dialogue';

/** A thing in the world Lilith can approach and examine. Pure data: place it in an area definition. */
export interface Interactable {
  id: string;
  /** Grid position of the point of interest. */
  x: number;
  y: number;
  /** Distance in tiles within which Lilith can interact. */
  radius: number;
  /** Prompt shown near the player (e.g. "Examine"). */
  prompt: string;
  /** Height in px above the ground for the world marker. */
  markerZ?: number;
  /** Hidden while this condition fails. */
  when?: Condition;
  dialogue: DialogueGraph;
}

/** Flag set the first time an interactable's conversation finishes; used to dim its marker and vary revisits. */
export const examinedFlag = (id: string): string => `examined:${id}`;

/** The closest interactable whose radius contains (x, y), if any. */
export function nearestInteractable(
  list: readonly Interactable[],
  x: number,
  y: number,
  available: (i: Interactable) => boolean = () => true,
): Interactable | null {
  let best: Interactable | null = null;
  let bestD = Infinity;
  for (const i of list) {
    if (!available(i)) continue;
    const d = Math.hypot(i.x - x, i.y - y);
    if (d <= i.radius && d < bestD) {
      best = i;
      bestD = d;
    }
  }
  return best;
}
