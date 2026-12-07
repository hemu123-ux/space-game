package com.galaxydefender;

import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * Manages player scoring, combo streaks, multipliers, and persistent high score storage.
 */
public class ScoreManager {
    private static final String HIGH_SCORE_FILE = "highscore.dat";

    private int score = 0;
    private int highScore = 0;
    private int comboCount = 0;
    private double comboTimer = 0.0;
    private double scoreBoostTimer = 0.0;
    private int enemiesDefeated = 0;

    public ScoreManager() {
        loadHighScore();
    }

    public void resetSession() {
        score = 0;
        comboCount = 0;
        comboTimer = 0.0;
        scoreBoostTimer = 0.0;
        enemiesDefeated = 0;
    }

    public void update(double dt) {
        if (comboTimer > 0) {
            comboTimer -= dt;
            if (comboTimer <= 0) {
                comboTimer = 0;
                comboCount = 0;
            }
        }
        if (scoreBoostTimer > 0) {
            scoreBoostTimer = Math.max(0.0, scoreBoostTimer - dt);
        }
    }

    public int addKillScore(int basePoints) {
        comboCount++;
        comboTimer = 3.5;
        enemiesDefeated++;

        int multiplier = getMultiplier();
        int earned = basePoints * multiplier;
        addRawScore(earned);
        return earned;
    }

    public void addRawScore(int points) {
        score += points;
        if (score > highScore) {
            highScore = score;
            saveHighScore();
        }
    }

    public void activateMultiplierBoost(double durationSeconds) {
        scoreBoostTimer = Math.max(scoreBoostTimer, durationSeconds);
    }

    public int getMultiplier() {
        int comboMult = 1 + Math.min(4, comboCount / 3);
        return scoreBoostTimer > 0 ? comboMult * 2 : comboMult;
    }

    private void loadHighScore() {
        File file = new File(HIGH_SCORE_FILE);
        if (!file.exists()) return;
        try (DataInputStream dis = new DataInputStream(new FileInputStream(file))) {
            highScore = Math.max(0, dis.readInt());
        } catch (IOException ignored) {
            highScore = 0;
        }
    }

    private void saveHighScore() {
        try (DataOutputStream dos = new DataOutputStream(new FileOutputStream(HIGH_SCORE_FILE))) {
            dos.writeInt(highScore);
        } catch (IOException ignored) {
            // Ignore write error in restricted environments
        }
    }

    public int getScore() { return score; }
    public int getHighScore() { return highScore; }
    public int getComboCount() { return comboCount; }
    public double getComboTimer() { return comboTimer; }
    public double getScoreBoostTimer() { return scoreBoostTimer; }
    public int getEnemiesDefeated() { return enemiesDefeated; }
}
