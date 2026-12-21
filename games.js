/* ============================================================
   游戏子站注册表 · game.netcn.org
   —— 44 款经典街机 / 逻辑 / 空间 / 动作 / 棋类 / 策略 / 球类
   —— path 相对本子站根目录（game/）
   ============================================================ */

window.GAME_CATEGORIES = ['经典街机', '逻辑谜题', '空间解谜', '动作反应', '棋类对弈', '策略对战', '球类竞技'];

/* 每日一题中心：日种子确定性生成 + 解完调用 Arcade.daily.markSolved */
window.DAILY_IDS = ['sudoku', 'slitherlink', 'hashi', 'llk', 'sectorsiege', 'sheep'];

window.GAMES = [
  /* ---------- 经典街机 ---------- */
  {
    id: 'snake', title: '贪吃蛇', category: '经典街机',
    desc: '吃掉食物越变越长，小心别撞墙也别咬到自己！',
    icon: '🐍', path: 'games/snake/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'g2048', title: '2048', category: '经典街机',
    desc: '滑动合并相同数字，冲击 2048 神话！',
    icon: '🔢', path: 'games/g2048/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'blocks', title: '四连方块', category: '经典街机',
    desc: '七种方块轮流落下，填满一整行就消除，越往后掉得越快。',
    icon: '🧱', path: 'games/blocks/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'match3', title: '果冻三连', category: '经典街机',
    desc: '交换相邻图案凑出三连，连锁消除一次比一次高分。',
    icon: '🍬', path: 'games/match3/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'tank', title: '铁壁防线', category: '经典街机',
    desc: '敌军坦克进攻基地，驾驶守卫坦克清剿多波次敌军，道具系统 + 三难度。',
    icon: '🎖️', path: 'games/tank/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '10min',
    },
  {
    id: 'ballpop', title: '弹珠消消', category: '经典街机',
    desc: '彩球链沿蛇形路径前进，发射同色球三连消除，连锁消消 + 倒退/爆炸球。',
    icon: '🔮', path: 'games/ballpop/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'asteroidf', title: '小行星', category: '经典街机',
    desc: '操控飞船转向射击，把大块小行星打成碎片，别被撞上。',
    icon: '☄️', path: 'games/asteroidf/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'pixeldino', title: '荒原奔跑', category: '经典街机',
    desc: '一键跳跃躲开仙人掌和飞鸟，跑得越远分数越高。',
    icon: '🦖', path: 'games/pixeldino/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'fruitmerge', title: '果园合并', category: '经典街机',
    desc: '从上方投下水果，相同的两颗碰到就合成更大的一颗。',
    icon: '🍉', path: 'games/fruitmerge/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  /* ---------- 动作反应 ---------- */
  {
    id: 'pixelbird', title: '像素穿云', category: '动作反应',
    desc: '点一下升一点，在管道缝隙里保持节奏，撞到就重来。',
    icon: '🐤', path: 'games/pixelbird/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '1min',
    },
  {
    id: 'catch', title: '接物大作战', category: '动作反应',
    desc: '左右移动篮子接住掉落的好物，炸弹和坏货要躲开。',
    icon: '🧺', path: 'games/catch/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '1min',
    },
  {
    id: 'bullethell', title: '弹幕射击', category: '动作反应',
    desc: '2px 判定点贴弹擦分：环形/螺旋/扇形弹幕 + 多阶段 Boss，三难度递进。',
    icon: '💥', path: 'games/bullethell/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'hard', time: '1min',
    },
  {
    id: 'platformer', title: '平台跳跃', category: '动作反应',
    desc: '跳上平台收金币、避开尖刺，一路冲到关卡终点。',
    icon: '🦘', path: 'games/platformer/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'spaceshooter', title: '太空射击', category: '动作反应',
    desc: '左右闪避加射击，清掉成波的外星战机，别让它们压到底线。',
    icon: '🚀', path: 'games/spaceshooter/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'rhythm', title: '节拍脉冲', category: '动作反应',
    desc: '跟着节拍在判定点点击，连续命中把连击倍数叠上去。',
    icon: '🎵', path: 'games/rhythm/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'railshooter', title: '轨道射击', category: '动作反应',
    desc: '90 秒内瞄准移动靶，命中越准、连击越多分数越高。',
    icon: '🎯', path: 'games/railshooter/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '1min',
    },
  {
    id: 'dungeon', title: '地牢探险', category: '动作反应',
    desc: 'roguelike 回合制地牢，带 5 层随机生成地宫探索、拾取装备与最终 Boss 战。',
    icon: '👹', path: 'games/dungeon/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'hard', time: '10min',
    },
  /* ---------- 逻辑谜题 ---------- */
  {
    id: 'minesweeper', title: '扫雷', category: '逻辑谜题',
    desc: '按数字推断地雷位置，插旗标雷、点开安全格，全清即胜。',
    icon: '💣', path: 'games/minesweeper/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'shikaku', title: '方形分割', category: '逻辑谜题',
    desc: '把网格切成若干矩形，每块的格数正好等于块内数字。',
    icon: '▦', path: 'games/shikaku/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'fillomino', title: '拼图填数', category: '逻辑谜题',
    desc: '给空格填数，让相同数字连成一块，块大小恰好等于该数。',
    icon: '🧩', path: 'games/fillomino/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'game24', title: '24点', category: '逻辑谜题',
    desc: '四张牌用加减乘除和括号凑出 24，越快越好。',
    icon: '🧮', path: 'games/game24/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'llk', title: '图案连线', category: '逻辑谜题',
    desc: '两段三折线内配对消除，三关递进 + 每日一题。',
    icon: '🔗', path: 'games/llk/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'sheep', title: '牧场叠叠乐', category: '逻辑谜题',
    desc: '多层叠牌 + 7 格卡槽三消 + 三道具，第一关教学 / 第二关地狱。',
    icon: '🐑', path: 'games/sheep/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'sudoku', title: '数独', category: '逻辑谜题',
    desc: '九宫格逻辑推理，把每行每列每宫填满 1-9。',
    icon: '🧠', path: 'games/sudoku/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'nonogram', title: '数织', category: '逻辑谜题',
    desc: '按每行每列的数字线索涂格，慢慢显出藏着的图案。',
    icon: '🟦', path: 'games/nonogram/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'slitherlink', title: '数回', category: '逻辑谜题',
    desc: '经典逻辑谜题：连线成环，数字=周围线数，程序化生成唯一解。',
    icon: '⭕', path: 'games/slitherlink/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'hashi', title: '岛屿连线', category: '逻辑谜题',
    desc: '经典逻辑谜题：架桥连通所有岛屿，每岛桥数=岛数字，唯一解生成。',
    icon: '🌉', path: 'games/hashi/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  /* ---------- 空间解谜 ---------- */
  {
    id: 'circuit', title: '电路连接', category: '空间解谜',
    desc: '旋转每段线路接通电路，把电流从电源一路送到灯泡。',
    icon: '⚡', path: 'games/circuit/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'curling', title: '冰壶', category: '空间解谜',
    desc: '物理瞄准策略对抗 AI：摩擦滑行/撞击/刷冰，8 局中心圈得分。',
    icon: '🥌', path: 'games/curling/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'sokoban', title: '推箱子', category: '空间解谜',
    desc: '把箱子推到目标点，一旦卡进墙角就只能重来。',
    icon: '📦', path: 'games/sokoban/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'maze', title: '迷宫', category: '空间解谜',
    desc: '在随机生成的迷宫里找路，走到出口才算通关。',
    icon: '🌀', path: 'games/maze/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'pipe', title: '管道连接', category: '空间解谜',
    desc: '旋转管道让水流从入口通到出口，用的步数越少越好。',
    icon: '🔧', path: 'games/pipe/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'roperescue', title: '切绳救星', category: '空间解谜',
    desc: '按顺序割断绳子，让糖果摆进小怪物的嘴里。',
    icon: '🍬', path: 'games/roperescue/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'easy', time: '5min',
    },
  {
    id: 'bridge', title: '桥梁搭建', category: '空间解谜',
    desc: '用有限的木板搭出能承重的桥，让小球稳稳滚到对岸。',
    icon: '🌉', path: 'games/bridge/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'easy', time: '5min',
    },
  /* ---------- 棋类对弈 ---------- */
  {
    id: 'chess', title: '国际象棋', category: '棋类对弈',
    desc: '完整走法规则，三档 AI 挑战你的棋力。',
    icon: '♞', path: 'games/chess/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'hard', time: '10min',
    },
  {
    id: 'checkers', title: '跳棋', category: '棋类对弈',
    desc: '斜向走子、跳吃升王，把对手的棋子全部吃光。',
    icon: '🔴', path: 'games/checkers/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'gomoku', title: '五子棋', category: '棋类对弈',
    desc: '黑白轮流落子，先连成五子者胜，支持双人同屏。',
    icon: '⚫', path: 'games/gomoku/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'reversi', title: '黑白棋', category: '棋类对弈',
    desc: '翻转棋盘攻城略地，可与电脑 AI 切磋。',
    icon: '⚪', path: 'games/reversi/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'fourline', title: '四子棋', category: '棋类对弈',
    desc: '从底部投子，抢先横竖斜连成四子，AI 会攻也会守。',
    icon: '🔴', path: 'games/fourline/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '5min',
    },
  /* ---------- 策略对战 ---------- */
  {
    id: 'sectorsiege', title: '灵脉争锋', category: '策略对战',
    desc: '重点推荐 · 自然地形占领策略：选仙子或修士派弟子攻城略地，144 据点全域九区闯关，山河阻隔、多宗门会战。',
    icon: '⚡', path: 'games/sectorsiege/index.html',
    mobile: 'ok', bestMode: 'min',
    lvl: 'mid', time: '10min',
    },
  {
    id: 'towerdefense', title: '塔防', category: '策略对战',
    desc: '沿路造电塔与冰塔，升级火力守住 20 波进攻。',
    icon: '🗼', path: 'games/towerdefense/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'hard', time: '10min',
    },
  {
    id: 'tactics', title: '战棋对决', category: '策略对战',
    desc: '回合制战棋：兵种克制 + 移动/攻击范围，三关递进挑战 AI 军团。',
    icon: '♟️', path: 'games/tactics/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'hard', time: '10min',
    },
  /* ---------- 球类竞技 ---------- */
  {
    id: 'bowling', title: '保龄球', category: '球类竞技',
    desc: '10 帧标准计分（Strike/Spare/追加投），角度/力度/旋转物理投球。',
    icon: '🎳', path: 'games/bowling/index.html',
    mobile: 'ok', bestMode: 'max',
    lvl: 'mid', time: '5min',
    },
  {
    id: 'billiards', title: '台球', category: '球类竞技',
    desc: '像拉弹弓一样拖白球定角度和力度，把台面清空。',
    icon: '🎱', path: 'games/billiards/index.html',
    mobile: 'pad', bestMode: 'max',
    lvl: 'mid', time: '5min',
    }

];
