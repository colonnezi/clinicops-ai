const OPT_OUT='clinicops.analytics.optout';
const CAMPAIGNS=new Set([...Array.from({length:20},(_,i)=>`c${String(i+1).padStart(2,'0')}`),'teste']);
const EVENTS=Object.freeze({
  visit:{path:'/clinicops-ai/',title:'ClinicOps AI'},
  assistant_opened:{path:'clinicops-assistente-aberto',title:'Assistente aberto'},
  model_ready:{path:'clinicops-modelo-carregado',title:'Modelo carregado'},
  request_classified:{path:'clinicops-solicitacao-classificada',title:'Solicitação classificada'},
});
export function campaignFromURL(href){
  try{const value=new URL(href).searchParams.get('origem');return CAMPAIGNS.has(value)?value:'direto';}catch{return 'direto';}
}
export function sourceFromURL(href,referrer=''){
  const campaign=campaignFromURL(href);
  if(campaign!=='direto')return campaign;
  try{const url=new URL(referrer);if(url.protocol==='https:'&&url.hostname==='github.com')return 'github.com';}catch{}
  return 'direto'; // Também inclui origem não informada pelo navegador.
}
export class Telemetry {
  constructor(config,context={}){
    this.config=config;this.location=context.location??globalThis.location;
    this.navigator=context.navigator??globalThis.navigator??{};
    this.storage=context.storage;this.fetch=context.fetch??globalThis.fetch?.bind(globalThis);
    if(!Object.hasOwn(context,'storage')){try{this.storage=globalThis.localStorage;}catch{this.storage=null;}}
    this.sent=new Set();this.optOut=false;
    try{this.optOut=this.storage?.getItem(OPT_OUT)==='1';}catch{}
    try{if(new URL(this.location.href).searchParams.get('telemetria')==='off')this.setEnabled(false);}catch{}
    this.campaign=sourceFromURL(this.location?.href,context.referrer??globalThis.document?.referrer??'');
  }
  status(){
    const configured=this.config.enabled===true&&typeof this.config.siteCode==='string'&&/^[a-z0-9][a-z0-9-]{1,40}$/.test(this.config.siteCode);
    const production=this.location?.protocol==='https:'&&this.location?.hostname==='colonnezi.github.io'&&/^\/clinicops-ai\/?$/.test(this.location?.pathname);
    const privacy=this.navigator.globalPrivacyControl===true||['1','yes'].includes(this.navigator.doNotTrack);
    return {configured,enabled:configured&&production&&!privacy&&!this.optOut,privacy,optOut:this.optOut,production};
  }
  setEnabled(value){
    this.optOut=!value;
    try{if(this.optOut)this.storage?.setItem(OPT_OUT,'1');else this.storage?.removeItem(OPT_OUT);}catch{}
    return this.status();
  }
  record(name){
    const event=EVENTS[name];
    if(!event||!this.status().enabled||this.sent.has(name)||!this.fetch)return false;
    this.sent.add(name);
    const url=new URL(`https://${this.config.siteCode}.goatcounter.com/count`);
    // Somente valores fixos; nunca URL completa, hash, referrer ou conteúdo do usuário.
    url.search=new URLSearchParams({p:event.path,t:event.title,r:this.campaign,e:name==='visit'?'0':'1',rnd:String(Math.random())});
    if(this.navigator.webdriver===true)url.searchParams.set('b','153');
    try{
      Promise.resolve(this.fetch(url.href,{method:'GET',mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true})).catch(()=>{});
      return true;
    }catch{return false;}
  }
}
