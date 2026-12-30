import type { GameConfig, StageConfig, StageType } from './Types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`config: ${label} must be a finite number`);
  }
  return value;
}

function asString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`config: ${label} must be a non-empty string`);
  }
  return value;
}

function asStageType(value: unknown, label: string): StageType {
  if (value === 'input' || value === 'choice') {
    return value;
  }
  throw new Error(`config: ${label} must be input or choice`);
}

function parseStage(raw: unknown, index: number): StageConfig {
  if (!isRecord(raw)) {
    throw new Error(`config: stages[${index}] must be an object`);
  }
  return {
    id: asNumber(raw.id, `stages[${index}].id`),
    name: asString(raw.name, `stages[${index}].name`),
    type: asStageType(raw.type, `stages[${index}].type`),
    ref: asNumber(raw.ref, `stages[${index}].ref`),
    count: asNumber(raw.count, `stages[${index}].count`),
    timeSec: asNumber(raw.timeSec, `stages[${index}].timeSec`),
    unit: asString(raw.unit, `stages[${index}].unit`),
  };
}

export function parseConfig(raw: unknown): GameConfig {
  if (!isRecord(raw)) {
    throw new Error('config: root must be an object');
  }
  if (!isRecord(raw.scoring) || !isRecord(raw.rating) || !isRecord(raw.unlock) || !isRecord(raw.extend)) {
    throw new Error('config: scoring/rating/unlock/extend missing');
  }
  if (!Array.isArray(raw.stages) || raw.stages.length === 0) {
    throw new Error('config: stages must be a non-empty array');
  }
  if (raw.rating.star3 !== 'full') {
    throw new Error('config: rating.star3 must be "full"');
  }

  const stages = raw.stages.map((item, index) => parseStage(item, index));
  for (let i = 0; i < stages.length; i++) {
    if (stages[i].id !== i + 1) {
      throw new Error(`config: stages must be numbered 1..N in order, got id ${stages[i].id} at ${i}`);
    }
    if (stages[i].count <= 0 || stages[i].timeSec <= 0 || stages[i].ref <= 0) {
      throw new Error(`config: stage ${stages[i].id} has non-positive count/time/ref`);
    }
  }

  return {
    configVersion: asString(raw.configVersion, 'configVersion'),
    generatorVersion: asString(raw.generatorVersion, 'generatorVersion'),
    scoring: {
      max: asNumber(raw.scoring.max, 'scoring.max'),
      wCount: asNumber(raw.scoring.wCount, 'scoring.wCount'),
      wTime: asNumber(raw.scoring.wTime, 'scoring.wTime'),
    },
    rating: {
      star1: asNumber(raw.rating.star1, 'rating.star1'),
      star2: asNumber(raw.rating.star2, 'rating.star2'),
      star3: 'full',
    },
    unlock: {
      nextByStar: asNumber(raw.unlock.nextByStar, 'unlock.nextByStar'),
    },
    onHideSec: asNumber(raw.onHideSec, 'onHideSec'),
    extend: {
      mult: asNumber(raw.extend.mult, 'extend.mult'),
      capSec: asNumber(raw.extend.capSec, 'extend.capSec'),
      perRun: asNumber(raw.extend.perRun, 'extend.perRun'),
      perDay: asNumber(raw.extend.perDay, 'extend.perDay'),
      noAdFirstRuns: asNumber(raw.extend.noAdFirstRuns, 'extend.noAdFirstRuns'),
    },
    stages,
  };
}

export function stageCount(config: GameConfig): number {
  return config.stages.length;
}

export function maxStars(config: GameConfig): number {
  return config.stages.length * 3;
}

export function getStage(config: GameConfig, stageId: number): StageConfig {
  const stage = config.stages[stageId - 1];
  if (!stage || stage.id !== stageId) {
    throw new Error(`config: unknown stage ${stageId}`);
  }
  return stage;
}
