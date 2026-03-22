// Explosion class - 爆炸效果
export class Explosion {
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
            
            const angle = (i / this.particleCount) * Math.PI * 2;
            const velocity = Math.random() * speed + speed * 0.5;
            
            this.particles.push({
                x: 0,
                y: 0,
                z: Math.random() * 10 - 5,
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
        
        this.particles.forEach(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.z += particle.vz;
            
            particle.vy += 0.2;
            particle.vx *= 0.98;
            particle.vy *= 0.98;
            particle.vz *= 0.95;
            
            particle.rotation += particle.rotationSpeed;
            particle.size *= 0.98;
        });
        
        this.lightEffects.forEach(light => {
            light.intensity *= 0.92;
            light.radius *= 1.05;
        });
        
        if (this.shockwaveRadius < 100) {
            this.shockwaveRadius += 3;
        }
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        const alpha = this.life / this.maxLife;
        
        this.drawShockwave(ctx, alpha);
        this.drawLighting(ctx, alpha);
        this.draw3DParticles(ctx, alpha);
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
        const sortedParticles = [...this.particles].sort((a, b) => b.z - a.z);
        
        sortedParticles.forEach(particle => {
            const depthScale = 1 + particle.z / 50;
            const size = particle.size * depthScale;
            const opacity = alpha * (0.7 + particle.z / 30);
            
            ctx.save();
            
            ctx.translate(particle.x, particle.y);
            ctx.rotate(particle.rotation);
            ctx.scale(depthScale, depthScale);
            
            const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2);
            glowGradient.addColorStop(0, particle.color + (opacity * 0.8) + ')');
            glowGradient.addColorStop(0.5, particle.color + (opacity * 0.3) + ')');
            glowGradient.addColorStop(1, particle.color + '0)');
            
            ctx.fillStyle = glowGradient;
            ctx.beginPath();
            ctx.arc(0, 0, size * 2, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = particle.color + opacity + ')';
            ctx.beginPath();
            ctx.arc(0, 0, size, 0, Math.PI * 2);
            ctx.fill();
            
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
    
    isFinished() {
        return this.life <= 0;
    }
}
