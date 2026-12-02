import {Telemetry} from './telemetry.js';
import {telemetryConfig} from './telemetry-config.js';
import {analyzeIntent} from './intent.js';
import {deleteModelCache} from './model-cache.js';
import {BrowserModel} from './browser-model.js';
import {knowledge,retrieve,classify,estimate,decide,seed} from './core.js';
const $ = id => document.getElementById(id);
const telemetry=new Telemetry(telemetryConfig);
const state = {items:seed.map(x=>({...x})),queries:0,events:[],next:1046};
const money = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const number = new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
function el(tag,text,className){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;}
function log(action){state.events.unshift({time:new Date().toISOString(),action}); renderAudit();}
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('visible'),3500);}
const titles={overview:'Visão geral',assistant:'Assistente',queue:'Solicitações',impact:'Simulador de impacto',governance:'Governança'};
function navigate(page,focus=false){if(!titles[page])page='overview';document.querySelectorAll('.page').forEach(node=>node.hidden=node.id!==page);document.querySelectorAll('.nav').forEach(node=>{node.classList.toggle('active',node.dataset.page===page);if(node.dataset.page===page)node.setAttribute('aria-current','page');else node.removeAttribute('aria-current');});$('breadcrumb').textContent=titles[page];document.title=`ClinicOps AI · ${titles[page]}`;if(focus)$('main').focus();if(page==='assistant')telemetry.record('assistant_opened');}
document.querySelectorAll('[data-page],[data-goto]').forEach(node=>node.addEventListener('click',()=>{location.hash=node.dataset.page||node.dataset.goto;}));
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1),true));navigate(location.hash.slice(1));
for(const doc of knowledge){const details=el('details');details.append(el('summary',`${doc.id} · ${doc.title}`),el('p',doc.text));$('knowledge-list').append(details);}
function renderMetrics(){const pending=state.items.filter(x=>x.status==='Pendente').length;$('metric-total').textContent=state.items.length;$('metric-pending').textContent=pending;$('metric-approved').textContent=state.items.filter(x=>x.status==='Aprovada').length;$('metric-queries').textContent=state.queries;$('queue-count').textContent=pending;const bars=$('area-bars');bars.replaceChildren();for(const area of ['Recepção','Faturamento','Financeiro','Tecnologia','Revisão humana']){const count=state.items.filter(x=>x.department===area).length;const row=el('div',undefined,'area-row');const track=el('div',undefined,'track');const fill=el('span');fill.style.width=`${count/state.items.length*100}%`;track.append(fill);row.append(el('span',area),track,el('span',String(count)));bars.append(row);}}
function renderQueue(){const filter=$('status-filter').value;const tbody=$('request-list');tbody.replaceChildren();const items=state.items.filter(x=>filter==='all'||x.status===filter);for(const item of items){const tr=el('tr');const description=el('td');description.append(el('small',item.id),el('span',item.text));const area=el('td',item.department);if(item.reason)area.append(el('div',item.reason,'reason'));const status=el('td');status.append(el('span',item.status,`status ${item.status==='Aprovada'?'approved':item.status==='Rejeitada'?'rejected':''}`));const actions=el('td');if(item.status==='Pendente'){const group=el('div',undefined,'actions');for(const [text,value,cls] of [['Aprovar','Aprovada',''],['Rejeitar','Rejeitada','reject']]){const button=el('button',text,cls);button.setAttribute('aria-label',`${text} ${item.id}`);button.addEventListener('click',()=>{state.items=decide(state.items,item.id,value);log(`${item.id}: ${value.toLowerCase()} para ${item.department} (simulação).`);render();toast(value==='Aprovada'?'Encaminhamento simulado aprovado.':'Solicitação rejeitada.');});group.append(button);}actions.append(group);}else actions.textContent='Decisão registrada';tr.append(description,area,status,actions);tbody.append(tr);}if(!items.length){const cell=el('td','Nenhuma solicitação neste status.');cell.colSpan=4;const row=el('tr');row.append(cell);tbody.append(row);}}
function renderAudit(){const list=$('audit-list');list.replaceChildren();for(const event of state.events){const item=el('li',event.action);const date=new Date(event.time);const time=el('time',date.toLocaleString('pt-BR'));time.dateTime=event.time;item.prepend(time);list.append(item);}}
function render(){renderMetrics();renderQueue();}
$('status-filter').addEventListener('change',renderQueue);
$('request-form').addEventListener('submit',event=>{event.preventDefault();const text=$('request-text').value.trim();if(!text){toast('Descreva uma solicitação fictícia.');return;}const result=classify(text);const item={id:`REQ-${state.next++}`,text,...result,status:'Pendente'};state.items.unshift(item);log(`${item.id}: triagem por regras para ${result.department}.`);$('status-filter').value='all';$('request-form').reset();render();toast('Solicitação adicionada para revisão.');telemetry.record('request_classified');});
const model=new BrowserModel(progress=>{
  if(progress.status==='progress' && Number.isFinite(progress.progress)){
    $('model-progress').hidden=false;$('model-progress').value=progress.progress;
    $('model-status').textContent=`Baixando ${progress.file}: ${Math.round(progress.progress)}% deste arquivo.`;
  }else if(progress.status==='done'){
    $('model-status').textContent='Preparando o modelo no navegador…';$('model-progress').hidden=true;
  }
});
let loading=false;
let asking=false;
let deleting=false;
function modelControls(){
  $('load-model').disabled=loading||model.ready||deleting;
  $('delete-model').disabled=loading||asking||deleting;
  $('delete-model').textContent=deleting?'Apagando modelo…':'Apagar modelo baixado';
  $('load-model').textContent=model.ready?'IA carregada ✓':'Carregar IA no navegador ↓';
  $('stop-model').hidden=deleting||(!loading&&!model.ready&&!asking);
  $('stop-model').textContent=loading?'Cancelar carregamento':'Descarregar IA';
}
$('load-model').addEventListener('click',async()=>{
  if(loading||model.ready)return;
  loading=true;modelControls();$('model-status').textContent='Carregando arquivos da IA. A primeira utilização pode levar alguns minutos…';
  try{await model.load();$('model-status').textContent='IA pronta. Processamento neste navegador, sem servidor de inferência.';log('Modelo de busca semântica carregado no navegador.');telemetry.record('model_ready');}
  catch(error){$('model-status').textContent=error.message;log('Modelo no navegador não carregado.');}
  finally{loading=false;$('model-progress').hidden=true;modelControls();}
});
$('stop-model').addEventListener('click',()=>{model.stop();$('model-status').textContent='IA descarregada. Arquivos baixados podem permanecer no cache do navegador.';modelControls();});
$('delete-model').addEventListener('click',async()=>{
  if(loading||asking||deleting)return;
  deleting=true;model.stop();modelControls();$('ask-button').disabled=true;
  document.querySelectorAll('[name=mode]').forEach(input=>input.disabled=true);
  $('model-progress').hidden=true;$('model-status').textContent='Apagando os arquivos do modelo salvos pelo site…';
  try{
    const result=await deleteModelCache();
    $('model-status').textContent=result.deleted?'Modelo removido do armazenamento do site. Para usar a IA novamente, clique em carregar.':'Nenhum arquivo deste modelo foi encontrado no armazenamento do site. A IA está descarregada.';
    $('answer').replaceChildren(el('p','A IA está descarregada. Carregue o modelo para uma nova consulta ou selecione palavras-chave.'));
    log(result.deleted?'Arquivos do modelo removidos do armazenamento do site.':'Limpeza verificada: nenhum arquivo deste modelo no armazenamento do site.');
  }catch(error){
    $('model-status').textContent=error.message.startsWith('A limpeza')||error.message.startsWith('Este navegador')?error.message:'Não foi possível apagar os arquivos do modelo. Tente novamente ou limpe os dados deste site nas configurações do navegador.';
    log('Limpeza do modelo não concluída. Nenhuma confirmação de exclusão foi emitida.');
  }finally{
    deleting=false;modelControls();$('ask-button').disabled=false;
    document.querySelectorAll('[name=mode]').forEach(input=>input.disabled=false);
  }
});
$('assistant-mode').addEventListener('change',()=>{
  const browser=document.querySelector('[name=mode]:checked').value==='browser';
  $('model-panel').hidden=!browser;
  $('mode-note').textContent=browser?'IA real para localizar procedimentos por significado. Não gera respostas livres e não depende de um computador servidor.':'A busca considera expressões e relações entre ação e objeto, sem usar um modelo de IA.';
  $('answer').replaceChildren(el('p','Faça uma nova consulta para usar o modo selecionado.'));
});
document.querySelectorAll('[data-question]').forEach(button=>button.addEventListener('click',()=>{$('question').value=button.dataset.question;$('question').focus();}));
$('ask-form').addEventListener('submit',async event=>{
  event.preventDefault();const question=$('question').value.trim();if(!question){toast('Escreva uma pergunta.');return;}
  const mode=document.querySelector('[name=mode]:checked').value;
  const answer=$('answer');const button=$('ask-button');asking=true;button.disabled=true;
  document.querySelectorAll('[name=mode]').forEach(input=>input.disabled=true);
  answer.replaceChildren(el('p','Consultando procedimentos…'));
  try{
    let docs,label,reason='';
    const clinical=classify(question).rule==='guardrail-clinico';
    if(clinical){docs=[knowledge[4]];label='Limite de escopo · sem inferência';}
    else if(mode==='browser'){
      const result=await model.search(question);docs=result.sources;reason=result.reason;label='IA no navegador · busca por intenção e significado';
    }else{docs=retrieve(question);reason=analyzeIntent(question).status;label='Consulta por expressões · sem modelo de IA';}
    answer.replaceChildren(el('span',label,'badge'));
    answer.append(el('h3',docs.length?'Procedimento encontrado':'Revisão humana necessária'));
    const missing=reason==='ambiguous'?'Identifiquei mais de um assunto possível. Especifique uma ação e faça uma pergunta por vez.':reason==='negated'?'Sua frase indica que não deseja realizar essa ação. Diga qual procedimento você precisa consultar.':'Não encontrei um procedimento com correspondência suficiente. Reformule a pergunta ou encaminhe para revisão humana.';
    answer.append(el('p',docs.length?docs.map(doc=>doc.text).join('\n\n'):missing));
    if(mode==='browser'&&!clinical)answer.append(el('p',docs.length?'A busca combinou intenção e significado para selecionar o procedimento; o texto acima é reproduzido da fonte. A correspondência pode estar errada: confira o documento.':'A consulta por significado não selecionou uma fonte. Nenhuma orientação foi inventada.','footnote'));
    if(docs.length){
      const sources=el('div',undefined,'source');sources.append(el('strong','Fontes recuperadas (procedimentos fictícios)'));
      for(const doc of docs)sources.append(el('p',`${doc.id} · ${doc.title}`));answer.append(sources);
    }
    state.queries++;log(`Consulta concluída: ${clinical?'limite de escopo':mode==='browser'?'IA no navegador':'busca por palavras-chave'}; ${docs.length} fonte(s).`);renderMetrics();
  }catch(error){answer.replaceChildren(el('h3','Não foi possível concluir'),el('p',error.message));log('Consulta não concluída. O modo escolhido não foi substituído silenciosamente.');}
  finally{asking=false;button.disabled=false;document.querySelectorAll('[name=mode]').forEach(input=>input.disabled=false);modelControls();}
});
function calculate(event){event?.preventDefault();if(!$('impact-form').checkValidity())return;const values={volume:Number($('volume').value),manualMinutes:Number($('manual').value),assistedMinutes:Number($('assisted').value),hourlyCost:Number($('cost').value)};const result=estimate(values);$('impact-hours').textContent=`${number.format(result.hours)} h`;$('impact-value').textContent=money.format(result.value);$('impact-warning').textContent=values.assistedMinutes>values.manualMinutes?'O processo assistido ficou mais lento neste cenário. A capacidade liberada foi limitada a zero.':'';if(event){log('Cenário hipotético recalculado pelo usuário.');toast('Cenário atualizado.');}}
$('impact-form').addEventListener('submit',calculate);calculate();
function exportSession(){log('Exportação da sessão solicitada.');const payload={project:'ClinicOps AI',synthetic:true,exportedAt:new Date().toISOString(),items:state.items,queries:state.queries,events:state.events};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const link=el('a');link.href=url;link.download='clinicops-sessao-sintetica.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Sessão exportada em JSON.');}
$('export-overview').addEventListener('click',exportSession);$('export-audit').addEventListener('click',exportSession);
log('Sessão iniciada com cinco solicitações sintéticas.');render();

function renderTelemetry(){
  const status=telemetry.status();
  $('telemetry-toggle').checked=status.enabled;
  $('telemetry-toggle').disabled=!status.configured||!status.production||status.privacy;
  $('telemetry-status').textContent=!status.configured?'Estatísticas ainda não ativadas.':status.privacy?'Estatísticas desativadas pelo sinal de privacidade do navegador.':!status.production?'Estatísticas desativadas neste ambiente.':status.enabled?'Estatísticas de uso permitidas neste navegador.':'Estatísticas de uso desativadas neste navegador.';
}
$('telemetry-toggle').addEventListener('change',()=>{
  telemetry.setEnabled($('telemetry-toggle').checked);renderTelemetry();
  if(telemetry.status().enabled)telemetry.record('visit');
});
renderTelemetry();telemetry.record('visit');
