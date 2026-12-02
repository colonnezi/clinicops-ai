export const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const knowledge = [
  {id:'POP-01', title:'Agendamento e remarcação', terms:['agenda','agendamento','remarcar','remarcacao','consulta','horario'], text:'Confirme a disponibilidade na agenda, apresente os horários e aguarde a confirmação do solicitante. Remarcações devem preservar o histórico do atendimento. Não prometa disponibilidade sem consultar a recepção.'},
  {id:'POP-02', title:'Faturamento e convênios', terms:['convenio','guia','faturamento','autorizacao','glosa'], text:'A equipe de faturamento confere a guia, a cobertura contratual e as pendências de autorização. Registre a solicitação e encaminhe para análise humana. Esta demonstração não consulta operadoras nem confirma cobertura.'},
  {id:'POP-03', title:'Financeiro e segunda via', terms:['boleto','pagamento','financeiro','cobranca','nota fiscal','segunda via','reembolso'], text:'Solicitações de segunda via, comprovante ou cobrança devem ser conferidas pelo financeiro. A emissão exige validação do cadastro no sistema oficial. Nunca solicite dados bancários neste assistente.'},
  {id:'POP-04', title:'Suporte de sistemas', terms:['senha','sistema','acesso','computador','login','impressora'], text:'Registre o sistema afetado e uma descrição sem dados pessoais. Encaminhe para o suporte de TI. Nunca peça a senha do usuário; redefinições devem seguir o procedimento de identificação da organização.'},
  {id:'POP-05', title:'Privacidade e escopo', terms:['privacidade','dados','lgpd','prontuario','diagnostico','exame','medicamento'], text:'Este protótipo atende somente rotinas administrativas fictícias. Não insira dados de pacientes, prontuários ou informações clínicas. Questões de diagnóstico, exames e tratamento exigem profissional habilitado e ficam fora do escopo.'}
];
const routes = [
  ['Recepção',['agenda','agendamento','remarcar','consulta','horario']],
  ['Faturamento',['convenio','guia','glosa','autorizacao','faturamento']],
  ['Financeiro',['boleto','pagamento','cobranca','nota fiscal','reembolso']],
  ['Tecnologia',['senha','sistema','login','impressora','acesso']]
];
const clinical = /\b(diagnostico|medicamento|dose|dor|sangramento|tratamento|febre)\b/;
export function classify(text) {
  const value = normalize(text);
  if (clinical.test(value)) return {department:'Revisão humana', reason:'Conteúdo clínico fora do escopo administrativo.', rule:'guardrail-clinico'};
  const scores = routes.map(([department, terms])=>({department, score:terms.filter(term=>new RegExp(`\\b${term}\\b`).test(value)).length}));
  const max = Math.max(...scores.map(x=>x.score));
  const winners = scores.filter(x=>x.score===max);
  if (!max || winners.length !== 1) return {department:'Revisão humana', reason:'Assunto ambíguo ou sem regra correspondente.', rule:'fallback'};
  return {department:winners[0].department, reason:`${max} termo(s) de regra identificado(s); decisão sujeita a revisão.`, rule:'palavras-chave-v1'};
}
export function retrieve(question) {
  const query = normalize(question);
  const ranked = knowledge.map(doc=>({...doc,score:doc.terms.filter(term=>query.includes(term)).length})).filter(doc=>doc.score>0).sort((a,b)=>b.score-a.score);
  if (clinical.test(query)) return [knowledge[4]];
  return ranked.slice(0,2);
}
export function estimate({volume, manualMinutes, assistedMinutes, hourlyCost}) {
  const values = [volume,manualMinutes,assistedMinutes,hourlyCost];
  if (values.some(x=>!Number.isFinite(x)||x<0)) throw new Error('Use números não negativos.');
  const hours = volume * Math.max(0,manualMinutes-assistedMinutes)/60;
  return {hours, value:hours*hourlyCost};
}
export function decide(items,id,status) {
  if (!['Aprovada','Rejeitada'].includes(status)) throw new Error('Decisão inválida');
  const target = items.find(x=>x.id===id);
  if (!target || target.status!=='Pendente') throw new Error('Solicitação já decidida ou inexistente');
  return items.map(x=>x.id===id?{...x,status}:x);
}
export const seed = [
  {id:'REQ-1041',text:'Preciso remarcar o horário da consulta.',department:'Recepção',status:'Pendente'},
  {id:'REQ-1042',text:'A guia do convênio está sem autorização.',department:'Faturamento',status:'Pendente'},
  {id:'REQ-1043',text:'Solicito segunda via do boleto de pagamento.',department:'Financeiro',status:'Pendente'},
  {id:'REQ-1044',text:'Não consigo acessar o sistema com meu login.',department:'Tecnologia',status:'Pendente'},
  {id:'REQ-1045',text:'Quero informações sobre uma solicitação.',department:'Revisão humana',status:'Pendente'}
];
