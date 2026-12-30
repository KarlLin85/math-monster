import type { ScoringConfig } from './Types';

/**
 * S = max × (wCount × n/N + wTime × tr/T)，四舍五入到整数。
 * tr 按本局原时长 T 计；加时后剩余若超过 T，时间项封顶，避免分数越过满分。
 */
export function scoreRun(
  correct: number,
  quota: number,
  remainSec: number,
  durationSec: number,
  scoring: ScoringConfig,
): number {
  if (quota <= 0 || durationSec <= 0) {
    throw new Error('scoreRun: quota and duration must be positive');
  }
  const countRatio = clamp01(correct / quota);
  const timeRatio = clamp01(remainSec / durationSec);
  const raw = scoring.max * (scoring.wCount * countRatio + scoring.wTime * timeRatio);
  return Math.round(raw);
}

function clamp01(value: number): number {
  if (value < 0) {
    return 0;
  }
  if (value > 1) {
    return 1;
  }
  return value;
}
