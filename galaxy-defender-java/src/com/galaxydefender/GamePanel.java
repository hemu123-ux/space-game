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
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.awt.event.KeyEvent;
import java.awt.event.KeyListener;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Random;

/**
 * Core 60 FPS game loop panel managing player input, ArrayList entity pools,
 * collision detection, Q-Learning AI updates, HUD rendering, Pause, and Game Over states.
 */
public class GamePanel extends JPanel implements ActionListener, KeyListener {
    public enum GameState {
        PLAYING,
        PAUSED,
        GAME_OVER
    }

    private static final int WIDTH = 900;
    private static final int HEIGHT = 700;

    private static class Star {
        double x, y, speed;
        int size;
    }

    private final AssetManager assetManager;
    private final SoundManager soundManager;
    private final ScoreManager scoreManager;
    private final LevelManager levelManager = new LevelManager();
    private final EnemyAI enemyAI = new EnemyAI();

    private final Player player;
    private final ArrayList<Bullet> bullets = new ArrayList<>();
    private final ArrayList<Enemy> enemies = new ArrayList<>();
    private final ArrayList<PowerUp> powerUps = new ArrayList<>();
    private final ArrayList<Particle> particles = new ArrayList<>();
    private final ArrayList<Star> stars = new ArrayList<>();
    private final HashMap<Integer, Boolean> keys = new HashMap<>();
    private final Random random = new Random();

    private final Timer gameTimer;
    private long lastTickNanos;
    private GameState gameState = GameState.PLAYING;

    private final JButton pauseHudButton;
    private final JButton muteHudButton;
    private final JButton resumeButton;
    private final JButton restartButton;
    private final JButton menuButton;

    private final Runnable onReturnToMenu;

    public GamePanel(
            AssetManager assetManager,
            SoundManager soundManager,
            ScoreManager scoreManager,
            Runnable onReturnToMenu
    ) {
        this.assetManager = assetManager;
        this.soundManager = soundManager;
        this.scoreManager = scoreManager;
        this.onReturnToMenu = onReturnToMenu;
        this.player = new Player(WIDTH / 2.0 - 24, HEIGHT - 90, assetManager);

        setPreferredSize(new Dimension(WIDTH, HEIGHT));
        setBackground(new Color(7, 11, 20));
        setLayout(null);
        setFocusable(true);
        addKeyListener(this);

        initStars();

        pauseHudButton = createOverlayButton("Pause", new Color(30, 41, 59), 735, 10, 72, 28);
        pauseHudButton.setFont(new Font("SansSerif", Font.BOLD, 12));
        pauseHudButton.addActionListener(e -> togglePause());
        add(pauseHudButton);

        muteHudButton = createOverlayButton("Sound", new Color(30, 41, 59), 815, 10, 72, 28);
        muteHudButton.setFont(new Font("SansSerif", Font.BOLD, 12));
        muteHudButton.addActionListener(e -> {
            soundManager.setMuted(!soundManager.isMuted());
            muteHudButton.setText(soundManager.isMuted() ? "Muted" : "Sound");
            requestFocusInWindow();
        });
        add(muteHudButton);

        resumeButton = createOverlayButton("Resume Game", new Color(14, 165, 233), 340, 310, 220, 44);
        resumeButton.addActionListener(e -> togglePause());
        add(resumeButton);

        restartButton = createOverlayButton("Restart Game", new Color(14, 165, 233), 340, 368, 220, 44);
        restartButton.addActionListener(e -> startNewGame());
        add(restartButton);

        menuButton = createOverlayButton("Main Menu", new Color(30, 41, 59), 340, 426, 220, 42);
        menuButton.addActionListener(e -> {
            stopLoop();
            onReturnToMenu.run();
        });
        add(menuButton);

        updateOverlayVisibility();
        gameTimer = new Timer(16, this);
    }

    private JButton createOverlayButton(String label, Color bg, int x, int y, int w, int h) {
        JButton btn = new JButton(label);
        btn.setBounds(x, y, w, h);
        btn.setFont(new Font("SansSerif", Font.BOLD, 15));
        btn.setBackground(bg);
        btn.setForeground(Color.WHITE);
        btn.setFocusPainted(false);
        btn.setBorderPainted(false);
        btn.setOpaque(true);
        btn.setCursor(Cursor.getPredefinedCursor(Cursor.HAND_CURSOR));
        return btn;
    }

