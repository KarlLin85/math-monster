/**
 * 各关相同、因此不进关卡表的规则值。来源：核心玩法 v2.2 第 3.3、4.2 节。
 */
export const WRONG_PENALTY_SEC = 1.5;
export const SKIP_PENALTY_SEC = 3;
export const HINT_REF_MULT = 1.5;
export const HINT_MIN_SEC = 6;

export function hintAfterSec(refSec: number): number {
  return Math.max(refSec * HINT_REF_MULT, HINT_MIN_SEC);
}
