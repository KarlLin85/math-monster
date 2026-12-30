export type StageType = 'input' | 'choice';

export type StarCount = 0 | 1 | 2 | 3;

export interface ScoringConfig {
  max: number;
  wCount: number;
  wTime: number;
}

export interface RatingConfig {
  star1: number;
  star2: number;
  star3: 'full';
}

export interface UnlockConfig {
  nextByStar: number;
}

export interface ExtendConfig {
  mult: number;
  capSec: number;
  perRun: number;
  perDay: number;
  noAdFirstRuns: number;
}

export interface StageConfig {
  id: number;
  name: string;
  type: StageType;
  ref: number;
  count: number;
  timeSec: number;
  unit: string;
}

export interface GameConfig {
  configVersion: string;
  generatorVersion: string;
  scoring: ScoringConfig;
  rating: RatingConfig;
  unlock: UnlockConfig;
  onHideSec: number;
  extend: ExtendConfig;
  stages: StageConfig[];
}

/**
 * 一道题。answer 是判定用的标准字符串；输入长度达到 answer.length 才比对。
 * 选择型用 choice 提交符号本身。
 */
export interface Question {
  stageId: number;
  prompt: string;
  answer: string;
  choices?: readonly string[];
}

export interface SessionResult {
  stageId: number;
  correct: number;
  quota: number;
  remainSec: number;
  durationSec: number;
  score: number;
  stars: StarCount;
  extended: boolean;
  endedBy: 'count' | 'time';
}
