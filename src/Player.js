// Player class - 玩家
export class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.speed = 5;
        this.radius = 20;
        
        this.primaryWeapon = 'vulcan';
        this.secondaryWeapon = 'missile';
        this.primaryLevel = { vulcan: 0, laser: 0, proton: 0 };
        this.secondaryLevel = { missile: 0, homing: 0, radar: 0 };
        this.lastVx = 0;
        this.weaponSwitchCooldown = 0;
        
        this.invincible = false;
        this.invincibleTimer = 0;
        this.powerLevel = 1;
    }
    
    update(keys, width, height) {
        let dx = 0;
        let dy = 0;
        
        if (keys['ArrowLeft'] || keys['KeyA']) dx -= this.speed;
        if (keys['ArrowRight'] || keys['KeyD']) dx += this.speed;
        if (keys['ArrowUp'] || keys['KeyW']) dy -= this.speed;
        if (keys['ArrowDown'] || keys['KeyS']) dy += this.speed;
        
        // 对角线移动归一化
        if (dx !== 0 && dy !== 0) {
            dx *= 0.707;
            dy *= 0.707;
        }
        
        this.x += dx;
        this.y += dy;
        
        // 边界检查
        this.x = Math.max(this.radius, Math.min(width - this.radius, this.x));
        this.y = Math.max(this.radius, Math.min(height - this.radius, this.y));
        
        // 记录水平速度用于质子激光
        this.lastVx = dx;
        
        // 无敌时间倒计时
        if (this.invincible) {
            this.invincibleTimer--;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }
        
        // 武器切换冷却
        if (this.weaponSwitchCooldown > 0) {
            this.weaponSwitchCooldown--;
        }
    }
    
    startInvincible(duration = 2000) {
        this.invincible = true;
        this.invincibleTimer = duration / 16; // 假设60fps
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // 闪烁效果（无敌时）
        if (this.invincible && Math.floor(this.invincibleTimer / 4) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        // 玩家飞机主体
        ctx.fillStyle = '#00FF00';
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(-15, 15);
        ctx.lineTo(0, 10);
        ctx.lineTo(15, 15);
        ctx.closePath();
        ctx.fill();
        
        // 驾驶舱
        ctx.fillStyle = '#00AA00';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(-8, 5);
        ctx.lineTo(0, 0);
        ctx.lineTo(8, 5);
        ctx.closePath();
        ctx.fill();
        
        // 能量护盾（高火力时）
        if (this.powerLevel > 1) {
            ctx.strokeStyle = '#FFFF00';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 25, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        ctx.restore();
    }
    
    getWeaponAngles(weapon, level) {
        // 根据武器类型和等级返回发射角度
        const baseAngles = [0];
        
        if (weapon === 'vulcan') {
            if (level >= 2) baseAngles.push(-0.1, 0.1);
            if (level >= 3) baseAngles.push(-0.2, 0.2);
            if (level >= 4) baseAngles.push(-0.3, 0, 0.3);
            if (level >= 5) baseAngles.push(-0.4, -0.2, 0.2, 0.4);
        }
        
        return baseAngles;
    }
    
    collectPowerUp(type, game) {
        if (type.startsWith('primary_')) {
            const weapon = type.replace('primary_', '');
            this.primaryWeapon = weapon;
            this.primaryLevel[weapon] = Math.min(this.primaryLevel[weapon] + 1, 5);
        } else if (type.startsWith('secondary_')) {
            const weapon = type.replace('secondary_', '');
            this.secondaryWeapon = weapon;
            this.secondaryLevel[weapon] = Math.min(this.secondaryLevel[weapon] + 1, 3);
        } else if (type === 'life' && game) {
            game.lives = Math.min(game.lives + 1, 5);
        } else if (type === 'bomb' && game) {
            game.bombs = Math.min(game.bombs + 1, 5);
            game.updateBombUI();
        }
        
        this.updatePowerLevel();
        this.updateWeaponUI();
    }
    
    updatePowerLevel() {
        this.powerLevel = 1 + 
            Math.max(this.primaryLevel.vulcan, this.primaryLevel.laser, this.primaryLevel.proton) +
            Math.max(this.secondaryLevel.missile, this.secondaryLevel.homing, this.secondaryLevel.radar);
    }
    
    switchPrimaryWeapon() {
        if (this.weaponSwitchCooldown > 0) return;
        
        const weapons = ['vulcan', 'laser', 'proton'];
        const currentIndex = weapons.indexOf(this.primaryWeapon);
        this.primaryWeapon = weapons[(currentIndex + 1) % 3];
        this.weaponSwitchCooldown = 30;
        this.updateWeaponUI();
    }
    
    switchSecondaryWeapon() {
        if (this.weaponSwitchCooldown > 0) return;
        
        const weapons = ['missile', 'homing', 'radar'];
        const currentIndex = weapons.indexOf(this.secondaryWeapon);
        this.secondaryWeapon = weapons[(currentIndex + 1) % 3];
        this.weaponSwitchCooldown = 30;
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
        
        const primaryEl = document.getElementById('primaryWeapon');
        const secondaryEl = document.getElementById('secondaryWeapon');
        
        if (primaryEl) primaryEl.textContent = `${primaryName} Lv.${primaryLevel}`;
        if (secondaryEl) secondaryEl.textContent = `${secondaryName} Lv.${secondaryLevel}`;
    }
    
    getX() { return this.x; }
    getY() { return this.y; }
    getRadius() { return this.radius; }
    isInvincible() { return this.invincible; }
}
