const fs = require('fs');
const sizes = [[320, 568], [568, 320], [844, 390], [1024, 768], [1440, 900]];
for (const [w, h] of sizes) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden;background:#fff}iframe{border:0;display:block}</style></head><body><iframe id="f" src="/" style="width:${w}px;height:${h}px"></iframe></body></html>`;
  fs.writeFileSync(`.tmp-menu-baseline/h-${w}x${h}.html`, html);
}
console.log('harness written: ' + sizes.length);
