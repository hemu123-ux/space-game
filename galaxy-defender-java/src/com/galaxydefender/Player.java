package com.galaxydefender;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.event.KeyEvent;
import java.awt.image.BufferedImage;
import java.util.ArrayList;
import java.util.HashMap;

/**
 * Player-controlled starfighter with health, lives, coins, shield, and upgradeable weapons.
 */
public class Player extends GameObject {
    private final AssetManager assetManager;

    private int health = 100;
    private final int maxHealth = 100;
    private int lives = 3;
    private int coins = 0;
    private int weaponLevel = 1; // 1..4
    private double shieldTimer = 0.0;
    private double invulnerableTimer = 0.0;
    private double fireCooldown = 0.0;
    private final double moveSpeed = 370.0;
    private double thrusterPhase = 0.0;

    public Player(double x, double y, AssetManager assetManager) {
        super(x, y, 48, 48);
        this.assetManager = assetManager;
    }

    public void reset(double startX, double startY) {
        this.x = startX;
        this.y = startY;
        this.health = maxHealth;
        this.lives = 3;
        this.coins = 0;
        this.weaponLevel = 1;
        this.shieldTimer = 0.0;
        this.invulnerableTimer = 1.0;
        this.fireCooldown = 0.0;
        this.active = true;
    }

    @Override
    public void update(double dt) {
        thrusterPhase += dt * 18.0;
        if (shieldTimer > 0) shieldTimer = Math.max(0.0, shieldTimer - dt);
        if (invulnerableTimer > 0) invulnerableTimer = Math.max(0.0, invulnerableTimer - dt);
        if (fireCooldown > 0) fireCooldown = Math.max(0.0, fireCooldown - dt);
    }

    public void updateMovement(double dt, HashMap<Integer, Boolean> keys, int panelWidth, int panelHeight) {
        update(dt);

        double dx = 0;
        double dy = 0;
        if (isKeyDown(keys, KeyEvent.VK_LEFT) || isKeyDown(keys, KeyEvent.VK_A)) dx -= 1;
        if (isKeyDown(keys, KeyEvent.VK_RIGHT) || isKeyDown(keys, KeyEvent.VK_D)) dx += 1;
        if (isKeyDown(keys, KeyEvent.VK_UP) || isKeyDown(keys, KeyEvent.VK_W)) dy -= 1;
        if (isKeyDown(keys, KeyEvent.VK_DOWN) || isKeyDown(keys, KeyEvent.VK_S)) dy += 1;

        if (dx != 0 && dy != 0) {
            double inv = 1.0 / Math.sqrt(2.0);
            dx *= inv;
            dy *= inv;
        }

        velocityX = dx * moveSpeed;
        velocityY = dy * moveSpeed;

        x += velocityX * dt;
        y += velocityY * dt;

        x = Math.max(12, Math.min(panelWidth - width - 12, x));
        y = Math.max(70, Math.min(panelHeight - height - 16, y));
    }

    private boolean isKeyDown(HashMap<Integer, Boolean> keys, int code) {
        return Boolean.TRUE.equals(keys.get(code));
    }

