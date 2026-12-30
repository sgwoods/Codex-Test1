#!/usr/bin/env node
const { launchHarnessBrowser } = require('./browser-launch');


function parseArgs(argv){
  const args = {};
  for(let i = 0; i < argv.length; i++){
    const token = argv[i];
    if(!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if(!next || next.startsWith('--')){
      args[key] = true;
    } else {
      args[key] = next;
      i++;
    }
  }
  return args;
}

function fail(message, payload){
  console.error(message);
  if(payload) console.error(JSON.stringify(payload, null, 2));
  process.exit(1);
}

function laneUrl(lane){
  if(lane === 'beta') return 'https://sgwoods.github.io/Aurora-Galactica/beta/';
  if(lane === 'production') return 'https://sgwoods.github.io/Aurora-Galactica/';
  throw new Error('Use --lane beta or --lane production.');
}

async function playerX(page){
  // Fixed 800x850 canvas: isolate the active fighter above the reserve icons.
  // Wait through spawn blinking and reject sparse stars or ambiguous clusters.
  const position = await page.waitForFunction(() => {
    const canvas = document.querySelector('#c');
    if(canvas.width !== 800 || canvas.height !== 850) return false;
    const pixels = canvas.getContext('2d').getImageData(200, 764, 400, 42).data;
    const hull = [], red = [];
    for(let i = 0; i < pixels.length; i += 4){
      const x = 200 + (i / 4) % 400;
      if(pixels[i] > 185 && pixels[i+1] > 185 && pixels[i+2] > 185) hull.push(x);
      if(pixels[i] > 180 && pixels[i+1] < 110 && pixels[i+2] < 130) red.push(x);
    }
    if(hull.length < 60 || red.length < 10) return false;
    hull.sort((a,b) => a-b);
    const center = hull[Math.floor(hull.length / 2)];
    if(hull.filter(x => Math.abs(x-center) <= 15).length < hull.length * .9) return false;
    return red.filter(x => Math.abs(x-center) <= 15).length >= 10 && center;
  }, null, { timeout: 5000 });
  return position.jsonValue();
}

async function moveWithKey(page, key, direction){
  const beforeX = await playerX(page);
  await page.keyboard.down(key);
  await page.waitForTimeout(160);
  await page.keyboard.up(key);
  await page.waitForTimeout(100);
  const afterX = await playerX(page);
  return { key, direction, beforeX, afterX, delta: afterX - beforeX };
}

async function main(){
  const args = parseArgs(process.argv.slice(2));
  const lane = String(args.lane || 'production').toLowerCase();
  const url = laneUrl(lane);
  const browser = await launchHarnessBrowser();
  try{
    const context = await browser.newContext({
      viewport: { width: 800, height: 850 }, deviceScaleFactor: 1, serviceWorkers: 'block'
    });
    let blocked = 0;
    await context.route('**/*', route => {
      if(route.request().method() === 'GET') return route.continue();
      blocked++;
      return route.abort();
    });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    const build = await page.evaluate(async () => (await (await fetch('build-info.json')).json()).label);
    await page.locator('#c').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(3200);
    const keyMoves = [];
    for(const [left,right] of [['a','d'],['z','c'],['ArrowLeft','ArrowRight']]){
      keyMoves.push(await moveWithKey(page,left,'left'));
      keyMoves.push(await moveWithKey(page,right,'right'));
    }
    const ok = keyMoves.every(move => move.direction === 'left' ? move.delta <= -8 : move.delta >= 8);
    console.log(JSON.stringify({ ok, lane, url, build, blocked, keyMoves }, null, 2));
    if(!ok) process.exitCode = 1;
    await context.close();
  } finally {
    await browser.close();
  }
}

main().catch(err => fail(err && err.stack || String(err)));
