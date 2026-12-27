#!/usr/bin/env node
require('./local-server').main([...process.argv.slice(2),'--mode','lab']).catch(e=>{
  console.error(e.message);process.exitCode=1;
});
