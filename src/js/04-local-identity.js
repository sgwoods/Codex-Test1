function harnessSupabaseBypassAllowed(){
 return (location.hostname==='127.0.0.1'||location.hostname==='localhost')&&window.AURORA_LOCAL_IDENTITY?.mode==='harness'&&!!readPref(SEED_PREF_KEY);
}
