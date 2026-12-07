# Galaxy Defender (Java 2D Space Shooter)

Complete Java Swing & Java2D space shooter featuring Q-Learning adaptive enemy AI, progressive boss levels, upgradeable weapons, Java Sound API audio, and ImageIO sprite caching.

## Project Structure

```
galaxy-defender-java/
├── src/
│   └── com/
│       └── galaxydefender/
│           ├── Main.java
│           ├── GameObject.java
│           ├── GameMenu.java
│           ├── GamePanel.java
│           ├── Player.java
│           ├── Enemy.java
│           ├── BossEnemy.java
│           ├── EnemyAI.java
│           ├── Bullet.java
│           ├── PowerUp.java
│           ├── Particle.java
│           ├── LevelManager.java
│           ├── ScoreManager.java
│           ├── SoundManager.java
│           └── AssetManager.java
└── resources/ (optional custom PNG sprites & WAV audio)
```

## Running in IntelliJ IDEA

1. Open IntelliJ IDEA and select **File -> Open** on the `galaxy-defender-java` folder (or create a new Java 17+ project and copy `src/com/galaxydefender`).
2. Mark `src` as **Sources Root** if not already detected.
3. Run `com.galaxydefender.Main`.

## Controls

- **Move**: Arrow Keys or `W A S D`
- **Shoot**: `Spacebar`
- **Pause / Resume**: `P`
