const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const sql=name=>require('node:fs').readFileSync('supabase/'+name+'-platform-metrics.sql','utf8');
(async()=>{
  const db=new PGlite();
  try{
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth; create table auth.users(id uuid primary key, is_anonymous boolean);
      create function auth.uid() returns uuid language sql as
        $$ select current_setting('app.uid',true)::uuid $$;
      insert into auth.users values(gen_random_uuid(),false),(gen_random_uuid(),true);`);
    await db.exec(sql('add'));
    const start=game=>db.query("select public.record_platform_metric('game_started',$1,'rival',1,0,'v1','dev')",[game]);
    await start('aurora-galactica');
    for(const anon of [true,false]){
      await db.query("select set_config('app.uid',id::text,false) from auth.users where is_anonymous=$1",[anon]);
      await start('aurora-galactica');
      await start('galaxy-guardians-preview');
    }
    const [result]=await db.exec(sql('export'));
    const counts=result.rows.filter(r=>r.event==='active_accounts'&&r.lane==='dev');
    assert.deepEqual(counts.map(r=>Number(r.total)),[1,1,1]);
    assert.equal(result.rows.filter(r=>r.event==='game_started').reduce((n,r)=>n+Number(r.total),0),5);
    await db.exec(sql('schedule').split('select cron.schedule')[0]+'commit;');
    await db.exec(`update platform_metrics.active_accounts set last_day=current_date-30;
      update platform_metrics.daily set day=current_date-89;
      update platform_metrics.quota set day=current_date-90;
      select platform_metrics.expire_counts();`);
    for(const [table,n] of [['active_accounts',0],['daily',2],['quota',0]]){
      assert.equal((await db.query('select * from platform_metrics.'+table)).rows.length,n);
    }
    await db.exec('set role authenticated');
    await assert.rejects(db.query('select * from platform_metrics.active_accounts'),/permission denied/);
    console.log('Five starts; one registered account across two games; private table inaccessible.');
  } finally {await db.close();}
})();
