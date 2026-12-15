/* Small native-SVG plotting and control helpers. No network requests or libraries. */
(function(){
 const NS='http://www.w3.org/2000/svg';
 function node(tag,attrs,parent){const e=document.createElementNS(NS,tag);Object.entries(attrs||{}).forEach(([k,v])=>{if((k==='stroke'||k==='fill')&&String(v).indexOf('var(')===0)e.style[k]=String(v);else e.setAttribute(k,String(v));});if(parent)parent.appendChild(e);return e;}
 function txt(parent,x,y,s,attrs={}){const e=node('text',{x,y,...attrs},parent);e.textContent=s;return e;}
 function niceTicks(a,b,count=5){const raw=(b-a)/count,p=Math.pow(10,Math.floor(Math.log10(Math.abs(raw)||1))),q=raw/p;const step=(q<1.5?1:q<3.5?2:q<7.5?5:10)*p;let out=[];for(let v=Math.ceil(a/step-1e-8)*step;v<=b+step*1e-8;v+=step)out.push(Math.abs(v)<step*1e-8?0:v);return out;}
 function fmt(v,d=2){return Number(v).toFixed(d).replace(/\.00$/,'').replace(/(\.\d*[1-9])0+$/,'$1');}
 function chart(id,cfg){
  const svg=typeof id==='string'?document.getElementById(id):id;if(!svg)return;
  const W=760,H=360,L=66,R=22,T=22,B=54, PW=W-L-R,PH=H-T-B;
  const xmin=cfg.xMin,xmax=cfg.xMax,ymin=cfg.yMin,ymax=cfg.yMax;
  const X=x=>L+(x-xmin)/(xmax-xmin)*PW, Y=y=>T+(ymax-y)/(ymax-ymin)*PH;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','img');svg.setAttribute('aria-label',cfg.aria||'Interactive mathematical plot');svg.innerHTML='';
  const defs=node('defs',{},svg),clip=node('clipPath',{id:'clip-'+svg.id},defs);node('rect',{x:L,y:T,width:PW,height:PH},clip);
  const gx=cfg.xTicks||niceTicks(xmin,xmax,6),gy=cfg.yTicks||niceTicks(ymin,ymax,5);
  gy.forEach(v=>{const y=Y(v);node('line',{x1:L,y1:y,x2:W-R,y2:y,stroke:'var(--grid)','stroke-width':1},svg);txt(svg,L-10,y+4,fmt(v,2),{'text-anchor':'end','font-size':12,fill:'var(--muted)'});});
  gx.forEach(v=>{const x=X(v);node('line',{x1:x,y1:T,x2:x,y2:H-B,stroke:'var(--grid2)','stroke-width':1},svg);txt(svg,x,H-B+22,fmt(v,2),{'text-anchor':'middle','font-size':12,fill:'var(--muted)'});});
  const y0=(ymin<=0&&ymax>=0)?Y(0):H-B, x0=(xmin<=0&&xmax>=0)?X(0):L;
  node('line',{x1:L,y1:y0,x2:W-R,y2:y0,stroke:'var(--axis)','stroke-width':1.25},svg);
  node('line',{x1:x0,y1:T,x2:x0,y2:H-B,stroke:'var(--axis)','stroke-width':1.25},svg);
  txt(svg,L+PW/2,H-9,cfg.xLabel||'x',{'text-anchor':'middle','font-size':13,fill:'var(--axlab)'});
  const yl=txt(svg,16,T+PH/2,cfg.yLabel||'y',{'text-anchor':'middle','font-size':13,fill:'var(--axlab)'});yl.setAttribute('transform',`rotate(-90 16 ${T+PH/2})`);
  (cfg.refs||[]).forEach(r=>{if(r.y!==undefined){const y=Y(r.y);node('line',{x1:L,y1:y,x2:W-R,y2:y,stroke:r.color||'var(--purple)','stroke-width':1.6,'stroke-dasharray':r.dash||'5 5'},svg);if(r.label)txt(svg,W-R-4,y-5,r.label,{'text-anchor':'end','font-size':11,fill:r.color||'var(--purple)'});}});
  const g=node('g',{'clip-path':`url(#clip-${svg.id})`},svg);
  (cfg.series||[]).forEach(s=>{
   const color=s.color||'var(--blue)';
   if(s.type==='stems'||s.type==='dots'){
    (s.data||[]).forEach(p=>{const x=X(p[0]),y=Y(p[1]);if(s.type==='stems'){node('line',{x1:x,y1:Y(s.baseline!==undefined?s.baseline:ymin),x2:x,y2:y,stroke:color,'stroke-width':s.width||2},g);}node('circle',{cx:x,cy:y,r:s.type==='dots'?3.4:3,fill:s.fill||color,stroke:s.stroke||color,'stroke-width':1},g);});
   }else{
    let d='',on=false;const n=s.samples||700;
    for(let i=0;i<=n;i++){const x=xmin+(xmax-xmin)*i/n;let y;try{y=s.fn(x);}catch(_){y=NaN;}if(!Number.isFinite(y)){on=false;continue;}const px=X(x),py=Y(y);if(!on){d+=`M${px.toFixed(2)},${py.toFixed(2)}`;on=true;}else d+=` L${px.toFixed(2)},${py.toFixed(2)}`;}
    node('path',{d,fill:'none',stroke:color,'stroke-width':s.width||2.5,'stroke-dasharray':s.dash||'','stroke-linejoin':'round','stroke-linecap':'round'},g);
   }
  });
  const leg=document.getElementById(cfg.legendId||'legend');if(leg){leg.innerHTML='';(cfg.series||[]).forEach(s=>{if(!s.label)return;const span=document.createElement('span'),sw=document.createElement('i');sw.className='swatch';sw.style.background=s.color||'var(--blue)';if(s.dash)sw.style.background=`repeating-linear-gradient(90deg,${s.color||'var(--blue)'} 0 5px,transparent 5px 8px)`;span.append(sw,document.createTextNode(s.label));leg.appendChild(span);});}
 }
 function bind(update){const controls=[...document.querySelectorAll('[data-control]')];function run(){const vals={};controls.forEach(c=>{vals[c.id]=c.type==='range'?Number(c.value):c.value;const o=document.getElementById(c.dataset.output||c.id+'-value');if(o)o.textContent=c.dataset.display?c.dataset.display.replace('{v}',c.value):c.type==='range'?fmt(Number(c.value),c.dataset.digits?Number(c.dataset.digits):2):c.options[c.selectedIndex]?.text||c.value;});update(vals);}controls.forEach(c=>c.addEventListener(c.tagName==='SELECT'?'change':'input',run));run();}
 function metric(id,value){const e=document.getElementById(id);if(e)e.textContent=value;}
 window.FourierLab={chart,bind,metric,fmt};
})();
