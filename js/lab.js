/* ChipSchool lab: levels, gate editor, simulator, grader (TAP-02 model) */
{
if(document.getElementById("levels")){

const L=[
 {id:'not',name:'NOT',ins:['A'],outs:['Y'],f:v=>[1-v[0]],teach:'Make Y the opposite of A. One NAND is enough.',hint:'Feed A into both inputs of one NAND.',best:1},
 {id:'and',name:'AND',ins:['A','B'],outs:['Y'],f:v=>[v[0]&v[1]],teach:'Y is 1 only when A and B are both 1.',hint:'NAND(A,B), then invert it with a second NAND.',best:2},
 {id:'or',name:'OR',ins:['A','B'],outs:['Y'],f:v=>[v[0]|v[1]],teach:'Y is 1 when either input is 1.',hint:'g1=NAND(A,A), g2=NAND(B,B), g3=NAND(g1,g2).',best:3},
 {id:'xor',name:'XOR',ins:['A','B'],outs:['Y'],f:v=>[v[0]^v[1]],teach:'Y is 1 when the inputs differ: the four-NAND puzzle.',hint:'g1=NAND(A,B); g2=NAND(A,g1); g3=NAND(B,g1); g4=NAND(g2,g3).',best:4},
 {id:'half',name:'Half adder',ins:['A','B'],outs:['Sum','Carry'],f:v=>[v[0]^v[1],v[0]&v[1]],teach:'Add two bits. Outputs are the last two gates: Sum, then Carry.',hint:'Build XOR, then NAND(A,B) inverted as the last gate.',best:5},
 {id:'mux',name:'Multiplexer',ins:['S','A','B'],outs:['Y'],f:v=>[v[0]?v[2]:v[1]],teach:'When S is 0, Y follows A; when S is 1, Y follows B.',hint:'g1=NAND(S,S); g2=NAND(A,g1); g3=NAND(B,S); g4=NAND(g2,g3).',best:4},
 {id:'full',name:'Full adder',ins:['A','B','Cin'],outs:['Sum','Cout'],f:v=>{const s=v[0]+v[1]+v[2];return[s&1,s>>1]},teach:'Add three bits: the adder inside every processor.',hint:'Nine NANDs: XOR(A,B), XOR with Cin, Cout from the two first-stage gates.',best:9},
 {id:'mem',name:'1-bit memory',ins:['D'],outs:['Q'],seq:[1,0,1,1,0,0,1],teach:'Each beat, Q shows what D was on the beat before.',hint:'One LATCH whose D is the input D.',best:1}
];
const $=id=>document.getElementById(id);
let save={};try{save=JSON.parse(localStorage.getItem('chipschool2')||'{}')}catch(e){}
const persist=()=>{try{localStorage.setItem('chipschool2',JSON.stringify(save))}catch(e){}};
save.done=save.done||{};save.c=save.c||{};
if(!save.cur){save.cur='xor';save.c.xor=[{op:'NAND',a:2,b:3},{op:'NAND',a:2,b:4},{op:'NAND',a:3,b:4},{op:'NAND',a:5,b:6}]}
/* A teacher's assignment arrives as ?as=<level,level>&cls=<name>&few=1 (made on the Teach page). It is kept in
   this browser until the student hides it, and opens on its first level not yet passed. */
(()=>{let q;try{q=new URLSearchParams(location.search)}catch(e){return}const as=q.get('as');if(!as)return;
  const lv=as.split(',').map(s=>s.trim()).filter(id=>L.some(l=>l.id===id));if(!lv.length)return;
  save.asg={lv,cls:(q.get('cls')||'').slice(0,40),few:q.get('few')==='1'};
  const next=lv.find(id=>!save.done[id])||lv[0];if(!q.get('c'))save.cur=next;
  if(!q.get('c'))try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}})();
/* A shared circuit arrives as ?c=<level>.<TAP-02 hex>. A NAND may read constants, inputs or earlier gates (as in the
   editor); a LATCH may read any signal. The student's own circuit for that level is kept to restore. */
(()=>{let p;try{p=new URLSearchParams(location.search).get('c')}catch(e){}if(!p)return;const m=/^([a-z]+)\.([0-9a-f]{0,1400})$/i.exec(p),lv=m&&L.find(l=>l.id===m[1]);if(!lv)return;
  const h=(m[2].match(/../g)||[]).map(x=>parseInt(x,16)),g=[];let i=0;const r3=k=>h[k]<<16|h[k+1]<<8|h[k+2];
  while(i<h.length){const lim=2+lv.ins.length+g.length;if(h[i]===0&&i+7<=h.length){const a=r3(i+1),c=r3(i+4);if(a>=lim||c>=lim)return;g.push({op:'NAND',a,b:c});i+=7}else if(h[i]===1&&i+4<=h.length){g.push({op:'LATCH',a:r3(i+1)});i+=4}else return}
  const all=2+lv.ins.length+g.length;if(!g.length||g.length>64||g.some(x=>x.a>=all))return;
  const mine=save.c[lv.id];save.bak=save.bak||{};if(!save.bak[lv.id]&&mine&&mine.length&&JSON.stringify(mine)!==JSON.stringify(g))save.bak[lv.id]=mine
  save.c[lv.id]=g;save.cur=lv.id;window.__shared=lv;
  try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}})();
