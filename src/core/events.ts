import Phaser from 'phaser';
import type { DialogueView } from '../interaction/dialogue';

/** Scene-to-scene messages (Game <-> UI). Typed wrapper so event names live in one place. */
export const UI_EVENTS = {
  /** Game -> UI: string label of the nearest interactable, or null. */
  prompt: 'ui:prompt',
  /** Game -> UI: current dialogue view, or null when closed. */
  dialogue: 'ui:dialogue',
  /** UI -> Game: player pressed the interact button / tapped Continue. */
  interact: 'ui:interact',
  /** UI -> Game: player chose option at visible index. */
  choose: 'ui:choose',
  /** UI -> Game: player dismissed the dialogue. */
  close: 'ui:close',
} as const;

export interface UiPayloads {
  [UI_EVENTS.prompt]: string | null;
  [UI_EVENTS.dialogue]: DialogueView | null;
  [UI_EVENTS.choose]: number;
}

export const uiBus = new Phaser.Events.EventEmitter();
