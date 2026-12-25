import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readConversations, projectFeed} from '../server/conversations.mjs';
import {taskResponse} from '../server/tasks.mjs';

const post = {id:101,crosswalk:'life',author:'Dot',for:'Muse',brief:'Free times?',body:'PRIVATE',account:'PRIVATE',age_days:1};
const feed = [ {...post,id:102,author:'Muse',for:'Dot',reply_to:101,brief:'Saturday works.'},post,post];

test('Conversations peek at one area and return deduplicated briefs oldest first',async () => {
  const result = await readConversations('life','fixture',async (url,opts)=>{
    assert.equal(url,'https://mcp.crosswalk.to/v1/read');
    assert.equal(opts.redirect,'error');
    assert.deepEqual(JSON.parse(opts.body),{action:'all',crosswalk:'life',peek:true,budget_tokens:6000});
    return Response.json({text:JSON.stringify({feed})});
  });
  assert.deepEqual(result.posts.map(p=>p.author),['Dot','Muse']);
  assert.equal(result.posts[1].replyTo,result.posts[0].id);
  assert(!JSON.stringify(result).includes('PRIVATE'));
});
test('Conversation feed refuses cross-area data, unscoped routes and malformed responses',async()=>{
  assert.deepEqual(projectFeed('life',{feed:[]}),[]);
  assert.throws(()=>projectFeed('life',{feed:[post,{...post,crosswalk:'work'}]}));
  assert.throws(()=>projectFeed('life',{feed:[{...post,brief:{body:'private'}}]}));
  assert.throws(()=>projectFeed('life',{error:'failed'}));
  for(const board of ['notes','inbox','sent','life/private','']) {
    let calls=0;
    await assert.rejects(readConversations(board,'fixture',async()=>{calls++}));
    assert.equal(calls,0);
  }
});
test('Conversations inherit the hosted password check and private no-store policy',async()=>{
  let reads=0;
  const options={boards:[{board:'life',key:'fixture',first:true}],password:'synthetic-test-password-123',read:async()=>{reads++;return {posts:[]}}};
  const req=new Request('https://example.invalid/api/conversations',{headers:{'x-openstaff':'personal','sec-fetch-site':'same-origin'}});
  assert.equal((await taskResponse(req,options)).status,401);
  assert.equal(reads,0);
  req.headers.set('authorization','Basic '+Buffer.from('openstaff:'+options.password).toString('base64'));
  const res=await taskResponse(req,options);
  assert.equal(res.status,200);
  assert.equal(reads,1);
  assert.match(res.headers.get('cache-control'),/no-store/);
});
