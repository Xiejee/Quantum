/* =====================================================
   QuantumOS 原生软件 · 红牙通 v1.0.0
   模拟蓝牙的两设备文本通信。
   原理：网页无法直接访问真实蓝牙硬件，这里用浏览器
   BroadcastChannel（同源跨标签页）模拟「蓝牙发现/配对/聊天」。
   用法：在两个标签页同时打开 QuantumOS → 各自打开红牙通 →
   双方开启开关 → 扫描 → 配对 → 即可互相发消息。
   ===================================================== */

var CH = 'quantum-redtooth';
var ch = null;
var myId = '', myName = '';
var power = false;
var heartbeat = null, scanTimer = null;
var paired = null;       // { id, name }
var discovered = [];     // [{ id, name }]
var scanning = false;
var root = null;

function ensureId() {
    var id = localStorage.getItem('redtooth_id');
    if (!id) { id = 'rt-' + Math.random().toString(16).slice(2, 10); localStorage.setItem('redtooth_id', id); }
    return id;
}
function ensureName() {
    var n = localStorage.getItem('redtooth_name');
    if (!n) { n = 'RedTooth-' + Math.floor(1000 + Math.random() * 9000); localStorage.setItem('redtooth_name', n); }
    return n;
}
function getChannel() {
    if (ch) return ch;
    if (typeof BroadcastChannel !== 'undefined') {
        ch = new BroadcastChannel(CH);
        ch.onmessage = onMsg;
    }
    return ch;
}
function send(o) {
    var c = getChannel();
    if (c) { try { c.postMessage(o); } catch (e) {} }
}

function startHeartbeat() {
    stopHeartbeat();
    heartbeat = setInterval(function () { send({ type: 'hello', id: myId, name: myName }); }, 2000);
}
function stopHeartbeat() {
    if (heartbeat) { clearInterval(heartbeat); heartbeat = null; }
}

function onMsg(e) {
    var m = e.data || {};
    if (!m || !m.id || m.id === myId) return;
    if (m.type === 'hello' && scanning) {
        if (!discovered.some(function (d) { return d.id === m.id; })) {
            discovered.push({ id: m.id, name: m.name });
            render();
        }
    } else if (m.type === 'pair' && m.toId === myId) {
        QuantumOS.ModalSystem.confirm('配对请求', '「' + m.name + '」请求与你配对，是否接受？', function () {
            paired = { id: m.id, name: m.name };
            send({ type: 'pair-accept', id: myId, name: myName, toId: m.id });
            render();
        });
    } else if (m.type === 'pair-accept' && m.toId === myId) {
        paired = { id: m.id, name: m.name };
        render();
    } else if (m.type === 'pair-deny' && m.toId === myId) {
        QuantumOS.ModalSystem.alert('配对失败', '对方拒绝了配对请求。');
    } else if (m.type === 'msg' && m.toId === myId && paired && m.id === paired.id) {
        appendMsg(m.text, 'in');
    }
}

function startScan() {
    if (!power || scanning) return;
    scanning = true;
    discovered = [];
    render();
    send({ type: 'hello', id: myId, name: myName });
    scanTimer = setTimeout(function () { scanning = false; render(); }, 3000);
}

function requestPair(id, name) {
    if (!power) return;
    send({ type: 'pair', id: myId, name: myName, toId: id });
    QuantumOS.ModalSystem.alert('已发送', '已向「' + name + '」发送配对请求，等待对方确认。');
}

function sendText() {
    if (!paired || !root) return;
    var input = root.querySelector('#rt-input');
    var text = (input.value || '').trim();
    if (!text) return;
    send({ type: 'msg', id: myId, name: myName, toId: paired.id, text: text });
    appendMsg(text, 'out');
    input.value = '';
}

function appendMsg(text, who) {
    if (!root) return;
    var list = root.querySelector('#rt-msgs');
    if (!list) return;
    var b = document.createElement('div');
    b.className = 'rt-msg ' + (who === 'out' ? 'out' : 'in');
    b.textContent = text;
    list.appendChild(b);
    list.scrollTop = list.scrollHeight;
}

function disconnect() {
    paired = null;
    render();
}

function togglePower() {
    power = !power;
    if (power) { startHeartbeat(); }
    else { stopHeartbeat(); paired = null; discovered = []; scanning = false; }
    render();
}

