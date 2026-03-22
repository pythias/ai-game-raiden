class Game {
    constructor() {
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
        this.stageLength = 1000; // 每个阶段的敌机生成数量
        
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
        
        // 炸弹系统
        this.bombs = 3;
        this.bombActive = false;
        this.bombTimer = 0;
        this.bombRadius = 0;
        
        // Flash Shot连击系统
        this.flashShotMultiplier = 1.0;
        this.flashShotTimer = 0;
        this.lastKillTime = 0;
        this.killedEnemies = [];
        this.comboDisplay = [];
        
        // 深度评分系统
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
        
        // 音效系统
        this.audioSystem = {
            bgm: null,
            shoot: null,
            explosion: null,
            powerup: null,
            boss: null,
            flashshot: null,
            enabled: true,
            volume: 0.7,
            rhythmSync: {
                enabled: true,
                beatInterval: 500, // 节拍间隔（毫秒）
                lastBeat: 0,
                currentTrack: 1
            }
        };
        
        // 双人对战模式
        this.twoPlayerMode = false;
        this.player2 = null;
        
        // 隐藏要素
        this.hiddenElements = {
            fairies: [],
            secretAreas: [],
            bonusStages: []
        };
        
        // 存档系统
        this.saveSystem = {
            highScores: [],
            achievements: [],
            settings: {}
        };
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.setupAudioSystem();
        this.loadSaveData();
        this.player = new Player(this.width / 2, this.height - 100);
        
        // 设置默认难度
        this.setDifficulty('normal');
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
            },
            'lunatic': {
                enemySpeedMult: 1.6,
                enemySpawnIntervalMult: 0.6,
                enemyDamageMult: 2.0,
                playerDamageMult: 0.5,
                enemyLifeMult: 1.8
            }
        };
        
        this.difficulty = difficulties[difficulty] || difficulties['normal'];
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            
            // 暂停功能 - 按 P 或 Escape 暂停
            if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && 
                (this.gameState === 'playing' || this.gameState === 'paused')) {
                this.togglePause();
                return;
            }
            
            if (this.gameState === 'playing') {
                if (e.key === ' ' || e.key === 'Shift') {
                    this.shoot();
                }
                
                // 武器切换控制
                if (e.key === 'q') {
                    this.player.switchPrimaryWeapon();
                }
                if (e.key === 'w') {
                    this.player.switchSecondaryWeapon();
                }
                
                // 双人模式玩家2控制
                if (this.twoPlayerMode && this.player2) {
                    if (e.key === 'Enter') {
                        this.shoot2();
                    }
                    if (e.key === 'e') {
                        this.player2.switchPrimaryWeapon();
                    }
                    if (e.key === 'r') {
                        this.player2.switchSecondaryWeapon();
                    }
                }
                
                // 炸弹 - 按 X 键
                if (e.key === 'x' || e.key === 'X') {
                    this.useBomb();
                }
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
        
        // 触摸控制支持
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.touchLastX = 0;
        this.touchLastY = 0;
        
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = this.canvas.getBoundingClientRect();
            this.touchStartX = touch.clientX - rect.left;
            this.touchStartY = touch.clientY - rect.top;
            this.touchLastX = this.touchStartX;
            this.touchLastY = this.touchStartY;
            
            // 射击
            if (this.gameState === 'playing') {
                this.shoot();
            }
        }, { passive: false });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (this.gameState === 'playing' && this.player) {
                const touch = e.touches[0];
                const rect = this.canvas.getBoundingClientRect();
                const x = touch.clientX - rect.left;
                const y = touch.clientY - rect.top;
                
                // 计算移动增量
                const dx = x - this.touchLastX;
                const dy = y - this.touchLastY;
                
                // 更新玩家位置
                this.player.x += dx * 1.5;
                this.player.y += dy * 1.5;
                
                // 边界限制
                this.player.x = Math.max(20, Math.min(this.player.x, this.width - 20));
                this.player.y = Math.max(20, Math.min(this.player.y, this.height - 20));
                
                this.touchLastX = x;
                this.touchLastY = y;
            }
        }, { passive: false });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
        }, { passive: false });
    }
    
    start() {
        this.gameState = 'playing';
        this.score = 0;
        // 根据难度设置初始生命值
        const diff = this.difficulty ? selectedDifficulty : 'normal';
        const difficultyLives = {
            'easy': 5,
            'normal': 3,
            'hard': 2,
            'lunatic': 1
        };
        this.lives = difficultyLives[diff] || 3;
        this.level = 1;
        this.stage = 1;
        this.stageProgress = 0;
        this.enemiesSpawned = 0;
        this.bullets = [];
        this.enemies = [];
        this.explosions = [];
        this.powerUps = [];
        this.bosses = [];
        
        // 重置炸弹
        this.bombs = 3;
        this.bombActive = false;
        
        // 重置Flash Shot系统
        this.flashShotMultiplier = 1.0;
        this.flashShotTimer = 0;
        this.lastKillTime = 0;
        this.killedEnemies = [];
        this.comboDisplay = [];
        
        // 重置评分系统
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
        
        this.stageStartTime = Date.now();
        this.stageDamageTaken = false;
        
        // 重置隐藏要素
        this.hiddenElements.fairies = [];
        
        this.player = new Player(this.width / 2, this.height - 100);
        if (this.twoPlayerMode) {
            this.player2 = new Player(this.width / 2 + 50, this.height - 100);
            // 玩家2颜色区分
            this.player2.color = '#00FFFF';
        }
        
        document.getElementById('startScreen').style.display = 'none';
        document.getElementById('gameOver').style.display = 'none';
        
        // 初始化武器UI显示
        this.player.updateWeaponUI();
        if (this.twoPlayerMode) {
            this.updatePlayer2UI();
        }
        this.updateStageUI();
        this.updateComboUI();
        this.updateScoringUI();
        
        // 播放背景音乐
        this.playBGM();
        
        this.gameLoop();
    }
    
    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.stopBGM();
            this.showPauseScreen();
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.playBGM();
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
                color: white;
                text-align: center;
                background: rgba(0,0,0,0.8);
                padding: 30px;
                border-radius: 10px;
                z-index: 100;
            `;
            pauseDiv.innerHTML = `
                <h2>游戏暂停</h2>
                <p>按 P 或 Esc 继续</p>
                <button onclick="game && game.togglePause()">继续游戏</button>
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
        
        // 性能监控
        const frameStart = performance.now();
        
        this.update();
        this.render();
        
        const frameEnd = performance.now();
        const frameTime = frameEnd - frameStart;
        
        // 动态调整渲染质量
        this.adjustPerformance(frameTime);
        
        // 目标60FPS，约16.67ms每帧
        const targetFrameTime = 16.67;
        const delay = Math.max(0, targetFrameTime - frameTime);
        
        if (delay > 0) {
            setTimeout(() => {
                requestAnimationFrame(() => this.gameLoop());
            }, delay);
        } else {
            requestAnimationFrame(() => this.gameLoop());
        }
    }
    
    adjustPerformance(frameTime) {
        // 性能级别：0=最高质量，1=中等质量，2=低质量
        if (!this.performanceLevel) {
            this.performanceLevel = 0;
        }
        
        // 帧时间过长时降低质量
        if (frameTime > 20 && this.performanceLevel < 2) {
            this.performanceLevel++;
            console.log('Performance reduced to level:', this.performanceLevel);
        } else if (frameTime < 10 && this.performanceLevel > 0) {
            this.performanceLevel--;
            console.log('Performance increased to level:', this.performanceLevel);
        }
        
        // 应用性能设置
        this.applyPerformanceSettings();
    }
    
    applyPerformanceSettings() {
        switch(this.performanceLevel) {
            case 0: // 最高质量
                this.particleLimit = 100;
                this.effectQuality = 'high';
                this.backgroundQuality = 'high';
                break;
            case 1: // 中等质量
                this.particleLimit = 50;
                this.effectQuality = 'medium';
                this.backgroundQuality = 'medium';
                break;
            case 2: // 低质量
                this.particleLimit = 25;
                this.effectQuality = 'low';
                this.backgroundQuality = 'low';
                break;
        }
    }
    
    update() {
        this.updatePlayer();
        this.updateBullets();
        this.updateEnemies();
        this.updateExplosions();
        this.updatePowerUps();
        this.updateBosses();
        this.updateFairies();
        this.updateBombs();
        this.spawnEnemies();
        this.checkCollisions();
        this.updateFlashShot();
        this.updateStage();
        this.updateUI();
    }
    
    updatePlayer() {
        const oldX = this.player.x;
        
        if (this.keys['ArrowLeft'] && this.player.x > 20) {
            this.player.x -= this.player.speed;
        }
        if (this.keys['ArrowRight'] && this.player.x < this.width - 20) {
            this.player.x += this.player.speed;
        }
        if (this.keys['ArrowUp'] && this.player.y > 20) {
            this.player.y -= this.player.speed;
        }
        if (this.keys['ArrowDown'] && this.player.y < this.height - 20) {
            this.player.y += this.player.speed;
        }
        
        // 更新玩家的横向移动速度（用于质子激光计算）
        this.player.lastVx = this.player.x - oldX;
        
        // 双人模式玩家2更新
        if (this.twoPlayerMode && this.player2) {
            this.updatePlayer2();
        }
    }
    
    updatePlayer2() {
        const oldX = this.player2.x;
        
        if (this.keys['a'] && this.player2.x > 20) {
            this.player2.x -= this.player2.speed;
        }
        if (this.keys['d'] && this.player2.x < this.width - 20) {
            this.player2.x += this.player2.speed;
        }
        if (this.keys['w'] && this.player2.y > 20) {
            this.player2.y -= this.player2.speed;
        }
        if (this.keys['s'] && this.player2.y < this.height - 20) {
            this.player2.y += this.player2.speed;
        }
        
        // 更新玩家2的横向移动速度
        this.player2.lastVx = this.player2.x - oldX;
    }
    
    shoot() {
        this.shootPrimary();
        this.shootSecondary();
        
        // 记录射击统计（用于准确度计算）
        this.scoringSystem.accuracy.shots++;
        
        // 播放射击音效
        this.playSound('shoot');
    }
    
    shoot2() {
        if (!this.twoPlayerMode || !this.player2) return;
        
        const weapon = this.player2.primaryWeapon;
        const level = this.player2.primaryLevel[weapon];
        
        // 玩家2射击（简版，主要使用基础武器）
        this.bullets.push(new Bullet(
            this.player2.x,
            this.player2.y - 20,
            'vulcan',
            level,
            'player'
        ));
        
        this.scoringSystem.accuracy.shots++;
        this.playSound('shoot');
    }
    
    shootPrimary() {
        const now = Date.now();
        if (now - this.lastShot > this.shotCooldown) {
            const weapon = this.player.primaryWeapon;
            const level = this.player.primaryLevel[weapon];
            
            switch(weapon) {
                case 'vulcan':
                    this.shootVulcan(level);
                    break;
                case 'laser':
                    this.shootLaser(level);
                    break;
                case 'proton':
                    this.shootProton(level);
                    break;
            }
            
            this.lastShot = now;
        }
    }
    
    shootSecondary() {
        const weapon = this.player.secondaryWeapon;
        const level = this.player.secondaryLevel[weapon];
        
        // 副武器射击频率较低
        if (Math.random() < 0.3) {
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
    }
    
    shootVulcan(level) {
        // 宽火神炮扇形发射
        const angles = this.getVulcanAngles(level);
        
        for (const angle of angles) {
            this.bullets.push(new Bullet(
                this.player.x,
                this.player.y - 20,
                'vulcan',
                level,
                'player',
                angle
            ));
        }
    }
    
    shootLaser(level) {
        // 激光直线发射，轻微摆动
        this.bullets.push(new Bullet(
            this.player.x,
            this.player.y - 20,
            'laser',
            level,
            'player',
            this.player.lastVx * 0.1
        ));
    }
    
    shootProton(level) {
        // 质子激光弧形发射
        const swingAngle = this.calculateProtonAngle();
        
        this.bullets.push(new Bullet(
            this.player.x,
            this.player.y - 20,
            'proton',
            level,
            'player',
            swingAngle
        ));
    }
    
    shootMissile(level) {
        // 核导弹发射
        const count = Math.min(level + 1, 3);
        const spread = 15;
        
        for (let i = 0; i < count; i++) {
            const angle = (i - (count - 1) / 2) * spread * Math.PI / 180;
            
            this.bullets.push(new Bullet(
                this.player.x + (i - (count - 1) / 2) * 15,
                this.player.y - 20,
                'missile',
                level,
                'player',
                angle
            ));
        }
    }
    
    shootHoming(level) {
        // 追踪导弹发射 - 使用帧延迟代替 setTimeout
        const count = Math.min(level + 1, 3);
        
        for (let i = 0; i < count; i++) {
            // 创建子弹，添加延迟属性
            const bullet = new Bullet(
                this.player.x + (i - (count - 1) / 2) * 20,
                this.player.y - 20,
                'homing',
                level,
                'player',
                0
            );
            // 延迟激活子弹（帧计数）
            bullet.activateDelay = i * 6; // 约6帧 = 100ms
            bullet.active = false;
            this.bullets.push(bullet);
        }
    }
    
    shootRadar(level) {
        // 雷达导弹发射
        const count = Math.min(level + 1, 3);
        
        for (let i = 0; i < count; i++) {
            this.bullets.push(new Bullet(
                this.player.x + (i - (count - 1) / 2) * 25,
                this.player.y - 20,
                'radar',
                level,
                'player',
                (Math.random() - 0.5) * 0.3 // 随机初始角度
            ));
        }
    }
    
    getVulcanAngles(level) {
        // 根据等级计算扇形角度
        const baseAngles = [-20, -10, 0, 10, 20];
        return baseAngles.slice(0, Math.min(level + 1, 5)).map(a => a * Math.PI / 180);
    }
    
    calculateProtonAngle() {
        // 基于玩家移动速度计算质子激光角度
        const speedFactor = Math.abs(this.player.lastVx) * 3;
        const maxAngle = 45;
        const swingAngle = Math.min(speedFactor, maxAngle) * Math.sign(this.player.lastVx);
        return swingAngle * Math.PI / 180;
    }
    
    updateBullets() {
        // 限制子弹数量以提升性能
        if (this.bullets.length > 200) {
            this.bullets = this.bullets.slice(-200);
        }
        
        this.bullets = this.bullets.filter(bullet => {
            // 处理延迟激活的子弹
            if (!bullet.active) {
                if (bullet.activateDelay > 0) {
                    bullet.activateDelay--;
                    return true;
                } else {
                    bullet.active = true;
                }
            }
            
            if (bullet.update) {
                bullet.update();
            } else {
                bullet.x += bullet.vx;
                bullet.y += bullet.vy;
            }
            
            // 更新子弹生命周期（用于激光束等特殊子弹）
            if (bullet.lifetime !== undefined) {
                bullet.lifetime--;
                if (bullet.lifetime <= 0) return false;
            }
            
            return bullet.y > -50 && bullet.y < this.height + 50 && 
                   bullet.x > -50 && bullet.x < this.width + 50 &&
                   (!bullet.life || bullet.life > 0);
        });
    }
    
updateEnemies() {
        // 限制敌机数量以提升性能
        if (this.enemies.length > 50) {
            this.enemies = this.enemies.slice(-50);
        }
        
        this.enemies = this.enemies.filter(enemy => {
            enemy.update();
            
            if (enemy.y > this.height + 50) {
                return false;
            }
            
            // 性能优化：低质量模式减少射击频率
            const shootChance = this.performanceLevel === 2 ? 0.001 : 
                              this.performanceLevel === 1 ? 0.0015 : 0.002;
            
            if (enemy.canShoot && Math.random() < shootChance) {
                // 敌机子弹保持简单实现
                this.bullets.push(new Bullet(
                    enemy.x, 
                    enemy.y + 20, 
                    'default',
                    0,
                    'enemy'
                ));
                const bullet = this.bullets[this.bullets.length - 1];
                bullet.vx = 0;
                bullet.vy = 5;
                bullet.radius = 3;
                bullet.damage = 1;
                bullet.color = '#FF8888';
            }
            
            return enemy.life > 0;
        });
    }
    
    updateExplosions() {
        // 限制爆炸数量以提升性能
        if (this.explosions.length > this.particleLimit) {
            this.explosions = this.explosions.slice(-this.particleLimit);
        }
        
        this.explosions = this.explosions.filter(explosion => {
            explosion.update();
            return explosion.life > 0;
        });
    }
    
    updatePowerUps() {
        this.powerUps = this.powerUps.filter(powerUp => {
            powerUp.y += 2;
            return powerUp.y < this.height + 20;
        });
    }
    
    spawnEnemies() {
        // BOSS战中不生成普通敌机
        if (this.bosses.length > 0) return;
        
        const now = Date.now();
        
        // 应用难度修正的生成间隔
        const adjustedInterval = this.enemySpawnInterval * (this.difficulty ? this.difficulty.enemySpawnIntervalMult : 1);
        
        if (now - this.enemySpawnTimer > adjustedInterval && this.enemiesSpawned < this.stageLength) {
            // 根据关卡调整敌机类型
            const enemyType = this.selectEnemyType();
            const x = Math.random() * (this.width - 60) + 30;
            const enemy = new Enemy(x, -50, enemyType);
            enemy.gameWidth = this.width;
            
            // 应用难度修正的速度
            if (this.difficulty) {
                enemy.speed *= this.difficulty.enemySpeedMult;
                enemy.life = Math.ceil(enemy.life * this.difficulty.enemyLifeMult);
            }
            
            this.enemies.push(enemy);
            
            this.enemiesSpawned++;
            this.enemySpawnTimer = now;
            
            // 随着游戏进行加快生成速度
            const baseInterval = 800;
            if (this.enemySpawnInterval > baseInterval) {
                this.enemySpawnInterval -= 50;
            }
        }
    }
    
    selectEnemyType() {
        // 根据关卡调整敌机类型分布
        const level = this.level;
        
        if (level <= 2) {
            // 早期关卡：基础敌机为主
            const types = ['basic', 'basic', 'basic', 'advanced'];
            return types[Math.floor(Math.random() * types.length)];
        } else if (level <= 4) {
            // 中期关卡：引入水晶敌机
            const types = ['basic', 'basic', 'advanced', 'crystal_red', 'crystal_blue'];
            return types[Math.floor(Math.random() * types.length)];
        } else {
            // 后期关卡：所有敌机类型
            const types = ['basic', 'advanced', 'crystal_red', 'crystal_blue', 'crystal_purple', 'fast', 'heavy'];
            return types[Math.floor(Math.random() * types.length)];
        }
    }
    
    checkCollisions() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            if (bullet.owner === 'player') {
                // 检查敌机碰撞
                let hit = false;
                for (let j = this.enemies.length - 1; j >= 0; j--) {
                    const enemy = this.enemies[j];
                    
                    if (this.checkCollision(bullet, enemy)) {
                        enemy.life -= bullet.damage;
                        
                        // 激光类武器不会立即消失，会穿透
                        if (bullet.weapon !== 'laser' && bullet.weapon !== 'proton') {
                            this.bullets.splice(i, 1);
                        }
                        hit = true;
                        
                        if (enemy.life <= 0) {
                            this.explosions.push(new Explosion(enemy.x, enemy.y));
                            
                            // 播放爆炸音效
                            this.playSound('explosion');
                            
                            // 注册击杀用于Flash Shot
                            this.registerEnemyKill(enemy);
                            
                            // 计算最终得分
                            const finalScore = this.calculateScore(enemy.points, enemy.type);
                            this.score += finalScore;
                            
                            this.enemies.splice(j, 1);
                            
                            if (Math.random() < 0.3) {
                                this.powerUps.push(new PowerUp(enemy.x, enemy.y));
                            }
                            
                            // 隐藏机率生成精灵
                            if (Math.random() < 0.02) {
                                this.spawnFairy(enemy.x, enemy.y);
                            }
                        }
                        break;
                    }
                }
                
                // 检查BOSS碰撞
                if (!hit) {
                    for (let j = this.bosses.length - 1; j >= 0; j--) {
                        const boss = this.bosses[j];
                        
                        if (this.checkCollision(bullet, boss)) {
                            boss.life -= bullet.damage;
                            
                            if (bullet.weapon !== 'laser' && bullet.weapon !== 'proton') {
                                this.bullets.splice(i, 1);
                            }
                            
                            if (boss.life <= 0) {
                                this.explosions.push(new Explosion(boss.x, boss.y, 'large'));
                                
                                // 播放BOSS音效
                                this.playSound('boss');
                                
                                // BOSS击杀获得额外Flash Shot奖励
                                this.flashShotMultiplier = Math.min(2.0, this.flashShotMultiplier + 0.5);
                                this.comboDisplay.push({
                                    text: 'BOSS DESTROYED! +0.5x',
                                    x: boss.x,
                                    y: boss.y,
                                    life: 120,
                                    color: '#FF0000'
                                });
                                
                                // 记录BOSS击杀
                                this.scoringSystem.bossKills++;
                                this.scoringSystem.accuracy.hits += 5; // BOSS计为5次命中
                                
                                this.score += boss.points * this.flashShotMultiplier;
                                this.bosses.splice(j, 1);
                                this.advanceToNextStage();
                            }
                            break;
                        }
                    }
                }
            } else {
                if (this.checkCollision(bullet, this.player)) {
                    this.playerHit();
                    this.bullets.splice(i, 1);
                }
            }
        }
        
        // 检查敌机与玩家碰撞
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            
            if (this.checkCollision(enemy, this.player)) {
                this.playerHit();
                this.explosions.push(new Explosion(enemy.x, enemy.y));
                this.enemies.splice(i, 1);
            }
            
            // 双人模式玩家2碰撞检测
            if (this.twoPlayerMode && this.player2) {
                if (this.checkCollision(enemy, this.player2)) {
                    this.player2Hit();
                    this.explosions.push(new Explosion(this.player2.x, this.player2.y));
                    this.enemies.splice(i, 1);
                }
            }
        }
        
        // 检查BOSS与玩家碰撞
        for (let i = this.bosses.length - 1; i >= 0; i--) {
            const boss = this.bosses[i];
            
            if (this.checkCollision(boss, this.player)) {
                this.playerHit();
                this.explosions.push(new Explosion(this.player.x, this.player.y));
            }
            
            if (this.twoPlayerMode && this.player2) {
                if (this.checkCollision(boss, this.player2)) {
                    this.player2Hit();
                    this.explosions.push(new Explosion(this.player2.x, this.player2.y));
                }
            }
        }
        
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            
            if (this.checkCollision(powerUp, this.player)) {
                this.player.collectPowerUp(powerUp.type);
                
                // 播放道具音效
                this.playSound('powerup');
                
                // 记录道具收集
                if (powerUp.type.startsWith('primary_')) {
                    const weapon = powerUp.type.replace('primary_', '');
                    if (this.player.primaryLevel[weapon] > 0) {
                        // 过量道具（已有武器）
                        this.scoringSystem.excessPowerUps++;
                        this.score += 1000; // 过量道具奖励
                        
                        this.comboDisplay.push({
                            text: 'EXCESS POWER-UP +1000',
                            x: powerUp.x,
                            y: powerUp.y,
                            life: 60,
                            color: '#00FF00'
                        });
                    } else {
                        this.scoringSystem.powerUpsCollected++;
                    }
                } else {
                    this.scoringSystem.powerUpsCollected++;
                }
                
                this.powerUps.splice(i, 1);
            }
        }
    }
    
    checkCollision(obj1, obj2) {
        const distance = Math.sqrt(
            Math.pow(obj1.x - obj2.x, 2) + 
            Math.pow(obj1.y - obj2.y, 2)
        );
        
        return distance < (obj1.radius || 20) + (obj2.radius || 20);
    }
    
    playerHit() {
        this.lives--;
        this.explosions.push(new Explosion(this.player.x, this.player.y));
        
        // 记录受到伤害
        this.stageDamageTaken = true;
        
        // 重置Flash Shot连击
        this.flashShotMultiplier = 1.0;
        this.scoringSystem.currentCombo = 0;
        
        if (this.lives <= 0) {
            if (this.twoPlayerMode && this.player2) {
                // 检查双人游戏是否都死亡
                this.checkGameOver();
            } else {
                this.gameOver();
            }
        } else {
            // 重置玩家位置
            this.player.x = this.width / 2;
            this.player.y = this.height - 100;
            this.player.lastVx = 0;
            
            // 武器重置（雷电3特色）
            this.player.primaryLevel = { vulcan: 0, laser: 0, proton: 0 };
            this.player.secondaryLevel = { missile: 0, homing: 0, radar: 0 };
            this.player.updateWeaponUI();
        }
    }
    
    player2Hit() {
        // 玩家2生命值独立
        if (!this.player2Lives) this.player2Lives = 3;
        
        this.player2Lives--;
        this.explosions.push(new Explosion(this.player2.x, this.player2.y));
        
        this.stageDamageTaken = true;
        
        if (this.player2Lives <= 0) {
            this.checkGameOver();
        } else {
            // 重置玩家2位置
            this.player2.x = this.width / 2 + 50;
            this.player2.y = this.height - 100;
            this.player2.lastVx = 0;
        }
    }
    
    useBomb() {
        // 使用炸弹
        if (this.bombs > 0 && !this.bombActive && this.gameState === 'playing') {
            this.bombs--;
            this.bombActive = true;
            this.bombTimer = 60; // 炸弹持续约1秒
            this.bombRadius = 0;
            
            // 播放炸弹音效
            this.playSound('explosion');
            
            // 销毁所有敌机
            for (let i = this.enemies.length - 1; i >= 0; i--) {
                const enemy = this.enemies[i];
                this.explosions.push(new Explosion(enemy.x, enemy.y));
                this.registerEnemyKill(enemy);
                this.score += this.calculateScore(enemy.points, enemy.type);
                this.enemies.splice(i, 1);
                
                // 道具掉落
                if (Math.random() < 0.3) {
                    this.powerUps.push(new PowerUp(enemy.x, enemy.y));
                }
            }
            
            // 销毁所有敌机子弹
            for (let i = this.bullets.length - 1; i >= 0; i--) {
                if (this.bullets[i].owner === 'enemy') {
                    this.bullets.splice(i, 1);
                }
            }
            
            // 伤害BOSS
            for (let i = this.bosses.length - 1; i >= 0; i--) {
                const boss = this.bosses[i];
                boss.life -= 10;
                
                this.explosions.push(new Explosion(boss.x, boss.y, 'large'));
                
                if (boss.life <= 0) {
                    this.explosions.push(new Explosion(boss.x, boss.y, 'large'));
                    this.playSound('boss');
                    this.flashShotMultiplier = Math.min(2.0, this.flashShotMultiplier + 0.5);
                    this.score += boss.points * this.flashShotMultiplier;
                    this.scoringSystem.bossKills++;
                    this.bosses.splice(i, 1);
                    this.advanceToNextStage();
                }
            }
            
            // 更新炸弹UI
            this.updateBombUI();
        }
    }
    
    updateBombUI() {
        if (!document.getElementById('bombUI')) {
            const bombDiv = document.createElement('div');
            bombDiv.id = 'bombUI';
            bombDiv.style.cssText = 'position: absolute; top: 130px; left: 10px; color: #FF6600; font-size: 16px; text-shadow: 2px 2px 4px rgba(0,0,0,0.8);';
            document.getElementById('gameContainer').appendChild(bombDiv);
        }
        
        document.getElementById('bombUI').innerHTML = `
            <div>炸弹: ${this.bombs}</div>
            <div style="font-size: 12px; color: #888;">X:使用炸弹</div>
        `;
    }
    
    updateBombs() {
        if (this.bombActive) {
            this.bombTimer--;
            this.bombRadius += 20;
            
            if (this.bombTimer <= 0) {
                this.bombActive = false;
            }
        }
    }
    
    drawBomb(ctx) {
        if (this.bombActive) {
            // 绘制炸弹效果
            const alpha = this.bombTimer / 60;
            
            // 外圈扩散
            const gradient = ctx.createRadialGradient(
                this.width / 2, this.height / 2, 0,
                this.width / 2, this.height / 2, this.bombRadius
            );
            gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
            gradient.addColorStop(0.3, `rgba(255, 200, 0, ${alpha * 0.8})`);
            gradient.addColorStop(0.7, `rgba(255, 100, 0, ${alpha * 0.5})`);
            gradient.addColorStop(1, 'rgba(255, 50, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, this.width, this.height);
            
            // 中心闪光
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.beginPath();
            ctx.arc(this.width / 2, this.height / 2, this.bombRadius * 0.3, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    checkGameOver() {
        if (this.lives <= 0 && (!this.twoPlayerMode || this.player2Lives <= 0)) {
            this.gameOver();
        }
    }
    
    updatePlayer2UI() {
        if (!document.getElementById('player2UI')) {
            const uiDiv = document.createElement('div');
            uiDiv.id = 'player2UI';
            uiDiv.style.cssText = 'position: absolute; top: 10px; right: 150px; color: #00FFFF; font-size: 18px; text-shadow: 2px 2px 4px rgba(0,0,0,0.8);';
            document.getElementById('gameContainer').appendChild(uiDiv);
        }
        
        if (this.player2) {
            const primaryName = this.player2.getWeaponName(this.player2.primaryWeapon);
            const primaryLevel = this.player2.primaryLevel[this.player2.primaryWeapon];
            
            document.getElementById('player2UI').innerHTML = `
                <div>玩家2</div>
                <div>生命: ${this.player2Lives || 3}</div>
                <div>武器: ${primaryName} Lv.${primaryLevel}</div>
            `;
        }
    }
    
    gameOver() {
        this.gameState = 'gameOver';
        
        // 停止背景音乐
        this.stopBGM();
        
        // 计算最终奖励
        this.calculateFinalBonuses();
        
        // 保存高分
        this.saveHighScore();
        
        // 显示详细统计
        this.showDetailedStats();
        
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOver').style.display = 'block';
    }
    
    setupAudioSystem() {
        // 初始化音效引用
        this.audioSystem.bgm = document.getElementById('bgm');
        this.audioSystem.shoot = document.getElementById('shoot');
        this.audioSystem.explosion = document.getElementById('explosion');
        this.audioSystem.powerup = document.getElementById('powerup');
        this.audioSystem.boss = document.getElementById('boss');
        this.audioSystem.flashshot = document.getElementById('flashshot');
        
        // 设置音量
        this.updateAudioVolume();
    }
    
    updateAudioVolume() {
        const volume = this.audioSystem.volume;
        Object.values(this.audioSystem).forEach(audio => {
            if (audio && audio.volume !== undefined) {
                audio.volume = volume;
            }
        });
    }
    
    playBGM() {
        if (this.audioSystem.bgm && this.audioSystem.bgm.src && this.audioSystem.enabled) {
            this.audioSystem.bgm.play().catch(() => {
                // 自动播放失败，静默处理
            });
            
            // 开始节奏同步
            if (this.audioSystem.rhythmSync.enabled) {
                this.startRhythmSync();
            }
        }
    }
    
    startRhythmSync() {
        // 简化的节奏同步系统
        setInterval(() => {
            if (this.gameState === 'playing') {
                this.audioSystem.rhythmSync.lastBeat = Date.now();
                
                // 节拍同步效果（屏幕轻微闪烁）
                this.rhythmFlash();
                
                // 节拍同步敌机生成
                if (Math.random() < 0.3) {
                    this.rhythmEnemySpawn();
                }
            }
        }, this.audioSystem.rhythmSync.beatInterval);
    }
    
    rhythmFlash() {
        // 屏幕随节拍轻微闪烁
        if (this.ctx && this.gameState === 'playing') {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
            this.ctx.fillRect(0, 0, this.width, this.height);
        }
    }
    
    rhythmEnemySpawn() {
        // 节拍同步的敌机生成
        if (this.enemiesSpawned < this.stageLength) {
            const enemyType = this.selectEnemyType();
            const x = Math.random() * (this.width - 60) + 30;
            const enemy = new Enemy(x, -50, enemyType);
            enemy.gameWidth = this.width;
            
            // 节拍敌机特殊效果
            enemy.rhythmSpawned = true;
            enemy.glowIntensity = 1.5;
            
            this.enemies.push(enemy);
            this.enemiesSpawned++;
        }
    }
    
    stopBGM() {
        if (this.audioSystem.bgm && this.audioSystem.bgm.src) {
            this.audioSystem.bgm.pause();
            this.audioSystem.bgm.currentTime = 0;
        }
    }
    
    playSound(soundName) {
        if (!this.audioSystem.enabled) return;
        
        const sound = this.audioSystem[soundName];
        if (sound && sound.src) {
            const audio = sound.cloneNode();
            audio.volume = this.audioSystem.volume;
            audio.play().catch(() => {
                // 播放失败，静默处理
            });
        }
    }
    
    saveHighScore() {
        const newScore = {
            score: this.score,
            date: new Date().toISOString(),
            stage: this.stage,
            accuracy: this.scoringSystem.accuracy.shots > 0 ? 
                     (this.scoringSystem.accuracy.hits / this.scoringSystem.accuracy.shots * 100).toFixed(1) : 0,
            combo: this.scoringSystem.maxCombo,
            kills: this.scoringSystem.totalKills
        };
        
        // 获取现有高分
        let highScores = JSON.parse(localStorage.getItem('raiden3_highscores') || '[]');
        highScores.push(newScore);
        
        // 排序并保留前10名
        highScores.sort((a, b) => b.score - a.score);
        highScores = highScores.slice(0, 10);
        
        // 保存
        localStorage.setItem('raiden3_highscores', JSON.stringify(highScores));
        this.saveSystem.highScores = highScores;
    }
    
    loadSaveData() {
        try {
            // 加载高分
            const highScores = JSON.parse(localStorage.getItem('raiden3_highscores') || '[]');
            this.saveSystem.highScores = highScores;
            
            // 加载设置
            const settings = JSON.parse(localStorage.getItem('raiden3_settings') || '{}');
            this.saveSystem.settings = settings;
            
            // 应用设置
            if (settings.audioVolume !== undefined) {
                this.audioSystem.volume = settings.audioVolume;
                this.updateAudioVolume();
            }
            
            if (settings.audioEnabled !== undefined) {
                this.audioSystem.enabled = settings.audioEnabled;
            }
            
        } catch (error) {
            console.log('Load save data failed:', error);
        }
    }
    
    calculateFinalBonuses() {
        // 生命奖励
        const lifeBonus = this.lives * 10000;
        this.score += lifeBonus;
        
        // 最大连击奖励
        const comboBonus = this.scoringSystem.maxCombo * 100;
        this.score += comboBonus;
        
        // 准确度奖励
        const accuracy = this.scoringSystem.accuracy.shots > 0 ? 
                       (this.scoringSystem.accuracy.hits / this.scoringSystem.accuracy.shots) : 0;
        const accuracyBonus = Math.floor(accuracy * 5000);
        this.score += accuracyBonus;
        
        // BOSS击杀奖励
        const bossBonus = this.scoringSystem.bossKills * 2000;
        this.score += bossBonus;
    }
    
    showDetailedStats() {
        const accuracy = this.scoringSystem.accuracy.shots > 0 ? 
                       (this.scoringSystem.accuracy.hits / this.scoringSystem.accuracy.shots * 100).toFixed(1) : 0;
        
        const stats = `
            <div style="font-size: 14px; text-align: left; margin-top: 20px;">
                <div>🎯 准确度: ${accuracy}%</div>
                <div>⚡ 最大连击: ${this.scoringSystem.maxCombo}</div>
                <div>💀 总击杀: ${this.scoringSystem.totalKills}</div>
                <div>👹 BOSS击杀: ${this.scoringSystem.bossKills}</div>
                <div>💎 道具收集: ${this.scoringSystem.powerUpsCollected}</div>
                <div>✨ 完美阶段: ${this.scoringSystem.perfectStages}</div>
                <div>🛡️ 无伤阶段: ${this.scoringSystem.noDamageStages}</div>
                <div>⏱️ 时间奖励: ${this.scoringSystem.timeBonuses.reduce((a, b) => a + b, 0)}</div>
            </div>
        `;
        
        // 添加到游戏结束界面
        const gameOverDiv = document.getElementById('gameOver');
        if (!gameOverDiv.querySelector('.stats')) {
            const statsDiv = document.createElement('div');
            statsDiv.className = 'stats';
            statsDiv.innerHTML = stats;
            gameOverDiv.appendChild(statsDiv);
        }
    }
    
    updateScoringUI() {
        if (!document.getElementById('scoringUI')) {
            const scoringDiv = document.createElement('div');
            scoringDiv.id = 'scoringUI';
            scoringDiv.style.cssText = 'position: absolute; top: 150px; left: 10px; color: #AAAAFF; font-size: 12px; text-shadow: 1px 1px 2px rgba(0,0,0,0.8);';
            document.getElementById('gameContainer').appendChild(scoringDiv);
        }
        
        const accuracy = this.scoringSystem.accuracy.shots > 0 ? 
                       (this.scoringSystem.accuracy.hits / this.scoringSystem.accuracy.shots * 100).toFixed(0) : 0;
        
        document.getElementById('scoringUI').innerHTML = `
            <div>准确度: ${accuracy}%</div>
            <div>连击: ${this.scoringSystem.maxCombo}</div>
            <div>击杀: ${this.scoringSystem.totalKills}</div>
        `;
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('lives').textContent = this.lives;
        document.getElementById('level').textContent = this.level;
        
        if (this.score > this.level * 1000) {
            this.level++;
        }
        
        // 更新评分UI
        this.updateScoringUI();
    }
    
    updateStage() {
        this.stageProgress++;
        
        // 检查是否完成当前阶段
        if (this.stageProgress >= this.stageLength) {
            this.nextStage();
        }
    }
    
    nextStage() {
        // 检查是否需要BOSS战
        if (this.stage % 2 === 0) {
            this.spawnBoss();
        } else {
            // 直接进入下一阶段
            this.advanceToNextStage();
        }
    }
    
    advanceToNextStage() {
        // 计算阶段完成奖励
        this.calculateStageCompletion();
        
        this.stage++;
        this.stageProgress = 0;
        this.enemiesSpawned = 0;
        this.stageStartTime = Date.now();
        this.stageDamageTaken = false;
        this.scoringSystem.currentCombo = 0;
        
        this.updateStageUI();
        this.updateScoringUI();
    }
    
    calculateStageCompletion() {
        const stageTime = (Date.now() - this.stageStartTime) / 1000;
        
        // 时间奖励（60秒内完成）
        if (stageTime < 60) {
            const timeBonus = Math.floor((60 - stageTime) * 100);
            this.score += timeBonus;
            this.scoringSystem.timeBonuses.push(timeBonus);
            
            this.comboDisplay.push({
                text: `TIME BONUS +${timeBonus}`,
                x: this.width / 2,
                y: this.height / 2,
                life: 90,
                color: '#00FFFF'
            });
        }
        
        // 无伤奖励
        if (!this.stageDamageTaken) {
            const noDamageBonus = 5000;
            this.score += noDamageBonus;
            this.scoringSystem.noDamageStages++;
            
            this.comboDisplay.push({
                text: 'NO DAMAGE BONUS +5000',
                x: this.width / 2,
                y: this.height / 2,
                life: 90,
                color: '#FF00FF'
            });
        }
        
        // 完美阶段奖励（收集所有道具）
        if (this.scoringSystem.excessPowerUps === 0 && this.scoringSystem.powerUpsCollected > 0) {
            const perfectBonus = 3000;
            this.score += perfectBonus;
            this.scoringSystem.perfectStages++;
            
            this.comboDisplay.push({
                text: 'PERFECT STAGE +3000',
                x: this.width / 2,
                y: this.height / 2,
                life: 90,
                color: '#FFFF00'
            });
        }
    }
    
    updateFlashShot() {
        this.flashShotTimer += 0.016;
        
        // Flash Shot衰减：2秒内没有击杀则重置
        if (this.flashShotTimer > 2.0) {
            this.flashShotMultiplier = Math.max(1.0, this.flashShotMultiplier - 0.1);
        }
        
        // 更新连击显示
        this.updateComboDisplay();
    }
    
registerEnemyKill(enemy) {
        const now = Date.now();
        
        // 检查是否符合Flash Shot条件
        const timeSinceLastKill = now - this.lastKillTime;
        const enemyAge = enemy.spawnTime ? (now - enemy.spawnTime) / 1000 : 999;
        
        // Flash Shot条件：敌机在1秒内被击杀
        if (enemyAge < 1.0 && timeSinceLastKill < 1000) {
            // 增加连击倍数
            this.flashShotMultiplier = Math.min(2.0, this.flashShotMultiplier + 0.1);
            
            // 添加连击显示
            this.comboDisplay.push({
                text: `FLASH SHOT! x${this.flashShotMultiplier.toFixed(1)}`,
                x: enemy.x,
                y: enemy.y,
                life: 60,
                color: this.flashShotMultiplier >= 1.5 ? '#FFFF00' : '#00FF00'
            });
            
            // 更新连击统计
            this.scoringSystem.currentCombo++;
            this.scoringSystem.maxCombo = Math.max(this.scoringSystem.maxCombo, this.scoringSystem.currentCombo);
            
            // 播放Flash Shot音效
            this.playSound('flashshot');
        } else {
            this.scoringSystem.currentCombo = 1;
        }
        
        this.lastKillTime = now;
        
        // 记录击杀统计
        this.scoringSystem.totalKills++;
        this.scoringSystem.accuracy.hits++;
        
        // 记录击杀的敌机
        this.killedEnemies.push({
            enemy: enemy,
            time: now,
            multiplier: this.flashShotMultiplier
        });
        
        // 限制击杀记录数量
        if (this.killedEnemies.length > 50) {
            this.killedEnemies.shift();
        }
    }
    
    spawnFairy(x, y) {
        // 生成隐藏精灵
        const fairy = {
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 2,
            vy: -2,
            life: 300,
            type: Math.random() < 0.5 ? 'powerup' : 'bomb',
            radius: 15,
            glowTimer: 0
        };
        
        this.hiddenElements.fairies.push(fairy);
    }
    
    updateFairies() {
        // 限制精灵数量以提升性能
        if (this.hiddenElements.fairies.length > 10) {
            this.hiddenElements.fairies = this.hiddenElements.fairies.slice(-10);
        }
        
        this.hiddenElements.fairies = this.hiddenElements.fairies.filter(fairy => {
            fairy.x += fairy.vx;
            fairy.y += fairy.vy;
            fairy.vy += 0.1; // 重力
            fairy.glowTimer += 0.1;
            fairy.life--;
            
            // 检查玩家收集
            if (this.checkCollision(fairy, this.player)) {
                this.collectFairy(fairy);
                return false;
            }
            
            // 双人模式检查玩家2收集
            if (this.twoPlayerMode && this.player2) {
                if (this.checkCollision(fairy, this.player2)) {
                    this.collectFairy(fairy);
                    return false;
                }
            }
            
            return fairy.life > 0 && fairy.y < this.height;
        });
    }
    
    collectFairy(fairy) {
        if (fairy.type === 'powerup') {
            // 全武器升级
            for (const weapon of ['vulcan', 'laser', 'proton']) {
                this.player.primaryLevel[weapon] = Math.min(5, this.player.primaryLevel[weapon] + 1);
            }
            
            this.comboDisplay.push({
                text: 'FAIRY POWER! +1 ALL WEAPONS',
                x: fairy.x,
                y: fairy.y,
                life: 90,
                color: '#FF00FF'
            });
        } else {
            // 额外炸弹
            this.lives = Math.min(this.lives + 1, 5);
            
            this.comboDisplay.push({
                text: 'FAIRY BONUS! +1 LIFE',
                x: fairy.x,
                y: fairy.y,
                life: 90,
                color: '#00FF00'
            });
        }
        
        this.score += 5000;
        this.playSound('powerup');
    }
        
        this.lastKillTime = now;
        
        // 记录击杀统计
        this.scoringSystem.totalKills++;
        this.scoringSystem.accuracy.hits++;
        
        // 记录击杀的敌机
        this.killedEnemies.push({
            enemy: enemy,
            time: now,
            multiplier: this.flashShotMultiplier
        });
        
        // 限制击杀记录数量
        if (this.killedEnemies.length > 50) {
            this.killedEnemies.shift();
        }
    }
    
    calculateScore(basePoints, enemyType) {
        // Flash Shot倍数影响分数
        const flashShotBonus = Math.floor(basePoints * this.flashShotMultiplier);
        
        // 敌机类型加成
        const typeMultipliers = {
            'basic': 1.0,
            'advanced': 1.2,
            'crystal_red': 1.3,
            'crystal_blue': 1.4,
            'crystal_purple': 1.6,
            'fast': 1.5,
            'heavy': 2.0
        };
        
        const typeMultiplier = typeMultipliers[enemyType] || 1.0;
        
        return Math.floor(flashShotBonus * typeMultiplier);
    }
    
    updateComboDisplay() {
        // 性能优化：限制连击显示数量
        if (this.comboDisplay.length > 20) {
            this.comboDisplay = this.comboDisplay.slice(-20);
        }
        
        // 更新连击显示动画
        this.comboDisplay = this.comboDisplay.filter(display => {
            display.life--;
            display.y -= 0.5; // 上升动画
            return display.life > 0;
        });
    }
    
    updateComboUI() {
        // 创建或更新连击UI
        if (!document.getElementById('comboUI')) {
            const comboDiv = document.createElement('div');
            comboDiv.id = 'comboUI';
            comboDiv.style.cssText = 'position: absolute; top: 60px; left: 10px; color: #FFFF00; font-size: 20px; font-weight: bold; text-shadow: 2px 2px 4px rgba(0,0,0,0.8);';
            document.getElementById('gameContainer').appendChild(comboDiv);
        }
        
        document.getElementById('comboUI').innerHTML = `
            <div>Flash Shot: ${this.flashShotMultiplier.toFixed(1)}x</div>
            <div style="font-size: 12px; color: #888;">连击数: ${this.killedEnemies.length}</div>
        `;
    }
    
    spawnBoss() {
        if (this.bosses.length === 0) {
            const bossType = this.getBossType();
            const boss = new Boss(this.width / 2, -100, bossType);
            this.bosses.push(boss);
        }
    }
    
    getBossType() {
        const bossTypes = [
            'bs_01', // 城市BOSS
            'bs_02', // 乡村BOSS
            'bs_03', // 海洋BOSS
            'bs_04', // 空间站BOSS
            'bs_05', // 战舰BOSS
            'bs_06', // 大陆BOSS
            'bs_07'  // 最终BOSS
        ];
        
        const bossIndex = Math.min(Math.floor(this.stage / 2), bossTypes.length - 1);
        return bossTypes[bossIndex];
    }
    
    updateStageUI() {
        const stageNames = [
            '城市', '乡村', '海洋', '空间站', '战舰', '大陆', '最终基地'
        ];
        
        const currentStageIndex = Math.min(Math.floor((this.stage - 1) / 2), stageNames.length - 1);
        const stageName = stageNames[currentStageIndex];
        
        // 更新UI显示阶段信息
        if (!document.getElementById('stageInfo')) {
            const stageDiv = document.createElement('div');
            stageDiv.id = 'stageInfo';
            stageDiv.style.cssText = 'position: absolute; top: 10px; right: 10px; color: white; font-size: 16px; text-shadow: 2px 2px 4px rgba(0,0,0,0.8);';
            document.getElementById('gameContainer').appendChild(stageDiv);
        }
        
        document.getElementById('stageInfo').innerHTML = `
            <div>阶段: ${this.stage}</div>
            <div>场景: ${stageName}</div>
            <div>进度: ${Math.floor(this.stageProgress / this.stageLength * 100)}%</div>
        `;
    }
    
    updateBosses() {
        this.bosses = this.bosses.filter(boss => {
            boss.update();
            return boss.life > 0;
        });
    }
    
    render() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        
        this.drawBackground();
        
        this.player.draw(this.ctx);
        
        // 双人模式绘制玩家2
        if (this.twoPlayerMode && this.player2) {
            this.player2.draw(this.ctx);
        }
        
        this.bullets.forEach(bullet => bullet.draw(this.ctx));
        this.enemies.forEach(enemy => enemy.draw(this.ctx));
        this.bosses.forEach(boss => boss.draw(this.ctx));
        this.explosions.forEach(explosion => explosion.draw(this.ctx));
        this.powerUps.forEach(powerUp => powerUp.draw(this.ctx));
        
        // 绘制隐藏要素
        this.drawFairies();
        
        // 绘制炸弹效果
        this.drawBomb(this.ctx);
        
        // 绘制连击显示
        this.drawComboDisplay();
    }
    
    drawFairies() {
        for (const fairy of this.hiddenElements.fairies) {
            this.ctx.save();
            this.ctx.translate(fairy.x, fairy.y);
            
            // 发光效果
            const glowIntensity = Math.sin(fairy.glowTimer) * 0.3 + 0.7;
            const gradient = this.ctx.createRadialGradient(0, 0, 0, 0, 0, fairy.radius * 2);
            gradient.addColorStop(0, `rgba(255, 0, 255, ${glowIntensity})`);
            gradient.addColorStop(0.5, `rgba(255, 100, 255, ${glowIntensity * 0.5})`);
            gradient.addColorStop(1, 'rgba(255, 0, 255, 0)');
            
            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(0, 0, fairy.radius * 2, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 精灵主体
            this.ctx.fillStyle = '#FF00FF';
            this.ctx.beginPath();
            this.ctx.arc(0, 0, fairy.radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 翅膀效果
            const wingFlap = Math.sin(fairy.glowTimer * 2) * 0.5;
            this.ctx.fillStyle = 'rgba(255, 200, 255, 0.8)';
            this.ctx.beginPath();
            this.ctx.ellipse(-fairy.radius, 0, fairy.radius * 0.8, fairy.radius * 0.3, wingFlap, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.beginPath();
            this.ctx.ellipse(fairy.radius, 0, fairy.radius * 0.8, fairy.radius * 0.3, -wingFlap, 0, Math.PI * 2);
            this.ctx.fill();
            
            // 图标
            this.ctx.fillStyle = '#FFFFFF';
            this.ctx.font = 'bold 12px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(fairy.type === 'powerup' ? 'P' : 'B', 0, 0);
            
            this.ctx.restore();
        }
    }
    
    drawComboDisplay() {
        for (const display of this.comboDisplay) {
            this.ctx.save();
            this.ctx.fillStyle = display.color;
            
            // 性能优化：低质量模式使用更简单的字体
            if (this.performanceLevel === 2) {
                this.ctx.font = '14px Arial';
            } else {
                this.ctx.font = 'bold 16px Arial';
            }
            
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.globalAlpha = display.life / 60;
            this.ctx.fillText(display.text, display.x, display.y);
            this.ctx.restore();
        }
    }
    
    drawBackground() {
        const stageIndex = Math.min(Math.floor((this.stage - 1) / 2), 6);
        
        switch(this.backgroundQuality) {
            case 'high':
                this.drawDetailedBackground(stageIndex);
                break;
            case 'medium':
                this.drawSimpleBackground(stageIndex);
                break;
            case 'low':
                this.drawMinimalBackground(stageIndex);
                break;
            default:
                this.drawDetailedBackground(stageIndex);
        }
    }
    
    drawDetailedBackground(stageIndex) {
        switch(stageIndex) {
            case 0: this.drawCityBackground(); break;
            case 1: this.drawCountrysideBackground(); break;
            case 2: this.drawOceanBackground(); break;
            case 3: this.drawSpaceStationBackground(); break;
            case 4: this.drawBattleshipBackground(); break;
            case 5: this.drawContinentBackground(); break;
            case 6: this.drawFinalBaseBackground(); break;
            default: this.drawDefaultBackground();
        }
    }
    
    drawSimpleBackground(stageIndex) {
        // 简化的背景，提升性能
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        const colors = [
            ['#1a1a2e', '#16213e'], // 城市
            ['#0f3460', '#16213e'], // 乡村
            ['#001d3d', '#003566'], // 海洋
            ['#000000', '#1a0033'], // 空间站
            ['#2d1b00', '#1a0f00'], // 战舰
            ['#1a0033', '#330066'], // 大陆
            ['#330000', '#660000']  // 最终基地
        ];
        
        const [topColor, bottomColor] = colors[stageIndex] || colors[0];
        gradient.addColorStop(0, topColor);
        gradient.addColorStop(1, bottomColor);
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 简化的星星
        this.drawSimpleStars(30);
    }
    
    drawMinimalBackground(stageIndex) {
        // 最小化背景，最高性能
        const colors = [
            '#16213e', '#16213e', '#1a0033', '#000000', '#1a0f00', '#330066', '#660000'
        ];
        
        this.ctx.fillStyle = colors[stageIndex] || '#16213e';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 极简星星
        this.drawSimpleStars(15);
    }
    
    drawSimpleStars(count) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        for (let i = 0; i < count; i++) {
            const x = (i * 137) % this.width;
            const y = (i * 89) % this.height;
            this.ctx.fillRect(x, y, 1, 1);
        }
    }
    
    drawCityBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(1, '#16213e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 建筑物剪影
        this.ctx.fillStyle = '#0f0f1e';
        const buildings = [100, 150, 80, 120, 90, 140, 110, 130];
        for (let i = 0; i < buildings.length; i++) {
            const x = i * (this.width / buildings.length);
            const height = buildings[i] * 3;
            this.ctx.fillRect(x, this.height - height, this.width / buildings.length - 10, height);
        }
        
        // 星空效果
        this.drawStars(30);
    }
    
    drawCountrysideBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#0f3460');
        gradient.addColorStop(1, '#16213e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 山脉剪影
        this.ctx.fillStyle = '#0a1929';
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.height);
        this.ctx.lineTo(100, this.height - 150);
        this.ctx.lineTo(300, this.height - 100);
        this.ctx.lineTo(500, this.height - 180);
        this.ctx.lineTo(700, this.height - 120);
        this.ctx.lineTo(this.width, this.height - 140);
        this.ctx.lineTo(this.width, this.height);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.drawStars(40);
    }
    
    drawOceanBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#001d3d');
        gradient.addColorStop(0.5, '#003566');
        gradient.addColorStop(1, '#001d3d');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 波浪效果
        this.ctx.strokeStyle = '#00356644';
        this.ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
            const y = 200 + i * 80;
            this.ctx.beginPath();
            for (let x = 0; x <= this.width; x += 20) {
                const waveY = y + Math.sin((x + Date.now() / 500) * 0.02) * 20;
                if (x === 0) {
                    this.ctx.moveTo(x, waveY);
                } else {
                    this.ctx.lineTo(x, waveY);
                }
            }
            this.ctx.stroke();
        }
        
        this.drawStars(20);
    }
    
    drawSpaceStationBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#000000');
        gradient.addColorStop(1, '#1a0033');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 空间站结构
        this.ctx.strokeStyle = '#333366';
        this.ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
            const x = 200 + i * 200;
            const y = 100 + i * 50;
            this.ctx.beginPath();
            this.ctx.arc(x, y, 50, 0, Math.PI * 2);
            this.ctx.stroke();
        }
        
        this.drawStars(60);
    }
    
    drawBattleshipBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#2d1b00');
        gradient.addColorStop(1, '#1a0f00');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 战舰轮廓
        this.ctx.fillStyle = '#0a0800';
        this.ctx.beginPath();
        this.ctx.moveTo(100, this.height - 100);
        this.ctx.lineTo(700, this.height - 120);
        this.ctx.lineTo(this.width, this.height - 80);
        this.ctx.lineTo(this.width, this.height);
        this.ctx.lineTo(0, this.height);
        this.ctx.lineTo(0, this.height - 90);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.drawStars(15);
    }
    
    drawContinentBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#1a0033');
        gradient.addColorStop(1, '#330066');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 漂浮大陆
        this.ctx.fillStyle = '#2d1b69';
        this.ctx.beginPath();
        this.ctx.arc(200, 150, 80, 0, Math.PI * 2);
        this.ctx.arc(600, 200, 100, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.drawStars(50);
    }
    
    drawFinalBaseBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#330000');
        gradient.addColorStop(1, '#660000');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 最终基地结构
        this.ctx.strokeStyle = '#990000';
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(this.width/2 - 100, 100, 200, 150);
        
        // 能量核心
        const pulse = Math.sin(Date.now() / 200) * 0.5 + 0.5;
        this.ctx.fillStyle = `rgba(255, 0, 0, ${pulse})`;
        this.ctx.beginPath();
        this.ctx.arc(this.width/2, 175, 30, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.drawStars(25);
    }
    
    drawDefaultBackground() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#001122');
        gradient.addColorStop(1, '#003366');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.drawStars(50);
    }
    
    drawStars(count) {
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for (let i = 0; i < count; i++) {
            const x = (i * 137 + Date.now() / 100) % this.width;
            const y = (i * 89) % this.height;
            const size = Math.sin(i) * 2 + 1;
            
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.speed = 5;
        this.radius = 20;
        
        // 雷电3武器系统
        this.primaryWeapon = 'vulcan';      // vulcan, laser, proton
        this.secondaryWeapon = 'missile';    // missile, homing, radar
        this.primaryLevel = { vulcan: 0, laser: 0, proton: 0 };
        this.secondaryLevel = { missile: 0, homing: 0, radar: 0 };
        this.lastVx = 0;                     // 质子激光弧形计算
        this.weaponSwitchCooldown = 0;
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        ctx.fillStyle = '#00FF00';
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(-15, 15);
        ctx.lineTo(0, 10);
        ctx.lineTo(15, 15);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#00AA00';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(-8, 5);
        ctx.lineTo(0, 0);
        ctx.lineTo(8, 5);
        ctx.closePath();
        ctx.fill();
        
        if (this.powerLevel > 1) {
            ctx.strokeStyle = '#FFFF00';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 25, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        ctx.restore();
    }
    
    collectPowerUp(type) {
        if (type.startsWith('primary_')) {
            const weapon = type.replace('primary_', '');
            this.primaryWeapon = weapon;
            this.primaryLevel[weapon] = Math.min(this.primaryLevel[weapon] + 1, 5);
        } else if (type.startsWith('secondary_')) {
            const weapon = type.replace('secondary_', '');
            this.secondaryWeapon = weapon;
            this.secondaryLevel[weapon] = Math.min(this.secondaryLevel[weapon] + 1, 3);
        } else if (type === 'life') {
            game.lives = Math.min(game.lives + 1, 5);
        } else if (type === 'bomb') {
            game.bombs = Math.min(game.bombs + 1, 5);
            game.updateBombUI();
        }
        
        this.updateWeaponUI();
    }
    
    switchPrimaryWeapon() {
        const weapons = ['vulcan', 'laser', 'proton'];
        const currentIndex = weapons.indexOf(this.primaryWeapon);
        this.primaryWeapon = weapons[(currentIndex + 1) % 3];
        this.updateWeaponUI();
    }
    
    switchSecondaryWeapon() {
        const weapons = ['missile', 'homing', 'radar'];
        const currentIndex = weapons.indexOf(this.secondaryWeapon);
        this.secondaryWeapon = weapons[(currentIndex + 1) % 3];
        this.updateWeaponUI();
    }
    
    getWeaponName(weapon) {
        const names = {
            vulcan: '宽火神炮',
            laser: '激光',
            proton: '质子激光',
            missile: '核导弹',
            homing: '追踪导弹',
            radar: '雷达导弹'
        };
        return names[weapon] || weapon;
    }
    
    updateWeaponUI() {
        const primaryName = this.getWeaponName(this.primaryWeapon);
        const primaryLevel = this.primaryLevel[this.primaryWeapon];
        const secondaryName = this.getWeaponName(this.secondaryWeapon);
        const secondaryLevel = this.secondaryLevel[this.secondaryWeapon];
        
        document.getElementById('primaryWeapon').textContent = `${primaryName} Lv.${primaryLevel}`;
        document.getElementById('secondaryWeapon').textContent = `${secondaryName} Lv.${secondaryLevel}`;
    }
}

class Enemy {
    constructor(x, y, type = 'basic') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = 20;
        this.startX = x;
        this.shootTimer = 0;
        this.patternTimer = 0;
        
        // 根据类型设置属性
        this.setupEnemyType(type);
        
        // 移动模式
        this.movePattern = this.selectMovePattern();
        this.moveTimer = 0;
        this.amplitude = Math.random() * 30 + 20;
        this.frequency = Math.random() * 0.02 + 0.01;
        
        // 攻击模式
        this.attackPattern = this.selectAttackPattern();
        this.attackTimer = 0;
        
        // 特殊效果
        this.glowTimer = 0;
        this.crystalRotation = 0;
    }
    
    setupEnemyType(type) {
        const enemyTypes = {
            // 基础敌机
            'basic': {
                speed: 1.8,
                life: 1,
                points: 100,
                canShoot: false,
                color: '#FF4444',
                size: 1.0,
                glowColor: '#FF8888'
            },
            // 高级敌机
            'advanced': {
                speed: 1.2,
                life: 3,
                points: 300,
                canShoot: true,
                color: '#FF44FF',
                size: 1.2,
                glowColor: '#FF88FF'
            },
            // 水晶敌机1 - 红水晶
            'crystal_red': {
                speed: 2.0,
                life: 2,
                points: 200,
                canShoot: true,
                color: '#FF6666',
                size: 1.1,
                glowColor: '#FFAAAA'
            },
            // 水晶敌机2 - 蓝水晶
            'crystal_blue': {
                speed: 1.5,
                life: 2,
                points: 250,
                canShoot: true,
                color: '#6666FF',
                size: 1.0,
                glowColor: '#AAAAFF'
            },
            // 水晶敌机3 - 紫水晶
            'crystal_purple': {
                speed: 1.0,
                life: 4,
                points: 400,
                canShoot: true,
                color: '#FF66FF',
                size: 1.3,
                glowColor: '#FFAAFF'
            },
            // 快速敌机
            'fast': {
                speed: 3.0,
                life: 1,
                points: 150,
                canShoot: false,
                color: '#FFFF44',
                size: 0.8,
                glowColor: '#FFFF88'
            },
            // 重装甲敌机
            'heavy': {
                speed: 0.8,
                life: 6,
                points: 500,
                canShoot: true,
                color: '#888888',
                size: 1.5,
                glowColor: '#BBBBBB'
            }
        };
        
        const config = enemyTypes[type] || enemyTypes['basic'];
        Object.assign(this, config);
        
        // 添加3D效果属性
        this.rotationAngle = 0;
        this.rotationSpeed = Math.random() * 0.02 - 0.01;
        this.zOffset = Math.random() * 10 - 5;
        
        // 记录敌机生成时间（用于Flash Shot计算）
        this.spawnTime = Date.now();
    }
    
    selectMovePattern() {
        const patterns = ['straight', 'sine', 'zigzag', 'circle', 'dive'];
        const weights = [0.2, 0.3, 0.2, 0.2, 0.1];
        
        const random = Math.random();
        let accumulator = 0;
        
        for (let i = 0; i < patterns.length; i++) {
            accumulator += weights[i];
            if (random < accumulator) {
                return patterns[i];
            }
        }
        
        return 'straight';
    }
    
    selectAttackPattern() {
        if (!this.canShoot) return 'none';
        
        const patterns = ['single', 'burst', 'spread', 'circle', 'aimed'];
        const weights = [0.3, 0.2, 0.2, 0.2, 0.1];
        
        const random = Math.random();
        let accumulator = 0;
        
        for (let i = 0; i < patterns.length; i++) {
            accumulator += weights[i];
            if (random < accumulator) {
                return patterns[i];
            }
        }
        
        return 'single';
    }
    
    update() {
        this.y += this.speed;
        this.moveTimer += 0.016;
        this.attackTimer += 0.016;
        this.glowTimer += 0.1;
        this.crystalRotation += 0.02;
        this.rotationAngle += this.rotationSpeed;
        
        // 执行移动模式
        this.executeMovePattern();
        
        // 执行攻击模式
        this.executeAttackPattern();
        
        // 边界检查
        this.x = Math.max(30, Math.min(this.x, (this.gameWidth || 800) - 30));
    }
    
    executeMovePattern() {
        switch(this.movePattern) {
            case 'straight':
                // 直线下降
                break;
                
            case 'sine':
                // 正弦波移动
                this.x = this.startX + Math.sin(this.moveTimer * this.frequency * Math.PI) * this.amplitude;
                break;
                
            case 'zigzag':
                // Z字形移动
                const zigPeriod = Math.floor(this.moveTimer / 0.5) % 4;
                const directions = [1, 0, -1, 0];
                this.x += directions[zigPeriod] * 2;
                break;
                
            case 'circle':
                // 圆形移动
                this.x = this.startX + Math.cos(this.moveTimer * 2) * this.amplitude;
                this.y += Math.sin(this.moveTimer * 2) * 0.5;
                break;
                
            case 'dive':
                // 俯冲攻击
                if (this.moveTimer > 1 && this.moveTimer < 2) {
                    this.x += (game.player.x - this.x) * 0.05;
                    this.y += 2;
                }
                break;
        }
    }
    
    executeAttackPattern() {
        if (!this.canShoot || this.attackPattern === 'none') return;
        
        // 检查是否应该射击
        if (this.shouldShoot()) {
            switch(this.attackPattern) {
                case 'single':
                    this.shootSingle();
                    break;
                case 'burst':
                    this.shootBurst();
                    break;
                case 'spread':
                    this.shootSpread();
                    break;
                case 'circle':
                    this.shootCircle();
                    break;
                case 'aimed':
                    this.shootAimed();
                    break;
            }
        }
    }
    
    shouldShoot() {
        // 根据攻击模式计算射击频率
        const shootIntervals = {
            'single': 2.0,
            'burst': 3.0,
            'spread': 2.5,
            'circle': 3.5,
            'aimed': 1.5
        };
        
        return this.attackTimer > (shootIntervals[this.attackPattern] || 2.0);
    }
    
    shootSingle() {
        this.createEnemyBullet(this.x, this.y + 20, 0, 4);
        this.attackTimer = 0;
    }
    
    shootBurst() {
        // 连发3发子弹 - 简化版，立即发射但位置错开
        for (let i = 0; i < 3; i++) {
            // 子弹延迟移动，实现连发效果
            const bullet = this.createEnemyBullet(this.x, this.y + 20, 0, 4);
            if (bullet) {
                bullet.y -= i * 5; // 位置错开
            }
        }
        this.attackTimer = 0;
    }
    
    shootSpread() {
        // 扇形发射
        const angles = [-30, -15, 0, 15, 30];
        for (const angle of angles) {
            const rad = angle * Math.PI / 180;
            const vx = Math.sin(rad) * 4;
            const vy = Math.cos(rad) * 4;
            this.createEnemyBullet(this.x, this.y + 20, vx, vy);
        }
        this.attackTimer = 0;
    }
    
    shootCircle() {
        // 环形发射
        const bulletCount = 8;
        for (let i = 0; i < bulletCount; i++) {
            const angle = (i / bulletCount) * Math.PI * 2;
            const vx = Math.cos(angle) * 3;
            const vy = Math.sin(angle) * 3;
            this.createEnemyBullet(this.x, this.y, vx, vy);
        }
        this.attackTimer = 0;
    }
    
    shootAimed() {
        // 瞄准玩家射击
        if (game && game.player) {
            const dx = game.player.x - this.x;
            const dy = game.player.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            const vx = (dx / distance) * 5;
            const vy = (dy / distance) * 5;
            
            this.createEnemyBullet(this.x, this.y + 20, vx, vy);
        }
        this.attackTimer = 0;
    }
    
    createEnemyBullet(x, y, vx, vy) {
        if (game) {
            game.bullets.push(new Bullet(x, y, 'default', 0, 'enemy'));
            const bullet = game.bullets[game.bullets.length - 1];
            bullet.vx = vx;
            bullet.vy = vy;
            bullet.radius = 3;
            bullet.damage = 1;
            bullet.color = '#FF8888';
        }
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // 3D深度变换
        const depthScale = 1 + this.zOffset / 100;
        ctx.scale(depthScale, depthScale);
        
        // 绘制发光效果和阴影
        this.drawGlowAndShadow(ctx);
        
        // 根据敌机类型绘制不同形状
        this.drawEnemyShape(ctx);
        
        // 绘制装饰
        this.drawDecorations(ctx);
        
        ctx.restore();
    }
    
    drawGlowAndShadow(ctx) {
        // 发光效果
        const glowIntensity = Math.sin(this.glowTimer) * 0.2 + 0.3;
        
        // 外层光晕
        const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius * 3 * this.size);
        glowGradient.addColorStop(0, (this.glowColor || this.color) + '44');
        glowGradient.addColorStop(0.5, (this.glowColor || this.color) + '22');
        glowGradient.addColorStop(1, (this.glowColor || this.color) + '00');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 3 * this.size, 0, Math.PI * 2);
        ctx.fill();
        
        // 中层光晕
        if (this.type.startsWith('crystal')) {
            const innerGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius * 2 * this.size);
            innerGlow.addColorStop(0, this.color + Math.floor(glowIntensity * 255).toString(16).padStart(2, '0'));
            innerGlow.addColorStop(1, this.color + '00');
            ctx.fillStyle = innerGlow;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 2 * this.size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // 地面阴影
        ctx.save();
        ctx.translate(0, this.radius * 1.5 * this.size);
        ctx.scale(1, 0.3);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    
    drawEnemyShape(ctx) {
        const baseSize = 20 * this.size;
        
        switch(this.type) {
            case 'basic':
            case 'fast':
                // 基础三角形敌机
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.moveTo(0, baseSize);
                ctx.lineTo(-baseSize * 0.75, -baseSize * 0.5);
                ctx.lineTo(0, -baseSize * 0.75);
                ctx.lineTo(baseSize * 0.75, -baseSize * 0.5);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'advanced':
            case 'heavy':
                // 重装甲敌机
                ctx.fillStyle = this.color;
                ctx.fillRect(-baseSize * 0.6, -baseSize * 0.8, baseSize * 1.2, baseSize * 1.6);
                
                // 装甲板
                ctx.fillStyle = this.color + '88';
                ctx.fillRect(-baseSize * 0.4, -baseSize * 0.6, baseSize * 0.8, baseSize * 0.3);
                ctx.fillRect(-baseSize * 0.4, baseSize * 0.3, baseSize * 0.8, baseSize * 0.3);
                break;
                
            case 'crystal_red':
            case 'crystal_blue':
            case 'crystal_purple':
                // 水晶敌机 - 六边形
                ctx.save();
                ctx.rotate(this.crystalRotation);
                ctx.fillStyle = this.color;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const angle = (i / 6) * Math.PI * 2;
                    const x = Math.cos(angle) * baseSize;
                    const y = Math.sin(angle) * baseSize;
                    if (i === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                }
                ctx.closePath();
                ctx.fill();
                
                // 内部晶体结构
                ctx.strokeStyle = this.color + '88';
                ctx.lineWidth = 2;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const angle = (i / 6) * Math.PI * 2;
                    const x = Math.cos(angle) * baseSize * 0.5;
                    const y = Math.sin(angle) * baseSize * 0.5;
                    if (i === 0) {
                        ctx.moveTo(0, 0);
                    }
                    ctx.lineTo(x, y);
                }
                ctx.stroke();
                ctx.restore();
                break;
                
            default:
                // 默认形状
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(0, 0, baseSize, 0, Math.PI * 2);
                ctx.fill();
        }
    }
    
    drawDecorations(ctx) {
        const baseSize = 20 * this.size;
        
        // 绘制武器系统指示
        if (this.canShoot) {
            ctx.fillStyle = '#FFFF88';
            ctx.beginPath();
            ctx.arc(0, 0, baseSize * 0.2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // 绘制等级指示器
        if (this.life > 1) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.life.toString(), 0, -baseSize * 1.2);
        }
    }
}

