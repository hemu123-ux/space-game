export type AIAction =
  | 'STRAFE_LEFT'
  | 'STRAFE_RIGHT'
  | 'DIVE_ATTACK'
  | 'EVADE_MANEUVER'
  | 'RAPID_FIRE';

export const AI_ACTIONS: AIAction[] = [
  'STRAFE_LEFT',
  'STRAFE_RIGHT',
  'DIVE_ATTACK',
  'EVADE_MANEUVER',
  'RAPID_FIRE',
];

export interface QTelemetrySnapshot {
  qTableSize: number;
  epsilon: number;
  totalUpdates: number;
  lastState: string;
  lastAction: AIAction;
  lastReward: number;
  activeStateValues: number[];
}

export class QLearningAI {
  private qTable = new Map<string, number[]>();
  private readonly learningRate = 0.25;
  private readonly discountFactor = 0.88;
  private epsilon = 0.35;
  private readonly minEpsilon = 0.08;

  private totalUpdates = 0;
  private lastState = 'ALIGNED_MID_SAFE_HIGH';
  private lastAction: AIAction = 'DIVE_ATTACK';
  private lastReward = 0;

  public reset(): void {
    this.qTable.clear();
    this.epsilon = 0.35;
    this.totalUpdates = 0;
    this.lastState = 'ALIGNED_MID_SAFE_HIGH';
    this.lastAction = 'DIVE_ATTACK';
    this.lastReward = 0;
  }

  public computeState(
    enemyX: number,
    enemyY: number,
    enemyHp: number,
    enemyMaxHp: number,
    playerX: number,
    playerY: number,
    bulletThreat: boolean
  ): string {
    const dx = enemyX - playerX;
    const relX = dx < -45 ? 'LEFT' : dx > 45 ? 'RIGHT' : 'ALIGNED';

    const dy = playerY - enemyY;
    const distY = dy < 180 ? 'CLOSE' : dy < 360 ? 'MID' : 'FAR';

    const threat = bulletThreat ? 'THREAT' : 'SAFE';
    const hpTier = enemyHp / Math.max(1, enemyMaxHp) < 0.45 ? 'LOW' : 'HIGH';

    return `${relX}_${distY}_${threat}_${hpTier}`;
  }

  private getRow(state: string): number[] {
    let row = this.qTable.get(state);
    if (!row) {
      row = [0, 0, 0, 0, 0];
      this.qTable.set(state, row);
    }
    return row;
  }

  public selectAction(state: string): AIAction {
    const qValues = this.getRow(state);
    let chosen: AIAction;

    if (Math.random() < this.epsilon) {
      chosen = AI_ACTIONS[Math.floor(Math.random() * AI_ACTIONS.length)];
    } else {
      let bestIdx = 0;
      let bestVal = qValues[0];
      for (let i = 1; i < qValues.length; i++) {
        if (qValues[i] > bestVal) {
          bestVal = qValues[i];
          bestIdx = i;
        }
      }
      chosen = AI_ACTIONS[bestIdx];
    }

    this.lastState = state;
    this.lastAction = chosen;
    return chosen;
  }

  public updateQValue(
    state: string | null,
    action: AIAction,
    reward: number,
    nextState: string
  ): void {
    if (!state) return;
    const currentQs = this.getRow(state);
    const nextQs = this.getRow(nextState);
    const maxNextQ = Math.max(...nextQs);
    const idx = AI_ACTIONS.indexOf(action);
    const oldQ = currentQs[idx];

    currentQs[idx] =
      oldQ + this.learningRate * (reward + this.discountFactor * maxNextQ - oldQ);

    this.totalUpdates++;
    this.lastReward = reward;
    if (this.epsilon > this.minEpsilon) {
      this.epsilon = Math.max(this.minEpsilon, this.epsilon - 0.0008);
    }
  }

  public getSnapshot(): QTelemetrySnapshot {
    return {
      qTableSize: this.qTable.size,
      epsilon: this.epsilon,
      totalUpdates: this.totalUpdates,
      lastState: this.lastState,
      lastAction: this.lastAction,
      lastReward: this.lastReward,
      activeStateValues: [...this.getRow(this.lastState)],
    };
  }
}
