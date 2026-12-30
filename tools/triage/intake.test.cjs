const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
function fixture(){
  const labels=[{name:'Aurora/Reviewed',id:'done'}];
  const state={one:['UNREAD'],two:['done'],three:['SPAM'],four:[]};
  const users={
    getProfile:()=>({emailAddress:'platinumarcade1981@gmail.com'}),
    Labels:{list:()=>({labels}),create:({name})=>{
      const label={name,id:'pending'};labels.push(label);return label;
    }},
    Messages:{
      list:(_,options)=>{
        assert.match(options.q,/subject:"Bug Report"/);
        if(options.includeSpamTrash){
          assert.match(options.q,/in:spam -in:trash/);
          return {messages:[{id:'three'}]};
        }
        return {messages:Object.keys(state).map(id=>({id,threadId:'same'}))};
      },
      get:(_,id)=>({labelIds:state[id]}),
      modify:({addLabelIds},_,id)=>state[id].push(...addLabelIds)
    }
  };
  const ctx={Gmail:{Users:users},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})}};
  vm.runInNewContext(fs.readFileSync(__dirname+'/intake.gs','utf8'),ctx);
  return {ctx,state,users,labels};
}
test('preview, retries and same-thread messages preserve unread and reviewed states',()=>{
  const {ctx,state,labels}=fixture();
  assert.equal(ctx.previewIntake().queued,0);
  assert.equal(ctx.previewIntake().reviewSpam,true);
  assert.equal(labels.length,1);
  assert.equal(ctx.collectIntake().queued,2);
  assert.equal(ctx.collectIntake().queued,0);
  assert.deepEqual(state,{one:['UNREAD','pending'],two:['done'],three:['SPAM'],four:['pending']});
});
test('reject personal mailbox before reading messages',()=>{
  const {ctx,users}=fixture();
  users.getProfile=()=>({emailAddress:'other@example.invalid'});
  assert.throws(ctx.collectIntake,/Wrong mailbox/);
});
test('restart after interrupted label write',()=>{
  const {ctx,users}=fixture();
  const modify=users.Messages.modify;
  users.Messages.modify=(...args)=>{if(args[2]==='four')throw Error('interrupted');modify(...args)};
  assert.throws(ctx.collectIntake,/interrupted/);
  users.Messages.modify=modify;
  assert.equal(ctx.collectIntake().queued,1);
});