class Bullet {
    constructor(x, y, weapon, level, owner, angle = 0) {
        this.x = x;
        this.y = y;
        this.weapon = weapon;
        this.level = level;
        this.owner = owner;
        this.angle = angle;
        this.life = 100; // 子弹生命周期
        this.setupWeaponProperties();
    }
    
    setupWeaponProperties() {
        switch(this.weapon) {
            case 'vulcan':
                this.setupVulcan();
                break;
            case 'laser':
                this.setupLaser();
                break;
            case 'proton':
                this.setupProton();
                break;
            case 'missile':
                this.setupMissile();
                break;
            case 'homing':
                this.setupHoming();
                break;
            case 'radar':
                this.setupRadar();
                break;
            default:
                this.setupDefault();
        }
    }
    
    setupVulcan() {
        this.radius = 4;
        this.damage = 1 + this.level;
        this.speed = 12;
        this.vx = Math.sin(this.angle) * this.speed;
        this.vy = Math.cos(this.angle) * this.speed;
        this.color = '#FFFF00';
    }
    
    setupLaser() {
        this.radius = 3 + this.level;
        this.damage = 2 + this.level * 2;
        this.speed = 15;
        this.vx = Math.sin(this.angle * 0.2) * 2; // 轻微摆动
        this.vy = -this.speed;
        this.color = '#4444FF';
    }
    
