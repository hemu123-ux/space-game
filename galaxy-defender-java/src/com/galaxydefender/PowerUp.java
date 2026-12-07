package com.galaxydefender;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;

/**
 * Collectible power-ups and coins dropped by defeated enemies.
 */
public class PowerUp extends GameObject {
    public enum Type {
        HEALTH,
        WEAPON_UPGRADE,
        SHIELD,
        COIN,
        SCORE_BOOST
    }

    private final Type type;
    private final double originX;
    private double age = 0.0;

    public PowerUp(double x, double y, Type type) {
        super(x, y, 26, 26);
        this.type = type;
        this.originX = x;
        this.velocityY = 115.0;
    }

    @Override
    public void update(double dt) {
        age += dt;
        y += velocityY * dt;
        x = originX + Math.sin(age * 4.0) * 14.0;
        if (y > 760) {
            active = false;
        }
    }

    @Override
    public void render(Graphics2D g) {
        if (!active) return;
        Color primary;
        String label;
        switch (type) {
            case HEALTH -> {
                primary = new Color(16, 185, 129);
                label = "+HP";
            }
            case WEAPON_UPGRADE -> {
                primary = new Color(245, 158, 11);
                label = "WPN";
            }
            case SHIELD -> {
                primary = new Color(56, 189, 248);
                label = "SHD";
            }
            case SCORE_BOOST -> {
                primary = new Color(168, 85, 247);
                label = "2X";
            }
            default -> {
                primary = new Color(250, 204, 21);
                label = "$";
            }
        }

        int cx = (int) x;
        int cy = (int) y;
        int w = (int) width;
        int h = (int) height;

        g.setColor(new Color(primary.getRed(), primary.getGreen(), primary.getBlue(), 65));
        g.fillOval(cx - 4, cy - 4, w + 8, h + 8);

        g.setColor(new Color(15, 23, 42));
        g.fillOval(cx, cy, w, h);

        g.setColor(primary);
        g.setStroke(new BasicStroke(2f));
        g.drawOval(cx, cy, w, h);

        g.setFont(new Font("SansSerif", Font.BOLD, 10));
        FontMetrics fm = g.getFontMetrics();
        int tx = cx + (w - fm.stringWidth(label)) / 2;
        int ty = cy + (h + fm.getAscent()) / 2 - 2;
        g.drawString(label, tx, ty);
    }

    public Type getType() {
        return type;
    }
}
