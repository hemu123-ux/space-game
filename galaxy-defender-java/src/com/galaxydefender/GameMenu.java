package com.galaxydefender;

import javax.swing.JButton;
import javax.swing.JPanel;
import javax.swing.Timer;
import java.awt.Color;
import java.awt.Cursor;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.util.ArrayList;
import java.util.Random;

/**
 * Main Menu Swing panel with animated starfield, high score display,
 * controls overview, and Start Game / Exit actions.
 */
public class GameMenu extends JPanel {
    private static class Star {
        double x, y, speed;
        int size;
    }

    private final ArrayList<Star> stars = new ArrayList<>();
    private final ScoreManager scoreManager;
    private final Timer animTimer;

    public GameMenu(ScoreManager scoreManager, Runnable onStartGame, Runnable onExit) {
        this.scoreManager = scoreManager;
        setPreferredSize(new Dimension(900, 700));
        setBackground(new Color(7, 11, 20));
        setLayout(null);

        Random rand = new Random();
        for (int i = 0; i < 95; i++) {
            Star s = new Star();
            s.x = rand.nextDouble() * 900;
            s.y = rand.nextDouble() * 700;
            s.speed = 25 + rand.nextDouble() * 75;
            s.size = rand.nextDouble() < 0.7 ? 2 : 3;
            stars.add(s);
        }

        JButton startBtn = createStyledButton("Start Game", new Color(14, 165, 233), Color.WHITE);
        startBtn.setBounds(330, 390, 240, 48);
        startBtn.addActionListener(e -> onStartGame.run());
        add(startBtn);

        JButton exitBtn = createStyledButton("Exit", new Color(30, 41, 59), new Color(226, 232, 240));
        exitBtn.setBounds(330, 454, 240, 44);
        exitBtn.addActionListener(e -> onExit.run());
        add(exitBtn);

        animTimer = new Timer(16, e -> {
            for (Star s : stars) {
                s.y += s.speed * 0.016;
                if (s.y > getHeight()) {
                    s.y = -4;
                    s.x = Math.random() * Math.max(900, getWidth());
                }
            }
            repaint();
        });
        animTimer.start();
    }

    private JButton createStyledButton(String text, Color bg, Color fg) {
        JButton btn = new JButton(text);
        btn.setFont(new Font("SansSerif", Font.BOLD, 16));
        btn.setBackground(bg);
        btn.setForeground(fg);
        btn.setFocusPainted(false);
        btn.setBorderPainted(false);
        btn.setOpaque(true);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        return btn;
    }

    @Override
    protected void paintComponent(Graphics g) {
        super.paintComponent(g);
        Graphics2D g2 = (Graphics2D) g;
        g2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        // Starfield
        for (Star s : stars) {
            int alpha = s.size == 3 ? 210 : 120;
            g2.setColor(new Color(226, 232, 240, alpha));
            g2.fillOval((int) s.x, (int) s.y, s.size, s.size);
        }

        // Title
        g2.setFont(new Font("SansSerif", Font.BOLD, 54));
        g2.setColor(new Color(56, 189, 248));
        drawCentered(g2, "GALAXY DEFENDER", 160);

        g2.setFont(new Font("SansSerif", Font.PLAIN, 16));
        g2.setColor(new Color(148, 163, 184));
        drawCentered(g2, "Adaptive Q-Learning Space Shooter · Java Swing & Java2D", 198);

        // High Score display
        g2.setFont(new Font("Monospaced", Font.BOLD, 18));
        g2.setColor(new Color(250, 204, 21));
        drawCentered(g2, "HIGH SCORE: " + scoreManager.getHighScore(), 255);

        // Controls Card
        g2.setColor(new Color(15, 23, 42, 210));
        g2.fillRoundRect(230, 285, 440, 82, 12, 12);
        g2.setColor(new Color(51, 65, 85));
        g2.drawRoundRect(230, 285, 440, 82, 12, 12);

        g2.setFont(new Font("SansSerif", Font.PLAIN, 13));
        g2.setColor(new Color(226, 232, 240));
        drawCentered(g2, "Move: Arrow Keys or WASD   ·   Fire: Spacebar", 318);
        drawCentered(g2, "Pause / Resume: P   ·   Collect Coins, Shields & Weapon Upgrades", 344);
    }

    private void drawCentered(Graphics2D g2, String text, int y) {
        int w = g2.getFontMetrics().stringWidth(text);
        g2.drawString(text, (getWidth() - w) / 2, y);
    }
}