    setupProton() {
        this.radius = 4 + this.level;
        this.damage = 3 + this.level * 2;
        this.speed = 10;
        // 基于玩家移动速度的弧形计算
        this.vx = Math.sin(this.angle) * this.speed;
        this.vy = -this.speed;
        this.color = '#44FF44';
    }
    
    setupMissile() {
        this.radius = 5;
        this.damage = 3 + this.level;
        this.speed = 8;
        this.vx = Math.sin(this.angle) * 2; // 缓慢扩散
        this.vy = -this.speed;
        this.color = '#FFFF44';
        this.spreadTimer = 0;
    }
    
    setupHoming() {
        this.radius = 4;
        this.damage = 2 + this.level;
        this.speed = 10;
        this.vx = 0;
        this.vy = -this.speed;
        this.color = '#44FFFF';
        this.target = null;
    }
    
    setupRadar() {
        this.radius = 4;
        this.damage = 4 + this.level;
        this.speed = 9;
        this.vx = 0;
        this.vy = -this.speed;
        this.color = '#FF44FF';
        this.targetAngle = 0;
        this.alignmentTimer = 30; // 延迟对齐时间
    }
    
    setupDefault() {
        this.radius = 4;
        this.damage = 1;
        this.speed = 10;
        this.vx = 0;
        this.vy = this.speed; // 敌机子弹向下
        this.color = '#FFFFFF';
    }
    
