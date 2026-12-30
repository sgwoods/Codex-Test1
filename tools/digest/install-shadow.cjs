const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const home = require('node:os').homedir();
const root = path.join(home,'Library/Application Support/Aurora/Digest');
const agents = path.join(home,'Library/LaunchAgents');
const label = 'com.platinumarcade.aurora.digest';
const plist = path.join(agents,label+'.plist');
const domain = 'gui/'+process.getuid();
if (process.platform !== 'darwin' || /[<>&]/.test(home+process.execPath)) throw Error('Unsupported Mac path or platform');
process.umask(0o077);
fs.mkdirSync(root,{recursive:true});
fs.mkdirSync(agents,{recursive:true});
if (fs.existsSync(plist)) throw Error('Already installed; unload and move old plist before updating');
for (const file of ['review.cjs','shadow.cjs']) fs.copyFileSync(path.join(__dirname,file),path.join(root,file));
fs.writeFileSync(plist,`<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>Label</key><string>${label}</string>
<key>ProgramArguments</key><array><string>${process.execPath}</string><string>${root}/shadow.cjs</string></array>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string></dict>
<key>RunAtLoad</key><true/>
<key>StartInterval</key><integer>900</integer>
<key>ExitTimeOut</key><integer>30</integer>
<key>StandardOutPath</key><string>${root}/runs.log</string>
<key>StandardErrorPath</key><string>${root}/errors.log</string>
</dict></plist>`,{flag:'wx'});
execFileSync('plutil',['-lint',plist]);
execFileSync('launchctl',['bootstrap',domain,plist]);
