const test=require('node:test');
const assert=require('node:assert/strict');
const {probe}=require('../harness/check-feedback-transport-live');

test('provider receipt requires explicit JSON success, never implies inbox delivery',async()=>{
  const attempt=reply=>probe('fixture','https://example.invalid',async()=>reply);
  for(const reply of [new Response('OK'),Response.json({}),Response.json({success:false}),
    Response.json({success:true},{status:500}),new Response('{',{headers:{'Content-Type':'application/json'}})]){
    await assert.rejects(attempt(reply),/unconfirmed/);
  }
  const result=await attempt(Response.json({success:true}));
  assert.equal(result.providerAccepted,true);
  assert.equal(result.inboxVerified,false);
  assert.match(result.subject,/Aurora delivery verification/);
});