function render() {
    if (!root) return;
    myId = ensureId();
    myName = ensureName();
    var html = '';

    html += '<div class="rt-head">'
        + '<div><div class="rt-title">红牙通</div><div class="rt-sub">' + (power ? (myName + ' · 可被发现') : '蓝牙已关闭') + '</div></div>'
        + '<button class="rt-switch' + (power ? ' on' : '') + '" id="rt-power">' + (power ? '开' : '关') + '</button>'
        + '</div>';

    if (!power) {
        html += '<div class="rt-empty">点击右上角开关开启蓝牙<br>开启后即可搜索并连接附近设备</div>';
    } else if (paired) {
        html += '<div class="rt-chat">'
            + '<div class="rt-chat-head"><span>已连接：' + paired.name + '</span><button class="rt-link" id="rt-disconnect">断开</button></div>'
            + '<div class="rt-msgs" id="rt-msgs"></div>'
            + '<div class="rt-send"><input id="rt-input" placeholder="输入消息…" autocomplete="off"><button id="rt-send">发送</button></div>'
            + '</div>';
    } else {
        html += '<div class="rt-row"><button class="rt-btn" id="rt-scan">' + (scanning ? '正在扫描…' : '扫描附近设备') + '</button></div>';
        html += '<div class="rt-devices">';
        if (discovered.length === 0) {
            html += '<div class="rt-empty small">' + (scanning ? '正在搜索附近的红牙设备…' : '附近暂无设备，点击「扫描」查找') + '</div>';
        } else {
            discovered.forEach(function (d) {
                html += '<div class="rt-device"><span>' + d.name + '</span><button class="rt-btn small" data-id="' + d.id + '" data-name="' + d.name + '">配对</button></div>';
            });
        }
        html += '</div>';
        html += '<div class="rt-tip">提示：在另一个标签页打开 QuantumOS 并开启红牙通，即可互相发现、配对、聊天。</div>';
    }

    root.innerHTML = html;

    var pw = root.querySelector('#rt-power');
    if (pw) pw.onclick = togglePower;
    var sc = root.querySelector('#rt-scan');
    if (sc) sc.onclick = startScan;
    var dis = root.querySelector('#rt-disconnect');
    if (dis) dis.onclick = disconnect;
    var sendBtn = root.querySelector('#rt-send');
    if (sendBtn) sendBtn.onclick = sendText;
    var input = root.querySelector('#rt-input');
    if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') sendText(); });

    var pairBtns = root.querySelectorAll('.rt-device .rt-btn');
    for (var i = 0; i < pairBtns.length; i++) {
        (function (b) {
            b.onclick = function () { requestPair(b.getAttribute('data-id'), b.getAttribute('data-name')); };
        })(pairBtns[i]);
    }

    if (paired && input) input.focus();
}

QuantumOS.registerApp({
    id: 'redtooth',
    name: '红牙通',
    version: '1.0.0',
    bg: 'linear-gradient(135deg,#f43f5e,#be123c)',
    icon: '<svg viewBox="0 0 24 24"><path d="M16.5 11.5a3 3 0 10-3-3 3 3 0 003 3zm-9 1a3 3 0 103 3 3 3 0 00-3-3zm4.9-3.4l2.6 2.6-.7.7-2.6-2.6a4.9 4.9 0 01-4.2 0L4.9 12.4l-.7-.7 2.6-2.6a5 5 0 015.6 0z"/></svg>',
    render: function (c) {
        root = c;
        c.style.background = '#0f1012';
        c.innerHTML = '<style>'
            + '.rt-head{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid rgba(255,255,255,.08);}'
            + '.rt-title{font-size:20px;font-weight:700;color:#fff;}'
            + '.rt-sub{font-size:12px;color:rgba(255,255,255,.55);margin-top:3px;}'
            + '.rt-switch{border:none;border-radius:999px;padding:9px 20px;font-size:14px;font-weight:600;background:rgba(255,255,255,.12);color:#fff;cursor:pointer;}'
            + '.rt-switch.on{background:#f43f5e;}'
            + '.rt-empty{padding:60px 24px;text-align:center;font-size:14px;color:rgba(255,255,255,.5);line-height:1.7;}'
            + '.rt-empty.small{padding:30px 12px;}'
            + '.rt-row{padding:14px 18px;}'
            + '.rt-btn{width:100%;border:none;border-radius:14px;padding:13px;font-size:15px;font-weight:600;background:#f43f5e;color:#fff;cursor:pointer;}'
            + '.rt-btn.small{width:auto;padding:8px 16px;font-size:13px;}'
            + '.rt-devices{padding:0 18px;}'
            + '.rt-device{display:flex;align-items:center;justify-content:space-between;padding:14px;border-radius:14px;background:rgba(255,255,255,.06);margin-bottom:10px;}'
            + '.rt-device span{font-size:14px;font-weight:600;color:#fff;}'
            + '.rt-tip{padding:10px 22px 24px;font-size:12px;color:rgba(255,255,255,.4);line-height:1.6;}'
            + '.rt-chat{display:flex;flex-direction:column;height:calc(100% - 72px);}'
            + '.rt-chat-head{display:flex;align-items:center;justify-content:space-between;padding:12px 18px;font-size:13px;color:rgba(255,255,255,.7);border-bottom:1px solid rgba(255,255,255,.08);}'
            + '.rt-link{border:none;background:transparent;color:#f43f5e;font-size:13px;font-weight:600;cursor:pointer;}'
            + '.rt-msgs{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;}'
            + '.rt-msg{max-width:76%;padding:10px 14px;border-radius:16px;font-size:14px;line-height:1.5;color:#fff;word-break:break-word;}'
            + '.rt-msg.in{align-self:flex-start;background:rgba(255,255,255,.12);border-bottom-left-radius:4px;}'
            + '.rt-msg.out{align-self:flex-end;background:#f43f5e;border-bottom-right-radius:4px;}'
            + '.rt-send{display:flex;gap:10px;padding:12px 16px;border-top:1px solid rgba(255,255,255,.08);}'
            + '.rt-send input{flex:1;border:none;border-radius:12px;padding:12px 14px;font-size:14px;background:rgba(255,255,255,.1);color:#fff;outline:none;}'
            + '.rt-send button{border:none;border-radius:12px;padding:12px 18px;font-size:14px;font-weight:600;background:#f43f5e;color:#fff;cursor:pointer;}'
            + '</style>';
        render();
    },
    onInit: function () {
        if (power) startHeartbeat();
        render();
    },
    onClose: function () {
        stopHeartbeat();
    }
});
