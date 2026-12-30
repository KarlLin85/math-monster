import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Rng } from '../../assets/scripts/core/Rng.ts';
import { getStage, maxStars, parseConfig, stageCount } from '../../assets/scripts/model/Config.ts';
import { createProgress, isUnlocked, recordRun, totalStars } from '../../assets/scripts/model/Progress.ts';
import { buildQuestionRun } from '../../assets/scripts/model/QuestionGen.ts';
import { questionsToNextStar, rateRun } from '../../assets/scripts/model/Rating.ts';
import { hintAfterSec } from '../../assets/scripts/model/Rules.ts';
import { scoreRun } from '../../assets/scripts/model/Scoring.ts';
import { Session } from '../../assets/scripts/model/Session.ts';
import type { GameConfig, Question } from '../../assets/scripts/model/Types.ts';

const here = dirname(fileURLToPath(import.meta.url));
const config = parseConfig(JSON.parse(readFileSync(join(here, '../../assets/resources/config/stages.json'), 'utf8')));

let failed = 0;
let passed = 0;

function assert(cond: boolean, message: string): void {
  if (cond) {
    passed += 1;
    return;
  }
  failed += 1;
  console.error(`FAIL ${message}`);
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  assert(actual === expected, `${message}: expected ${String(expected)}, got ${String(actual)}`);
}

function fakeQuestions(stageId: number, n: number, answer = '1'): Question[] {
  const out: Question[] = [];
  for (let i = 0; i < n; i++) {
    out.push({ stageId, prompt: `q${i}`, answer });
  }
  return out;
}

function testConfig(cfg: GameConfig): void {
  assertEqual(cfg.configVersion, '2026.12.30-1', 'configVersion');
  assertEqual(cfg.generatorVersion, 'g1', 'generatorVersion');
  assertEqual(stageCount(cfg), cfg.stages.length, 'stageCount from config');
  assertEqual(maxStars(cfg), cfg.stages.length * 3, 'max stars from config');
  assertEqual(getStage(cfg, 10).type, 'choice', 'stage 10 choice');
  assertEqual(getStage(cfg, 11).type, 'choice', 'stage 11 choice');
  assertEqual(getStage(cfg, 36).type, 'choice', 'stage 36 choice');
  assertEqual(getStage(cfg, 1).type, 'input', 'stage 1 input');
  assertEqual(getStage(cfg, 2).count, 16, 'stage 2 count');
  assertEqual(getStage(cfg, 21).count, 6, 'stage 21 count');
  assertEqual(getStage(cfg, 40).count, 5, 'stage 40 count');
  assertEqual(cfg.scoring.wCount, 0.85, 'wCount');
  assertEqual(cfg.scoring.wTime, 0.15, 'wTime');
}

function testScoring(cfg: GameConfig): void {
  const s = cfg.scoring;
  assertEqual(scoreRun(16, 16, 12, 60, s), 88, 'doc example stage 2');
  assertEqual(scoreRun(26, 26, 14, 60, s), 89, 'doc example stage 10');
  assertEqual(scoreRun(5, 6, 4, 75, s), 72, 'doc example stage 21');
  assertEqual(scoreRun(6, 7, 12, 90, s), 75, 'doc example stage 33');
  assertEqual(scoreRun(5, 5, 6, 90, s), 86, 'doc example stage 40');
  assertEqual(scoreRun(8, 16, 0, 60, s), 43, 'half count no time');
}

function testRating(cfg: GameConfig): void {
  const r = cfg.rating;
  assertEqual(rateRun(7, 16, r), 0, 'below 50%');
  assertEqual(rateRun(8, 16, r), 1, 'exactly 50%');
  assertEqual(rateRun(12, 16, r), 1, 'below 80%');
  assertEqual(rateRun(13, 16, r), 2, 'ceil 80% of 16');
  assertEqual(rateRun(16, 16, r), 3, 'full quota');
  assertEqual(rateRun(2, 5, r), 0, 'stage 40 two correct');
  assertEqual(rateRun(3, 5, r), 1, 'stage 40 three correct');
  assertEqual(rateRun(4, 5, r), 2, 'stage 40 four correct');
  assertEqual(rateRun(5, 5, r), 3, 'stage 40 full');
  assertEqual(questionsToNextStar(5, 16, r), 3, 'need 3 more for star 1 on 16');
  assertEqual(questionsToNextStar(16, 16, r), 0, 'full needs 0');
}

