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
/* What each level teaches, in plain words, and two practice challenges the lab checks by itself once the level
   passes. A challenge test gets the gates and b (the first gate's signal number) and looks at the circuit itself. */
const readBy=(G,s)=>G.filter(g=>g.a===s||(g.op==='NAND'&&g.b===s)).length;
const deps=(G,b,j,seen=new Set())=>{const g=G[j];if(!g||seen.has(j))return seen;seen.add(j);if(g.op==='NAND')[g.a,g.b].forEach(s=>{if(s>=b)deps(G,b,s-b,seen)});return seen};
const LEARN={
 not:{obj:'Turn a signal upside down.',why:'A NAND gives 0 only when both of its inputs are 1. Feed it the same signal twice and it only ever sees 1 and 1, or 0 and 0, so it flips that signal.',
  ch:[['Pass with one gate',(G)=>G.length<=1],['Use the constant 1 instead of reading A twice',(G)=>G.some(g=>g.op==='NAND'&&((g.a===2&&g.b===1)||(g.a===1&&g.b===2)))]]},
 and:{obj:'Make Y 1 only when both conditions hold.',why:'NAND is AND with a NOT on the end. Put a second NAND after it, used as an inverter, and the two NOTs cancel.',
  ch:[['Pass with two gates',(G)=>G.length<=2],['Make the last gate an inverter: both inputs on the same wire',(G)=>{const g=G[G.length-1];return g&&g.op==='NAND'&&g.a===g.b}]]},
 or:{obj:'Make Y 1 when either condition holds.',why:'De Morgan\'s law: A OR B is the same as NOT(NOT A AND NOT B). Invert each input, then NAND the two, and you have OR.',
  ch:[['Pass with three gates',(G)=>G.length<=3],['Invert both inputs before combining them',(G)=>G.some(g=>g.op==='NAND'&&g.a===2&&g.b===2)&&G.some(g=>g.op==='NAND'&&g.a===3&&g.b===3)]]},
 xor:{obj:'Detect a difference between two signals.',why:'XOR is 1 when the inputs differ. The neat way uses one NAND(A, B) and feeds its result to two other gates, one per input. One shared gate does the work of two.',
  ch:[['Pass with four gates',(G)=>G.length<=4],['Share one gate: read the same gate\'s output in two places',(G,b)=>G.some((_,j)=>readBy(G,b+j)>=2)]]},
 half:{obj:'Add two bits.',why:'In binary, 1 + 1 = 10: a sum of 0 and a carry of 1. Sum is XOR and Carry is AND, and the two can share the first NAND.',
  ch:[['Pass with five gates',(G)=>G.length<=5],['Let Sum and Carry share a gate',(G,b)=>{const n=G.length,s=deps(G,b,n-2),c=deps(G,b,n-1);return[...s].some(j=>c.has(j))}]]},
 mux:{obj:'Choose which signal reaches the output.',why:'When S is 0, A should pass; when S is 1, B should. Gate A with NOT S, gate B with S, and combine the two. In NANDs that is four gates.',
  ch:[['Pass with four gates',(G)=>G.length<=4],['Use S both plain and inverted',(G)=>readBy(G,2)>=2&&G.some(g=>g.op==='NAND'&&g.a===2&&g.b===2)]]},
 full:{obj:'Add three bits: the cell every adder is made of.',why:'Two half adders in a row: add A and B, then add Cin to that sum. The carry out is 1 if either step carried.',
  ch:[['Pass with twelve gates or fewer',(G)=>G.length<=12],['Pass with nine gates, the fewest',(G)=>G.length<=9]]},
 mem:{obj:'Remember one bit for one beat.',why:'A LATCH stores what its D input was on the beat before and shows it now. Chains of them are registers; grids of them are memory.',
  ch:[['Pass with one gate',(G)=>G.length<=1],['Pass with no NAND at all',(G)=>G.every(g=>g.op==='LATCH')]]},
};
const $=id=>document.getElementById(id);
let save={};try{save=JSON.parse(localStorage.getItem('chipschool2')||'{}')}catch(e){}
const persist=()=>{try{localStorage.setItem('chipschool2',JSON.stringify(save))}catch(e){}};
save.done=save.done||{};save.c=save.c||{};
if(!save.cur){save.cur='xor';save.c.xor=[{op:'NAND',a:2,b:3},{op:'NAND',a:2,b:4},{op:'NAND',a:3,b:4},{op:'NAND',a:5,b:6}];save.demoXor=true}
/* real activity only: what the student did, with the date (for streaks, the daily challenge and the Progress page) */
const logEv=(t,d)=>{save.log=save.log||[];save.log.push({t,lv:cur.id,at:Date.now(),...d});if(save.log.length>300)save.log.splice(0,save.log.length-300)};
const isDemo=()=>cur.id==='xor'&&save.demoXor;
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
  save.c[lv.id]=g;save.cur=lv.id;window.__shared=lv;if(lv.id==='xor')delete save.demoXor;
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
/* Why a circuit fails, in words: the first wrong row traced back through the gate that drives the output, then
   what is structurally off (an input never read, a gate whose output goes nowhere, a gate reading a constant). */
