import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classify,retrieve,estimate,decide,seed,knowledge} from '../docs/assets/core.js';
test('classifica áreas com acentos e caixa alta',()=>{
  assert.equal(classify('REMARCAR uma consulta').department,'Recepção');
  assert.equal(classify('Autorização do convênio').department,'Faturamento');
  assert.equal(classify('segunda via do boleto').department,'Financeiro');
  assert.equal(classify('Falha no login').department,'Tecnologia');
});
test('empate e ausência de termos exigem revisão',()=>{
  for(const text of ['boleto e convênio','Bom dia','agendaXYZ'])assert.equal(classify(text).department,'Revisão humana');
});
test('conteúdo clínico prevalece sobre classificação administrativa',()=>{
  assert.equal(classify('Consulta por dor e febre').rule,'guardrail-clinico');
  assert.equal(retrieve('qual medicamento para dor?')[0].id,'POP-05');
});
test('recupera fonte conhecida sem inventar resposta',()=>{
  assert.equal(retrieve('Como remarcar a consulta?')[0].id,'POP-01');
  assert.deepEqual(retrieve('astronomia e galáxias'),[]);
});
test('conhecimento do backend e frontend permanece idêntico',()=>{
  assert.deepEqual(JSON.parse(readFileSync(new URL('../backend/knowledge.json',import.meta.url))),knowledge);
});
test('impacto tem fórmula reproduzível e unidades corretas',()=>{
  assert.deepEqual(estimate({volume:600,manualMinutes:8,assistedMinutes:5,hourlyCost:35}),{hours:30,value:1050});
});
test('processo mais lento e volume zero não geram ganho',()=>{
  for(const args of [{volume:0,manualMinutes:8,assistedMinutes:5,hourlyCost:35},{volume:600,manualMinutes:5,assistedMinutes:8,hourlyCost:35}])assert.equal(estimate(args).value,0);
});
test('números inválidos são rejeitados',()=>{
  for(const volume of [-1,NaN,Infinity])assert.throws(()=>estimate({volume,manualMinutes:8,assistedMinutes:5,hourlyCost:35}));
});
test('aprovação muda apenas o item escolhido, sem modificar a entrada',()=>{
  const result=decide(seed,'REQ-1041','Aprovada');
  assert.equal(result[0].status,'Aprovada');assert.equal(seed[0].status,'Pendente');assert.equal(result[1].status,'Pendente');
});
test('decisão repetida ou inválida é bloqueada',()=>{
  const result=decide(seed,'REQ-1041','Rejeitada');
  assert.throws(()=>decide(result,'REQ-1041','Aprovada'));assert.throws(()=>decide(seed,'x','Aprovada'));assert.throws(()=>decide(seed,'REQ-1041','Outra'));
});
