package com.galaxydefender;

import javax.imageio.ImageIO;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.Polygon;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;

/**
 * Loads external sprite images via ImageIO and caches them in a HashMap.
 * Falls back to procedural high-contrast Java2D sprites if external PNGs are absent,
 * so the game runs out-of-the-box without broken images.
 */
public class AssetManager {
    private final HashMap<String, BufferedImage> spriteCache = new HashMap<>();

    public AssetManager() {
        loadOrCreateSprite("player", "resources/images/player.png", 48, 48);
        loadOrCreateSprite("scout", "resources/images/enemy_scout.png", 40, 40);
        loadOrCreateSprite("zigzag", "resources/images/enemy_zigzag.png", 42, 42);
        loadOrCreateSprite("sniper", "resources/images/enemy_sniper.png", 44, 44);
        loadOrCreateSprite("bomber", "resources/images/enemy_bomber.png", 50, 50);
        loadOrCreateSprite("boss", "resources/images/boss.png", 140, 96);
    }

    private void loadOrCreateSprite(String key, String path, int w, int h) {
        BufferedImage loaded = tryLoadImage(path);
        if (loaded != null) {
            spriteCache.put(key, loaded);
        } else {
            spriteCache.put(key, generateProceduralSprite(key, w, h));
        }
    }

    private BufferedImage tryLoadImage(String path) {
        try (InputStream stream = getClass().getClassLoader().getResourceAsStream(path)) {
            if (stream != null) {
                return ImageIO.read(stream);
            }
        } catch (IOException ignored) {
            // Fall through to filesystem lookup
        }

        File file = new File(path);
        if (file.exists() && file.isFile()) {
            try {
                return ImageIO.read(file);
            } catch (IOException ignored) {
                // Fall back to procedural sprite
            }
        }
        return null;
    }

    public BufferedImage getSprite(String key) {
        return spriteCache.get(key);
    }

    private BufferedImage generateProceduralSprite(String key, int w, int h) {
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        switch (key) {
            case "player" -> drawPlayerShip(g, w, h);
            case "scout" -> drawAlienShip(g, w, h, new Color(244, 63, 94), new Color(251, 113, 133));
            case "zigzag" -> drawAlienShip(g, w, h, new Color(168, 85, 247), new Color(216, 180, 254));
            case "sniper" -> drawAlienShip(g, w, h, new Color(245, 158, 11), new Color(253, 224, 71));
            case "bomber" -> drawHeavyAlien(g, w, h);
            case "boss" -> drawBossDreadnought(g, w, h);
            default -> {
                g.setColor(Color.WHITE);
                g.fillOval(4, 4, w - 8, h - 8);
            }
        }

        g.dispose();
        return img;
    }

    private void drawPlayerShip(Graphics2D g, int w, int h) {
        // Main swept delta hull
        Polygon wings = new Polygon(
                new int[]{w / 2, w - 4, w - 10, w / 2, 10, 4},
                new int[]{4, h - 10, h - 4, h - 12, h - 4, h - 10},
                6
        );
        g.setColor(new Color(56, 189, 248));
        g.fillPolygon(wings);
        g.setColor(new Color(224, 242, 254));
        g.setStroke(new BasicStroke(1.6f));
        g.drawPolygon(wings);

        // Central fuselage
        Polygon core = new Polygon(
                new int[]{w / 2, w / 2 + 7, w / 2 + 5, w / 2 - 5, w / 2 - 7},
                new int[]{2, h / 2, h - 6, h - 6, h / 2},
                5
        );
        g.setColor(new Color(14, 165, 233));
        g.fillPolygon(core);

        // Cockpit canopy
        g.setColor(new Color(250, 204, 21));
        g.fillOval(w / 2 - 4, h / 2 - 8, 8, 13);
    }

    private void drawAlienShip(Graphics2D g, int w, int h, Color body, Color trim) {
        Polygon hull = new Polygon(
                new int[]{w / 2, w - 3, w - 8, w / 2, 8, 3},
                new int[]{h - 4, 12, 4, 12, 4, 12},
                6
        );
        g.setColor(body);
        g.fillPolygon(hull);
        g.setColor(trim);
        g.setStroke(new BasicStroke(1.5f));
        g.drawPolygon(hull);

        // Alien core eye
        g.setColor(new Color(15, 23, 42));
        g.fillOval(w / 2 - 6, h / 2 - 4, 12, 10);
        g.setColor(trim);
        g.fillOval(w / 2 - 3, h / 2 - 1, 6, 5);
    }

    private void drawHeavyAlien(Graphics2D g, int w, int h) {
        g.setColor(new Color(234, 88, 12));
        g.fillRoundRect(4, 6, w - 8, h - 12, 12, 12);
        g.setColor(new Color(254, 215, 170));
        g.setStroke(new BasicStroke(2f));
        g.drawRoundRect(4, 6, w - 8, h - 12, 12, 12);
        g.setColor(new Color(127, 29, 29));
        g.fillRect(10, h - 14, w - 20, 8);
    }

    private void drawBossDreadnought(Graphics2D g, int w, int h) {
        Polygon hull = new Polygon(
                new int[]{w / 2, w - 6, w - 18, w - 30, 30, 18, 6},
                new int[]{h - 4, h / 2 + 8, 16, 6, 6, 16, h / 2 + 8},
                7
        );
        g.setColor(new Color(190, 18, 60));
        g.fillPolygon(hull);
        g.setColor(new Color(253, 164, 175));
        g.setStroke(new BasicStroke(2.2f));
        g.drawPolygon(hull);

        // Wing cannons
        g.setColor(new Color(71, 85, 105));
        g.fillRect(14, h / 2 + 4, 12, 22);
        g.fillRect(w - 26, h / 2 + 4, 12, 22);

        // Glowing reactor core
        g.setColor(new Color(250, 204, 21));
        g.fillOval(w / 2 - 16, h / 2 - 14, 32, 28);
        g.setColor(new Color(255, 255, 255));
        g.fillOval(w / 2 - 7, h / 2 - 6, 14, 12);
    }
}