    public boolean tryShoot(ArrayList<Bullet> bullets, ArrayList<Particle> particles, SoundManager sound) {
        if (fireCooldown > 0 || !active) return false;

        double cx = getCenterX();
        double topY = y - 8;
        Color laserColor = switch (weaponLevel) {
            case 1 -> new Color(56, 189, 248);
            case 2 -> new Color(34, 211, 238);
            case 3 -> new Color(250, 204, 21);
            default -> new Color(244, 114, 182);
        };

        switch (weaponLevel) {
            case 1 -> {
                bullets.add(new Bullet(cx - 2.5, topY, 0, -560, 5, 16, 22, Bullet.Owner.PLAYER, laserColor));
                fireCooldown = 0.19;
            }
            case 2 -> {
                bullets.add(new Bullet(cx - 13, topY + 4, 0, -590, 5, 16, 20, Bullet.Owner.PLAYER, laserColor));
                bullets.add(new Bullet(cx + 8, topY + 4, 0, -590, 5, 16, 20, Bullet.Owner.PLAYER, laserColor));
                fireCooldown = 0.17;
            }
            case 3 -> {
                bullets.add(new Bullet(cx - 3, topY, 0, -610, 6, 18, 22, Bullet.Owner.PLAYER, laserColor));
                bullets.add(new Bullet(cx - 14, topY + 6, -95, -580, 5, 15, 18, Bullet.Owner.PLAYER, laserColor));
                bullets.add(new Bullet(cx + 9, topY + 6, 95, -580, 5, 15, 18, Bullet.Owner.PLAYER, laserColor));
                fireCooldown = 0.16;
            }
            default -> {
                bullets.add(new Bullet(cx - 10, topY, -28, -640, 5, 18, 22, Bullet.Owner.PLAYER, laserColor));
                bullets.add(new Bullet(cx + 5, topY, 28, -640, 5, 18, 22, Bullet.Owner.PLAYER, laserColor));
                bullets.add(new Bullet(cx - 18, topY + 8, -145, -580, 5, 14, 18, Bullet.Owner.PLAYER, laserColor));
                bullets.add(new Bullet(cx + 13, topY + 8, 145, -580, 5, 14, 18, Bullet.Owner.PLAYER, laserColor));
                fireCooldown = 0.14;
            }
        }

        particles.add(new Particle(cx - 2, topY, 0, -80, 7, 0.14, laserColor));
        sound.playShoot();
        return true;
    }

    public boolean takeDamage(int amount, SoundManager sound) {
        if (shieldTimer > 0 || invulnerableTimer > 0 || !active) {
            return false;
        }
        health -= amount;
        invulnerableTimer = 0.85;
        sound.playHit();

        if (health <= 0) {
            lives--;
            if (lives > 0) {
                health = maxHealth;
                invulnerableTimer = 1.8;
                shieldTimer = 2.0;
            } else {
                health = 0;
                active = false;
            }
        }
        return true;
    }

    public void applyPowerUp(PowerUp.Type type, ScoreManager scoreManager, SoundManager sound) {
        switch (type) {
            case HEALTH -> {
                health = Math.min(maxHealth, health + 35);
                sound.playPowerUp();
            }
            case WEAPON_UPGRADE -> {
                if (weaponLevel < 4) {
                    weaponLevel++;
                } else {
                    scoreManager.addRawScore(150);
                }
                sound.playPowerUp();
            }
            case SHIELD -> {
                shieldTimer = 8.5;
                sound.playPowerUp();
            }
            case COIN -> {
                coins += 10;
                scoreManager.addRawScore(25 * scoreManager.getMultiplier());
                sound.playCoin();
            }
            case SCORE_BOOST -> {
                scoreManager.activateMultiplierBoost(8.0);
                sound.playPowerUp();
            }
        }
    }

    @Override
    public void render(Graphics2D g) {
        if (!active) return;
        if (invulnerableTimer > 0 && ((int) (invulnerableTimer * 16) % 2 == 0)) {
            return; // Invulnerability blink
        }

        // Animated thruster flame
        int flameLen = 10 + (int) (Math.sin(thrusterPhase) * 4.5);
        g.setColor(new Color(249, 115, 22, 200));
        g.fillOval((int) getCenterX() - 6, (int) (y + height - 6), 12, flameLen + 4);
        g.setColor(new Color(254, 240, 138));
        g.fillOval((int) getCenterX() - 3, (int) (y + height - 5), 6, Math.max(4, flameLen - 2));

        BufferedImage sprite = assetManager.getSprite("player");
        if (sprite != null) {
            g.drawImage(sprite, (int) x, (int) y, (int) width, (int) height, null);
        }

        // Active shield bubble
        if (shieldTimer > 0) {
            int pad = 9;
            g.setColor(new Color(56, 189, 248, 45));
            g.fillOval((int) x - pad, (int) y - pad, (int) width + pad * 2, (int) height + pad * 2);
            g.setColor(new Color(56, 189, 248, 210));
            g.setStroke(new BasicStroke(2.0f));
            g.drawOval((int) x - pad, (int) y - pad, (int) width + pad * 2, (int) height + pad * 2);
        }
    }

    public int getHealth() { return health; }
    public int getMaxHealth() { return maxHealth; }
    public int getLives() { return lives; }
    public int getCoins() { return coins; }
    public int getWeaponLevel() { return weaponLevel; }
    public double getShieldTimer() { return shieldTimer; }
    public boolean hasShield() { return shieldTimer > 0; }
}
