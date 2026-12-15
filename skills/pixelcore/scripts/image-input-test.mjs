import {extractImageShape,paintImageShape} from '../assets/engine/paint/image-input.js';
function selftest(extractImageShape,paintImageShape){
  const assert=(v,msg)=>{if(!v)throw new Error(msg)};
  const img=new Uint8Array(5*4*4);
  const put=(x,y,r,g,b,a)=>img.set([r,g,b,a],(y*5+x)*4);
  put(1,1,200,20,10,255);put(2,1,200,20,10,255);put(1,2,200,20,10,255);put(4,3,200,20,10,255);put(2,2,0,0,0,0);
  const a=extractImageShape(img,5,4);assert(a.count===4&&a.shape.x===1&&a.shape.y===1&&a.shape.w===4&&a.shape.h===3,"alpha trim");
  const s=extractImageShape(img,5,4,{mode:"seed",seed:[1,1],tolerance:0});assert(s.count===3&&s.shape.w===2&&s.shape.h===2&&s.shape.m[3]===0,"seed connectivity and hole");
  assert(Math.abs(s.centroid[0]-4/3)<1e-8,"centroid");
  const cropped=extractImageShape(img,5,4,{box:[4,3,1,1]});assert(cropped.count===1&&cropped.shape.x===4,"box");
  let failed=false;try{extractImageShape(img,5,4,{mode:"seed",seed:[0,0]})}catch{failed=true}assert(failed,"transparent seed rejected");
  failed=false;try{extractImageShape(img,5,4,{box:[5,0,1,1]})}catch{failed=true}assert(failed,"invalid box rejected");
  const drawn=[];let brush;paintImageShape({brush(v){brush=v},put(...v){drawn.push(v)}},s,{dx:2,dy:3});assert(drawn.length===3&&drawn[0][0]===3&&drawn[0][1]===4&&drawn[0][2]===0xc8140a&&brush.mat.unlit,"paint adapter");
  return "7 checks passed (synthetic RGBA + mock PixelBuf)";
}
console.log(selftest(extractImageShape,paintImageShape));