let cur=L.find(l=>l.id===save.cur)||L[0],gates=[],selRow=1,lastGates=0,wasOk=null;
const nIn=()=>cur.ins.length;
const sigName=i=>i===0?'0':i===1?'1':i<2+nIn()?cur.ins[i-2]:'g'+(i-1-nIn());
function sim(inp,state){const a=[0,1,...inp];let k=0;const ns=[];
  for(const g of gates){if(g.op==='NAND')a.push(1-((a[g.a]??0)&(a[g.b]??0)));else a.push(state[k++]??0)}
  k=0;for(const g of gates)if(g.op==='LATCH')ns[k++]=a[g.a]??0;
  return{a,out:a.slice(a.length-cur.outs.length),ns}}
function vectors(){const n=nIn(),r=[];for(let x=0;x<1<<n;x++)r.push(cur.ins.map((_,i)=>(x>>(n-1-i))&1));return r}
function grade(){
  if(gates.length<cur.outs.length)return{rows:[],ok:false,why:'Add at least '+cur.outs.length+' gate'+(cur.outs.length>1?'s':'')+' to see the truth table.'};
  const rows=[];let ok=true;const z=()=>gates.filter(g=>g.op==='LATCH').map(()=>0);
  if(cur.seq){let st=z(),prev=0;cur.seq.forEach((d,t)=>{const r=sim([d],st);st=r.ns;const exp=[t?prev:0];prev=d;const pass=r.out[0]===exp[0];ok=ok&&pass;rows.push({inp:[d],out:r.out,exp,pass,a:r.a,beat:t})})}
  else for(const v of vectors()){const r=sim(v,z()),exp=cur.f(v),pass=r.out.every((o,i)=>o===exp[i]);ok=ok&&pass;rows.push({inp:v,out:r.out,exp,pass,a:r.a})}
  return{rows,ok}}
function encode(){const b=[];const w=v=>b.push(v>>16&255,v>>8&255,v&255);for(const g of gates){if(g.op==='NAND'){b.push(0);w(g.a);w(g.b)}else{b.push(1);w(g.a)}}return b}
const hx=b=>b.map(x=>x.toString(16).padStart(2,'0')).join('');
function renderAsg(){const bar=$('asgBar'),a=save.asg;if(!bar)return;bar.hidden=!a;if(!a)return;
  const ok=id=>save.done[id]!=null&&(!a.few||save.done[id]<=L.find(l=>l.id===id).best),n=a.lv.filter(ok).length;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  bar.innerHTML=`<b>Assignment${a.cls?' · '+esc(a.cls):''}</b><span>${a.lv.map(id=>`<button type="button" data-l="${id}" class="${ok(id)?'is-ok':''}">${esc(L.find(l=>l.id===id).name)}</button>`).join('')}</span><span class="lab-asg__n">${n} of ${a.lv.length} passed${a.few?', fewest gates asked':''}. ${n===a.lv.length?'Use Copy link on each level and send the links to your teacher.':'Pass each one, then use Copy link and send it to your teacher.'}</span><button type="button" class="lab-asg__x" data-asg-hide aria-label="Hide the assignment">Hide</button>`}