    private void initStars() {
        for (int i = 0; i < 110; i++) {
            Star s = new Star();
            s.x = random.nextDouble() * WIDTH;
            s.y = random.nextDouble() * HEIGHT;
            s.speed = 30 + random.nextDouble() * 90;
            s.size = random.nextDouble() < 0.72 ? 2 : 3;
            stars.add(s);
        }
    }

    public void startNewGame() {
        bullets.clear();
        enemies.clear();
        powerUps.clear();
        particles.clear();
        keys.clear();

        scoreManager.resetSession();
        levelManager.reset();
        player.reset(WIDTH / 2.0 - 24, HEIGHT - 90);

        gameState = GameState.PLAYING;
        updateOverlayVisibility();
        lastTickNanos = System.nanoTime();
        gameTimer.start();
        soundManager.startBackgroundMusic();
        requestFocusInWindow();
    }

    public void stopLoop() {
        gameTimer.stop();
        soundManager.stopBackgroundMusic();
    }

    private void togglePause() {
        if (gameState == GameState.PLAYING) {
            gameState = GameState.PAUSED;
            pauseHudButton.setText("Resume");
        } else if (gameState == GameState.PAUSED) {
            gameState = GameState.PLAYING;
            pauseHudButton.setText("Pause");
            lastTickNanos = System.nanoTime();
        }
        updateOverlayVisibility();
        requestFocusInWindow();
    }

    private void updateOverlayVisibility() {
        boolean paused = gameState == GameState.PAUSED;
        boolean over = gameState == GameState.GAME_OVER;

        resumeButton.setVisible(paused);
        restartButton.setVisible(paused || over);
        menuButton.setVisible(paused || over);
        pauseHudButton.setVisible(!over);
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        long now = System.nanoTime();
        double dt = Math.min(0.05, (now - lastTickNanos) / 1_000_000_000.0);
        lastTickNanos = now;

        if (gameState == GameState.PLAYING) {
            updateWorld(dt);
        }
        repaint();
    }

    private void updateWorld(double dt) {
        // Scroll starfield
        for (Star s : stars) {
            s.y += s.speed * dt;
            if (s.y > HEIGHT) {
                s.y = -4;
                s.x = random.nextDouble() * WIDTH;
            }
        }

        scoreManager.update(dt);
        player.updateMovement(dt, keys, WIDTH, HEIGHT);

        if (Boolean.TRUE.equals(keys.get(KeyEvent.VK_SPACE))) {
            player.tryShoot(bullets, particles, soundManager);
        }

        levelManager.update(dt, enemies, assetManager, WIDTH);

        for (Bullet b : bullets) {
            b.update(dt);
        }

        for (Enemy enemy : enemies) {
            enemy.updateAI(dt, player, bullets, enemyAI, WIDTH, HEIGHT);
        }

        for (PowerUp p : powerUps) {
            p.update(dt);
        }

        for (Particle pt : particles) {
            pt.update(dt);
        }

        handleCollisions();
        cleanupInactive();

        if (!player.isActive()) {
            gameState = GameState.GAME_OVER;
            soundManager.stopBackgroundMusic();
            updateOverlayVisibility();
        }
    }

