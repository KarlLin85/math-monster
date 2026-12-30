import { getStage } from './Config';
import { rateRun } from './Rating';
import { hintAfterSec, SKIP_PENALTY_SEC, WRONG_PENALTY_SEC } from './Rules';
import { scoreRun } from './Scoring';
import type { GameConfig, Question, SessionResult, StageConfig } from './Types';

export type JudgeKind = 'incomplete' | 'correct' | 'wrong' | 'skipped' | 'ended';

export interface JudgeOutcome {
  kind: JudgeKind;
  result?: SessionResult;
}

/**
 * 一局纯状态：双上限、答错留题、换题扣时。不碰节点，时间只靠外部 tick(dt) 推进。
 */
export class Session {
  readonly stage: StageConfig;
  private readonly config: GameConfig;
  private readonly questions: Question[];
  private cursor = 0;
  private correct = 0;
  private remainSec: number;
  private questionElapsed = 0;
  private combo = 0;
  private paused = false;
  private extended = false;
  private extendUsed = 0;
  private endedBy: 'count' | 'time' | null = null;

  constructor(config: GameConfig, stageId: number, questions: readonly Question[]) {
    this.config = config;
    this.stage = getStage(config, stageId);
    if (questions.length < this.stage.count) {
      throw new Error(`session: need at least ${this.stage.count} questions`);
    }
    for (const question of questions) {
      if (question.stageId !== stageId) {
        throw new Error('session: question stage mismatch');
      }
    }
    this.questions = questions.slice();
    this.remainSec = this.stage.timeSec;
  }

  get current(): Question {
    return this.questions[this.cursor];
  }

  get correctCount(): number {
    return this.correct;
  }

  get remainingSec(): number {
    return this.remainSec;
  }

  get comboCount(): number {
    return this.combo;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  get isEnded(): boolean {
    return this.endedBy !== null;
  }

  get usedExtend(): boolean {
    return this.extended;
  }

  skipHintOn(): boolean {
    if (this.stage.type !== 'input' || this.isEnded || this.paused) {
      return false;
    }
    return this.questionElapsed > hintAfterSec(this.stage.ref);
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  tick(dt: number): SessionResult | null {
    if (this.isEnded || this.paused || dt <= 0) {
      return this.isEnded ? this.result() : null;
    }
    this.remainSec -= dt;
    this.questionElapsed += dt;
    if (this.remainSec <= 0) {
      this.remainSec = 0;
      this.endedBy = 'time';
      return this.result();
    }
    return null;
  }

  submit(input: string): JudgeOutcome {
    if (this.isEnded) {
      return { kind: 'ended', result: this.result() };
    }
    const expected = this.current.answer;
    if (input.length < expected.length) {
      return { kind: 'incomplete' };
    }
    if (input === expected) {
      this.correct += 1;
      this.combo += 1;
      if (this.correct >= this.stage.count) {
        this.endedBy = 'count';
        return { kind: 'ended', result: this.result() };
      }
      this.advanceQuestion();
      return { kind: 'correct' };
    }
    this.combo = 0;
    this.applyPenalty(WRONG_PENALTY_SEC);
    if (this.isEnded) {
      return { kind: 'ended', result: this.result() };
    }
    return { kind: 'wrong' };
  }

  skip(): JudgeOutcome {
    if (this.stage.type !== 'input') {
      throw new Error('session: choice stages have no skip');
    }
    if (this.isEnded) {
      return { kind: 'ended', result: this.result() };
    }
    this.combo = 0;
    this.applyPenalty(SKIP_PENALTY_SEC);
    if (this.isEnded) {
      return { kind: 'ended', result: this.result() };
    }
    this.advanceQuestion();
    return { kind: 'skipped' };
  }

  /**
   * 加时只补时间，不改已答对题数。广告与每日次数在 P5/P4，这里只落实时长与一局一次。
   */
  applyExtend(): void {
    if (!this.isEnded || this.endedBy !== 'time') {
      throw new Error('session: extend only after time-up');
    }
    if (this.extendUsed >= this.config.extend.perRun) {
      throw new Error('session: extend already used this run');
    }
    const added = Math.min(this.stage.timeSec * this.config.extend.mult, this.config.extend.capSec);
    this.extendUsed += 1;
    this.extended = true;
    this.endedBy = null;
    this.remainSec = added;
    this.paused = false;
  }

  result(): SessionResult {
    if (this.endedBy === null) {
      throw new Error('session: result before end');
    }
    const remainSec = this.remainSec;
    return {
      stageId: this.stage.id,
      correct: this.correct,
      quota: this.stage.count,
      remainSec,
      durationSec: this.stage.timeSec,
      score: scoreRun(this.correct, this.stage.count, remainSec, this.stage.timeSec, this.config.scoring),
      stars: rateRun(this.correct, this.stage.count, this.config.rating),
      extended: this.extended,
      endedBy: this.endedBy,
    };
  }

  private applyPenalty(seconds: number): void {
    this.remainSec -= seconds;
    if (this.remainSec <= 0) {
      this.remainSec = 0;
      this.endedBy = 'time';
    }
  }

  private advanceQuestion(): void {
    this.cursor += 1;
    this.questionElapsed = 0;
    if (this.cursor >= this.questions.length) {
      throw new Error('session: question pool exhausted');
    }
  }
}
