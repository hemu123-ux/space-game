import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Crosshair } from 'lucide-react';
import { AI_ACTIONS, QLearningAI, QTelemetrySnapshot, AIAction } from '../game/qLearningAI';
import { soundEngine } from '../game/soundEngine';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
type EnemyType = 'SCOUT' | 'ZIGZAG' | 'SNIPER' | 'BOMBER' | 'BOSS';
type PowerUpType = 'HEALTH' | 'WEAPON_UPGRADE' | 'SHIELD' | 'COIN' | 'SCORE_BOOST';

interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  damage: number;
  owner: 'PLAYER' | 'ENEMY';
  color: string;
  active: boolean;
}

interface EnemyEntity {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  scoreValue: number;
  contactDamage: number;
  baseSpeed: number;
  type: EnemyType;
  age: number;
  fireTimer: number;
  aiTimer: number;
  specialTimer: number;
  hitFlash: number;
  currentState: string | null;
  currentAction: AIAction;
  sweepPhase: number;
  active: boolean;
}

interface PowerUpEntity {
  x: number;
  y: number;
  originX: number;
  w: number;
  h: number;
  type: PowerUpType;
  age: number;
  active: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface HudSnapshot {
  score: number;
  highScore: number;
  health: number;
  maxHealth: number;
  lives: number;
  coins: number;
  level: number;
  weaponLevel: number;
  shieldTimer: number;
  multiplier: number;
  comboCount: number;
  bossHpRatio: number | null;
  bossPhase: number | null;
}

const CANVAS_W = 820;
const CANVAS_H = 580;
const HIGH_SCORE_KEY = 'galaxy_defender_high_score';

export const GalaxyCanvasGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [muted, setMuted] = useState(false);

  const aiRef = useRef<QLearningAI>(new QLearningAI());
  const keysRef = useRef<Record<string, boolean>>({});
  const stateRef = useRef<GameState>('TITLE_MENU');

