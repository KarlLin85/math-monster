import type { RatingConfig, StarCount } from './Types';

/**
 * 只看完成量：未满 1 星线为 0，达到 2 星线为 2，答满题量为 3。
 * 3 星不看速度，因为题量本身已按 ref 压进时长。
 */
export function rateRun(correct: number, quota: number, rating: RatingConfig): StarCount {
  if (quota <= 0) {
    throw new Error('rateRun: quota must be positive');
  }
  if (correct >= quota) {
    return 3;
  }
  const ratio = correct / quota;
  if (ratio >= rating.star2) {
    return 2;
  }
  if (ratio >= rating.star1) {
    return 1;
  }
  return 0;
}

/** 到下一颗星还差几题。已满星返回 0。差额给结算/加时文案用，不写死关卡题量。 */
export function questionsToNextStar(correct: number, quota: number, rating: RatingConfig): number {
  const stars = rateRun(correct, quota, rating);
  if (stars >= 3) {
    return 0;
  }
  const targetRatio = stars === 0 ? rating.star1 : stars === 1 ? rating.star2 : 1;
  const needed = stars === 2 ? quota : Math.ceil(targetRatio * quota - 1e-9);
  return Math.max(0, needed - correct);
}
