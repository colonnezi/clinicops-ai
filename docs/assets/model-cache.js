import {MODEL} from './semantic.js';
// O cache é compartilhado pela biblioteca. Nunca apague o cache inteiro:
// outros modelos e outros projetos do mesmo domínio podem usá-lo.
export const MODEL_CACHE_NAME='transformers-cache';
export function isModelCacheEntry(request){
  try{
    const url=new URL(typeof request==='string'?request:request.url);
    return url.origin==='https://huggingface.co' && url.pathname.startsWith(`/${MODEL.id}/resolve/`);
  }catch{return false;}
}
export async function deleteModelCache(storage=globalThis.caches){
  if(!storage)throw new Error('Este navegador não permite limpar o armazenamento do modelo. Use as configurações de dados deste site.');
  const names=await storage.keys();
  if(!names.includes(MODEL_CACHE_NAME))return {deleted:0};
  const cache=await storage.open(MODEL_CACHE_NAME);
  let deleted=0;
  for(const request of (await cache.keys()).filter(isModelCacheEntry)){
    if(await cache.delete(request))deleted++;
  }
  const remaining=(await cache.keys()).filter(isModelCacheEntry);
  if(remaining.length)throw new Error('A limpeza não foi concluída. Feche outras abas usando esta IA e tente novamente.');
  return {deleted};
}
