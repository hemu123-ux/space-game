import mainJava from '../../galaxy-defender-java/src/com/galaxydefender/Main.java?raw';
import gameObjectJava from '../../galaxy-defender-java/src/com/galaxydefender/GameObject.java?raw';
import gameMenuJava from '../../galaxy-defender-java/src/com/galaxydefender/GameMenu.java?raw';
import gamePanelJava from '../../galaxy-defender-java/src/com/galaxydefender/GamePanel.java?raw';
import playerJava from '../../galaxy-defender-java/src/com/galaxydefender/Player.java?raw';
import enemyJava from '../../galaxy-defender-java/src/com/galaxydefender/Enemy.java?raw';
import bossEnemyJava from '../../galaxy-defender-java/src/com/galaxydefender/BossEnemy.java?raw';
import bulletJava from '../../galaxy-defender-java/src/com/galaxydefender/Bullet.java?raw';
import powerUpJava from '../../galaxy-defender-java/src/com/galaxydefender/PowerUp.java?raw';
import particleJava from '../../galaxy-defender-java/src/com/galaxydefender/Particle.java?raw';
import enemyAIJava from '../../galaxy-defender-java/src/com/galaxydefender/EnemyAI.java?raw';
import levelManagerJava from '../../galaxy-defender-java/src/com/galaxydefender/LevelManager.java?raw';
import scoreManagerJava from '../../galaxy-defender-java/src/com/galaxydefender/ScoreManager.java?raw';
import soundManagerJava from '../../galaxy-defender-java/src/com/galaxydefender/SoundManager.java?raw';
import assetManagerJava from '../../galaxy-defender-java/src/com/galaxydefender/AssetManager.java?raw';

export interface JavaFileSpec {
  filename: string;
  packagePath: string;
  oopConcept: string;
  purpose: string;
  code: string;
}

export const JAVA_FILES: JavaFileSpec[] = [
  {
    filename: 'Main.java',
    packagePath: 'src/com/galaxydefender/Main.java',
    oopConcept: 'Entry Point & Composition',
    purpose: 'Initializes the Swing JFrame, wires AssetManager, SoundManager, and ScoreManager, and switches between GameMenu and GamePanel using CardLayout.',
    code: mainJava,
  },
  {
    filename: 'GameObject.java',
    packagePath: 'src/com/galaxydefender/GameObject.java',
    oopConcept: 'Abstraction & Encapsulation',
    purpose: 'Abstract base entity encapsulating coordinates, velocity, bounding box collision checks, and abstract update/render contracts.',
    code: gameObjectJava,
  },
  {
    filename: 'GamePanel.java',
    packagePath: 'src/com/galaxydefender/GamePanel.java',
    oopConcept: 'Game Loop & Event Handling',
    purpose: 'Drives the 60 FPS Swing Timer loop, manages ArrayList entity pools and HashMap key states, resolves collisions, and renders HUD, Pause, and Game Over screens.',
    code: gamePanelJava,
  },
  {
    filename: 'GameMenu.java',
    packagePath: 'src/com/galaxydefender/GameMenu.java',
    oopConcept: 'Swing UI & Custom Painting',
    purpose: 'Renders the animated starfield main menu, displays the persistent High Score, controls guide, and Start Game / Exit buttons.',
    code: gameMenuJava,
  },
  {
    filename: 'Player.java',
    packagePath: 'src/com/galaxydefender/Player.java',
    oopConcept: 'Inheritance & Encapsulation',
    purpose: 'Extends GameObject with smooth WASD/Arrow movement, 4-tier upgradeable laser weapons, health, extra lives, shield timer, and coin collection.',
    code: playerJava,
  },
  {
    filename: 'Enemy.java',
    packagePath: 'src/com/galaxydefender/Enemy.java',
    oopConcept: 'Inheritance & Polymorphism',
    purpose: 'Extends GameObject to model Scout, ZigZag, Sniper, and Bomber aliens combining archetype flight patterns with Q-Learning tactical actions.',
    code: enemyJava,
  },
  {
    filename: 'BossEnemy.java',
    packagePath: 'src/com/galaxydefender/BossEnemy.java',
    oopConcept: 'Inheritance & Method Overriding',
    purpose: 'Extends Enemy with a 3-phase Dreadnought boss featuring sweeping movement, aimed multi-shot spreads, radial barrages, and a segmented HP bar.',
    code: bossEnemyJava,
  },
  {
    filename: 'EnemyAI.java',
    packagePath: 'src/com/galaxydefender/EnemyAI.java',
    oopConcept: 'Q-Learning Reinforcement Learning',
    purpose: 'Maintains a HashMap Q-table over discretized spatial/threat/HP states and updates action Q-values via the Bellman equation and epsilon-greedy exploration.',
    code: enemyAIJava,
  },
  {
    filename: 'Bullet.java',
    packagePath: 'src/com/galaxydefender/Bullet.java',
    oopConcept: 'Inheritance & Polymorphism',
    purpose: 'Extends GameObject for player and enemy projectiles with velocity integration, damage values, and glowing laser rendering.',
    code: bulletJava,
  },
  {
    filename: 'PowerUp.java',
    packagePath: 'src/com/galaxydefender/PowerUp.java',
    oopConcept: 'Inheritance & Enumeration',
    purpose: 'Extends GameObject for collectible Health, Weapon Upgrade, Shield, Coin, and 2X Score Boost pickups.',
    code: powerUpJava,
  },
  {
    filename: 'Particle.java',
    packagePath: 'src/com/galaxydefender/Particle.java',
    oopConcept: 'Inheritance & Visual Effects',
    purpose: 'Extends GameObject for fading explosion sparks and muzzle flashes.',
    code: particleJava,
  },
  {
    filename: 'LevelManager.java',
    packagePath: 'src/com/galaxydefender/LevelManager.java',
    oopConcept: 'Encapsulation & Progression',
    purpose: 'Controls wave counts, difficulty scaling per level, level announcement banners, and triggers BossEnemy encounters every 3rd level.',
    code: levelManagerJava,
  },
  {
    filename: 'ScoreManager.java',
    packagePath: 'src/com/galaxydefender/ScoreManager.java',
    oopConcept: 'Encapsulation & File Persistence',
    purpose: 'Tracks points, combo timers, x1–x5 multipliers, and saves/loads the High Score to highscore.dat.',
    code: scoreManagerJava,
  },
  {
    filename: 'SoundManager.java',
    packagePath: 'src/com/galaxydefender/SoundManager.java',
    oopConcept: 'Java Sound API & Audio Synthesis',
    purpose: 'Loads external WAV effects via AudioSystem and synthesizes fallback PCM audio clips and ambient music loops via Clip.',
    code: soundManagerJava,
  },
  {
    filename: 'AssetManager.java',
    packagePath: 'src/com/galaxydefender/AssetManager.java',
    oopConcept: 'ImageIO & HashMap Caching',
    purpose: 'Loads external PNG sprites using ImageIO into a HashMap cache, falling back to procedural Java2D BufferedImage sprites when files are absent.',
    code: assetManagerJava,
  },
];
