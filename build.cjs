const fs = require('node:fs');
process.chdir(__dirname);
const read = (name) => fs.readFileSync('src/' + name, 'utf8');
const src = ['base.js', 'engine.js', 'view.js', 'shell.js'].map(read).join('\n;\n');
new Function(src);
const html = read('template.html')
  .replace('__TITLE__', () => require('./package.json').description)
  .replace('__STYLE__', () => read('common.css') + read('style.css'))
  .replace('__JS__', () => src);
fs.writeFileSync('index.html', html);
