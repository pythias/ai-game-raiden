// 雷电3 - 模块化入口文件
import { Game } from './Game.js';

// 等待DOM加载完成
document.addEventListener('DOMContentLoaded', () => {
    // 创建游戏实例并启动
    const game = new Game();
    window.game = game; // 全局访问
    game.init();
    
    console.log('雷电3 v2.0 - 模块化版本已启动');
});
