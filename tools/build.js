// Packs the whole program into one HTML file that works by double click: dist/QuadcopterSimulator.html
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
let h = read('index.html').replace(/<link rel="stylesheet" href="(css\/[^"]+)">/g, (m, f) => '<style>\n' + read(f) + '</style>')
  .replace(/<script src="([^":]+)"><\/script>/g, (m, f) => '<script>\n' + read(f).replace(/<\/script/g, '<\\/script') + '\n</script>');
fs.mkdirSync(path.join(root, 'dist'), {recursive: true}); fs.writeFileSync(path.join(root, 'dist/QuadcopterSimulator.html'), h);
console.log('dist/QuadcopterSimulator.html', (h.length/1024 | 0) + ' KB');
