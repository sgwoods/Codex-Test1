#!/usr/bin/env node
require('./local-server').main(['--stop', ...process.argv.slice(2)]).catch(e => {
  console.error(e.message); process.exitCode = 1;
});
