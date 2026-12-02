import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeIntent} from '../docs/assets/intent.js';
import {chooseHybridSources} from '../docs/assets/hybrid.js';
import {retrieve,knowledge} from '../docs/assets/core.js';
import {retrievalCases} from './retrieval-cases.mjs';
for(const [question,expected] of retrievalCases){
  test(`busca por expressões: ${question}`,()=>assert.equal(retrieve(question)[0]?.id??null,expected));
}
test('ação e objeto próximos valem mais que termos de contexto',()=>{
  const a=analyzeIntent('Quero mudar a senha no dia da consulta');
  assert.equal(a.id,'POP-04');assert.equal(a.status,'strong');
  const b=analyzeIntent('Eu quero mudar o dia do meu atendimento');assert.equal(b.id,'POP-01');
  assert.equal(analyzeIntent('Ela quer mudar o dia do atendimento').id,b.id);
});
test('repetir substantivo ou separar verbo por oração não cria relação forte',()=>{
  assert.notEqual(analyzeIntent('consulta consulta consulta consulta').status,'strong');
  assert.notEqual(analyzeIntent('Quero mudar. A consulta está marcada.').status,'strong');
});
test('ranking híbrido corrige concorrente semântico quando há relação explícita',()=>{
  const ranked=[{id:'OUT-FOOD',inScope:false,score:0.84},...knowledge.map(doc=>({...doc,score:doc.id==='POP-02'?0.83:0.80}))];
  assert.equal(chooseHybridSources('Operadora não liberou autorização da guia',ranked).sources[0].id,'POP-02');
});
test('negação e múltiplos pedidos não ressuscitam pelo modelo',()=>{
  const ranked=knowledge.map((doc,i)=>({...doc,score:0.95-i*0.02}));
  for(const question of ['Não quero remarcar consulta','Quero remarcar consulta e emitir boleto'])assert.deepEqual(chooseHybridSources(question,ranked).sources,[]);
});
test('regra forte não substitui falta de apoio do modelo',()=>{
  assert.deepEqual(chooseHybridSources('Quero mudar dia da consulta',knowledge.map(doc=>({...doc,score:0.5}))).sources,[]);
});
test('a fila usa a mesma intenção contextual da busca',async()=>{
  const {classify}=await import('../docs/assets/core.js');
  for(const [question,department] of [
    ['Quero mudar o dia do meu atendimento.','Recepção'],
    ['A operadora ainda não liberou a autorização da guia.','Faturamento'],
    ['Meu usuário não entra no programa da clínica.','Tecnologia'],
    ['Quero mudar a senha antes da consulta.','Tecnologia'],
    ['Quero remarcar consulta e emitir boleto.','Revisão humana'],
  ])assert.equal(classify(question).department,department);
});
