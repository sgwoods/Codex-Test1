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

async function prepareFeedback(page){
  await page.evaluate(() => {
    localStorage.removeItem('neo_galaga_system_log');
    document.getElementById('feedbackDockBtn')?.click();
    fbType.value = 'bug_report';
    fbSummary.value = 'Harness feedback path';
    fbDescription.value = 'Harness feedback path verification.';
    history.replaceState(null,'','?code=sensitive-test#access_token=sensitive-test');
  });
  await page.waitForTimeout(80);
}

async function runSuccessCase(page){
  return page.evaluate(async () => {
    window.__auroraFeedbackCapture = { calls: [], fallback: null };
    window.__auroraOpenMailFallbackOverride = (subject, lines) => {
      window.__auroraFeedbackCapture.fallback = { subject, lines };
    };
    window.fetch = async (_url, options) => {
      if(!String(_url).includes('web3forms.com'))return new Response('',{status:503});
      const entries = Array.from(options.body.entries());
      window.__auroraFeedbackCapture.calls.push(Object.fromEntries(entries));
      return {
        ok: true,
        status: 200,
        headers: { get: name => name.toLowerCase() === 'content-type' ? 'application/json' : '' },
        json: async () => ({ success: true })
      };
    };
    document.getElementById('fbContext').checked=true;
    feedbackForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise(resolve => setTimeout(resolve, 100));
    return {
      capture: window.__auroraFeedbackCapture,
      status: document.getElementById('feedbackStatus')?.textContent || '',
      summary: fbSummary.value || '',
      description: fbDescription.value || ''
    };
  });
}

async function runFailureCase(page){
  return page.evaluate(async () => {
    window.__auroraFeedbackCapture = { calls: [], fallback: null };
    window.__auroraOpenMailFallbackOverride = (subject, lines) => {
      window.__auroraFeedbackCapture.fallback = { subject, lines };
    };
    window.fetch = async (_url, options) => {
      if(!String(_url).includes('web3forms.com'))return new Response('',{status:503});
      const entries = Array.from(options.body.entries());
      window.__auroraFeedbackCapture.calls.push(Object.fromEntries(entries));
      return {
        ok: false,
        status: 521,
        headers: { get: () => 'text/plain; charset=utf-8' },
        text: async () => 'error code: 521'
      };
    };
    feedbackForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await new Promise(resolve => setTimeout(resolve, 100));
    return {
      capture: window.__auroraFeedbackCapture,
      status: document.getElementById('feedbackStatus')?.textContent || '',
      systemLog: typeof recentSystemLogEntries === 'function' ? recentSystemLogEntries(20) : []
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
    await prepareFeedback(successPage);
    const success = await runSuccessCase(successPage);
    if((success.capture.calls || []).length !== 1){
      fail('feedback direct-send happy path should perform one FormSubmit request', success);
    }
    if(success.capture.fallback){
      fail('feedback direct-send happy path should not open the fallback mail draft', success);
    }
    const sent = success.capture.calls[0] || {};
    if(!/Harness feedback path/i.test(sent.title || '')){
      fail('feedback direct-send path lost the bug-report title', success);
    }
    if(!/Build: .*Stage:/.test(sent.message) || /sensitive-test|system_log|user_agent|recent_session|system_status/.test(JSON.stringify(sent))){
      fail('only the previewed build and stage are allowed', success);
    }
    if(success.summary || success.description){
      fail('feedback form should clear after a successful direct send', success);
    }

    const failurePage = await context.newPage();
    await open(failurePage);
    await prepareFeedback(failurePage);
    const failure = await runFailureCase(failurePage);
    if((failure.capture.calls || []).length !== 1){
      fail('feedback failure path should still attempt one direct FormSubmit request first', failure);
    }
    if(!failure.capture.fallback){
      fail('feedback failure path should open the fallback mail draft', failure);
    }
    if(/sensitive-test|Build:|Stage:|system_log|system_status/.test(JSON.stringify(failure.capture))){
      fail('default report or fallback included private context', failure);
    }
    if(!/direct send could not complete/i.test(failure.status || '')){
      fail('feedback failure path should explain that direct send failed and fallback opened', failure);
    }
    if(!(failure.systemLog || []).some(entry => entry.action === 'feedback_submit_failed')){
      fail('feedback failure path should persist diagnostics in the local system log', failure);
    }

    if(JSON.stringify(failure.systemLog).includes('sensitive-test')) fail('URL credentials stored locally');
    const copyPage=await context.newPage();
    await open(copyPage,false);
    await prepareFeedback(copyPage);
    const copy=await copyPage.evaluate(async()=>{
      let copied='',calls=0;
      window.fetch=async url=>{if(String(url).includes('web3forms.com'))calls++;return new Response('',{status:503});};
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{copied=text;}}});
      feedbackForm.requestSubmit();
      await new Promise(resolve=>setTimeout(resolve,50));
      return {copied,calls,status:document.getElementById('feedbackStatus').textContent};
    });
    if(copy.calls || !copy.copied.includes('Harness feedback path') || /sensitive-test|Stage:/.test(copy.copied) || !/not sent/i.test(copy.status)) fail('copy-only fallback failed',copy);

    console.log(JSON.stringify({
      ok: true,
      success: {
        title: sent.title,
        status: success.status
      },
      failure: {
        status: failure.status,
        fallbackSubject: failure.capture.fallback?.subject || '',
        loggedFailure: (failure.systemLog || []).find(entry => entry.action === 'feedback_submit_failed') || null
      }
    }, null, 2));

    await context.close();
  } finally { await browser?.close(); }
}

main().catch(err => fail(err && err.stack || String(err)));