    private void handleCollisions() {
        // Player bullets vs Enemies
        for (Bullet b : bullets) {
            if (!b.isActive() || b.getOwner() != Bullet.Owner.PLAYER) continue;
            for (Enemy e : enemies) {
                if (!e.isActive()) continue;
                if (b.intersects(e)) {
                    b.setActive(false);
                    spawnParticles(b.getCenterX(), b.getY(), 5, new Color(56, 189, 248));
                    boolean destroyed = e.takeDamage(b.getDamage(), enemyAI);
                    if (destroyed) {
                        onEnemyDestroyed(e);
                    }
                    break;
                }
            }
        }

        // Enemy bullets vs Player
        for (Bullet b : bullets) {
            if (!b.isActive() || b.getOwner() != Bullet.Owner.ENEMY) continue;
            if (b.intersects(player)) {
                b.setActive(false);
                boolean hit = player.takeDamage(b.getDamage(), soundManager);
                if (hit) {
                    spawnParticles(player.getCenterX(), player.getCenterY(), 10, new Color(244, 63, 94));
                }
            }
        }

        // Enemy body collision vs Player
        for (Enemy e : enemies) {
            if (!e.isActive()) continue;
            if (e.intersects(player)) {
                player.takeDamage(e.getContactDamage(), soundManager);
                if (!(e instanceof BossEnemy)) {
                    e.setActive(false);
                    spawnParticles(e.getCenterX(), e.getCenterY(), 16, new Color(249, 115, 22));
                }
            }
        }

        // PowerUps vs Player
        for (PowerUp p : powerUps) {
            if (!p.isActive()) continue;
            if (p.intersects(player)) {
                p.setActive(false);
                player.applyPowerUp(p.getType(), scoreManager, soundManager);
                spawnParticles(p.getCenterX(), p.getCenterY(), 10, new Color(250, 204, 21));
            }
        }
    }

    private void onEnemyDestroyed(Enemy enemy) {
        soundManager.playExplosion();
        scoreManager.addKillScore(enemy.getScoreValue());
        levelManager.notifyEnemyDefeated(enemy);
        spawnParticles(enemy.getCenterX(), enemy.getCenterY(), enemy instanceof BossEnemy ? 48 : 20,
                new Color(251, 146, 60));

        // Drop coins and power-ups
        double roll = random.nextDouble();
        if (enemy instanceof BossEnemy) {
            powerUps.add(new PowerUp(enemy.getCenterX() - 28, enemy.getCenterY(), PowerUp.Type.WEAPON_UPGRADE));
            powerUps.add(new PowerUp(enemy.getCenterX() + 18, enemy.getCenterY(), PowerUp.Type.HEALTH));
        } else if (roll < 0.36) {
            powerUps.add(new PowerUp(enemy.getCenterX() - 12, enemy.getCenterY(), PowerUp.Type.COIN));
        } else if (roll < 0.48) {
            PowerUp.Type[] drops = {
                    PowerUp.Type.HEALTH,
                    PowerUp.Type.WEAPON_UPGRADE,
                    PowerUp.Type.SHIELD,
                    PowerUp.Type.SCORE_BOOST
            };
            powerUps.add(new PowerUp(enemy.getCenterX() - 12, enemy.getCenterY(), drops[random.nextInt(drops.length)]));
        }
    }

    private void spawnParticles(double x, double y, int count, Color color) {
        for (int i = 0; i < count; i++) {
            double angle = random.nextDouble() * Math.PI * 2.0;
            double speed = 50 + random.nextDouble() * 190;
            particles.add(new Particle(
                    x, y,
                    Math.cos(angle) * speed,
                    Math.sin(angle) * speed,
                    4 + random.nextDouble() * 5,
                    0.35 + random.nextDouble() * 0.35,
                    color
            ));
        }
    }

    private void cleanupInactive() {
        removeInactive(bullets);
        removeInactive(enemies);
        removeInactive(powerUps);
        removeInactive(particles);
    }

    private <T extends GameObject> void removeInactive(ArrayList<T> list) {
        Iterator<T> it = list.iterator();
        while (it.hasNext()) {
            if (!it.next().isActive()) {
                it.remove();
            }
        }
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

        // World entities
        for (PowerUp p : powerUps) p.render(g2);
        for (Bullet b : bullets) b.render(g2);
        for (Enemy e : enemies) e.render(g2);
        player.render(g2);
        for (Particle pt : particles) pt.render(g2);

        renderHUD(g2);

        if (levelManager.getLevelBannerTimer() > 0 && gameState == GameState.PLAYING) {
            g2.setColor(new Color(15, 23, 42, 180));
            g2.fillRoundRect(WIDTH / 2 - 140, HEIGHT / 2 - 42, 280, 66, 12, 12);
            g2.setFont(new Font("SansSerif", Font.BOLD, 24));
            g2.setColor(new Color(56, 189, 248));
            String msg = "LEVEL " + levelManager.getCurrentLevel();
            int w = g2.getFontMetrics().stringWidth(msg);
            g2.drawString(msg, (WIDTH - w) / 2, HEIGHT / 2 - 4);
        }

        if (gameState == GameState.PAUSED) {
            renderModalBackdrop(g2, "PAUSED", "Press P or Resume to continue defending the sector");
        } else if (gameState == GameState.GAME_OVER) {
            renderModalBackdrop(
                    g2,
                    "GAME OVER",
                    "Score: " + scoreManager.getScore()
                            + "  ·  Best: " + scoreManager.getHighScore()
                            + "  ·  Level: " + levelManager.getCurrentLevel()
            );
        }
    }

