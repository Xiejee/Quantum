QuantumOS.registerApp({
  id: 'note',            // 只能字母/数字/下划线/连字符
  name: '便签',
  version: '1.0.0',
  bg: 'linear-gradient(135deg,#f6d365,#fda085)',
  icon: '<b>便</b>',      // 任意 HTML/SVG
  render(c) { c.innerHTML = '<div style="padding:60px 20px">便签内容</div>'; },
  onInit() { console.log('打开'); },
  onClose() { console.log('关闭'); }
});