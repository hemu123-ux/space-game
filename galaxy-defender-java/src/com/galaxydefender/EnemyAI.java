package com.galaxydefender;

import java.util.HashMap;
import java.util.Random;

/**
 * Q-Learning Reinforcement Learning Engine for adaptive enemy behavior.
 * Maps discretized game states to Q-values for 5 tactical actions using a HashMap,
 * updating policy dynamically via the Bellman equation based on combat rewards.
 */
public class EnemyAI {
    public enum AIAction {
        STRAFE_LEFT,
        STRAFE_RIGHT,
        DIVE_ATTACK,
        EVADE_MANEUVER,
        RAPID_FIRE
    }

    private final HashMap<String, double[]> qTable = new HashMap<>();
    private final Random random = new Random();

    private final double learningRate = 0.25;   // alpha
    private final double discountFactor = 0.88; // gamma
    private double epsilon = 0.35;              // exploration rate
    private final double minEpsilon = 0.08;

    private int totalUpdates = 0;
    private AIAction lastChosenAction = AIAction.STRAFE_LEFT;
    private double lastReward = 0.0;
    private String lastStateKey = "ALIGNED_MID_SAFE_HIGH";

    public String computeState(
            double enemyX,
            double enemyY,
            int enemyHp,
            int enemyMaxHp,
            double playerX,
            double playerY,
            boolean bulletThreat
    ) {
        double dx = enemyX - playerX;
        String relX;
        if (dx < -45) {
            relX = "LEFT";
        } else if (dx > 45) {
            relX = "RIGHT";
        } else {
            relX = "ALIGNED";
        }

        double dy = playerY - enemyY;
        String distY;
        if (dy < 180) {
            distY = "CLOSE";
        } else if (dy < 360) {
            distY = "MID";
        } else {
            distY = "FAR";
        }

        String threat = bulletThreat ? "THREAT" : "SAFE";
        String hpTier = ((double) enemyHp / Math.max(1, enemyMaxHp)) < 0.45 ? "LOW" : "HIGH";

        return relX + "_" + distY + "_" + threat + "_" + hpTier;
    }

    public synchronized AIAction selectAction(String state) {
        double[] qValues = qTable.computeIfAbsent(state, k -> new double[AIAction.values().length]);
        AIAction chosen;

        if (random.nextDouble() < epsilon) {
            chosen = AIAction.values()[random.nextInt(AIAction.values().length)];
        } else {
            int bestIdx = 0;
            double bestVal = qValues[0];
            for (int i = 1; i < qValues.length; i++) {
                if (qValues[i] > bestVal) {
                    bestVal = qValues[i];
                    bestIdx = i;
                }
            }
            chosen = AIAction.values()[bestIdx];
        }

        lastChosenAction = chosen;
        lastStateKey = state;
        return chosen;
    }

    /**
     * Bellman equation update:
     * Q(s, a) <- Q(s, a) + alpha * (reward + gamma * max_a' Q(s', a') - Q(s, a))
     */
    public synchronized void updateQValue(String state, AIAction action, double reward, String nextState) {
        if (state == null || action == null || nextState == null) return;

        double[] currentQs = qTable.computeIfAbsent(state, k -> new double[AIAction.values().length]);
        double[] nextQs = qTable.computeIfAbsent(nextState, k -> new double[AIAction.values().length]);

        double maxNextQ = nextQs[0];
        for (int i = 1; i < nextQs.length; i++) {
            if (nextQs[i] > maxNextQ) {
                maxNextQ = nextQs[i];
            }
        }

        int idx = action.ordinal();
        double oldQ = currentQs[idx];
        currentQs[idx] = oldQ + learningRate * (reward + discountFactor * maxNextQ - oldQ);

        totalUpdates++;
        lastReward = reward;
        if (epsilon > minEpsilon) {
            epsilon = Math.max(minEpsilon, epsilon - 0.0008);
        }
    }

    public synchronized int getQTableSize() {
        return qTable.size();
    }

    public double getEpsilon() {
        return epsilon;
    }

    public int getTotalUpdates() {
        return totalUpdates;
    }

    public AIAction getLastChosenAction() {
        return lastChosenAction;
    }

    public double getLastReward() {
        return lastReward;
    }

    public String getLastStateKey() {
        return lastStateKey;
    }
}
