import { Rng } from '../core/Rng';
import type { Question, StageConfig } from './Types';

export type QuestionFactory = (stage: StageConfig, rng: Rng) => Question;

/**
 * 同一局里按 prompt 去重，并用 seed 决定顺序。
 * 各关具体怎么出题，等知识点范围写进文档后再接到 factories。
 */
export function buildQuestionRun(
  stage: StageConfig,
  seed: number,
  size: number,
  factory: QuestionFactory,
): Question[] {
  if (size <= 0) {
    throw new Error('QuestionGen: size must be positive');
  }
  const rng = new Rng(seed);
  const seen = new Set<string>();
  const out: Question[] = [];
  let guard = 0;
  const guardMax = size * 40;
  while (out.length < size && guard < guardMax) {
    guard += 1;
    const question = factory(stage, rng);
    if (question.stageId !== stage.id) {
      throw new Error('QuestionGen: factory emitted a different stage');
    }
    if (seen.has(question.prompt)) {
      continue;
    }
    seen.add(question.prompt);
    out.push(question);
  }
  if (out.length < size) {
    throw new Error(`QuestionGen: stage ${stage.id} could not fill ${size} unique questions`);
  }
  return rng.shuffle(out);
}
