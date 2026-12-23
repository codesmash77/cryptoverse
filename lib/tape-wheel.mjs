// Pure wheel decision for the market tape. The page remains native outside it.
export function tapeWheelTarget({left,max,width,deltaX,deltaY,deltaMode=0,modified=false,nested=false}){
  if(modified||nested||!Number.isFinite(left)||!Number.isFinite(max)||max<=1||!Number.isFinite(deltaX)||!Number.isFinite(deltaY)||deltaY===0||Math.abs(deltaX)>.1)return null;
  const factor=deltaMode===1?16:deltaMode===2?Math.max(1,width):1;
  const target=Math.max(0,Math.min(max,left+deltaY*factor));
  return Math.abs(target-left)>.5?target:null;
}
