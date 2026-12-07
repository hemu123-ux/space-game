package com.galaxydefender;

import java.awt.Color;
import java.awt.Graphics2D;

/**
 * Represents player and enemy projectiles.
 * Inherits position, velocity, and bounds from GameObject.
 */
public class Bullet extends GameObject {
    public enum Owner {
        PLAYER,
        ENEMY
    }

    private final Owner owner;
    private final int damage;
    private final Color color;

    public Bullet(double x, double y, double vx, double vy, int width, int height, int damage, Owner owner, Color color) {
        super(x, y, width, height);
        this.velocityX = vx;
        this.velocityY = vy;
        this.damage = damage;
        this.owner = owner;
        this.color = color;
    }

    @Override
    public void update(double dt) {
        x += velocityX * dt;
        y += velocityY * dt;
        if (y < -50 || y > 800 || x < -50 || x > 1000) {
            active = false;
        }
    }

    @Override
    public void render(Graphics2D g) {
        if (!active) return;
        g.setColor(new Color(color.getRed(), color.getGreen(), color.getBlue(), 90));
        g.fillRoundRect((int) x - 2, (int) y - 2, (int) width + 4, (int) height + 4, 6, 6);

        g.setColor(color);
        g.fillRoundRect((int) x, (int) y, (int) width, (int) height, 4, 4);

        g.setColor(Color.WHITE);
        g.fillRoundRect((int) x + 1, (int) y + 2, Math.max(2, (int) width - 2), Math.max(3, (int) height / 2), 2, 2);
    }

    public Owner getOwner() {
        return owner;
    }

    public int getDamage() {
        return damage;
    }
}