function renderLevels(){renderAsg();$('levels').innerHTML=L.map((l,i)=>`<li class="${save.done[l.id]?'done':''}${save.asg&&save.asg.lv.includes(l.id)?' asg':''}"><button type="button" data-l="${l.id}" aria-current="${l===cur}"><span class="n">${String(i+1).padStart(2,'0')}</span>${l.name}<small>${l.best} gate${l.best>1?'s':''}</small></button></li>`).join('')}
function opts(sel,max,any){let s='';const lim=any?2+nIn()+gates.length:max;for(let i=0;i<lim;i++)s+=`<option value="${i}"${i===sel?' selected':''}>${sigName(i)}</option>`;return s}
function renderGates(){const first=gates.length-cur.outs.length;
  $('gates').innerHTML=gates.length?gates.map((g,j)=>{const idx=2+nIn()+j,out=j>=first;
    return `<div class="lab-row${out?' out':''}"><code>g${j+1}</code><label class="lab-f"><span>Gate</span><select data-j="${j}" data-k="op"><option${g.op==='NAND'?' selected':''}>NAND</option><option${g.op==='LATCH'?' selected':''}>LATCH</option></select></label><label class="lab-f"><span>${g.op==='LATCH'?'D':'In 1'}</span><select data-j="${j}" data-k="a">${opts(g.a,idx,g.op==='LATCH')}</select></label>${g.op==='NAND'?`<label class="lab-f"><span>In 2</span><select data-j="${j}" data-k="b">${opts(g.b,idx)}</select></label>`:''}<button type="button" data-del="${j}" aria-label="Remove g${j+1}">Remove</button></div>`}).join(''):'<p class="lab-rule">No gates yet. Add a NAND to start.</p>';
  $('rule').textContent='The last '+(cur.outs.length>1?cur.outs.length+' gates drive '+cur.outs.join(' and '):'gate drives '+cur.outs[0])+'.'}
