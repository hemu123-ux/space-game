package com.galaxydefender;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.util.ArrayList;
import java.util.Random;

/**
 * Base alien enemy class supporting multiple movement archetypes and Q-Learning adaptive AI.
 */
public class Enemy extends GameObject {
    public enum EnemyType {
        SCOUT,
        ZIGZAG,
        SNIPER,
        BOMBER
    }

    protected final EnemyType type;
    protected final AssetManager assetManager;
    protected final Random random = new Random();

    protected int hp;
    protected int maxHp;
    protected int scoreValue;
    protected int contactDamage;
    protected double baseSpeed;
    protected double age = 0.0;
    protected double fireTimer;
    protected double aiTimer = 0.15;
    protected double hitFlashTimer = 0.0;

    protected String currentState;
    protected EnemyAI.AIAction currentAction = EnemyAI.AIAction.DIVE_ATTACK;

    public Enemy(double x, double y, EnemyType type, int level, AssetManager assetManager) {
        super(x, y, getSizeForType(type), getSizeForType(type));
        this.type = type;
        this.assetManager = assetManager;

        double levelScale = 1.0 + (level - 1) * 0.16;
        switch (type) {
            case SCOUT -> {
                this.maxHp = (int) Math.round(35 * levelScale);
                this.baseSpeed = 125 * (1.0 + (level - 1) * 0.08);
                this.scoreValue = 100;
                this.contactDamage = 18;
                this.fireTimer = 1.4 + random.nextDouble();
            }
            case ZIGZAG -> {
                this.maxHp = (int) Math.round(45 * levelScale);
                this.baseSpeed = 110 * (1.0 + (level - 1) * 0.08);
                this.scoreValue = 140;
                this.contactDamage = 22;
                this.fireTimer = 1.6 + random.nextDouble();
            }
            case SNIPER -> {
                this.maxHp = (int) Math.round(55 * levelScale);
                this.baseSpeed = 85 * (1.0 + (level - 1) * 0.07);
                this.scoreValue = 180;
                this.contactDamage = 20;
                this.fireTimer = 1.1 + random.nextDouble() * 0.8;
            }
            default -> { // BOMBER
                this.maxHp = (int) Math.round(90 * levelScale);
                this.baseSpeed = 75 * (1.0 + (level - 1) * 0.06);
                this.scoreValue = 230;
                this.contactDamage = 30;
                this.fireTimer = 1.9 + random.nextDouble();
            }
        }
        this.hp = this.maxHp;
    }

    private static double getSizeForType(EnemyType type) {
        return switch (type) {
            case SCOUT -> 40;
            case ZIGZAG -> 42;
            case SNIPER -> 44;
            case BOMBER -> 50;
        };
    }

    @Override
    public void update(double dt) {
        age += dt;
        if (hitFlashTimer > 0) hitFlashTimer = Math.max(0.0, hitFlashTimer - dt);
        x += velocityX * dt;
        y += velocityY * dt;
    }

    public void updateAI(
            double dt,
            Player player,
            ArrayList<Bullet> bullets,
            EnemyAI ai,
            int panelWidth,
            int panelHeight
    ) {
        boolean bulletThreat = detectIncomingBullet(bullets);
        aiTimer -= dt;

        if (aiTimer <= 0) {
            aiTimer = 0.34;
            String nextState = ai.computeState(
                    getCenterX(), getCenterY(), hp, maxHp,
                    player.getCenterX(), player.getCenterY(), bulletThreat
            );

            if (currentState != null) {
                double reward = evaluateStepReward(player, bulletThreat);
                ai.updateQValue(currentState, currentAction, reward, nextState);
            }

            currentState = nextState;
            currentAction = ai.selectAction(nextState);
        }

        applyMovementPattern(dt, player, panelWidth);
        update(dt);

        if (y > panelHeight + 60) {
            active = false;
            return;
        }

        fireTimer -= dt;
        if (fireTimer <= 0 && y > 40 && y < panelHeight - 160) {
            fireAtPlayer(player, bullets);
            fireTimer = (currentAction == EnemyAI.AIAction.RAPID_FIRE)
                    ? 0.85 + random.nextDouble() * 0.4
                    : 1.7 + random.nextDouble() * 0.9;
        }
    }

    private boolean detectIncomingBullet(ArrayList<Bullet> bullets) {
        for (Bullet b : bullets) {
            if (!b.isActive() || b.getOwner() != Bullet.Owner.PLAYER) continue;
            double dx = Math.abs(b.getCenterX() - getCenterX());
            double dy = b.getY() - (y + height);
            if (dx < 55 && dy > 0 && dy < 180) {
                return true;
            }
        }
        return false;
    }

