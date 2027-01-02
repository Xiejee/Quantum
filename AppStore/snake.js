/* =====================================================
   QuantumOS 原生软件 · 贪吃蛇 v1.0.0
   安装后会在桌面生成「贪吃蛇」图标，打开即可游玩。
   支持：方向键 / WASD / 滑动 / 屏幕按钮 控制。
   ===================================================== */

var COLS = 20, ROWS = 20, CELL = 18;          // 棋盘 20×20，每格 18px
var canvas = null, ctx = null;
var scoreEl = null, overlay = null, finalEl = null;
var snake = [], dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
var food = { x: 5, y: 5 }, score = 0;
var timer = null, running = false, active = false;

function reset() {
    snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    if (scoreEl) scoreEl.textContent = '0';
    spawnFood();
}

function spawnFood() {
    while (true) {
        var fx = Math.floor(Math.random() * COLS);
        var fy = Math.floor(Math.random() * ROWS);
        var hit = false;
        for (var i = 0; i < snake.length; i++) {
            if (snake[i].x === fx && snake[i].y === fy) { hit = true; break; }
        }
        if (!hit) { food = { x: fx, y: fy }; break; }
    }
}

function setDir(x, y) {
    // 禁止 180° 掉头
    if (x === -dir.x && y === -dir.y) return;
    nextDir = { x: x, y: y };
}

function step() {
    dir = nextDir;
    var head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS) { gameOver(); return; }
    for (var i = 0; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) { gameOver(); return; }
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
        score++;
        if (scoreEl) scoreEl.textContent = String(score);
        spawnFood();
    } else {
        snake.pop();
    }
    draw();
}

