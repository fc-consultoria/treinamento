/* Classe ABC e perfis descontinuados (aba "abc" do link do cliente) · 06/12/2026 · primeira empresa: Guaporé Vidros.
   Todos os perfis com estoque e o desenho 2D (banco de equivalências). O setor marca a classe A, B ou C de cada perfil
   e os perfis que vão ser descontinuados. PDF dos descontinuados com o estoque; Excel com tudo.
   Dados: sb.rpc('abc_ler' | 'abc_marcar' | 'abc_importar'), presos à empresa do login. */
(function(){
const h=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=(v,d)=>(v==null||v===''||isNaN(v))?'—':Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
const tok=()=>{try{return (typeof PESSOA!=='undefined'&&PESSOA)?PESSOA.token:null;}catch(_){return null;}};
const emp=()=>{try{return at;}catch(_){return null;}};
const nomeEmp=()=>{try{return (typeof E!=='undefined'&&E[emp()]&&E[emp()].nome)||'';}catch(_){return '';}};
const reg=a=>{try{if(tok())sb.rpc('emp_registrar',{p_token:tok(),p_area:'classe-abc',p_acao:a}).then(()=>{},()=>{});}catch(_){}};

/* cor e linha saem do código e da descrição do cadastro */
const COR=[['CEREJ','Cerejeira'],['PRETO','Preto'],['PTO','Preto'],['PT0','Preto'],['BRANC','Branco'],['BCO','Branco'],['FOSCO','Fosco'],['FCO','Fosco'],['NATURAL','Natural'],['NAT','Natural'],['BRONZE','Bronze'],['BZE','Bronze'],['CER','Cerejeira'],['CE','Cerejeira'],['BR','Branco'],['BC','Branco'],['PT','Preto'],['FC','Fosco']];
function corDe(i){const c=String(i.cod||'').toUpperCase(),m=String(i.material||'').toUpperCase();
  for(const [k,v] of COR){if(new RegExp('[^A-Z]'+k+'$').test(c)||new RegExp('\\b'+k+'\\b').test(m))return v;}return '';}
const LN=[['SU','Linha Suprema'],['25','Linha 25 (Suprema)'],['LG','Linha Gold'],['BG','Linha Gold'],['CM','Linha Gold'],['CL','Linha Gold'],['30','Linha 30'],['P29','Linha 30'],['P30','Linha 30'],
 ['PLK','Vidro temperado'],['PDV','Vidro temperado'],['PLU','Vidro temperado'],['DS','Stanley'],['TRILHO','Stanley'],['TMN','Integrada'],['MN','Integrada'],['LFX','Integrada'],['VZ','Veneziana e lambril'],['LB','Veneziana e lambril'],['TLB','Veneziana e lambril'],['US2','Veneziana e lambril'],
 ['PCN','Cantoneiras'],['CANTONEIRA','Cantoneiras'],['ME','Portão e arremates'],['PC','Portão e arremates'],['MP','Portão e arremates']];
const ORDEM=['Linha Suprema','Linha 25 (Suprema)','Linha Gold','Linha 30','Integrada','Vidro temperado','Stanley','Veneziana e lambril','Portão e arremates','Cantoneiras','Tubos e outros'];
function linhaDe(i){const b=String(i.base||i.material||'').toUpperCase();for(const [p,l] of LN)if(b.startsWith(p))return l;return 'Tubos e outros';}
const CORES={Branco:'#fff',Preto:'#0b0b0b',Fosco:'#b9bcbd',Natural:'#d9dcdc',Cerejeira:'#7a2f1d',Bronze:'#6b4a2b'};

let CFG=null,IT=[],Demp=null,carregando=false,carregado=false,erro='',REQ=0;
const S={q:'',ln:'',cor:'',cl:'',soE:true,sel:new Set(),pick:null};
const FILA=new Map();let tSalva=null,salvando=false;

/* ---------- dados ---------- */
async function carregar(){const e0=emp(),my=++REQ;carregando=true;erro='';if(Demp!==e0){CFG=null;IT=[];carregado=false;S.sel.clear();}Demp=e0;pinta();
  let r=null,er='';try{r=await sb.rpc('abc_ler',{p_token:tok(),p_emp:tok()?null:e0});if(r.error)throw r.error;}
  catch(e){er=/permiss/i.test(e&&e.message||'')?'Seu acesso não inclui a Classe ABC. Fale com a FC.':'Não foi possível carregar a lista agora. Tente de novo.';}
  if(my!==REQ)return;if(e0!==emp()){carregando=false;IT=[];return;}
  carregando=false;carregado=!er;erro=er;if(!er){CFG=r.data.cfg||{};IT=(r.data.itens||[]).map(i=>Object.assign(i,{cor:corDe(i),ln:linhaDe(i)}));
    IT.sort((a,b)=>(ORDEM.indexOf(a.ln)-ORDEM.indexOf(b.ln))||((a.ord||0)-(b.ord||0)));reg('abriu a Classe ABC');}
  pinta();}
function status(t,ruim){const s=document.getElementById('abSt');if(s){s.textContent=t||'';s.style.color=ruim?'var(--bad)':'var(--muted)';}}
function marca(cods,campos){const e=Demp;cods.forEach(c=>{const k=e+'\u0001'+c,a=FILA.get(k)||{e,x:{cod:c}};Object.assign(a.x,campos);FILA.set(k,a);
  const it=IT.find(i=>i.cod===c);if(it)Object.assign(it,campos);});clearTimeout(tSalva);tSalva=setTimeout(salvaFila,500);status('Salvando…');}
async function salvaFila(){if(salvando||!FILA.size)return;salvando=true;const L=[...FILA.values()];FILA.clear();const G={};L.forEach(a=>(G[a.e]=G[a.e]||[]).push(a.x));
  let ok=true;for(const e of Object.keys(G)){try{const r=await sb.rpc('abc_marcar',{p_token:tok(),p_emp:tok()?null:e,p_itens:G[e]});if(r.error)throw r.error;}catch(_){ok=false;G[e].forEach(x=>FILA.set(e+'\u0001'+x.cod,{e,x}));}}
  salvando=false;status(ok?'✓ Salvo às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'⚠ Não salvou. Vamos tentar de novo.',!ok);
  if(!ok){clearTimeout(tSalva);tSalva=setTimeout(salvaFila,4000);}else if(FILA.size)salvaFila();}

/* ---------- tela ---------- */
const foto=i=>i.foto||i.img||'';
function lista(){const q=S.q.trim().toLowerCase();return IT.filter(i=>(!S.soE||+i.est>0)&&(!S.ln||i.ln===S.ln)&&(!S.cor||i.cor===S.cor)&&
  (!S.cl||(S.cl==='D'?i.descont:S.cl==='-'?!i.classe:i.classe===S.cl))&&(!q||[i.cod,i.base,i.material,i.via].join(' ').toLowerCase().includes(q)));}
function kpis(){const ce=IT.filter(i=>+i.est>0),c=k=>IT.filter(i=>i.classe===k).length,d=IT.filter(i=>i.descont),sc=ce.filter(i=>!i.classe).length;
  const k=(v,l,cor)=>`<div class="abK"${cor?` style="border-color:${cor}"`:''}><b>${v}</b><span>${l}</span></div>`;
  return `<div class="abKs">${k(ce.length,'itens com estoque')}${k(c('A'),'classe A','var(--ok)')}${k(c('B'),'classe B','var(--accent)')}${k(c('C'),'classe C','var(--warn)')}${k(sc,'com estoque e sem classe')}${k(d.length+' <small>· '+n(d.reduce((s,i)=>s+Math.max(0,+i.est||0),0))+' br</small>','descontinuados','var(--bad)')}</div>`;}
function filtros(){const lns=ORDEM.filter(l=>IT.some(i=>i.ln===l)),cs=[...new Set(IT.map(i=>i.cor).filter(Boolean))];
  const chip=(v,l)=>`<button class="btn abChip${S.cl===v?' on':''}" type="button" data-abcl="${v}">${l}</button>`;
  return `<div class="abBar"><input type="search" id="abQ" placeholder="Buscar por código ou descrição" value="${h(S.q)}">
   <select id="abLn" aria-label="Linha"><option value="">Todas as linhas</option>${lns.map(l=>`<option${S.ln===l?' selected':''}>${h(l)}</option>`).join('')}</select>
   <select id="abCor" aria-label="Cor"><option value="">Todas as cores</option>${cs.map(l=>`<option${S.cor===l?' selected':''}>${h(l)}</option>`).join('')}</select>
   <span class="abChips">${chip('','Todas')}${chip('A','A')}${chip('B','B')}${chip('C','C')}${chip('-','Sem classe')}${chip('D','Só descontinuados')}</span>
   <label class="nota abTg"><input type="checkbox" id="abSoE" ${S.soE?'checked':''}> só com estoque</label></div>
   <div class="abBar"><button class="btn abPri" type="button" id="abPdf">📄 PDF dos descontinuados</button><button class="btn" type="button" id="abXls">⬇ Excel</button>
   <button class="btn" type="button" id="abImp">📎 Atualizar estoque (planilha do sistema)</button><input type="file" id="abImpF" accept=".xls,.xlsx,.csv" hidden><input type="file" id="abFotoF" accept="image/*" hidden>
   <span class="nota" id="abSt" role="status"></span></div>`;}
function lote(L){const k=S.sel.size,d=k?'':'disabled';const todos=L.length&&L.every(i=>S.sel.has(i.cod));
  return `<div class="abLote"><label class="nota abTg"><input type="checkbox" id="abAll" ${todos?'checked':''}> selecionar todos da lista</label><b>${k} selecionado${k===1?'':'s'}</b><span class="nota">Marcar como:</span>
   <button class="btn" type="button" data-ablt="A" ${d}>A</button><button class="btn" type="button" data-ablt="B" ${d}>B</button><button class="btn" type="button" data-ablt="C" ${d}>C</button><button class="btn" type="button" data-ablt="" ${d}>Tirar classe</button>
   <button class="btn" type="button" data-ablt="D1" ${d}>Descontinuar</button><button class="btn" type="button" data-ablt="D0" ${d}>Manter (tirar descontinuado)</button></div>`;}
function linha(i){const c=h(i.cod),f=foto(i),kg=+i.est>0&&i.peso_barra?i.est*i.peso_barra:null;
  const ph=f?`<button type="button" class="abPh" data-abz="${c}" aria-label="Ampliar desenho"><img src="${h(f)}" alt="Desenho ${h(i.base)}" loading="lazy">${i.foto?'<span>imagem do setor</span>':''}</button>${i.foto?`<button type="button" class="abLk" data-abrm="${c}">Remover imagem</button>`:''}`
   :`<div class="abPh abVz" tabindex="0" data-abdrop="${c}">${S.pick===i.cod?'<b>Aperte Ctrl+V</b>':'Sem desenho no banco.<br>Arraste ou cole a imagem'}</div><span class="abLks"><button type="button" class="abLk" data-abup="${c}">Arquivo</button><button type="button" class="abLk" data-abps="${c}">Colar print</button></span>`;
  return `<div class="abRow${i.descont?' dc':''}"><div><input type="checkbox" class="abSel" data-absel="${c}" ${S.sel.has(i.cod)?'checked':''} aria-label="Selecionar ${c}"></div><div>${ph}</div>
   <div><div class="abCod">${h(i.base||i.cod)}</div><div class="nota">cód. ${c}${i.via?' · desenho pelo '+h(i.via):''}</div><div>${h(i.material)}</div>${i.cor?`<span class="abCor"><i style="background:${CORES[i.cor]||'#ccc'}"></i>${h(i.cor)}</span>`:''}</div>
   <div class="abNum"><span class="nota">Estoque</span><b${+i.est<0?' style="color:var(--bad)"':''}>${n(i.est)} br</b><span class="nota">${kg!=null?n(kg,1)+' kg':''}</span></div>
   <div class="abKs2">${['A','B','C'].map(k=>`<button type="button" class="abC ${k}${i.classe===k?' on':''}" data-abc="${c}" data-v="${k}" aria-pressed="${i.classe===k}">${k}</button>`).join('')}<button type="button" class="abC D${i.descont?' on':''}" data-abd="${c}" aria-pressed="${!!i.descont}">${i.descont?'Descontinuado':'Descontinuar'}</button></div></div>`;}
function tabela(){const L=lista();if(!L.length)return lote(L)+'<p class="nota" style="padding:24px 0">Nenhum perfil com esses filtros.</p>';
  let last=null,out=lote(L);const cnt={};L.forEach(i=>cnt[i.ln]=(cnt[i.ln]||0)+1);
  L.forEach(i=>{if(i.ln!==last){out+=`<div class="abGrp"><b>${h(i.ln)}</b><span>${cnt[i.ln]} itens</span></div>`;last=i.ln;}out+=linha(i);});return out;}
const CSS=`<style>
#abBox .abKs{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px}#abBox .abK{border:1.5px solid var(--line);border-radius:12px;padding:8px 14px;background:var(--surface)}#abBox .abK b{display:block;font-size:22px;line-height:1.1}#abBox .abK small{font-size:13px;font-weight:500}#abBox .abK span{font-size:13px;color:var(--muted)}
#abBox .abBar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}#abBox .abBar input[type=search]{flex:1 1 220px;min-height:40px}#abBox .abBar select{min-height:40px}
#abBox .abChips{display:flex;gap:6px;flex-wrap:wrap}#abBox .abChip.on,#abBox .abPri{background:var(--accent);color:#fff;border-color:var(--accent)}#abBox .abTg{display:flex;gap:6px;align-items:center;color:var(--fg)}
#abBox .abLote{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 10px;background:var(--surface-2);border:1px solid var(--line);border-radius:10px;margin-bottom:8px}#abBox .abLote button:disabled{opacity:.45}
#abBox .abGrp{display:flex;gap:10px;align-items:baseline;margin:18px 0 8px;padding:8px 12px;border-radius:10px;background:var(--plat,var(--accent));color:#fff}#abBox .abGrp b{font-size:17px}#abBox .abGrp span{font-size:13px;opacity:.85}
#abBox .abRow{display:grid;grid-template-columns:26px 170px minmax(0,1fr) 110px auto;gap:14px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin-bottom:6px}
#abBox .abRow.dc{box-shadow:inset 5px 0 0 var(--bad);background:var(--bad-soft)}
#abBox .abPh{position:relative;display:block;width:170px;height:118px;border-radius:8px;background:#fff;border:1px solid var(--line);overflow:hidden;cursor:zoom-in;padding:0}#abBox .abPh img{position:absolute;inset:5px;width:calc(100% - 10px);height:calc(100% - 10px);object-fit:contain}
#abBox .abPh span{position:absolute;left:4px;bottom:4px;font-size:10.5px;background:#1f4e5a;color:#fff;border-radius:4px;padding:1px 5px}
#abBox .abVz{height:78px;cursor:pointer;border:1.5px dashed var(--muted);background:transparent;color:var(--muted);font-size:12px;text-align:center;display:flex;align-items:center;justify-content:center;padding:6px}#abBox .abVz.over{border-color:var(--accent);color:var(--accent)}
#abBox .abLks{display:flex;gap:10px}#abBox .abLk{border:0;background:none;color:var(--accent);text-decoration:underline;font-size:12.5px;cursor:pointer;padding:4px 0}
#abBox .abCod{font-weight:700;font-size:16px}#abBox .abCor{display:inline-flex;align-items:center;gap:6px;margin-top:4px;padding:1px 10px 1px 4px;border-radius:99px;font-size:12.5px;font-weight:600;border:1.5px solid var(--line)}#abBox .abCor i{width:15px;height:15px;border-radius:50%;border:1px solid rgba(0,0,0,.25)}
#abBox .abNum{text-align:right;white-space:nowrap}#abBox .abNum b{display:block;font-size:19px}#abBox .abNum span{display:block}
#abBox .abKs2{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}#abBox .abC{width:50px;height:50px;border-radius:10px;border:2px solid var(--line);background:var(--surface);color:var(--muted);font-size:20px;font-weight:700;cursor:pointer}
#abBox .abC.A.on{background:var(--ok);border-color:var(--ok);color:#fff}#abBox .abC.B.on{background:var(--accent);border-color:var(--accent);color:#fff}#abBox .abC.C.on{background:var(--warn);border-color:var(--warn);color:#fff}
#abBox .abC.D{width:auto;padding:0 12px;font-size:14px}#abBox .abC.D.on{background:var(--bad);border-color:var(--bad);color:#fff}#abBox .abSel{width:20px;height:20px}
#abZoom{position:fixed;inset:0;background:rgba(10,20,24,.82);display:grid;place-items:center;z-index:9999;padding:20px;cursor:zoom-out}#abZoom img{max-width:min(92vw,760px);max-height:86vh;background:#fff;border-radius:10px;padding:10px}
@media(max-width:820px){#abBox .abRow{grid-template-columns:26px minmax(0,1fr) auto;grid-template-areas:"s p p" "i i e" "k k k"}#abBox .abRow>:nth-child(1){grid-area:s;align-self:start}#abBox .abRow>:nth-child(2){grid-area:p}#abBox .abRow>:nth-child(3){grid-area:i}#abBox .abRow>:nth-child(4){grid-area:e}#abBox .abRow>:nth-child(5){grid-area:k}#abBox .abPh{width:100%;height:170px}#abBox .abKs2{justify-content:flex-start}}
</style>`;
function corpo(){if(carregando&&!IT.length)return '<p class="nota">Carregando a lista de perfis…</p>';if(erro)return `<p class="nota" style="color:var(--bad)">${h(erro)}</p>`;
  if(!IT.length)return CSS+`<p class="nota">Ainda não há perfis. Use "Atualizar estoque" com a planilha de produtos do sistema.</p>`+filtros();
  const base=CFG&&CFG.base_em?`Estoque de ${new Date(CFG.base_em+'T12:00').toLocaleDateString('pt-BR')}${CFG.base_nome?' ('+h(CFG.base_nome)+')':''}. `:'';
  return CSS+`<p class="nota" style="margin:0 0 8px">${base}Marque a classe de cada perfil (A, B ou C) e os que vão ser descontinuados. Tudo fica salvo na plataforma para a equipe.</p>`+kpis()+filtros()+`<div id="abTab">${tabela()}</div>`;}
function html(){return `<div id="abBox">${corpo()}</div>`;}
function pinta(){const b=document.getElementById('abBox');if(!b)return;b.innerHTML=corpo();liga();}
function pintaTab(){const t=document.getElementById('abTab');if(t){const y=window.scrollY;t.innerHTML=tabela();window.scrollTo(0,y);}const k=document.querySelector('#abBox .abKs');if(k){const d=document.createElement('div');d.innerHTML=kpis();k.replaceWith(d.firstElementChild);}}

/* ---------- imagens coladas pelo setor ---------- */
function reduz(f){return new Promise((ok,no)=>{const fr=new FileReader();fr.onerror=no;fr.onload=()=>{const im=new Image();im.onerror=no;im.onload=()=>{const s=Math.min(1,500/Math.max(im.width,im.height)),c=document.createElement('canvas');
  c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.85));};im.src=fr.result;};fr.readAsDataURL(f);});}
async function poeFoto(cod,f){try{const d=await reduz(f);S.pick=null;marca([cod],{foto:d});reg('incluiu imagem '+cod);pintaTab();}catch(_){status('Não consegui abrir essa imagem. Tente JPG ou PNG.',true);}}
document.addEventListener('paste',e=>{if(!document.getElementById('abBox'))return;const k=S.pick||(document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.abdrop);if(!k)return;
  const f=[...(e.clipboardData&&e.clipboardData.items||[])].find(i=>i.type.startsWith('image/'));if(!f){status('A área de transferência não tem imagem.',true);return;}e.preventDefault();poeFoto(k,f.getAsFile());});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const z=document.getElementById('abZoom');if(z)z.remove();if(S.pick){S.pick=null;pintaTab();}}});