function testProgress(cfg: GameConfig): void {
  let state = createProgress(cfg);
  assert(isUnlocked(state, cfg, 1), 'stage 1 unlocked');
  assert(!isUnlocked(state, cfg, 2), 'stage 2 locked at start');
  state = recordRun(state, cfg, 1, 0, 20, false);
  assert(!isUnlocked(state, cfg, 2), '0 star does not unlock');
  assertEqual(state.records[0].stars, 0, '0 star recorded as 0');
  state = recordRun(state, cfg, 1, 1, 50, false);
  assert(isUnlocked(state, cfg, 2), '1 star unlocks next');
  assertEqual(totalStars(state), 1, 'total stars 1');
  state = recordRun(state, cfg, 1, 0, 10, false);
  assertEqual(state.records[0].stars, 1, 'stars never drop');
  assertEqual(state.records[0].bestScore, 50, 'best score kept');
  state = recordRun(state, cfg, 1, 3, 90, true);
  assertEqual(state.records[0].stars, 3, 'extend run still records stars');
  assertEqual(state.records[0].bestScore, 50, 'extend run does not take best score');
}

function testRng(): void {
  const a = new Rng(12345);
  const b = new Rng(12345);
  const c = new Rng(12346);
  assertEqual(a.next(), b.next(), 'same seed first value');
  assert(a.next() !== c.next() || a.next() !== c.next(), 'different seed diverges');
  const seq1 = new Rng(7).shuffle([1, 2, 3, 4, 5, 6]);
  const seq2 = new Rng(7).shuffle([1, 2, 3, 4, 5, 6]);
  assertEqual(seq1.join(','), seq2.join(','), 'shuffle reproducible');
}

function testQuestionRun(): void {
  const stage = getStage(config, 1);
  const factory = (_stage: typeof stage, rng: Rng): Question => {
    const n = rng.int(1, 20);
    return { stageId: 1, prompt: `p${n}`, answer: String(n) };
  };
  const runA = buildQuestionRun(stage, 99, 8, factory);
  const runB = buildQuestionRun(stage, 99, 8, factory);
  assertEqual(runA.map((q) => q.prompt).join(','), runB.map((q) => q.prompt).join(','), 'same seed same run');
  const prompts = new Set(runA.map((q) => q.prompt));
  assertEqual(prompts.size, runA.length, 'run prompts unique');
}

function testSession(cfg: GameConfig): void {
  const stage = getStage(cfg, 2);
  const session = new Session(cfg, 2, fakeQuestions(2, stage.count + 4, '12'));
  assertEqual(session.submit('1').kind, 'incomplete', 'short input waits');
  assertEqual(session.correctCount, 0, 'incomplete does not score');
  assertEqual(session.submit('13').kind, 'wrong', 'wrong stays');
  assertEqual(session.correctCount, 0, 'wrong does not advance count');
  assertEqual(session.current.prompt, 'q0', 'wrong keeps same question');
  assert(session.remainingSec < stage.timeSec - 1.4, 'wrong deducts time');
  const afterWrong = session.remainingSec;
  assertEqual(session.submit('12').kind, 'correct', 'right answer advances');
  assertEqual(session.correctCount, 1, 'correct increments');
  assertEqual(session.current.prompt, 'q1', 'next question after correct');
  session.skip();
  assertEqual(session.correctCount, 1, 'skip does not add correct');
  assert(session.remainingSec <= afterWrong - 3, 'skip deducts 3s');

  const fill = new Session(cfg, 2, fakeQuestions(2, stage.count, '5'));
  for (let i = 0; i < stage.count; i++) {
    fill.tick(1);
    const outcome = fill.submit('5');
    if (i < stage.count - 1) {
      assertEqual(outcome.kind, 'correct', `fill ${i}`);
    } else {
      assertEqual(outcome.kind, 'ended', 'quota ends run');
      assertEqual(outcome.result?.endedBy, 'count', 'ended by count');
      assertEqual(outcome.result?.stars, 3, 'full quota is 3 stars');
    }
  }

  const timed = new Session(cfg, 2, fakeQuestions(2, stage.count + 2, '5'));
  timed.submit('5');
  const end = timed.tick(stage.timeSec);
  assert(end !== null, 'time-up returns result');
  assertEqual(end?.endedBy, 'time', 'ended by time');
  assertEqual(end?.stars, 0, 'one correct of 16 is 0 star');

  const choice = new Session(cfg, 10, fakeQuestions(10, getStage(cfg, 10).count, '>'));
  let threw = false;
  try {
    choice.skip();
  } catch {
    threw = true;
  }
  assert(threw, 'choice stage cannot skip');

  assertEqual(hintAfterSec(3), 6, 'low ref hint floor 6s');
  assertEqual(hintAfterSec(14.4), 21.6, 'high ref hint 1.5x');
}

testConfig(config);
testScoring(config);
testRating(config);
testProgress(config);
testRng();
testQuestionRun();
testSession(config);

if (failed > 0) {
  console.error(`${failed} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`${passed} passed`);
