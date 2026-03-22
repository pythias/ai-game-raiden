// Game class - 主游戏类
import { Player } from './Player.js';
import { Enemy } from './Enemy.js';
import { Bullet } from './Bullet.js';
import { Explosion } from './Explosion.js';
import { PowerUp } from './PowerUp.js';
import { Boss } from './Boss.js';
import * as Constants from './constants.js';

export class Game {
    constructor() {
        // 设置全局游戏实例
        window.game = this;
        
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        this.gameState = 'start';
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.stage = 1;
        this.stageProgress = 0;
        this.stageLength = 1000;
        
        this.player = null;
        this.bullets = [];
        this.enemies = [];
        this.explosions = [];
        this.powerUps = [];
        this.bosses = [];
        
        this.keys = {};
        this.lastShot = 0;
        this.shotCooldown = 150;
        
        this.enemySpawnTimer = 0;
        this.enemySpawnInterval = 3000;
        this.enemiesSpawned = 0;
        
        this.bombs = 3;
        this.bombActive = false;
        this.bombTimer = 0;
        this.bombRadius = 0;
        
        this.flashShotMultiplier = 1.0;
        this.flashShotTimer = 0;
        this.lastKillTime = 0;
        this.killedEnemies = [];
        this.comboDisplay = [];
        
        this.scoringSystem = {
            powerUpsCollected: 0,
            excessPowerUps: 0,
            perfectStages: 0,
            noDamageStages: 0,
            maxCombo: 0,
            currentCombo: 0,
            totalKills: 0,
            bossKills: 0,
            timeBonuses: [],
            accuracy: { hits: 0, shots: 0 }
        };
        
        this.stageStartTime = 0;
        this.stageDamageTaken = false;
        
        this.audioSystem = {
            bgm: null,
            enabled: true,
            volume: 0.7
        };
        
        this.difficulty = {
            enemySpeedMult: 1.0,
            enemySpawnIntervalMult: 1.0,
            enemyDamageMult: 1.0,
            playerDamageMult: 1.0,
            enemyLifeMult: 1.0
        };
        
        this.performanceLevel = 0;
        this.lastFrameTime = 0;
    }
    
    init() {
        this.setupEventListeners();
        this.player = new Player(this.width / 2, this.height - 100);
        this.setDifficulty('normal');
        this.drawStartScreen();
    }
    
    setDifficulty(difficulty) {
        const difficulties = {
            'easy': {
                enemySpeedMult: 0.7,
                enemySpawnIntervalMult: 1.5,
                enemyDamageMult: 0.5,
                playerDamageMult: 2.0,
                enemyLifeMult: 0.7
            },
            'normal': {
                enemySpeedMult: 1.0,
                enemySpawnIntervalMult: 1.0,
                enemyDamageMult: 1.0,
                playerDamageMult: 1.0,
                enemyLifeMult: 1.0
            },
            'hard': {
                enemySpeedMult: 1.3,
                enemySpawnIntervalMult: 0.8,
                enemyDamageMult: 1.5,
                playerDamageMult: 0.8,
                enemyLifeMult: 1.3
            }
        };
        
        this.difficulty = difficulties[difficulty] || difficulties['normal'];
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            
            // 暂停功能
            if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && 
                (this.gameState === 'playing' || this.gameState === 'paused')) {
                this.togglePause();
                return;
            }
            
