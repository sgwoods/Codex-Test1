const { spawn, execFile, execFileSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');

function parseProcesses(output) {
  return output
    .trim().split('\n').map(row => {
      const [pid, parent, group, state] = row.trim().split(/\s+/);
      return { pid: Number(pid), parent: Number(parent), group: Number(group), state };
    });
}
function processTable() {
  return parseProcesses(execFileSync('ps', ['-axo', 'pid=,ppid=,pgid=,stat='], { encoding: 'utf8', timeout: 2000 }));
}
function processTableAsync(timeout) {
  return new Promise((resolve, reject) => {
    execFile('ps', ['-axo', 'pid=,ppid=,pgid=,stat='], { encoding: 'utf8', timeout, killSignal: 'SIGKILL' }, (error, output) => {
      if (error) reject(error);
      else resolve(parseProcesses(output));
    });
  });
}
function signal(pid, name) {
  try { process.kill(pid, name); }
  catch (error) { if (error.code !== 'ESRCH') throw error; }
}

// Remember descendant groups as well as PIDs: Chromium can detach, and a
// shutdown handler can create children after the worker has exited.
function managedNode(args, options, readProcesses = processTableAsync, backend = {}) {
  if (process.platform === 'win32') throw new Error('Isolated browser supervision currently requires macOS or Linux');
  return new Promise(resolve => {
    const { timeout, signal: abortSignal, ...spawnOptions } = options;
    if (abortSignal?.aborted) {
      resolve({ status: null, signal: null, error: new Error('Cancelled before spawn'), cleanup: { status: 'not-needed' } });
      return;
    }
    const child = (backend.spawn || spawn)(process.execPath, args, { ...spawnOptions, detached: true });
    let status = null, exitSignal = null, error = null, closed = false, stopping = false, cleaned = false, settled = false;
    const cleanup = { scope: 'observed-descendants', status: 'not-attempted', detachedDescendants: 'not-verifiable' };
    let timer, cleanupFailure;
    function finish() {
      if (settled || (!closed && !cleaned) || (stopping && !cleaned)) return;
      settled = true;
      clearTimeout(timer);
      abortSignal?.removeEventListener('abort', cancel);
      process.removeListener('SIGTERM', interrupt);
      process.removeListener('SIGINT', interrupt);
      resolve({ status, signal: exitSignal, error, cleanup });
    }
    function stop(reason) {
      if (stopping) return;
      stopping = true;
      cleanup.status = 'incomplete';
      // A detached child can be reparented between snapshots, even for benign workers.
      const diagnostic = `${reason}; cleanup cannot verify unobserved detached descendants (snapshot-based supervision)`;
      error = new Error(diagnostic);
      const ids = new Set(child.pid ? [child.pid] : []);
      const groups = new Set(child.pid ? [child.pid] : []);
      const termIds = new Set(), termGroups = new Set();
      const failures = new Set();
      const pendingSignals = new Map();
      let signalFailureSequence = 0;
      const started = performance.now(), killAt = started + 500, deadline = started + 1500;
      function fail(message) {
        cleanup.status = 'incomplete';
        failures.add(message);
        error = new Error([diagnostic, ...failures].join('; '));
      }
      cleanupFailure = fail;
      function signalFailure(target, name, failure) {
        const message = `cleanup failed: ${name} target ${target}: ${failure.message}`;
        if (failure.code !== 'EPERM') { fail(message); return; }
        // A group can disappear while signalling its members (macOS can return
        // EPERM). Only a later successful snapshot can establish termination.
        const entry = { target, signal: name, message, sequence: ++signalFailureSequence, resolvedBySnapshot: false };
        (cleanup.signalErrors ||= []).push(entry);
        const pending = pendingSignals.get(target) || [];
        pending.push(entry);
        pendingSignals.set(target, pending);
      }
      function discover(rows, inspectedSequence) {
        const ownGroup = rows.find(row => row.pid === process.pid)?.group;
        if (!ownGroup) throw new Error('Supervisor process group not found');
        let changed;
        do {
          changed = false;
          for (const row of rows) {
            if (ids.has(row.pid) || ids.has(row.parent) || groups.has(row.group)) {
              if (!ids.has(row.pid)) { ids.add(row.pid); changed = true; }
              if (row.group > 0 && row.group !== ownGroup && !groups.has(row.group)) {
                groups.add(row.group); changed = true;
              }
            }
          }
        } while (changed);
        const live = rows.filter(row => !row.state.startsWith('Z'));
        for (const [target, entries] of pendingSignals) {
          if (!live.some(row => target < 0 ? row.group === -target : row.pid === target)) {
            for (const entry of entries) if (entry.sequence <= inspectedSequence) entry.resolvedBySnapshot = true;
            const unresolved = entries.filter(entry => !entry.resolvedBySnapshot);
            if (unresolved.length) pendingSignals.set(target, unresolved);
            else pendingSignals.delete(target);
          }
        }
        return live.filter(row => ids.has(row.pid));
      }
      function send(name) {
        for (const group of groups) {
          if (name === 'SIGTERM' && termGroups.has(group)) continue;
          try { (backend.signal || signal)(-group, name); } catch (failure) { signalFailure(-group, name, failure); }
          termGroups.add(group);
        }
        for (const pid of [...ids].reverse()) {
          if (name === 'SIGTERM' && termIds.has(pid)) continue;
          try { (backend.signal || signal)(pid, name); } catch (failure) { signalFailure(pid, name, failure); }
          termIds.add(pid);
        }
      }
      async function inspect() {
        const inspectedSequence = signalFailureSequence;
        const budget = Math.max(1, Math.min(200, Math.floor(deadline - performance.now())));
        let inspectionTimer;
        try {
          const rows = await Promise.race([
            readProcesses(budget),
            new Promise((resolve, reject) => {
              inspectionTimer = setTimeout(() => reject(new Error('inspection deadline exceeded')), budget);
            }),
          ]);
          return discover(rows, inspectedSequence);
        }
        catch (failure) { fail(`process-tree inspection failed: ${failure.message}`); return null; }
        finally { clearTimeout(inspectionTimer); }
      }
      const killTimer = setTimeout(() => send('SIGKILL'), 500);
      (async () => {
        await inspect();
        send('SIGTERM');
        while (performance.now() < deadline) {
          if (performance.now() >= killAt) send('SIGKILL');
          const alive = await inspect();
          if (alive && !alive.length && !pendingSignals.size) {
            if (!failures.size) cleanup.status = 'verified';
            return;
          }
          if (performance.now() >= killAt) send('SIGKILL');
          await new Promise(done => setTimeout(done, Math.max(1, Math.min(100, deadline - performance.now()))));
        }
        fail('cleanup could not verify all observed descendants terminated');
        send('SIGKILL');
      })().catch(failure => {
        fail(`cleanup failed: ${failure.message}`);
        send('SIGKILL');
      }).finally(async () => {
        clearTimeout(killTimer);
        for (const entries of pendingSignals.values()) for (const entry of entries) fail(entry.message);
        while (!closed && performance.now() < deadline) {
          await new Promise(done => setTimeout(done, Math.max(1, Math.min(20, deadline - performance.now()))));
        }
        if (!closed) {
          fail('child close not observed; returning incomplete cleanup after deadline');
          for (const stream of [child.stdin, child.stdout, child.stderr]) stream?.destroy();
          child.unref?.();
        }
        cleaned = true;
        finish();
      });
    }
    function interrupt() { stop('Interrupted browser run'); }
    function cancel() { stop('Cancelled browser run'); }
    process.once('SIGTERM', interrupt);
    process.once('SIGINT', interrupt);
    timer = setTimeout(() => stop(`Browser run timed out after ${timeout}ms`), timeout);
    child.on('error', failure => {
      if (settled) return;
      if (stopping) cleanupFailure(`child process failed: ${failure.message}`);
      else error = failure;
    });
    child.on('exit', (code, name) => {
      if (settled) return;
      status = code; exitSignal = name;
      if (code !== 0 && child.pid) stop(`Browser worker exited with ${name || code}`);
    });
    child.on('close', (code, name) => {
      if (settled) return;
      status = code; exitSignal = name; closed = true;
      if (code !== 0 && child.pid && !stopping && !error) stop(`Browser worker closed with ${name || code}`);
      finish();
    });
    abortSignal?.addEventListener('abort', cancel, { once: true });
    if (abortSignal?.aborted) cancel();
  });
}
// A batch returns only after every started sibling has settled its cleanup.
async function managedBatch(jobs, run = managedNode) {
  const controller = new AbortController();
  const results = await Promise.all(jobs.map(async job => {
    let result;
    const signal = job.options?.signal
      ? AbortSignal.any([controller.signal, job.options.signal]) : controller.signal;
    try { result = await run(job.args, { ...job.options, signal }); }
    catch (error) { result = { status: null, error, cleanup: { status: 'unknown' } }; }
    if (result.status !== 0 || result.error) controller.abort();
    return result;
  }));
  return { passed: results.every(r => r.status === 0 && !r.error), results };
}
module.exports = { managedNode, managedBatch, processTable };
