const fs = require('node:fs'),
  assert = require('node:assert/strict');
process.chdir(__dirname);
const read = (name) => fs.readFileSync('src/' + name, 'utf8');
const app = new Function(
  'assert',
  read('base.js') +
    '\n' +
    read('engine.js') +
    '\n' +
    read('view.js') +
    '\n' +
    read('check.js') +
    '\nreturn {demo,validate,display,benchmark}',
)(assert);
const input = process.argv[2];
if (input === '--check') {
  const results = app.benchmark();
  console.log(JSON.stringify(results, null, 2));
} else {
  const s = input ? JSON.parse(fs.readFileSync(input, 'utf8')) : app.demo;
  app.validate(s);
  const { rows, facts, report } = app.display(s);
  console.log(
    JSON.stringify(
      {
        app: require('./package.json').description.split(' ')[0],
        source: input ? 'Source to verify' : 'Synthetic',
        facts,
        rows,
        report,
      },
      null,
      2,
    ),
  );
}
