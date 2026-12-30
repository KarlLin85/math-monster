import { maxStars, stageCount } from './Config';
import type { GameConfig, StarCount } from './Types';

export interface StageRecord {
  stars: StarCount;
  bestScore: number;
}

export interface ProgressState {
  records: StageRecord[];
}

export function createProgress(config: GameConfig): ProgressState {
  const records: StageRecord[] = [];
  for (let i = 0; i < stageCount(config); i++) {
    records.push({ stars: 0, bestScore: 0 });
  }
  return { records };
}

export function isUnlocked(state: ProgressState, config: GameConfig, stageId: number): boolean {
  if (stageId < 1 || stageId > stageCount(config)) {
    return false;
  }
  if (stageId === 1) {
    return true;
  }
  return state.records[stageId - 2].stars >= config.unlock.nextByStar;
}

export function totalStars(state: ProgressState): number {
  let sum = 0;
  for (const record of state.records) {
    sum += record.stars;
  }
  return sum;
}

export function progressCap(config: GameConfig): number {
  return maxStars(config);
}

/**
 * 星数只升不降。加时局照常记星，但单局最佳分不进榜，所以 extended 时不改 bestScore。
 */
export function recordRun(
  state: ProgressState,
  config: GameConfig,
  stageId: number,
  stars: StarCount,
  score: number,
  extended: boolean,
): ProgressState {
  if (!isUnlocked(state, config, stageId)) {
    throw new Error(`progress: stage ${stageId} is locked`);
  }
  const records = state.records.map((record) => ({ stars: record.stars, bestScore: record.bestScore }));
  const current = records[stageId - 1];
  if (stars > current.stars) {
    current.stars = stars;
  }
  if (!extended && score > current.bestScore) {
    current.bestScore = score;
  }
  return { records };
}
