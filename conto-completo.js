(()=>{
 'use strict';
 const target=document.getElementById('accountChart'),readout=document.getElementById('accountLabel');
 const data=JSON.parse(target.dataset.points),buttons=document.querySelectorAll('[data-trace]');
 const time=d=>Date.parse(d+'T00:00:00Z')/86400000;
 const first=time(data[0][0]),last=time(data.at(-1)[0]),number=(n,d=2)=>n.toLocaleString('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d});
 const date=d=>d.split('-').reverse().join('/');
 let col=1,selected=data.length-1,points=[];
 function draw(){
  const W=target.clientWidth,H=W<530?208:246,L=W<400?59:74,R=22,T=18,B=H-35;
  const values=data.map(r=>r[col]*(col===2?100:1)),low=Math.min(...values),high=Math.max(...values);
  const step=Math.pow(10,Math.floor(Math.log10(Math.max(.001,high-low)/4)));
  const inc=Math.max(1,Math.ceil((high-low)/4/step))*step;
  const start=Math.floor(low/inc)*inc,stop=Math.max(start+inc,Math.ceil(high/inc)*inc);
  const y=v=>B-(B-T)*(v-start)/(stop-start),x=t=>L+(W-L-R)*(time(t)-first)/Math.max(1,last-first);
  let svg='<svg role="img" aria-label="'+(col===1?'Valore del conto in euro':'XIRR annuo in percentuale')+'" viewBox="0 0 '+W+' '+H+'">';
  for(let j=0;j<=Math.round((stop-start)/inc);j++){
   const val=start+j*inc;
   svg+='<path d="M'+L+' '+y(val)+' H'+(W-R)+'" stroke="#35584a" stroke-dasharray="3 5"/><text x="'+(L-8)+'" y="'+(y(val)+4)+'" text-anchor="end">'+number(val,col===2?2:0)+(col===2?'%':'')+'</text>';
  }
  points=data.map((r,i)=>[x(r[0]),y(values[i])]);
  const font=W<430?10:12;
  points.forEach(([px,py],i)=>{
    if(i>0){
     const prev=points[i-1],gap=time(data[i][0])-time(data[i-1][0])>1;
     svg+='<path d="M'+prev.join(' ')+' L'+px+' '+py+'" fill="none" stroke="#80eeb3" stroke-width="2.8"'+(gap?' stroke-dasharray="5 6"':'')+'/>';
    }
    const label=date(data[i][0]).slice(0,5);
    svg+='<text x="'+px+'" y="'+(H-9)+'" text-anchor="middle" style="font-size:'+font+'px">'+(W<380?label.slice(0,2):label)+'</text>';
  });
  points.forEach(([px,py],i)=>{svg+='<circle cx="'+px+'" cy="'+py+'" r="4.3" stroke="#183c2b" stroke-width="1.5" fill="#9affc2"/>'});
  target.innerHTML=svg+'<g id="acctPointer"><line y1="'+T+'" y2="'+B+'" stroke="#8cc7a7" stroke-dasharray="3 4"/><circle fill="#ffda99" stroke="#193b2e" stroke-width="2.5" r="7"/></g></svg>';
  select(selected);
 }
 function select(i){
  selected=Math.max(0,Math.min(i,data.length-1));
  const [day,value,rate]=data[selected],marker=document.getElementById('acctPointer');
  marker.setAttribute('transform','translate('+points[selected][0]+' 0)');
  marker.lastChild.setAttribute('cy',points[selected][1]);
  readout.innerHTML='<span>'+date(day)+'</span><span>Valore <b>'+number(value)+' €</b></span><span>XIRR annuo <b>'+number(rate*100)+'%</b></span>';
 }
 function pointer(e){
  const px=e.clientX-target.getBoundingClientRect().left;
  const i=points.reduce((best,p,j)=>Math.abs(p[0]-px)<Math.abs(points[best][0]-px)?j:best,0);
  if(i!==selected)select(i)
 }
 target.addEventListener('pointermove',pointer);target.addEventListener('pointerdown',pointer);
 target.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();select(e.key==='Home'?0:e.key==='End'?data.length-1:selected+(e.key==='ArrowRight'?1:-1))}});
 buttons.forEach(b=>b.onclick=()=>{col=Number(b.dataset.trace);buttons.forEach(t=>t.setAttribute('aria-pressed',String(t===b)));draw()});
 draw();if(window.ResizeObserver)new ResizeObserver(draw).observe(target);else window.addEventListener('resize',draw)
})();