    private void renderHUD(Graphics2D g2) {
        g2.setColor(new Color(11, 17, 30, 215));
        g2.fillRect(0, 0, WIDTH, 48);
        g2.setColor(new Color(30, 41, 59));
        g2.drawLine(0, 48, WIDTH, 48);

        g2.setFont(new Font("Monospaced", Font.BOLD, 13));
        g2.setColor(new Color(241, 245, 249));
        g2.drawString("SCORE " + scoreManager.getScore(), 16, 20);
        g2.setColor(new Color(250, 204, 21));
        g2.drawString("BEST " + scoreManager.getHighScore(), 140, 20);
        g2.setColor(new Color(56, 189, 248));
        g2.drawString("LVL " + levelManager.getCurrentLevel(), 265, 20);
        g2.setColor(new Color(251, 191, 36));
        g2.drawString("COINS " + player.getCoins(), 335, 20);
        g2.setColor(new Color(168, 85, 247));
        g2.drawString("x" + scoreManager.getMultiplier() + " COMBO", 435, 20);

        // Health bar
        g2.setColor(new Color(30, 41, 59));
        g2.fillRoundRect(16, 28, 140, 10, 5, 5);
        double hpRatio = (double) player.getHealth() / player.getMaxHealth();
        g2.setColor(hpRatio > 0.35 ? new Color(16, 185, 129) : new Color(239, 68, 68));
        g2.fillRoundRect(16, 28, (int) (140 * hpRatio), 10, 5, 5);

        g2.setFont(new Font("SansSerif", Font.BOLD, 11));
        g2.setColor(new Color(203, 213, 225));
        g2.drawString("HP " + player.getHealth() + " · LIVES " + player.getLives() + " · WPN LV" + player.getWeaponLevel(), 168, 37);

        // Q-Learning live summary
        g2.setFont(new Font("Monospaced", Font.PLAIN, 11));
        g2.setColor(new Color(148, 163, 184));
        g2.drawString(String.format("AI Q-States: %d · eps: %.2f", enemyAI.getQTableSize(), enemyAI.getEpsilon()), 470, 37);
    }

    private void renderModalBackdrop(Graphics2D g2, String title, String subtitle) {
        g2.setColor(new Color(7, 11, 20, 195));
        g2.fillRect(0, 0, WIDTH, HEIGHT);

        g2.setFont(new Font("SansSerif", Font.BOLD, 40));
        g2.setColor(gameState == GameState.GAME_OVER ? new Color(244, 63, 94) : new Color(56, 189, 248));
        int tw = g2.getFontMetrics().stringWidth(title);
        g2.drawString(title, (WIDTH - tw) / 2, 235);

        g2.setFont(new Font("SansSerif", Font.PLAIN, 15));
        g2.setColor(new Color(226, 232, 240));
        int sw = g2.getFontMetrics().stringWidth(subtitle);
        g2.drawString(subtitle, (WIDTH - sw) / 2, 272);
    }

    @Override
    public void keyPressed(KeyEvent e) {
        int code = e.getKeyCode();
        keys.put(code, true);
        if (code == KeyEvent.VK_P && (gameState == GameState.PLAYING || gameState == GameState.PAUSED)) {
            togglePause();
        }
    }

    @Override
    public void keyReleased(KeyEvent e) {
        keys.put(e.getKeyCode(), false);
    }

    @Override
    public void keyTyped(KeyEvent e) {
        // Unused
    }
}
