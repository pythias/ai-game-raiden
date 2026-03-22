// Bullet class - 子弹
export class Bullet {
    constructor(x, y, weapon, level, owner, angle = 0) {
        this.x = x;
        this.y = y;
        this.weapon = weapon;
        this.level = level;
        this.owner = owner;
        this.angle = angle;
        this.life = 100;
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
        this.vx = Math.sin(this.angle * 0.2) * 2;
        this.vy = -this.speed;
        this.color = '#4444FF';
    }
    
    setupProton() {
        this.radius = 4 + this.level;
        this.damage = 3 + this.level * 2;
        this.speed = 10;
        this.vx = Math.sin(this.angle) * this.speed;
        this.vy = -this.speed;
        this.color = '#44FF44';
    }
    
    setupMissile() {
        this.radius = 5;
        this.damage = 3 + this.level;
        this.speed = 8;
        this.vx = Math.sin(this.angle) * 2;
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
        this.alignmentTimer = 30;
    }
    
    setupDefault() {
        this.radius = 4;
        this.damage = 1;
        this.speed = 10;
        this.vx = 0;
        this.vy = this.speed;
        this.color = '#FFFFFF';
    }
    
    update(game) {
        switch(this.weapon) {
            case 'missile':
                this.updateMissile();
                break;
            case 'homing':
                this.updateHoming(game);
                break;
            case 'radar':
                this.updateRadar(game);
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
            this.vx *= 1.1;
        }
    }
    
    updateHoming(game) {
        if (game && game.enemies && game.enemies.length > 0) {
            if (!this.target || this.life < 50) {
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
                
                while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
                while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
                
                const turnSpeed = 0.1;
                const newAngle = currentAngle + angleDiff * turnSpeed;
                
                this.vx = Math.cos(newAngle) * this.speed;
                this.vy = Math.sin(newAngle) * this.speed;
            }
        }
    }
    
    updateRadar(game) {
        this.alignmentTimer--;
        if (this.alignmentTimer <= 0 && game && game.enemies && game.enemies.length > 0) {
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
                
                const currentAngle = Math.atan2(this.vy, this.vx);
                let angleDiff = targetAngle - currentAngle;
                
                while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
                while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
                
                const turnSpeed = 0.05;
                const newAngle = currentAngle + angleDiff * turnSpeed;
                
                this.vx = Math.cos(newAngle) * this.speed;
                this.vy = Math.sin(newAngle) * this.speed;
            }
        } else {
            this.vx += (Math.random() - 0.5) * 0.5;
            this.vx = Math.max(-3, Math.min(3, this.vx));
        }
    }
    
    updateProton() {
        // 弧形摆动已在初始设置中处理
    }
    
    draw(ctx) {
        ctx.save();
        
        if (this.weapon === 'laser' || this.weapon === 'proton') {
            ctx.strokeStyle = this.color;
            ctx.lineWidth = this.radius * 2;
            ctx.lineCap = 'round';
            ctx.globalAlpha = 0.8;
            
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.x - this.vx * 3, this.y - this.vy * 3);
            ctx.stroke();
            
            ctx.strokeStyle = this.color + '44';
            ctx.lineWidth = this.radius * 4;
            ctx.stroke();
        } else {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
            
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
    
    isOffScreen(width, height) {
        return this.x < -50 || this.x > width + 50 || 
               this.y < -50 || this.y > height + 50 || 
               this.life <= 0;
    }
}
