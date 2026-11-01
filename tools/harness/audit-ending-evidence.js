'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {digest,inventory}=require('../testing/run-evidence');
const {resolveHarnessBrowser}=require('./browser-launch');
const [output,canonicalInput,python,baseline='3439042ec7716033ebd3ed9e4b95eb942e3083f9']=process.argv.slice(2);
assert(output&&canonicalInput&&python,'Usage: node tools/harness/audit-ending-evidence.js NEW_OUTPUT CANONICAL_AUDIO PYTHON [BASELINE]');
const out=path.resolve(output);assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
const report={baseline,runtime:[],canonicalAudio:[],dependencies:[],tests:[]};
for(const name of fs.readdirSync('src/js').filter(n=>n.endsWith('.js'))){
 const file='src/js/'+name,bytes=fs.readFileSync(file),baselineBytes=cp.execFileSync('git',['show',baseline+':'+file]);
 assert(bytes.equals(baselineBytes),file+' changed');report.runtime.push({file,sha256:digest(bytes)});
}
const canonical=path.resolve(canonicalInput);
const audio=fs.readdirSync(canonical).filter(n=>n.endsWith('.m4a')).sort();assert.equal(audio.length,24);
for(const name of audio){const bytes=fs.readFileSync(path.join(canonical,name));assert(bytes.equals(fs.readFileSync('dist/dev/assets/reference-audio/'+name)));report.canonicalAudio.push({source:path.join(canonical,name),sha256:digest(bytes)});}
for(const file of [process.execPath,resolveHarnessBrowser().path,require.resolve('playwright-core/package.json'),
 'package-lock.json','tools/testing/run-evidence.js','tools/harness/browser-check-util.js','tools/harness/browser-launch.js',
 'tools/harness/frozen-output.js','tools/harness/analyze-ending-audio.py','tools/harness/analyze-ending-audio.test.py',
 'tools/harness/measure-ending-timeline.test.js']){
 report.dependencies.push({file,sha256:digest(fs.readFileSync(file))});
}
for(const [command,args] of [[process.execPath,['--test','tools/harness/measure-ending-timeline.test.js']],
 [python,['tools/harness/analyze-ending-audio.test.py']]]){
 const result=cp.spawnSync(command,args,{encoding:'utf8'});report.tests.push({command,args,status:result.status,stdout:result.stdout,stderr:result.stderr});assert.equal(result.status,0);
}
report.buildInfo=JSON.parse(fs.readFileSync('dist/dev/build-info.json'));
report.methodInventory=inventory(path.resolve('tools/harness'));
fs.writeFileSync(path.join(out,'audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({runtimeUnchanged:report.runtime.length,audioMatched:audio.length,testCommands:report.tests.length}));
