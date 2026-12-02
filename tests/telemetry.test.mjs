import test from 'node:test';
import assert from 'node:assert/strict';
import {Telemetry,campaignFromURL,sourceFromURL} from '../docs/assets/telemetry.js';
const config={enabled:true,siteCode:'clinicops-test'};
function setup(href='https://colonnezi.github.io/clinicops-ai/?origem=c01',extra={}){
  const calls=[];const data=new Map();
  const context={location:new URL(href),navigator:{},storage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},fetch:(...args)=>{calls.push(args);return Promise.resolve();},...extra};
  return {calls,data,context,telemetry:new Telemetry(config,context)};
}
test('campanha aceita somente códigos predefinidos',()=>{
  assert.equal(campaignFromURL('https://example.test/?origem=c01'),'c01');
  assert.equal(campaignFromURL('https://example.test/?origem=teste'),'teste');
  for(const href of ['invalid','https://example.test/?origem=empresa-secreta','https://example.test/?origem=c99'])assert.equal(campaignFromURL(href),'direto');
});
test('envia somente campos fixos e campanha, sem URL ou texto do usuário',()=>{
  const {telemetry,calls}=setup('https://colonnezi.github.io/clinicops-ai/?origem=c02&privado=nao-enviar#pergunta-privada');
  assert.equal(telemetry.record('visit'),true);const [href,options]=calls[0];const url=new URL(href);
  assert.equal(url.origin,'https://clinicops-test.goatcounter.com');assert.equal(url.searchParams.get('p'),'/clinicops-ai/');assert.equal(url.searchParams.get('r'),'c02');
  assert.deepEqual([...url.searchParams.keys()].sort(),['e','p','r','rnd','t']);assert.equal(href.includes('privad'),false);
  assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');assert.equal(options.mode,'no-cors');
});
test('conta cada evento permitido uma vez por carregamento',()=>{
  const {telemetry,calls}=setup();
  assert.equal(telemetry.record('assistant_opened'),true);assert.equal(telemetry.record('assistant_opened'),false);assert.equal(telemetry.record('texto-da-pergunta'),false);
  assert.equal(calls.length,1);assert.equal(new URL(calls[0][0]).searchParams.get('e'),'1');
});
test('não envia sem conta ativada, em ambiente local ou em outra rota',()=>{
  for(const href of ['http://localhost:8000/','https://colonnezi.github.io/outro-projeto/','https://outro.example/clinicops-ai/']){
    const {telemetry,calls}=setup(href);assert.equal(telemetry.record('visit'),false);assert.equal(calls.length,0);
  }
  const {context,calls}=setup();for(const c of [{enabled:false,siteCode:'clinicops-test'},{enabled:true,siteCode:''},{enabled:true,siteCode:'evil.example/count'}])assert.equal(new Telemetry(c,context).record('visit'),false);
  assert.equal(calls.length,0);
});
test('DNT e GPC desativam envio mesmo com permissão da interface',()=>{
  for(const navigator of [{doNotTrack:'1'},{doNotTrack:'yes'},{globalPrivacyControl:true}]){
    const {telemetry,calls}=setup(undefined,{navigator});telemetry.setEnabled(true);assert.equal(telemetry.record('visit'),false);assert.equal(calls.length,0);
  }
});
test('opt-out por link persiste e bloqueia visita e interações',()=>{
  const {telemetry,calls,data,context}=setup('https://colonnezi.github.io/clinicops-ai/?telemetria=off');
  assert.equal(telemetry.record('visit'),false);assert.equal(telemetry.record('model_ready'),false);assert.equal(data.get('clinicops.analytics.optout'),'1');
  const next=new Telemetry(config,{...context,location:new URL('https://colonnezi.github.io/clinicops-ai/')});assert.equal(next.record('visit'),false);assert.equal(calls.length,0);
  next.setEnabled(true);assert.equal(next.record('visit'),true);
});
test('falhas de envio e de armazenamento não interrompem a demo',async()=>{
  const {telemetry}=setup(undefined,{storage:{getItem:()=>{throw new Error('bloqueado');},setItem:()=>{throw new Error('bloqueado');},removeItem:()=>{throw new Error('bloqueado');}},fetch:()=>Promise.reject(new Error('sem rede'))});
  assert.doesNotThrow(()=>telemetry.record('visit'));assert.doesNotThrow(()=>telemetry.setEnabled(false));assert.equal(telemetry.status().enabled,false);await new Promise(resolve=>setTimeout(resolve,0));
});
test('navegador automatizado é marcado como bot para o provedor',()=>{
  const {telemetry,calls}=setup(undefined,{navigator:{webdriver:true}});telemetry.record('visit');assert.equal(new URL(calls[0][0]).searchParams.get('b'),'153');
});

test('reconhece GitHub sem código e envia somente o domínio fixo',()=>{
  const referrer='https://github.com/colonnezi/repositorio?privado=nao-enviar';
  assert.equal(sourceFromURL('https://colonnezi.github.io/clinicops-ai/',referrer),'github.com');
  assert.equal(sourceFromURL('https://colonnezi.github.io/clinicops-ai/?origem=c04',referrer),'c04');
  const {telemetry,calls}=setup('https://colonnezi.github.io/clinicops-ai/',{referrer});telemetry.record('visit');
  assert.equal(new URL(calls[0][0]).searchParams.get('r'),'github.com');assert.equal(calls[0][0].includes('repositorio'),false);assert.equal(calls[0][0].includes('nao-enviar'),false);
});
test('origem ausente, desconhecida ou domínio parecido fica sem atribuição',()=>{
  for(const referrer of ['', 'invalid','https://github.com.evil.invalid/repo','https://example.invalid/github.com','https://interno.example.invalid/'])assert.equal(sourceFromURL('https://colonnezi.github.io/clinicops-ai/',referrer),'direto');
});
