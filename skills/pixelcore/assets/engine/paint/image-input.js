// Seori image-first experiment: deterministic RGBA -> mask -> PixelBuf.
// No recognition model, no automatic depth or intrinsic-image estimation.
// Shape matches form-shape.js; alpha is thresholded, seed mode uses 4-connected RGB flood fill.
export function extractImageShape(rgba,width,height,options={}) {
  if (!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>16777216||rgba.length!==width*height*4) throw new Error("Invalid RGBA dimensions");
  const box=options.box??[0,0,width,height], [x,y,w,h]=box;
  if (box.length!==4||!box.every(Number.isInteger)||x<0||y<0||w<1||h<1||x+w>width||y+h>height) throw new Error("Invalid bounding box");
  const threshold=options.alpha??128, tolerance=options.tolerance??45, seed=options.seed;
  if (!Number.isFinite(threshold)||threshold<1||threshold>255||!Number.isFinite(tolerance)||tolerance<0||tolerance>442) throw new Error("Invalid threshold or tolerance");
  const mode=options.mode??"alpha";
  if (!["alpha","seed"].includes(mode)) throw new Error("Unknown extraction mode");
  const mask=new Uint8Array(w*h), offset=(i)=>((y+Math.floor(i/w))*width+x+i%w)*4;
  if(mode==="alpha") {
    for(let i=0;i<mask.length;i++) if(rgba[offset(i)+3]>=threshold) mask[i]=1;
  } else {
    if(!Array.isArray(seed)||seed.length!==2||!seed.every(Number.isInteger)||seed[0]<x||seed[0]>=x+w||seed[1]<y||seed[1]>=y+h) throw new Error("Seed must lie inside box");
    const start=(seed[1]-y)*w+seed[0]-x, s=offset(start);
    if(rgba[s+3]<threshold) throw new Error("Transparent seed");
    const queue=new Int32Array(w*h);let head=0,tail=1;
    queue[0]=start;mask[start]=1;
    const visit=(j)=>{
      if(mask[j]) return;
      const p=offset(j);
      if(rgba[p+3]<threshold) return;
      const d=(rgba[p]-rgba[s])**2+(rgba[p+1]-rgba[s+1])**2+(rgba[p+2]-rgba[s+2])**2;
      if(d<=tolerance*tolerance){mask[j]=1;queue[tail++]=j;}
    };
    while(head<tail){
      const i=queue[head++];
      if(i%w>0)visit(i-1);
      if(i%w<w-1)visit(i+1);
      if(i>=w)visit(i-w);
      if(i+w<mask.length)visit(i+w);
    }
  }
  let left=w,top=h,right=-1,bottom=-1,count=0,sx=0,sy=0;
  for(let i=0;i<mask.length;i++)if(mask[i]){
    const u=i%w,v=Math.floor(i/w);
    left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,v);bottom=Math.max(bottom,v);
    count++;sx+=u+x;sy+=v+y;
  }
  if(!count)throw new Error("No foreground pixels");
  const tw=right-left+1,th=bottom-top+1,m=new Uint8Array(tw*th),pixels=new Uint8Array(tw*th*4);
  for(let v=0;v<th;v++)for(let u=0;u<tw;u++){
    const i=(top+v)*w+left+u,j=v*tw+u;
    if(!mask[i])continue;
    m[j]=1;const p=offset(i);for(let c=0;c<4;c++)pixels[j*4+c]=rgba[p+c];
  }
  return {shape:{x:x+left,y:y+top,w:tw,h:th,m,f:null},rgba:pixels,count,centroid:[sx/count,sy/count]};
}

export function paintImageShape(pb,asset,options={}){
  const {shape,rgba}=asset;
  const dx=options.dx??0,dy=options.dy??0,z=options.z??0.5,mode=options.mode??"unlit";
  if(!Number.isInteger(dx)||!Number.isInteger(dy)||!Number.isFinite(z)||z<0||z>=0.97||!["unlit","albedo"].includes(mode))throw new Error("Invalid paint options");
  // Import is explicit: existing lighting is not automatically removed.
  pb.brush({z,occ:options.occ??0,emis:0,nx:0,ny:0,mat:mode==="unlit"?{unlit:true}:null,ao:0,ztest:true});
  for(let j=0;j<shape.m.length;j++)if(shape.m[j]){
    const p=j*4;pb.put(shape.x+dx+j%shape.w,shape.y+dy+Math.floor(j/shape.w),(rgba[p]<<16)|(rgba[p+1]<<8)|rgba[p+2]);
  }
}
