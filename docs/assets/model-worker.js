import {knowledge} from './core.js';
import {chooseHybridSources} from './hybrid.js';
import {MODEL,outOfScope,rankSources} from './semantic.js';
const documents=[...knowledge,...outOfScope];
let extractor;
let vectors;
let initializing;
let busy=false;
async function initialize(id){
  const {pipeline,env}=await import(MODEL.runtime);
  env.allowLocalModels=false;
  env.useBrowserCache=true;
  env.backends.onnx.wasm.numThreads=1;
  env.backends.onnx.wasm.proxy=false;
  extractor=await pipeline('feature-extraction',MODEL.id,{
    revision:MODEL.revision, dtype:MODEL.dtype, device:'wasm',
    progress_callback:progress=>self.postMessage({id,type:'progress',file:progress.file||'',status:progress.status,progress:progress.progress}),
  });
  vectors=[];
  for(const doc of documents){
    const embedding=await extractor(`passage: ${doc.title}. ${doc.text}`,{pooling:'mean',normalize:true});
    vectors.push(Array.from(embedding.data));
  }
}
self.onmessage=async({data})=>{
  const {id,type,question}=data;
  if(busy){self.postMessage({id,type:'error',message:'Já existe uma consulta em andamento.'});return;}
  busy=true;
  try{
    if(type==='load'){
      initializing??=initialize(id);
      await initializing;
      self.postMessage({id,type:'ready',model:MODEL.id});
    }else if(type==='search'){
      if(!extractor||!vectors)throw new Error('Carregue o modelo antes de consultar.');
      if(typeof question!=='string'||!question.trim()||question.length>1500)throw new Error('Pergunta inválida.');
      const output=await extractor(`query: ${question}`,{pooling:'mean',normalize:true});
      const ranked=rankSources(Array.from(output.data),vectors,documents);
      const {sources,reason}=chooseHybridSources(question,ranked);
      self.postMessage({id,type:'result',sources,reason,ranking:ranked.map(({id,score})=>({id,score}))});
    }else throw new Error('Operação desconhecida.');
  }catch(error){
    if(type==='load'){initializing=undefined;extractor=undefined;vectors=undefined;}
    self.postMessage({id,type:'error',message:'Não foi possível executar a IA neste navegador. Verifique a conexão e tente novamente ou use a consulta por palavras-chave.'});
  }finally{busy=false;}
};
