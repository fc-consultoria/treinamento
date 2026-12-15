/* Simulador de Compras · Estoque × Vendas (aba "sim" do link do cliente).
   Duas empresas no mesmo grupo: Distribuidora (revenda + abastece a fábrica) e Fábrica (atende obra).
   Fábrica: pedido à distribuidora = consumo mensal × cobertura − estoque da fábrica.
   Distribuidora: compra ao fornecedor = (revenda + consumo da fábrica) × cobertura + pedido da fábrica − estoque.
   Dados: sb.rpc('simc_ler' | 'simc_salvar' | 'simc_excluir'). Mesma lógica da planilha Simulador_Compras_CB. */
(function(){
const h=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=(v,d)=>(v==null||v===''||isNaN(v))?'':Number(v).toLocaleString('pt-BR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0});
const num=v=>{if(v==null||v==='')return null;const x=Number(String(v).replace(/\./g,'').replace(',','.'));return isNaN(x)?null:x;};
const numIn=v=>{if(v==null)return null;const s=String(v).trim();if(!s)return null;const x=Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s);return isNaN(x)?null:x;};
const vIn=v=>v==null?'':String(v).replace('.',',');
const tok=()=>{try{return (typeof PESSOA!=='undefined'&&PESSOA)?PESSOA.token:null;}catch(_){return null;}};
const emp=()=>{try{return at;}catch(_){return null;}};
const quem=()=>{try{return (typeof PESSOA!=='undefined'&&PESSOA)?PESSOA.nome:'FC';}catch(_){return 'FC';}};
const reg=a=>{try{if(tok())sb.rpc('emp_registrar',{p_token:tok(),p_area:'simulador',p_acao:a}).then(()=>{},()=>{});}catch(_){}};

let C=null,IT=[],Demp=null,carregando=false,erro='',msg='',REQ=0;/* 16/11/2026: dados presos à empresa (Demp); resposta de outra empresa é descartada */
const S={v:'sg',q:'',st:'',al:false,guard:false,verOrig:false,ln:'',sf:false,sc:false,de:'',bg:'',pr:'',sel:new Set()};
let LS=null,lsErro=false,tLs=null;
const FILA=new Map();let tSalva=null,salvando=false;

/* ---------- cálculo ---------- */
const up=x=>Math.ceil(x-1e-9),dn=x=>Math.floor(x+1e-9);
function calc(i){const c=C||{},mes=(+c.periodo||90)/30,exc=+c.exc||2,barra=+c.barra||6;
  const estF=Math.max(0,+i.est_f||0),consM=(+i.cons_f||0)/mes,cobF=i.cob_f!=null?+i.cob_f:+c.cob_f||2,idF=consM*cobF;
  const ped=Math.max(0,up(idF-estF+(+i.aj_f||0))),cobAF=consM?estF/consM:null;
  const stF=consM===0?(ped>0?'PEDIR':estF>0?'SEM CONSUMO':'—'):ped>0?'PEDIR':cobAF>cobF*exc?'EXCESSO':'OK';
  const rev=Math.max(0,(+i.sai_d||0)-(+i.transf||0)),revM=rev/mes,dem=revM+consM,cobD=i.cob_d!=null?+i.cob_d:+c.cob_d||2,idD=dem*cobD;
  const estD=Math.max(0,+i.est_d||0),comp=i.parar?0:Math.max(0,up(idD+ped-estD+(+i.aj_d||0))),cobAD=dem?Math.max(0,estD-ped)/dem:null;
  const stD=i.parar?'NÃO COMPRAR':dem===0?(comp>0?'COMPRAR':estD>0?'SEM MOVIMENTO':'—'):comp>0?'COMPRAR':cobAD>cobD*exc?'EXCESSO':'OK';
  const estT=estD+estF,cobT=dem?estT/dem:null;
  const stG=i.parar&&!(ped>0)?'NÃO COMPRAR':comp>0?'COMPRAR':ped>0?'SÓ TRANSFERIR':dem===0?(estT>0?'SEM MOVIMENTO':'—'):cobT>(+c.cob_d||2)*exc?'EXCESSO NO GRUPO':'OK';
  const kgm=i.kgm!=null?+i.kgm:null,al=[];
  if((+i.est_f||0)<0)al.push('Estoque negativo na fábrica ('+n(i.est_f)+')');
  if((+i.est_d||0)<0)al.push('Estoque negativo na distribuidora ('+n(i.est_d)+')');
  if(!kgm)al.push('Sem peso');else if(kgm>(+c.kgm_max||3))al.push('Verificar peso');
  return {consM,cobF,idF,ped,cobAF,stF,excF:Math.max(0,dn(estF-idF)),rev,revM,dem,cobD,idD,comp,cobAD,stD,excD:Math.max(0,dn(estD-idD)),
    estT,cobT,stG,kgPed:ped*(kgm||0)*barra,kgComp:comp*(kgm||0)*barra,al};}

/* ---------- dados ---------- */
async function carregar(){const e0=emp(),my=++REQ;carregando=true;erro='';
  if(Demp!==e0){C=null;IT=[];LS=null;S.verOrig=false;}Demp=e0;pinta();
  let c=null,it=[],ls=[],le=false,er='';
  try{const r=await sb.rpc('simc_ler',{p_token:tok(),p_emp:tok()?null:e0});if(r.error)throw r.error;
    c=r.data.cfg||{};it=r.data.itens||[];
    try{const l=await sb.rpc('simc_listas_ler',{p_token:tok(),p_emp:tok()?null:e0});if(l.error)throw l.error;ls=l.data||[];}catch(_){ls=[];le=true;}}
  catch(e){er=/permiss/i.test(e&&e.message||'')?'Seu acesso não inclui o Simulador de Compras. Fale com a FC.':'Não foi possível carregar o simulador agora. Tente de novo.';}
  if(my!==REQ)return;if(e0!==emp()){carregando=false;C=null;IT=[];return;}/* trocou de cliente no meio: não mistura */
  C=er?null:c;IT=er?[]:it;LS=ls;lsErro=le;erro=er;carregando=false;if(!er)reg('abriu o simulador de compras');pinta();}
function agenda(cod,campos){const e=Demp,k=e+'\u0001'+cod,a=FILA.get(k)||{e,x:{cod}};Object.assign(a.x,campos);FILA.set(k,a);clearTimeout(tSalva);tSalva=setTimeout(salvaFila,700);status('Salvando…');}
async function salvaFila(){if(salvando||!FILA.size)return;salvando=true;const L=[...FILA.entries()];FILA.clear();
  const G={};L.forEach(([k,a])=>{(G[a.e]=G[a.e]||[]).push([k,a]);});/* cada empresa grava só os itens dela */
  let falhou=false;
  for(const e of Object.keys(G)){try{const r=await sb.rpc('simc_salvar',{p_token:tok(),p_emp:tok()?null:e,p_cfg:null,p_itens:G[e].map(([,a])=>a.x)});if(r.error)throw r.error;}
    catch(_){falhou=true;G[e].forEach(([k,a])=>{const b=FILA.get(k);FILA.set(k,b?{e:a.e,x:Object.assign({},a.x,b.x)}:a);});}}
  if(falhou){status('⚠ Não salvou. Vou tentar de novo.',true);setTimeout(salvaFila,4000);}else status('✓ Salvo às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}));
  salvando=false;if(FILA.size)salvaFila();}
async function salvaCfg(campos){Object.assign(C,campos);status('Salvando…');
  const r=await sb.rpc('simc_salvar',{p_token:tok(),p_emp:tok()?null:Demp,p_cfg:campos,p_itens:null});status(r.error?'⚠ Não salvou o parâmetro':'✓ Parâmetro salvo',!!r.error);pinta();}
function status(t,ruim){setTimeout(pintaSalvar,0);const s=document.getElementById('scSt');if(s){s.textContent=t;s.style.color=ruim?'var(--bad)':'var(--muted)';}}

/* 15/12/2026 · botão Salvar (grava na hora) e aviso ao atualizar a página com algo ainda não gravado. O salvamento automático continua. */
const pend=()=>FILA.size>0||salvando;
function pintaSalvar(){const b=document.getElementById('scSave');if(!b)return;const p=pend();b.textContent=p?'💾 Salvar agora':'💾 Salvar';b.style.background=p?'var(--warn)':'var(--accent)';b.style.borderColor=p?'var(--warn)':'var(--accent)';}
const confirmaCampo=()=>{const a=document.activeElement,b=document.getElementById('scBox');if(a&&b&&b.contains(a)&&/^(INPUT|SELECT)$/.test(a.tagName))a.blur();};
const campoRuim=()=>[...document.querySelectorAll('#scBox [data-sgq]')].find(x=>{const v=x.value.trim(),q=v?numIn(v):0;return q==null||q<0||q%1;});
async function salvarJa(){confirmaCampo();const x=campoRuim();if(x){x.style.borderColor='var(--bad)';x.focus();status('⚠ Corrija a quantidade de '+x.dataset.sgq+': digite um número inteiro de barras.',true);return;}
  clearTimeout(tSalva);if(pend())status('Salvando…');
  for(let k=0;k<100&&pend();k++){if(!salvando)await salvaFila();if(FILA.size&&!salvando)break;if(salvando)await new Promise(z=>setTimeout(z,100));}
  if(!pend())status('✓ Tudo salvo às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})+'. Pode atualizar a página.');}
addEventListener('beforeunload',e=>{confirmaCampo();if(pend()){clearTimeout(tSalva);salvaFila();e.preventDefault();e.returnValue='';}});

/* ---------- tela ---------- */
const COR={COMPRAR:'p-bad',PEDIR:'p-bad','SÓ TRANSFERIR':'p-warn',OK:'p-ok',EXCESSO:'p-acc','EXCESSO NO GRUPO':'p-acc','SEM MOVIMENTO':'p-mut','SEM CONSUMO':'p-mut','NÃO COMPRAR':'p-bad','—':'p-mut'};
const pill=s=>`<span class="pill ${COR[s]||'p-mut'}" style="white-space:nowrap">${h(s)}</span>`;
const VIS=[['sg','🟢 Sugestão de compra'],['dr','📋 Proposta para a Direção'],['d','🏬 Distribuidora'],['f','🏭 Fábrica'],['g','🔗 Grupo'],['lc','🛒 Lista de compra'],['lt','🚚 Lista de transferência']];
function lista(){const q=S.q.trim().toLowerCase();
  return IT.map(i=>({i,r:calc(i)})).filter(({i,r})=>{
    if(q&&!((i.cod||'')+' '+(i.material||'')).toLowerCase().includes(q))return false;
    if(S.al&&!r.al.length)return false;
    if(S.v==='dr'){if(i.destino!=='atacado')return false;if(S.ln&&(i.linha||'Outros')!==S.ln)return false;return true;}
    if(S.v==='sg'){if(S.de&&(S.de==='-'?!!i.destino:i.destino!==S.de))return false;if(S.bg&&(S.bg==='-'?!!i.bag:i.bag!==S.bg))return false;if(S.ln&&(i.linha||'Outros')!==S.ln)return false;if(S.pr&&(S.pr==='s')!==!!i.parar)return false;if(S.sf&&!(+i.sug_f>0))return false;if(S.sc&&!(+i.comp_m>0))return false;return true;}
    if(S.v==='lc')return r.comp>0;if(S.v==='lt')return r.ped>0;
    if(S.st){const st=S.v==='d'?r.stD:S.v==='f'?r.stF:r.stG;if(st!==S.st)return false;}
    return true;});}
function kpis(){const R=IT.map(calc),s=(f)=>R.reduce((a,r)=>a+f(r),0);
  const box=(t,v,sub,cor)=>`<div class="box" style="margin:0"><div class="nota">${t}</div><b style="font-size:20px;${cor?'color:'+cor:''}">${v}</b>${sub?`<div class="nota">${sub}</div>`:''}</div>`;
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:12px">
   ${box('🏬 Comprar do fornecedor',n(R.filter(r=>r.comp>0).length)+' itens',n(s(r=>r.comp))+' barras · '+n(s(r=>r.kgComp),1)+' kg','var(--bad)')}
   ${box('🚚 Transferir p/ fábrica',n(R.filter(r=>r.ped>0).length)+' itens',n(s(r=>r.ped))+' barras · '+n(s(r=>r.kgPed),1)+' kg','var(--warn)')}
   ${box('🏬 Estoque distribuidora',n(IT.reduce((a,i)=>a+Math.max(0,+i.est_d||0),0))+' br',n(R.filter(r=>r.stD==='EXCESSO').length)+' em excesso')}
   ${box('🏭 Estoque fábrica',n(IT.reduce((a,i)=>a+Math.max(0,+i.est_f||0),0))+' br',n(R.filter(r=>r.stF==='EXCESSO').length)+' em excesso')}
   ${box('⚠ Alertas',n(R.filter(r=>r.al.length).length),n(R.filter(r=>r.al.includes('Sem peso')).length)+' sem peso')}
   ${box('📦 Itens cadastrados',n(IT.length),n(IT.filter(i=>(+i.sai_d||0)+(+i.cons_f||0)>0).length)+' com movimento')}</div>`;}
function params(){const c=C||{},d=k=>Math.round((+c[k]||0)*30);
  const f=(k,l,v,t)=>`<label class="nota" style="color:var(--fg);font-weight:600;min-width:130px;flex:1">${l}<input class="inpx" data-cf="${k}" inputmode="decimal" value="${h(v)}" title="${h(t)}" style="margin-top:4px;padding:7px 9px;font-size:14px"></label>`;
  return `<details class="box" style="margin:0 0 12px" ${IT.length?'':'open'}><summary style="cursor:pointer;font-weight:700">⚙ Parâmetros · período ${h(c.periodo||90)} dias · cobertura ${d('cob_d')} dias (distribuidora) e ${d('cob_f')} dias (fábrica)</summary>
   <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
    ${f('periodo','Período das saídas (dias)',c.periodo||90,'Quantos dias o relatório de saídas/consumo cobre.')}
    ${f('cob_d','Cobertura distribuidora (dias)',d('cob_d'),'Quantos dias de venda o estoque da distribuidora deve cobrir.')}
    ${f('cob_f','Cobertura fábrica (dias)',d('cob_f'),'Quantos dias de consumo o estoque da fábrica deve cobrir.')}
    ${f('exc','Excesso acima de (× cobertura)',vIn(c.exc||2),'Marca EXCESSO quando o estoque cobre mais que esse múltiplo da cobertura.')}
    ${f('kgm_max','Peso máx. esperado (kg/m)',vIn(c.kgm_max||3),'Pesos acima disso recebem o alerta Verificar peso.')}
    ${f('barra','Comprimento da barra (m)',vIn(c.barra||6),'Converte kg/m em kg por barra.')}</div>
   <p class="nota" style="margin:8px 0 0">Base de estoque: ${c.base_em?h(String(c.base_em).split('-').reverse().join('/')):'—'}${c.por?' · última alteração: '+h(c.por):''}. Os pesos são de referência (base FC): confirme com o fornecedor.</p></details>`;}
function barra(){const sts=S.v==='d'?['COMPRAR','NÃO COMPRAR','OK','EXCESSO','SEM MOVIMENTO']:S.v==='f'?['PEDIR','OK','EXCESSO','SEM CONSUMO']:S.v==='g'?['COMPRAR','NÃO COMPRAR','SÓ TRANSFERIR','OK','EXCESSO NO GRUPO','SEM MOVIMENTO']:[];
  return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${VIS.map(([k,l])=>`<button class="btn" type="button" data-scv="${k}" ${S.v===k?'style="background:var(--accent);color:#fff;border-color:var(--accent)"':''}>${l}</button>`).join('')}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
   <input class="inpx" id="scQ" type="search" placeholder="Código ou descrição" value="${h(S.q)}" style="flex:1;min-width:170px;margin:0">
   ${sts.length?`<select class="inpx" id="scS" style="width:auto;margin:0"><option value="">Todos os status</option>${sts.map(s=>`<option ${s===S.st?'selected':''}>${h(s)}</option>`).join('')}</select>`:''}
   ${S.v==='sg'?sgFiltros():S.v==='dr'?drFiltros():`<label class="nota" style="display:flex;gap:6px;align-items:center;color:var(--fg)"><input type="checkbox" id="scA" ${S.al?'checked':''}> só com alerta</label>`}
   ${S.v==='lc'||S.v==='lt'?'':`<button class="btn" type="button" id="scSave" title="Grava agora tudo o que foi digitado e marcado" style="background:var(--accent);color:#fff;border-color:var(--accent)">💾 Salvar</button>`}
   <button class="btn" type="button" id="scNovo">＋ Item novo</button>
   <button class="btn" type="button" id="scImp">📥 Anexar estoque</button>
   ${S.v==='dr'?`<button class="btn" type="button" id="drPdf" style="background:var(--accent);color:#fff;border-color:var(--accent)">📄 PDF da proposta</button><button class="btn" type="button" id="drObra">📄 Lista para a obra</button>`:''}
   ${S.v==='sg'?`<button class="btn" type="button" id="sgImp" style="background:var(--ok-soft);border-color:var(--ok);color:var(--ok)">📎 Anexar sugestão de compra</button><button class="btn" type="button" id="sgPdf">📄 PDF</button>`:''}
   <button class="btn" type="button" id="scX">⬇ Excel</button>
   <span class="nota" id="scSt"></span></div>`;}
const inp=(i,k,w)=>`<input data-ci="${h(i.cod)}" data-k="${k}" inputmode="decimal" value="${h(vIn(i[k]))}" style="width:${w||62}px;padding:4px 6px;border:1px solid var(--line);border-radius:7px;background:#fff8e1;color:#222;font:13px var(--f-m,inherit);text-align:right">`;
const td=(v,b,extra)=>`<td style="text-align:right;${b?'font-weight:800;':''}${extra||''}">${v}</td>`;
/* 15/12/2026 · descrição em destaque + etiqueta da cor (lida do próprio texto do material; sigla sem tradução certa aparece como está) */
const CORES={branco:['Branco','#ffffff','#1b2a33','#9fb0ba'],preto:['Preto','#16191c','#ffffff','#16191c'],bronze:['Bronze','#6b4423','#ffffff','#6b4423'],natural:['Natural','#cfd5d9','#1b2a33','#98a4ab'],outra:['','#e9eef1','#1b2a33','#9fb0ba']};
function corDe(m){const U=String(m||'').toUpperCase();let x;
  if(x=U.match(/\bCH\s?(\d{4})(\s*\/\s*BZ\s?\d{4})?/))return ['outra',x[0].replace(/\s+/g,'')];
  if(x=U.match(/\bBZ\s?(\d{4})\b/))return ['bronze','Bronze '+x[1]];
  if(/\b(BRANCO|BRANCA|BCO|BC)\b/.test(U))return ['branco'];if(/\b(PRETO|PRETA|PRT|PT|PTF)\b/.test(U))return ['preto'];
  if(/\b(BRONZE|BRZ|BZ)\b/.test(U))return ['bronze'];if(/\b(NATURAL|NT|NF)\b/.test(U))return ['natural'];
  if(/\bNB\b/.test(U))return ['outra','NB'];return null;}
function corTag(m){const c=corDe(m);if(!c)return '';const k=CORES[c[0]];
  return `<span style="display:inline-block;margin-top:5px;padding:3px 12px;border-radius:7px;background:${k[1]};color:${k[2]};border:1.5px solid ${k[3]};font:700 13px var(--f-b);white-space:nowrap">${h(c[1]||k[0])}</span>`;}
const matTxt=i=>`<div style="font:700 15px/1.3 var(--f-b);color:var(--fg)">${h(i.material)}</div>${corTag(i.material)}`;
function tabela(L){if(S.v==='dr')return drHtml(L);if(S.v==='sg')return sgHtml(L);if(S.v==='lc'||S.v==='lt')return listaHtml(L);
  if(!L.length)return `<p class="nota">${S.v==='lc'?'Nada para comprar com os dados atuais.':S.v==='lt'?'Nada para transferir com os dados atuais.':'Nenhum item com esses filtros.'}</p>`;
  const cod=i=>`<td class="mono" style="white-space:nowrap">${h(i.cod)}${i.novo?' <span class="pill p-ok" title="Item incluído na plataforma">novo</span>':''}</td><td style="min-width:240px">${matTxt(i)}</td>`;
  const al=r=>`<td>${r.al.map(a=>`<span class="pill ${/negativo|Verificar/.test(a)?'p-bad':'p-warn'}" style="white-space:nowrap;margin:1px">${h(a)}</span>`).join('')}</td>`;
  const kgm=i=>`<td title="${h(i.kgm_fonte||'Sem peso na base FC: preencha')}">${inp(i,'kgm',58)}</td>`;
  const del=i=>i.novo?`<td><button class="mini" type="button" data-scdel="${h(i.cod)}" title="Excluir item novo">🗑</button></td>`:'<td></td>';
  let th,rows;
  if(S.v==='d'){th=['Código','Material','kg/m','Estoque','Saídas período','Transf. p/ fábrica','Revenda/mês','Consumo fáb./mês','Cobertura (dias)','Estoque ideal','Pedido da fábrica','Ajuste','COMPRA (barras)','Compra (kg)','Cobertura atual (meses)','Status','Alerta',''];
    rows=L.map(({i,r})=>`<tr data-row="${h(i.cod)}">${cod(i)}${kgm(i)}<td>${inp(i,'est_d')}</td><td>${inp(i,'sai_d')}</td><td>${inp(i,'transf')}</td>${td(n(r.revM,1))}${td(n(r.consM,1))}<td><input data-ci="${h(i.cod)}" data-k="cob_d" data-dias="1" inputmode="numeric" placeholder="${Math.round(r.cobD*30)}" value="${i.cob_d!=null?Math.round(i.cob_d*30):''}" style="width:52px;padding:4px 6px;border:1px solid var(--line);border-radius:7px;background:#fff8e1;color:#222;text-align:right"></td>${td(n(r.idD,1))}${td(r.ped?n(r.ped):'-')}<td>${inp(i,'aj_d',50)}</td>${td(r.comp?n(r.comp):'-',1,r.comp?'color:var(--bad)':'')}${td(r.kgComp?n(r.kgComp,1):'-')}${td(r.cobAD!=null?n(r.cobAD,1):'')}<td>${pill(r.stD)}</td>${al(r)}${del(i)}</tr>`);}
  else if(S.v==='f'){th=['Código','Material','kg/m','Estoque fábrica','Consumo obra (período)','Consumo/mês','Cobertura (dias)','Estoque ideal','Ajuste','PEDIDO À DISTRIBUIDORA','Pedido (kg)','Excesso (barras)','Cobertura atual (meses)','Status','Alerta',''];
    rows=L.map(({i,r})=>`<tr data-row="${h(i.cod)}">${cod(i)}${kgm(i)}<td>${inp(i,'est_f')}</td><td>${inp(i,'cons_f')}</td>${td(n(r.consM,1))}<td><input data-ci="${h(i.cod)}" data-k="cob_f" data-dias="1" inputmode="numeric" placeholder="${Math.round(r.cobF*30)}" value="${i.cob_f!=null?Math.round(i.cob_f*30):''}" style="width:52px;padding:4px 6px;border:1px solid var(--line);border-radius:7px;background:#fff8e1;color:#222;text-align:right"></td>${td(n(r.idF,1))}<td>${inp(i,'aj_f',50)}</td>${td(r.ped?n(r.ped):'-',1,r.ped?'color:var(--warn)':'')}${td(r.kgPed?n(r.kgPed,1):'-')}${td(r.excF?n(r.excF):'-')}${td(r.cobAF!=null?n(r.cobAF,1):'')}<td>${pill(r.stF)}</td>${al(r)}${del(i)}</tr>`);}
  else if(S.v==='g'){th=['Código','Material','Estoque distrib.','Estoque fábrica','Estoque total','Demanda/mês','Cobertura total (meses)','Pedido fábrica','Compra fornecedor','Situação'];
    rows=L.map(({i,r})=>`<tr>${cod(i)}${td(n(Math.max(0,+i.est_d||0)))}${td(n(Math.max(0,+i.est_f||0)))}${td(n(r.estT))}${td(n(r.dem,1))}${td(r.cobT!=null?n(r.cobT,1):'')}${td(r.ped?n(r.ped):'-')}${td(r.comp?n(r.comp):'-',1)}<td>${pill(r.stG)}</td></tr>`);}
  else if(S.v==='lc'){th=['Código','Material','Barras','kg','Estoque distrib.','Pedido da fábrica','Revenda/mês'];
    rows=L.map(({i,r})=>`<tr>${cod(i)}${td(n(r.comp),1)}${td(r.kgComp?n(r.kgComp,1):'sem peso')}${td(n(i.est_d))}${td(r.ped?n(r.ped):'-')}${td(n(r.revM,1))}</tr>`);}
  else{th=['Código','Material','Barras','kg','Estoque fábrica','Consumo/mês','Estoque distrib.'];
    rows=L.map(({i,r})=>`<tr>${cod(i)}${td(n(r.ped),1)}${td(r.kgPed?n(r.kgPed,1):'sem peso')}${td(n(i.est_f))}${td(n(r.consM,1))}${td(n(i.est_d))}</tr>`);}
  return `<div style="overflow:auto;max-height:70vh;border:1px solid var(--line);border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:13px">
   <thead><tr>${th.map(t=>`<th style="position:sticky;top:0;background:var(--surface-2);text-align:left;padding:7px 6px;font-size:12px;border-bottom:1px solid var(--line);z-index:1">${h(t)}</th>`).join('')}</tr></thead>
   <tbody>${rows.map(r=>r.replace('<tr','<tr style="border-top:1px solid var(--line)"')).join('')}</tbody></table></div>
   <p class="nota" style="margin-top:6px">${L.length} itens. Amarelo = você preenche (salva sozinho). Cobertura em branco usa o padrão dos parâmetros.</p>`;}
function corpo(){if(Demp!==emp()||(carregando&&!C))return '<p class="nota">Carregando o simulador…</p>';
  if(erro)return `<p class="nota" style="color:var(--bad)">${h(erro)}</p>`;if(!C)return '';
  return (S.v==='sg'?sgTopo():S.v==='dr'?drTopo():params()+kpis())+barra()+`<div id="scTab">${tabela(lista())}</div>
   <details class="box" style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">ℹ Como o cálculo funciona</summary><div class="nota" style="line-height:1.6;margin-top:8px">
   <b>Fábrica (atende obra):</b> consumo mensal = consumo do período ÷ (dias ÷ 30). Estoque ideal = consumo mensal × cobertura. <b>Pedido à distribuidora</b> = ideal − estoque da fábrica + ajuste (barra inteira, nunca negativo).<br>
   <b>Distribuidora (revenda + abastece a fábrica):</b> revenda = saídas − transferências para a fábrica. Demanda mensal = revenda mensal + consumo mensal da fábrica. <b>Compra ao fornecedor</b> = demanda × cobertura + pedido da fábrica − estoque + ajuste.<br>
   <b>Grupo:</b> as duas juntas. "Só transferir" = a fábrica precisa, mas a distribuidora tem: não precisa comprar.<br>
   Se as saídas da distribuidora já incluem as transferências para a fábrica, informe-as na coluna Transf. p/ fábrica para não contar o consumo duas vezes.</div></details>`;}
function html(){return `<div id="scBox">${corpo()}</div>`;}
function pinta(){const b=document.getElementById('scBox');if(!b)return;b.innerHTML=corpo();wire(true);}
function pintaTab(){const t=document.getElementById('scTab');if(t){t.innerHTML=tabela(lista());wireTab();}}


/* ---------- Lista de compra / transferência editáveis (08/11/2026) ----------
   "Gerar lista editável" grava a lista do cálculo como ORIGINAL (não muda mais) e cria a cópia de trabalho (atual).
   Tudo na cópia é editável. "Excluir lista em uso" descarta as edições e volta à original. Listas antigas ficam guardadas. */
const COLS={lc:[['cod','Código','t',110],['material','Material','t',300],['barras','Barras','n',70],['kg','kg','n',80],['est','Estoque distrib.','n',80],['ref','Pedido da fábrica','n',80],['obs','Observação','t',180]],
 lt:[['cod','Código','t',110],['material','Material','t',300],['barras','Barras','n',70],['kg','kg','n',80],['est','Estoque fábrica','n',80],['ref','Consumo/mês','n',80],['obs','Observação','t',180]]};
const ativa=()=>(LS||[]).find(l=>l.tipo===S.v&&l.ativa)||null;
const dtl=t=>t?new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
const tot=L=>({b:L.reduce((a,x)=>a+(+x.barras||0),0),k:L.reduce((a,x)=>a+(+x.kg||0),0)});
function linhasCalc(){const barra=+(C&&C.barra)||6;return IT.map(i=>({i,r:calc(i)})).filter(({r})=>S.v==='lc'?r.comp>0:r.ped>0).map(({i,r})=>S.v==='lc'
  ?{cod:i.cod,material:i.material,barras:r.comp,kg:Math.round(r.kgComp*100)/100,est:+i.est_d||0,ref:r.ped,obs:'',kgm:i.kgm!=null?+i.kgm:null}
  :{cod:i.cod,material:i.material,barras:r.ped,kg:Math.round(r.kgPed*100)/100,est:+i.est_f||0,ref:Math.round(r.consM*10)/10,obs:'',kgm:i.kgm!=null?+i.kgm:null});}
async function lsAcao(acao,extra,e){const r=await sb.rpc('simc_lista_acao',Object.assign({p_token:tok(),p_emp:tok()?null:(e||Demp),p_acao:acao,p_id:null,p_tipo:null,p_nome:null,p_linhas:null},extra||{}));
  if(r.error)throw r.error;return r.data;}
async function recarregaLS(){const e0=Demp;try{const l=await sb.rpc('simc_listas_ler',{p_token:tok(),p_emp:tok()?null:e0});if(l.error)throw l.error;if(e0===Demp){LS=l.data||[];lsErro=false;}}catch(_){lsErro=true;}}
function listaHtml(Lcalc){const tp=S.v,nm=tp==='lc'?'compra':'transferência',a=ativa(),cols=COLS[tp],q=S.q.trim().toLowerCase();
  const guard=(LS||[]).filter(l=>l.tipo===tp);
  const tabRO=(L,cap)=>{const t=tot(L);return `<div style="overflow:auto;max-height:65vh;border:1px solid var(--line);border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:13px">
     <thead><tr>${cols.map(c=>`<th style="position:sticky;top:0;background:var(--surface-2);text-align:left;padding:7px 6px;font-size:12px">${h(c[1])}</th>`).join('')}</tr></thead>
     <tbody>${L.map(x=>`<tr style="border-top:1px solid var(--line)">${cols.map(c=>`<td style="padding:5px 6px;${c[2]==='n'?'text-align:right':''}">${c[2]==='n'?n(x[c[0]],c[0]==='kg'?1:(x[c[0]]%1?1:0)):h(x[c[0]])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
     <p class="nota" style="margin-top:6px">${cap||''}${L.length} itens · ${n(t.b)} barras · ${n(t.k,1)} kg</p>`;};
  let topo='',corpo='';
  if(lsErro)topo=`<p class="nota" style="color:var(--warn)">⚠ As listas editáveis ainda não estão ativas no servidor. Mostrando a lista calculada (só leitura).</p>`;
  if(!a){const L=linhasCalc().filter(x=>!q||(x.cod+' '+x.material).toLowerCase().includes(q));
    topo+=`<div class="box" style="margin:0 0 10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;border:2px dashed var(--accent)">
      <div style="flex:1;min-width:220px"><b>Lista de ${nm} calculada</b><div class="nota">Toque em <b>Gerar lista editável</b> para poder mudar qualquer coluna. A lista original fica guardada para recuperar quando precisar.</div></div>
      ${lsErro?'':`<button class="btn" type="button" data-ls="nova" style="background:var(--accent);color:#fff;border-color:var(--accent)" ${linhasCalc().length?'':'disabled'}>📝 Gerar lista editável</button>`}</div>`;
    corpo=L.length?tabRO(L,'Prévia do cálculo · '):`<p class="nota">Nada para ${tp==='lc'?'comprar':'transferir'} com os dados atuais.</p>`;}
  else if(S.verOrig){topo=`<div class="box" style="margin:0 0 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="flex:1">📄 Lista ORIGINAL de ${dtl(a.criado_em)} (só leitura)</b><button class="btn" type="button" data-ls="fecharorig">← Voltar à lista em uso</button></div>`;
    corpo=tabRO((a.original||[]).filter(x=>!q||(x.cod+' '+x.material).toLowerCase().includes(q)),'Original · ');}
  else{const L=a.atual||[],t=tot(L),mud=JSON.stringify(a.atual)!==JSON.stringify(a.original);
    topo=`<div class="box" style="margin:0 0 10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <div style="flex:1;min-width:230px"><b>✏ Lista de ${nm} em uso</b> <span id="scLsPill" class="pill ${mud?'p-warn':'p-ok'}">${mud?'editada':'igual à original'}</span>
       <div class="nota">Gerada em ${dtl(a.criado_em)}${a.criado_por?' por '+h(a.criado_por):''}${a.por&&mud?' · última edição: '+h(a.por)+' '+dtl(a.atualizado):''} · <span id="scLsTot">${L.length} itens · <b>${n(t.b)} barras · ${n(t.k,1)} kg</b></span></div></div>
      <button class="btn" type="button" data-ls="add">＋ Linha</button>
      <button class="btn" type="button" data-ls="verorig">📄 Ver original</button>
      <button class="btn" type="button" data-ls="restaurar" ${mud?'':'disabled'} title="Apaga as edições e volta para a lista original">↩ Excluir lista em uso e voltar à original</button>
      <button class="btn" type="button" data-ls="nova" title="Guarda esta lista e gera outra com o cálculo de agora">🔄 Gerar nova do cálculo</button>
      <span class="nota" id="scLsSt"></span></div>`;
    const ix=L.map((x,k)=>[x,k]).filter(([x])=>!q||((x.cod||'')+' '+(x.material||'')).toLowerCase().includes(q));
    corpo=`<div style="overflow:auto;max-height:65vh;border:1px solid var(--line);border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:13px">
     <thead><tr>${cols.map(c=>`<th style="position:sticky;top:0;background:var(--surface-2);text-align:left;padding:7px 6px;font-size:12px;z-index:1">${h(c[1])}</th>`).join('')}<th style="position:sticky;top:0;background:var(--surface-2)"></th></tr></thead>
     <tbody>${ix.map(([x,k])=>`<tr style="border-top:1px solid var(--line)">${cols.map(c=>`<td style="padding:3px 4px"><input data-li="${k}" data-lk="${c[0]}" ${c[2]==='n'?'inputmode="decimal"':''} value="${h(c[2]==='n'?vIn(x[c[0]]):x[c[0]]??'')}" style="width:${c[3]}px;box-sizing:border-box;padding:4px 6px;border:1px solid var(--line);border-radius:7px;background:#fff8e1;color:#222;font:13px var(--f-b,inherit);${c[2]==='n'?'text-align:right':''}"></td>`).join('')}
       <td><button class="mini" type="button" data-lsdel="${k}" title="Tirar esta linha da lista">🗑</button></td></tr>`).join('')}</tbody></table></div>
     <p class="nota" style="margin-top:6px">Tudo em amarelo é editável e salva sozinho. Ao mudar as barras, o kg recalcula pelo peso do item (se você digitar o kg, vale o que você digitou). A original não muda.</p>`;}
  const gl=guard.length?`<details class="box" style="margin-top:12px" ${S.guard?'open':''} id="scGuard"><summary style="cursor:pointer;font-weight:700">🗂 Listas de ${nm} guardadas (${guard.length})</summary>
    <div style="overflow:auto;margin-top:8px"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr><th style="text-align:left">Gerada em</th><th style="text-align:left">Por</th><th style="text-align:right">Itens</th><th style="text-align:right">Barras (original)</th><th style="text-align:left">Situação</th><th></th></tr></thead>
    <tbody>${guard.map(l=>{const t=tot(l.original||[]);return `<tr style="border-top:1px solid var(--line)"><td>${dtl(l.criado_em)}</td><td>${h(l.criado_por||'')}</td><td style="text-align:right">${(l.original||[]).length}</td><td style="text-align:right">${n(t.b)}</td><td>${l.ativa?'<span class="pill p-ok">em uso</span>':'<span class="pill p-mut">guardada</span>'}</td>
      <td style="white-space:nowrap">${l.ativa?'':`<button class="mini" type="button" data-lsusar="${l.id}">Usar de novo</button> <button class="mini" type="button" data-lsexc="${l.id}" style="color:var(--bad)">Excluir</button>`}</td></tr>`;}).join('')}</tbody></table></div>
    <p class="nota" style="margin:6px 0 0">"Usar de novo" reabre a lista original daquela data como lista em uso (a atual fica guardada).</p></details>`:'';
  return topo+corpo+gl;}
function salvaLista(a){clearTimeout(tLs);const st=document.getElementById('scLsSt');if(st)st.textContent='Salvando…';
  {const t=tot(a.atual||[]),mud=JSON.stringify(a.atual)!==JSON.stringify(a.original),pl=document.getElementById('scLsPill'),tt=document.getElementById('scLsTot'),rs=document.querySelector('[data-ls="restaurar"]');
   if(pl){pl.className='pill '+(mud?'p-warn':'p-ok');pl.textContent=mud?'editada':'igual à original';}if(tt)tt.innerHTML=`${(a.atual||[]).length} itens · <b>${n(t.b)} barras · ${n(t.k,1)} kg</b>`;if(rs)rs.disabled=!mud;}
  const eL=Demp;tLs=setTimeout(async()=>{try{await lsAcao('editar',{p_id:a.id,p_linhas:a.atual},eL);a.atualizado=new Date().toISOString();a.por=quem();const s2=document.getElementById('scLsSt');if(s2){s2.textContent='✓ Salvo';s2.style.color='var(--muted)';}}
    catch(e){const s2=document.getElementById('scLsSt');if(s2){s2.textContent='⚠ Não salvou. Tente de novo.';s2.style.color='var(--bad)';}}},700);}
function wireLista(b){const a=ativa();
  b.querySelectorAll('[data-ls]').forEach(x=>x.onclick=async()=>{const k=x.dataset.ls;
    try{if(k==='nova'){const L=linhasCalc();if(!L.length){alert('Nada para '+(S.v==='lc'?'comprar':'transferir')+' com os dados atuais.');return;}
        if(a&&!confirm('Gerar uma lista nova com o cálculo de agora?\n\nA lista em uso fica guardada em "Listas guardadas", com a original dela.'))return;
        x.disabled=true;await lsAcao('nova',{p_tipo:S.v,p_linhas:L});reg('gerou lista de '+(S.v==='lc'?'compra':'transferência'));await recarregaLS();S.verOrig=false;pintaTab();}
      else if(k==='restaurar'){if(!confirm('Excluir a lista em uso (com todas as edições) e voltar para a lista original?'))return;
        const r=await lsAcao('restaurar',{p_id:a.id});Object.assign(a,r);reg('restaurou lista original');pintaTab();}
      else if(k==='verorig'){S.verOrig=true;pintaTab();}else if(k==='fecharorig'){S.verOrig=false;pintaTab();}
      else if(k==='add'){a.atual=(a.atual||[]).concat([{cod:'',material:'',barras:null,kg:null,est:null,ref:null,obs:'',kgm:null}]);salvaLista(a);S.q='';const qq=document.getElementById('scQ');if(qq)qq.value='';pintaTab();
        const ins=document.querySelectorAll('#scTab [data-lk="cod"]');if(ins.length)ins[ins.length-1].focus();}}
    catch(e){alert('Não foi possível agora: '+(e&&e.message||'tente de novo'));pintaTab();}});
  b.querySelectorAll('[data-li]').forEach(x=>{x.onchange=()=>{if(!a)return;const row=a.atual[+x.dataset.li],k=x.dataset.lk;if(!row)return;
      const tipo=(COLS[S.v].find(c=>c[0]===k)||[])[2];let v=x.value;
      if(tipo==='n'){v=numIn(v);if(x.value.trim()&&v==null){x.style.borderColor='var(--bad)';return;}}x.style.borderColor='';
      row[k]=v;if(k==='kg')row.kgMan=v!=null;
      if(k==='barras'&&!row.kgMan&&row.kgm){row.kg=Math.round((+v||0)*row.kgm*(+(C&&C.barra)||6)*100)/100;const kg=x.closest('tr').querySelector('[data-lk="kg"]');if(kg)kg.value=vIn(row.kg);}
      if(k==='cod'&&!row.material){const it=IT.find(i=>i.cod===String(v).trim());if(it){row.material=it.material;row.kgm=it.kgm!=null?+it.kgm:null;const m=x.closest('tr').querySelector('[data-lk="material"]');if(m)m.value=it.material;}}
      salvaLista(a);};
    x.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();x.blur();}};});
  b.querySelectorAll('[data-lsdel]').forEach(x=>x.onclick=()=>{if(!a)return;const row=a.atual[+x.dataset.lsdel];if(!confirm('Tirar '+(row&&row.cod||'esta linha')+' da lista em uso? (a original não muda)'))return;
    a.atual=a.atual.filter((_,k)=>k!==+x.dataset.lsdel);salvaLista(a);pintaTab();});
  const g=b.querySelector('#scGuard');if(g)g.ontoggle=()=>{S.guard=g.open;};
  b.querySelectorAll('[data-lsusar]').forEach(x=>x.onclick=async()=>{if(!confirm('Reabrir a lista original desta data como lista em uso?\n\nA lista em uso agora fica guardada.'))return;
    try{await lsAcao('usar',{p_id:+x.dataset.lsusar});await recarregaLS();reg('reabriu lista guardada');S.verOrig=false;pintaTab();}catch(e){alert('Não foi possível agora.');}});
  b.querySelectorAll('[data-lsexc]').forEach(x=>x.onclick=async()=>{if(!confirm('Excluir de vez esta lista guardada (original e cópia)? Não dá para desfazer.'))return;
    try{await lsAcao('excluir',{p_id:+x.dataset.lsexc});await recarregaLS();reg('excluiu lista guardada');pintaTab();}catch(e){alert(e&&e.message||'Não foi possível agora.');}});}
async function exportarLista(a){try{await lib();}catch(_){alert('Não foi possível gerar o Excel agora.');return;}
  const tp=S.v,cols=COLS[tp],nm=tp==='lc'?'Lista de compra':'Lista de transferência',L=S.verOrig?a.original:a.atual,t=tot(L),nomeEmp=(typeof E!=='undefined'&&E[emp()]&&E[emp()].nome)||'';
  const rows=[[nm+(S.verOrig?' (original)':'')+' · '+nomeEmp],['Gerada em '+dtl(a.criado_em)+(a.criado_por?' por '+a.criado_por:'')+' · baixada em '+new Date().toLocaleString('pt-BR')],[],cols.map(c=>c[1]),
    ...L.map(x=>cols.map(c=>c[2]==='n'?(x[c[0]]==null?null:+x[c[0]]):(x[c[0]]||''))),[],['Total','',t.b,Math.round(t.k*100)/100],[],['Pesos de referência (base FC): confirme com o fornecedor. © FC Consultoria em Esquadria']];
  const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=cols.map(c=>({wch:c[0]==='material'?46:c[0]==='obs'?30:14}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,nm.slice(0,30));
  XLSX.writeFile(wb,nm.replace(/ /g,'_')+'_'+new Date().toISOString().slice(0,10)+'.xlsx');reg('baixou Excel da '+nm.toLowerCase());}


/* ---------- 🟢 Sugestão de compra (06/12/2026) ----------
   Todos os perfis com estoque (Distribuidora + Fábrica), desenho 2D do Catálogo em 3D, a sugestão anexada
   (do fornecedor ou do setor) em VERDE e a quantidade de compra digitada em LARANJA. Grava em simc_itens (sug_f, comp_m). */
const LGM={'ALG-3006':'LG-006','ALG-3007':'LG-007','ALG-3016':'LG-016','ALG-3028':'LG-028','ALG-3043':'LG-043','ALG-3048':'LG-048','ALG-3050':'LG-050','ALG-3051':'LG-051','ALG-3056':'LG-056','ALG-3058':'LG-058','ALG-3064':'LG-064','ALG-3158':'LG-158','ALG-3304':'LG-045','ALG-3328':'LG-059','ALG-3343':'LG-062','ALG-3364':'LG-066','ALG-4002':'LG-002','ALG-710':'LG-019','CX-504':'BG-057','CX-506':'LG-047','SI-313':'LG-052','CX-309':'SU-200'};
const LINHAS=['Suprema','Gold','Shadow','Linha VG','Arremates/Contramarcos','Tubos','Lambris','Outros','Tec Vidro'];
function refs(i){const m=String(i.material||'').toUpperCase().replace(/ALG-\s+/,'ALG-'),o=[];
  const t0=(m.match(/^[A-Z]{1,4}-?\d{2,5}/)||[''])[0];if(LGM[t0])o.push(LGM[t0]);
  const su=m.match(/\bSU[- ]?(\d{3})\b/);if(su)o.push('SU-'+su[1]);
  (m.match(/\b(ALG-\d{3,5}|CX-\d{3,4}|VG-\d{3,5}|LG-\d{3}|BG-\d{3}|SI-\d{3}|US-\d{3}|VZ-\d{3})\b/g)||[]).forEach(x=>o.push(LGM[x]||x));
  return [...new Set(o)];}
const desenho=i=>{const r=refs(i);return r.length?`<img src="/perfis/med/${h(r[0])}.webp" data-alt="${h(r.slice(1).join('|'))}" alt="${h(r[0])}" loading="lazy" data-sgz="1" style="width:120px;height:96px;object-fit:contain;background:#fff;border:1px solid var(--line);border-radius:8px;cursor:zoom-in" onerror="const a=(this.dataset.alt||'').split('|').filter(Boolean);if(a.length){this.dataset.alt=a.slice(1).join('|');this.src='/perfis/med/'+a[0]+'.webp';}else{this.replaceWith(Object.assign(document.createElement('span'),{className:'nota',textContent:'sem desenho'}));}">`:'<span class="nota">sem desenho</span>';};
const brKg=(b,i)=>i.kgm&&b!=null&&b!==''?b*(+(C&&C.barra)||6)*i.kgm:null;
function regraFC(i){if(i.parar)return 0;if(!i.kgm)return null;const bar=+(C&&C.barra)||6,kg=(Math.max(0,+i.est_d||0)+Math.max(0,+i.est_f||0))*bar*i.kgm;/* atacado + fábrica */if(kg>=150)return 0;return Math.min(up(150/(bar*i.kgm)),up(60/(bar*i.kgm)));}
function sgTopo(){const c=C||{},it=IT,sug=it.filter(i=>+i.sug_f>0),cp=it.filter(i=>+i.comp_m>0),sb=sug.reduce((a,i)=>a+(+i.sug_f),0),cb=cp.reduce((a,i)=>a+(+i.comp_m),0),ck=cp.reduce((a,i)=>a+(brKg(+i.comp_m,i)||0),0);
  const box=(t,v,sub,bg)=>`<div class="box" style="margin:0;${bg?'background:'+bg:''}"><div class="nota">${t}</div><b style="font-size:20px">${v}</b>${sub?`<div class="nota">${sub}</div>`:''}</div>`;
  const dt=x=>x?String(x).slice(0,10).split('-').reverse().join('/'):'—';
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:12px">
   ${box('📦 Perfis',n(it.length),'Atacado de '+dt(c.base_em)+' · Fábrica de '+dt(c.base_f))}
   ${box('🟢 Na sugestão anexada',n(sug.length)+' itens',n(sb)+' barras'+(c.sug_nome?' · '+h(c.sug_nome):''),'var(--ok-soft)')}
   ${box('🟠 Comprar',n(cp.length)+' itens',n(cb)+' barras · '+n(ck,1)+' kg','var(--warn-soft)')}
   ${(P=>box('⛔ Parar de comprar',n(P.length)+' perfis',n(P.reduce((a,i)=>a+Math.max(0,+i.est_d||0)+Math.max(0,+i.est_f||0),0))+' barras ainda em estoque','var(--bad-soft)'))(it.filter(i=>i.parar))}</div>
   <p class="nota" style="margin:0 0 10px">🟢 Verde = veio na sugestão anexada · 🟠 Laranja = você colocou quantidade de compra · ⛔ Vermelho = parar de comprar. <b>Regra FC:</b> perfil com menos de 150 kg somando Atacado + Fábrica → ~60 kg por perfil e cor, em barras inteiras.${c.sug_em?' Sugestão anexada em '+h(dtl(c.sug_em))+(c.sug_por?' por '+h(c.sug_por):'')+'.':''}</p>`;}
function sgFiltros(){const ls=[...new Set(IT.map(i=>i.linha||'Outros'))].sort((a,b)=>(LINHAS.indexOf(a)+99)%108-(LINHAS.indexOf(b)+99)%108);
  return `<select class="inpx" id="sgLn" style="width:auto;margin:0"><option value="">Todas as linhas</option>${ls.map(l=>`<option ${l===S.ln?'selected':''}>${h(l)}</option>`).join('')}</select>
   <select class="inpx" data-sgf="de" style="width:auto;margin:0"><option value="">Destino: todos</option>${[['ambos','Fábrica e Atacado'],['atacado','Só Atacado'],['-','A definir']].map(([v,l])=>`<option value="${v}" ${S.de===v?'selected':''}>${l}</option>`).join('')}</select>
   <select class="inpx" data-sgf="bg" style="width:auto;margin:0"><option value="">Baguete: todos</option>${[['com','Com baguete'],['sem','Sem baguete'],['-','Não marcado']].map(([v,l])=>`<option value="${v}" ${S.bg===v?'selected':''}>${l}</option>`).join('')}</select>
   <select class="inpx" data-sgf="pr" style="width:auto;margin:0"><option value="">Compra: todos</option>${[['s','Parar de comprar'],['n','Continua comprando']].map(([v,l])=>`<option value="${v}" ${S.pr===v?'selected':''}>${l}</option>`).join('')}</select>
   <label class="nota" style="display:flex;gap:6px;align-items:center;color:var(--fg)"><input type="checkbox" data-sgt="sf" ${S.sf?'checked':''}> só sugestão</label>
   <label class="nota" style="display:flex;gap:6px;align-items:center;color:var(--fg)"><input type="checkbox" data-sgt="sc" ${S.sc?'checked':''}> só com compra</label>
   <button class="btn" type="button" data-sgx="sug" title="Tira a marcação verde de todos os itens">🧹 Limpar sugestão</button>
   <button class="btn" type="button" data-sgx="comp" title="Zera as quantidades de compra">↺ Zerar compra</button>`;}
const ordLn=l=>{const k=LINHAS.indexOf(l||'Outros');return k<0?7:k;};
function sgRows(L){return L.slice().sort((a,b)=>ordLn(a.i.linha)-ordLn(b.i.linha)||String(a.i.material).localeCompare(String(b.i.material),'pt-BR'));}
function sgHtml(L){if(!L.length)return '<p class="nota">Nenhum perfil com esses filtros.</p>';
  const R=sgRows(L),cnt={};R.forEach(({i})=>{const l=i.linha||'Outros';cnt[l]=(cnt[l]||0)+1;});let last=null;
  /* 15/12/2026 · a tabela cabe inteira na tela (sem barra lateral): código junto do material e kg embaixo de Comprar */
  const th=['','Desenho 2D','Código e material','Destino','Parar de comprar','kg/m','Estoque Atacado','Estoque Fábrica','Sugestão anexada','Regra FC','Comprar (barras)'],cw=[3,11,23.5,13.5,6.5,5,7.5,9,7.5,6,7.5];
  const rows=R.map(({i})=>{const l=i.linha||'Outros',g=l!==last?`<tr><td colspan="11" style="background:var(--accent);color:#fff;font-weight:700;padding:7px 10px 7px 6px"><label style="display:inline-flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" data-sggrp="${h(l)}" ${R.every(z=>(z.i.linha||'Outros')!==l||S.sel.has(z.i.cod))?'checked':''} aria-label="Selecionar a linha ${h(l)}" style="width:18px;height:18px">${h(l)} <span style="font-weight:400;opacity:.85">· ${cnt[l]} perfis · marcar todos da linha</span></label></td></tr>`:'';last=l;
    const cm=+i.comp_m>0,sf=+i.sug_f>0,fc=regraFC(i),bar=+(C&&C.barra)||6,ek=i.kgm?n(Math.max(0,+i.est_d||0)*bar*i.kgm,1)+' kg':'';
    const bg=i.parar?'background:var(--bad-soft)':cm?'background:var(--warn-soft)':sf?'background:var(--ok-soft)':'';
    return g+`<tr data-sgrow="${h(i.cod)}" style="border-top:1px solid var(--line);${bg}">
     <td><input type="checkbox" style="width:18px;height:18px;cursor:pointer" data-sgsel="${h(i.cod)}" ${S.sel.has(i.cod)?'checked':''} aria-label="Selecionar ${h(i.cod)}"></td>
     <td style="padding:5px 6px" class="sgdes">${desenho(i)}</td>
     <td style="padding:8px 10px 8px 6px;overflow-wrap:anywhere"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:3px"><span class="mono" style="font-size:13px;color:var(--muted)">${h(i.cod)}</span>${i.novo?'<span class="pill p-ok">novo</span>':''}${i.bag?`<span class="pill ${i.bag==='sem'?'p-warn':'p-acc'}">${i.bag==='sem'?'sem baguete':'com baguete'}</span>`:''}</div>${matTxt(i)}</td>
     <td>${destSel(i)}</td>
     <td style="text-align:center"><label style="display:inline-flex;flex-direction:column;gap:4px;align-items:center;cursor:pointer;padding:6px 8px"><input type="checkbox" data-parar="${h(i.cod)}" ${i.parar?'checked':''} aria-label="Parar de comprar ${h(i.cod)}" style="width:20px;height:20px;accent-color:var(--bad);cursor:pointer">${i.parar?'<b style="color:var(--bad);font-size:12px;white-space:nowrap">⛔ Parar</b>':''}</label></td>
     <td style="text-align:right">${i.kgm!=null?n(i.kgm,3):'—'}</td>
     <td style="text-align:right;white-space:nowrap"><b>${n(i.est_d)||0} br</b><div class="nota">${ek}</div></td>
     <td style="text-align:right;white-space:nowrap">${i.est_f!=null?`<b>${n(i.est_f)} br</b>${i.kgm?`<div class="nota">${n(kgF(i),1)} kg</div>`:''}<div class="nota"><b>Total ${n(Math.max(0,+i.est_d||0)+Math.max(0,+i.est_f||0))} br</b>${i.kgm?'<br>'+n((Math.max(0,+i.est_d||0)+Math.max(0,+i.est_f||0))*bar*i.kgm,1)+' kg':''}</div>`:'—'}</td>
     <td style="text-align:right;white-space:nowrap">${sf?`<b style="color:var(--ok);display:block">${n(i.sug_f)} br</b>${i.kgm?`<div class="nota">${n(brKg(+i.sug_f,i),1)} kg</div>`:''}${i.parar?'':`<button class="mini" type="button" data-sguse="${h(i.cod)}" data-q="${+i.sug_f}">usar</button>`}`:''}</td>
     <td style="text-align:right">${i.parar?'<span class="nota">não comprar</span>':fc==null?'<span class="nota">sem peso</span>':fc?`<b style="white-space:nowrap;display:block">${n(fc)} br</b><button class="mini" type="button" data-sguse="${h(i.cod)}" data-q="${fc}">usar</button>`:'<span class="nota">acima de 150 kg</span>'}</td>
     <td><input data-sgq="${h(i.cod)}" ${i.parar?'disabled title="Marcado para parar de comprar"':''} inputmode="numeric" value="${cm?h(i.comp_m):''}" placeholder="—" style="width:100%;box-sizing:border-box;padding:6px 7px;border:1.5px solid ${cm?'var(--warn)':'var(--line)'};border-radius:7px;background:var(--surface);color:var(--fg);font:600 14px var(--f-b);text-align:right"><div class="nota" style="text-align:right;font-weight:700" data-sgkg="${h(i.cod)}">${cm&&i.kgm?n(brKg(+i.comp_m,i),1)+' kg':''}</div></td></tr>`;});
  return lote()+`<style>.sgtb td{padding:6px 5px}.sgtb td.sgdes img{width:100%!important;max-width:130px;height:96px;box-sizing:border-box}.sgtb select[data-dest]{width:100%;box-sizing:border-box}</style><div style="overflow:auto;max-height:75vh;border:1px solid var(--line);border-radius:10px"><table class="sgtb" style="width:100%;min-width:920px;table-layout:fixed;border-collapse:collapse;font-size:13px">
   <colgroup>${cw.map(w=>`<col style="width:${w}%">`).join('')}</colgroup>
   <thead><tr>${th.map(t=>`<th style="position:sticky;top:0;background:var(--surface-2);text-align:left;padding:7px 6px;font-size:12px;border-bottom:1px solid var(--line);z-index:1">${h(t)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>
   <p class="nota" style="margin-top:6px">${L.length} perfis. Digite as barras em "Comprar" (salva sozinho, ou clique em 💾 Salvar). Clique no desenho para ampliar.</p>`;}
function sgSetQ(cod,v){const i=IT.find(z=>z.cod===cod);if(!i)return;i.comp_m=v;agenda(cod,{comp_m:v});
  const tr=document.querySelector(`[data-sgrow="${CSS.escape(cod)}"]`);
  if(tr){tr.style.background=v>0?'var(--warn-soft)':+i.sug_f>0?'var(--ok-soft)':'';const q=tr.querySelector('[data-sgq]');if(q){q.value=v>0?v:'';q.style.borderColor=v>0?'var(--warn)':'var(--line)';}
    const k=tr.querySelector('[data-sgkg]');if(k)k.textContent=v>0&&i.kgm?n(brKg(v,i),1)+' kg':'';}
  const tp=document.querySelector('#scBox>div');if(tp&&S.v==='sg'){const d=document.createElement('div');d.innerHTML=sgTopo();tp.replaceWith(d.firstElementChild);}
  if(S.sc&&!(v>0))pintaTab();}
function wireSg(b){wireDest(b);if(S.v!=='sg')return;
  b.querySelectorAll('[data-sgq]').forEach(x=>{x.onchange=()=>{const v=x.value.trim();if(!v){sgSetQ(x.dataset.sgq,null);return;}const q=numIn(v);
      if(q==null||q<0||q%1){x.style.borderColor='var(--bad)';status('Digite um número inteiro de barras.',true);return;}sgSetQ(x.dataset.sgq,q||null);reg('quantidade de compra '+x.dataset.sgq);};
    x.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();x.blur();}};});
  b.querySelectorAll('[data-sguse]').forEach(x=>x.onclick=()=>sgSetQ(x.dataset.sguse,+x.dataset.q));
  b.querySelectorAll('[data-sgz]').forEach(x=>x.onclick=()=>{const w=document.createElement('div');w.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(10,20,26,.8);display:grid;place-items:center;cursor:zoom-out;padding:16px';
    w.innerHTML=`<img src="${x.src}" style="max-width:min(92vw,720px);max-height:86vh;background:#fff;border-radius:10px;padding:10px">`;w.onclick=()=>w.remove();document.body.appendChild(w);});}
async function sgLimpar(k){const t=k==='sug'?'Tirar a sugestão anexada (verde) de todos os itens?':'Zerar todas as quantidades de compra (laranja)?';if(!confirm(t))return;
  const cfg=k==='sug'?{limpar_sug:true,sug_nome:''}:{limpar_comp:true};const r=await sb.rpc('simc_salvar',{p_token:tok(),p_emp:tok()?null:Demp,p_cfg:cfg,p_itens:null});
  if(r.error){alert('Não foi possível agora.');return;}reg(k==='sug'?'limpou a sugestão anexada':'zerou a compra');await carregar();}

/* --- anexar sugestão: texto colado (como chega no WhatsApp) ou planilha --- */
const CORW=[[/\b(BRANCO|BRABCO|BRANCA|BCO|BC)\b/,['BC','BCO','BRANCO']],[/\b(PRETO|PRET0|PRETA|PRT|PT)\b/,['PT','PRT','PRETO','PT-F','PTF']],[/\b(BRONZE|BRZ|BZ)\b/,['BRZ','BZ','BRONZE']],[/\b(NATURAL|NT|NF)\b/,['NT','NATURAL','NF']]];
const normP=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
function sgParse(txt){const out=[];
  String(txt||'').split(/\r?\n/).forEach(l0=>{const l=l0.replace(/\t/g,' ').trim();if(!l)return;
    let q=null,m=l.match(/=\s*(\d+)/);if(m)q=+m[1];else{const t=l.match(/(\d+)\s*(br|barras?)?\s*$/i);if(t)q=+t[1];}
    if(!q)return;const rest=m?l.slice(0,l.indexOf('=')):l.replace(/(\d+)\s*(br|barras?)?\s*$/i,'');
    const U=rest.toUpperCase(),cod=(U.match(/^\s*(\d{4,9})\b/)||[])[1],perf=(U.match(/\b([A-Z]{1,4}\s?-?\s?\d{2,5})\b/)||[])[1];
    let corK=null;for(const [re,ks] of CORW)if(re.test(U)){corK=ks;break;}
    let it=cod?IT.find(i=>i.cod===cod):null,como=it?'código':'';
    if(!it&&perf){const P=normP(perf);const cand=IT.filter(i=>normP((String(i.material).toUpperCase().replace(/ALG-\s+/,'ALG-').match(/^[A-Z]{1,4}-?\d{2,5}/)||[''])[0])===P);
      const c2=corK?cand.filter(i=>{const W=String(i.material).toUpperCase().split(/[\s\-–()]+/);return corK.some(k=>W.includes(k));}):cand;
      if(c2.length===1||(c2.length&&!corK)){it=c2[0];como=cod?'perfil e cor (código '+cod+' não existe)':'perfil e cor';}}
    out.push({linha:l,q,it,como,perf:perf?perf.replace(/\s/g,''):'',cor:corK?corK[0]:''});});
  return out;}
function sgImportar(){const w=document.createElement('div');w.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(10,20,26,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  w.innerHTML=`<div class="box" style="max-width:720px;width:100%;max-height:92vh;overflow:auto;display:flex;flex-direction:column;gap:10px">
   <b style="font-size:16px">📎 Anexar sugestão de compra</b>
   <p class="nota" style="margin:0">Cole a sugestão como ela chegou (uma linha por item, com a quantidade em barras: <span class="mono">31980 - U-1230 PRETO = 100</span>) ou anexe uma planilha. Os itens encontrados ficam em <b style="color:var(--ok)">verde</b>. A sugestão anterior é substituída.</p>
   <label class="nota" style="color:var(--fg);font-weight:600">Nome da sugestão<input class="inpx" id="sgNome" value="Sugestão do fornecedor ${new Date().toLocaleDateString('pt-BR')}" style="margin-top:4px"></label>
   <textarea class="inpx" id="sgTxt" rows="8" placeholder="Cole aqui a lista" style="font:13px var(--f-m,monospace);margin:0"></textarea>
   <label class="btn" style="text-align:center;cursor:pointer">📄 ou anexar planilha (.xlsx)<input type="file" hidden accept=".xlsx,.xls,.csv" id="sgArq"></label>
   <button class="btn" type="button" id="sgVer">Conferir</button><div id="sgPrev"></div>
   <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" type="button" data-x="1">Fechar</button><button class="btn" type="button" id="sgOk" disabled style="background:var(--ok);color:#fff;border-color:var(--ok)">Anexar sugestão</button></div></div>`;
  document.body.appendChild(w);w.onclick=ev=>{if(ev.target===w||ev.target.dataset.x)w.remove();};
  const eImp=Demp;let P=[];
  const ver=()=>{P=sgParse(w.querySelector('#sgTxt').value);const ok=P.filter(x=>x.it),no=P.filter(x=>!x.it);
    w.querySelector('#sgPrev').innerHTML=P.length?`<p class="nota" style="margin:0 0 6px"><b>${ok.length}</b> encontrados · <b>${no.length}</b> não estão no cadastro · ${n(P.reduce((a,x)=>a+x.q,0))} barras</p>
     <div style="overflow:auto;max-height:38vh;border:1px solid var(--line);border-radius:8px"><table style="width:100%;border-collapse:collapse;font-size:12.5px">${P.map(x=>`<tr style="border-top:1px solid var(--line);background:${x.it?'var(--ok-soft)':'var(--warn-soft)'}"><td style="padding:4px 6px">${h(x.linha)}</td><td style="text-align:right;padding:4px 6px"><b>${n(x.q)}</b></td><td style="padding:4px 6px">${x.it?h(x.it.cod+' · '+x.it.material)+`<div class="nota">achado pelo ${h(x.como)}</div>`:'<b>não encontrado</b>'}</td></tr>`).join('')}</table></div>
     ${no.length?`<label class="nota" style="display:flex;gap:6px;align-items:center;color:var(--fg);margin-top:6px"><input type="checkbox" id="sgNovos" checked> incluir os ${no.length} itens não encontrados como itens novos</label>`:''}`:'<p class="nota">Nenhuma linha com quantidade encontrada.</p>';
    w.querySelector('#sgOk').disabled=!P.length;};
  w.querySelector('#sgVer').onclick=ver;
  w.querySelector('#sgArq').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;try{await lib();const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),A=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''});
      const nh=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();const hi=A.findIndex(r=>r.some(c=>/^(qtd|quant|barras|sugest)/.test(nh(c))));
      const qi=hi>=0?A[hi].findIndex(c=>/^(qtd|quant|barras|sugest)/.test(nh(c))):-1;
      w.querySelector('#sgTxt').value=A.slice(hi+1).filter(r=>r.some(c=>String(c).trim())).map(r=>qi>=0?r.filter((_,k)=>k!==qi).join(' ')+' = '+r[qi]:r.join(' ')).join('\n');ver();}
    catch(e){alert('Não consegui ler a planilha.');}};
  w.querySelector('#sgOk').onclick=async()=>{if(eImp!==Demp){alert('Você trocou de cliente. Feche e abra de novo.');return;}const bt=w.querySelector('#sgOk');bt.disabled=true;bt.textContent='Gravando…';
    try{const novos=!!(w.querySelector('#sgNovos')||{}).checked,tot={};
      P.forEach(x=>{let cod=x.it?x.it.cod:(novos?(x.perf||x.linha.slice(0,20)).toUpperCase()+(x.cor?' '+x.cor:''):null);if(!cod)return;
        const t=tot[cod]||(tot[cod]={cod,sug_f:0});t.sug_f+=x.q;if(!x.it){t.material=x.linha+' (fora do cadastro)';t.novo=true;}});
      let r=await sb.rpc('simc_salvar',{p_token:tok(),p_emp:tok()?null:eImp,p_cfg:{limpar_sug:true,sug_nome:w.querySelector('#sgNome').value.trim()||'Sugestão de compra'},p_itens:null});if(r.error)throw r.error;
      r=await sb.rpc('simc_salvar',{p_token:tok(),p_emp:tok()?null:eImp,p_cfg:null,p_itens:Object.values(tot)});if(r.error)throw r.error;
      reg('anexou sugestão de compra ('+Object.keys(tot).length+' itens)');w.remove();S.sf=true;await carregar();status('✓ Sugestão anexada: '+Object.keys(tot).length+' itens em verde.');}
    catch(e){bt.disabled=false;bt.textContent='Anexar sugestão';alert('Não foi possível gravar: '+(e&&e.message||'tente de novo'));}};}

/* --- Excel e PDF da sugestão --- */
async function sgExcel(){const L=sgRows(lista());if(!L.length)return;try{await lib();}catch(_){alert('Não foi possível gerar o Excel agora.');return;}
  const nomeEmp=(typeof E!=='undefined'&&E[emp()]&&E[emp()].nome)||'',bar=+(C&&C.barra)||6;
  const cab=['Linha','Código','Material','Baguete','Destino','Parar de comprar','kg/m','Estoque distrib. (barras)','Estoque distrib. (kg)','Estoque fábrica (barras)','Sugestão anexada (barras)','Regra FC (barras)','Comprar (barras)','Comprar (kg)'];
  const lin=L.map(({i})=>{const fc=regraFC(i);return [i.linha||'Outros',i.cod,i.material,i.bag==='sem'?'sem baguete':i.bag==='com'?'com baguete':'',DEST[i.destino]||'A definir',i.parar?'SIM':'',i.kgm,i.est_d,i.kgm?+((+i.est_d||0)*bar*i.kgm).toFixed(1):null,i.est_f,+i.sug_f||null,fc,+i.comp_m||null,+i.comp_m&&i.kgm?+brKg(+i.comp_m,i).toFixed(1):null];});
  const ws=XLSX.utils.aoa_to_sheet([['Sugestão de compra de perfis · '+nomeEmp],['Gerado em '+new Date().toLocaleString('pt-BR')+(C.sug_nome?' · '+C.sug_nome:'')],[],cab,...lin]);ws['!cols']=cab.map((c,k)=>({wch:k===2?46:Math.max(10,c.length+2)}));
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Sugestão de compra');XLSX.writeFile(wb,'Sugestao_de_compra_'+new Date().toISOString().slice(0,10)+'.xlsx');reg('baixou Excel da sugestão de compra');}
function jspdf(){return window.jspdf?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
async function imgData(refsL){for(const r of refsL){try{const res=await fetch('/perfis/med/'+r+'.webp');if(!res.ok)continue;const bm=await createImageBitmap(await res.blob());
      const k=Math.min(1,360/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);return {d:c.toDataURL('image/jpeg',.82),w:c.width,h:c.height};}catch(_){}}return null;}
async function sgPdf(){const L=sgRows(lista());if(!L.length){alert('Nenhum perfil com esses filtros.');return;}
  if(L.length>150&&!confirm(L.length+' perfis no PDF. Para mandar só o pedido, marque "só com compra" antes. Gerar assim mesmo?'))return;
  status('Gerando o PDF…');try{await jspdf();}catch(_){alert('Não foi possível gerar o PDF agora.');return;}
  const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'}),W=297,H=210,M=10,bar=+(C&&C.barra)||6;
  const cols=[30,22,92,15,26,20,26,22,24],X=[M];cols.forEach((c,k)=>X.push(X[k]+c));
  const hdr=['Desenho 2D','Código','Material','kg/m','Distribuidora','Fábrica','Sugestão','Comprar','kg'];const nomeEmp=(typeof E!=='undefined'&&E[emp()]&&E[emp()].nome)||'';
  let y=0,pg=1;const foot=()=>{doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(120);doc.text('FC Consultoria em Esquadria · Simulador de Compras',M,H-6);doc.text('Página '+pg,W-M,H-6,{align:'right'});};
  const head=()=>{doc.setFillColor(13,92,143);doc.rect(M,y,W-2*M,8,'F');doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(255);hdr.forEach((t,k)=>doc.text(t,X[k]+2,y+5.3));y+=8;};
  const cp=L.filter(({i})=>+i.comp_m>0),tb=cp.reduce((a,{i})=>a+(+i.comp_m),0),tk=cp.reduce((a,{i})=>a+(brKg(+i.comp_m,i)||0),0);
  doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(13,92,143);doc.text('Sugestão de compra de perfis'+(nomeEmp?' — '+nomeEmp:''),M,16);
  doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(70);doc.text(doc.splitTextToSize(`Estoque de ${C.base_em?String(C.base_em).split('-').reverse().join('/'):'—'}, barras de ${bar} m. ${L.length} perfis · ${cp.length} com compra: ${n(tb)} barras, ${n(tk,1)} kg. Verde: veio na sugestão anexada${C.sug_nome?' ('+C.sug_nome+')':''}. Laranja: quantidade de compra.`,W-2*M),M,22);
  y=30;head();
  for(let k=0;k<L.length;k++){const i=L[k].i,ds=doc.splitTextToSize(String(i.material||''),cols[2]-4),img=await imgData(refs(i)),rh=Math.max(img?22:10,ds.length*3.3+4),l=i.linha||'Outros';
    if(l!==(k?(L[k-1].i.linha||'Outros'):null)){if(y+7+rh>H-12){foot();doc.addPage();pg++;y=12;head();}doc.setFillColor(227,238,246);doc.rect(M,y,W-2*M,7,'F');doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(13,92,143);doc.text(l,M+2,y+4.8);y+=7;}
    if(y+rh>H-12){foot();doc.addPage();pg++;y=12;head();}
    if(+i.comp_m>0){doc.setFillColor(253,240,220);doc.rect(M,y,W-2*M,rh,'F');}else if(+i.sug_f>0){doc.setFillColor(226,243,232);doc.rect(M,y,W-2*M,rh,'F');}
    doc.setDrawColor(210,218,224);doc.setLineWidth(.2);doc.line(M,y+rh,W-M,y+rh);
    if(img){const s=Math.min((cols[0]-2)/img.w,(rh-2)/img.h);try{doc.addImage(img.d,'JPEG',X[0]+1+(cols[0]-2-img.w*s)/2,y+1+(rh-2-img.h*s)/2,img.w*s,img.h*s);}catch(_){}}
    const mid=nl=>y+(rh-nl*3.3)/2+2.6;doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(20);
    doc.text(String(i.cod),X[1]+2,mid(1));doc.text(ds,X[2]+2,mid(ds.length));if(i.parar){doc.setFont('helvetica','bold');doc.setTextColor(180,35,24);doc.text('PARAR DE COMPRAR',X[9]-2,mid(1),{align:'right'});doc.setFont('helvetica','normal');doc.setTextColor(20);}doc.text(i.kgm!=null?n(i.kgm,3):'—',X[4]-2,mid(1),{align:'right'});
    doc.text((n(i.est_d)||'0')+' br',X[5]-2,mid(i.kgm?2:1),{align:'right'});if(i.kgm){doc.setFontSize(6.5);doc.setTextColor(110);doc.text(n((+i.est_d||0)*bar*i.kgm,1)+' kg',X[5]-2,mid(2)+3.3,{align:'right'});doc.setFontSize(7.5);doc.setTextColor(20);}
    doc.text(i.est_f!=null?n(i.est_f)+' br':'—',X[6]-2,mid(1),{align:'right'});
    if(+i.sug_f>0){doc.setFont('helvetica','bold');doc.setTextColor(31,122,69);doc.text(n(i.sug_f)+' br',X[7]-2,mid(1),{align:'right'});}
    if(+i.comp_m>0){doc.setFont('helvetica','bold');doc.setTextColor(168,93,0);doc.text(n(i.comp_m)+' br',X[8]-2,mid(1),{align:'right'});doc.setFont('helvetica','normal');doc.setTextColor(20);const kk=brKg(+i.comp_m,i);doc.text(kk?n(kk,1):'—',X[9]-2,mid(1),{align:'right'});}
    doc.setFont('helvetica','normal');y+=rh;}
  foot();doc.save('Sugestao_de_compra_'+new Date().toISOString().slice(0,10)+'.pdf');reg('baixou PDF da sugestão de compra');status('✓ PDF pronto');}


/* ---------- Destino dos perfis + Proposta para a Direção (06/12/2026) ----------
   Destino: 'ambos' = Fábrica e Atacado (padrão da obra) · 'atacado' = Só Atacado (sai da Fábrica) · vazio = a definir.
   bag: 'com' / 'sem' baguete. dest_ok: 'aprovado' / 'recusado' pela Direção. */
const DEST={ambos:'Fábrica e Atacado',atacado:'Só Atacado'};
const destSel=i=>`<select data-dest="${h(i.cod)}" style="padding:4px 6px;border:1px solid var(--line);border-radius:7px;background:${i.destino==='atacado'?'var(--bad-soft)':i.destino==='ambos'?'var(--accent-soft)':'var(--surface)'};color:var(--fg);font:600 12.5px var(--f-b)"><option value="">A definir</option>${Object.entries(DEST).map(([v,l])=>`<option value="${v}" ${i.destino===v?'selected':''}>${l}</option>`).join('')}</select>${i.destino==='atacado'&&i.dest_ok?`<div class="nota">${i.dest_ok==='aprovado'?'✅ aprovado':'✖ recusado'}</div>`:''}`;
function lote(){const n0=S.sel.size,bt=(at,t,c)=>`<button type="button" ${at} style="font:700 13.5px var(--f-b);padding:8px 13px;border-radius:9px;border:1.5px solid ${c||'var(--line)'};background:var(--surface);color:${c||'var(--fg)'};cursor:pointer;white-space:nowrap">${t}</button>`,
  gr=(t,x)=>`<span style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap"><span class="nota" style="font-weight:600">${t}</span>${x}</span>`;
  /* com perfis selecionados, os comandos ficam presos no rodapé da tela, visíveis em qualquer ponto da lista */
  return `<div class="lotew"><div class="box" style="margin:0 0 8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 10px">
  <label class="nota" style="display:flex;gap:6px;align-items:center;color:var(--fg)"><input type="checkbox" id="sgAll" style="width:18px;height:18px"> selecionar todos da lista</label>
  <span class="nota">${n0?`<b style="color:var(--fg)">${n0} selecionado${n0===1?'':'s'}</b>: escolha o destino na barra que aparece embaixo.`:'☑ Marque a caixinha de vários perfis (ou da linha inteira) para definir o destino de todos de uma vez. Com <b>Shift</b> você marca do primeiro ao último.'}</span></div>
  ${n0?`<div role="toolbar" aria-label="Comandos para os perfis selecionados" style="position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:60;width:max-content;max-width:calc(100vw - 110px);box-sizing:border-box;display:flex;gap:8px 18px;align-items:center;justify-content:center;flex-wrap:wrap;padding:10px 14px;border-radius:14px;background:var(--surface);border:2px solid var(--accent);box-shadow:0 10px 30px rgba(0,0,0,.28)">
   <b style="font-size:15px;color:var(--accent);white-space:nowrap">${n0} selecionado${n0===1?'':'s'}</b>
   ${gr('Destino:',bt('data-lote="destino:ambos"','🏭 Fábrica e Atacado','var(--accent)')+bt('data-lote="destino:atacado"','🏬 Só Atacado','var(--bad)')+bt('data-lote="destino:"','A definir'))}
   ${gr('Baguete:',bt('data-lote="bag:com"','com')+bt('data-lote="bag:sem"','sem'))}
   ${gr('Compra:',bt('data-plote="1"','⛔ Parar')+bt('data-plote=""','Voltar'))}
   ${bt('data-lotex="1"','✖ Limpar seleção')}</div>`:''}</div>`;}
/* 15/12/2026 · Parar de comprar: zera a compra digitada (com aviso), bloqueia o campo e tira o perfil do cálculo de compra. */
function marcaParar(cods,v){const L=cods.map(c=>IT.find(z=>z.cod===c)).filter(i=>i&&!!i.parar!==v);if(!L.length)return true;
  const q=v?L.filter(i=>+i.comp_m>0):[];
  if(q.length&&!confirm(q.length===1?`O perfil ${q[0].cod} tem ${n(q[0].comp_m)} barras em Comprar. Parar de comprar e zerar essa quantidade?`:`${q.length} perfis têm quantidade em Comprar. Parar de comprar e zerar essas quantidades?`))return false;
  if(L.length>20&&!q.length&&!confirm(`${v?'Parar de comprar':'Voltar a comprar'} ${L.length} perfis?`))return false;
  L.forEach(i=>{const x={parar:v};i.parar=v;if(v&&+i.comp_m>0){i.comp_m=null;x.comp_m=null;}agenda(i.cod,x);});
  reg((v?'parar de comprar: ':'voltar a comprar: ')+(L.length===1?L[0].cod:L.length+' perfis'));return true;}
function pintaMantendo(){const a=document.querySelector('#scTab [style*="max-height:75vh"]'),t=a?a.scrollTop:0,l=a?a.scrollLeft:0;pintaTab();refazTopo();const b=document.querySelector('#scTab [style*="max-height:75vh"]');if(b){b.scrollTop=t;b.scrollLeft=l;}}
function wireDest(b){
  b.querySelectorAll('[data-dest]').forEach(x=>x.onchange=()=>{const i=IT.find(z=>z.cod===x.dataset.dest);if(!i)return;i.destino=x.value||null;if(i.destino!=='atacado')i.dest_ok=null;
    agenda(i.cod,{destino:x.value,dest_ok:i.dest_ok||''});reg('destino '+i.cod+': '+(DEST[x.value]||'a definir'));pintaMantendo();});
  b.querySelectorAll('[data-sgsel]').forEach(x=>x.onchange=()=>{x.checked?S.sel.add(x.dataset.sgsel):S.sel.delete(x.dataset.sgsel);refazLote(b);});
  let ult=null;b.querySelectorAll('[data-sgsel]').forEach((x,k,T)=>x.onclick=ev=>{if(ev.shiftKey&&ult!=null&&ult!==k){const [p,q]=ult<k?[ult,k]:[k,ult];for(let z=p;z<=q;z++){T[z].checked=x.checked;x.checked?S.sel.add(T[z].dataset.sgsel):S.sel.delete(T[z].dataset.sgsel);}refazLote(b);}ult=k;});
  b.querySelectorAll('[data-sggrp]').forEach(x=>x.onchange=()=>{const L=lista().filter(({i})=>(i.linha||'Outros')===x.dataset.sggrp).map(({i})=>i.cod);L.forEach(c=>x.checked?S.sel.add(c):S.sel.delete(c));b.querySelectorAll('[data-sgsel]').forEach(z=>z.checked=S.sel.has(z.dataset.sgsel));refazLote(b);});
  wireLote(b);
  b.querySelectorAll('[data-parar]').forEach(x=>x.onchange=()=>{if(marcaParar([x.dataset.parar],x.checked))pintaMantendo();else x.checked=false;});
  b.querySelectorAll('[data-drok]').forEach(x=>x.onclick=()=>{const i=IT.find(z=>z.cod===x.dataset.drok);if(!i)return;const v=x.dataset.v;i.dest_ok=i.dest_ok===v?null:v;i.dest_por=quem();
    agenda(i.cod,{dest_ok:i.dest_ok||''});reg('direção '+(i.dest_ok||'desfez')+' '+i.cod);pintaTab();refazTopo();});}
function refazLote(b){const l=document.createElement('div');l.innerHTML=lote();const o=b.querySelector('#scTab>.lotew');if(o){o.replaceWith(l.firstElementChild);wireLote(b);}
  b.querySelectorAll('[data-sggrp]').forEach(x=>{const L=lista().filter(({i})=>(i.linha||'Outros')===x.dataset.sggrp);x.checked=L.length>0&&L.every(({i})=>S.sel.has(i.cod));});}
function wireLote(b){const lx=b.querySelector('[data-lotex]');if(lx)lx.onclick=()=>{S.sel.clear();pintaMantendo();};
  b.querySelectorAll('[data-plote]').forEach(x=>x.onclick=()=>{if(!S.sel.size)return;if(marcaParar([...S.sel],!!x.dataset.plote)){S.sel.clear();pintaMantendo();}});
  const a=b.querySelector('#sgAll');if(a)a.onchange=()=>{const L=lista().map(({i})=>i.cod);if(a.checked)L.forEach(c=>S.sel.add(c));else L.forEach(c=>S.sel.delete(c));b.querySelectorAll('[data-sgsel]').forEach(z=>z.checked=S.sel.has(z.dataset.sgsel));const m=a.checked;refazLote(b);const a2=b.querySelector('#sgAll');if(a2)a2.checked=m;};
  b.querySelectorAll('[data-lote]').forEach(x=>x.onclick=()=>{const [k,v]=x.dataset.lote.split(':');const cods=[...S.sel];if(!cods.length)return;
    if(cods.length>20&&!confirm(`Marcar ${cods.length} perfis como "${k==='bag'?(v==='com'?'com baguete':'sem baguete'):(DEST[v]||'A definir')}"?`))return;
    cods.forEach(c=>{const i=IT.find(z=>z.cod===c);if(!i)return;i[k]=v||null;const x2={[k]:v};if(k==='destino'&&v!=='atacado'){i.dest_ok=null;x2.dest_ok='';}agenda(c,x2);});
    reg('marcou '+cods.length+' perfis: '+k+'='+(v||'vazio'));S.sel.clear();pintaMantendo();});}
function refazTopo(){const tp=document.querySelector('#scBox>div');if(!tp)return;const d=document.createElement('div');d.innerHTML=S.v==='dr'?drTopo():S.v==='sg'?sgTopo():'';if(d.firstElementChild)tp.replaceWith(d.firstElementChild);}
const kgF=i=>i.kgm?Math.max(0,+i.est_f||0)*(+(C&&C.barra)||6)*i.kgm:0;
function drTopo(){const A=IT.filter(i=>i.destino==='atacado'),ap=A.filter(i=>i.dest_ok==='aprovado'),rc=A.filter(i=>i.dest_ok==='recusado'),
  bF=A.reduce((a,i)=>a+Math.max(0,+i.est_f||0),0),kF=A.reduce((a,i)=>a+kgF(i),0),ob=IT.filter(i=>i.destino==='ambos').length,sd=IT.filter(i=>!i.destino).length;
  const box=(t,v,sub,bg)=>`<div class="box" style="margin:0;${bg?'background:'+bg:''}"><div class="nota">${t}</div><b style="font-size:20px">${v}</b>${sub?`<div class="nota">${sub}</div>`:''}</div>`;
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:12px">
   ${box('📋 Sair da Fábrica (Só Atacado)',n(A.length)+' perfis',n(bF)+' barras · '+n(kF,1)+' kg na Fábrica','var(--bad-soft)')}
   ${box('✅ Aprovados pela Direção',n(ap.length),n(rc.length)+' recusados · '+n(A.length-ap.length-rc.length)+' aguardando')}
   ${box('🏭 Padrão da obra',n(ob)+' perfis','Fábrica e Atacado','var(--accent-soft)')}
   ${box('❔ A definir',n(sd)+' perfis','marque na aba Sugestão de compra')}</div>
   <p class="nota" style="margin:0 0 10px">Perfis marcados como <b>Só Atacado</b> saem da Fábrica: o saldo deles volta para a Distribuidora e a obra passa a usar só o padrão. Estoque da Fábrica de ${C&&C.base_f?h(String(C.base_f).slice(0,10).split('-').reverse().join('/')):'—'} (anexe o relatório novo em 📥 Anexar estoque): confira antes de levar à Direção. A Direção aprova ou recusa item por item.</p>`;}
function drFiltros(){const ls=[...new Set(IT.filter(i=>i.destino==='atacado').map(i=>i.linha||'Outros'))];
  return `<select class="inpx" id="sgLn" style="width:auto;margin:0"><option value="">Todas as linhas</option>${ls.map(l=>`<option ${l===S.ln?'selected':''}>${h(l)}</option>`).join('')}</select>`;}
function drHtml(L){if(!L.length)return '<p class="nota">Nenhum perfil marcado como "Só Atacado". Marque na aba 🟢 Sugestão de compra (coluna Destino).</p>';
  const R=sgRows(L),bar=+(C&&C.barra)||6;let last=null;
  const th=['Desenho 2D','Código','Material','Baguete','Estoque Fábrica','Estoque Atacado','Decisão da Direção'];
  const rows=R.map(({i})=>{const l=i.linha||'Outros',g=l!==last?`<tr><td colspan="7" style="background:var(--accent);color:#fff;font-weight:700;padding:7px 10px">${h(l)}</td></tr>`:'';last=l;
    const bg=i.dest_ok==='aprovado'?'background:var(--ok-soft)':i.dest_ok==='recusado'?'background:var(--surface-2);opacity:.75':'';
    return g+`<tr style="border-top:1px solid var(--line);${bg}"><td style="padding:5px 6px">${desenho(i)}</td><td class="mono">${h(i.cod)}</td><td style="min-width:250px;padding:8px 10px 8px 6px">${matTxt(i)}</td>
     <td>${i.bag?`<span class="pill ${i.bag==='sem'?'p-warn':'p-acc'}">${i.bag==='sem'?'sem baguete':'com baguete'}</span>`:'—'}</td>
     <td style="text-align:right;white-space:nowrap"><b>${n(Math.max(0,+i.est_f||0))} br</b><div class="nota">${i.kgm?n(kgF(i),1)+' kg':''}</div></td>
     <td style="text-align:right;white-space:nowrap">${n(i.est_d)||0} br${i.kgm?`<div class="nota">${n(Math.max(0,+i.est_d||0)*bar*i.kgm,1)} kg</div>`:''}</td>
     <td style="white-space:nowrap"><button class="mini ${i.dest_ok==='aprovado'?'on':''}" type="button" data-drok="${h(i.cod)}" data-v="aprovado">✅ Aprovar</button> <button class="mini" type="button" data-drok="${h(i.cod)}" data-v="recusado" ${i.dest_ok==='recusado'?'style="background:var(--bad-soft);color:var(--bad);border-color:var(--bad)"':''}>✖ Recusar</button>${i.dest_ok&&i.dest_por?`<div class="nota">${h(i.dest_por)}</div>`:''}</td></tr>`;});
  return `<div style="overflow:auto;max-height:75vh;border:1px solid var(--line);border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:13px">
   <thead><tr>${th.map(t=>`<th style="position:sticky;top:0;background:var(--surface-2);text-align:left;padding:7px 6px;font-size:12px;border-bottom:1px solid var(--line);z-index:1">${h(t)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>
   <p class="nota" style="margin-top:6px">${L.length} perfis propostos. Para mudar a lista, use a coluna Destino na aba 🟢 Sugestão de compra.</p>`;}
async function drPdf(obra){const L=obra?sgRows(IT.filter(i=>i.destino==='ambos').map(i=>({i}))):sgRows(lista());
  if(!L.length){alert(obra?'Nenhum perfil marcado como "Fábrica e Atacado".':'Nenhum perfil na proposta.');return;}
  status('Gerando o PDF…');try{await jspdf();}catch(_){alert('Não foi possível gerar o PDF agora.');return;}
  const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'}),W=297,H=210,M=10,bar=+(C&&C.barra)||6,nomeEmp=(typeof E!=='undefined'&&E[emp()]&&E[emp()].nome)||'';
  const cols=obra?[40,26,150,28,33]:[34,24,110,24,28,28,29],X=[M];cols.forEach((c,k)=>X.push(X[k]+c));
  const hdr=obra?['Desenho 2D','Código','Material','Baguete','Linha']:['Desenho 2D','Código','Material','Baguete','Fábrica','Distribuidora','Direção'];
  let y=0,pg=1;const foot=()=>{doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(120);doc.text('FC Consultoria em Esquadria · Simulador de Compras',M,H-6);doc.text('Página '+pg,W-M,H-6,{align:'right'});};
  const head=()=>{doc.setFillColor(13,92,143);doc.rect(M,y,W-2*M,8,'F');doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(255);hdr.forEach((t,k)=>doc.text(t,X[k]+2,y+5.3));y+=8;};
  const bF=L.reduce((a,{i})=>a+Math.max(0,+i.est_f||0),0),kF=L.reduce((a,{i})=>a+kgF(i),0);
  doc.setFont('helvetica','bold');doc.setFontSize(15);doc.setTextColor(13,92,143);doc.text((obra?'Perfis padrão da obra':'Proposta para a Direção: perfis só para o atacado')+(nomeEmp?' — '+nomeEmp:''),M,16);
  doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(70);
  doc.text(doc.splitTextToSize(obra?`${L.length} perfis que a obra deve usar (Fábrica e Atacado). Os demais ficam só para o atacado.`:`${L.length} perfis saem da Fábrica e ficam só no atacado (revenda). Saldo na Fábrica: ${n(bF)} barras, ${n(kF,1)} kg, que voltam para a Distribuidora. Motivo: padronizar a obra e não misturar perfis com e sem baguete. Marque a decisão da Direção em cada perfil.`,W-2*M),M,22);
  y=32;head();
  for(let k=0;k<L.length;k++){const i=L[k].i,ds=doc.splitTextToSize(String(i.material||''),cols[2]-4),img=await imgData(refs(i)),rh=Math.max(img?22:11,ds.length*3.3+4),l=i.linha||'Outros';
    if(l!==(k?(L[k-1].i.linha||'Outros'):null)){if(y+7+rh>H-12){foot();doc.addPage();pg++;y=12;head();}doc.setFillColor(227,238,246);doc.rect(M,y,W-2*M,7,'F');doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(13,92,143);doc.text(l,M+2,y+4.8);y+=7;}
    if(y+rh>H-12){foot();doc.addPage();pg++;y=12;head();}
    doc.setDrawColor(210,218,224);doc.setLineWidth(.2);doc.line(M,y+rh,W-M,y+rh);
    if(img){const s=Math.min((cols[0]-2)/img.w,(rh-2)/img.h);try{doc.addImage(img.d,'JPEG',X[0]+1+(cols[0]-2-img.w*s)/2,y+1+(rh-2-img.h*s)/2,img.w*s,img.h*s);}catch(_){}}
    const mid=nl=>y+(rh-nl*3.3)/2+2.6;doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(20);
    doc.text(String(i.cod),X[1]+2,mid(1));doc.text(ds,X[2]+2,mid(ds.length));doc.text(i.bag==='sem'?'sem baguete':i.bag==='com'?'com baguete':'—',X[3]+2,mid(1));
    if(obra)doc.text(l,X[4]+2,mid(1));
    else{doc.setFont('helvetica','bold');doc.text(n(Math.max(0,+i.est_f||0))+' br',X[5]-2,mid(i.kgm?2:1),{align:'right'});doc.setFont('helvetica','normal');if(i.kgm){doc.setFontSize(6.5);doc.setTextColor(110);doc.text(n(kgF(i),1)+' kg',X[5]-2,mid(2)+3.3,{align:'right'});doc.setFontSize(7.5);doc.setTextColor(20);}
      doc.text((n(i.est_d)||'0')+' br',X[6]-2,mid(1),{align:'right'});
      const yb=mid(1)-3;doc.setDrawColor(90);doc.rect(X[6]+3,yb,3.2,3.2);doc.text('Sim',X[6]+7.5,yb+2.6);doc.rect(X[6]+15,yb,3.2,3.2);doc.text('Não',X[6]+19.5,yb+2.6);
      if(i.dest_ok){doc.setFont('helvetica','bold');doc.setTextColor(i.dest_ok==='aprovado'?31:180,i.dest_ok==='aprovado'?122:35,i.dest_ok==='aprovado'?69:24);doc.text('X',X[6]+(i.dest_ok==='aprovado'?3.7:15.7),yb+2.7);doc.setFont('helvetica','normal');doc.setTextColor(20);}}
    y+=rh;}
  if(!obra){if(y+22>H-12){foot();doc.addPage();pg++;y=16;}y+=10;doc.setFontSize(8.5);doc.setTextColor(40);doc.line(M,y,M+90,y);doc.line(M+120,y,M+190,y);doc.text('Direção',M,y+4);doc.text('Data',M+120,y+4);}
  foot();doc.save((obra?'Perfis_padrao_obra_':'Proposta_Direcao_so_atacado_')+new Date().toISOString().slice(0,10)+'.pdf');reg('baixou PDF '+(obra?'da lista da obra':'da proposta para a Direção'));status('✓ PDF pronto');}

/* ---------- eventos ---------- */
function wireTab(){const b=document.getElementById('scBox');if(!b)return;wireLista(b);wireSg(b);
  b.querySelectorAll('[data-ci]').forEach(x=>{x.onchange=()=>{const i=IT.find(z=>z.cod===x.dataset.ci);if(!i)return;const k=x.dataset.k;
      let v=numIn(x.value);if(x.value.trim()&&v==null){x.style.borderColor='var(--bad)';return;}x.style.borderColor='';
      if(x.dataset.dias&&v!=null)v=Math.round(v/30*1000)/1000;i[k]=v;if(k==='kgm')i.kgm_fonte=v==null?null:'informado por '+quem();
      agenda(i.cod,{[k]:v});const y=window.scrollY;
      setTimeout(()=>{const ae=document.activeElement,foco=ae&&ae.dataset&&ae.dataset.ci?[ae.dataset.ci,ae.dataset.k]:null;repinta(foco);window.scrollTo(0,y);},0);};
    x.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();x.blur();}};});
  b.querySelectorAll('[data-scdel]').forEach(x=>x.onclick=async()=>{const c=x.dataset.scdel;if(!confirm('Excluir o item '+c+' do simulador?'))return;
    const r=await sb.rpc('simc_excluir',{p_token:tok(),p_emp:tok()?null:Demp,p_cods:[c]});if(r.error){alert('Não foi possível excluir agora.');return;}IT=IT.filter(i=>i.cod!==c);reg('excluiu item '+c);pinta();});}
function repinta(foco){/* mantém o foco no próximo campo após salvar */
  const b=document.getElementById('scBox');if(!b)return;const sc=b.querySelector('#scTab>div'),st=sc?sc.scrollTop:0,sl=sc?sc.scrollLeft:0;
  const k=b.querySelector('#scTab');if(k)k.innerHTML=tabela(lista());
  const novo=document.createElement('div');novo.innerHTML=kpis();const velho=b.children[1];if(velho&&velho.matches('div[style*="grid-template-columns"]'))velho.replaceWith(novo.firstElementChild);
  const sc2=b.querySelector('#scTab>div');if(sc2){sc2.scrollTop=st;sc2.scrollLeft=sl;}wireTab();
  if(foco&&foco[0]){const e=b.querySelector(`[data-ci="${CSS.escape(foco[0])}"][data-k="${foco[1]}"]`);if(e)e.focus();}}
function wire(interno){const b=document.getElementById('scBox');if(!b)return;
  if(!interno&&(Demp!==emp()||(!C&&!carregando))){carregar();return;}
  b.querySelectorAll('[data-cf]').forEach(x=>x.onchange=()=>{const k=x.dataset.cf;let v=numIn(x.value);if(v==null||v<=0){x.style.borderColor='var(--bad)';return;}
    if(k==='cob_d'||k==='cob_f')v=Math.round(v/30*1000)/1000;if(k==='periodo')v=Math.round(v);salvaCfg({[k]:v});reg('alterou parâmetro '+k);});
  b.querySelectorAll('[data-scv]').forEach(x=>x.onclick=()=>{S.v=x.dataset.scv;S.st='';S.sel.clear();pinta();});
  const q=b.querySelector('#scQ');if(q)q.oninput=()=>{S.q=q.value;pintaTab();};
  const s=b.querySelector('#scS');if(s)s.onchange=()=>{S.st=s.value;pintaTab();};
  const a=b.querySelector('#scA');if(a)a.onchange=()=>{S.al=a.checked;pintaTab();};
  const nv=b.querySelector('#scNovo');if(nv)nv.onclick=novoItem;
  const im=b.querySelector('#scImp');if(im)im.onclick=importar;
  const si=b.querySelector('#sgImp');if(si)si.onclick=sgImportar;const sp=b.querySelector('#sgPdf');if(sp)sp.onclick=sgPdf;
  const sl=b.querySelector('#sgLn');if(sl)sl.onchange=()=>{S.ln=sl.value;pintaTab();};
  b.querySelectorAll('[data-sgf]').forEach(x=>x.onchange=()=>{S[x.dataset.sgf]=x.value;pintaTab();});
  const dp=b.querySelector('#drPdf');if(dp)dp.onclick=()=>drPdf(false);const dob=b.querySelector('#drObra');if(dob)dob.onclick=()=>drPdf(true);
  b.querySelectorAll('[data-sgt]').forEach(x=>x.onchange=()=>{S[x.dataset.sgt]=x.checked;pintaTab();});
  b.querySelectorAll('[data-sgx]').forEach(x=>x.onclick=()=>sgLimpar(x.dataset.sgx));
  const sv=b.querySelector('#scSave');if(sv)sv.onclick=salvarJa;
  const xx=b.querySelector('#scX');if(xx)xx.onclick=exportar;
  wireTab();}

async function novoItem(){const cod=(prompt('Código do item novo (o mesmo código do sistema):')||'').trim();if(!cod)return;
  if(IT.some(i=>i.cod.toLowerCase()===cod.toLowerCase())){alert('Esse código já está no simulador.');return;}
  const mat=(prompt('Descrição do item:')||'').trim();if(!mat)return;
  const it={cod,material:mat,novo:true,ord:(IT.reduce((m,i)=>Math.max(m,+i.ord||0),0)+1)};
  const r=await sb.rpc('simc_salvar',{p_token:tok(),p_emp:tok()?null:Demp,p_cfg:null,p_itens:[{cod,material:mat,novo:true}]});
  if(r.error){alert('Não foi possível incluir agora.');return;}IT.push(it);reg('incluiu item '+cod);S.q=cod;S.st='';S.al=false;if(S.v!=='d'&&S.v!=='f')S.v='d';pinta();
  status('Item incluído na Distribuidora e na Fábrica. Preencha estoque, saídas e consumo.');}

/* ---------- importar relatório do sistema (Excel) ---------- */
function lib(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
function importar(){const w=document.createElement('div');w.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(10,20,26,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  w.innerHTML=`<div class="box" style="max-width:520px;width:100%;display:flex;flex-direction:column;gap:10px">
   <b style="font-size:16px">📥 Importar relatório de estoque do sistema</b>
   <p class="nota" style="margin:0">Use o relatório com as colunas <b>Cód. original, Material, Estoque e Saídas período</b> (90 dias). Os outros campos (peso, transferências, ajustes) não mudam.</p>
   <label class="btn" style="text-align:center;cursor:pointer">🏬 Arquivo da Distribuidora (filial 103)<input type="file" hidden accept=".xlsx,.xls" data-imp="d"></label>
   <label class="btn" style="text-align:center;cursor:pointer">🏭 Arquivo da Fábrica (filial 1)<input type="file" hidden accept=".xlsx,.xls" data-imp="f"></label>
   <span class="nota" id="scImpSt"></span><button class="btn" type="button" data-x="1">Fechar</button></div>`;
  document.body.appendChild(w);w.onclick=ev=>{if(ev.target===w||ev.target.dataset.x)w.remove();};
  const eImp=Demp;w.querySelectorAll('[data-imp]').forEach(inp=>inp.onchange=async()=>{const f=inp.files[0];if(!f)return;if(eImp!==Demp){alert('Você trocou de cliente. Feche e abra a importação de novo.');return;}const st=w.querySelector('#scImpSt'),tipo=inp.dataset.imp;
    st.textContent='Lendo o arquivo…';
    try{await lib();const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),ws=wb.Sheets[wb.SheetNames[0]],A=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});
      const norm=s=>String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
      const hi=A.findIndex(r=>r.some(c=>norm(c).startsWith('cod'))&&r.some(c=>norm(c)==='estoque'));if(hi<0)throw new Error('Não achei as colunas Cód. original e Estoque.');
      const H=A[hi].map(norm),ci=H.findIndex(c=>c.startsWith('cod')),mi=H.findIndex(c=>c.startsWith('material')||c.startsWith('descri')),ei=H.indexOf('estoque'),si=H.findIndex(c=>c.startsWith('saida'));
      const L=[],byc={};/* 06/12/2026: o mesmo código pode vir em vários lotes (Lote Padrão, VENDA…): soma tudo */
      for(const r of A.slice(hi+1)){const cod=String(r[ci]??'').trim();if(!cod||!/\d/.test(cod)||(mi>=0&&!String(r[mi]).trim()))continue;
        const est=num(r[ei])||0,sai=si>=0?(num(r[si])||0):null;let x=byc[cod];if(!x){x=byc[cod]={cod};if(mi>=0)x.material=String(r[mi]).trim().replace(/\s+/g,' ');L.push(x);}
        if(tipo==='d'){x.est_d=(x.est_d||0)+est;if(si>=0)x.sai_d=(x.sai_d||0)+sai;}else{x.est_f=(x.est_f||0)+est;if(si>=0)x.cons_f=(x.cons_f||0)+sai;}}
      if(!L.length)throw new Error('Nenhum item encontrado no arquivo.');
      const novos=L.filter(x=>!IT.some(i=>i.cod===x.cod)).length,comSai=L.filter(x=>(tipo==='d'?x.sai_d:x.cons_f)>0).length;
      if(!confirm(`${tipo==='d'?'Distribuidora':'Fábrica'}: ${L.length} itens no arquivo (${novos} novos, ${comSai} com ${tipo==='d'?'saídas':'consumo'}).\n\nAtualizar o estoque e ${tipo==='d'?'as saídas':'o consumo'} no simulador?`)){st.textContent='Importação cancelada.';return;}
      st.textContent='Gravando…';for(let k=0;k<L.length;k+=150){const r=await sb.rpc('simc_salvar',{p_token:tok(),p_emp:tok()?null:eImp,p_cfg:k?null:{[tipo==='d'?'base_em':'base_f']:new Date().toISOString().slice(0,10)},p_itens:L.slice(k,k+150)});if(r.error)throw r.error;}
      reg('importou relatório da '+(tipo==='d'?'distribuidora':'fábrica'));st.textContent='✓ Importado: '+L.length+' itens.';await carregar();}
    catch(e){st.textContent='⚠ '+(e&&e.message||'Não foi possível importar.');st.style.color='var(--bad)';}
    inp.value='';});}

/* ---------- Excel ---------- */
async function exportar(){if(S.v==='sg'||S.v==='dr')return sgExcel();const at0=ativa();if((S.v==='lc'||S.v==='lt')&&at0)return exportarLista(at0);const L=lista();if(!L.length)return;try{await lib();}catch(_){alert('Não foi possível gerar o Excel agora.');return;}
  const nomeEmp=(typeof E!=='undefined'&&E[emp()]&&E[emp()].nome)||'',V=VIS.find(v=>v[0]===S.v)[1].replace(/^\S+\s/,'');
  let cab,lin;
  if(S.v==='d'){cab=['Código','Material','kg/m','Estoque','Saídas período','Transf. p/ fábrica','Revenda/mês','Consumo fábrica/mês','Cobertura (meses)','Estoque ideal','Pedido da fábrica','Ajuste','Compra (barras)','Compra (kg)','Cobertura atual (meses)','Status','Alerta'];
    lin=L.map(({i,r})=>[i.cod,i.material,i.kgm,i.est_d,i.sai_d,i.transf,+r.revM.toFixed(2),+r.consM.toFixed(2),r.cobD,+r.idD.toFixed(2),r.ped,i.aj_d,r.comp,+r.kgComp.toFixed(2),r.cobAD!=null?+r.cobAD.toFixed(2):null,r.stD,r.al.join(' · ')]);}
  else if(S.v==='f'){cab=['Código','Material','kg/m','Estoque fábrica','Consumo obra (período)','Consumo/mês','Cobertura (meses)','Estoque ideal','Ajuste','Pedido à distribuidora','Pedido (kg)','Excesso','Cobertura atual (meses)','Status','Alerta'];
    lin=L.map(({i,r})=>[i.cod,i.material,i.kgm,i.est_f,i.cons_f,+r.consM.toFixed(2),r.cobF,+r.idF.toFixed(2),i.aj_f,r.ped,+r.kgPed.toFixed(2),r.excF,r.cobAF!=null?+r.cobAF.toFixed(2):null,r.stF,r.al.join(' · ')]);}
  else if(S.v==='g'){cab=['Código','Material','Estoque distrib.','Estoque fábrica','Estoque total','Demanda/mês','Cobertura total (meses)','Pedido fábrica','Compra fornecedor','Situação'];
    lin=L.map(({i,r})=>[i.cod,i.material,i.est_d,i.est_f,r.estT,+r.dem.toFixed(2),r.cobT!=null?+r.cobT.toFixed(2):null,r.ped,r.comp,r.stG]);}
  else if(S.v==='lc'){cab=['Código','Material','Barras','kg','Estoque distrib.','Pedido da fábrica'];lin=L.map(({i,r})=>[i.cod,i.material,r.comp,+r.kgComp.toFixed(2),i.est_d,r.ped]);}
  else{cab=['Código','Material','Barras','kg','Estoque fábrica','Consumo/mês'];lin=L.map(({i,r})=>[i.cod,i.material,r.ped,+r.kgPed.toFixed(2),i.est_f,+r.consM.toFixed(2)]);}
  const rows=[['Simulador de Compras · '+V+' · '+nomeEmp],['Gerado em '+new Date().toLocaleString('pt-BR')+' · período '+(C.periodo||90)+' dias · cobertura '+Math.round(C.cob_d*30)+'/'+Math.round(C.cob_f*30)+' dias (distrib./fábrica)'],[],cab,...lin,[],['Pesos de referência (base FC): confirme com o fornecedor. © FC Consultoria em Esquadria']];
  const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=cab.map((c,k)=>({wch:k===1?46:Math.max(10,c.length+2)}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,V.slice(0,30));
  XLSX.writeFile(wb,'Simulador_Compras_'+V.replace(/\s+/g,'_')+'_'+new Date().toISOString().slice(0,10)+'.xlsx');reg('baixou Excel do simulador ('+V+')');}

window.FCSimCompras={html,wire:()=>wire(false),recarregar:carregar};
})();