function explain(res){if(!res.rows.length||res.ok)return'';const b=base(),nOut=cur.outs.length,first=gates.length-nOut,notes=[];
  const r=res.rows.find(x=>!x.pass),k=r.out.findIndex((o,i)=>o!==r.exp[i]),j=first+k,g=gates[j],v=s=>r.a[s]??0;
  const ins=cur.seq?`On beat ${r.beat+1}, with D = ${r.inp[0]}`:`When ${cur.ins.map((n,i)=>`${n} = ${r.inp[i]}`).join(', ')}`;
  let line=`${ins}, ${cur.name} wants ${cur.outs[k]} = ${r.exp[k]}, but your circuit gives ${r.out[k]}.`;
  if(g)line+=g.op==='NAND'?` ${cur.outs[k]} comes from g${j+1} = NAND(${sigName(g.a)}, ${sigName(g.b)}) = NAND(${v(g.a)}, ${v(g.b)}) → ${v(b+j)}.`:` ${cur.outs[k]} comes from g${j+1}, a LATCH: it shows what its D (${sigName(g.a)}) was on the beat before.`;
  const reads=new Set();gates.forEach(x=>{reads.add(x.a);if(x.op==='NAND')reads.add(x.b)});
  cur.ins.forEach((n,i)=>{if(!reads.has(2+i))notes.push(`${n} is never read, but ${cur.outs.length>1?'the outputs depend':cur.outs[0]+' depends'} on it.`)});
  gates.forEach((x,q)=>{if(q<first&&!reads.has(b+q))notes.push(`g${q+1}'s output goes nowhere, so it cannot change the result.`)});
  gates.forEach((x,q)=>{if(x.op==='NAND'&&(x.a===0||x.b===0))notes.push(`g${q+1} reads the constant 0, so it always gives 1.`)});
  return`<p>${line}</p>${notes.slice(0,3).map(n=>`<p class="lab-why__n">${n}</p>`).join('')}<p class="lab-why__h">Stuck? <button type="button" data-hint>Get a hint</button></p>`}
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
/* ---------- the canvas: a live schematic you can edit by hand ----------
   Gates keep their place as g.x/g.y (fractions of the canvas); gates without one are laid out by depth.
   Wires are dragged from any source (an input pin, a constant, a gate's output) to a gate's input, or the other
   way round; a gate's output dragged to an output pin makes it that output. After every edit the list is put
   back into TAP-02 order by normalize(): NANDs after what they read, the output gates last. */
const RED='#e3241b',INK='#f0efed',BG='#1b1b1b',OFF='#3d3d3d';
let sel=null,drag=null,P=[],geom={W:0,H:0};
const base=()=>2+nIn();
function layout(W,H){const n=nIn(),b=base();
  const depth=[0,0,...cur.ins.map(()=>0)];gates.forEach(g=>depth.push(g.op==='LATCH'?1:1+Math.max(depth[g.a]??0,depth[g.b]??0)));
  const D=Math.max(1,...depth)+1,cols={},pos=[],X=d=>70+(W-190)*d/D;
  cur.ins.forEach((_,i)=>pos[2+i]={x:46,y:H*(i+1)/(n+1)});
  pos[1]={x:46,y:16};pos[0]={x:46,y:H-16};
  gates.forEach((g,j)=>{if(g.x!=null)return;const d=Math.max(1,depth[b+j]);(cols[d]=cols[d]||[]).push(b+j)});
  for(const d in cols)cols[d].forEach((idx,k,arr)=>pos[idx]={x:X(+d),y:H*(k+1)/(arr.length+1)});
  gates.forEach((g,j)=>{if(g.x!=null)pos[b+j]={x:Math.max(60,Math.min(W-100,g.x*W)),y:Math.max(26,Math.min(H-26,g.y*H))}});
  return pos}