const RED='#e3241b',INK='#f0efed',BG='#1b1b1b',OFF='#3d3d3d';
function draw(res){const s=$('sch');const W=s.clientWidth,H=s.clientHeight;if(!W)return;const n=nIn(),a=(res.rows[selRow]||res.rows[0]||{}).a||[];
  const depth=[0,0,...cur.ins.map(()=>0)];gates.forEach(g=>depth.push(g.op==='LATCH'?1:1+Math.max(depth[g.a]??0,depth[g.b]??0)));
  const D=Math.max(1,...depth)+1,cols={},pos=[],X=d=>48+(W-110)*d/D;
  cur.ins.forEach((_,i)=>pos[2+i]={x:X(0),y:H*(i+1)/(n+1)});
  gates.forEach((g,j)=>{const d=depth[2+n+j];(cols[d]=cols[d]||[]).push(2+n+j)});
  for(const d in cols)cols[d].forEach((idx,k,arr)=>pos[idx]={x:X(+d),y:H*(k+1)/(arr.length+1)});
  pos[0]={x:X(0),y:H-12};pos[1]={x:X(0),y:12};
  const col=i=>a[i]?RED:OFF;let w='',g='';
  gates.forEach((gt,j)=>{const idx=2+n+j,p=pos[idx];[gt.a,gt.op==='NAND'?gt.b:null].forEach((src,q)=>{if(src==null||!pos[src])return;const sp=pos[src],ty=p.y+(gt.op==='NAND'?(q?8:-8):0),mx=(sp.x+p.x-20)/2;w+=`<path class="${a[src]?'w1':'w0'}" d="M${sp.x+14} ${sp.y}C${mx} ${sp.y} ${mx} ${ty} ${p.x-20} ${ty}" fill="none" stroke="${col(src)}" stroke-width="${a[src]?2.4:1.4}"/>`});
    const out=j>=gates.length-cur.outs.length;
    g+=gt.op==='NAND'?`<path d="M${p.x-20} ${p.y-16}h12a16 16 0 0 1 0 32h-12z" fill="${BG}" stroke="${INK}" stroke-width="1.4"/><circle cx="${p.x+12}" cy="${p.y}" r="3.5" fill="${BG}" stroke="${INK}" stroke-width="1.4"/>`:`<rect x="${p.x-20}" y="${p.y-16}" width="32" height="32" fill="${BG}" stroke="${INK}" stroke-width="1.4"/><text x="${p.x-4}" y="${p.y+4}" font-size="11" text-anchor="middle" fill="${INK}">L</text>`;
    g+=`<text x="${p.x-4}" y="${p.y-23}" font-size="11" font-style="italic" font-family="Bodoni Moda, serif" text-anchor="middle" fill="#8f8d88">g${j+1}</text>`;
    if(out){const nm=cur.outs[j-(gates.length-cur.outs.length)];g+=`<path class="${a[idx]?'w1':'w0'}" d="M${p.x+16} ${p.y}H${W-50}" stroke="${col(idx)}" stroke-width="2.4"/><circle class="out-dot" cx="${W-44}" cy="${p.y}" r="5" fill="${col(idx)}"/><text x="${W-34}" y="${p.y+6}" font-size="17" font-family="Bodoni Moda, serif" fill="${INK}">${nm}</text>`}});
  cur.ins.forEach((nm,i)=>{const p=pos[2+i];g+=`<circle cx="${p.x}" cy="${p.y}" r="6" fill="${col(2+i)}" stroke="${INK}" stroke-width="1"/><text x="${p.x-14}" y="${p.y+6}" font-size="17" font-family="Bodoni Moda, serif" text-anchor="end" fill="${INK}">${nm}</text>`});
  s.innerHTML=w+g;flow()}
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;let flowAnim=null;
function flow(){if(still||!window.anime)return;if(flowAnim)flowAnim.pause();const hot=document.querySelectorAll('#sch .w1');if(!hot.length)return;
  hot.forEach(h=>h.style.strokeDasharray='6 9');
  flowAnim=anime({targets:hot,strokeDashoffset:[30,0],easing:'linear',duration:600,loop:4,complete:()=>hot.forEach(h=>{h.style.strokeDashoffset='';h.style.strokeDasharray=''})})}
function celebrate(){if(still||!window.anime)return;
  anime({targets:'#sch .out-dot',r:[5,11,5],duration:700,easing:'easeOutElastic(1, .5)'});
  anime({targets:'#verdict',translateY:[10,0],opacity:[0,1],duration:600,easing:'easeOutCubic'});
  anime({targets:'#tt tbody tr',backgroundColor:['rgba(227,36,27,.22)','rgba(227,36,27,0)'],delay:anime.stagger(70),duration:900,easing:'easeOutQuad'})}
