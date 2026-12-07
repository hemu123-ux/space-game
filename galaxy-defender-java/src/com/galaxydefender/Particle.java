package com.galaxydefender;

import java.awt.Color;
import java.awt.Graphics2D;

/**
 * Lightweight particle effect for thruster trails, laser impacts, and explosions.
 */
public class Particle extends GameObject {
    private double life;
    private final double maxLife;
    private final Color color;

    public Particle(double x, double y, double vx, double vy, double size, double lifeSeconds, Color color) {
        super(x, y, size, size);
        this.velocityX = vx;
        this.velocityY = vy;
        this.life = lifeSeconds;
        this.maxLife = lifeSeconds;
        this.color = color;
    }

    @Override
    public void update(double dt) {
        life -= dt;
        if (life <= 0) {
            active = false;
            return;
        }
        x += velocityX * dt;
        y += velocityY * dt;
        velocityX *= 0.97;
        velocityY *= 0.97;
    }

    @Override
    public void render(Graphics2D g) {
        if (!active) return;
        float ratio = (float) Math.max(0.0, Math.min(1.0, life / maxLife));
        int alpha = (int) (ratio * 255);
        g.setColor(new Color(color.getRed(), color.getGreen(), color.getBlue(), alpha));
        int size = Math.max(2, (int) (width * ratio));
        g.fillOval((int) x, (int) y, size, size);
    }
}
