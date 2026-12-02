import test from 'node:test';
import assert from 'node:assert/strict';
import {rankSources,chooseSource} from '../docs/assets/semantic.js';
test('ranqueamento usa similaridade dos vetores, não palavras-chave',()=>{
  const docs=[{id:'one'},{id:'two'}];const result=rankSources([1,0],[[0,1],[1,0]],docs);
  assert.equal(result[0].id,'two');assert.equal(result[0].score,1);
});
test('resultado fraco, ambíguo ou vazio pede revisão',()=>{
  assert.deepEqual(chooseSource([{id:'one',score:0.5}]),[]);
  assert.deepEqual(chooseSource([{id:'one',score:0.9},{id:'two',score:0.897}]),[]);
  assert.deepEqual(chooseSource([]),[]);
});
test('correspondência suficiente retorna somente a fonte selecionada',()=>{
  assert.deepEqual(chooseSource([{id:'one',score:0.95},{id:'two',score:0.8}]),[{id:'one',score:0.95}]);
});
test('vetores inconsistentes não produzem resultado silencioso',()=>{
  assert.throws(()=>rankSources([1,0],[[1]],[{}]));
  assert.throws(()=>rankSources([1,0],[[NaN,1]],[{}]));
  assert.throws(()=>rankSources([1,0],[],[{}]));
});
test('assunto externo mais próximo não vira uma fonte válida',()=>{
  assert.deepEqual(chooseSource([{id:'OUT',inScope:false,score:0.95},{id:'POP',score:0.85}]),[]);
});
