#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { launchHarnessBrowser } = require('./browser-launch');
const { DIST_DEV } = require('../build/paths');

const APP_ROOT = DIST_DEV;

function fail(message, payload){
  console.error(message);
  if(payload) console.error(JSON.stringify(payload, null, 2));
  throw new Error(message);
}

const {open} = require('./feedback-fixture');

async function runSuccessCase(page){
  return page.evaluate(async () => {
    await window.__galagaHarness__.setupRemoteScoreSubmitTest({
      mode: 'success',
      userId: 'pilot-score-submit',
      email: 'pilot@example.com',
      initials: 'SGW'
    });
    window.__galagaHarness__.triggerRemoteScoreGameOver({ score: 76770, stage: 2 });
    await new Promise(resolve => setTimeout(resolve, 80));
    return {
      state: window.__galagaHarness__.remoteScoreSubmitState(),
      gameOver: window.__galagaHarness__.gameOverView()
    };
  });
}

async function runFailureCase(page){
  return page.evaluate(async () => {
    await window.__galagaHarness__.setupRemoteScoreSubmitTest({
      mode: 'failure',
      errorMessage: 'Harness remote submit failed',
      userId: 'pilot-score-submit',
      email: 'pilot@example.com',
      initials: 'SGW'
    });
    window.__galagaHarness__.triggerRemoteScoreGameOver({ score: 88888, stage: 9 });
    await new Promise(resolve => setTimeout(resolve, 120));
    document.getElementById('feedbackDockBtn')?.click();
    await new Promise(resolve => setTimeout(resolve, 20));
    const prefill = {
      summary: fbSummary.value || '',
      description: fbDescription.value || ''
    };
    window.__auroraFeedbackPayload = null;
    window.fetch = async (_url, options) => {
      if(!String(_url).includes('web3forms.com'))return new Response('',{status:503});
      window.__auroraFeedbackPayload = Object.fromEntries(Array.from(options.body.entries()));
      return {
        ok: true,
        status: 200,
        headers: { get: name => name.toLowerCase() === 'content-type' ? 'application/json' : '' },
        json: async () => ({ success: true })
      };
    };
    if(!fbSummary.value.trim()) fbSummary.value = 'Online score save failed';
    if(!fbDescription.value.trim()) fbDescription.value = 'Harness-triggered remote score failure.';
    feedbackForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise(resolve => setTimeout(resolve, 80));
    return {
      prefill,
      state: window.__galagaHarness__.remoteScoreSubmitState(),
      feedbackPayload: window.__auroraFeedbackPayload
    };
  });
}

async function main(){
  if(!fs.existsSync(path.join(APP_ROOT, 'index.html'))){
    throw new Error(`Built dev app not found at ${APP_ROOT}. Run "npm run build" first.`);
  }

  let browser;
  try{
    browser = await launchHarnessBrowser();
    const context = await browser.newContext({ viewport: { width: 1440, height: 1600 } });
    const successPage = await context.newPage();
    await open(successPage);
    const success = await runSuccessCase(successPage);
    if((success.state?.calls || []).length !== 1){
      fail('remote score submit should run once immediately on game over for locked signed-in pilots', success);
    }
    if((success.state.calls[0]?.score|0) !== 76770 || (success.state.calls[0]?.stage|0) !== (+success.gameOver?.shownStage||0)){
      fail('remote score submit payload lost the expected score or shown stage', success);
    }
    if(success.state.remoteSubmitted !== 1){
      fail('successful remote score submit should mark the game-over state as submitted', success);
    }

    const failurePage = await context.newPage();
    await open(failurePage);
    const failure = await runFailureCase(failurePage);
    const failedEntry = (failure.state.systemLog || []).find(entry => entry.action === 'score_submit_failed');
    if(!failedEntry){
      fail('failed remote score submit should be persisted in the local system log', failure);
    }
    if(!/online(?: .+)? score save failed/i.test(failure.prefill.summary || '')){
      fail('failed remote score submit should prefill the bug-report summary', failure);
    }
    if(!/saved locally/i.test(failure.prefill.description || '') || /Harness remote submit failed|pilot@example/.test(failure.prefill.description || '')){
      fail('failed remote score submit should prefill generic copy without the raw error', failure);
    }
    const payload = failure.feedbackPayload || {};
    if(!payload.message || /system_log|Recent system log|pilot@example|score_submit_failed/.test(JSON.stringify(payload))){
      fail('score failure diagnostics must stay local', failure);
    }

    console.log(JSON.stringify({
      ok: true,
      success: {
        calls: success.state.calls,
        remoteSubmitted: success.state.remoteSubmitted,
        leaderboardStatus: success.state.leaderboardStatus,
        shownStage: success.gameOver?.shownStage || 0
      },
      failure: {
        summary: failure.state.summary,
        leaderboardStatus: failure.state.leaderboardStatus,
        failedAction: failedEntry.action
      }
    }, null, 2));

    await context.close();
  } finally { await browser?.close(); }
}

main().catch(err => fail(err && err.stack || String(err)));
