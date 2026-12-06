import { matches, pick, type Condition } from '../identity/conditions';
import type { Effects, Identity } from '../identity/identity';

/** Text that may vary with who Lilith has become. First matching variant wins; omit `when` for the fallback. */
export interface TextVariant {
  text: string;
  when?: Condition;
}

export interface Choice {
  text: string;
  /** Hidden unless satisfied, so identity can open or close options without ever showing numbers. */
  when?: Condition;
  /** Quiet identity consequences. Never displayed. */
  effects?: Effects;
  setFlags?: string[];
  /** Next node id; omit or null to end the conversation. */
  next?: string | null;
}

export interface DialogueNode {
  text: TextVariant[];
  /** Applied once when the node is entered. */
  effects?: Effects;
  setFlags?: string[];
  choices?: Choice[];
  /** Used when there are no choices: the node to continue to, or null/undefined to end. */
  next?: string | null;
}

export interface DialogueGraph {
  id: string;
  /** Entry points, first match wins - lets revisits and identity pick a different opening. */
  entry: { node: string; when?: Condition }[];
  nodes: Record<string, DialogueNode>;
}

export interface DialogueView {
  text: string;
  choices: string[];
  /** True when there are no choices and the player simply continues. */
  canContinue: boolean;
}

/** Walks a DialogueGraph. Pure state machine: rendering and input live elsewhere. */
export class DialogueRunner {
  private node: DialogueNode | null = null;
  private visible: Choice[] = [];

  constructor(private readonly identity: Identity, readonly graph: DialogueGraph) {
    const entry = pick(identity, graph.entry);
    this.enter(entry?.node ?? null);
  }

  get done(): boolean {
    return this.node === null;
  }

  view(): DialogueView | null {
    if (!this.node) return null;
    const text = pick(this.identity, this.node.text)?.text ?? '';
    return { text, choices: this.visible.map((c) => c.text), canContinue: this.visible.length === 0 };
  }

  /** Pick the i-th currently visible choice. */
  choose(i: number): void {
    const c = this.visible[i];
    if (!this.node || !c) return;
    if (c.effects) this.identity.apply(c.effects);
    c.setFlags?.forEach((f) => this.identity.setFlag(f));
    this.enter(c.next ?? null);
  }

  /** Continue from a node that has no choices. */
  advance(): void {
    if (!this.node || this.visible.length > 0) return;
    this.enter(this.node.next ?? null);
  }

  private enter(id: string | null): void {
    const node = id ? this.graph.nodes[id] : undefined;
    this.node = node ?? null;
    if (!node) {
      this.visible = [];
      return;
    }
    if (node.effects) this.identity.apply(node.effects);
    node.setFlags?.forEach((f) => this.identity.setFlag(f));
    this.visible = (node.choices ?? []).filter((c) => matches(this.identity, c.when));
  }
}
