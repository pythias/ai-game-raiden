// Boss class - BOSS敌机
import { Bullet } from './Bullet.js';

export class Boss {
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
            'bs_01': {
                life: 50,
                points: 5000,
                color: '#CC4444',
                speed: 1.0,
                width: 80,
                height: 60,
                primaryColor: '#FF6666',
                secondaryColor: '#AA3333'
            },
            'bs_02': {
                life: 60,
                points: 6000,
                color: '#44CC44',
                speed: 0.8,
                width: 90,
                height: 70,
                primaryColor: '#66FF66',
                secondaryColor: '#33AA33'
            },
            'bs_03': {
                life: 70,
                points: 7000,
                color: '#4444CC',
                speed: 1.2,
                width: 100,
                height: 50,
                primaryColor: '#6666FF',
                secondaryColor: '#3333AA'
            },
            'bs_04': {
                life: 80,
                points: 8000,
                color: '#CC44CC',
                speed: 1.5,
                width: 110,
                height: 80,
                primaryColor: '#FF66FF',
                secondaryColor: '#AA33AA'
            },
            'bs_05': {
                life: 90,
                points: 9000,
                color: '#CCCC44',
                speed: 0.6,
                width: 120,
                height: 90,
                primaryColor: '#FFFF66',
                secondaryColor: '#AAAA33'
            },
            'bs_06': {
                life: 100,
                points: 10000,
                color: '#44CCCC',
                speed: 1.0,
                width: 130,
                height: 70,
                primaryColor: '#66FFFF',
                secondaryColor: '#33AAAA'
            },
            'bs_07': {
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
        this.vulnerableParts = [
            { x: -20, y: -20, radius: 10, life: 10 },
            { x: 20, y: -20, radius: 10, life: 10 },
            { x: 0, y: 10, radius: 15, life: 20 }
        ];
    }
    
    update(gameWidth) {
        this.moveTimer += 0.016;
        this.attackTimer += 0.016;
        this.phaseTimer += 0.016;
        
        this.checkPhaseTransition();
        this.executeMovement(gameWidth);
        this.executeAttack();
        this.updateVulnerableParts();
    }
    
    checkPhaseTransition() {
        const lifePercentage = this.life / this.maxLife;
        
        if (lifePercentage <= 0.3 && this.phase < 3) {
            this.phase = 3;
            this.phaseTimer = 0;
            this.shieldActive = false;
        } else if (lifePercentage <= 0.6 && this.phase < 2) {
            this.phase = 2;
            this.phaseTimer = 0;
            this.shieldActive = false;
        }
    }
    
    executeMovement(gameWidth) {
        const movementPatterns = {
            1: 'horizontal',
            2: 'circular',
            3: 'aggressive'
        };
        
        const pattern = movementPatterns[this.phase];
        
        switch(pattern) {
            case 'horizontal':
                this.x += Math.sin(this.moveTimer * 0.5) * this.speed * 2;
                if (this.y < 100) this.y += this.speed;
                break;
            case 'circular':
                this.x += Math.cos(this.moveTimer * 0.3) * this.speed * 3;
                this.y += Math.sin(this.moveTimer * 0.3) * this.speed;
                break;
            case 'aggressive':
                if (typeof game !== 'undefined' && game && game.player) {
                    const dx = game.player.x - this.x;
                    this.x += Math.sign(dx) * this.speed * 1.5;
                }
                if (this.y < 150) this.y += this.speed * 0.5;
                break;
        }
        
        this.x = Math.max(50, Math.min(this.x, gameWidth - 50));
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
            for (let i = 0; i < 5; i++) {
                const bullet = this.createBossBullet(0, 30, 0, 5);
                if (bullet) {
                    bullet.y -= i * 8;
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
            if (typeof game !== 'undefined' && game && game.player) {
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
        if (this.attackTimer > 4.0) {
            const laserBullet = this.createBossBullet(0, 30, 0, 10);
            if (laserBullet) {
                laserBullet.isLaser = true;
                laserBullet.life = 60;
            }
            this.attackTimer = 0;
        }
    }
    
    createBossBullet(offsetX, offsetY, vx, vy) {
        const game = window.game;
        if (game) {
            const bullet = new Bullet(
                this.x + offsetX,
                this.y + offsetY,
                'default',
                0,
                'boss'
            );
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
        this.vulnerableParts.forEach(part => {
            part.x = this.x + (part.x - this.x) * 0.9;
            part.y = this.y + (part.y - this.y) * 0.9;
        });
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // 绘制BOSS主体
        this.drawBody(ctx);
        
        // 绘制弱点
        this.drawVulnerableParts(ctx);
        
        // 绘制血条
        this.drawHealthBar(ctx);
        
        ctx.restore();
    }
    
    drawBody(ctx) {
        const w = this.width;
        const h = this.height;
        
        // 发光效果
        const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, w);
        glowGradient.addColorStop(0, this.color + '44');
        glowGradient.addColorStop(1, this.color + '00');
        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(0, 0, w, 0, Math.PI * 2);
        ctx.fill();
        
        // 主体
        ctx.fillStyle = this.color;
        ctx.fillRect(-w/2, -h/2, w, h);
        
        // 装饰线
        ctx.strokeStyle = this.primaryColor;
        ctx.lineWidth = 3;
        ctx.strokeRect(-w/2 + 5, -h/2 + 5, w - 10, h - 10);
        
        // 眼睛/核心
        ctx.fillStyle = this.primaryColor;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawVulnerableParts(ctx) {
        if (this.shieldActive) {
            ctx.strokeStyle = '#888888';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(0, 0, this.radius + 20, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        
        this.vulnerableParts.forEach(part => {
            ctx.fillStyle = part.life > 0 ? '#FF0000' : '#444444';
            ctx.beginPath();
            ctx.arc(part.x - this.x, part.y - this.y, part.radius, 0, Math.PI * 2);
            ctx.fill();
        });
    }
    
    drawHealthBar(ctx) {
        const barWidth = 100;
        const barHeight = 8;
        const yOffset = -this.height / 2 - 20;
        
        // 背景
        ctx.fillStyle = '#333333';
        ctx.fillRect(-barWidth/2, yOffset, barWidth, barHeight);
        
        // 血量
        const healthPercent = this.life / this.maxLife;
        const healthColor = healthPercent > 0.5 ? '#00FF00' : healthPercent > 0.25 ? '#FFFF00' : '#FF0000';
        ctx.fillStyle = healthColor;
        ctx.fillRect(-barWidth/2, yOffset, barWidth * healthPercent, barHeight);
        
        // 边框
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.strokeRect(-barWidth/2, yOffset, barWidth, barHeight);
    }
    
    takeDamage(damage) {
        if (this.shieldActive) return false;
        
        this.life -= damage;
        
        // 弱点伤害
        this.vulnerableParts.forEach(part => {
            if (part.life > 0) {
                part.life -= damage;
            }
        });
        
        return this.life <= 0;
    }
    
    isDead() {
        return this.life <= 0;
    }
    
    getX() { return this.x; }
    getY() { return this.y; }
    getRadius() { return this.radius; }
}
