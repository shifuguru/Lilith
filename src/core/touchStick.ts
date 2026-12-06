import Phaser from 'phaser';

const RADIUS = 56;
const DEAD_ZONE = 0.25;

/** Floating virtual stick: appears where the left half of the screen is touched. */
export class TouchStick {
  vector = { x: 0, y: 0 };
  /** Disabled while a conversation is open so taps on dialogue never start a drag. */
  private active = true;
  private pointerId: number | null = null;
  private origin = new Phaser.Math.Vector2();
  private readonly gfx: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(1000);
    const input = scene.input;
    input.addPointer(2);
    input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.active || this.pointerId !== null || p.x > scene.scale.width * 0.6) return;
      if (p.event && (p.event as PointerEvent).pointerType === 'mouse') return;
      this.pointerId = p.id;
      this.origin.set(p.x, p.y);
    });
    input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.id === this.pointerId) this.track(p);
    });
    const release = (p: Phaser.Input.Pointer) => {
      if (p.id !== this.pointerId) return;
      this.pointerId = null;
      this.vector = { x: 0, y: 0 };
    };
    input.on('pointerup', release);
    input.on('pointerupoutside', release);
  }

  set enabled(on: boolean) {
    this.active = on;
    if (!on) {
      this.pointerId = null;
      this.vector = { x: 0, y: 0 };
    }
  }

  private track(p: Phaser.Input.Pointer): void {
    const dx = p.x - this.origin.x;
    const dy = p.y - this.origin.y;
    const m = Math.min(Math.hypot(dx, dy) / RADIUS, 1);
    if (m < DEAD_ZONE) {
      this.vector = { x: 0, y: 0 };
    } else {
      const a = Math.atan2(dy, dx);
      this.vector = { x: Math.cos(a), y: Math.sin(a) };
    }
  }

  draw(): void {
    const g = this.gfx.clear();
    if (this.pointerId === null) return;
    const p = this.scene.input.manager.pointers.find((q) => q.id === this.pointerId);
    if (!p) return;
    const dx = p.x - this.origin.x;
    const dy = p.y - this.origin.y;
    const m = Math.min(Math.hypot(dx, dy), RADIUS);
    const a = Math.atan2(dy, dx);
    g.lineStyle(2, 0xc9b27a, 0.5).strokeCircle(this.origin.x, this.origin.y, RADIUS);
    g.fillStyle(0x8a1c2b, 0.6).fillCircle(this.origin.x + Math.cos(a) * m, this.origin.y + Math.sin(a) * m, 22);
  }
}
