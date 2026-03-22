// 游戏常量配置

export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 720;

export const PLAYER_SPEED = 5;
export const PLAYER_SIZE = 32;
export const PLAYER_INVINCIBLE_TIME = 2000;

export const BULLET_SPEED = 10;
export const BULLET_SIZE = 8;

export const ENEMY_SPAWN_INTERVAL = 3000;
export const ENEMY_SIZE = 24;

export const BOSS_SIZE = 80;
export const BOSS_SPAWN_STAGE = 3;

export const POWERUP_SIZE = 16;
export const POWERUP_DURATION = 10000;

export const EXPLOSION_DURATION = 500;
export const EXPLOSION_PARTICLES = 20;

export const BOMB_RADIUS = 300;
export const BOMB_DURATION = 2000;

export const DIFFICULTY = {
    easy: {
        enemySpawnInterval: 4000,
        enemySpeed: 2,
        enemyHealth: 1,
        bossHealthMultiplier: 0.5
    },
    normal: {
        enemySpawnInterval: 3000,
        enemySpeed: 3,
        enemyHealth: 1,
        bossHealthMultiplier: 1.0
    },
    hard: {
        enemySpawnInterval: 2000,
        enemySpeed: 4,
        enemyHealth: 2,
        bossHealthMultiplier: 1.5
    }
};

export const WEAPON_TYPES = {
    vulcan: 'vulcan',
    laser: 'laser',
    proton: 'proton',
    missile: 'missile',
    homing: 'homing',
    radar: 'radar'
};

export const ENEMY_TYPES = {
    scout: 'scout',
    fighter: 'fighter',
    bomber: 'bomber',
    shooter: 'shooter',
    charger: 'charger'
};

export const POWERUP_TYPES = {
    power: 'power',
    speed: 'speed',
    shield: 'shield',
    bomb: 'bomb',
    weapon: 'weapon'
};

export const GAME_STATES = {
    start: 'start',
    playing: 'playing',
    paused: 'paused',
    gameOver: 'gameOver',
    stageClear: 'stageClear'
};