    update() {
        // 武器特定的更新逻辑
        switch(this.weapon) {
            case 'missile':
                this.updateMissile();
                break;
            case 'homing':
                this.updateHoming();
                break;
            case 'radar':
                this.updateRadar();
                break;
            case 'proton':
                this.updateProton();
                break;
        }
        
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
    }
    
    updateMissile() {
        this.spreadTimer++;
        if (this.spreadTimer > 20) {
            this.vx *= 1.1; // 逐渐扩散
        }
    }
    
    updateHoming() {
        if (game && game.enemies.length > 0) {
            if (!this.target || this.life < 50) {
                // 寻找最近的敌机
                let nearestEnemy = null;
                let minDistance = Infinity;
                
                for (const enemy of game.enemies) {
                    const distance = Math.sqrt(
                        Math.pow(enemy.x - this.x, 2) + 
                        Math.pow(enemy.y - this.y, 2)
                    );
                    if (distance < minDistance) {
                        minDistance = distance;
                        nearestEnemy = enemy;
                    }
                }
                
                this.target = nearestEnemy;
            }
            
            if (this.target) {
                const targetAngle = Math.atan2(
                    this.target.y - this.y,
                    this.target.x - this.x
                );
                const currentAngle = Math.atan2(this.vy, this.vx);
                let angleDiff = targetAngle - currentAngle;
                
                // 标准化角度差
                while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
                while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
                
                // 平滑转向
                const turnSpeed = 0.1;
                const newAngle = currentAngle + angleDiff * turnSpeed;
                
                this.vx = Math.cos(newAngle) * this.speed;
                this.vy = Math.sin(newAngle) * this.speed;
            }
        }
    }
    