const outPin=(k,W,H)=>({x:W-46,y:H*(k+1)/(cur.outs.length+1)});
// where a wire leaves a source, and where it enters a gate input
const srcPt=(s,pos)=>{const b=base(),p=pos[s];if(s>=b){const g=gates[s-b];return{x:p.x+(g.op==='NAND'?16:12),y:p.y}}return{x:p.x+(s<2?7:7),y:p.y}};
const inPt=(j,q,pos)=>{const p=pos[base()+j];return gates[j].op==='NAND'?{x:p.x-20,y:p.y+(q==='b'?8:-8)}:{x:p.x-20,y:p.y}};
const curve=(a,b)=>{const mx=(a.x+b.x)/2;return`M${a.x} ${a.y}C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`};
function draw(res){const s=$('sch');const W=s.clientWidth,H=s.clientHeight;if(!W)return;geom={W,H};const n=nIn(),b=base(),a=(res.rows[selRow]||res.rows[0]||{}).a||[];
  const pos=P=layout(W,H),col=i=>a[i]?RED:OFF,nOut=cur.outs.length,first=gates.length-nOut;let w='',g='',hit='';
  // grid of fine dots, like an engineering pad
  g+=`<defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#2a2a2a"/></pattern></defs><rect class="bg" width="${W}" height="${H}" fill="url(#dots)"/>`;
  gates.forEach((gt,j)=>{['a',gt.op==='NAND'?'b':null].forEach(q=>{if(!q)return;const src=gt[q];if(src==null||!pos[src])return;const d=curve(srcPt(src,pos),inPt(j,q,pos)),on=sel&&sel.t==='w'&&sel.j===j&&sel.q===q;
    w+=`<path class="wire ${a[src]?'w1':'w0'}${on?' is-sel':''}" d="${d}" fill="none" stroke="${on?'#ff6a5f':col(src)}" stroke-width="${a[src]?2.4:1.4}"/>`;
    hit+=`<path class="wire-hit" data-j="${j}" data-q="${q}" d="${d}" fill="none" stroke="transparent" stroke-width="12"/>`})});
  // output pins, and the wire from each output gate
  cur.outs.forEach((nm,k)=>{const op=outPin(k,W,H),j=first+k,live=first>=0&&gates[j],v=live?a[b+j]:0;
    if(live)w+=`<path class="${v?'w1':'w0'}" d="${curve(srcPt(b+j,pos),{x:op.x-7,y:op.y})}" fill="none" stroke="${col(b+j)}" stroke-width="2.4"/>`;
    g+=`<g class="pin-out" data-o="${k}"><circle class="out-dot${v?' on':''}" cx="${op.x}" cy="${op.y}" r="7" fill="${v?RED:BG}" stroke="${v?RED:INK}" stroke-width="1.4"/>${v?`<circle cx="${op.x}" cy="${op.y}" r="14" fill="${RED}" opacity=".18"/>`:''}<text x="${op.x+14}" y="${op.y+6}" font-size="17" font-family="Bodoni Moda, serif" fill="${INK}">${nm}</text></g>`});
  gates.forEach((gt,j)=>{const idx=b+j,p=pos[idx],isSel=sel&&sel.t==='g'&&sel.j===j,stroke=isSel?'#ff6a5f':INK,out=j>=first;
    g+=`<g class="gate${isSel?' is-sel':''}${out?' is-out':''}" data-j="${j}" tabindex="-1">`;
    g+=gt.op==='NAND'?`<path d="M${p.x-20} ${p.y-16}h12a16 16 0 0 1 0 32h-12z" fill="${BG}" stroke="${stroke}" stroke-width="${isSel?2:1.4}"/><circle cx="${p.x+12}" cy="${p.y}" r="3.5" fill="${BG}" stroke="${stroke}" stroke-width="1.4"/>`:`<rect x="${p.x-20}" y="${p.y-16}" width="32" height="32" fill="${BG}" stroke="${stroke}" stroke-width="${isSel?2:1.4}"/><text x="${p.x-4}" y="${p.y+4}" font-size="11" text-anchor="middle" fill="${INK}">L</text>`;
    g+=`<text x="${p.x-4}" y="${p.y-23}" font-size="11" font-style="italic" font-family="Bodoni Moda, serif" text-anchor="middle" fill="${out?'#ff6a5f':'#8f8d88'}">g${j+1}</text></g>`;
    // ports: inputs on the left, the output on the right
    (gt.op==='NAND'?['a','b']:['a']).forEach(q=>{const ip=inPt(j,q,pos);g+=`<circle class="port in" data-j="${j}" data-q="${q}" cx="${ip.x}" cy="${ip.y}" r="5"/>`});
    const op=srcPt(idx,pos);g+=`<circle class="port out" data-s="${idx}" cx="${op.x}" cy="${op.y}" r="5"/>`});
  // sources: the inputs (click one to flip it) and the two constants
  cur.ins.forEach((nm,i)=>{const p=pos[2+i];g+=`<g class="src in-pin" data-s="${2+i}" data-i="${i}"><circle cx="${p.x}" cy="${p.y}" r="8" fill="${col(2+i)}" stroke="${INK}" stroke-width="1"/><text x="${p.x-15}" y="${p.y+6}" font-size="17" font-family="Bodoni Moda, serif" text-anchor="end" fill="${INK}">${nm}</text><circle class="port out" data-s="${2+i}" cx="${p.x+7}" cy="${p.y}" r="5"/></g>`});
  [1,0].forEach(c=>{const p=pos[c];g+=`<g class="src const" data-s="${c}"><rect x="${p.x-7}" y="${p.y-7}" width="14" height="14" fill="${c?RED:BG}" stroke="${INK}" stroke-width="1"/><text x="${p.x-14}" y="${p.y+4}" font-size="11" font-family="JetBrains Mono, monospace" text-anchor="end" fill="#8f8d88">${c}</text><circle class="port out" data-s="${c}" cx="${p.x+7}" cy="${p.y}" r="5"/></g>`});
  s.innerHTML=w+hit+g+'<path id="tmpw" fill="none" stroke="#ff6a5f" stroke-width="1.6" stroke-dasharray="4 4" d=""/>';flow()}

