/* Onde comprar · perfis parecidos por DESENHO e PESO.
   Quando um código só tem uma opção de compra, procura na mesma linha os perfis dos outros fornecedores
   com desenho parecido (assinatura do desenho em foto-ext.json: forma + proporção largura/altura) e peso próximo.
   A FC confirma o par (vira equiv_edit na Conversão de códigos); o cliente vê as sugestões para conferir o desenho.
   Usa as globais da página: IDX, BY, visivel, imgDe, calc, norm, esc, rs, n3, ADM, sb, tela, toast. */
(function(){
  let SIG=null,carSig=null;const G=16;
  function sigs(){if(SIG)return Promise.resolve(SIG);return carSig=carSig||fetch('foto-ext.json?v=2').then(r=>r.json()).then(j=>{const M={};
    (j.d||[]).forEach(x=>{const v=new Uint8Array(G*G);for(let i=0;i<G*G;i++)v[i]=parseInt(x[5][i],16);M[x[1]+'|'+norm(x[0])]={ar:+x[4]||0,v};});SIG=M;return M;}).catch(()=>{SIG={};return SIG;});}
  sigs();
  const vira=[(x,y)=>[x,y],(x,y)=>[G-1-x,y],(x,y)=>[x,G-1-y],(x,y)=>[G-1-x,G-1-y],(x,y)=>[y,x],(x,y)=>[G-1-y,x],(x,y)=>[y,G-1-x],(x,y)=>[G-1-y,G-1-x]];/* espelhos e giros de 90° (desenho em pé ou deitado) */
  function forma(a,b){/* 0 = igual · 1 = nada a ver (aceita espelhado) */let best=1e9;
    for(const f of vira){let s=0;for(let y=0;y<G;y++)for(let x=0;x<G;x++){const [i,j]=f(x,y);s+=Math.abs(a.v[j*G+i]-b.v[y*G+x]);}if(s<best)best=s;}return best/(G*G*15);}
  let TOL=+(localStorage.getItem('par-tol')||15);
  const fornDe=g=>new Set(g.m.filter(m=>m[0]!=='alcoa'&&(ADM||visivel(g,m))).map(m=>m[0]));
  function candidatos(g,ref){if(!SIG||!ref||!(ref.p>0))return [];const ja=fornDe(g);const sa=SIG[ref.f+'|'+norm(ref.c)];const out=[];
    IDX.g.forEach(h=>{if(h===g||h.l!==g.l)return;h.m.forEach(m=>{if(m[0]==='alcoa'||ja.has(m[0])||!(m[2]>0))return;if(!ADM&&!visivel(h,m))return;
      const dw=Math.abs(m[2]/ref.p-1);if(dw*100>TOL)return;const sb_=SIG[m[0]+'|'+norm(m[1])];let df=null,dar=null,sc;
      if(sa&&sb_){df=forma(sa,sb_);dar=sa.ar&&sb_.ar?Math.min(Math.abs(Math.log(sb_.ar/sa.ar)),Math.abs(Math.log(sb_.ar*sa.ar))):1;sc=df*2+dar*.25+dw;}else sc=dw+.35;
      out.push({h,m,dw,df,dar,sc});});});
    out.sort((a,b)=>a.sc-b.sc);const vis=new Set();return out.filter(o=>{const k=o.m[0]+'|'+norm(o.m[1]);if(vis.has(k))return false;vis.add(k);return true;}).slice(0,12);}
  function nota(o){return o.df==null?{t:'sem desenho para comparar · só peso',c:'b'}:{t:'confira o desenho',c:'m'};}
  const css=`.par{margin-top:14px;border:2px solid #b45309;background:#fffbeb;border-radius:14px;padding:14px 16px}.par h3{margin:0 0 4px;font-size:17px;color:#92400e}.par p{margin:0 0 10px;font-size:13.5px;color:#5d6b76}
.par .tl{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;font-size:13px}.par .tl button{border:1px solid #d6c08a;background:#fff;border-radius:999px;padding:4px 10px;font:600 13px inherit;cursor:pointer}.par .tl button.on{background:#92400e;color:#fff;border-color:#92400e}
.par .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}.par .it{background:#fff;border:1px solid #eadfc2;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px}
.par .it .th{height:90px;display:flex;align-items:center;justify-content:center;background:#fafafa;border-radius:8px;cursor:zoom-in;overflow:hidden}.par .it .th img{max-width:100%;max-height:86px;object-fit:contain}
.par .it b{font-size:15px}.par .it small{color:#5d6b76;font-size:12.5px}.par .tg{display:inline-block;border-radius:999px;padding:2px 8px;font-size:11.5px;font-weight:700}.par .tg.a{background:#dcfce7;color:#166534}.par .tg.m{background:#fef9c3;color:#854d0e}.par .tg.b{background:#f1f5f9;color:#475569}
.par .bts{display:flex;gap:6px;flex-wrap:wrap}.par .bts button{border:1px solid #0f6b70;background:#fff;color:#0f6b70;border-radius:8px;padding:5px 9px;font:600 12.5px inherit;cursor:pointer}.par .bts button.ok{background:#0f6b70;color:#fff}.par .bts button:disabled{opacity:.45;cursor:not-allowed}
.par .it.sv{border-width:2px}.par .it.sv.on{border-color:#16a34a;box-shadow:0 0 0 2px #dcfce7}.par .sel{display:inline-flex;align-items:center;gap:6px;border:1px solid #0f6b70;border-radius:8px;padding:5px 9px;font:600 12.5px inherit;color:#0f6b70;cursor:pointer;user-select:none}.par .sel input{accent-color:#16a34a;width:15px;height:15px;margin:0;cursor:pointer}.par .sel.on{background:#16a34a;border-color:#16a34a;color:#fff}
.par .ped{grid-column:1/-1;display:flex;flex-direction:column;gap:8px;background:#fffbeb;border:1px dashed #d6c08a;border-radius:12px;padding:10px}.par .ped small{color:#5d6b76;font-size:12.5px}.par .ped form{display:flex;gap:6px;flex-wrap:wrap}.par .ped input{border:1px solid #d6c08a;border-radius:8px;padding:6px 9px;font:13px inherit;min-width:140px;flex:1;max-width:220px}.par .ped button{border:1px solid #0f6b70;background:#0f6b70;color:#fff;border-radius:8px;padding:6px 12px;font:600 12.5px inherit;cursor:pointer}.par .ped .pl{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.par .ped .pl span{background:#dcfce7;color:#166534;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:700}`;
  function st(){if(document.getElementById('parCss'))return;const s=document.createElement('style');s.id='parCss';s.textContent=css+css2+css3;document.head.appendChild(s);}
  const card=(g,ref,o,mini)=>{const n=nota(o);const c=calc(o.h,o.m);const img=imgDe(o.h,o.m);
    const par=g.i+'|'+o.h.l+'|'+o.h.k+'|'+o.m[0]+'|'+o.m[1];const sv=mini&&ADM;const on=sv&&(SELV[g.i]||[]).includes(par);
    return `<div class="it${sv?' sv':''}${on?' on':''}"><div class="th" data-zoom="${esc(img)}" data-t="${esc(IDX.forn[o.m[0]]+' '+o.m[1])}">${img?`<img src="${esc(img)}" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('sem desenho'))">`:'<small>sem desenho</small>'}</div>
      <div><b>${esc(IDX.forn[o.m[0]]||o.m[0])} · ${esc(o.m[1])}</b><br><small>${n3(o.m[2])} kg/m · ${o.dw<.005?'mesmo peso':(o.m[2]>ref.p?'+':'−')+(o.dw*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%'}${c.sem?'':' · barra '+rs(c.vb)}</small></div>
      ${mini?'':`<span class="tg ${n.c}">${n.t}</span>`}
      <div class="bts">${mini?'':`<button type="button" data-sug="${esc(o.m[1])}">Abrir</button>`}${!ADM?'':sv?`<label class="sel${on?' on':''}"><input type="checkbox" data-parsel="${g.i}" value="${esc(par)}" ${on?'checked':''}><span>${on?'✓ Selecionado':'Selecionar'}</span></label>`:`<button type="button" class="ok" data-parok="${esc(par)}">✔ É o mesmo perfil</button>`}</div></div>`;};
  const refDe=g=>{const m=g.m.find(m=>m[0]!=='alcoa')||g.m[0];return m?{f:m[0],c:m[1],p:m[2],img:imgDe(g,m)}:null;};
  const tolBts=()=>`<div class="tl">Peso até ${[5,10,15,25].map(t=>`<button type="button" data-partol="${t}" class="${TOL===t?'on':''}">±${t}%</button>`).join('')}</div>`;
  function bloco(g,ref){if(!g||g.l==='tc'||fornDe(g).size>1)return '';st();
    if(!SIG){sigs().then(()=>{if(typeof tela==='function')tela();});return `<div class="par"><h3>🔎 Procurando o mesmo perfil nos outros fornecedores…</h3></div>`;}
    const L=candidatos(g,ref);
    return `<div class="par noprint"><h3>🔎 Mesmo perfil em outros fornecedores (por desenho e peso)</h3>
      <p>Este código só tem uma opção de compra. Abaixo, os perfis da linha ${esc(IDX.linhas[g.l].n)} com peso mais próximo de ${esc(ref.c)} (${n3(ref.p)} kg/m), começando pelos de desenho mais parecido. ${ADM?'Confira o desenho e clique em <b>✔ É o mesmo perfil</b>: o par entra na Conversão de códigos e passa a aparecer na comparação de preço.':'Confira o desenho antes de comprar; a FC confirma o par.'}</p>${tolBts()}
      ${L.length?`<div class="gr">${L.map(o=>card(g,ref,o)).join('')}</div>`:`<p><b>Nenhum perfil com peso até ±${TOL}%.</b> Aumente a tolerância.</p>`}</div>`;}
  /* ===== varredura (só FC): todos os perfis com uma opção de compra ===== */
  const EXCL=new Set(['doro','sha','vg','urb','tc']);/* linhas exclusivas (CDA, Texa Urban) e tubos ficam fora */
  let VQ='cli',VL='',VN=30,VB='';const REC={};const SELV={};let DIS={},DISok=0;const PED={};
  /* "Nenhum é igual" fica gravado online (trein_eventos 'par_dis'): vale em qualquer acesso e para todos os clientes */
  async function disCarrega(){if(DISok)return;DISok=1;let loc={};try{loc=JSON.parse(localStorage.getItem('par-dis')||'{}');}catch(_){}
    try{const q=await sb.from('trein_eventos').select('detalhe').eq('tipo','par_pedido');(q.data||[]).forEach(x=>{const e=x.detalhe;if(e&&e.k)(PED[e.k]=PED[e.k]||[]).push(e);});
    try{const rc=await sb.from('trein_eventos').select('detalhe').eq('tipo','par_reconf').order('id');(rc.data||[]).forEach(x=>{if(x.detalhe&&x.detalhe.k)REC[x.detalhe.k]=x.detalhe.em||'';});}catch(_){}
    const r=await sb.from('trein_eventos').select('id,tipo,detalhe').in('tipo',['par_dis','par_reabre']).order('id');(r.data||[]).forEach(x=>{if(!x.detalhe||!x.detalhe.k)return;if(x.tipo==='par_dis')DIS[x.detalhe.k]=1;else delete DIS[x.detalhe.k];});
      const sobe=Object.keys(loc).filter(k=>!DIS[k]);/* leva para o banco o que estava só neste navegador */
      if(sobe.length){const {error}=await sb.from('trein_eventos').insert(sobe.map(k=>({tipo:'par_dis',detalhe:{k,em:new Date().toLocaleDateString('pt-BR')}})));if(!error){sobe.forEach(k=>DIS[k]=1);try{localStorage.removeItem('par-dis');}catch(_){}}}
    }catch(_){Object.assign(DIS,loc);}
    tela();}
  function doCliente(g){const A=(typeof DADOS!=='undefined'&&DADOS.abc)||{};const ks=new Set(Object.keys(A).map(norm));
    return g.m.some(m=>ks.has(norm(m[1]))||(typeof CLIV!=='undefined'&&CLIV.has(norm(m[1]))))||(window.FCCli&&FCCli.ativo&&FCCli.ativo()&&g.m.some(m=>FCCli.acha&&FCCli.acha(m[1]).length));}
  const confBt=gi=>{const n=(SELV[gi]||[]).length;return `<div class="bts"><button type="button" class="ok" data-parconf="${gi}" ${n?'':'disabled'}>Confirmar iguais${n?' ('+n+')':''}</button></div>`;};
  /* sem candidato: a FC informa empresa e código para o Claude procurar no banco e nos catálogos */
  const pedBox=(g,ref)=>{const k=g.l+'|'+g.k;const L=PED[k]||[];
    return `<div class="ped"><small>Nenhum perfil com peso até ±${TOL}%. Se você sabe quem tem este perfil, informe a empresa e o código para o Claude procurar no banco de dados e nos catálogos.</small>
      ${L.length?`<div class="pl">${L.map(e=>`<span>📨 ${esc(e.f)} · ${esc(e.c)}</span>`).join('')}<small>Enviado para o Claude conferir.</small></div>`:''}
      ${ADM?`<form data-pedf="${esc(k)}" data-ref="${esc(ref.f+'|'+ref.c)}"><input name="f" list="pedForn" placeholder="Empresa" required><input name="c" placeholder="Código do item" required><button type="submit" class="ok">Enviar</button></form><div><button type="button" class="incp" data-incforn="${g.i}">📸 Tenho o print do catálogo: incluir agora</button></div>`:''}</div>`;};

  /* ===== andamento da varredura (FC e Regina): % feito, pendente e "nenhum é igual" =====
     Base: os perfis que tinham uma só opção de compra na lista original (antes das confirmações).
     Feito = hoje o código já tem 2 ou mais fornecedores · Nenhum é igual = marcado como sem compatível · Pendente = o resto. */
  let PV=null;
  function andamento(){if(!window.IDX0)return null;
    const f1=g=>new Set(g.m.filter(m=>m[0]!=='alcoa').map(m=>m[0]));
    const U=IDX0.filter(g=>!EXCL.has(g.l)&&g.m.some(m=>m[0]!=='alcoa')&&f1(g).size<=1);
    const R={t:0,f:0,d:0,p:0,L:{}};
    U.forEach(g0=>{const ref=g0.m.find(m=>m[0]!=='alcoa');let multi=false;
      (BY[norm(ref[1])]||[]).forEach(i=>{const g=IDX.g[i];if(g&&g.l===g0.l&&g.m.some(m=>m[0]===ref[0]&&norm(m[1])===norm(ref[1]))&&f1(g).size>1)multi=true;});
      const st=multi?'f':(DIS[g0.l+'|'+g0.k]?'d':'p');
      const L=R.L[g0.l]=R.L[g0.l]||{t:0,f:0,d:0,p:0};R.t++;R[st]++;L.t++;L[st]++;});
    return R;}
  const pc=(n,t)=>t?Math.round(n*1000/t)/10:0;
  function progresso(){const R=andamento();if(!R||!R.t)return '';PV=R;
    const bar=(x)=>`<div class="pv-bar" role="img" aria-label="${pc(x.f,x.t)}% feito, ${pc(x.d,x.t)}% nenhum é igual, ${pc(x.p,x.t)}% pendente"><i class="f" style="width:${pc(x.f,x.t)}%"></i><i class="d" style="width:${pc(x.d,x.t)}%"></i></div>`;
    const ls=Object.entries(R.L).sort((a,b)=>b[1].p-a[1].p);
    return `<section class="box pv"><div class="pv-hd"><h2>📊 Andamento da varredura</h2><span class="pv-tot"><b>${pc(R.f+R.d,R.t)}%</b> concluído · ${R.t} perfis no total</span></div>
      ${bar(R)}
      <div class="pv-k"><div class="f"><b>${pc(R.f,R.t)}%</b><span>✅ Feito · ${R.f}</span><small>já têm comparação de compra</small></div>
        <div class="d"><b>${pc(R.d,R.t)}%</b><span>🚫 Nenhum é igual · ${R.d}</span><small>definido que não tem compatível</small></div>
        <div class="p"><b>${pc(R.p,R.t)}%</b><span>⏳ Pendente · ${R.p}</span><small>falta conferir</small></div></div>
      <details class="pv-l"><summary>Ver por linha (${ls.length})</summary><table><thead><tr><th>Linha</th><th>Total</th><th>✅ Feito</th><th>🚫 Nenhum é igual</th><th>⏳ Pendente</th><th>Concluído</th></tr></thead><tbody>
        ${ls.map(([l,x])=>`<tr><td>${esc((IDX.linhas[l]||{}).n||l)}</td><td>${x.t}</td><td>${x.f}</td><td>${x.d}</td><td>${x.p}</td><td><div class="pv-mini">${bar(x)}<b>${pc(x.f+x.d,x.t)}%</b></div></td></tr>`).join('')}</tbody></table></details></section>`;}
  const css3=`.pv{background:#fff}.pv-hd{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}.pv-hd h2{margin:0;font-size:18px}.pv-tot{font-size:14px;color:#4a5b66}.pv-tot b{font-size:22px;color:#13232e}
.pv-bar{display:flex;height:14px;border-radius:99px;background:#f3c969;overflow:hidden;margin:10px 0}.pv-bar i{display:block;height:100%}.pv-bar .f{background:#1f9d55}.pv-bar .d{background:#8a96a0}
.pv-k{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.pv-k>div{border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px}.pv-k b{font-size:24px}.pv-k span{font-weight:700;font-size:14px}.pv-k small{color:#4a5b66;font-size:12.5px}
.pv-k .f{background:#e7f7ee}.pv-k .d{background:#eef1f3}.pv-k .p{background:#fff5dc}
.pv-l{margin-top:10px}.pv-l summary{cursor:pointer;font-weight:700;font-size:14px}.pv-l table{width:100%;border-collapse:collapse;margin-top:8px;font-size:13.5px}.pv-l th,.pv-l td{text-align:left;padding:6px;border-bottom:1px solid #eadfc2}.pv-l td:not(:first-child),.pv-l th:not(:first-child){text-align:right;font-variant-numeric:tabular-nums}
.pv-mini{display:flex;align-items:center;gap:6px;justify-content:flex-end}.pv-mini .pv-bar{width:80px;height:8px;margin:0}
@media(max-width:640px){.pv-k{grid-template-columns:1fr}.pv-l table{font-size:12.5px}.pv-mini .pv-bar{display:none}}`;
  function tela_(){st();if(!DISok){disCarrega();return '<div class="box"><p class="vazio">Carregando a varredura…</p></div>';}if(!SIG){sigs().then(()=>tela());return '<div class="box"><p class="vazio">Carregando os desenhos…</p></div>';}
    const todos=IDX.g.filter(g=>!EXCL.has(g.l)&&g.m.some(m=>m[0]!=='alcoa')&&fornDe(g).size<=1&&!DIS[g.l+'|'+g.k]);
    const base=typeof EMP!=='undefined'&&EMP==='fc';const cli=base?[]:todos.filter(doCliente);let L=(VQ==='cli'&&!base)?cli:todos;if(VL)L=L.filter(g=>g.l===VL);
    const lin=[...new Set(todos.map(g=>g.l))];
    const nq=norm(VB||'');
    if(nq){const tem=g=>g.m.some(m=>m[0]!=='alcoa'&&norm(m[1]).includes(nq))||norm(g.k).includes(nq)||(g.al||[]).some(c=>norm(c).includes(nq))||g.m.some(m=>m[0]==='alcoa'&&norm(m[1]).includes(nq));
      const ex=g=>g.m.some(m=>norm(m[1])===nq)||norm(g.k)===nq?0:1;
      L=IDX.g.filter(g=>g.m.some(m=>m[0]!=='alcoa')&&tem(g)).sort((a,b)=>ex(a)-ex(b));}
    const refB=g=>{if(!nq)return refDe(g);const m=g.m.find(m=>m[0]!=='alcoa'&&norm(m[1])===nq)||g.m.find(m=>m[0]!=='alcoa'&&norm(m[1]).includes(nq));return m?{f:m[0],c:m[1],p:m[2],img:imgDe(g,m)}:refDe(g);};
    const situ=g=>{const k=g.l+'|'+g.k;const F=[...fornDe(g)];if(!nq)return '';
      if(DIS[k])return `<span class="vst d">🚫 marcado “Nenhum é igual”</span><button type="button" class="vre" data-parre="${esc(k)}">↩ Reabrir conferência</button>`;
      if(F.length>1)return `<span class="vst f">✅ ${F.length} fornecedores: ${esc(F.map(f=>IDX.forn[f]||f).join(', '))}</span>`;
      return `<span class="vst p">⏳ Pendente · 1 fornecedor</span>`;};
    const linhas=L.slice(0,VN).map(g=>{const ref=refB(g);const C=candidatos(g,ref).slice(0,nq?8:4);
      return `<div class="vr"><div class="vo"><div class="th" data-zoom="${esc(ref.img)}" data-t="${esc(IDX.forn[ref.f]+' '+ref.c)}">${ref.img?`<img src="${esc(ref.img)}" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('sem desenho'))">`:'<small>sem desenho</small>'}</div>
        <b>${esc(ref.c)}</b><small>${esc(IDX.forn[ref.f]||ref.f)} · ${esc(IDX.linhas[g.l].n)} · ${n3(ref.p)} kg/m</small>
        ${situ(g)}<div class="bts"><button type="button" data-sug="${esc(ref.c)}" data-aba2="busca">Abrir</button>${ADM?`<button type="button" data-grped="${g.i}">✎ Abrir e editar</button>`:''}${DIS[g.l+'|'+g.k]?'':`<button type="button" data-pardis="${esc(g.l+'|'+g.k)}">Nenhum é igual</button>`}${ADM?`<button type="button" data-incforn="${g.i}" style="border-color:#7c3aed;color:#5b21b6">📸 Incluir por print</button>`:''}</div>${REC[g.l+'|'+g.k]!=null?`<span class="vst f">✔ Conferido de novo${REC[g.l+'|'+g.k]?' em '+esc(REC[g.l+'|'+g.k]):''}</span>`:''}<div class="bts"><button type="button" class="${REC[g.l+'|'+g.k]!=null?'':'ok'}" data-parrec="${esc(g.l+'|'+g.k)}">✔ Fiz a conferência novamente</button></div>${ADM?confBt(g.i):''}</div>
        <div class="gr">${C.length?C.map(o=>card(g,ref,o,1)).join('')+(ADM?`<button type="button" class="incc" data-incforn="${g.i}"><b>📸</b>Outro fornecedor tem este perfil e não aparece aqui?<span>Incluir por print</span></button>`:''):pedBox(g,ref)}</div></div>`;}).join('');
    return progresso()+`<section class="box par" style="background:#fff"><h1 class="t" style="margin:0">🔁 Varredura · perfis com uma só opção de compra</h1>
      <p>Para cada perfil que hoje só tem um fornecedor, o sistema mostra os perfis dos outros fornecedores da mesma linha com peso próximo, começando pelos de desenho mais parecido. Confira os desenhos, marque <b>Selecionar</b> nos candidatos iguais (pode marcar mais de um) e clique em <b>Confirmar iguais</b>: cada par entra na Conversão de códigos e o item passa a ter comparação de preço. Linhas exclusivas (CDA, Texa Urban) e tubos ficam fora.</p>
      <form class="vbus" data-varbf><input name="q" value="${esc(VB)}" placeholder="Buscar código do perfil (qualquer fornecedor) para nova conferência" autocomplete="off"><button type="submit">🔎 Buscar</button>${VB?'<button type="button" class="lp" data-varblimpa>✕ Limpar busca</button>':''}</form>
      ${nq?'':`<div class="tl">${base?`<button type="button" class="on">Todos os perfis (${todos.length})</button>`:`<button type="button" data-varq="cli" class="${VQ==='cli'?'on':''}">Itens do cliente (${cli.length})</button><button type="button" data-varq="todos" class="${VQ==='todos'?'on':''}">Todos (${todos.length})</button>`}
        <select data-varl style="border:1px solid #d6c08a;border-radius:999px;padding:4px 10px;font:600 13px inherit"><option value="">Todas as linhas</option>${lin.map(l=>`<option value="${l}" ${VL===l?'selected':''}>${esc(IDX.linhas[l].n)}</option>`).join('')}</select></div>`}
      <datalist id="pedForn">${Object.values(IDX.forn||{}).map(n=>`<option value="${esc(n)}">`).join('')}</datalist>${tolBts()}${nq?`<p><b>${L.length}</b> ${L.length===1?'perfil encontrado':'perfis encontrados'} com “${esc(VB)}” · aparecem todos (pendentes, já feitos e marcados como “Nenhum é igual”). Os candidatos são de fornecedores que ainda não estão no grupo, na mesma linha.</p>`:`<p><b>${L.length}</b> perfis nesta lista.</p>`}${linhas||(nq?'<p class="vazio">Nenhum perfil com esse código no banco. Confira a digitação ou informe o código pelo campo “Empresa / Código do item”.</p>':'<p class="vazio">Nenhum perfil com uma só opção nesta lista. 👏</p>')}
      ${L.length>VN?`<p style="text-align:center"><button type="button" class="bt p" data-varmais>Ver mais ${Math.min(30,L.length-VN)}</button></p>`:''}</section>`;}
  const css2=`.par .vr{display:grid;grid-template-columns:200px 1fr;gap:12px;border-top:1px solid #eadfc2;padding:12px 0}.par .vo{display:flex;flex-direction:column;gap:4px}.par .vo .th{height:80px;display:flex;align-items:center;justify-content:center;background:#fafafa;border-radius:8px;cursor:zoom-in;overflow:hidden}.par .vo .th img{max-width:100%;max-height:76px;object-fit:contain}.par .vo small{color:#5d6b76;font-size:12.5px}.par .vr .gr{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}.par .vr .it .th{height:64px}.par .vr .it .th img{max-height:60px}
.par .vbus{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px}.par .vbus input{flex:1;min-width:240px;max-width:520px;border:1.5px solid #0f6b70;border-radius:10px;padding:9px 12px;font:600 15px inherit;text-transform:uppercase}.par .vbus input::placeholder{text-transform:none;font-weight:500}.par .vbus button{border:0;background:#0f6b70;color:#fff;border-radius:10px;padding:8px 14px;font:700 14px inherit;cursor:pointer}.par .vbus button.lp{background:#fff;color:#92400e;border:1px solid #d6c08a}
.par .vst{display:inline-block;border-radius:8px;padding:3px 8px;font-size:12px;font-weight:700;line-height:1.3}.par .vst.d{background:#f1f5f9;color:#475569}.par .vst.f{background:#dcfce7;color:#166534}.par .vst.p{background:#fef9c3;color:#854d0e}.par .vre{border:1px solid #92400e;background:#fff;color:#92400e;border-radius:8px;padding:4px 9px;font:700 12.5px inherit;cursor:pointer;align-self:flex-start}
.par .incp{border:1.5px solid #7c3aed;background:#f5f3ff;color:#5b21b6;border-radius:9px;padding:7px 12px;font:700 13px inherit;cursor:pointer}.par .incc{border:2px dashed #7c3aed;background:#faf7ff;color:#5b21b6;border-radius:12px;padding:10px;font:600 12.5px inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center;min-height:150px}.par .incc b{font-size:24px}.par .incc span{background:#7c3aed;color:#fff;border-radius:8px;padding:5px 10px;font-weight:700}
@media(max-width:640px){.par .vr{grid-template-columns:1fr}}`;
  /* confirma o par: o código que está sozinho vai para o grupo que tem mais fornecedores */
  async function confirma(dados){const [gi,l,k2,f2,c2]=dados.split('|');const g=IDX.g[+gi],h=IDX.g.find(y=>y.l===l&&y.k===k2);if(!g||!h)return;
    const m2=h.m.find(m=>m[0]===f2&&m[1]===c2);const ref=g.m.find(m=>m[0]!=='alcoa');if(!m2||!ref)return;
    const nG=fornDe(g).size,nH=fornDe(h).size;let mov,alvo;if(nH>nG||(nH===nG&&!h.sp&&g.sp)){mov=ref;alvo=h;}else{mov=m2;alvo=g;}
    if(!confirm(`Confirmar que ${IDX.forn[ref[0]]} ${ref[1]} e ${IDX.forn[m2[0]]} ${m2[1]} são o mesmo perfil?\n\n${IDX.forn[mov[0]]} ${mov[1]} entra no grupo ${alvo.k}.`))return;
    const ed={l,f:mov[0],c:mov[1],a:alvo.k,p:mov[2],n:'alta',t:'padrao',o:'Confirmado pela FC por desenho e peso (Onde comprar).',pg:mov[5]||'—',img:/^https?:/.test(mov[4]||'')?mov[4]:'',em:new Date().toLocaleDateString('pt-BR')};
    const {error}=await sb.from('trein_eventos').insert({tipo:'equiv_edit',detalhe:ed});if(error){toast('Não gravou: '+error.message);return;}
    IDX.g.forEach(y=>{if(y.l===l&&y!==alvo)y.m=y.m.filter(m=>!(m[0]===mov[0]&&m[1]===mov[1]));});alvo.m.push([mov[0],mov[1],mov[2],'alta',ed.img,ed.pg,1]);
    BY={};IDX.g.forEach((y,i)=>{y.i=i;y.m.forEach(m=>{(BY[norm(m[1])]=BY[norm(m[1])]||[]).push(i);});if(y.mc)(BY[norm(y.k)]=BY[norm(y.k)]||[]).push(i);(y.al||[]).forEach(c=>{(BY[norm(c)]=BY[norm(c)]||[]).push(i);});});
    if(ABA==='busca')SEL=alvo;toast('✔ Par gravado na Conversão de códigos: '+mov[1]+' → '+alvo.k);tela();}
  /* varredura: confirma de uma vez todos os candidatos selecionados de um perfil base */
  async function confirmaVarios(gi){const L=SELV[gi]||[];if(!L.length)return;const g=IDX.g[+gi];const ref=g&&g.m.find(m=>m[0]!=='alcoa');if(!ref)return;
    const P=L.map(d=>{const [,l,k2,f2,c2]=d.split('|');const h=IDX.g.find(y=>y.l===l&&y.k===k2);const m2=h&&h.m.find(m=>m[0]===f2&&m[1]===c2);return h&&m2?{h,m2}:null;}).filter(Boolean);if(!P.length)return;
    /* grupo de destino: o que tem mais fornecedores (base ou candidatos) */
    let alvo=g;P.forEach(({h})=>{const a=fornDe(alvo).size,b=fornDe(h).size;if(b>a||(b===a&&!h.sp&&alvo.sp))alvo=h;});
    const mov=[];if(alvo!==g)mov.push(ref);P.forEach(({h,m2})=>{if(h!==alvo&&!mov.some(m=>m[0]===m2[0]&&m[1]===m2[1]))mov.push(m2);});
    if(!confirm(`Confirmar que estes perfis são iguais a ${IDX.forn[ref[0]]} ${ref[1]}?\n\n${P.map(({m2})=>'• '+IDX.forn[m2[0]]+' '+m2[1]).join('\n')}\n\nTodos ficam no grupo ${alvo.k}.`))return;
    const l=alvo.l,hoje=new Date().toLocaleDateString('pt-BR');
    const evs=mov.map(m=>({tipo:'equiv_edit',detalhe:{l,f:m[0],c:m[1],a:alvo.k,p:m[2],n:'alta',t:'padrao',o:'Confirmado pela FC por desenho e peso (Onde comprar).',pg:m[5]||'—',img:/^https?:/.test(m[4]||'')?m[4]:'',em:hoje}}));
    if(evs.length){const {error}=await sb.from('trein_eventos').insert(evs);if(error){toast('Não gravou: '+error.message);return;}}
    evs.forEach(({detalhe:ed})=>{IDX.g.forEach(y=>{if(y.l===l&&y!==alvo)y.m=y.m.filter(m=>!(m[0]===ed.f&&m[1]===ed.c));});alvo.m.push([ed.f,ed.c,ed.p,'alta',ed.img,ed.pg,1]);});
    BY={};IDX.g.forEach((y,i)=>{y.i=i;y.m.forEach(m=>{(BY[norm(m[1])]=BY[norm(m[1])]||[]).push(i);});if(y.mc)(BY[norm(y.k)]=BY[norm(y.k)]||[]).push(i);(y.al||[]).forEach(c=>{(BY[norm(c)]=BY[norm(c)]||[]).push(i);});});
    delete SELV[gi];toast(`✔ ${P.length} par${P.length>1?'es gravados':' gravado'} na Conversão de códigos: ${ref[1]} → ${alvo.k}`);tela();}
  document.addEventListener('click',e=>{const t=e.target.closest('[data-partol],[data-parok],[data-parconf],[data-varq],[data-varmais],[data-pardis],[data-parre],[data-parrec],[data-varblimpa],[data-aba2]');if(!t)return;const d=t.dataset;
    if(d.partol){TOL=+d.partol;try{localStorage.setItem('par-tol',TOL);}catch(_){}tela();}
    else if(d.parok)confirma(d.parok);
    else if(d.parconf){if(!t.disabled)confirmaVarios(d.parconf);}
    else if(d.varq){VQ=d.varq;VN=30;tela();}
    else if(d.varmais!=null){VN+=30;tela();}
    else if(d.pardis){const k=d.pardis;DIS[k]=1;tela();sb.from('trein_eventos').insert({tipo:'par_dis',detalhe:{k,em:new Date().toLocaleDateString('pt-BR')}}).then(({error})=>{if(error){delete DIS[k];toast('Não gravou: '+error.message);tela();}});}
    else if(d.parre){const k=d.parre;const tinha=DIS[k];delete DIS[k];tela();sb.from('trein_eventos').insert({tipo:'par_reabre',detalhe:{k,em:new Date().toLocaleDateString('pt-BR')}}).then(({error})=>{if(error){if(tinha)DIS[k]=1;toast('Não gravou: '+error.message);tela();}else toast('↩ Conferência reaberta: o perfil volta para Pendente.');});}
    else if(d.parrec){const k=d.parrec;const em=new Date().toLocaleDateString('pt-BR');const ant=REC[k];REC[k]=em;tela();sb.from('trein_eventos').insert({tipo:'par_reconf',detalhe:{k,em}}).then(({error})=>{if(error){if(ant==null)delete REC[k];else REC[k]=ant;toast('Não gravou: '+error.message);tela();}else toast('✔ Conferência registrada em '+em+'.');});}
    else if(d.varblimpa!=null){VB='';VN=30;tela();}
    else if(d.aba2){ABA=d.aba2;}});
  document.addEventListener('submit',e=>{const fm=e.target.closest('[data-varbf]');if(!fm)return;e.preventDefault();VB=fm.q.value.trim();VN=30;tela();setTimeout(()=>{const i=document.querySelector('[data-varbf] input');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}},30);});
  document.addEventListener('submit',async e=>{const fm=e.target.closest('[data-pedf]');if(!fm)return;e.preventDefault();
    const f=fm.f.value.trim(),c=fm.c.value.trim();if(!f||!c)return;const [rf,rc]=fm.dataset.ref.split('|');const b=fm.querySelector('button');b.disabled=true;b.textContent='Enviando…';
    const ed={k:fm.dataset.pedf,ref_f:rf,ref_c:rc,f,c,em:new Date().toLocaleDateString('pt-BR')};
    const {error}=await sb.from('trein_eventos').insert({tipo:'par_pedido',detalhe:ed});
    if(error){b.disabled=false;b.textContent='Enviar';toast('Não gravou: '+error.message);return;}
    (PED[ed.k]=PED[ed.k]||[]).push(ed);toast('📨 Enviado: '+f+' · '+c);tela();});
  document.addEventListener('change',e=>{const s=e.target.closest('[data-parsel]');if(!s)return;const gi=s.dataset.parsel;const A=SELV[gi]=SELV[gi]||[];
    const i=A.indexOf(s.value);if(s.checked&&i<0)A.push(s.value);if(!s.checked&&i>=0)A.splice(i,1);
    const lb=s.closest('.sel');lb.classList.toggle('on',s.checked);lb.querySelector('span').textContent=s.checked?'✓ Selecionado':'Selecionar';s.closest('.it').classList.toggle('on',s.checked);
    const b=s.closest('.vr')&&s.closest('.vr').querySelector('[data-parconf]');if(b){b.disabled=!A.length;b.textContent='Confirmar iguais'+(A.length?' ('+A.length+')':'');}});
  document.addEventListener('change',e=>{const t=e.target.closest('[data-varl]');if(!t)return;VL=t.value;VN=30;tela();});
  window.FCPar={bloco,candidatos,sigs,fornDe,tela:tela_,andamento};
})();