function popNew(){if(still||!window.anime)return;const rows=document.querySelectorAll('#gates .lab-row');const r=rows[rows.length-1];if(r)anime({targets:r,translateX:[-12,0],opacity:[0,1],duration:420,easing:'easeOutCubic'})}
function render(){const res=grade();renderGates();
  $('lvTitle').textContent=cur.name;$('lvTeach').textContent=cur.teach;
  const hd=cur.seq?['Beat',...cur.ins]:cur.ins;
  $('tt').innerHTML=res.rows.length?`<table><thead><tr>${hd.map(h=>`<th>${h}</th>`).join('')}${cur.outs.map(o=>`<th>${o}</th>`).join('')}<th>Want</th></tr></thead><tbody>${res.rows.map((r,i)=>`<tr data-r="${i}" class="${i===selRow?'sel':''}">${cur.seq?`<td>${r.beat+1}</td>`:''}${r.inp.map(v=>`<td class="${v?'v1':''}">${v}</td>`).join('')}${r.out.map(v=>`<td class="${r.pass?(v?'v1':''):'bad'}">${v}</td>`).join('')}<td>${r.exp.join('')}</td></tr>`).join('')}</tbody></table>`:`<p class="lab-rule">${res.why}</p>`;
  const bad=res.rows.filter(r=>!r.pass).length;
  $('verdict').textContent=res.ok?(gates.length<=cur.best?'Passed, with the fewest gates.':'Passed. The best answer uses '+cur.best+'; you used '+gates.length+'.'):(res.rows.length?bad+' row'+(bad>1?'s':'')+' wrong, underlined.':'');
  if(res.ok)save.done[cur.id]=Math.min(save.done[cur.id]??Infinity,gates.length);
  const b=encode();$('hex').textContent=b.length?'Netlist, '+b.length+' bytes: 0x'+hx(b):'';
  window.ChipLab={level:cur.id,name:cur.name,ok:res.ok,bytes:b,nIn:nIn(),nOut:cur.outs.length,nand:gates.filter(g=>g.op==='NAND').length,latch:gates.filter(g=>g.op==='LATCH').length,gates:gates.length,best:cur.best,done:{...save.done},levels:L.map(l=>({id:l.id,name:l.name,best:l.best}))};
  window.dispatchEvent(new CustomEvent('lab:state',{detail:window.ChipLab}));
  $('restore').hidden=!(save.bak&&save.bak[cur.id]);
  save.c[cur.id]=gates;save.cur=cur.id;persist();renderLevels();draw(res);
  if(gates.length>lastGates)popNew();lastGates=gates.length;if(res.ok&&wasOk===false)celebrate();wasOk=res.ok}
function setLevel(l){cur=l;gates=(save.c[l.id]||[]).map(g=>({...g}));lastGates=gates.length;wasOk=null;selRow=0;render()}
$('levels').onclick=e=>{const b=e.target.closest('[data-l]');if(b)setLevel(L.find(l=>l.id===b.dataset.l))};
$('asgBar').onclick=e=>{if(e.target.closest('[data-asg-hide]')){delete save.asg;persist();renderLevels();const f=$('levels').querySelector('[aria-current=true]');if(f)f.focus();return}const b=e.target.closest('[data-l]');if(b)setLevel(L.find(l=>l.id===b.dataset.l))};
$('gates').onchange=e=>{const t=e.target,j=+t.dataset.j,k=t.dataset.k;if(k==='op'){gates[j].op=t.value;if(t.value==='NAND')gates[j].b=gates[j].b??2}else gates[j][k]=+t.value;render()};
$('gates').onclick=e=>{const d=e.target.dataset.del;if(d!=null){gates.splice(+d,1);const lim=2+nIn()+gates.length;gates.forEach(g=>{if(g.a>=lim)g.a=2;if(g.b>=lim)g.b=2});render()}};
$('addNand').onclick=()=>{gates.push({op:'NAND',a:2,b:Math.min(3,1+nIn())});render()};
$('addLatch').onclick=()=>{gates.push({op:'LATCH',a:2});render()};
$('reset').onclick=()=>{gates=[];render()};
$('hint').onclick=()=>{$('rule').textContent='Hint: '+cur.hint};
$('share').onclick=async()=>{const u=location.origin+location.pathname+'?c='+cur.id+'.'+hx(encode())+'#lab';
  try{await navigator.clipboard.writeText(u);$('rule').textContent='Link copied. Anyone who opens it gets this circuit in the '+cur.name+' level.'}
  catch(e){$('rule').textContent='Copy this link: '+u}};
$('tt').onclick=e=>{const r=e.target.closest('[data-r]');if(r){selRow=+r.dataset.r;render()}};
new ResizeObserver(()=>draw(grade())).observe($('sch'));
setLevel(cur);selRow=1;render();
$('restore').onclick=()=>{const bak=save.bak&&save.bak[cur.id];if(!bak)return;gates=bak.map(g=>({...g}));delete save.bak[cur.id];render();$('share').focus();$('rule').textContent='Your own '+cur.name+' circuit is back.'};
if(window.__shared){const lv=window.__shared;$('rule').textContent='Opened a shared '+lv.name+' circuit.'+(save.bak&&save.bak[lv.id]?' Your own one is kept: use Restore my circuit.':'')}


}
}
