import type Phaser from 'phaser';
import { UI_EVENTS, uiBus } from '../core/events';
import { lilith } from '../identity';
import { DialogueRunner } from './dialogue';
import { examinedFlag, nearestInteractable, type Interactable } from './interactable';
import { matches } from '../identity/conditions';

/**
 * Connects the world to the interaction/dialogue logic: finds the nearest point of interest,
 * raises the prompt, runs conversations and relays them to the UI scene. Input (keyboard here,
 * touch buttons in UIScene) both end up in the same few methods.
 */
export class InteractionController {
  private runner: DialogueRunner | null = null;
  private current: Interactable | null = null;
  private nearest: Interactable | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly interactables: Interactable[],
  ) {
    const kb = scene.input.keyboard!;
    kb.on('keydown', this.onKey, this);
    uiBus.on(UI_EVENTS.interact, this.interact, this);
    uiBus.on(UI_EVENTS.choose, this.choose, this);
    uiBus.on(UI_EVENTS.close, this.close, this);
    scene.events.once('shutdown', () => {
      kb.off('keydown', this.onKey, this);
      uiBus.off(UI_EVENTS.interact, this.interact, this);
      uiBus.off(UI_EVENTS.choose, this.choose, this);
      uiBus.off(UI_EVENTS.close, this.close, this);
      uiBus.emit(UI_EVENTS.prompt, null);
      uiBus.emit(UI_EVENTS.dialogue, null);
    });
  }

  /** The interactable currently in range (null during a conversation). */
  get target(): Interactable | null {
    return this.runner ? null : this.nearest;
  }

  /** True while a conversation is open; the player should not move. */
  get busy(): boolean {
    return this.runner !== null;
  }

  update(gx: number, gy: number): void {
    if (this.runner) return;
    const near = nearestInteractable(this.interactables, gx, gy, (i) => matches(lilith, i.when));
    if (near === this.nearest) return;
    this.nearest = near;
    uiBus.emit(UI_EVENTS.prompt, near ? near.prompt : null);
  }

  /** Start a conversation with the nearest point of interest, or continue the current one. */
  interact(): void {
    if (this.runner) {
      this.runner.advance();
      this.afterStep();
      return;
    }
    if (!this.nearest) return;
    this.current = this.nearest;
    this.runner = new DialogueRunner(lilith, this.current.dialogue);
    uiBus.emit(UI_EVENTS.prompt, null);
    this.afterStep();
  }

  choose(i: number): void {
    if (!this.runner) return;
    this.runner.choose(i);
    // a decision has been made: the place counts as examined even if Lilith walks away mid-conversation
    if (this.current) lilith.setFlag(examinedFlag(this.current.id));
    this.afterStep();
  }

  /** Walk away mid-conversation. */
  close(): void {
    this.finish(false);
  }

  private afterStep(): void {
    const view = this.runner?.view() ?? null;
    if (!view) {
      this.finish(true);
      return;
    }
    uiBus.emit(UI_EVENTS.dialogue, view);
  }

  private finish(complete: boolean): void {
    if (complete && this.current) lilith.setFlag(examinedFlag(this.current.id));
    this.runner = null;
    this.current = null;
    this.nearest = null; // force the prompt to be re-evaluated next frame
    uiBus.emit(UI_EVENTS.dialogue, null);
  }

  private onKey(e: KeyboardEvent): void {
    if (e.repeat) return;
    if (!this.runner) {
      if (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') this.interact();
      return;
    }
    const view = this.runner.view();
    if (e.key === 'Escape') return this.close();
    if (view?.canContinue && (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter')) return this.interact();
    const n = Number(e.key);
    if (n >= 1 && n <= (view?.choices.length ?? 0)) this.choose(n - 1);
  }
}
