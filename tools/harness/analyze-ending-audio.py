"""Offline analysis of retained fixture output; never operates a browser."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

run = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=False)
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()
report = json.loads((run/'results.json').read_text())
assert report.get('completed'), 'Refuse incomplete matrix'
sr = 48000
source = run/'derived-input/assets/reference-audio/galaga-last-ship-destroyed-ambience.m4a'
assert sha(source) == '9d2091520fc0688e6d822f655ba24fc9577072739cf40e2c7a7a0cc172f21e10'
commands=[]
def decode(src,dst):
    cmd=['/opt/homebrew/bin/ffmpeg','-nostdin','-v','error','-n','-i',str(src),'-map','0:a:0','-ac','1','-ar',str(sr),'-c:a','pcm_f32le','-f','f32le',str(dst)]
    subprocess.run(cmd,check=True)
    commands.append(cmd)
    return np.fromfile(dst,dtype='<f4').astype(np.float64)
reference=decode(source,out/'reference-48000.f32le')
# Compare a late 1s crop segment after the 1.75s player-hit layer ends.
template=reference[int(4.8*sr):int(5.8*sr)]
def match(x):
    if len(x)<len(template):return None
    n=1 << (len(x)+len(template)-1).bit_length()
    corr=np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(template[::-1],n),n)
    corr=corr[len(template)-1:len(x)]
    energy=np.concatenate(([0.],np.cumsum(x*x)))
    energy=energy[len(template):]-energy[:-len(template)]
    valid=energy>max(1e-20,float(np.max(energy))*1e-8)
    if not np.any(valid):return None
    score=np.full(len(corr),-np.inf)
    score[valid]=corr[valid]/np.sqrt(energy[valid]*(template@template))
    index=int(np.argmax(score));v=x[index:index+len(template)]
    exact=float((v@template)/np.sqrt((v@v)*(template@template)))
    assert abs(exact)<=1.00000001
    gain=float(v@template/(template@template))
    return dict(normalized_correlation=exact,start_sample=index,start_s=index/sr,
                fitted_gain=gain,residual_rms=float(np.sqrt(np.mean((v-template*gain)**2))))
def rmsblocks(x):
    return np.array([np.sqrt(np.mean(x[i:i+480]**2)) for i in range(0,len(x),480)])
rows=[]
for case in report['cases']:
    name=case['name'];folder=run/name;data=json.loads((folder/'timeline.json').read_text())
    assert data['sampleRate']==sr
    bus=np.fromfile(folder/'bus.f32le',dtype='<f4').astype(np.float64)
    timing=case['timing'];start=timing['endingStarts'][0];end=timing['endingEnds'][0]
    stops=[e for e in timing['recorderStops'] if e['sinceFinalLossMs']>=0]
    row=dict(name=name,sampleRate=sr,bus_samples=len(bus),bus_rms=float(np.sqrt(np.mean(bus*bus))),
       bus_late_template_match=match(bus),ending_start_ms=start['sinceFinalLossMs'],
       ending_end_ms=end['sinceFinalLossMs'],ending_stop_ms=[e['sinceFinalLossMs'] for e in timing['endingStops']],
       recorder_stop_ms=[e['sinceFinalLossMs'] for e in stops],
       recorder_minus_ending_ms=stops[0]['wallMs']-end['wallMs'],recorders=[],
       load_events=[e for e in data['events'] if e['kind'] in ['load_request','load_resolved'] and e.get('clip','')==str(source.relative_to(run/'derived-input'))],
       input_hashes={p.name:sha(p) for p in folder.iterdir() if p.is_file()})
    final_loss=timing['finalLossWallMs']
    row['high_score_events']=[dict(e,sinceFinalLossMs=e['wallMs']-final_loss) for e in data['events'] if e.get('cue')=='highScoreFirst']
    row['state_before_cleanup']=next(e['state'] for e in data['events'] if e['kind']=='measurement_end')
    # Use only full callback blocks at least 200ms after recorder stop; no inferred silence.
    tail_blocks=[bus[m['startSample']:m['startSample']+2048] for m in data['maps'] if m['wallMs']>stops[0]['wallMs']+200]
    if tail_blocks:
        tail=np.concatenate(tail_blocks)
        row['post_recorder_stop_bus']={'callback_margin_ms':200,'samples':len(tail),'rms':float(np.sqrt(np.mean(tail*tail))),'peak':float(np.max(np.abs(tail)))}
    for entry in data['recordings']:
        if entry['id']==0:continue
        native=decode(folder/f"recorder-{entry['id']}.webm",out/f"{name}-recorder-{entry['id']}.f32le")
        row['recorders'].append(dict(id=entry['id'],decoded_samples=len(native),decoded_duration_s=len(native)/sr,
            rms=float(np.sqrt(np.mean(native*native))),late_template_match=match(native)))
    rows.append(row)
    envelope=rmsblocks(bus)
    np.savetxt(out/f'{name}-bus-envelope.csv',np.column_stack((np.arange(len(envelope))*.01,envelope)),
               delimiter=',',header='pcm_elapsed_s,rms',comments='')

width,height=1600,180+len(rows)*75
im=Image.new('RGB',(width,height),'white');d=ImageDraw.Draw(im)
font=ImageFont.load_default(size=18);small=ImageFont.load_default(size=14)
d.text((30,20),'Actual ending-source and recorder timings relative to actual game_over',fill='black',font=font)
d.text((30,48),'Controlled collision fixtures; milliseconds on performance.now clock. Blue=source start/end; red=explicit stop; green=recorder stop.',fill='black',font=small)
left=300;scale=140
for second in range(9):
    x=left+second*scale;d.line((x,90,x,height-45),fill='#dddddd');d.text((x-8,70),str(second)+'s',fill='black',font=small)
for i,row in enumerate(rows):
    y=110+i*75;d.text((20,y),row['name'],fill='black',font=small)
    x1=left+row['ending_start_ms']/1000*scale;x2=left+row['ending_end_ms']/1000*scale
    d.line((x1,y+12,x2,y+12),fill='#1976b6',width=6)
    for t in row['ending_stop_ms']:
        x=left+t/1000*scale;d.line((x,y,x,y+27),fill='#b62239',width=3)
    for t in row['recorder_stop_ms']:
        if t>8500:continue
        x=left+t/1000*scale;d.line((x,y,x,y+27),fill='#20814b',width=3)
    d.text((left,y+32),f"Start {row['ending_start_ms']:.1f}ms; ended {row['ending_end_ms']:.1f}ms; first recorder stop {row['recorder_stop_ms'][0]:.1f}ms",fill='black',font=small)
d.text((30,height-30),'Callback observations have scheduling latency. No natural-career, device-output, full-phrase or fidelity-pass claim.',fill='black',font=small)
im.save(out/'timing.png')
im=Image.new('RGB',(1600,130+len(rows)*110),'white');d=ImageDraw.Draw(im)
d.text((25,15),'Measured bus PCM RMS envelopes (10ms windows, no silence synthesized)',fill='black',font=font)
d.text((25,43),'Horizontal axis is elapsed captured PCM, not game_over wall time. Rival includes handoff before final loss. Display floor -100dBFS.',fill='black',font=small)
for i,row in enumerate(rows):
    vals=np.loadtxt(out/f"{row['name']}-bus-envelope.csv",delimiter=',',skiprows=1)
    y=85+i*110;d.text((15,y),row['name'],fill='black',font=small)
    for dbval in [0,-50,-100]:
        yy=y-dbval*.65;d.line((300,yy,1500,yy),fill='#dddddd')
    pts=[(300+min(t,10)*120,y-min(0,max(-100,20*np.log10(max(v,1e-15))))*.65) for t,v in vals]
    d.line(pts,fill='#007f80',width=2)
    for t in [0,2,4,6,8,10]:d.text((300+t*120,y+70),str(t)+'s',fill='black',font=small)
im.save(out/'bus-envelopes.png')
if any(any(e['kind']=='source_ended' for e in r['high_score_events']) for r in rows):
    im=Image.new('RGB',(1500,150+len(rows)*110),'white');d=ImageDraw.Draw(im)
    d.text((25,15),'Enter results: source playback continues after native recording stops',fill='black',font=font)
    d.text((25,45),'Blue=game-over source; rust=name-entry source; green=recorder stop. Actual callback observations, relative to game_over.',fill='black',font=small)
    for t in range(11):
        xx=250+t*115;d.line((xx,85,xx,im.height-30),fill='#dddddd');d.text((xx-5,65),str(t)+'s',fill='black',font=small)
    for i,row in enumerate(rows):
        y=100+i*110;d.text((15,y),row['name'],fill='black',font=small)
        d.line((250+row['ending_start_ms']*.115,y+5,250+row['ending_end_ms']*.115,y+5),fill='#1976b6',width=5)
        starts=[e for e in row['high_score_events'] if e['kind']=='source_start']
        ends=[e for e in row['high_score_events'] if e['kind']=='source_ended']
        if starts and ends:
            d.line((250+starts[0]['sinceFinalLossMs']*.115,y+25,250+ends[0]['sinceFinalLossMs']*.115,y+25),fill='#ae4e28',width=5)
            d.text((250,y+50),f"Name-entry ended {ends[0]['sinceFinalLossMs']:.1f}ms; recorder stopped {row['recorder_stop_ms'][0]:.1f}ms",fill='black',font=small)
        xx=250+row['recorder_stop_ms'][0]*.115;d.line((xx,y-5,xx,y+40),fill='#20814b',width=3)
    im.save(out/'high-score-tail.png')
analysis=dict(source_sha256=sha(source),reference_pcm_sha256=sha(out/'reference-48000.f32le'),
    input_results_sha256=sha(run/'results.json'),analysis_method_sha256=sha(__file__),commands=commands,
    settings=dict(pcm='mono f32le',sample_rate=sr,envelope_window_samples=480,template_source_interval_s=[4.8,5.8],
      template_method='maximum normalized sliding correlation over windows above 1e-8 of max window energy; exact dot/norm recomputed at peak; least-squares gain; not pass/fail; periodic material can be ambiguous'),
    cases=rows,limitations=['Bus excludes recorder-only 23Hz keepalive; native WebM includes it.',
      'PCM start is callback-buffer capture boundary, not sample-exact final loss.',
      'Codec delay/resampling affect native correlation. No loudness normalization applied.',
      'Restart intentionally removes late template; best correlation there is not evidence of a complete cue.',
      'Spectral structure and energy cannot alone prove musical phrase completeness.'])
(out/'analysis.json').write_text(json.dumps(analysis,indent=2)+'\n')
(out/'analyze-ending-audio.py').write_bytes(Path(__file__).read_bytes())
(out/'SHA256SUMS').write_text(''.join(f'{sha(p)}  {p.name}\n' for p in sorted(out.iterdir()) if p.is_file()))
print(json.dumps([dict(name=r['name'],start_ms=r['ending_start_ms'],end_ms=r['ending_end_ms'],margin_ms=r['recorder_minus_ending_ms'],bus_match=r['bus_late_template_match']['normalized_correlation']) for r in rows],indent=2))