            if (this.gameState === 'start') {
                if (e.key === 'Enter' || e.key === ' ') {
                    this.start();
                }
            } else if (this.gameState === 'playing') {
                if (e.key === ' ' || e.key === 'Shift') {
                    this.shoot();
                }
                
                if (e.key === 'q') {
                    this.player.switchPrimaryWeapon();
                }
                if (e.key === 'w') {
                    this.player.switchSecondaryWeapon();
                }
                
                if (e.key === 'x' || e.key === 'X') {
                    this.useBomb();
                }
            } else if (this.gameState === 'gameOver') {
                if (e.key === 'Enter' || e.key === ' ') {
                    this.restart();
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
        
        // 触摸控制
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing') {
                this.shoot();
            }
        }, { passive: false });
    }
    
    start() {
        this.gameState = 'playing';
        this.score = 0;
        this.lives = 3;
        this.stage = 1;
        this.bullets = [];
        this.enemies = [];
        this.explosions = [];
        this.powerUps = [];
        this.bosses = [];
        this.player = new Player(this.width / 2, this.height - 100);
        this.stageStartTime = Date.now();
        this.gameLoop();
    }
    
    restart() {
        this.start();
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.showPauseScreen();
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.hidePauseScreen();
            this.gameLoop();
        }
    }
    
    showPauseScreen() {
        let pauseDiv = document.getElementById('pauseScreen');
        if (!pauseDiv) {
            pauseDiv = document.createElement('div');
            pauseDiv.id = 'pauseScreen';
            pauseDiv.style.cssText = `
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 30px 50px;
                font-family: Arial, sans-serif;
                text-align: center;
                border-radius: 10px;
                border: 2px solid #00FF00;
            `;
            pauseDiv.innerHTML = `
                <h2 style="margin: 0 0 20px 0; color: #00FF00;">暂停</h2>
                <p>按 P 或 Escape 继续</p>
            `;
            document.getElementById('gameContainer').appendChild(pauseDiv);
        }
        pauseDiv.style.display = 'block';
    }
    
    hidePauseScreen() {
        const pauseDiv = document.getElementById('pauseScreen');
        if (pauseDiv) {
            pauseDiv.style.display = 'none';
        }
    }
    
    gameLoop() {
        if (this.gameState !== 'playing') return;
        
        const now = performance.now();
        const frameTime = now - this.lastFrameTime;
        this.lastFrameTime = now;
        
        this.update();
        this.draw();
        
        const targetFrameTime = 16.67;
        const delay = Math.max(0, targetFrameTime - frameTime);
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        // 更新玩家
        if (this.player) {
            this.player.update(this.keys, this.width, this.height);
        }
        
        // 更新子弹
        this.updateBullets();
        
        // 更新敌机
        this.updateEnemies();
        
        // 更新爆炸
        this.updateExplosions();
        
        // 更新道具
        this.updatePowerUps();
        
        // 更新BOSS
        this.updateBosses();
        
        // 生成敌机
        this.spawnEnemies();
        
        // 碰撞检测
        this.checkCollisions();
        
        // 更新炸弹
        this.updateBombs();
        
        // 更新UI
        this.updateUI();
    }
    
    updateBullets() {
        this.bullets = this.bullets.filter(bullet => {
            bullet.update(this);
            return !bullet.isOffScreen(this.width, this.height);
        });
    }
    
    updateEnemies() {
        this.enemies = this.enemies.filter(enemy => {
            enemy.update(this.width);
            return !enemy.isOffScreen(this.height);
        });
    }
    
    updateExplosions() {
        this.explosions.forEach(exp => exp.update());
        this.explosions = this.explosions.filter(exp => !exp.isFinished());
    }
    
    updatePowerUps() {
        this.powerUps = this.powerUps.filter(powerUp => {
            powerUp.update(2);
            return !powerUp.isOffScreen(this.height);
        });
    }
    
    updateBosses() {
        this.bosses.forEach(boss => boss.update(this.width));
        this.bosses = this.bosses.filter(boss => !boss.isDead());
    }
    
    spawnEnemies() {
        this.enemySpawnTimer += 16;
        
        if (this.enemySpawnTimer >= this.enemySpawnInterval * this.difficulty.enemySpawnIntervalMult) {
            this.enemySpawnTimer = 0;
            
            const enemyTypes = ['basic', 'advanced', 'fast', 'crystal_red', 'crystal_blue', 'heavy'];
            const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
            const x = Math.random() * (this.width - 60) + 30;
            
            this.enemies.push(new Enemy(x, -30, type));
            this.enemiesSpawned++;
        }
    }
    
    checkCollisions() {
        // 玩家子弹与敌机碰撞
        this.bullets.forEach(bullet => {
            if (bullet.owner !== 'player') return;
            
            this.enemies.forEach(enemy => {
                if (this.checkCollision(bullet, enemy)) {
                    bullet.life = 0;
                    enemy.life -= bullet.damage;
                    
                    this.scoringSystem.accuracy.hits++;
                    
                    if (enemy.life <= 0) {
                        this.createExplosion(enemy.x, enemy.y, 'normal');
                        this.score += enemy.points;
                        this.scoringSystem.totalKills++;
                        
                        // 掉落道具
                        if (Math.random() < 0.3) {
                            this.powerUps.push(new PowerUp(enemy.x, enemy.y));
                        }
                    }
                }
            });
            
            // 与BOSS碰撞
            this.bosses.forEach(boss => {
                if (this.checkCollision(bullet, boss)) {
                    bullet.life = 0;
                    boss.takeDamage(bullet.damage);
                    this.scoringSystem.accuracy.hits++;
                    
                    if (boss.isDead()) {
                        this.createExplosion(boss.x, boss.y, 'large');
                        this.score += boss.points;
                        this.scoringSystem.bossKills++;
                    }
                }
            });
        });
        
        // 敌机子弹与玩家碰撞
        if (this.player && !this.player.isInvincible()) {
            this.bullets.forEach(bullet => {
                if (bullet.owner !== 'enemy' && bullet.owner !== 'boss') return;
                
                if (this.checkCollision(bullet, this.player)) {
                    bullet.life = 0;
                    this.playerHit();
                }
            });
            
            // 敌机与玩家碰撞
            this.enemies.forEach(enemy => {
                if (this.checkCollision(enemy, this.player)) {
                    enemy.life = 0;
                    this.createExplosion(enemy.x, enemy.y, 'normal');
                    this.playerHit();
                }
            });
        }
        
        // 玩家吃道具
        if (this.player) {
            this.powerUps.forEach(powerUp => {
                if (this.checkCollision(powerUp, this.player)) {
                    powerUp.y = this.height + 100; // 移除
                    this.player.collectPowerUp(powerUp.type, this);
                    this.scoringSystem.powerUpsCollected++;
                }
            });
        }
    }
    
    checkCollision(obj1, obj2) {
        const dx = obj1.x - obj2.x;
        const dy = obj1.y - obj2.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < (obj1.radius || 10) + (obj2.radius || 10);
    }
    
    playerHit() {
        if (this.player.isInvincible()) return;
        
        this.lives--;
        this.createExplosion(this.player.x, this.player.y, 'normal');
        this.stageDamageTaken = true;
        
        if (this.lives <= 0) {
            this.gameOver();
        } else {
            this.player.startInvincible();
        }
    }
    
    createExplosion(x, y, type) {
        this.explosions.push(new Explosion(x, y, type));
    }
    
    shoot() {
        const now = Date.now();
        if (now - this.lastShot < this.shotCooldown) return;
        this.lastShot = now;
        
        if (!this.player) return;
        
        // 主武器
        const primaryWeapon = this.player.primaryWeapon;
        const primaryLevel = this.player.primaryLevel[primaryWeapon] || 0;
        
        this.shootPrimary(primaryWeapon, primaryLevel);
        
        // 副武器
        const secondaryWeapon = this.player.secondaryWeapon;
        const secondaryLevel = this.player.secondaryLevel[secondaryWeapon] || 0;
        
        if (secondaryLevel > 0) {
            this.shootSecondary(secondaryWeapon, secondaryLevel);
        }
        
        this.scoringSystem.accuracy.shots++;
    }
    
    shootPrimary(weapon, level) {
        const levelMultiplier = 1 + level;
        
        switch(weapon) {
            case 'vulcan':
                this.shootVulcan(levelMultiplier);
                break;
            case 'laser':
                this.shootLaser(levelMultiplier);
                break;
            case 'proton':
                this.shootProton(levelMultiplier);
                break;
        }
    }
    
    shootSecondary(weapon, level) {
        switch(weapon) {
            case 'missile':
                this.shootMissile(level);
                break;
            case 'homing':
                this.shootHoming(level);
                break;
            case 'radar':
                this.shootRadar(level);
                break;
        }
    }
    
    shootVulcan(level) {
        const angles = this.player.getWeaponAngles('vulcan', level);
        angles.forEach(angle => {
            this.bullets.push(new Bullet(
                this.player.x,
                this.player.y - 20,
                'vulcan',
                level,
                'player',
                angle
            ));
        });
    }
    
    shootLaser(level) {
        this.bullets.push(new Bullet(
            this.player.x - 10,
            this.player.y - 20,
            'laser',
            level,
            'player',
            0
        ));
        this.bullets.push(new Bullet(
            this.player.x + 10,
            this.player.y - 20,
            'laser',
            level,
            'player',
            0
        ));
    }
    
    shootProton(level) {
        const angle = this.player.lastVx * 0.1;
        this.bullets.push(new Bullet(
            this.player.x,
            this.player.y - 20,
            'proton',
            level,
            'player',
            angle
        ));
    }
    
    shootMissile(level) {
        this.bullets.push(new Bullet(
            this.player.x - 15,
            this.player.y - 10,
            'missile',
            level,
            'player',
            -0.2
        ));
        this.bullets.push(new Bullet(
            this.player.x + 15,
            this.player.y - 10,
            'missile',
            level,
            'player',
            0.2
        ));
    }
    
    shootHoming(level) {
        this.bullets.push(new Bullet(
            this.player.x,
            this.player.y - 20,
            'homing',
            level,
            'player',
            0
        ));
    }
    
    shootRadar(level) {
        this.bullets.push(new Bullet(
            this.player.x,
            this.player.y - 20,
            'radar',
            level,
            'player',
            0
        ));
    }
    
    useBomb() {
        if (this.bombs <= 0 || this.bombActive) return;
        
        this.bombs--;
        this.bombActive = true;
        this.bombTimer = 60;
        this.bombRadius = 0;
        
        // 清除所有敌机
        this.enemies.forEach(enemy => {
            this.createExplosion(enemy.x, enemy.y, 'normal');
            this.score += enemy.points;
        });
        this.enemies = [];
        
        this.updateBombUI();
    }
    
    updateBombs() {
        if (this.bombActive) {
            this.bombTimer--;
            this.bombRadius += 15;
            
            if (this.bombTimer <= 0) {
                this.bombActive = false;
            }
        }
    }
    
    updateBombUI() {
        const bombEl = document.getElementById('bombCount');
        if (bombEl) {
            bombEl.textContent = `💣 ${this.bombs}`;
        }
    }
    
    updateUI() {
        const scoreEl = document.getElementById('score');
        const livesEl = document.getElementById('lives');
        const stageEl = document.getElementById('stage');
        
        if (scoreEl) scoreEl.textContent = `分数: ${this.score}`;
        if (livesEl) livesEl.textContent = `生命: ${'❤️'.repeat(this.lives)}`;
        if (stageEl) stageEl.textContent = `关卡: ${this.stage}`;
    }
    
    draw() {
        // 清空画布
        this.ctx.fillStyle = '#000011';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 绘制星空背景
        this.drawStarfield();
        
        // 绘制游戏对象
        this.powerUps.forEach(p => p.draw(this.ctx));
        this.enemies.forEach(e => e.draw(this.ctx));
        this.bosses.forEach(b => b.draw(this.ctx));
        this.bullets.forEach(b => b.draw(this.ctx));
        this.explosions.forEach(e => e.draw(this.ctx));
        
        if (this.player) {
            this.player.draw(this.ctx);
        }
        
        // 绘制炸弹效果
        if (this.bombActive) {
            this.drawBomb(this.ctx);
        }
    }
    
    drawStarfield() {
        this.ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 50; i++) {
            const x = (i * 137 + this.stageProgress) % this.width;
            const y = (i * 97 + this.stageProgress * 2) % this.height;
            const size = (i % 3) + 1;
            this.ctx.globalAlpha = 0.3 + (i % 5) * 0.1;
            this.ctx.fillRect(x, y, size, size);
        }
        this.ctx.globalAlpha = 1;
        this.stageProgress += 0.5;
    }
    
    drawBomb(ctx) {
        const gradient = ctx.createRadialGradient(
            this.player.x, this.player.y, 0,
            this.player.x, this.player.y, this.bombRadius
        );
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
        gradient.addColorStop(0.5, 'rgba(255, 200, 100, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 100, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, this.bombRadius, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawStartScreen() {
        this.ctx.fillStyle = '#000011';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.ctx.fillStyle = '#00FF00';
        this.ctx.font = 'bold 40px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('雷电3', this.width / 2, this.height / 2 - 50);
        
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '20px Arial';
        this.ctx.fillText('按 Enter 或 Space 开始', this.width / 2, this.height / 2 + 20);
        
        this.ctx.font = '14px Arial';
        this.ctx.fillText('WASD/方向键移动 | 空格射击', this.width / 2, this.height / 2 + 60);
        this.ctx.fillText('Q切换主武器 | W切换副武器 | X炸弹', this.width / 2, this.height / 2 + 85);
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.ctx.fillStyle = '#FF0000';
        this.ctx.font = 'bold 40px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('游戏结束', this.width / 2, this.height / 2 - 30);
        
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = '24px Arial';
        this.ctx.fillText(`最终分数: ${this.score}`, this.width / 2, this.height / 2 + 20);
        
        this.ctx.font = '16px Arial';
        this.ctx.fillText('按 Enter 重新开始', this.width / 2, this.height / 2 + 60);
    }
}

// 让 Game 类可全局访问（用于敌机子弹等）
window.Game = Game;
