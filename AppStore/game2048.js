/* =====================================================
   QuantumOS 原生软件 · 2048 v1.0.0
   经典数字合成游戏：方向键 / WASD / 滑动 控制。
   相同数字相撞会合并，凑出 2048 即胜利。
   ===================================================== */

var SIZE = 4, CELL = 74, GAP = 10, PAD = 12;
var W = PAD * 2 + SIZE * CELL + (SIZE - 1) * GAP;   // 350
var H = W;

var canvas = null, ctx = null;
var grid = [], score = 0, best = 0;
var won = false, over = false;
var pops = [];          // 新生成方块的弹出动画 [{r,c,t}]
var animId = null;
var active = false;
var root = null;
var scoreEl, bestEl, overlay, ovTitle, ovScore, ovContinue;

function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
}

function tileColor(v) {
    switch (v) {
        case 2: return '#eee4da';
        case 4: return '#ede0c8';
        case 8: return '#f2b179';
        case 16: return '#f59563';
        case 32: return '#f67c5f';
        case 64: return '#f65e3b';
        case 128: return '#edcf72';
        case 256: return '#edcc61';
        case 512: return '#edc850';
        case 1024: return '#edc53f';
        case 2048: return '#edc22e';
        default: return '#3c3a32';
    }
}
function tileText(v) { return v <= 4 ? '#776e65' : '#f9f6f2'; }

function reset() {
    grid = [];
    for (var r = 0; r < SIZE; r++) { grid.push([0, 0, 0, 0]); }
    score = 0;
    won = false;
    over = false;
    pops = [];
    spawn();
    spawn();
    updateScore();
    hideOverlay();
    draw();
}

function spawn() {
    var empties = [];
    for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) if (grid[r][c] === 0) empties.push({ r: r, c: c });
    if (empties.length === 0) return;
    var p = empties[Math.floor(Math.random() * empties.length)];
    grid[p.r][p.c] = Math.random() < 0.9 ? 2 : 4;
    pops.push({ r: p.r, c: p.c, t: Date.now() });
}

function slideLine(line) {
    var arr = [];
    for (var i = 0; i < line.length; i++) if (line[i] !== 0) arr.push(line[i]);
    var out = [], gained = 0;
    for (var i = 0; i < arr.length; i++) {
        if (i + 1 < arr.length && arr[i] === arr[i + 1]) {
            var v = arr[i] * 2;
            out.push(v);
            gained += v;
            i++;
        } else {
            out.push(arr[i]);
        }
    }
    while (out.length < SIZE) out.push(0);
    return { line: out, gained: gained };
}

function getLine(dx, dy, idx) {
    var line = [];
    for (var k = 0; k < SIZE; k++) {
        if (dx === 0) line.push(grid[k][idx]);   // 纵向：列 idx
        else line.push(grid[idx][k]);            // 横向：行 idx
    }
    if (dx === 1 || dy === 1) line = line.reverse();
    return line;
}
function setLine(dx, dy, idx, line) {
    if (dx === 1 || dy === 1) line = line.slice().reverse();
    for (var k = 0; k < SIZE; k++) {
        if (dx === 0) grid[k][idx] = line[k];
        else grid[idx][k] = line[k];
    }
}

function hasTile(v) {
    for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) if (grid[r][c] === v) return true;
    return false;
}
function canMove() {
    for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) return true;
        if (c + 1 < SIZE && grid[r][c] === grid[r][c + 1]) return true;
        if (r + 1 < SIZE && grid[r][c] === grid[r + 1][c]) return true;
    }
    return false;
}

function doMove(dx, dy) {
    if (over) return;
    var moved = false, gained = 0;
    for (var idx = 0; idx < SIZE; idx++) {
        var before = getLine(dx, dy, idx).join(',');
        var res = slideLine(getLine(dx, dy, idx));
        setLine(dx, dy, idx, res.line);
        if (before !== res.line.join(',')) moved = true;
        gained += res.gained;
    }
    if (!moved) return;
    score += gained;
    if (score > best) { best = score; try { localStorage.setItem('2048best', String(best)); } catch (e) {} }
    updateScore();
    spawn();
    draw();
    if (!won && hasTile(2048)) { won = true; showOverlay('win'); }
    else if (!canMove()) { over = true; showOverlay('over'); }
}

function updateScore() {
    if (scoreEl) scoreEl.textContent = String(score);
    if (bestEl) bestEl.textContent = String(best);
}

function showOverlay(type) {
    if (!overlay) return;
    ovTitle.textContent = type === 'win' ? '你赢了！' : '游戏结束';
    ovScore.textContent = '得分 ' + score;
    if (ovContinue) ovContinue.style.display = type === 'win' ? '' : 'none';
    overlay.classList.add('show');
}
function hideOverlay() {
    if (overlay) overlay.classList.remove('show');
}

function draw() {
    if (!ctx) return;
    var now = Date.now();
    for (var i = pops.length - 1; i >= 0; i--) if (now - pops[i].t > 200) pops.splice(i, 1);

    roundRect(ctx, 0, 0, W, H, 14);
    ctx.fillStyle = '#bbada0';
    ctx.fill();

    for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) {
        var x = PAD + c * (CELL + GAP), y = PAD + r * (CELL + GAP);
        roundRect(ctx, x, y, CELL, CELL, 8);
        ctx.fillStyle = '#cdc1b4';
        ctx.fill();
    }

    for (var r2 = 0; r2 < SIZE; r2++) for (var c2 = 0; c2 < SIZE; c2++) {
        var v = grid[r2][c2];
        if (v === 0) continue;
        var x = PAD + c2 * (CELL + GAP), y = PAD + r2 * (CELL + GAP);
        var scale = 1;
        for (var p = 0; p < pops.length; p++) {
            if (pops[p].r === r2 && pops[p].c === c2) {
                var e = (now - pops[p].t) / 180;
                scale = 0.6 + 0.4 * Math.min(1, e);
            }
        }
        var w = CELL * scale, h = CELL * scale;
        var cx = x + CELL / 2, cy = y + CELL / 2;
        roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 8);
        ctx.fillStyle = tileColor(v);
        ctx.fill();
        ctx.fillStyle = tileText(v);
        ctx.font = 'bold ' + (v < 100 ? 34 : v < 1000 ? 28 : 22) + 'px -apple-system, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(v), cx, cy + 1);
    }
}