/* TAP-02 order: a NAND comes after the gates it reads; the output gates come last, in output order. `outs` names
   which gates are the outputs (indices into gs). Returns the reordered list, or an error a student can act on. */
function normalize(gs,outs){const b=base(),n=gs.length,outSet=new Set(outs);
  const dep=gs.map(g=>g.op==='NAND'?[g.a,g.b].filter(s=>s>=b).map(s=>s-b):[]);
  for(let j=0;j<n;j++)if(!outSet.has(j))for(const d of dep[j])if(outSet.has(d))return{err:`g${j+1} reads the gate that drives ${cur.outs[outs.indexOf(d)]}. In TAP-02 the output gates come last, so no other gate can read them. Use a second gate for that signal instead.`};
  for(let k=0;k<outs.length;k++)for(const d of dep[outs[k]]){const kd=outs.indexOf(d);if(kd>k)return{err:`${cur.outs[k]} reads ${cur.outs[kd]}, but ${cur.outs[k]} comes first in the output order. Swap which gate drives each output.`}}
  const order=[],done=new Array(n).fill(false),seen=new Array(n).fill(false);let loop=false;
  const visit=j=>{if(done[j]||loop)return;if(seen[j]){loop=true;return}seen[j]=true;for(const d of dep[j])visit(d);done[j]=true;order.push(j)};
  for(let j=0;j<n;j++)if(!outSet.has(j))visit(j);outs.forEach(visit);
  if(loop)return{err:'That makes a loop: a NAND would read its own result in the same moment. Loops need a LATCH, which hands on the value from the beat before.'};
  const at=new Array(n);order.forEach((old,k)=>at[old]=k);const map=s=>s<b?s:b+at[s-b];
  return{gates:order.map(old=>{const g={...gs[old],a:map(gs[old].a)};if(g.op==='NAND')g.b=map(gs[old].b);return g})}}
