import Phaser from 'phaser';
import { UI_EVENTS, uiBus } from '../core/events';
import type { DialogueView } from '../interaction/dialogue';

const FONT = 'Georgia, serif';
const INK = '#e4d6b4';
const DIM = '#a8987a';
const GOLD = 0xc9b27a;

/** Contextual prompt button and readable dialogue panel. Touch-first: every action is a large tap target. */
export class InteractionUI {
  private prompt!: Phaser.GameObjects.Container;
  private promptLabel!: Phaser.GameObjects.Text;
  private panel: Phaser.GameObjects.Container | null = null;
  private view: DialogueView | null = null;
  private label: string | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly touch: boolean,
    private readonly onDialogueOpen: (open: boolean) => void,
  ) {
    this.buildPrompt();
    uiBus.on(UI_EVENTS.prompt, this.setPrompt, this);
    uiBus.on(UI_EVENTS.dialogue, this.setDialogue, this);
    scene.scale.on('resize', this.layout, this);
    scene.events.once('shutdown', () => {
      uiBus.off(UI_EVENTS.prompt, this.setPrompt, this);
      uiBus.off(UI_EVENTS.dialogue, this.setDialogue, this);
      scene.scale.off('resize', this.layout, this);
    });
  }

  private get fontSize(): number {
    const { width, height } = this.scene.scale;
    return Math.round(Phaser.Math.Clamp(Math.min(width, height * 1.6) / 46, 15, 22));
  }

  private buildPrompt(): void {
    const s = this.scene;
    const bg = s.add.graphics();
    this.promptLabel = s.add.text(0, 0, '', { fontFamily: FONT, fontSize: '18px', color: INK, align: 'center' }).setOrigin(0.5);
    this.prompt = s.add.container(0, 0, [bg, this.promptLabel]).setDepth(50).setVisible(false);
    this.prompt.setData('bg', bg);
    this.layout();
  }

  private drawPrompt(): void {
    const bg = this.prompt.getData('bg') as Phaser.GameObjects.Graphics;
    const text = this.touch ? this.label ?? '' : `[E]  ${this.label ?? ''}`;
    const fs = this.fontSize;
    this.promptLabel.setFontSize(fs).setText(text);
    const w = this.promptLabel.width + 44;
    const h = Math.max(this.promptLabel.height + 26, this.touch ? 56 : 40);
    bg.clear().fillStyle(0x120c0f, 0.82).fillRoundedRect(-w / 2, -h / 2, w, h, 14).lineStyle(1.5, GOLD, 0.7).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
    this.prompt.setSize(w, h).setInteractive({ useHandCursor: true });
    this.prompt.off('pointerdown');
    this.prompt.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      uiBus.emit(UI_EVENTS.interact);
    });
  }

  private setPrompt(label: string | null): void {
    this.label = label;
    if (label && !this.view) this.drawPrompt();
    this.prompt.setVisible(!!label && !this.view);
    if (!label || this.view) this.prompt.disableInteractive();
  }

  private setDialogue(view: DialogueView | null): void {
    const wasOpen = this.view !== null;
    this.view = view;
    this.panel?.destroy(true);
    this.panel = null;
    if (view) {
      this.prompt.setVisible(false).disableInteractive();
      this.renderPanel(view);
    }
    if (wasOpen !== (view !== null)) this.onDialogueOpen(view !== null);
  }

  private renderPanel(view: DialogueView): void {
    const s = this.scene;
    const { width, height } = s.scale;
    const fs = this.fontSize;
    const pw = Math.min(width - 24, 760);
    const pad = Math.round(fs * 1.1);
    const text = s.add
      .text(0, 0, view.text, { fontFamily: FONT, fontSize: `${fs}px`, color: INK, wordWrap: { width: pw - pad * 2 }, lineSpacing: Math.round(fs * 0.35) })
      .setPosition(pad, pad);
    const items: Phaser.GameObjects.GameObject[] = [text];
    let y = pad + text.height + Math.round(fs * 0.9);
    const options = view.canContinue ? ['Continue'] : view.choices;
    options.forEach((label, i) => {
      const num = this.touch || view.canContinue ? '' : `${i + 1}.  `;
      const t = s.add
        .text(pad, 0, `${num}${label}`, {
          fontFamily: FONT,
          fontSize: `${fs}px`,
          color: view.canContinue ? DIM : INK,
          fontStyle: view.canContinue ? 'italic' : 'normal',
          wordWrap: { width: pw - pad * 3 },
          padding: { x: 10, y: this.touch ? 12 : 7 },
        })
        .setPosition(pad, y);
      const bg = s.add.graphics();
      const hit = (on: boolean) => {
        bg.clear().fillStyle(on ? 0x3a2a24 : 0x1d1416, 0.9).fillRoundedRect(pad - 4, y - 2, pw - pad * 2 + 8, t.height + 4, 10);
        bg.lineStyle(1, GOLD, on ? 0.9 : 0.35).strokeRoundedRect(pad - 4, y - 2, pw - pad * 2 + 8, t.height + 4, 10);
      };
      hit(false);
      t.setInteractive({ useHandCursor: true })
        .on('pointerover', () => hit(true))
        .on('pointerout', () => hit(false))
        .on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, e: Phaser.Types.Input.EventData) => {
          e.stopPropagation();
          if (view.canContinue) uiBus.emit(UI_EVENTS.interact);
          else uiBus.emit(UI_EVENTS.choose, i);
        });
      items.push(bg, t);
      y += t.height + Math.round(fs * 0.5);
    });
    const ph = y + pad * 0.5;
    const frame = s.add.graphics();
    frame.fillStyle(0x0e090b, 0.9).fillRoundedRect(0, 0, pw, ph, 16).lineStyle(1.5, GOLD, 0.6).strokeRoundedRect(0, 0, pw, ph, 16);
    this.panel = s.add.container((width - pw) / 2, Math.max(8, height - ph - Math.max(12, height * 0.03)), [frame, ...items]).setDepth(60);
    this.panel.setData('w', pw);
  }

  private layout(): void {
    const { width, height } = this.scene.scale;
    // bottom-right so it never overlaps the left-side touch stick zone
    this.prompt?.setPosition(width - Math.min(150, width * 0.2) - 16, height - 56);
    if (this.view) this.setDialogue(this.view);
    else if (this.label) this.drawPrompt();
  }
}
