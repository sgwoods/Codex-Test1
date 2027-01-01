const test=require('node:test');
const assert=require('node:assert/strict');
const {recover}=require('./recover.cjs');
const a={id:'F123',contentType:'application/pdf',size:5};
test('email rendering is never classified as original bytes',async()=>{
  const url_private='https://files.slack.com/files-pri/T1-F123/email';
  const result=await recover({...a,contentType:'text/html'},async url=>url===url_private?
    new Response('body',{headers:{'Content-Type':'text/html'}}):
    Response.json({ok:true,file:{id:a.id,size:5,mode:'email',mimetype:'text/html',url_private}}));
  assert.equal(result.representation.toString(),'body');
});
const file={id:a.id,mimetype:a.contentType,size:5,url_private:'https://files.slack.com/files-pri/T1-F123/a'};
test('scope and metadata failures never download',async()=>{
  for(const [info,expected] of [
    [{ok:false,error:'missing_scope'},'missing_scope'],
    [{ok:true,file:{...file,id:'F999'}},'metadataMismatch'],
    [{ok:true,file:{...file,url_private:'https://example.org/files-pri/T1-F123/a'}},'unexpectedURL']
  ]) assert.equal(await recover(a,async url=>{
    assert.equal(url,'https://slack.com/api/files.info?file=F123');
    return Response.json(info);
  }),expected);
});
test('reject login pages and invalid PDF bytes',async()=>{
  const run=(body,type)=>recover(a,async url=>url===file.url_private?
    new Response(body,{headers:{'Content-Type':type}}):Response.json({ok:true,file}));
  assert.equal(await run('login','text/html'),'contentMismatch');
  assert.equal(await run('login',a.contentType),'badPDF');
  assert.equal((await run('%PDF-',a.contentType)).toString(),'%PDF-');
});