const outsNow=()=>gates.length>=cur.outs.length?cur.outs.map((_,k)=>gates.length-cur.outs.length+k):[];

/* ---------- history: every edit can be undone ---------- */
const hist={};const H_=()=>hist[cur.id]||(hist[cur.id]={back:[],fwd:[]});
function snap(){if(cur.id==='xor')delete save.demoXor;const h=H_();h.back.push(JSON.stringify(gates));if(h.back.length>100)h.back.shift();h.fwd=[]}
function undo(){const h=H_();if(!h.back.length)return say('Nothing to undo.');h.fwd.push(JSON.stringify(gates));gates=JSON.parse(h.back.pop());sel=null;render();say('Undone.')}
function redo(){const h=H_();if(!h.fwd.length)return say('Nothing to redo.');h.back.push(JSON.stringify(gates));gates=JSON.parse(h.fwd.pop());sel=null;render();say('Redone.')}
function say(t){$('rule').textContent=t}
function apply(next,msg){if(next.err){say(next.err);return false}snap();gates=next.gates;render();if(msg)say(msg);return true}
function removeGate(j){const b=base(),gs=gates.filter((_,k)=>k!==j).map(g=>{const f=s=>s===b+j?0:s>b+j?s-1:s;const r={...g,a:f(g.a)};if(g.op==='NAND')r.b=f(g.b);return r});
  snap();gates=gs;sel=null;render();say(`Removed g${j+1}. Anything that read it now reads the constant 0.`)}
// a new gate goes last, so it becomes the (last) output, as the lab teaches: "the last gate drives Y"
function addGate(op,x,y){const g={op,a:2,b:Math.min(3,1+nIn())};if(op==='LATCH')delete g.b;if(x!=null){g.x=x;g.y=y}
  return apply({gates:[...gates,g]})}
function connect(s,j,q){const gs=gates.map(g=>({...g}));gs[j][q]=s;return apply(normalize(gs,outsNow()),`g${j+1} now reads ${sigName(s)}.`)}
function setOutput(gj,k){const outs=outsNow();if(!outs.length)return say(`Add ${cur.outs.length} gate${cur.outs.length>1?'s':''} first.`);
  const o=outs.slice(),prev=o.indexOf(gj);if(prev>=0){o[prev]=o[k]}o[k]=gj;
  return apply(normalize(gates.map(g=>({...g})),o),`${cur.outs[k]} now comes from that gate.`)}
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
  if(res.ok&&!isDemo())save.done[cur.id]=Math.min(save.done[cur.id]??Infinity,gates.length);
  // goal, how it works, and the challenges (checked by the lab once the level passes; a done challenge stays done)
  const ln=LEARN[cur.id],lw=$('learn');if(ln&&lw){save.ch=save.ch||{};const had=new Set(save.ch[cur.id]||[]),got=new Set(had);
    if(res.ok&&!isDemo())ln.ch.forEach(([,t],i)=>{try{if(t(gates,base()))got.add(i)}catch(e){}});save.ch[cur.id]=[...got];
    [...got].filter(i=>!had.has(i)).forEach(i=>logEv('ch',{i}));
    const h=`<p class="lab-learn__obj"><b>Goal</b>${ln.obj}</p><details class="lab-learn__why"><summary>How it works</summary><p>${ln.why}</p></details><ul class="lab-learn__ch" aria-label="Challenges">${ln.ch.map(([t],i)=>`<li class="${got.has(i)?'is-done':''}${got.has(i)&&!had.has(i)?' is-new':''}"><i aria-hidden="true"></i>${t}<span class="visually-hidden">${got.has(i)?' (done)':' (not yet)'}</span></li>`).join('')}</ul>`;
    if(lw.dataset.h!==h){const open=lw.querySelector('details')&&lw.querySelector('details').open;lw.innerHTML=h;lw.dataset.h=h;if(open)lw.querySelector('details').open=true;
      if([...got].some(i=>!had.has(i)))say(`Challenge done: ${ln.ch[[...got].find(i=>!had.has(i))][0]}.`)}}
  const why=$('why');if(why){const h=explain(res);if(why.innerHTML!==h)why.innerHTML=h;why.hidden=!h}
  const b=encode();$('hex').textContent=b.length?'Netlist, '+b.length+' bytes: 0x'+hx(b):'';
  window.ChipLab={level:cur.id,name:cur.name,ok:res.ok,bytes:b,nIn:nIn(),nOut:cur.outs.length,nand:gates.filter(g=>g.op==='NAND').length,latch:gates.filter(g=>g.op==='LATCH').length,gates:gates.length,best:cur.best,done:{...save.done},levels:L.map(l=>({id:l.id,name:l.name,best:l.best}))};
  window.dispatchEvent(new CustomEvent('lab:state',{detail:window.ChipLab}));
  $('restore').hidden=!(save.bak&&save.bak[cur.id]);
  save.c[cur.id]=gates;save.cur=cur.id;persist();renderLevels();draw(res);
  if(gates.length>lastGates)popNew();lastGates=gates.length;if(res.ok&&wasOk===false){celebrate();try{dispatchEvent(new CustomEvent('lab:pass',{detail:{id:cur.id,name:cur.name,g:gates.length,best:cur.best,demo:isDemo(),url:location.origin+location.pathname+'?c='+cur.id+'.'+hx(encode())+'#lab'}}))}catch(e){}if(!isDemo()){logEv('pass',{g:gates.length});persist()}}wasOk=res.ok;
  if(isDemo()&&res.ok)$('verdict').textContent='This is a worked example. Change it, or clear it and build your own, to count it.'}
