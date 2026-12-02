export class BrowserModel {
  constructor(onProgress=()=>{}){this.onProgress=onProgress;this.pending=new Map();this.next=0;this.ready=false;this.worker=null;}
  request(type,extra={},timeout=180000){
    if(!this.worker){
      this.worker=new Worker(new URL('./model-worker.js',import.meta.url),{type:'module'});
      this.worker.onmessage=({data})=>{
        if(data.type==='progress'){this.onProgress(data);return;}
        const pending=this.pending.get(data.id);if(!pending)return;
        clearTimeout(pending.timer);this.pending.delete(data.id);
        if(data.type==='error'){if(pending.type==='load')this.ready=false;pending.reject(new Error(data.message));}
        else{if(data.type==='ready')this.ready=true;pending.resolve(data);}
      };
      this.worker.onerror=event=>{event.preventDefault();this.stop('O navegador não conseguiu carregar a IA. Use a consulta por palavras-chave ou tente novamente.');};
    }
    const id=++this.next;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>this.stop('O carregamento ou a consulta excedeu o tempo limite. Tente novamente ou use o modo por palavras-chave.'),timeout);
      this.pending.set(id,{resolve,reject,timer,type});this.worker.postMessage({id,type,...extra});
    });
  }
  load(){return this.request('load');}
  search(question){if(!this.ready)return Promise.reject(new Error('Clique em “Carregar IA no navegador” antes de consultar.'));return this.request('search',{question},30000);}
  stop(message='IA interrompida. Você pode carregar novamente ou usar a consulta por palavras-chave.'){
    this.worker?.terminate();this.worker=null;this.ready=false;
    for(const item of this.pending.values()){clearTimeout(item.timer);item.reject(new Error(message));}this.pending.clear();
  }
}