    updateRadar() {
        this.alignmentTimer--;
        if (this.alignmentTimer <= 0 && game && game.enemies.length > 0) {
            // 找到距离最近的目标角度
            let nearestEnemy = null;
            let minDistance = Infinity;
            
            for (const enemy of game.enemies) {
                const distance = Math.abs(enemy.x - this.x);
                if (distance < minDistance) {
                    minDistance = distance;
                    nearestEnemy = enemy;
                }
            }
            
            if (nearestEnemy) {
                const targetAngle = Math.atan2(
                    nearestEnemy.y - this.y,
                    nearestEnemy.x - this.x
                );
                
                // 逐渐对齐到目标角度
                const currentAngle = Math.atan2(this.vy, this.vx);
                const angleDiff = targetAngle - currentAngle;
                
                // 标准化角度差
                while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
                while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
                
                const turnSpeed = 0.05;
                const newAngle = currentAngle + angleDiff * turnSpeed;
                
                this.vx = Math.cos(newAngle) * this.speed;
                this.vy = Math.sin(newAngle) * this.speed;
            }
        } else {
            // 侧向漂移
            this.vx += (Math.random() - 0.5) * 0.5;
            this.vx = Math.max(-3, Math.min(3, this.vx)); // 限制漂移速度
        }
    }
    
