package com.galaxydefender;

import java.util.ArrayList;
import java.util.Random;

/**
 * Controls progressive level waves, spawn rates, difficulty scaling, and Boss spawns.
 */
public class LevelManager {
    private final Random random = new Random();

    private int currentLevel = 1;
    private int enemiesRemainingToSpawn;
    private int enemiesDefeatedInLevel;
    private boolean bossActive = false;
    private boolean bossSpawnedForLevel = false;
    private double spawnTimer = 0.8;
    private double levelBannerTimer = 2.4;

    public LevelManager() {
        setupLevel(1);
    }

    public void reset() {
        setupLevel(1);
    }

    private void setupLevel(int level) {
        this.currentLevel = level;
        this.enemiesRemainingToSpawn = 7 + level * 4;
        this.enemiesDefeatedInLevel = 0;
        this.bossActive = false;
        this.bossSpawnedForLevel = false;
        this.spawnTimer = 1.0;
        this.levelBannerTimer = 2.4;
    }

    public void update(double dt, ArrayList<Enemy> enemies, AssetManager assets, int panelWidth) {
        if (levelBannerTimer > 0) {
            levelBannerTimer = Math.max(0.0, levelBannerTimer - dt);
        }

        // Check if current level is complete
        if (enemiesRemainingToSpawn <= 0 && enemies.isEmpty()) {
            if (isBossLevel() && !bossSpawnedForLevel) {
                enemies.add(new BossEnemy(panelWidth / 2.0 - 70, -100, currentLevel, assets));
                bossSpawnedForLevel = true;
                bossActive = true;
                return;
            }
            if (!bossActive || enemies.isEmpty()) {
                setupLevel(currentLevel + 1);
                return;
            }
        }

        if (enemiesRemainingToSpawn > 0) {
            spawnTimer -= dt;
            if (spawnTimer <= 0) {
                spawnWaveEnemy(enemies, assets, panelWidth);
                enemiesRemainingToSpawn--;
                double baseInterval = Math.max(0.42, 1.35 - (currentLevel - 1) * 0.11);
                spawnTimer = baseInterval + random.nextDouble() * 0.35;
            }
        }
    }

    private void spawnWaveEnemy(ArrayList<Enemy> enemies, AssetManager assets, int panelWidth) {
        double spawnX = 40 + random.nextDouble() * Math.max(100, panelWidth - 110);
        Enemy.EnemyType type = pickEnemyTypeForLevel();
        enemies.add(new Enemy(spawnX, -55, type, currentLevel, assets));
    }

    private Enemy.EnemyType pickEnemyTypeForLevel() {
        double r = random.nextDouble();
        if (currentLevel == 1) {
            return r < 0.7 ? Enemy.EnemyType.SCOUT : Enemy.EnemyType.ZIGZAG;
        }
        if (currentLevel == 2) {
            if (r < 0.45) return Enemy.EnemyType.SCOUT;
            if (r < 0.80) return Enemy.EnemyType.ZIGZAG;
            return Enemy.EnemyType.SNIPER;
        }
        if (r < 0.30) return Enemy.EnemyType.SCOUT;
        if (r < 0.58) return Enemy.EnemyType.ZIGZAG;
        if (r < 0.82) return Enemy.EnemyType.SNIPER;
        return Enemy.EnemyType.BOMBER;
    }

    public void notifyEnemyDefeated(Enemy enemy) {
        enemiesDefeatedInLevel++;
        if (enemy instanceof BossEnemy) {
            bossActive = false;
        }
    }

    public boolean isBossLevel() {
        return currentLevel % 3 == 0;
    }

    public int getCurrentLevel() { return currentLevel; }
    public double getLevelBannerTimer() { return levelBannerTimer; }
    public boolean isBossActive() { return bossActive; }
    public int getEnemiesDefeatedInLevel() { return enemiesDefeatedInLevel; }
}
