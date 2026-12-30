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
    // Keep the original retention fixtures independent of these extra starts.
    await db.exec("begin; set local time zone 'UTC'; truncate platform_metrics.active_accounts;");
    const record=(game,mode='human',lane='dev',event='game_started')=>
      db.query("select public.record_platform_metric($1,$2,$3,1,0,'v1',$4)",[event,game,mode,lane]);
    const snapshots=async(dev,beta=[0,0,0])=>{
      const [report]=await db.exec(sql('export'));
      for(const [lane,expected] of Object.entries({dev,beta,production:[0,0,0]})){
        const rows=report.rows.filter(r=>r.event==='active_accounts'&&r.lane===lane);
        assert.deepEqual(rows.map(r=>[r.stage,Number(r.total)]),
          [1,7,30].map((days,i)=>[days,expected[i]]),lane);
      }
    };
    const first='aurora-galactica', second='galaxy-guardians-preview';
    for(const game of [first,second]){
      await record(game);
      await record(game);
      await snapshots([1,1,1]);
    }
    const [solo]=await db.exec(sql('export'));
    assert.deepEqual(solo.rows.filter(r=>r.event==='game_started'&&r.mode==='human'&&r.lane==='dev')
      .map(r=>[r.game,Number(r.total)]),[[first,2],[second,2]]);
    await record(second,'human','beta');
    await db.exec(`insert into auth.users values(gen_random_uuid(),false)
      returning set_config('app.uid',id::text,false);`);
    await record(first,'watch','dev','watch_started');
    await record(first,'watch');
    await snapshots([1,1,1],[1,1,1]);
    await record(second);
    await snapshots([2,2,2],[1,1,1]);
    for(const [age,expected] of [[1,[1,2,2]],[6,[1,2,2]],[7,[1,1,2]],
                                 [29,[1,1,2]],[30,[1,1,1]]]){
      await db.query(`update platform_metrics.active_accounts set last_day=current_date-$1::int
        where account=auth.uid() and lane='dev'`,[age]);
      await snapshots(expected,[1,1,1]);
    }
    await record(first);
    await snapshots([2,2,2],[1,1,1]);
    await db.exec('rollback');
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
    console.log('Solo and rival starts, distinct accounts, watch exclusion, UTC windows, lanes, retention and privacy passed.');
  } finally {await db.close();}
})();