    updateProton() {
        // 质子激光的弧形摆动已在初始设置中处理
        // 这里可以添加额外的效果
    }
    
    draw(ctx) {
        ctx.save();
        
        // 根据武器类型绘制不同的效果
        if (this.weapon === 'laser' || this.weapon === 'proton') {
            // 激光类武器绘制为光束
            ctx.strokeStyle = this.color;
            ctx.lineWidth = this.radius * 2;
            ctx.lineCap = 'round';
            ctx.globalAlpha = 0.8;
            
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.x - this.vx * 3, this.y - this.vy * 3);
            ctx.stroke();
            
            // 发光效果
            ctx.strokeStyle = this.color + '44';
            ctx.lineWidth = this.radius * 4;
            ctx.stroke();
        } else {
            // 普通子弹和导弹
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // 发光效果
            const gradient = ctx.createRadialGradient(
                this.x, this.y, 0,
                this.x, this.y, this.radius * 2
            );
            gradient.addColorStop(0, this.color + '88');
            gradient.addColorStop(1, this.color + '00');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
}

class Explosion {
    constructor(x, y, type = 'normal') {
        this.x = x;
        this.y = y;
        this.type = type;
        
        if (type === 'large') {
            this.life = 40;
            this.maxLife = 40;
            this.particleCount = 30;
        } else {
            this.life = 20;
            this.maxLife = 20;
            this.particleCount = 15;
        }
        
        this.particles = [];
        this.lightEffects = [];
        this.shockwaveRadius = 0;
        
        this.createParticles();
        this.createLightEffects();
    }
    
    createParticles() {
        for (let i = 0; i < this.particleCount; i++) {
            const speed = this.type === 'large' ? 12 : 8;
            const size = this.type === 'large' ? 
                         Math.random() * 8 + 4 : 
                         Math.random() * 4 + 2;
            
            // 创建3D效果的粒子
            const angle = (i / this.particleCount) * Math.PI * 2;
            const velocity = Math.random() * speed + speed * 0.5;
            
            this.particles.push({
                x: 0,
                y: 0,
                z: Math.random() * 10 - 5, // Z轴深度
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity,
                vz: Math.random() * 2 - 1,
                size: size,
                color: this.getParticleColor(i),
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.2
            });
        }
    }
    
    createLightEffects() {
        // 创建光源效果
        this.lightEffects = [
            {
                x: 0,
                y: 0,
                radius: this.type === 'large' ? 100 : 60,
                intensity: 1.0,
                color: 'rgba(255, 200, 100, '
            },
            {
                x: 0,
                y: 0,
                radius: this.type === 'large' ? 150 : 90,
                intensity: 0.6,
                color: 'rgba(255, 150, 50, '
            }
        ];
        
        // 冲击波
        this.shockwaveRadius = 0;
    }
    
    getParticleColor(index) {
        const colorSets = {
            'normal': [
                'rgba(255, 200, 100, ',
                'rgba(255, 150, 50, ',
                'rgba(255, 255, 200, ',
                'rgba(255, 100, 0, '
            ],
            'large': [
                'rgba(255, 200, 100, ',
                'rgba(255, 150, 50, ',
                'rgba(255, 255, 200, ',
                'rgba(255, 100, 0, ',
                'rgba(255, 50, 0, ',
                'rgba(255, 255, 255, '
            ]
        };
        
        const colors = colorSets[this.type] || colorSets['normal'];
        return colors[index % colors.length];
    }
    
    update() {
        this.life--;
        
        // 更新粒子
        this.particles.forEach(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.z += particle.vz;
            
            // 应用重力和空气阻力
            particle.vy += 0.2;
            particle.vx *= 0.98;
            particle.vy *= 0.98;
            particle.vz *= 0.95;
            
            // 旋转
            particle.rotation += particle.rotationSpeed;
            
            // 粒子大小变化
            particle.size *= 0.98;
        });
        
        // 更新光源效果
        this.lightEffects.forEach(light => {
            light.intensity *= 0.92;
            light.radius *= 1.05;
        });
        
        // 更新冲击波
        if (this.shockwaveRadius < 100) {
            this.shockwaveRadius += 3;
        }
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        const alpha = this.life / this.maxLife;
        
        // 绘制冲击波
        this.drawShockwave(ctx, alpha);
        
        // 绘制光源效果
        this.drawLighting(ctx, alpha);
        
        // 绘制3D粒子
        this.draw3DParticles(ctx, alpha);
        
        // 绘制闪光
        this.drawFlash(ctx, alpha);
        
        ctx.restore();
    }
    