function draw() {
    if (!ctx) return;
    ctx.fillStyle = '#141417';
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
    // 棋盘格
    ctx.fillStyle = '#1d1d22';
    for (var i = 0; i < COLS; i++) {
        for (var j = 0; j < ROWS; j++) {
            if ((i + j) % 2 === 0) ctx.fillRect(i * CELL, j * CELL, CELL, CELL);
        }
    }
    // 食物
    ctx.fillStyle = '#ff453a';
    ctx.beginPath();
    ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    // 蛇身（蛇头更亮）
    for (var k = 0; k < snake.length; k++) {
        ctx.fillStyle = k === 0 ? '#34d058' : '#2fb850';
        var p = 1;
        ctx.fillRect(snake[k].x * CELL + p, snake[k].y * CELL + p, CELL - p * 2, CELL - p * 2);
    }
    // 眼睛
    if (snake.length) {
        var h = snake[0];
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(h.x * CELL + CELL / 2 - 3, h.y * CELL + CELL / 2 - 3, 2, 0, Math.PI * 2);
        ctx.arc(h.x * CELL + CELL / 2 + 3, h.y * CELL + CELL / 2 - 3, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function gameOver() {
    stopLoop();
    if (finalEl) finalEl.textContent = String(score);
    if (overlay) overlay.classList.add('show');
}

function startLoop() {
    if (running) return;
    running = true;
    timer = setInterval(step, 140);
}

function stopLoop() {
    running = false;
    if (timer) { clearInterval(timer); timer = null; }
}

function keyHandler(e) {
    if (!active) return;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') setDir(0, -1);
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') setDir(0, 1);
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') setDir(-1, 0);
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') setDir(1, 0);
}

QuantumOS.registerApp({
    id: 'snake',
    name: '贪吃蛇',
    version: '1.0.0',
    bg: 'linear-gradient(135deg,#34c759,#15803d)',
    icon: '<svg viewBox="0 0 24 24"><path d="M21.58 16.09l-1.09-7.66A3.996 3.996 0 0016.53 5H7.47C5.48 5 3.79 6.46 3.51 8.43l-1.09 7.66C2.2 17.63 3.39 19 4.94 19c.68 0 1.32-.27 1.8-.75L9 16h6l2.25 2.25c.48.48 1.13.75 1.8.75 1.56 0 2.75-1.37 2.53-2.91zM11 11H9v2H8v-2H6v-1h2V8h1v2h2v1zm4-1c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm2 3c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/></svg>',
    render: function (c) {
        c.style.background = '#f2f2f7';
        c.innerHTML = ''
            + '<style>'
            + '.snake-wrap{display:flex;flex-direction:column;align-items:center;height:100%;padding:18px;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;}'
            + '.snake-head{display:flex;align-items:center;justify-content:space-between;width:100%;max-width:360px;margin-bottom:12px;}'
            + '.snake-title{font-size:22px;font-weight:700;color:#1c1c1e;}'
            + '.snake-score{font-size:15px;font-weight:600;color:#3a3a3c;}'
            + '.snake-board{position:relative;background:#141417;border-radius:18px;padding:6px;box-shadow:0 10px 30px rgba(0,0,0,.22);}'
            + '.snake-overlay{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(0,0,0,.62);border-radius:18px;color:#fff;}'
            + '.snake-overlay.show{display:flex;}'
            + '.snake-overlay b{font-size:20px;}'
            + '.snake-overlay span{font-size:14px;opacity:.85;}'
            + '.snake-btn{border:none;border-radius:999px;padding:10px 24px;font-size:15px;font-weight:600;background:#34c759;color:#fff;cursor:pointer;}'
            + '.snake-btn:active{transform:scale(.96);}'
            + '.snake-dpad{display:grid;grid-template-columns:repeat(3,58px);grid-template-rows:repeat(2,58px);gap:8px;margin-top:16px;}'
            + '.snake-dpad button{border:none;border-radius:16px;background:#e5e5ea;color:#1c1c1e;font-size:22px;cursor:pointer;}'
            + '.snake-dpad button:active{background:#d1d1d6;}'
            + '.snake-up{grid-column:2;grid-row:1;}'
            + '.snake-left{grid-column:1;grid-row:2;}'
            + '.snake-down{grid-column:2;grid-row:2;}'
            + '.snake-right{grid-column:3;grid-row:2;}'
            + '.snake-tip{margin-top:12px;font-size:12px;color:#8e8e93;}'
            + '</style>'
            + '<div class="snake-wrap">'
                + '<div class="snake-head"><span class="snake-title">贪吃蛇</span><span class="snake-score">得分 <b id="snake-score">0</b></span></div>'
                + '<div class="snake-board">'
                    + '<canvas id="snake-canvas" width="360" height="360"></canvas>'
                    + '<div class="snake-overlay" id="snake-overlay">'
                        + '<b>游戏结束</b>'
                        + '<span>得分 <span id="snake-final">0</span></span>'
                        + '<button class="snake-btn" id="snake-restart">重新开始</button>'
                    + '</div>'
                + '</div>'
                + '<div class="snake-dpad">'
                    + '<button class="snake-up" id="snake-up">▲</button>'
                    + '<button class="snake-left" id="snake-left">◀</button>'
                    + '<button class="snake-down" id="snake-down">▼</button>'
                    + '<button class="snake-right" id="snake-right">▶</button>'
                + '</div>'
                + '<div class="snake-tip">方向键 / WASD / 滑动 / 按钮控制</div>'
            + '</div>';

        canvas = c.querySelector('#snake-canvas');
        ctx = canvas.getContext('2d');
        scoreEl = c.querySelector('#snake-score');
        overlay = c.querySelector('#snake-overlay');
        finalEl = c.querySelector('#snake-final');

        c.querySelector('#snake-up').onclick = function () { setDir(0, -1); };
        c.querySelector('#snake-down').onclick = function () { setDir(0, 1); };
        c.querySelector('#snake-left').onclick = function () { setDir(-1, 0); };
        c.querySelector('#snake-right').onclick = function () { setDir(1, 0); };
        c.querySelector('#snake-restart').onclick = function () {
            overlay.classList.remove('show');
            reset();
            draw();
            startLoop();
        };

        document.addEventListener('keydown', keyHandler);

        // 滑动控制
        var board = c.querySelector('.snake-board');
        var tx = 0, ty = 0;
        board.addEventListener('touchstart', function (e) {
            tx = e.touches[0].clientX; ty = e.touches[0].clientY;
        }, { passive: true });
        board.addEventListener('touchmove', function (e) {
            var dx = e.touches[0].clientX - tx;
            var dy = e.touches[0].clientY - ty;
            if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
            if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
            else setDir(0, dy > 0 ? 1 : -1);
            tx = e.touches[0].clientX; ty = e.touches[0].clientY;
        }, { passive: true });

        reset();
        draw();
    },
    onInit: function () {
        active = true;
        reset();
        draw();
        startLoop();
    },
    onClose: function () {
        active = false;
        stopLoop();
    }
});
