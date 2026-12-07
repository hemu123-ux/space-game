package com.galaxydefender;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.util.ArrayList;

/**
 * Multi-phase Alien Dreadnought Boss extending Enemy.
 * Demonstrates OOP Inheritance and Polymorphism by overriding movement, firing, and rendering.
 */
public class BossEnemy extends Enemy {
    private final int bossLevel;
    private double sweepPhase = 0.0;
    private double specialAttackTimer = 2.6;

    public BossEnemy(double x, double y, int level, AssetManager assetManager) {
        super(x, y, EnemyType.BOMBER, level, assetManager);
        this.bossLevel = level;
        this.width = 140;
        this.height = 96;
        this.maxHp = 850 + (level * 320);
        this.hp = this.maxHp;
        this.scoreValue = 1500 + (level * 400);
        this.contactDamage = 40;
        this.baseSpeed = 120 + (level * 12);
        this.fireTimer = 1.0;
    }

    public int getPhase() {
        double ratio = (double) hp / maxHp;
        if (ratio > 0.66) return 1;
        if (ratio > 0.33) return 2;
        return 3;
    }

    @Override
    public void updateAI(
            double dt,
            Player player,
            ArrayList<Bullet> bullets,
            EnemyAI ai,
            int panelWidth,
            int panelHeight
    ) {
        sweepPhase += dt * (1.2 + getPhase() * 0.45);
        if (hitFlashTimer > 0) hitFlashTimer = Math.max(0.0, hitFlashTimer - dt);

        // Descend into battle arena
        if (y < 86) {
            y += 95 * dt;
        } else {
            boolean threat = false;
            for (Bullet b : bullets) {
                if (b.isActive() && b.getOwner() == Bullet.Owner.PLAYER
                        && Math.abs(b.getCenterX() - getCenterX()) < 75 && b.getY() - (y + height) < 150) {
                    threat = true;
                    break;
                }
            }
            aiTimer -= dt;
            if (aiTimer <= 0) {
                aiTimer = 0.45;
                String nextState = ai.computeState(getCenterX(), getCenterY(), hp, maxHp,
                        player.getCenterX(), player.getCenterY(), threat);
                if (currentState != null) {
                    ai.updateQValue(currentState, currentAction, threat ? 2.5 : 1.0, nextState);
                }
                currentState = nextState;
                currentAction = ai.selectAction(nextState);
            }

            double aiBias = switch (currentAction) {
                case STRAFE_LEFT, EVADE_MANEUVER -> -90.0;
                case STRAFE_RIGHT -> 90.0;
                default -> 0.0;
            };
            double targetVx = Math.cos(sweepPhase) * baseSpeed + aiBias;
            x += targetVx * dt;
            x = Math.max(20, Math.min(panelWidth - width - 20, x));
        }

        fireTimer -= dt;
        if (fireTimer <= 0) {
            fireAtPlayer(player, bullets);
            fireTimer = Math.max(0.45, 1.15 - getPhase() * 0.22);
        }

        specialAttackTimer -= dt;
        if (specialAttackTimer <= 0) {
            fireRadialBarrage(bullets);
            specialAttackTimer = Math.max(1.8, 3.6 - getPhase() * 0.55);
        }
    }

    @Override
    protected void fireAtPlayer(Player player, ArrayList<Bullet> bullets) {
        double cx = getCenterX();
        double cy = y + height - 8;
        int phase = getPhase();

        double dx = player.getCenterX() - cx;
        double dy = player.getCenterY() - cy;
        double baseAngle = Math.atan2(dy, dx);
        int shots = phase == 1 ? 3 : (phase == 2 ? 5 : 7);
        double spread = 0.16;

        for (int i = 0; i < shots; i++) {
            double angle = baseAngle + (i - (shots - 1) / 2.0) * spread;
            double speed = 290 + phase * 30;
            bullets.add(new Bullet(
                    cx - 4, cy,
                    Math.cos(angle) * speed,
                    Math.sin(angle) * speed,
                    8, 14, 18,
                    Bullet.Owner.ENEMY,
                    new Color(244, 63, 94)
            ));
        }
    }

    private void fireRadialBarrage(ArrayList<Bullet> bullets) {
        double cx = getCenterX();
        double cy = getCenterY();
        int count = 8 + getPhase() * 3;
        for (int i = 0; i < count; i++) {
            double angle = (Math.PI * 2.0 * i) / count;
            double speed = 230.0;
            bullets.add(new Bullet(
                    cx - 4, cy - 4,
                    Math.cos(angle) * speed,
                    Math.sin(angle) * speed,
                    8, 8, 16,
                    Bullet.Owner.ENEMY,
                    new Color(250, 204, 21)
            ));
        }
    }

    @Override
    public void render(Graphics2D g) {
        if (!active) return;

        BufferedImage sprite = assetManager.getSprite("boss");
        if (sprite != null) {
            g.drawImage(sprite, (int) x, (int) y, (int) width, (int) height, null);
        }

        if (hitFlashTimer > 0) {
            g.setColor(new Color(255, 255, 255, 130));
            g.fillRoundRect((int) x, (int) y, (int) width, (int) height, 20, 20);
        }

        // Boss health bar centered at top of arena
        int barW = 360;
        int barH = 12;
        int barX = 270;
        int barY = 58;

        g.setColor(new Color(15, 23, 42, 220));
        g.fillRoundRect(barX, barY, barW, barH, 6, 6);

        double ratio = Math.max(0.0, (double) hp / maxHp);
        Color barColor = getPhase() == 3 ? new Color(239, 68, 68)
                : (getPhase() == 2 ? new Color(245, 158, 11) : new Color(244, 63, 94));
        g.setColor(barColor);
        g.fillRoundRect(barX, barY, (int) (barW * ratio), barH, 6, 6);

        g.setColor(new Color(248, 250, 252, 180));
        g.setStroke(new BasicStroke(1.2f));
        g.drawRoundRect(barX, barY, barW, barH, 6, 6);

        g.setFont(new Font("SansSerif", Font.BOLD, 11));
        g.drawString("DREADNOUGHT MK-" + bossLevel + " · PHASE " + getPhase(), barX + 6, barY - 4);
    }
}