  const initialHighScore = (() => {
    try {
      return Number(localStorage.getItem(HIGH_SCORE_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  })();

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    highScore: initialHighScore,
    health: 100,
    maxHealth: 100,
    lives: 3,
    coins: 0,
    level: 1,
    weaponLevel: 1,
    shieldTimer: 0,
    multiplier: 1,
    comboCount: 0,
    bossHpRatio: null,
    bossPhase: null,
  });

  const [qTelemetry, setQTelemetry] = useState<QTelemetrySnapshot>(() => aiRef.current.getSnapshot());

  // Mutable simulation world stored in ref for smooth 60 FPS loop
  const worldRef = useRef({
    player: {
      x: CANVAS_W / 2 - 22,
      y: CANVAS_H - 76,
      w: 44,
      h: 44,
      health: 100,
      maxHealth: 100,
      lives: 3,
      coins: 0,
      weaponLevel: 1,
      shieldTimer: 0,
      invulnTimer: 0,
      fireCooldown: 0,
      thrusterPhase: 0,
      active: true,
    },
    score: 0,
    highScore: initialHighScore,
    comboCount: 0,
    comboTimer: 0,
    scoreBoostTimer: 0,
    level: 1,
    enemiesToSpawn: 10,
    bossSpawnedForLevel: false,
    spawnTimer: 0.9,
    levelBannerTimer: 2.2,
    bullets: [] as Bullet[],
    enemies: [] as EnemyEntity[],
    powerUps: [] as PowerUpEntity[],
    particles: [] as Particle[],
    stars: Array.from({ length: 95 }, () => ({
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      speed: 28 + Math.random() * 88,
      size: Math.random() < 0.72 ? 2 : 3,
    })) as Star[],
  });

  const syncHudAndTelemetry = useCallback(() => {
    const w = worldRef.current;
    const boss = w.enemies.find((e) => e.type === 'BOSS' && e.active);
    const comboMult = 1 + Math.min(4, Math.floor(w.comboCount / 3));
    const mult = w.scoreBoostTimer > 0 ? comboMult * 2 : comboMult;

    let bossPhase: number | null = null;
    if (boss) {
      const r = boss.hp / boss.maxHp;
      bossPhase = r > 0.66 ? 1 : r > 0.33 ? 2 : 3;
    }

    setHud({
      score: w.score,
      highScore: w.highScore,
      health: w.player.health,
      maxHealth: w.player.maxHealth,
      lives: w.player.lives,
      coins: w.player.coins,
      level: w.level,
      weaponLevel: w.player.weaponLevel,
      shieldTimer: w.player.shieldTimer,
      multiplier: mult,
      comboCount: w.comboCount,
      bossHpRatio: boss ? Math.max(0, boss.hp / boss.maxHp) : null,
      bossPhase,
    });
    setQTelemetry(aiRef.current.getSnapshot());
  }, []);

  const resetWorld = useCallback(() => {
    const w = worldRef.current;
    w.player = {
      x: CANVAS_W / 2 - 22,
      y: CANVAS_H - 76,
      w: 44,
      h: 44,
      health: 100,
      maxHealth: 100,
      lives: 3,
      coins: 0,
      weaponLevel: 1,
      shieldTimer: 0,
      invulnTimer: 1.0,
      fireCooldown: 0,
      thrusterPhase: 0,
      active: true,
    };
    w.score = 0;
    w.comboCount = 0;
    w.comboTimer = 0;
    w.scoreBoostTimer = 0;
    w.level = 1;
    w.enemiesToSpawn = 11;
    w.bossSpawnedForLevel = false;
    w.spawnTimer = 0.8;
    w.levelBannerTimer = 2.2;
    w.bullets = [];
    w.enemies = [];
    w.powerUps = [];
    w.particles = [];
    aiRef.current.reset();
    syncHudAndTelemetry();
  }, [syncHudAndTelemetry]);

  const startGame = useCallback(() => {
    resetWorld();
    stateRef.current = 'PLAYING';
    setGameState('PLAYING');
    soundEngine.startMusic();
  }, [resetWorld]);

  const togglePause = useCallback(() => {
    if (stateRef.current === 'PLAYING') {
      stateRef.current = 'PAUSED';
      setGameState('PAUSED');
      soundEngine.stopMusic();
    } else if (stateRef.current === 'PAUSED') {
      stateRef.current = 'PLAYING';
      setGameState('PLAYING');
      soundEngine.startMusic();
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      if (!next && stateRef.current === 'PLAYING') {
        soundEngine.startMusic();
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
        if (stateRef.current === 'PLAYING') {
          e.preventDefault();
        }
      }
      keysRef.current[e.code] = true;
      if (e.code === 'KeyP' && (stateRef.current === 'PLAYING' || stateRef.current === 'PAUSED')) {
        togglePause();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      soundEngine.stopMusic();
    };
  }, [togglePause]);

  // Main 60 FPS game loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const rectsIntersect = (
      ax: number, ay: number, aw: number, ah: number,
      bx: number, by: number, bw: number, bh: number
    ) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

    const spawnParticles = (x: number, y: number, count: number, color: string) => {
      const w = worldRef.current;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 185;
        const life = 0.32 + Math.random() * 0.32;
        w.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3.5 + Math.random() * 4.5,
          life,
          maxLife: life,
          color,
        });
      }
    };

    const spawnEnemyForLevel = () => {
      const w = worldRef.current;
      const lvl = w.level;
      const r = Math.random();
      let type: EnemyType = 'SCOUT';
      if (lvl === 1) {
        type = r < 0.7 ? 'SCOUT' : 'ZIGZAG';
      } else if (lvl === 2) {
        type = r < 0.45 ? 'SCOUT' : r < 0.8 ? 'ZIGZAG' : 'SNIPER';
      } else {
        type = r < 0.3 ? 'SCOUT' : r < 0.58 ? 'ZIGZAG' : r < 0.82 ? 'SNIPER' : 'BOMBER';
      }

      const scale = 1 + (lvl - 1) * 0.16;
      const size = type === 'SCOUT' ? 38 : type === 'ZIGZAG' ? 40 : type === 'SNIPER' ? 42 : 48;
      const maxHp =
        type === 'SCOUT'
          ? Math.round(35 * scale)
          : type === 'ZIGZAG'
            ? Math.round(45 * scale)
            : type === 'SNIPER'
              ? Math.round(55 * scale)
              : Math.round(90 * scale);
      const baseSpeed =
        type === 'SCOUT'
          ? 122 * (1 + (lvl - 1) * 0.08)
          : type === 'ZIGZAG'
            ? 108 * (1 + (lvl - 1) * 0.08)
            : type === 'SNIPER'
              ? 82 * (1 + (lvl - 1) * 0.07)
              : 74 * (1 + (lvl - 1) * 0.06);

      w.enemies.push({
        x: 36 + Math.random() * (CANVAS_W - size - 72),
        y: -50,
        w: size,
        h: size,
        vx: 0,
        vy: baseSpeed,
        hp: maxHp,
        maxHp,
        scoreValue: type === 'SCOUT' ? 100 : type === 'ZIGZAG' ? 140 : type === 'SNIPER' ? 180 : 230,
        contactDamage: type === 'BOMBER' ? 30 : 20,
        baseSpeed,
        type,
        age: 0,
        fireTimer: 1.1 + Math.random() * 0.9,
        aiTimer: 0.12,
        specialTimer: 0,
        hitFlash: 0,
        currentState: null,
        currentAction: 'DIVE_ATTACK',
        sweepPhase: 0,
        active: true,
      });
    };

    const spawnBossForLevel = () => {
      const w = worldRef.current;
      const lvl = w.level;
      const maxHp = 850 + lvl * 300;
      w.enemies.push({
        x: CANVAS_W / 2 - 68,
        y: -100,
        w: 136,
        h: 88,
        vx: 0,
        vy: 90,
        hp: maxHp,
        maxHp,
        scoreValue: 1500 + lvl * 400,
        contactDamage: 40,
        baseSpeed: 120 + lvl * 12,
        type: 'BOSS',
        age: 0,
        fireTimer: 1.0,
        aiTimer: 0.35,
        specialTimer: 2.5,
        hitFlash: 0,
        currentState: null,
        currentAction: 'STRAFE_LEFT',
        sweepPhase: 0,
        active: true,
      });
    };

    const updateStep = (dt: number) => {
      const w = worldRef.current;

      // Scroll starfield
      for (const s of w.stars) {
        s.y += s.speed * dt;
        if (s.y > CANVAS_H) {
          s.y = -4;
          s.x = Math.random() * CANVAS_W;
        }
      }

      if (stateRef.current !== 'PLAYING') return;

      const p = w.player;
      p.thrusterPhase += dt * 18;
      if (p.shieldTimer > 0) p.shieldTimer = Math.max(0, p.shieldTimer - dt);
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);

      if (w.comboTimer > 0) {
        w.comboTimer -= dt;
        if (w.comboTimer <= 0) {
          w.comboTimer = 0;
          w.comboCount = 0;
        }
      }
      if (w.scoreBoostTimer > 0) w.scoreBoostTimer = Math.max(0, w.scoreBoostTimer - dt);
      if (w.levelBannerTimer > 0) w.levelBannerTimer = Math.max(0, w.levelBannerTimer - dt);

      // Player movement (WASD + Arrows)
      const k = keysRef.current;
      let dx = 0;
      let dy = 0;
      if (k['ArrowLeft'] || k['KeyA']) dx -= 1;
      if (k['ArrowRight'] || k['KeyD']) dx += 1;
      if (k['ArrowUp'] || k['KeyW']) dy -= 1;
      if (k['ArrowDown'] || k['KeyS']) dy += 1;

      if (dx !== 0 && dy !== 0) {
        const inv = 1 / Math.SQRT2;
        dx *= inv;
        dy *= inv;
      }

      const speed = 365;
      p.x = Math.max(12, Math.min(CANVAS_W - p.w - 12, p.x + dx * speed * dt));
      p.y = Math.max(48, Math.min(CANVAS_H - p.h - 14, p.y + dy * speed * dt));

      // Player shooting
      if (k['Space'] && p.fireCooldown <= 0 && p.active) {
        const cx = p.x + p.w / 2;
        const topY = p.y - 6;
        const color =
          p.weaponLevel === 1
            ? '#38BDF8'
            : p.weaponLevel === 2
              ? '#22D3EE'
              : p.weaponLevel === 3
                ? '#FACC15'
                : '#F472B6';

        if (p.weaponLevel === 1) {
          w.bullets.push({ x: cx - 2.5, y: topY, vx: 0, vy: -560, w: 5, h: 15, damage: 22, owner: 'PLAYER', color, active: true });
          p.fireCooldown = 0.19;
        } else if (p.weaponLevel === 2) {
          w.bullets.push({ x: cx - 12, y: topY + 4, vx: 0, vy: -590, w: 5, h: 15, damage: 20, owner: 'PLAYER', color, active: true });
          w.bullets.push({ x: cx + 7, y: topY + 4, vx: 0, vy: -590, w: 5, h: 15, damage: 20, owner: 'PLAYER', color, active: true });
          p.fireCooldown = 0.17;
        } else if (p.weaponLevel === 3) {
          w.bullets.push({ x: cx - 3, y: topY, vx: 0, vy: -610, w: 6, h: 17, damage: 22, owner: 'PLAYER', color, active: true });
          w.bullets.push({ x: cx - 14, y: topY + 6, vx: -95, vy: -580, w: 5, h: 14, damage: 18, owner: 'PLAYER', color, active: true });
          w.bullets.push({ x: cx + 9, y: topY + 6, vx: 95, vy: -580, w: 5, h: 14, damage: 18, owner: 'PLAYER', color, active: true });
          p.fireCooldown = 0.16;
        } else {
          w.bullets.push({ x: cx - 10, y: topY, vx: -28, vy: -640, w: 5, h: 17, damage: 22, owner: 'PLAYER', color, active: true });
          w.bullets.push({ x: cx + 5, y: topY, vx: 28, vy: -640, w: 5, h: 17, damage: 22, owner: 'PLAYER', color, active: true });
          w.bullets.push({ x: cx - 18, y: topY + 8, vx: -145, vy: -580, w: 5, h: 14, damage: 18, owner: 'PLAYER', color, active: true });
          w.bullets.push({ x: cx + 13, y: topY + 8, vx: 145, vy: -580, w: 5, h: 14, damage: 18, owner: 'PLAYER', color, active: true });
          p.fireCooldown = 0.14;
        }
        soundEngine.playShoot();
      }

      // Level & Wave Management
      if (w.enemiesToSpawn <= 0 && w.enemies.length === 0) {
        if (w.level % 3 === 0 && !w.bossSpawnedForLevel) {
          spawnBossForLevel();
          w.bossSpawnedForLevel = true;
        } else {
          w.level++;
          w.enemiesToSpawn = 7 + w.level * 4;
          w.bossSpawnedForLevel = false;
          w.spawnTimer = 1.0;
          w.levelBannerTimer = 2.2;
        }
      }

      if (w.enemiesToSpawn > 0) {
        w.spawnTimer -= dt;
        if (w.spawnTimer <= 0) {
          spawnEnemyForLevel();
          w.enemiesToSpawn--;
          const baseInterval = Math.max(0.42, 1.32 - (w.level - 1) * 0.11);
          w.spawnTimer = baseInterval + Math.random() * 0.34;
        }
      }

      // Update Bullets
      for (const b of w.bullets) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y < -40 || b.y > CANVAS_H + 40 || b.x < -40 || b.x > CANVAS_W + 40) {
          b.active = false;
        }
      }

      // Update Enemies with Q-Learning AI
      const ai = aiRef.current;
      const pCx = p.x + p.w / 2;
      const pCy = p.y + p.h / 2;

      for (const e of w.enemies) {
        e.age += dt;
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

        const eCx = e.x + e.w / 2;
        const eCy = e.y + e.h / 2;

        const bulletThreat = w.bullets.some(
          (b) =>
            b.active &&
            b.owner === 'PLAYER' &&
            Math.abs(b.x + b.w / 2 - eCx) < 58 &&
            b.y - (e.y + e.h) > 0 &&
            b.y - (e.y + e.h) < 175
        );

        e.aiTimer -= dt;
        if (e.aiTimer <= 0) {
          e.aiTimer = e.type === 'BOSS' ? 0.45 : 0.34;
          const nextState = ai.computeState(eCx, eCy, e.hp, e.maxHp, pCx, pCy, bulletThreat);
          if (e.currentState) {
            let reward = 0.4;
            if (Math.abs(eCx - pCx) < 60 && !bulletThreat) reward += 2.5;
            if (
              bulletThreat &&
              (e.currentAction === 'STRAFE_LEFT' ||
                e.currentAction === 'STRAFE_RIGHT' ||
                e.currentAction === 'EVADE_MANEUVER')
            ) {
              reward += 3.2;
            }
            if (e.x < 24 || e.x > CANVAS_W - e.w - 24) reward -= 2.0;
            ai.updateQValue(e.currentState, e.currentAction, reward, nextState);
          }
          e.currentState = nextState;
          e.currentAction = ai.selectAction(nextState);
        }

        if (e.type === 'BOSS') {
          const r = e.hp / e.maxHp;
          const phase = r > 0.66 ? 1 : r > 0.33 ? 2 : 3;
          e.sweepPhase += dt * (1.2 + phase * 0.45);
          if (e.y < 62) {
            e.y += 95 * dt;
          } else {
            const aiBias =
              e.currentAction === 'STRAFE_LEFT' || e.currentAction === 'EVADE_MANEUVER'
                ? -85
                : e.currentAction === 'STRAFE_RIGHT'
                  ? 85
                  : 0;
            e.x += (Math.cos(e.sweepPhase) * e.baseSpeed + aiBias) * dt;
            e.x = Math.max(18, Math.min(CANVAS_W - e.w - 18, e.x));
          }

          e.fireTimer -= dt;
          if (e.fireTimer <= 0) {
            const baseAngle = Math.atan2(pCy - (e.y + e.h), pCx - eCx);
            const shots = phase === 1 ? 3 : phase === 2 ? 5 : 7;
            for (let i = 0; i < shots; i++) {
              const angle = baseAngle + (i - (shots - 1) / 2) * 0.16;
              const spd = 285 + phase * 28;
              w.bullets.push({
                x: eCx - 4,
                y: e.y + e.h - 6,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                w: 8,
                h: 14,
                damage: 18,
                owner: 'ENEMY',
                color: '#F43F5E',
                active: true,
              });
            }
            e.fireTimer = Math.max(0.45, 1.15 - phase * 0.22);
          }

          e.specialTimer -= dt;
          if (e.specialTimer <= 0) {
            const count = 8 + phase * 3;
            for (let i = 0; i < count; i++) {
              const angle = (Math.PI * 2 * i) / count;
              w.bullets.push({
                x: eCx - 4,
                y: eCy - 4,
                vx: Math.cos(angle) * 220,
                vy: Math.sin(angle) * 220,
                w: 8,
                h: 8,
                damage: 16,
                owner: 'ENEMY',
                color: '#FACC15',
                active: true,
              });
            }
            e.specialTimer = Math.max(1.8, 3.5 - phase * 0.5);
          }
        } else {
          let aiVx = 0;
          let aiVy = e.baseSpeed;
          if (e.currentAction === 'STRAFE_LEFT') aiVx = -e.baseSpeed * 1.25;
          else if (e.currentAction === 'STRAFE_RIGHT') aiVx = e.baseSpeed * 1.25;
          else if (e.currentAction === 'DIVE_ATTACK') {
            aiVx = Math.sign(pCx - eCx) * e.baseSpeed * 0.85;
            aiVy = e.baseSpeed * 1.35;
          } else if (e.currentAction === 'EVADE_MANEUVER') {
            aiVx = (eCx < CANVAS_W / 2 ? 1 : -1) * e.baseSpeed * 1.55;
            aiVy = e.baseSpeed * 0.55;
          } else if (e.currentAction === 'RAPID_FIRE') {
            aiVx = Math.sign(pCx - eCx) * e.baseSpeed * 0.45;
            aiVy = e.baseSpeed * 0.65;
          }

          if (e.type === 'ZIGZAG') aiVx += Math.sin(e.age * 5.0) * 115;
          else if (e.type === 'SNIPER' && e.y > 140 && e.y < 270) aiVy *= 0.25;
          else if (e.type === 'BOMBER') aiVx *= 0.65;

          e.vx = aiVx;
          e.vy = aiVy;
          if (e.x <= 10 && e.vx < 0) e.vx = Math.abs(e.vx);
          if (e.x >= CANVAS_W - e.w - 10 && e.vx > 0) e.vx = -Math.abs(e.vx);

          e.x += e.vx * dt;
          e.y += e.vy * dt;

          if (e.y > CANVAS_H + 50) {
            e.active = false;
            continue;
          }

          e.fireTimer -= dt;
          if (e.fireTimer <= 0 && e.y > 30 && e.y < CANVAS_H - 150) {
            if (e.type === 'SNIPER') {
              const dxE = pCx - eCx;
              const dyE = pCy - (e.y + e.h);
              const len = Math.max(1, Math.hypot(dxE, dyE));
              w.bullets.push({
                x: eCx - 3,
                y: e.y + e.h,
                vx: (dxE / len) * 330,
                vy: (dyE / len) * 330,
                w: 6,
                h: 12,
                damage: 16,
                owner: 'ENEMY',
                color: '#FBBF24',
                active: true,
              });
            } else if (e.type === 'BOMBER') {
              w.bullets.push({ x: eCx - 10, y: e.y + e.h, vx: -55, vy: 245, w: 7, h: 12, damage: 18, owner: 'ENEMY', color: '#F97316', active: true });
              w.bullets.push({ x: eCx + 4, y: e.y + e.h, vx: 55, vy: 245, w: 7, h: 12, damage: 18, owner: 'ENEMY', color: '#F97316', active: true });
            } else {
              w.bullets.push({ x: eCx - 3, y: e.y + e.h, vx: 0, vy: 280, w: 6, h: 12, damage: 14, owner: 'ENEMY', color: '#F43F5E', active: true });
            }
            e.fireTimer = e.currentAction === 'RAPID_FIRE' ? 0.85 + Math.random() * 0.4 : 1.65 + Math.random() * 0.85;
          }
        }
      }

      // PowerUps
      for (const pu of w.powerUps) {
        pu.age += dt;
        pu.y += 115 * dt;
        pu.x = pu.originX + Math.sin(pu.age * 4) * 14;
        if (pu.y > CANVAS_H + 40) pu.active = false;
      }

      // Particles
      for (const pt of w.particles) {
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.97;
        pt.vy *= 0.97;
      }

      // Collisions: Player Bullets vs Enemies
      for (const b of w.bullets) {
        if (!b.active || b.owner !== 'PLAYER') continue;
        for (const e of w.enemies) {
          if (!e.active) continue;
          if (rectsIntersect(b.x, b.y, b.w, b.h, e.x, e.y, e.w, e.h)) {
            b.active = false;
            e.hp -= b.damage;
            e.hitFlash = 0.08;
            spawnParticles(b.x + b.w / 2, b.y, 4, '#38BDF8');

            if (e.currentState) {
              ai.updateQValue(e.currentState, e.currentAction, -10.0, e.currentState);
            }

            if (e.hp <= 0) {
              e.active = false;
              soundEngine.playExplosion();
              w.comboCount++;
              w.comboTimer = 3.5;
              const comboMult = 1 + Math.min(4, Math.floor(w.comboCount / 3));
              const mult = w.scoreBoostTimer > 0 ? comboMult * 2 : comboMult;
              w.score += e.scoreValue * mult;
              if (w.score > w.highScore) {
                w.highScore = w.score;
                try {
                  localStorage.setItem(HIGH_SCORE_KEY, String(w.highScore));
                } catch {
                  // Ignore storage errors
                }
              }

              spawnParticles(e.x + e.w / 2, e.y + e.h / 2, e.type === 'BOSS' ? 42 : 18, '#FB923C');

              const dropRoll = Math.random();
              if (e.type === 'BOSS') {
                w.powerUps.push({ x: e.x + e.w / 2 - 26, originX: e.x + e.w / 2 - 26, y: e.y + e.h / 2, w: 26, h: 26, type: 'WEAPON_UPGRADE', age: 0, active: true });
                w.powerUps.push({ x: e.x + e.w / 2 + 12, originX: e.x + e.w / 2 + 12, y: e.y + e.h / 2, w: 26, h: 26, type: 'HEALTH', age: 0, active: true });
              } else if (dropRoll < 0.36) {
                w.powerUps.push({ x: e.x + e.w / 2 - 12, originX: e.x + e.w / 2 - 12, y: e.y + e.h / 2, w: 24, h: 24, type: 'COIN', age: 0, active: true });
              } else if (dropRoll < 0.5) {
                const types: PowerUpType[] = ['HEALTH', 'WEAPON_UPGRADE', 'SHIELD', 'SCORE_BOOST'];
                const t = types[Math.floor(Math.random() * types.length)];
                w.powerUps.push({ x: e.x + e.w / 2 - 12, originX: e.x + e.w / 2 - 12, y: e.y + e.h / 2, w: 26, h: 26, type: t, age: 0, active: true });
              }
            }
            break;
          }
        }
      }

      const damagePlayer = (amount: number) => {
        if (p.shieldTimer > 0 || p.invulnTimer > 0 || !p.active) return;
        p.health -= amount;
        p.invulnTimer = 0.85;
        soundEngine.playHit();
        spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 10, '#F43F5E');

        if (p.health <= 0) {
          p.lives--;
          if (p.lives > 0) {
            p.health = p.maxHealth;
            p.invulnTimer = 1.8;
            p.shieldTimer = 2.0;
          } else {
            p.health = 0;
            p.active = false;
            stateRef.current = 'GAME_OVER';
            setGameState('GAME_OVER');
            soundEngine.stopMusic();
          }
        }
      };

      // Enemy bullets vs Player
      for (const b of w.bullets) {
        if (!b.active || b.owner !== 'ENEMY') continue;
        if (rectsIntersect(b.x, b.y, b.w, b.h, p.x, p.y, p.w, p.h)) {
          b.active = false;
          damagePlayer(b.damage);
        }
      }

      // Enemy body vs Player
      for (const e of w.enemies) {
        if (!e.active) continue;
        if (rectsIntersect(e.x, e.y, e.w, e.h, p.x, p.y, p.w, p.h)) {
          damagePlayer(e.contactDamage);
          if (e.type !== 'BOSS') {
            e.active = false;
            spawnParticles(e.x + e.w / 2, e.y + e.h / 2, 14, '#F97316');
          }
        }
      }

      // PowerUps vs Player
      for (const pu of w.powerUps) {
        if (!pu.active) continue;
        if (rectsIntersect(pu.x, pu.y, pu.w, pu.h, p.x, p.y, p.w, p.h)) {
          pu.active = false;
          spawnParticles(pu.x + pu.w / 2, pu.y + pu.h / 2, 8, '#FACC15');
          if (pu.type === 'HEALTH') {
            p.health = Math.min(p.maxHealth, p.health + 35);
            soundEngine.playPowerUp();
          } else if (pu.type === 'WEAPON_UPGRADE') {
            if (p.weaponLevel < 4) p.weaponLevel++;
            else w.score += 150;
            soundEngine.playPowerUp();
          } else if (pu.type === 'SHIELD') {
            p.shieldTimer = 8.5;
            soundEngine.playPowerUp();
          } else if (pu.type === 'SCORE_BOOST') {
            w.scoreBoostTimer = 8.0;
            soundEngine.playPowerUp();
          } else {
            p.coins += 10;
            w.score += 25;
            soundEngine.playCoin();
          }
          if (w.score > w.highScore) {
            w.highScore = w.score;
            try {
              localStorage.setItem(HIGH_SCORE_KEY, String(w.highScore));
            } catch {
              // Ignore
            }
          }
        }
      }

      // Cleanup
      w.bullets = w.bullets.filter((b) => b.active);
      w.enemies = w.enemies.filter((e) => e.active);
      w.powerUps = w.powerUps.filter((pu) => pu.active);
      w.particles = w.particles.filter((pt) => pt.life > 0);
    };

    const renderScene = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = worldRef.current;

      // Deep space background
      ctx.fillStyle = '#070B14';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Stars
      for (const s of w.stars) {
        ctx.fillStyle = s.size === 3 ? 'rgba(226, 232, 240, 0.85)' : 'rgba(148, 163, 184, 0.5)';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // PowerUps
      for (const pu of w.powerUps) {
        const colors: Record<PowerUpType, [string, string]> = {
          HEALTH: ['#10B981', '+HP'],
          WEAPON_UPGRADE: ['#F59E0B', 'WPN'],
          SHIELD: ['#38BDF8', 'SHD'],
          SCORE_BOOST: ['#A855F7', '2X'],
          COIN: ['#FACC15', '$'],
        };
        const [color, label] = colors[pu.type];
        const cx = pu.x + pu.w / 2;
        const cy = pu.y + pu.h / 2;

        ctx.fillStyle = `${color}33`;
        ctx.beginPath();
        ctx.arc(cx, cy, pu.w * 0.65, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, pu.w * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, cy + 0.5);
      }

      // Bullets
      for (const b of w.bullets) {
        ctx.fillStyle = `${b.color}55`;
        ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(b.x + 1, b.y + 2, Math.max(2, b.w - 2), Math.max(3, b.h * 0.45));
      }

      // Enemies
      for (const e of w.enemies) {
        const cx = e.x + e.w / 2;
        const cy = e.y + e.h / 2;

        if (e.type === 'BOSS') {
          ctx.fillStyle = '#BE123C';
          ctx.strokeStyle = '#FDA4AF';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, e.y + e.h - 4);
          ctx.lineTo(e.x + e.w - 6, cy + 8);
          ctx.lineTo(e.x + e.w - 18, e.y + 14);
          ctx.lineTo(e.x + 18, e.y + 14);
          ctx.lineTo(e.x + 6, cy + 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(cx, cy, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(cx, cy, 6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const palette: Record<Exclude<EnemyType, 'BOSS'>, [string, string]> = {
            SCOUT: ['#F43F5E', '#FDA4AF'],
            ZIGZAG: ['#A855F7', '#E9D5FF'],
            SNIPER: ['#F59E0B', '#FDE047'],
            BOMBER: ['#EA580C', '#FED7AA'],
          };
          const [body, trim] = palette[e.type];
          ctx.fillStyle = body;
          ctx.strokeStyle = trim;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx, e.y + e.h - 3);
          ctx.lineTo(e.x + e.w - 3, e.y + 11);
          ctx.lineTo(e.x + e.w - 9, e.y + 4);
          ctx.lineTo(cx, e.y + 12);
          ctx.lineTo(e.x + 9, e.y + 4);
          ctx.lineTo(e.x + 3, e.y + 11);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = trim;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        if (e.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath();
          ctx.arc(cx, cy, e.w * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }

        if (e.type !== 'BOSS' && e.hp < e.maxHp) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(e.x, e.y - 7, e.w, 4);
          ctx.fillStyle = '#F43F5E';
          ctx.fillRect(e.x, e.y - 7, e.w * Math.max(0, e.hp / e.maxHp), 4);
        }
      }

      // Player
      const p = w.player;
      if (p.active && !(p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0)) {
        const px = p.x + p.w / 2;
        const flameLen = 10 + Math.sin(p.thrusterPhase) * 4;
        ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
        ctx.beginPath();
        ctx.ellipse(px, p.y + p.h + 1, 5.5, flameLen * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, p.y + 3);
        ctx.lineTo(p.x + p.w - 3, p.y + p.h - 9);
        ctx.lineTo(p.x + p.w - 9, p.y + p.h - 3);
        ctx.lineTo(px, p.y + p.h - 11);
        ctx.lineTo(p.x + 9, p.y + p.h - 3);
        ctx.lineTo(p.x + 3, p.y + p.h - 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.ellipse(px, p.y + p.h * 0.48, 4, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        if (p.shieldTimer > 0) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, p.y + p.h / 2, p.w * 0.68, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Particles
      for (const pt of w.particles) {
        const ratio = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = ratio;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(1.5, pt.size * ratio * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Level banner
      if (w.levelBannerTimer > 0 && stateRef.current === 'PLAYING') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 1;
        ctx.fillRect(CANVAS_W / 2 - 130, CANVAS_H / 2 - 34, 260, 56);
        ctx.strokeRect(CANVAS_W / 2 - 130, CANVAS_H / 2 - 34, 260, 56);
        ctx.fillStyle = '#38BDF8';
        ctx.font = 'bold 22px "Outfit", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.level % 3 === 0 ? `LEVEL ${w.level} · BOSS SECTOR` : `LEVEL ${w.level}`, CANVAS_W / 2, CANVAS_H / 2 - 6);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      updateStep(dt);
      renderScene();

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        if (stateRef.current === 'PLAYING') {
          syncHudAndTelemetry();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [syncHudAndTelemetry]);

  const setVirtualKey = (code: string, pressed: boolean) => {
    keysRef.current[code] = pressed;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 items-start">
      {/* Left Column: HUD + Game Canvas */}
      <div className="bg-[#0E1525] border border-slate-800 rounded-xl p-4 sm:p-5">
        {/* Top Unobtrusive HUD */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 mb-3 border-b border-slate-800">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <div>
              <span className="text-slate-400 mr-1.5">Score</span>
              <span className="font-mono tabular-nums font-semibold text-white">{hud.score.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">Best</span>
              <span className="font-mono tabular-nums font-semibold text-amber-400">{hud.highScore.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">Level</span>
              <span className="font-mono tabular-nums font-semibold text-sky-400">{hud.level}</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">Coins</span>
              <span className="font-mono tabular-nums font-semibold text-amber-300">{hud.coins}</span>
            </div>
            <div>
              <span className="text-slate-400 mr-1.5">Combo</span>
              <span className="font-mono tabular-nums font-semibold text-violet-400">x{hud.multiplier}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {gameState === 'PLAYING' || gameState === 'PAUSED' ? (
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {gameState === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{gameState === 'PAUSED' ? 'Resume' : 'Pause'}</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-sky-400" />}
              <span>{muted ? 'Muted' : 'Sound'}</span>
            </button>
          </div>
        </div>

        {/* Status Meter Row (Non-hue-only explicit labels + bars) */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3 text-xs">
          <div className="flex items-center gap-3 min-w-[220px]">
            <span className="text-slate-300 font-medium whitespace-nowrap">
              HP: <span className="font-mono tabular-nums">{hud.health}/{hud.maxHealth}</span>
            </span>
            <div className="w-36 h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${hud.health > 35 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                style={{ width: `${Math.max(0, (hud.health / hud.maxHealth) * 100)}%` }}
              />
            </div>
            <span className="text-slate-400 font-mono tabular-nums">
              {hud.health > 35 ? 'STABLE' : 'CRITICAL'}
            </span>
          </div>

          <div className="flex items-center gap-4 text-slate-300 font-mono tabular-nums">
            <span>Lives: {hud.lives}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>Weapon Lv.{hud.weaponLevel}</span>
            {hud.shieldTimer > 0 ? (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-sky-400">Shield {hud.shieldTimer.toFixed(1)}s</span>
              </>
            ) : null}
          </div>
        </div>

        {/* Boss Health Bar when active */}
        {hud.bossHpRatio !== null ? (
          <div className="mb-3 px-3 py-2 bg-rose-950/30 border border-rose-500/30 rounded-lg flex items-center gap-3">
            <span className="text-xs font-semibold text-rose-300 whitespace-nowrap">
              Dreadnought Boss · Phase {hud.bossPhase}
            </span>
            <div className="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-rose-500 transition-all duration-100"
                style={{ width: `${hud.bossHpRatio * 100}%` }}
              />
            </div>
          </div>
        ) : null}

        {/* Game Canvas + Overlays */}
        <div className="relative w-full overflow-hidden rounded-lg border border-slate-800 bg-[#070B14]">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="w-full h-auto block aspect-[820/580]"
          />

          {gameState === 'TITLE_MENU' ? (
            <div className="absolute inset-0 bg-[#070B14]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <p className="text-xs font-mono text-sky-400 tracking-wide mb-2">
                Java Swing &amp; Q-Learning Interactive Simulation
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight mb-3 text-balance">
                Galaxy Defender
              </h2>
              <p className="text-sm text-slate-300 max-w-md mb-6 leading-relaxed">
                Pilot your interceptor with Arrow keys or WASD, fire with Spacebar, collect upgrades, and outsmart enemies powered by a live Q-Learning policy.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Start Game</span>
                </button>
              </div>
              <div className="mt-6 text-xs text-slate-400 flex flex-wrap items-center justify-center gap-3">
                <span>Move: WASD / Arrows</span>
                <span aria-hidden="true">·</span>
                <span>Fire: Space</span>
                <span aria-hidden="true">·</span>
                <span>Pause: P</span>
              </div>
            </div>
          ) : null}

          {gameState === 'PAUSED' ? (
            <div className="absolute inset-0 bg-[#070B14]/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <h3 className="font-display text-3xl font-bold text-white mb-2">Game Paused</h3>
              <p className="text-sm text-slate-300 mb-6">Press P or Resume to continue defending the sector.</p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart</span>
                </button>
              </div>
            </div>
          ) : null}

          {gameState === 'GAME_OVER' ? (
            <div className="absolute inset-0 bg-[#070B14]/88 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <h3 className="font-display text-3xl sm:text-4xl font-bold text-rose-400 mb-2">Game Over</h3>
              <p className="text-sm text-slate-300 mb-6 font-mono tabular-nums">
                Score: {hud.score.toLocaleString()} · High Score: {hud.highScore.toLocaleString()} · Level {hud.level}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Touch / Mouse Auxiliary Controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/70">
          <div className="flex items-center gap-1.5">
            {[
              { code: 'ArrowLeft', icon: ArrowLeft, label: 'Move left' },
              { code: 'ArrowUp', icon: ArrowUp, label: 'Move up' },
              { code: 'ArrowDown', icon: ArrowDown, label: 'Move down' },
              { code: 'ArrowRight', icon: ArrowRight, label: 'Move right' },
            ].map(({ code, icon: Icon, label }) => (
              <button
                key={code}
                type="button"
                aria-label={label}
                onMouseDown={() => setVirtualKey(code, true)}
                onMouseUp={() => setVirtualKey(code, false)}
                onMouseLeave={() => setVirtualKey(code, false)}
                onTouchStart={(e) => {
                  e.preventDefault();
                  setVirtualKey(code, true);
                }}
                onTouchEnd={() => setVirtualKey(code, false)}
                className="w-10 h-10 flex items-center justify-center bg-slate-800 hover:bg-slate-700 active:bg-sky-500/30 text-slate-200 rounded-lg border border-slate-700 transition-colors cursor-pointer"
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onMouseDown={() => setVirtualKey('Space', true)}
            onMouseUp={() => setVirtualKey('Space', false)}
            onMouseLeave={() => setVirtualKey('Space', false)}
            onTouchStart={(e) => {
              e.preventDefault();
              setVirtualKey('Space', true);
            }}
            onTouchEnd={() => setVirtualKey('Space', false)}
            className="inline-flex items-center gap-2 px-5 h-10 bg-amber-500 hover:bg-amber-400 active:bg-amber-300 text-slate-950 font-semibold text-xs rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Crosshair className="w-4 h-4" />
            <span>Hold to Fire</span>
          </button>
        </div>
      </div>

      {/* Right Column: Live Q-Learning Telemetry & Power-Up Legend */}
      <aside className="bg-[#0E1525] border border-slate-800 rounded-xl p-5 space-y-5">
        <div>
          <h3 className="font-display text-base font-semibold text-white mb-1">
            Q-Learning Enemy AI
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Enemies discretize their position, bullet threat, and HP into a state key and update action Q-values via the Bellman equation.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center bg-[#070B14] border border-slate-800/80 rounded-lg p-3">
          <div>
            <div className="text-[11px] text-slate-400">Q-States</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-sky-400">
              {qTelemetry.qTableSize}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Epsilon</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-amber-400">
              {qTelemetry.epsilon.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Updates</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-emerald-400">
              {qTelemetry.totalUpdates}
            </div>
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Active State</span>
            <span className="font-mono text-slate-200 truncate max-w-[180px]" title={qTelemetry.lastState}>
              {qTelemetry.lastState}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Chosen Action</span>
            <span className="font-mono text-sky-400">{qTelemetry.lastAction}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Last Reward</span>
            <span className={`font-mono tabular-nums ${qTelemetry.lastReward >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {qTelemetry.lastReward >= 0 ? '+' : ''}
              {qTelemetry.lastReward.toFixed(1)}
            </span>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="text-xs font-medium text-slate-300">State Action Q-Values</div>
          {AI_ACTIONS.map((action, idx) => {
            const val = qTelemetry.activeStateValues[idx] ?? 0;
            const norm = Math.min(100, Math.max(4, ((val + 12) / 24) * 100));
            return (
              <div key={action} className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={action === qTelemetry.lastAction ? 'text-sky-300 font-semibold' : 'text-slate-400'}>
                    {action}
                  </span>
                  <span className="tabular-nums text-slate-300">{val.toFixed(2)}</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${val >= 0 ? 'bg-sky-500' : 'bg-rose-500'}`}
                    style={{ width: `${norm}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
          <div className="font-medium text-slate-300">Drops &amp; Upgrades</div>
          <div className="grid grid-cols-2 gap-y-1.5 gap-x-2 text-slate-400">
            <span>+HP · Restore 35 HP</span>
            <span>WPN · Upgrade Laser</span>
            <span>SHD · 8.5s Energy Shield</span>
            <span>2X · Score Boost</span>
            <span>$ · +10 Coins</span>
          </div>
        </div>
      </aside>
    </div>
  );
};