/* ---------- planilha de estoque do sistema (Lista de Produtos): Cód · Descrição · Peso · Disp. ---------- */
function xlsx(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
const numBR=v=>{if(v==null||v==='')return null;if(typeof v==='number')return v;const s=String(v).trim();const x=Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s);return isNaN(x)?null:x;};
async function importa(f){status('Lendo a planilha…');try{await xlsx();const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),ws=wb.Sheets[wb.SheetNames[0]],R=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null});
  const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
  const hi=R.findIndex(r=>r&&r.some(c=>/^cod/.test(nz(c)))&&r.some(c=>/^disp/.test(nz(c))||/^estoque/.test(nz(c))));if(hi<0)throw new Error('Não achei as colunas Cód e Disp. (estoque) na planilha.');
  const H=R[hi].map(nz),ix=re=>H.findIndex(c=>re.test(c)),ic=ix(/^cod/),id=ix(/^descri/),ip=ix(/^peso/),ie=H.findIndex(c=>/^disp/.test(c))>=0?ix(/^disp/):ix(/^estoque/);
  const L=[];for(const r of R.slice(hi+1)){const c=r&&r[ic]!=null?String(r[ic]).trim():'';if(!c||/^sda$/i.test(c))continue;L.push({cod:c,material:id>=0&&r[id]!=null?String(r[id]).replace(/\s+/g,' ').trim():c,est:numBR(r[ie])||0,peso_barra:ip>=0?numBR(r[ip]):null});}
  if(!L.length)throw new Error('A planilha não tem produtos.');
  if(!confirm(`Atualizar o estoque com ${L.length} itens desta planilha?\nA classe, os descontinuados e os desenhos continuam. O item que não estiver na planilha fica com estoque 0.`)){status('');return;}
  status('Salvando…');const r=await sb.rpc('abc_importar',{p_token:tok(),p_emp:tok()?null:Demp,p_nome:f.name,p_itens:L});if(r.error)throw r.error;
  reg('atualizou o estoque ('+L.length+' itens)');await carregar();status(`✓ Estoque atualizado: ${r.data.itens} itens${r.data.novos?', '+r.data.novos+' novos':''}.`);}
  catch(e){status('⚠ '+(e&&e.message||'Não consegui ler a planilha.'),true);}}