// hints come in three steps: an idea, a start, then the full answer, so a student can stop as soon as it clicks
const STEPS={not:['A NAND gives 0 only when both of its inputs are 1.','What does a NAND do when both of its inputs are the same signal?'],
 and:['NAND is AND with a NOT on the end.','You built NOT in level 1: one NAND with both inputs tied together. Put one after NAND(A,B).'],
 or:['De Morgan: A OR B is the same as NOT(NOT A AND NOT B).','Invert A and invert B first, each with one NAND. Then one NAND joins them.'],
 xor:['Start with g1 = NAND(A,B). It is 0 only when both inputs are 1.','Next, NAND A with g1, and NAND B with g1. One last NAND joins those two.'],
 half:['Sum is XOR (level 4). Carry is AND (level 2).','The first gate of XOR is NAND(A,B). Invert it with one more NAND for Carry, and make that the last gate.'],
 mux:['Use two paths: one lets A through when S is 0, the other lets B through when S is 1.','You need NOT S first: g1 = NAND(S,S). Then g2 = NAND(A,g1) and g3 = NAND(B,S).'],
 full:['A full adder is two half adders: add A and B, then add Cin to the result.','XOR(A,B) takes four NANDs. Keep its first gate, NAND(A,B): Cout needs it at the end.'],
 mem:['A LATCH remembers its input for one beat.','You do not need any NAND for this one.']};
let hintAt=0;
function hintBtn(){const b=$('hint');b.textContent=hintAt===0?'Show hint':hintAt<3?`Next hint (${hintAt + 1} of 3)`:'Hint shown';b.disabled=hintAt>=3}
function nextHint(){if(hintAt>=3)return;hintAt++;const s=[...(STEPS[cur.id]||[]),cur.hint];say(`Hint ${hintAt} of 3: `+s[hintAt-1]);hintBtn()}
function setLevel(l){hintAt=0;hintBtn();sel=null;drag=null;cur=l;gates=(save.c[l.id]||[]).map(g=>({...g}));lastGates=gates.length;wasOk=null;selRow=0;render()}
$('levels').onclick=e=>{const b=e.target.closest('[data-l]');if(b)setLevel(L.find(l=>l.id===b.dataset.l))};
$('asgBar').onclick=e=>{if(e.target.closest('[data-asg-hide]')){delete save.asg;persist();renderLevels();const f=$('levels').querySelector('[aria-current=true]');if(f)f.focus();return}const b=e.target.closest('[data-l]');if(b)setLevel(L.find(l=>l.id===b.dataset.l))};
$('gates').onchange=e=>{const t=e.target,j=+t.dataset.j,k=t.dataset.k;snap();if(k==='op'){gates[j].op=t.value;if(t.value==='NAND')gates[j].b=gates[j].b??2;else delete gates[j].b}else gates[j][k]=+t.value;render()};
$('gates').onclick=e=>{const d=e.target.dataset.del;if(d!=null)removeGate(+d)};
// a click adds the part at the end; a drag from the same button drops it where you let go (see the palette below)
$('addNand').onclick=()=>addGate('NAND');
$('addLatch').onclick=()=>addGate('LATCH');
$('reset').onclick=()=>{if(!gates.length)return;snap();gates=[];sel=null;render();say('Cleared. Undo brings it back.')};
$('hint').onclick=nextHint;
$('share').onclick=async()=>{const u=location.origin+location.pathname+'?c='+cur.id+'.'+hx(encode())+'#lab';
  try{await navigator.clipboard.writeText(u);$('rule').textContent='Link copied. Anyone who opens it gets this circuit in the '+cur.name+' level.'}
  catch(e){$('rule').textContent='Copy this link: '+u}};
