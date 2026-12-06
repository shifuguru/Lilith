import type { Zone } from '../world/areas/areaTypes';

/**
 * Audio hooks. No sound is played yet; a future audio system registers a listener and
 * receives zone ambience changes and footsteps (with the terrain char under the player).
 */
export interface AudioListener {
  onZoneChange?(zone: Zone, previous: Zone | null): void;
  onFootstep?(terrain: string): void;
}

class AudioBus {
  private listeners = new Set<AudioListener>();

  subscribe(l: AudioListener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  zoneChange(zone: Zone, previous: Zone | null): void {
    this.listeners.forEach((l) => l.onZoneChange?.(zone, previous));
  }

  footstep(terrain: string): void {
    this.listeners.forEach((l) => l.onFootstep?.(terrain));
  }
}

export const audioBus = new AudioBus();