/* ---------- Excel e PDF ---------- */
async function excel(){try{await xlsx();}catch(_){status('O gerador de Excel não carregou.',true);return;}
  const L=lista(),cab=['Linha','Perfil','Código','Descrição','Cor','Estoque (barras)','Estoque (kg)','Classe','Descontinuado'];
  const rows=[['Classe ABC e perfis descontinuados · '+nomeEmp()],['Gerado em '+new Date().toLocaleString('pt-BR')+' · segue os filtros da tela'],[],cab,
    ...L.map(i=>[i.ln,i.base,i.cod,i.material,i.cor,+i.est||0,+i.est>0&&i.peso_barra?+(i.est*i.peso_barra).toFixed(1):null,i.classe||'',i.descont?'Sim':''])];
  const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=[{wch:18},{wch:12},{wch:16},{wch:52},{wch:10},{wch:14},{wch:12},{wch:8},{wch:14}];const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Classe ABC');
  XLSX.writeFile(wb,'Classe_ABC_'+(nomeEmp()||'perfis').replace(/\s+/g,'_')+'_'+new Date().toISOString().slice(0,10)+'.xlsx');reg('baixou Excel da Classe ABC');}
function jspdf(){return window.jspdf?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
const JPG={};function jpg(src){if(!src)return Promise.resolve(null);return JPG[src]=JPG[src]||new Promise(r=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);try{r([c.toDataURL('image/jpeg',.85),im.width,im.height]);}catch(_){r(null);}};im.onerror=()=>r(null);im.src=src;});}
async function pdf(){const D=IT.filter(i=>i.descont);if(!D.length){status('Nenhum perfil marcado como descontinuado.',true);return;}
  const bt=document.getElementById('abPdf');if(bt)bt.disabled=true;status('Gerando o PDF…');
  try{await jspdf();const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}),W=210,H=297,M=10;
  const cols=[34,30,72,18,10,26],X=[M];cols.forEach((c,k)=>X.push(X[k]+c));let y=0,pg=1;
  const foot=()=>{doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(120);doc.text('FC Consultoria em Esquadria · fc-consultoria.github.io',M,H-6);doc.text('Página '+pg,W-M,H-6,{align:'right'});};
  const head=()=>{doc.setFillColor(31,78,90);doc.rect(M,y,W-2*M,8,'F');doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(255);
    ['Desenho 2D','Perfil','Descrição','Cor','Cl.','Estoque'].forEach((t,k)=>doc.text(t,k===5?X[6]-2:X[k]+2,y+5.3,k===5?{align:'right'}:{}));y+=8;};
  const kgI=i=>+i.est>0&&i.peso_barra?i.est*i.peso_barra:0,tb=D.reduce((s,i)=>s+Math.max(0,+i.est||0),0),tk=D.reduce((s,i)=>s+kgI(i),0);
  doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(31,78,90);doc.text('Perfis descontinuados — '+(nomeEmp()||''),M,16);
  doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(70);
  doc.text(doc.splitTextToSize(`${CFG&&CFG.base_em?'Estoque de '+new Date(CFG.base_em+'T12:00').toLocaleDateString('pt-BR')+'. ':''}${D.length} itens descontinuados: ${n(tb)} barras e ${n(tk)} kg em estoque para vender até zerar. Gerado em ${new Date().toLocaleString('pt-BR')}.`,W-2*M),M,23);
  y=32;head();let last=null;
  for(const i of D){doc.setFontSize(7.5);const ds=doc.splitTextToSize(i.material||'',cols[2]-4),f=foto(i),rh=Math.max(f?22:12,ds.length*3.3+4);
    if(i.ln!==last){if(y+7+rh>H-14){foot();doc.addPage();pg++;y=12;head();}doc.setFillColor(214,230,234);doc.rect(M,y,W-2*M,7,'F');doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(31,78,90);doc.text(i.ln,M+2,y+4.8);y+=7;last=i.ln;}
    if(y+rh>H-14){foot();doc.addPage();pg++;y=12;head();}
    doc.setDrawColor(200,208,211);doc.setLineWidth(.2);doc.line(M,y+rh,W-M,y+rh);
    const j=await jpg(f);if(j){const [d,iw,ih]=j,s=Math.min((cols[0]-2)/iw,(rh-2)/ih);try{doc.addImage(d,'JPEG',X[0]+1+(cols[0]-2-iw*s)/2,y+1+(rh-2-ih*s)/2,iw*s,ih*s);}catch(_){}}
    const m=k=>y+(rh-k*3.3)/2+2.6;doc.setTextColor(20);doc.setFont('helvetica','bold');doc.setFontSize(9);doc.text(String(i.base||i.cod),X[1]+2,m(2));
    doc.setFont('helvetica','normal');doc.setFontSize(6.8);doc.setTextColor(90);doc.text(String(i.cod),X[1]+2,m(2)+3.3);
    doc.setFontSize(7.5);doc.setTextColor(20);doc.text(ds,X[2]+2,m(ds.length));doc.text(i.cor||'—',X[3]+2,m(1));doc.text(i.classe||'—',X[4]+2,m(1));
    doc.setFont('helvetica','bold');doc.text(n(i.est)+' br',X[6]-2,m(kgI(i)?2:1),{align:'right'});doc.setFont('helvetica','normal');
    if(kgI(i)){doc.setFontSize(6.5);doc.setTextColor(110);doc.text(n(kgI(i),1)+' kg',X[6]-2,m(2)+3.3,{align:'right'});}
    y+=rh;}
  if(y+10>H-14){foot();doc.addPage();pg++;y=12;}
  doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(20);doc.text('Total em estoque',X[2]+2,y+6);doc.text(n(tb)+' br · '+n(tk)+' kg',X[6]-2,y+6,{align:'right'});foot();
  doc.save('Perfis_descontinuados_'+(nomeEmp()||'').replace(/\s+/g,'_')+'_'+new Date().toISOString().slice(0,10)+'.pdf');reg('baixou PDF dos descontinuados');status('✓ PDF pronto.');}
  catch(e){status('⚠ Não consegui gerar o PDF: '+(e&&e.message||''),true);}
  if(bt)bt.disabled=false;}

