import {lexicalSources,analyzeIntent} from './intent.js';
export const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const knowledge = [
  {id:'POP-01', title:'Agendamento e remarcação', terms:['agenda','agendamento','remarcar','remarcacao','consulta','horario'], text:'Confirme a disponibilidade na agenda, apresente os horários e aguarde a confirmação do solicitante. Remarcações devem preservar o histórico do atendimento. Não prometa disponibilidade sem consultar a recepção.'},
  {id:'POP-02', title:'Faturamento e convênios', terms:['convenio','guia','faturamento','autorizacao','glosa'], text:'A equipe de faturamento confere a guia, a cobertura contratual e as pendências de autorização. Registre a solicitação e encaminhe para análise humana. Esta demonstração não consulta operadoras nem confirma cobertura.'},
  {id:'POP-03', title:'Financeiro e segunda via', terms:['boleto','pagamento','financeiro','cobranca','nota fiscal','segunda via','reembolso'], text:'Solicitações de segunda via, comprovante ou cobrança devem ser conferidas pelo financeiro. A emissão exige validação do cadastro no sistema oficial. Nunca solicite dados bancários neste assistente.'},
  {id:'POP-04', title:'Suporte de sistemas', terms:['senha','sistema','acesso','computador','login','impressora'], text:'Registre o sistema afetado e uma descrição sem dados pessoais. Encaminhe para o suporte de TI. Nunca peça a senha do usuário; redefinições devem seguir o procedimento de identificação da organização.'},
  {id:'POP-05', title:'Privacidade e escopo', terms:['privacidade','dados','lgpd','prontuario','diagnostico','exame','medicamento'], text:'Este protótipo atende somente rotinas administrativas fictícias. Não insira dados de pacientes, prontuários ou informações clínicas. Questões de diagnóstico, exames e tratamento exigem profissional habilitado e ficam fora do escopo.'}
];
const clinical = /\b(diagnostico|medicamento|dose|dor|sangramento|tratamento|febre)\b/;
export function classify(text) {
  const value = normalize(text);
  if (clinical.test(value)) return {department:'Revisão humana', reason:'Conteúdo clínico fora do escopo administrativo.', rule:'guardrail-clinico'};
  const intent=analyzeIntent(text);
  const departments={'POP-01':'Recepção','POP-02':'Faturamento','POP-03':'Financeiro','POP-04':'Tecnologia'};
  if(!intent.id||!departments[intent.id])return {department:'Revisão humana',reason:'Assunto ambíguo, negado ou fora das rotinas de encaminhamento.',rule:'fallback'};
  return {department:departments[intent.id],reason:intent.status==='strong'?'Relação entre ação e objeto identificada; exige revisão humana.':'Termos administrativos identificados; exige revisão humana.',rule:'intencao-v2'};
}
export function retrieve(question) {
  if (clinical.test(normalize(question))) return [knowledge[4]];
  return lexicalSources(question,knowledge);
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
