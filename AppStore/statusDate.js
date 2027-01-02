/* =====================================================
   QuantumOS 插件（模块）· 状态栏日期 v1.0.0
   在状态栏时间右侧显示「X月X日 周X」，随日期自动更新。
   安装后到「设置 → 开发者模式 → 模块管理」里启用/禁用。
   ===================================================== */

var dateEl = null;
var timer = null;

function fmtDate() {
    var d = new Date();
    var week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + week;
}

QuantumOS.registerPlugin({
    id: 'statusDate',
    name: '状态栏日期',
    version: '1.0.0',
    hooks: {
        onEnable: function () {
            if (dateEl) return;
            var host = document.querySelector('.status-right') || document.getElementById('status-bar');
            if (!host) return;
            dateEl = document.createElement('span');
            dateEl.id = 'mod-status-date';
            dateEl.textContent = fmtDate();
            dateEl.style.cssText = 'margin-left:8px;font-size:12px;font-weight:600;opacity:.85;white-space:nowrap;';
            host.appendChild(dateEl);
            timer = setInterval(function () { if (dateEl) dateEl.textContent = fmtDate(); }, 30000);
        },
        onDisable: function () {
            if (timer) { clearInterval(timer); timer = null; }
            if (dateEl) { dateEl.remove(); dateEl = null; }
        }
    }
});
