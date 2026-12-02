// Heurísticas de intenção em português. Não é um parser sintático nem altera
// a atenção do transformer. Relações exigem termos próximos na mesma oração.
const normalize=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const words={
  appointment:['consulta','consultas','atendimento','atendimentos','agendamento','agenda','retorno'],
  time:['dia','data','horario','hora'],
  insurance:['convenio','convenios','operadora','operadoras','guia','guias','autorizacao','autorizacoes','glosa','faturamento','cobertura'],
  finance:['boleto','boletos','pagamento','pagamentos','cobranca','cobrancas','financeiro','reembolso','comprovante','fatura'],
  credential:['senha','senhas','login','usuario','usuarios'],
  system:['sistema','sistemas','programa','programas','computador','impressora','aplicativo','portal'],
  privacy:['privacidade','lgpd','prontuario','confidencialidade'],
  external:['estacionamento','transporte','bolo','receita','nuclear','astronomia','planeta','jogo','viagem'],
};
const change=['mudar','mudo','mudou','alterar','altere','alteracao','trocar','troca','trocou','modificar'];
const reschedule=['remarcar','remarcacao','reagendar','reagendamento','adiar','antecipar','agendar'];
const access=['entrar','entra','entro','acessar','acesso','acessa','acessando','logar','login','redefinir','recuperar','restabelecer','esqueci','bloqueado','travou','travando','falha','erro'];
const release=['liberar','liberou','liberada','liberacao','autorizar','autorizou','autorizacao','pendente','pendencia','negada','negado','conferir'];
const payment=['pagar','pago','pagamento','emitir','emissao','enviar','receber','vencido','vencimento','copia','via','solicitar','obter'];
const privacyAction=['proteger','protecao','compartilhar','compartilhamento','tratar','tratamento','armazenar','armazenamento','excluir','exclusao'];
const ids=['POP-01','POP-02','POP-03','POP-04','POP-05'];
const tokens=text=>normalize(text).match(/[a-z0-9]+/g)||[];
const hasPhrase=(list,phrase)=>{
  const needle=tokens(phrase);
  return list.some((_,i)=>needle.every((word,j)=>list[i+j]===word));
};
function positions(list,group){return list.flatMap((word,index)=>group.includes(word)?[index]:[]);}
function nearestObject(list,index){
  const candidates=Object.entries(words).flatMap(([kind,group])=>positions(list,group).map(position=>({kind,position,distance:Math.abs(position-index)}))).filter(x=>x.distance<=8&&x.distance>0);
  // O objeto após o verbo tem precedência. Sem ele, admite inversão curta.
  const after=candidates.filter(x=>x.position>index).sort((a,b)=>a.distance-b.distance);
  return after[0]||candidates.filter(x=>x.distance<=4).sort((a,b)=>a.distance-b.distance)[0];
}
function nearby(list,a,b,max=8){return positions(list,a).some(i=>positions(list,b).some(j=>Math.abs(i-j)<=max&&i!==j));}
export function analyzeIntent(question){
  const evidence=Object.fromEntries(ids.map(id=>[id,[]]));
  const clauses=normalize(question).split(/[.!?;,\n]+|\b(?:mas|porem|e sim|na verdade)\b|\be (?=(?:preciso|quero|necessito|solicito)\b)/).map(x=>x.trim()).filter(Boolean);
  let ignored=0;let unsupported=false;let active=0;
  const add=(id,weight,reason)=>evidence[id].push({weight,reason});
  for(const clause of clauses){
    if(/\bnao\s+(?:(?:quero|quer|queremos|querem|preciso|precisa|precisamos|precisam|desejo|deseja|desejam|pretendo|pretende|pretendem)\b|(?:e|se trata)\s+(?:sobre|de)\b|(?:importa|interessa)\b)/.test(clause)){ignored++;continue;}
    active++;const list=tokens(clause);
    if(['guia turistico','guia de turismo','guia de viagem','programa de viagem','receita de bolo'].some(phrase=>hasPhrase(list,phrase)))unsupported=true;
    const groups=Object.fromEntries(Object.entries(words).map(([kind,group])=>[kind,positions(list,group)]));
    for(const [kind,id] of [['appointment','POP-01'],['insurance','POP-02'],['finance','POP-03'],['credential','POP-04'],['privacy','POP-05']]){
      if(groups[kind].length)add(id,Math.min(3,2+0.5*(new Set(groups[kind].map(i=>list[i])).size-1)),`termos de ${kind}`);
    }
    if(groups.system.length)add('POP-04',1,'contexto de sistema');
    if(hasPhrase(list,'nota fiscal'))add('POP-03',6,'expressão nota fiscal');
    if(hasPhrase(list,'plano de saude'))add('POP-02',6,'expressão plano de saúde');
    if(hasPhrase(list,'dados pessoais')||hasPhrase(list,'protecao de dados'))add('POP-05',6,'expressão de proteção de dados');
    for(const index of positions(list,[...change,...reschedule])){
      const object=nearestObject(list,index);if(!object)continue;
      if(object.kind==='credential'||object.kind==='system')add('POP-04',8,'alterar credencial ou sistema');
      else if(object.kind==='finance')add('POP-03',8,'alterar item financeiro');
      else if(object.kind==='insurance')add('POP-02',8,'alterar guia ou convênio');
      else if(object.kind==='appointment')add('POP-01',8,'ação sobre atendimento');
      else if(object.kind==='time'){
        // “mudar o dia do pagamento” não equivale a remarcar atendimento.
        const following=Object.entries(groups).filter(([kind])=>['appointment','finance','external','system'].includes(kind)).flatMap(([kind,points])=>points.filter(p=>p>object.position&&p-object.position<=8).map(position=>({kind,position}))).sort((a,b)=>a.position-b.position)[0];
        if(following?.kind==='appointment')add('POP-01',8,'alterar data ou horário do atendimento');
        else if(following?.kind==='finance')add('POP-03',8,'alterar data de pagamento');
        else if(following?.kind==='external')unsupported=true;
      }else if(object.kind==='external')unsupported=true;
    }
    if(nearby(list,access,[...words.credential,...words.system]))add('POP-04',8,'ação ou dificuldade de acesso com objeto');
    if(nearby(list,release,words.insurance))add('POP-02',8,'liberação ou pendência de guia e convênio');
    if(nearby(list,payment,words.finance))add('POP-03',8,'ação financeira com objeto');
    if((hasPhrase(list,'segunda via')||hasPhrase(list,'outra copia'))&&groups.insurance.length&&!groups.finance.length)add('POP-02',8,'segunda via de guia');
    if(nearby(list,privacyAction,['dados','informacoes',...words.privacy]))add('POP-05',8,'ação sobre dados e privacidade');
    if(groups.external.length){
      const objectIsExternal=positions(list,['pagar','reservar','preparar','cozinhar','conseguir','explicar']).some(i=>nearestObject(list,i)?.kind==='external');
      if(objectIsExternal||(!groups.appointment.length&&!groups.insurance.length&&!groups.finance.length&&!groups.credential.length&&!groups.system.length&&!groups.privacy.length))unsupported=true;
    }
  }
  const ranked=ids.map(id=>({id,score:Math.max(0,...evidence[id].map(x=>x.weight)),evidence:evidence[id]})).sort((a,b)=>b.score-a.score);
  const [first,second]=ranked;
  // Somar repetições não torna um pedido mais convincente; usa a melhor relação.
  const multipleStrong=ranked.filter(x=>x.score>=6).length>1;
  const ambiguous=multipleStrong||(first.score>=2&&second.score>=2&&first.score-second.score<2);
  const status=!active&&ignored?'negated':unsupported?'unsupported':ambiguous?'ambiguous':first.score>=6?'strong':first.score>=2?'weak':'unknown';
  return {status,id:['strong','weak'].includes(status)?first.id:null,ranked,ignoredClauses:ignored};
}
export function lexicalSources(question,documents){
  const intent=analyzeIntent(question);
  if(!['strong','weak'].includes(intent.status))return [];
  const source=documents.find(doc=>doc.id===intent.id);
  return source?[{...source,lexicalScore:intent.ranked[0].score}]:[];
}