    drawShockwave(ctx, alpha) {
        if (this.shockwaveRadius > 0 && this.shockwaveRadius < 100) {
            const shockAlpha = (1 - this.shockwaveRadius / 100) * alpha * 0.5;
            
            ctx.strokeStyle = `rgba(255, 255, 255, ${shockAlpha})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, this.shockwaveRadius, 0, Math.PI * 2);
            ctx.stroke();
            
            // 内圈
            ctx.strokeStyle = `rgba(255, 200, 100, ${shockAlpha * 0.7})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, this.shockwaveRadius * 0.7, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    
    drawLighting(ctx, alpha) {
        this.lightEffects.forEach(light => {
            const gradient = ctx.createRadialGradient(
                light.x, light.y, 0,
                light.x, light.y, light.radius
            );
            
            gradient.addColorStop(0, light.color + (light.intensity * alpha) + ')');
            gradient.addColorStop(0.5, light.color + (light.intensity * alpha * 0.5) + ')');
            gradient.addColorStop(1, light.color + '0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(-light.radius, -light.radius, light.radius * 2, light.radius * 2);
        });
    }
    
    draw3DParticles(ctx, alpha) {
        // 按Z轴深度排序粒子
        const sortedParticles = [...this.particles].sort((a, b) => b.z - a.z);
        
        sortedParticles.forEach(particle => {
            const depthScale = 1 + particle.z / 50; // 3D深度缩放
            const size = particle.size * depthScale;
            const opacity = alpha * (0.7 + particle.z / 30);
            
            ctx.save();
            
            // 3D变换
            ctx.translate(particle.x, particle.y);
            ctx.rotate(particle.rotation);
            ctx.scale(depthScale, depthScale);
            
            // 绘制粒子光晕
            const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2);
            glowGradient.addColorStop(0, particle.color + (opacity * 0.8) + ')');
            glowGradient.addColorStop(0.5, particle.color + (opacity * 0.3) + ')');
            glowGradient.addColorStop(1, particle.color + '0)');
            
            ctx.fillStyle = glowGradient;
            ctx.beginPath();
            ctx.arc(0, 0, size * 2, 0, Math.PI * 2);
            ctx.fill();
            
            // 绘制粒子核心
            ctx.fillStyle = particle.color + opacity + ')';
            ctx.beginPath();
            ctx.arc(0, 0, size, 0, Math.PI * 2);
            ctx.fill();
            
            // 绘制粒子高光
            ctx.fillStyle = 'rgba(255, 255, 255, ' + (opacity * 0.6) + ')';
            ctx.beginPath();
            ctx.arc(-size * 0.3, -size * 0.3, size * 0.3, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.restore();
        });
    }
    
    drawFlash(ctx, alpha) {
        if (this.life > this.maxLife * 0.8) {
            const flashAlpha = (this.life / this.maxLife - 0.8) * 5 * alpha;
            const flashRadius = this.maxLife * 3 * (1 - this.life / this.maxLife);
            
            const flashGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, flashRadius);
            flashGradient.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha})`);
            flashGradient.addColorStop(0.5, `rgba(255, 255, 200, ${flashAlpha * 0.5})`);
            flashGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            
            ctx.fillStyle = flashGradient;
            ctx.fillRect(-flashRadius, -flashRadius, flashRadius * 2, flashRadius * 2);
        }
    }
}

class PowerUp {
    constructor(x, y, specificType = null) {
        this.x = x;
        this.y = y;
        this.radius = 15;
        this.bobTimer = 0;
        
        if (specificType) {
            this.type = specificType;
        } else {
            // 雷电3道具类型生成
            const types = [
                'primary_vulcan',    // 红色
                'primary_laser',     // 蓝色
                'primary_proton',    // 绿色
                'secondary_missile', // 黄色
                'secondary_homing',  // 亮绿色
                'secondary_radar',   // 紫色
                'life',              // 白色
                'bomb'               // 橙色
            ];
            
            // 权重分配：武器道具更常见，炸弹较少
            const weights = [18, 18, 18, 14, 14, 14, 4, 5];
            const random = Math.random() * 100;
            let accumulator = 0;
            
            for (let i = 0; i < types.length; i++) {
                accumulator += weights[i];
                if (random < accumulator) {
                    this.type = types[i];
                    break;
                }
            }
        }
        
        this.color = this.getColorByType();
        this.label = this.getLabelByType();
    }
    
    getColorByType() {
        const colors = {
            'primary_vulcan': '#FF4444',
            'primary_laser': '#4444FF',
            'primary_proton': '#44FF44',
            'secondary_missile': '#FFFF44',
            'secondary_homing': '#44FFFF',
            'secondary_radar': '#FF44FF',
            'life': '#FFFFFF',
            'bomb': '#FF6600'
        };
        return colors[this.type] || '#888888';
    }
    
    getLabelByType() {
        const labels = {
            'primary_vulcan': 'V',
            'primary_laser': 'L',
            'primary_proton': 'P',
            'secondary_missile': 'M',
            'secondary_homing': 'H',
            'secondary_radar': 'R',
            'life': '♥',
            'bomb': '💣'
        };
        return labels[this.type] || '?';
    }
    
    draw(ctx) {
        this.bobTimer += 0.1;
        const bobOffset = Math.sin(this.bobTimer) * 3;
        
        ctx.save();
        ctx.translate(this.x, this.y + bobOffset);
        
        // 外圈发光效果
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius * 1.5);
        gradient.addColorStop(0, this.color + '88');
        gradient.addColorStop(1, this.color + '00');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        // 主体
        ctx.fillStyle = this.color;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 内部装饰
        ctx.strokeStyle = this.color + '88';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.7, 0, Math.PI * 2);
        ctx.stroke();
        
        // 标签文字
        ctx.fillStyle = this.type === 'life' ? '#FF0000' : '#000000';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.label, 0, 0);
        
        ctx.restore();
    }
}

class Boss {
    constructor(x, y, type = 'bs_01') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = 40;
        this.setupBossType(type);
        
        this.phase = 1;
        this.maxPhase = 3;
        this.phaseTimer = 0;
        this.attackTimer = 0;
        this.moveTimer = 0;
        
        this.bullets = [];
        this.shieldActive = false;
        this.vulnerableParts = [];
        this.setupVulnerableParts();
    }
    
    setupBossType(type) {
        const bossConfigs = {
            'bs_01': { // 城市BOSS
                life: 50,
                points: 5000,
                color: '#CC4444',
                speed: 1.0,
                width: 80,
                height: 60,
                primaryColor: '#FF6666',
                secondaryColor: '#AA3333'
            },
            'bs_02': { // 乡村BOSS
                life: 60,
                points: 6000,
                color: '#44CC44',
                speed: 0.8,
                width: 90,
                height: 70,
                primaryColor: '#66FF66',
                secondaryColor: '#33AA33'
            },
            'bs_03': { // 海洋BOSS
                life: 70,
                points: 7000,
                color: '#4444CC',
                speed: 1.2,
                width: 100,
                height: 50,
                primaryColor: '#6666FF',
                secondaryColor: '#3333AA'
            },
            'bs_04': { // 空间站BOSS
                life: 80,
                points: 8000,
                color: '#CC44CC',
                speed: 1.5,
                width: 110,
                height: 80,
                primaryColor: '#FF66FF',
                secondaryColor: '#AA33AA'
            },
            'bs_05': { // 战舰BOSS
                life: 90,
                points: 9000,
                color: '#CCCC44',
                speed: 0.6,
                width: 120,
                height: 90,
                primaryColor: '#FFFF66',
                secondaryColor: '#AAAA33'
            },
            'bs_06': { // 大陆BOSS
                life: 100,
                points: 10000,
                color: '#44CCCC',
                speed: 1.0,
                width: 130,
                height: 70,
                primaryColor: '#66FFFF',
                secondaryColor: '#33AAAA'
            },
            'bs_07': { // 最终BOSS
                life: 150,
                points: 20000,
                color: '#CC4444',
                speed: 1.8,
                width: 140,
                height: 100,
                primaryColor: '#FF6666',
                secondaryColor: '#AA3333'
            }
        };
        
        const config = bossConfigs[type] || bossConfigs['bs_01'];
        Object.assign(this, config);
        
        this.maxLife = this.life;
    }
    
    setupVulnerableParts() {
        // 设置弱点部位
        this.vulnerableParts = [
            { x: -20, y: -20, radius: 10, life: 10 },
            { x: 20, y: -20, radius: 10, life: 10 },
            { x: 0, y: 10, radius: 15, life: 20 }
        ];
    }
    
    update() {
        this.moveTimer += 0.016;
        this.attackTimer += 0.016;
        this.phaseTimer += 0.016;
        
        // 检查阶段转换
        this.checkPhaseTransition();
        
        // 执行移动
        this.executeMovement();
        
        // 执行攻击
        this.executeAttack();
        
        // 更新弱点部位
        this.updateVulnerableParts();
    }
    
    checkPhaseTransition() {
        const lifePercentage = this.life / this.maxLife;
        
        if (lifePercentage <= 0.3 && this.phase < 3) {
            this.phase = 3;
            this.phaseTimer = 0;
            this.shieldActive = false; // 最后阶段完全脆弱
        } else if (lifePercentage <= 0.6 && this.phase < 2) {
            this.phase = 2;
            this.phaseTimer = 0;
            this.shieldActive = false; // 第二阶段护盾消失
        }
    }
    
    executeMovement() {
        const movementPatterns = {
            1: 'horizontal',
            2: 'circular',
            3: 'aggressive'
        };
        
        const pattern = movementPatterns[this.phase];
        
        switch(pattern) {
            case 'horizontal':
                // 水平移动
                this.x += Math.sin(this.moveTimer * 0.5) * this.speed * 2;
                if (this.y < 100) this.y += this.speed;
                break;
                
            case 'circular':
                // 圆形移动
                this.x += Math.cos(this.moveTimer * 0.3) * this.speed * 3;
                this.y += Math.sin(this.moveTimer * 0.3) * this.speed;
                break;
                
            case 'aggressive':
                // 激进移动，接近玩家
                if (game && game.player) {
                    const dx = game.player.x - this.x;
                    this.x += Math.sign(dx) * this.speed * 1.5;
                }
                if (this.y < 150) this.y += this.speed * 0.5;
                break;
        }
        
        // 边界限制
        this.x = Math.max(50, Math.min(this.x, game.width - 50));
        this.y = Math.max(50, Math.min(this.y, 200));
    }
    
    executeAttack() {
        const attackPatterns = {
            1: ['burst', 'spread'],
            2: ['circle', 'aimed'],
            3: ['barrage', 'laser_beam']
        };
        
        const availablePatterns = attackPatterns[this.phase];
        const currentPattern = availablePatterns[Math.floor(this.phaseTimer / 3) % availablePatterns.length];
        
        switch(currentPattern) {
            case 'burst':
                this.burstAttack();
                break;
            case 'spread':
                this.spreadAttack();
                break;
            case 'circle':
                this.circleAttack();
                break;
            case 'aimed':
                this.aimedAttack();
                break;
            case 'barrage':
                this.barrageAttack();
                break;
            case 'laser_beam':
                this.laserBeamAttack();
                break;
        }
    }
    
    burstAttack() {
        if (this.attackTimer > 2.0) {
            // 连发5发子弹 - 简化版，立即发射但位置错开
            for (let i = 0; i < 5; i++) {
                const bullet = this.createBossBullet(0, 30, 0, 5);
                if (bullet) {
                    bullet.y -= i * 8; // 位置错开
                }
            }
            this.attackTimer = 0;
        }
    }
    
    spreadAttack() {
        if (this.attackTimer > 2.5) {
            const angles = [-45, -30, -15, 0, 15, 30, 45];
            for (const angle of angles) {
                const rad = angle * Math.PI / 180;
                const vx = Math.sin(rad) * 6;
                const vy = Math.cos(rad) * 6;
                this.createBossBullet(0, 30, vx, vy);
            }
            this.attackTimer = 0;
        }
    }
    
    circleAttack() {
        if (this.attackTimer > 3.0) {
            const bulletCount = 12;
            for (let i = 0; i < bulletCount; i++) {
                const angle = (i / bulletCount) * Math.PI * 2;
                const vx = Math.cos(angle) * 4;
                const vy = Math.sin(angle) * 4;
                this.createBossBullet(0, 0, vx, vy);
            }
            this.attackTimer = 0;
        }
    }
    
    aimedAttack() {
        if (this.attackTimer > 1.5) {
            if (game && game.player) {
                const dx = game.player.x - this.x;
                const dy = game.player.y - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                const vx = (dx / distance) * 7;
                const vy = (dy / distance) * 7;
                
                this.createBossBullet(0, 30, vx, vy);
            }
            this.attackTimer = 0;
        }
    }
    
    barrageAttack() {
        if (this.attackTimer > 0.8) {
            for (let i = 0; i < 3; i++) {
                const offsetX = (i - 1) * 30;
                this.createBossBullet(offsetX, 30, 0, 8);
            }
            this.attackTimer = 0;
        }
    }
    
    laserBeamAttack() {
        // 激光束攻击（简化版）
        if (this.attackTimer > 4.0) {
            // 创建持续时间较长的激光弹
            const laserBullet = this.createBossBullet(0, 30, 0, 10);
            if (laserBullet) {
                laserBullet.radius = 8;
                laserBullet.damage = 5;
                laserBullet.color = '#FF0000';
                laserBullet.lifetime = 30;
            }
            this.attackTimer = 0;
        }
    }
    
    createBossBullet(x, y, vx, vy) {
        if (game) {
            const bullet = new Bullet(this.x + x, this.y + y, 'default', 0, 'enemy');
            bullet.vx = vx;
            bullet.vy = vy;
            bullet.radius = 5;
            bullet.damage = 2;
            bullet.color = this.primaryColor;
            
            game.bullets.push(bullet);
            return bullet;
        }
        return null;
    }
    
    updateVulnerableParts() {
        this.vulnerableParts = this.vulnerableParts.filter(part => {
            return part.life > 0;
        });
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // 绘制护盾效果
        if (this.shieldActive) {
            const shieldGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius * 2);
            shieldGradient.addColorStop(0, this.color + '44');
            shieldGradient.addColorStop(1, this.color + '00');
            ctx.fillStyle = shieldGradient;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // 绘制BOSS主体
        this.drawBossBody(ctx);
        
        // 绘制弱点部位
        this.drawVulnerableParts(ctx);
        
        // 绘制生命值条
        this.drawHealthBar(ctx);
        
        // 绘制阶段指示器
        this.drawPhaseIndicator(ctx);
        
        ctx.restore();
    }
    
    drawBossBody(ctx) {
        // 根据BOSS类型绘制不同形状
        switch(this.type) {
            case 'bs_01': // 城市BOSS - 建筑形状
                this.drawCityBoss(ctx);
                break;
            case 'bs_02': // 乡村BOSS - 山脉形状
                this.drawCountrysideBoss(ctx);
                break;
            case 'bs_03': // 海洋BOSS - 舰船形状
                this.drawOceanBoss(ctx);
                break;
            case 'bs_04': // 空间站BOSS - 空间站形状
                this.drawSpaceStationBoss(ctx);
                break;
            case 'bs_05': // 战舰BOSS - 战舰形状
                this.drawBattleshipBoss(ctx);
                break;
            case 'bs_06': // 大陆BOSS - 水晶形状
                this.drawContinentBoss(ctx);
                break;
            case 'bs_07': // 最终BOSS - 复杂形状
                this.drawFinalBoss(ctx);
                break;
            default:
                this.drawDefaultBoss(ctx);
        }
    }
    
    drawCityBoss(ctx) {
        // 主体建筑
        ctx.fillStyle = this.primaryColor;
        ctx.fillRect(-40, -30, 80, 60);
        
        // 塔楼
        ctx.fillStyle = this.secondaryColor;
        ctx.fillRect(-50, -40, 20, 70);
        ctx.fillRect(30, -35, 20, 65);
        
        // 窗户
        ctx.fillStyle = '#FFFF00';
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 2; j++) {
                ctx.fillRect(-30 + i * 30, -20 + j * 30, 10, 10);
            }
        }
    }
    
    drawCountrysideBoss(ctx) {
        // 山峰形状
        ctx.fillStyle = this.primaryColor;
        ctx.beginPath();
        ctx.moveTo(-50, 30);
        ctx.lineTo(-30, -40);
        ctx.lineTo(0, -20);
        ctx.lineTo(30, -50);
        ctx.lineTo(50, 30);
        ctx.closePath();
        ctx.fill();
        
        // 水晶装饰
        ctx.fillStyle = this.secondaryColor;
        ctx.beginPath();
        ctx.moveTo(-20, -10);
        ctx.lineTo(-10, -30);
        ctx.lineTo(0, -15);
        ctx.lineTo(10, -35);
        ctx.lineTo(20, -10);
        ctx.closePath();
        ctx.fill();
    }
    
    drawOceanBoss(ctx) {
        // 舰船主体
        ctx.fillStyle = this.primaryColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, 60, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // 船桥
        ctx.fillStyle = this.secondaryColor;
        ctx.fillRect(-20, -40, 40, 20);
        
        // 大炮
        ctx.fillStyle = this.primaryColor;
        ctx.fillRect(-60, -10, 80, 10);
    }
    
    drawSpaceStationBoss(ctx) {
        // 中央核心
        ctx.fillStyle = this.primaryColor;
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();
        
        // 旋转环
        ctx.save();
        ctx.rotate(this.moveTimer);
        ctx.strokeStyle = this.secondaryColor;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 50, 0, Math.PI * 2);
        ctx.stroke();
        
        // 环上的节点
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const x = Math.cos(angle) * 50;
            const y = Math.sin(angle) * 50;
            ctx.fillStyle = this.primaryColor;
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    
    drawBattleshipBoss(ctx) {
        // 战舰船体
        ctx.fillStyle = this.primaryColor;
        ctx.beginPath();
        ctx.moveTo(-60, 20);
        ctx.lineTo(-40, -30);
        ctx.lineTo(40, -30);
        ctx.lineTo(60, 20);
        ctx.closePath();
        ctx.fill();
        
        // 装甲板
        ctx.fillStyle = this.secondaryColor;
        ctx.fillRect(-50, -20, 100, 30);
        
        // 武器系统
        ctx.fillStyle = this.primaryColor;
        for (let i = -1; i <= 1; i++) {
            ctx.fillRect(i * 30, -40, 10, 15);
        }
    }
    
    drawContinentBoss(ctx) {
        // 水晶主体
        ctx.fillStyle = this.primaryColor;
        ctx.beginPath();
        ctx.moveTo(0, -50);
        ctx.lineTo(-40, 0);
        ctx.lineTo(-30, 40);
        ctx.lineTo(30, 40);
        ctx.lineTo(40, 0);
        ctx.closePath();
        ctx.fill();
        
        // 内部光脉
        ctx.strokeStyle = this.secondaryColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -40);
        ctx.lineTo(-20, 0);
        ctx.lineTo(0, 30);
        ctx.lineTo(20, 0);
        ctx.closePath();
        ctx.stroke();
    }
    
    drawFinalBoss(ctx) {
        // 复杂的多层结构
        ctx.fillStyle = this.primaryColor;
        ctx.beginPath();
        ctx.arc(0, 0, 50, 0, Math.PI * 2);
        ctx.fill();
        
        // 内核
        const pulse = Math.sin(Date.now() / 200) * 5 + 40;
        ctx.fillStyle = this.secondaryColor;
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.fill();
        
        // 外围武器
        ctx.save();
        ctx.rotate(-this.moveTimer);
        for (let i = 0; i < 4; i++) {
            const angle = (i / 4) * Math.PI * 2;
            const x = Math.cos(angle) * 70;
            const y = Math.sin(angle) * 70;
            ctx.fillStyle = this.primaryColor;
            ctx.fillRect(x - 15, y - 10, 30, 20);
        }
        ctx.restore();
    }
    
    drawDefaultBoss(ctx) {
        // 默认BOSS形状
        ctx.fillStyle = this.primaryColor;
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
        
        ctx.fillStyle = this.secondaryColor;
        ctx.fillRect(-this.width/3, -this.height/3, this.width/3, this.height/3);
    }
    
    drawVulnerableParts(ctx) {
        for (const part of this.vulnerableParts) {
            // 弱点发光效果
            const glow = Math.sin(Date.now() / 100) * 0.3 + 0.7;
            ctx.fillStyle = `rgba(255, 255, 0, ${glow})`;
            ctx.beginPath();
            ctx.arc(part.x, part.y, part.radius * 1.5, 0, Math.PI * 2);
            ctx.fill();
            
            // 弱点核心
            ctx.fillStyle = '#FF0000';
            ctx.beginPath();
            ctx.arc(part.x, part.y, part.radius, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    drawHealthBar(ctx) {
        const barWidth = 80;
        const barHeight = 8;
        const barY = -this.height - 20;
        
        // 背景
        ctx.fillStyle = '#333333';
        ctx.fillRect(-barWidth/2, barY, barWidth, barHeight);
        
        // 生命值条
        const lifePercentage = Math.max(0, this.life / this.maxLife);
        const lifeColor = lifePercentage > 0.6 ? '#00FF00' : 
                        lifePercentage > 0.3 ? '#FFFF00' : '#FF0000';
        ctx.fillStyle = lifeColor;
        ctx.fillRect(-barWidth/2, barY, barWidth * lifePercentage, barHeight);
        
        // 边框
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.strokeRect(-barWidth/2, barY, barWidth, barHeight);
    }
    
    drawPhaseIndicator(ctx) {
        const phaseText = `PHASE ${this.phase}`;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(phaseText, 0, -this.height - 35);
    }
}

let game;
let selectedDifficulty = 'normal';

function startGame(difficulty) {
    if (difficulty) {
        selectedDifficulty = difficulty;
    }
    
    if (!game) {
        game = new Game();
    }
    game.twoPlayerMode = false;
    game.setDifficulty(selectedDifficulty);
    game.start();
}

function startTwoPlayerGame() {
    if (!game) {
        game = new Game();
    }
    game.twoPlayerMode = true;
    game.setDifficulty(selectedDifficulty);
    game.start();
}

function showHighScores() {
    const highScores = JSON.parse(localStorage.getItem('raiden3_highscores') || '[]');
    
    let scoresHtml = '<h2>高分榜</h2><div style="font-size: 14px; margin-top: 20px;">';
    if (highScores.length === 0) {
        scoresHtml += '<div>暂无记录</div>';
    } else {
        highScores.forEach((score, index) => {
            const date = new Date(score.date);
            scoresHtml += `
                <div style="margin: 10px 0; padding: 10px; border-bottom: 1px solid #444;">
                    <strong>#${index + 1}</strong> ${score.score} 分
                    <div style="font-size: 12px; color: #888;">
                        ${date.toLocaleDateString()} | 准确度: ${score.accuracy}% | 连击: ${score.combo}
                    </div>
                </div>
            `;
        });
    }
    scoresHtml += '</div><button onclick="closeHighScores()">关闭</button>';
    
    // 创建高分榜窗口
    const scoresDiv = document.createElement('div');
    scoresDiv.id = 'highScoresModal';
    scoresDiv.style.cssText = `
        position: fixed; top: 50%; left: 50%; 
        transform: translate(-50%, -50%); 
        background: rgba(0,0,0,0.9); color: white; 
        padding: 30px; border-radius: 10px; 
        max-width: 400px; max-height: 500px; overflow-y: auto;
    `;
    scoresDiv.innerHTML = scoresHtml;
    document.body.appendChild(scoresDiv);
}

function closeHighScores() {
    const modal = document.getElementById('highScoresModal');
    if (modal) {
        modal.remove();
    }
}

function showDifficultySelect() {
    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('difficultyScreen').style.display = 'block';
}

function showStartScreen() {
    document.getElementById('difficultyScreen').style.display = 'none';
    document.getElementById('startScreen').style.display = 'block';
}

function showSettings() {
    const settings = JSON.parse(localStorage.getItem('raiden3_settings') || '{}');
    
    const settingsHtml = `
        <h2>设置</h2>
        <div style="margin: 20px 0;">
            <div style="margin: 15px 0;">
                <label>音效: 
                    <input type="checkbox" id="audioEnabled" ${settings.audioEnabled !== false ? 'checked' : ''}>
                </label>
            </div>
            <div style="margin: 15px 0;">
                <label>音量: 
                    <input type="range" id="audioVolume" min="0" max="1" step="0.1" 
                           value="${settings.audioVolume || 0.7}">
                    <span id="volumeDisplay">${((settings.audioVolume || 0.7) * 100).toFixed(0)}%</span>
                </label>
            </div>
            <div style="margin: 15px 0;">
                <label>节奏同步: 
                    <input type="checkbox" id="rhythmSync" ${settings.rhythmSync !== false ? 'checked' : ''}>
                </label>
            </div>
        </div>
        <button onclick="saveSettings()">保存</button>
        <button onclick="closeSettings()">取消</button>
    `;
    
    // 创建设置窗口
    const settingsDiv = document.createElement('div');
    settingsDiv.id = 'settingsModal';
    settingsDiv.style.cssText = `
        position: fixed; top: 50%; left: 50%; 
        transform: translate(-50%, -50%); 
        background: rgba(0,0,0,0.9); color: white; 
        padding: 30px; border-radius: 10px; 
        max-width: 300px;
    `;
    settingsDiv.innerHTML = settingsHtml;
    document.body.appendChild(settingsDiv);
    
    // 设置事件监听
    document.getElementById('audioVolume').addEventListener('input', (e) => {
        document.getElementById('volumeDisplay').textContent = (e.target.value * 100).toFixed(0) + '%';
    });
}

function saveSettings() {
    const settings = {
        audioEnabled: document.getElementById('audioEnabled').checked,
        audioVolume: parseFloat(document.getElementById('audioVolume').value),
        rhythmSync: document.getElementById('rhythmSync').checked
    };
    
    localStorage.setItem('raiden3_settings', JSON.stringify(settings));
    closeSettings();
    
    // 重新加载游戏以应用设置
    if (game) {
        game.loadSaveData();
    }
}

function closeSettings() {
    const modal = document.getElementById('settingsModal');
    if (modal) {
        modal.remove();
    }
}

function showTutorial() {
    const tutorialHtml = `
        <h2>游戏教程</h2>
        <div style="text-align: left; font-size: 14px; line-height: 1.6;">
            <h3>🎮 基本操作</h3>
            <div><strong>单人模式：</strong></div>
            <ul style="margin: 10px 0;">
                <li>↑↓←→ 移动飞机</li>
                <li>空格键 发射武器</li>
                <li>Q键 切换主武器</li>
                <li>W键 切换副武器</li>
            </ul>
            
            <div><strong>双人模式：</strong></div>
            <ul style="margin: 10px 0;">
                <li><strong>玩家1：</strong>方向键+空格</li>
                <li><strong>玩家2：</strong>WASD+左Shift</li>
            </ul>
            
            <h3>⚔️ 武器系统</h3>
            <ul style="margin: 10px 0;">
                <li><span style="color: #FF4444;">● 红色</span> = 宽火神炮（扇形攻击）</li>
                <li><span style="color: #4444FF;">● 蓝色</span> = 激光（直线穿透）</li>
                <li><span style="color: #44FF44;">● 绿色</span> = 质子激光（弧形摆动）</li>
                <li><span style="color: #FFFF44;">● 黄色</span> = 核导弹（扩散爆炸）</li>
                <li><span style="color: #44FFFF;">● 青色</span> = 追踪导弹（自动寻敌）</li>
                <li><span style="color: #FF44FF;">● 紫色</span> = 雷达导弹（部分制导）</li>
            </ul>
            
            <h3>🎯 游戏技巧</h3>
            <ul style="margin: 10px 0;">
                <li><strong>Flash Shot：</strong>敌机出现1秒内击杀可获得连击倍数</li>
                <li><strong>武器升级：</strong>收集同色道具提升武器等级</li>
                <li><strong>BOSS弱点：</strong>攻击发光的弱点部位造成更大伤害</li>
                <li><strong>隐藏精灵：</strong>偶尔出现的精灵提供强力奖励</li>
                <li><strong>完美关卡：</strong>无伤通关获得额外奖励</li>
            </ul>
            
            <h3>📊 评分系统</h3>
            <ul style="margin: 10px 0;">
                <li><strong>基础分数：</strong>敌机类型 × Flash Shot倍数</li>
                <li><strong>时间奖励：</strong>60秒内完成关卡</li>
                <li><strong>无伤奖励：</strong>不受到任何伤害</li>
                <li><strong>完美奖励：</strong>收集所有道具</li>
                <li><strong>连击奖励：</strong>维持高连击数</li>
            </ul>
        </div>
        <button onclick="closeTutorial()">关闭</button>
    `;
    
    // 创建教程窗口
    const tutorialDiv = document.createElement('div');
    tutorialDiv.id = 'tutorialModal';
    tutorialDiv.style.cssText = `
        position: fixed; top: 50%; left: 50%; 
        transform: translate(-50%, -50%); 
        background: rgba(0,0,0,0.95); color: white; 
        padding: 30px; border-radius: 10px; 
        max-width: 600px; max-height: 80vh; overflow-y: auto;
        font-family: Arial, sans-serif;
    `;
    tutorialDiv.innerHTML = tutorialHtml;
    document.body.appendChild(tutorialDiv);
}

function closeTutorial() {
    const modal = document.getElementById('tutorialModal');
    if (modal) {
        modal.remove();
    }
}

function restartGame() {
    game.start();
}