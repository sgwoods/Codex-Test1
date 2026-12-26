#!/usr/bin/env node
// Legacy entrypoint now obeys the shared localhost agreement, without reclaiming ports.
require('./local-server').main(process.argv.slice(2)).catch(e => {
  console.error(e.message); process.exitCode = 1;
});
