import test from 'node:test';
import assert from 'node:assert/strict';
import {deleteModelCache,isModelCacheEntry,MODEL_CACHE_NAME} from '../docs/assets/model-cache.js';
const model='https://huggingface.co/Xenova/multilingual-e5-small/resolve/';
test('seleciona somente URLs exatas do modelo, em qualquer revisão',()=>{
  assert.equal(isModelCacheEntry(`${model}main/onnx/model_quantized.onnx`),true);
  assert.equal(isModelCacheEntry({url:`${model}abc/config.json`}),true);
  for(const url of ['invalid','https://example.com/Xenova/multilingual-e5-small/resolve/main/x','https://huggingface.co/Xenova/multilingual-e5-small-other/resolve/main/x','https://huggingface.co/Xenova/other/resolve/main/x','https://huggingface.co/other/resolve/main/x?model=multilingual-e5-small'])assert.equal(isModelCacheEntry(url),false);
});
test('remove pesos e tokenizer, preservando outros arquivos e caches',async()=>{
  const urls=[`${model}main/onnx/model_quantized.onnx`,`${model}abc/tokenizer.json`,'https://huggingface.co/other/model/resolve/main/file','https://cdn.jsdelivr.net/runtime.js'];
  const entries=new Set(urls);const opened=[];
  const storage={keys:async()=>[MODEL_CACHE_NAME,'another-app'],open:async name=>{opened.push(name);return{keys:async()=>[...entries].map(url=>({url})),delete:async request=>entries.delete(request.url)};}};
  assert.deepEqual(await deleteModelCache(storage),{deleted:2});assert.deepEqual([...entries],urls.slice(2));assert.deepEqual(opened,[MODEL_CACHE_NAME]);
});
test('não cria cache quando ele ainda não existe',async()=>{
  const storage={keys:async()=>[],open:async()=>{throw new Error('não deveria abrir');}};
  assert.deepEqual(await deleteModelCache(storage),{deleted:0});
});
test('exclusão incompleta e acesso bloqueado não retornam sucesso',async()=>{
  await assert.rejects(()=>deleteModelCache({keys:async()=>[MODEL_CACHE_NAME],open:async()=>({keys:async()=>[{url:`${model}main/file`}],delete:async()=>false})}),/limpeza não foi concluída/);
  await assert.rejects(()=>deleteModelCache({keys:async()=>{throw new Error('bloqueado');}}),/bloqueado/);
  await assert.rejects(()=>deleteModelCache(null),/não permite limpar/);
});
