// Enemy class - 敌机
// 使用全局 game 变量（在 Game.js 中通过 window.game 设置）
import { Bullet } from './Bullet.js';

export class Enemy {
    constructor(x, y, type = 'basic') {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = 20;
        this.startX = x;
        this.shootTimer = 0;
        this.patternTimer = 0;
        
        this.setupEnemyType(type);
        
        this.movePattern = this.selectMovePattern();
        this.moveTimer = 0;
        this.amplitude = Math.random() * 30 + 20;
        this.frequency = Math.random() * 0.02 + 0.01;
        
        this.attackPattern = this.selectAttackPattern();
        this.attackTimer = 0;
        
        this.glowTimer = 0;
        this.crystalRotation = 0;
    }
    
    setupEnemyType(type) {
        const enemyTypes = {
            'basic': {
                speed: 1.8,
                life: 1,
                points: 100,
                canShoot: false,
                color: '#FF4444',
                size: 1.0,
                glowColor: '#FF8888'
            },
            'advanced': {
                speed: 1.2,
                life: 3,
                points: 300,
                canShoot: true,
                color: '#FF44FF',
                size: 1.2,
                glowColor: '#FF88FF'
            },
            'crystal_red': {
                speed: 2.0,
                life: 2,
                points: 200,
                canShoot: true,
                color: '#FF6666',
                size: 1.1,
                glowColor: '#FFAAAA'
            },
            'crystal_blue': {
                speed: 1.5,
                life: 2,
                points: 250,
                canShoot: true,
                color: '#6666FF',
                size: 1.0,
                glowColor: '#AAAAFF'
            },
            'crystal_purple': {
                speed: 1.0,
                life: 4,
                points: 400,
                canShoot: true,
                color: '#FF66FF',
                size: 1.3,
                glowColor: '#FFAAFF'
            },
            'fast': {
                speed: 3.0,
                life: 1,
                points: 150,
                canShoot: false,
                color: '#FFFF44',
                size: 0.8,
                glowColor: '#FFFF88'
            },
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
        
        this.rotationAngle = 0;
        this.rotationSpeed = Math.random() * 0.02 - 0.01;
        this.zOffset = Math.random() * 10 - 5;
        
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
    
    update(gameWidth) {
        this.y += this.speed;
        this.moveTimer += 0.016;
        this.attackTimer += 0.016;
        this.glowTimer += 0.1;
        this.crystalRotation += 0.02;
        this.rotationAngle += this.rotationSpeed;
        
        this.executeMovePattern();
        this.executeAttackPattern(gameWidth);
        
        this.x = Math.max(30, Math.min(this.x, (gameWidth || 800) - 30));
    }
    
    executeMovePattern() {
        switch(this.movePattern) {
            case 'straight':
                break;
            case 'sine':
                this.x = this.startX + Math.sin(this.moveTimer * this.frequency * Math.PI) * this.amplitude;
                break;
            case 'zigzag':
                const zigPeriod = Math.floor(this.moveTimer / 0.5) % 4;
                const directions = [1, 0, -1, 0];
                this.x += directions[zigPeriod] * 2;
                break;
            case 'circle':
                this.x = this.startX + Math.cos(this.moveTimer * 2) * this.amplitude;
                this.y += Math.sin(this.moveTimer * 2) * 0.5;
                break;
            case 'dive':
                if (this.moveTimer > 1 && this.moveTimer < 2 && typeof game !== 'undefined' && game.player) {
                    this.x += (game.player.x - this.x) * 0.05;
                    this.y += 2;
                }
                break;
        }
    }
    
    executeAttackPattern(gameWidth) {
        if (!this.canShoot || this.attackPattern === 'none') return;
        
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
        for (let i = 0; i < 3; i++) {
            const bullet = this.createEnemyBullet(this.x, this.y + 20, 0, 4);
            if (bullet) {
                bullet.y -= i * 5;
            }
        }
        this.attackTimer = 0;
    }
    
    shootSpread() {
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
        if (typeof game !== 'undefined' && game.player) {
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
        const game = window.game;
        if (game) {
            game.bullets.push(new Bullet(x, y, 'default', 0, 'enemy'));
            const bullet = game.bullets[game.bullets.length - 1];
            bullet.vx = vx;
            bullet.vy = vy;
            bullet.radius = 3;
            bullet.damage = 1;
            bullet.color = '#FF8888';
            return bullet;
        }
        return null;
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        const depthScale = 1 + this.zOffset / 100;
        ctx.scale(depthScale, depthScale);
        
        this.drawGlowAndShadow(ctx);
        this.drawEnemyShape(ctx);
        this.drawDecorations(ctx);
        
        ctx.restore();
    }
    
    drawGlowAndShadow(ctx) {
        const glowIntensity = Math.sin(this.glowTimer) * 0.2 + 0.3;
        
        const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius * 3 * this.size);
        glowGradient.addColorStop(0, (this.glowColor || this.color) + '44');
        glowGradient.addColorStop(0.5, (this.glowColor || this.color) + '22');
        glowGradient.addColorStop(1, (this.glowColor || this.color) + '00');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 3 * this.size, 0, Math.PI * 2);
        ctx.fill();
        
        if (this.type.startsWith('crystal')) {
            const innerGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius * 2 * this.size);
            innerGlow.addColorStop(0, this.color + Math.floor(glowIntensity * 255).toString(16).padStart(2, '0'));
            innerGlow.addColorStop(1, this.color + '00');
            ctx.fillStyle = innerGlow;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 2 * this.size, 0, Math.PI * 2);
            ctx.fill();
        }
        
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
                ctx.fillStyle = this.color;
                ctx.fillRect(-baseSize * 0.6, -baseSize * 0.8, baseSize * 1.2, baseSize * 1.6);
                
                ctx.fillStyle = this.color + '88';
                ctx.fillRect(-baseSize * 0.4, -baseSize * 0.6, baseSize * 0.8, baseSize * 0.3);
                ctx.fillRect(-baseSize * 0.4, baseSize * 0.3, baseSize * 0.8, baseSize * 0.3);
                break;
                
            case 'crystal_red':
            case 'crystal_blue':
            case 'crystal_purple':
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
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(0, 0, baseSize, 0, Math.PI * 2);
                ctx.fill();
        }
    }
    
    drawDecorations(ctx) {
        const baseSize = 20 * this.size;
        
        if (this.canShoot) {
            ctx.fillStyle = '#FFFF88';
            ctx.beginPath();
            ctx.arc(0, 0, baseSize * 0.2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        if (this.life > 1) {
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.life.toString(), 0, -baseSize * 1.2);
        }
    }
    
    isOffScreen(height) {
        return this.y > height + 50;
    }
}