/* ---------- eventos ---------- */
function liga(){const b=document.getElementById('abBox');if(!b||b.dataset.on)return;b.dataset.on='1';
  b.addEventListener('click',e=>{const t=e.target;
    const cl=t.closest('[data-abcl]');if(cl){S.cl=cl.dataset.abcl;b.querySelectorAll('[data-abcl]').forEach(x=>x.classList.toggle('on',x===cl));pintaTab();return;}
    const c=t.closest('[data-abc]');if(c){const i=IT.find(x=>x.cod===c.dataset.abc);if(!i)return;marca([i.cod],{classe:i.classe===c.dataset.v?'':c.dataset.v});if(i.classe==='')i.classe=null;pintaTab();return;}
    const d=t.closest('[data-abd]');if(d){const i=IT.find(x=>x.cod===d.dataset.abd);if(!i)return;marca([i.cod],{descont:!i.descont});reg((i.descont?'descontinuou ':'manteve ')+i.cod);pintaTab();return;}
    const lt=t.closest('[data-ablt]');if(lt){const v=lt.dataset.ablt,L=[...S.sel];if(!L.length)return;marca(L,v==='D1'?{descont:true}:v==='D0'?{descont:false}:{classe:v});
      if(v==='')IT.forEach(i=>{if(i.classe==='')i.classe=null;});reg('marcou '+L.length+' perfis em lote ('+(v==='D1'?'descontinuar':v==='D0'?'manter':v||'sem classe')+')');S.sel.clear();pintaTab();return;}
    const z=t.closest('[data-abz]');if(z){const i=IT.find(x=>x.cod===z.dataset.abz);if(!i)return;const o=document.createElement('div');o.id='abZoom';o.innerHTML=`<img src="${h(foto(i))}" alt="">`;o.onclick=()=>o.remove();document.body.appendChild(o);return;}
    const up=t.closest('[data-abup]');if(up){S.pick=up.dataset.abup;const f=document.getElementById('abFotoF');f.value='';f.click();return;}
    const ps=t.closest('[data-abps]');if(ps){S.pick=ps.dataset.abps;pintaTab();const el=document.querySelector(`[data-abdrop="${CSS_esc(S.pick)}"]`);if(el){el.focus();el.scrollIntoView({block:'center'});}status('Tire o print (Win+Shift+S) e aperte Ctrl+V aqui. Esc cancela.');return;}
    const rm=t.closest('[data-abrm]');if(rm){marca([rm.dataset.abrm],{foto:''});const i=IT.find(x=>x.cod===rm.dataset.abrm);if(i)i.foto=null;pintaTab();return;}
    if(t.id==='abPdf'){pdf();return;}if(t.id==='abXls'){excel();return;}if(t.id==='abImp'){const f=document.getElementById('abImpF');f.value='';f.click();return;}});
  b.addEventListener('change',e=>{const t=e.target;
    if(t.id==='abLn'){S.ln=t.value;pintaTab();return;}if(t.id==='abCor'){S.cor=t.value;pintaTab();return;}if(t.id==='abSoE'){S.soE=t.checked;pintaTab();return;}
    if(t.id==='abAll'){lista().forEach(i=>t.checked?S.sel.add(i.cod):S.sel.delete(i.cod));pintaTab();return;}
    if(t.dataset.absel){t.checked?S.sel.add(t.dataset.absel):S.sel.delete(t.dataset.absel);const lt=document.querySelector('#abBox .abLote');if(lt){const d=document.createElement('div');d.innerHTML=lote(lista());lt.replaceWith(d.firstElementChild);}return;}
    if(t.id==='abImpF'&&t.files[0]){importa(t.files[0]);return;}if(t.id==='abFotoF'&&t.files[0]&&S.pick){poeFoto(S.pick,t.files[0]);}});
  let tq;b.addEventListener('input',e=>{if(e.target.id==='abQ'){S.q=e.target.value;clearTimeout(tq);tq=setTimeout(pintaTab,150);}});
  b.addEventListener('dragover',e=>{const d=e.target.closest('[data-abdrop]');if(d){e.preventDefault();d.classList.add('over');}});
  b.addEventListener('dragleave',e=>{const d=e.target.closest('[data-abdrop]');if(d)d.classList.remove('over');});
  b.addEventListener('drop',e=>{const d=e.target.closest('[data-abdrop]');if(!d)return;e.preventDefault();const f=[...(e.dataTransfer&&e.dataTransfer.files||[])].find(x=>x.type.startsWith('image/'));if(f)poeFoto(d.dataset.abdrop,f);});}
const CSS_esc=s=>window.CSS&&CSS.escape?CSS.escape(s):String(s).replace(/"/g,'\\"');
function wire(){const b=document.getElementById('abBox');if(!b)return;if(Demp!==emp()||(!carregado&&!carregando)){carregar();return;}liga();}
addEventListener('beforeunload',e=>{if(FILA.size){salvaFila();e.preventDefault();e.returnValue='';}});

window.FCClasseABC={html,wire,recarregar:carregar};
})();