    private double evaluateStepReward(Player player, boolean bulletThreat) {
        double reward = 0.4; // survival reward
        double dx = Math.abs(getCenterX() - player.getCenterX());
        if (dx < 60 && !bulletThreat) {
            reward += 2.5; // good attack alignment
        }
        if (bulletThreat && (currentAction == EnemyAI.AIAction.STRAFE_LEFT
                || currentAction == EnemyAI.AIAction.STRAFE_RIGHT
                || currentAction == EnemyAI.AIAction.EVADE_MANEUVER)) {
            reward += 3.2; // proactive evasion
        }
        if (x < 25 || x > 860) {
            reward -= 2.0; // penalize hugging edge
        }
        return reward;
    }

    protected void applyMovementPattern(double dt, Player player, int panelWidth) {
        double aiVx = 0;
        double aiVy = baseSpeed;

        switch (currentAction) {
            case STRAFE_LEFT -> aiVx = -baseSpeed * 1.25;
            case STRAFE_RIGHT -> aiVx = baseSpeed * 1.25;
            case DIVE_ATTACK -> {
                aiVx = Math.signum(player.getCenterX() - getCenterX()) * baseSpeed * 0.85;
                aiVy = baseSpeed * 1.35;
            }
            case EVADE_MANEUVER -> {
                aiVx = (getCenterX() < panelWidth / 2.0 ? 1 : -1) * baseSpeed * 1.55;
                aiVy = baseSpeed * 0.55;
            }
            case RAPID_FIRE -> {
                aiVx = Math.signum(player.getCenterX() - getCenterX()) * baseSpeed * 0.45;
                aiVy = baseSpeed * 0.65;
            }
        }

        // Combine Q-Learning action with archetype signature motion
        switch (type) {
            case ZIGZAG -> aiVx += Math.sin(age * 5.0) * 115.0;
            case SNIPER -> {
                if (y > 160 && y < 290) {
                    aiVy *= 0.25;
                }
            }
            case BOMBER -> aiVx *= 0.65;
            case SCOUT -> { /* pure reactive pursuit */ }
        }

        velocityX = aiVx;
        velocityY = aiVy;

        if (x <= 10 && velocityX < 0) velocityX = Math.abs(velocityX);
        if (x >= panelWidth - width - 10 && velocityX > 0) velocityX = -Math.abs(velocityX);
    }

    protected void fireAtPlayer(Player player, ArrayList<Bullet> bullets) {
        double cx = getCenterX();
        double cy = y + height;

        if (type == EnemyType.SNIPER) {
            double dx = player.getCenterX() - cx;
            double dy = player.getCenterY() - cy;
            double len = Math.max(1.0, Math.hypot(dx, dy));
            double speed = 340.0;
            bullets.add(new Bullet(cx - 3, cy, (dx / len) * speed, (dy / len) * speed, 6, 12, 16,
                    Bullet.Owner.ENEMY, new Color(251, 191, 36)));
        } else if (type == EnemyType.BOMBER) {
            bullets.add(new Bullet(cx - 10, cy, -55, 250, 7, 12, 18, Bullet.Owner.ENEMY, new Color(249, 115, 22)));
            bullets.add(new Bullet(cx + 4, cy, 55, 250, 7, 12, 18, Bullet.Owner.ENEMY, new Color(249, 115, 22)));
        } else {
            bullets.add(new Bullet(cx - 3, cy, 0, 290, 6, 12, 14, Bullet.Owner.ENEMY, new Color(244, 63, 94)));
        }
    }

    public boolean takeDamage(int dmg, EnemyAI ai) {
        hp -= dmg;
        hitFlashTimer = 0.08;
        if (currentState != null && ai != null) {
            ai.updateQValue(currentState, currentAction, -10.0, currentState);
        }
        if (hp <= 0) {
            hp = 0;
            active = false;
            return true;
        }
        return false;
    }

    @Override
    public void render(Graphics2D g) {
        if (!active) return;

        String key = switch (type) {
            case SCOUT -> "scout";
            case ZIGZAG -> "zigzag";
            case SNIPER -> "sniper";
            case BOMBER -> "bomber";
        };
        BufferedImage sprite = assetManager.getSprite(key);
        if (sprite != null) {
            g.drawImage(sprite, (int) x, (int) y, (int) width, (int) height, null);
        }

        if (hitFlashTimer > 0) {
            g.setColor(new Color(255, 255, 255, 140));
            g.fillOval((int) x, (int) y, (int) width, (int) height);
        }

        // Compact HP bar when damaged
        if (hp < maxHp) {
            int barW = (int) width;
            int barX = (int) x;
            int barY = (int) y - 7;
            g.setColor(new Color(15, 23, 42, 210));
            g.fillRect(barX, barY, barW, 4);
            g.setColor(new Color(244, 63, 94));
            g.fillRect(barX, barY, (int) (barW * ((double) hp / maxHp)), 4);
        }
    }

    public int getScoreValue() { return scoreValue; }
    public int getContactDamage() { return contactDamage; }
    public EnemyType getType() { return type; }
    public int getHp() { return hp; }
    public int getMaxHp() { return maxHp; }
}
