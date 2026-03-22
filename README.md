# 🎮 AI Game Raiden

一个模块化的竖版射击游戏，基于 JavaScript + Canvas 开发。参考《雷电》系列设计，融入 AI 动态难度和智能敌机行为。

**在线试玩:** https://pythias.github.io/ai-game-raiden

## 🕹️ 操作说明

| 按键 | 功能 |
|------|------|
| `←` `→` `↑` `↓` 或 `WASD` | 移动 |
| `Z` 或 `空格` | 射击 |
| `X` | 使用 Bomb（全屏清怪+无敌） |
| `Q` / `W` | 切换武器 |
| `P` / `Esc` | 暂停 |

## 📁 项目结构

```
raiden/
├── index.html          # 入口
├── src/
│   ├── index.js        # 入口点
│   ├── Game.js         # 主游戏循环 & 状态管理
│   ├── Player.js       # 玩家战机
│   ├── Enemy.js        # 敌机
│   ├── Boss.js         # BOSS
│   ├── Bullet.js       # 子弹系统
│   ├── Explosion.js    # 爆炸特效
│   ├── PowerUp.js      # 道具系统
│   └── constants.js    # 配置常量
├── legacy/             # 旧版单体文件（备份）
└── assets/             # 资源目录
```

## 🚀 本地运行

```bash
cd ~/Desktop/game/raiden
python3 -m http.server 8080
# 访问 http://localhost:8080
```

## 🤖 AI 特色

- **动态难度** — 根据玩家表现实时调整敌机强度
- **智能敌机** — 敌机具有预判和规避行为
- **AI 辅助** — 可开关的辅助瞄准线

## 📦 TODO

See [TODO.md](./TODO.md) for full feature roadmap.

## 📜 License

MIT