$('tt').onclick=e=>{const r=e.target.closest('[data-r]');if(r){selRow=+r.dataset.r;render()}};
new ResizeObserver(()=>draw(grade())).observe($('sch'));
setLevel(cur);selRow=1;render();
$('restore').onclick=()=>{const bak=save.bak&&save.bak[cur.id];if(!bak)return;gates=bak.map(g=>({...g}));delete save.bak[cur.id];render();$('share').focus();$('rule').textContent='Your own '+cur.name+' circuit is back.'};
if(window.__shared){const lv=window.__shared;$('rule').textContent='Opened a shared '+lv.name+' circuit.'+(save.bak&&save.bak[lv.id]?' Your own one is kept: use Restore my circuit.':'')}

/* ---------- canvas interaction (pointer: mouse, pen and touch) ---------- */
const svg=$('sch');
const svgPt=e=>{const r=svg.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
const under=e=>document.elementFromPoint(e.clientX,e.clientY);
svg.addEventListener('pointerdown',e=>{if(e.button>0)return;const t=e.target,p=svgPt(e);
  const port=t.closest('.port'),gate=t.closest('.gate'),pin=t.closest('.pin-out'),wire=t.closest('.wire-hit'),src=t.closest('.src');
  if(port&&port.classList.contains('out'))drag={k:'wire',from:+port.dataset.s,x0:p.x,y0:p.y,pin:src&&src.classList.contains('in-pin')?+src.dataset.i:null};
  else if(port)drag={k:'wireBack',j:+port.dataset.j,q:port.dataset.q,x0:p.x,y0:p.y};
  else if(pin)drag={k:'outBack',o:+pin.dataset.o,x0:p.x,y0:p.y};
  else if(src&&src.classList.contains('in-pin'))drag={k:'wire',from:+src.dataset.s,x0:p.x,y0:p.y,pin:+src.dataset.i};
  else if(gate){const j=+gate.dataset.j,gp=P[base()+j];drag={k:'move',j,dx:p.x-gp.x,dy:p.y-gp.y,x0:p.x,y0:p.y,snapped:false}}
  else if(wire){sel={t:'w',j:+wire.dataset.j,q:wire.dataset.q};draw(grade());say(`Wire into g${sel.j+1} selected. Press Delete to remove it, or drag a new one onto that input.`);return}
  else{if(sel){sel=null;draw(grade())}return}
  svg.setPointerCapture(e.pointerId);e.preventDefault();svg.closest('.lab').focus({preventScroll:true})});
svg.addEventListener('pointermove',e=>{if(!drag)return;const p=svgPt(e),moved=Math.hypot(p.x-drag.x0,p.y-drag.y0)>4;if(moved)drag.moved=true;
  if(drag.k==='move'&&drag.moved){if(!drag.snapped){snap();drag.snapped=true}const g=gates[drag.j];g.x=Math.max(.04,Math.min(.92,(p.x-drag.dx)/geom.W));g.y=Math.max(.05,Math.min(.95,(p.y-drag.dy)/geom.H));draw(grade());return}
  if(drag.moved&&drag.k!=='move'){const a=drag.k==='wire'?srcPt(drag.from,P):drag.k==='wireBack'?inPt(drag.j,drag.q,P):outPin(drag.o,geom.W,geom.H);const tw=$('tmpw');
    if(tw)tw.setAttribute('d',drag.k==='wire'?curve(a,p):curve(p,a))}});
svg.addEventListener('pointerup',e=>{const d=drag;drag=null;if(!d)return;const tw=$('tmpw');if(tw)tw.setAttribute('d','');
  if(!d.moved){ // a click
    if(d.k==='move'){sel=sel&&sel.t==='g'&&sel.j===d.j?null:{t:'g',j:d.j};draw(grade());if(sel)say(`g${d.j+1} selected. Drag it to move, press Delete to remove it.`);return}
    if(d.pin!=null)return flipInput(d.pin);
    return}
  if(d.k==='move'){save.c[cur.id]=gates;persist();return}
  const t=under(e),port=t&&t.closest('.port'),pin=t&&t.closest('.pin-out'),src=t&&t.closest('.src');
  if(d.k==='wire'){
    if(port&&port.classList.contains('in'))return connect(d.from,+port.dataset.j,port.dataset.q);
    if(pin){if(d.from<base())return say('An output pin takes a gate. Drag from a gate\'s output (its right side) to '+cur.outs[+pin.dataset.o]+'.');return setOutput(d.from-base(),+pin.dataset.o)}
    return say('Drop the wire on a gate\'s input, on its left side.')}
  if(d.k==='wireBack'){const s=port&&port.classList.contains('out')?+port.dataset.s:src?+src.dataset.s:null;
    if(s!=null)return connect(s,d.j,d.q);return say('Drop it on a source: an input, a constant, or a gate\'s output.')}
  if(d.k==='outBack'){if(port&&port.classList.contains('out')&&+port.dataset.s>=base())return setOutput(+port.dataset.s-base(),d.o);return say('Drop it on a gate\'s output, on its right side.')}});
svg.addEventListener('pointercancel',()=>{drag=null;const tw=$('tmpw');if(tw)tw.setAttribute('d','')});
// input switches: clicking A flips A and shows that row of the truth table
function flipInput(i){if(cur.seq)return say('In the memory level the beats come from the table: click a beat to see it.');
  const r=grade().rows[selRow]||grade().rows[0];if(!r)return say('Add a gate first.');
  const want=r.inp.slice();want[i]^=1;const k=vectors().findIndex(v=>v.every((b,q)=>b===want[q]));if(k>=0){selRow=k;render();say(`${cur.ins[i]} is now ${want[i]}.`)}}
// palette: drag a part from the toolbar onto the canvas
document.querySelectorAll('[data-add]').forEach(btn=>btn.addEventListener('pointerdown',e=>{if(e.button>0)return;const op=btn.dataset.add;let ghost=null,moved=false;const x0=e.clientX,y0=e.clientY;
  const mv=ev=>{if(!moved&&Math.hypot(ev.clientX-x0,ev.clientY-y0)>6){moved=true;ghost=document.createElement('div');ghost.className='lab-ghost';ghost.textContent=op;document.body.append(ghost)}
    if(ghost)ghost.style.transform=`translate3d(${ev.clientX-24}px,${ev.clientY-16}px,0)`};
  const up=ev=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(ghost)ghost.remove();if(!moved)return;
    const r=svg.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)return say('Drop it on the canvas.');
    addGate(op,(ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height);say(`Added a ${op}. Drag from its right side to connect it.`)};
  addEventListener('pointermove',mv);addEventListener('pointerup',up)}));
// keys: undo, redo, delete (inside the lab only, and never while typing or choosing in a list)
document.querySelector('.lab').addEventListener('keydown',e=>{if(e.target.closest('select,input,textarea'))return;const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(mod&&k==='z'&&!e.shiftKey){e.preventDefault();undo()}else if(mod&&(k==='y'||(k==='z'&&e.shiftKey))){e.preventDefault();redo()}
  else if((k==='delete'||k==='backspace')&&sel){e.preventDefault();if(sel.t==='g')removeGate(sel.j);else{snap();gates[sel.j][sel.q]=0;sel=null;render();say('Wire removed: that input now reads the constant 0.')}}
  else if(k==='escape'&&sel){sel=null;draw(grade())}});
$('undo').onclick=undo;$('redo').onclick=redo;
$('why').addEventListener('click',e=>{if(e.target.closest('[data-hint]'))nextHint()});


}
}
