// PowerUp class - 道具
export class PowerUp {
    constructor(x, y, specificType = null) {
        this.x = x;
        this.y = y;
        this.radius = 15;
        this.bobTimer = 0;
        
        if (specificType) {
            this.type = specificType;
        } else {
            const types = [
                'primary_vulcan',
                'primary_laser',
                'primary_proton',
                'secondary_missile',
                'secondary_homing',
                'secondary_radar',
                'life',
                'bomb'
            ];
            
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
    
    update(speed = 2) {
        this.y += speed;
    }
    
    draw(ctx) {
        this.bobTimer += 0.1;
        const bobOffset = Math.sin(this.bobTimer) * 3;
        
        ctx.save();
        ctx.translate(this.x, this.y + bobOffset);
        
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius * 1.5);
        gradient.addColorStop(0, this.color + '88');
        gradient.addColorStop(1, this.color + '00');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = this.color;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        ctx.strokeStyle = this.color + '88';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.7, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.fillStyle = this.type === 'life' ? '#FF0000' : '#000000';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.label, 0, 0);
        
        ctx.restore();
    }
    
    isOffScreen(height) {
        return this.y > height + 50;
    }
}
