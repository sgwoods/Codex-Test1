'use strict';

function observe(state,previous){
  const elapsed=previous && state.simT-previous.simT;
  return state.e.filter(e=>e.hp>0).map(e=>{
    const old=previous && previous.stage===state.stage && elapsed>0 && elapsed<=.05 &&
      previous.e.find(o=>o.id===e.id && o.hp>0 && o.dive===e.dive && o.form===e.form);
    const valid=old && Math.hypot(e.x-old.x,e.y-old.y)<=32;
    return {...e,vx:valid?(e.x-old.x)/elapsed:0,vy:valid?(e.y-old.y)/elapsed:0};
  });
}

function brake(runtime,state,previous,name,preferred,dt,padded=false,joint=false,guard=false){
  const pro=padded && name==='professional';
  const hp=runtime.playerBox();
  const threats=observe(state,previous).map(e=>{
    const box=runtime.bodyBox(state,e);
    return {...e,w:hp.w+box.w,h:hp.h+box.h,pad:pro?12:0,turnable:pro};
  });
  for(const b of state.eb)threats.push({...b,w:hp.w,h:hp.h,pad:pro?8:0});
  // Repeat only the current tick length. Re-plan after every observation.
  let directAxis=preferred,bestDirect=-Infinity,hasClearPath=false;
  function clearance(axis){
    let p=state.p,nearest=Infinity,physical=Infinity,direct=Infinity,slowing=Infinity;
    for(let i=1;i<=Math.ceil(.12/dt);i++){
      p=runtime.advance(p,name,axis,dt);
      const t=i*dt;
      for(const h of threats){
        // A body can reverse laterally; a bullet stays ballistic.
        const dx=h.turnable?Math.abs(p.x-h.x)-Math.abs(h.vx)*t-h.w:
          Math.abs(p.x-h.x-h.vx*t)-h.w;
        const dy=Math.abs(p.y-h.y-h.vy*t)-h.h;
        const gap=Math.max(dx,dy);
        nearest=Math.min(nearest,gap-h.pad);
        physical=Math.min(physical,gap);
        if(joint){
          const x=h.x+h.vx*t;
          // A body may slow anywhere between observed velocity and a stop.
          direct=Math.min(direct,Math.max(Math.abs(p.x-x)-h.w,dy));
          if(guard){
            const distance=h.turnable?
              Math.max(0,Math.min(h.x,x)-p.x,p.x-Math.max(h.x,x)):Math.abs(p.x-x);
            slowing=Math.min(slowing,Math.max(distance-h.w,dy));
          }
        }
      }
    }
    if(guard)direct=(direct+slowing)/2;
    if(physical>=0)hasClearPath=true;
    if(joint && direct>bestDirect+1e-9){directAxis=axis;bestDirect=direct;}
    // A predicted contact must rank below any physically clear path.
    return pro && physical<0?physical-12:nearest;
  }
  let axis=preferred,best=clearance(axis);
  if(best>=0)return axis;
  for(const choice of [0,-preferred]){
    const gap=clearance(choice);
    if(gap>best+1e-9){axis=choice;best=gap;}
    if(!pro && best>=0)break;
  }
  // Only use the fallback when every axis intersects the reversal envelope.
  return joint && !hasClearPath?directAxis:axis;
}
module.exports={observe,brake};
