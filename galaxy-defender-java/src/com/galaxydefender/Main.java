package com.galaxydefender;

import javax.swing.JFrame;
import javax.swing.JPanel;
import javax.swing.SwingUtilities;
import java.awt.CardLayout;
import java.awt.event.WindowAdapter;
import java.awt.event.WindowEvent;

/**
 * Application entry point for Galaxy Defender.
 * Sets up the JFrame and switches between GameMenu and GamePanel via CardLayout.
 */
public class Main {
    private static final String MENU_CARD = "MENU";
    private static final String GAME_CARD = "GAME";

    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> {
            JFrame frame = new JFrame("Galaxy Defender");
            frame.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
            frame.setResizable(false);

            AssetManager assetManager = new AssetManager();
            SoundManager soundManager = new SoundManager();
            ScoreManager scoreManager = new ScoreManager();

            CardLayout cardLayout = new CardLayout();
            JPanel rootContainer = new JPanel(cardLayout);

            final GamePanel[] gamePanelHolder = new GamePanel[1];

            GameMenu menuPanel = new GameMenu(
                    scoreManager,
                    () -> {
                        cardLayout.show(rootContainer, GAME_CARD);
                        gamePanelHolder[0].startNewGame();
                    },
                    () -> {
                        soundManager.dispose();
                        frame.dispose();
                        System.exit(0);
                    }
            );

            GamePanel gamePanel = new GamePanel(
                    assetManager,
                    soundManager,
                    scoreManager,
                    () -> {
                        cardLayout.show(rootContainer, MENU_CARD);
                        menuPanel.repaint();
                    }
            );
            gamePanelHolder[0] = gamePanel;

            rootContainer.add(menuPanel, MENU_CARD);
            rootContainer.add(gamePanel, GAME_CARD);

            frame.setContentPane(rootContainer);
            frame.pack();
            frame.setLocationRelativeTo(null);
            frame.addWindowListener(new WindowAdapter() {
                @Override
                public void windowClosing(WindowEvent e) {
                    gamePanel.stopLoop();
                    soundManager.dispose();
                }
            });
            frame.setVisible(true);
        });
    }
}
