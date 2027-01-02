/* =====================================================
   QuantumOS 插件（模块）· 仿手写字体 v1.0.0
   把整个系统的字体切换为手写风格（楷体 / 行楷 / 手写体）。
   优先使用系统自带手写字体，无需联网。
   安装后到「设置 → 开发者模式 → 模块管理」里启用/禁用。
   ===================================================== */

QuantumOS.registerPlugin({
    id: 'handwriting',
    name: '仿手写字体',
    version: '1.0.0',
    hooks: {
        onEnable: function () {
            if (document.getElementById('mod-handwriting-style')) return;
            var style = document.createElement('style');
            style.id = 'mod-handwriting-style';
            style.textContent = '#device-frame, #device-frame * {'
                + 'font-family: "Kaiti SC", "STKaiti", "KaiTi", "DFKai-SB", "Xingkai SC", "STXingkai",'
                + ' "Segoe Script", "Bradley Hand", "Comic Sans MS", cursive, sans-serif !important;'
                + '}';
            document.head.appendChild(style);
        },
        onDisable: function () {
            var style = document.getElementById('mod-handwriting-style');
            if (style) style.remove();
        }
    }
});
