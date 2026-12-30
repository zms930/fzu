import type { Snapshot } from "./Live"
export function applyUpdates(prev: Snapshot | undefined, frame: unknown): Snapshot
