const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {join}=require('node:path');
const {deliver}=require('./deliver.cjs');
const {preview,windowFor}=require('../digest/review.cjs');
const now=new Date('2027-01-04T14:05Z');
for (const period of ['daily','weekly']) test(period+' approval, privacy and duplicate protection', async t=>{
  const range=windowFor(period,now);
  const root=fs.mkdtempSync(join(require('node:os').tmpdir(),'aurora-report-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const data={issues:[],pulls:[],commits:[]};
  assert.equal(preview(range,data),'');
  data.issues.push({title:'private',created_at:range.start,labels:[{name:'feedback'}]});
  data.pulls.push({title:'HUD private @here',merged_at:range.start});
  const text=preview(range,data);
  assert(!text.includes('private') && text.includes('Player experience'));
  assert.equal(text.includes('Feedback activity'),period==='weekly');
  const base=join(root,period+'-2027-01-04');
  fs.writeFileSync(base+'.slack.txt',text);
  const {digest}=await deliver(root,period,null,null,now);
  let writes=0;
  const call=async(method,{channel,oldest})=>{
    if(method==='conversations.info') return {channel:{id:channel,name:'cto-galaga-game',is_member:true}};
    if(method==='chat.postMessage'){
      writes++;
      if(period==='weekly') throw Error('timeout');
      return {channel,ts:'1',message:{bot_id:'bot'}};
    }
    if(oldest!=='1'){
      assert.equal(oldest,Date.parse(range.end)/1000);
      return {messages:[]};
    }
    return {messages:[{ts:'1',text,bot_id:'bot'}]};
  };
  await assert.rejects(deliver(root,period,'wrong',call,now),/Approval/);
  await assert.rejects(deliver(root,period,digest,async()=>({}),now),/Channel/);
  for(const history of [{messages:[{text:text.split('\n')[0]+'\nEarlier version'}]},
    {messages:[],has_more:true},{messages:[],response_metadata:{next_cursor:'next'}}]){
    await assert.rejects(deliver(root,period,digest,(method,params)=>
      method==='conversations.history'?history:call(method,params),now),/reconcile manually/);
    assert.equal(writes,0);
    assert(!fs.existsSync(base+'.reserved'));
  }
  const send=()=>deliver(root,period,digest,call,now);
  if(period==='weekly') await assert.rejects(send(),/timeout/);
  else assert((await send()).verified);
  await assert.rejects(send(),{code:'EEXIST'});
  assert.equal(writes,1);
});