function loop() {
    draw();
    animId = requestAnimationFrame(loop);
}

function keyHandler(e) {
    if (!active) return;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); doMove(0, -1); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); doMove(0, 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); doMove(-1, 0); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); doMove(1, 0); }
}

QuantumOS.registerApp({
    id: 'game2048',
    name: '2048',
    version: '1.0.0',
    bg: 'linear-gradient(135deg,#f6b93b,#e58e26)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16v16H4z"/></svg>',
    render: function (c) {
        root = c;
        c.style.background = '#faf8ef';
        c.innerHTML = ''
            + '<style>'
            + '.t2048-wrap{display:flex;flex-direction:column;align-items:center;height:100%;padding:20px 16px;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;overflow:auto;}'
            + '.t2048-head{display:flex;align-items:center;justify-content:space-between;width:100%;max-width:350px;margin-bottom:14px;}'
            + '.t2048-title{font-size:34px;font-weight:800;color:#776e65;}'
            + '.t2048-scores{display:flex;gap:8px;}'
            + '.t2048-box{min-width:64px;text-align:center;background:#bbada0;border-radius:8px;padding:6px 10px;}'
            + '.t2048-box .k{font-size:11px;font-weight:700;color:#eee4da;text-transform:uppercase;}'
            + '.t2048-box .v{font-size:18px;font-weight:800;color:#fff;}'
            + '.t2048-board{position:relative;}'
            + '.t2048-overlay{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(238,228,218,.73);border-radius:14px;}'
            + '.t2048-overlay.show{display:flex;}'
            + '.t2048-overlay b{font-size:26px;font-weight:800;color:#776e65;}'
            + '.t2048-overlay span{font-size:14px;color:#776e65;}'
            + '.t2048-btns{display:flex;gap:10px;margin-top:4px;}'
            + '.t2048-btn{border:none;border-radius:10px;padding:10px 22px;font-size:14px;font-weight:700;cursor:pointer;background:#8f7a66;color:#f9f6f2;}'
            + '.t2048-btn.primary{background:#edc22e;color:#fff;}'
            + '.t2048-tip{margin-top:14px;font-size:12px;color:#8e8e93;}'
            + '</style>'
            + '<div class="t2048-wrap">'
                + '<div class="t2048-head">'
                    + '<span class="t2048-title">2048</span>'
                    + '<div class="t2048-scores">'
                        + '<div class="t2048-box"><div class="k">得分</div><div class="v" id="t2048-score">0</div></div>'
                        + '<div class="t2048-box"><div class="k">最高</div><div class="v" id="t2048-best">0</div></div>'
                    + '</div>'
                + '</div>'
                + '<div class="t2048-board">'
                    + '<canvas id="t2048-canvas" width="350" height="350" style="touch-action:none;display:block;border-radius:14px;"></canvas>'
                    + '<div class="t2048-overlay" id="t2048-overlay">'
                        + '<b id="t2048-ov-title">游戏结束</b>'
                        + '<span id="t2048-ov-score">得分 0</span>'
                        + '<div class="t2048-btns">'
                            + '<button class="t2048-btn primary" id="t2048-ov-continue">继续</button>'
                            + '<button class="t2048-btn" id="t2048-ov-restart">新游戏</button>'
                        + '</div>'
                    + '</div>'
                + '</div>'
                + '<div class="t2048-tip">方向键 / WASD / 滑动 · 相同数字相撞合并</div>'
            + '</div>';

        canvas = c.querySelector('#t2048-canvas');
        ctx = canvas.getContext('2d');
        scoreEl = c.querySelector('#t2048-score');
        bestEl = c.querySelector('#t2048-best');
        overlay = c.querySelector('#t2048-overlay');
        ovTitle = c.querySelector('#t2048-ov-title');
        ovScore = c.querySelector('#t2048-ov-score');
        ovContinue = c.querySelector('#t2048-ov-continue');

        best = 0;
        try { best = parseInt(localStorage.getItem('2048best') || '0', 10) || 0; } catch (e) {}

        c.querySelector('#t2048-ov-restart').onclick = function () { reset(); };
        c.querySelector('#t2048-ov-continue').onclick = function () { hideOverlay(); };

        document.addEventListener('keydown', keyHandler);

        var tx = 0, ty = 0;
        canvas.addEventListener('touchstart', function (e) {
            tx = e.touches[0].clientX; ty = e.touches[0].clientY;
        }, { passive: true });
        canvas.addEventListener('touchmove', function (e) {
            var dx = e.touches[0].clientX - tx;
            var dy = e.touches[0].clientY - ty;
            if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
            if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 1 : -1, 0);
            else doMove(0, dy > 0 ? 1 : -1);
            tx = e.touches[0].clientX; ty = e.touches[0].clientY;
        }, { passive: true });

        reset();
    },
    onInit: function () {
        active = true;
        if (animId) cancelAnimationFrame(animId);
        loop();
    },
    onClose: function () {
        active = false;
        if (animId) { cancelAnimationFrame(animId); animId = null; }
    }
});
