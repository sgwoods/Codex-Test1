'use strict';
// Frozen human movement oracle from 3439042e, before extraction. Do not retune.
module.exports = function legacyMovement(p, manualAxis, heldMs, dt, hw) {
  const precisionWindow=p.manualTapWindow*1000;
  const reverseWindow=p.manualReverseWindow*1000;
  const reversing=manualAxis&&Math.sign(p.vx)!==0&&Math.sign(p.vx)!==Math.sign(manualAxis);
  const precisionMove=!!manualAxis&&(heldMs>0&&heldMs<=precisionWindow||reversing&&heldMs<=reverseWindow);
  const targetSpeed=precisionMove?p.manualTapSpeed:p.s;
  const targetVx=manualAxis*targetSpeed;
  const blend=Math.min(1,(manualAxis?p.accel:p.decel)*dt);
  p.vx+=(targetVx-p.vx)*blend;
  if(!manualAxis&&Math.abs(p.vx)<8)p.vx=0;
  p.x=Math.max(hw+2,Math.min(280-hw-2,p.x+p.vx*dt));
  if((p.x<=hw+2&&p.vx<0)||(p.x>=280-hw-2&&p.vx>0))p.vx=0;
  return p;
};
