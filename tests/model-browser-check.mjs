import {retrievalCases} from './retrieval-cases.mjs';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn('python3',['-m','http.server','18766','--bind','127.0.0.1','--directory','docs'],{stdio:'ignore'});
let browser;
try{
  for(let i=0;i<50;i++){try{if((await fetch('http://127.0.0.1:18766')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:1000}});
  page.setDefaultTimeout(180000);
  await page.addInitScript(()=>{
    window.__modelResults=[];const Original=window.Worker;
    window.Worker=class extends Original{constructor(...args){super(...args);this.addEventListener('message',({data})=>{if(data.type==='result')window.__modelResults.push(data);});}};
  });
  const errors=[];const requests=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message);});
  page.on('console',msg=>{if(msg.type()==='error')console.log('CONSOLE',msg.text().slice(0,500));});
  page.on('requestfailed',r=>console.log('REQUEST FAILED',r.url(),r.failure()?.errorText));
  page.on('request',r=>requests.push({url:r.url(),method:r.method(),body:r.postData()}));
  await page.goto('http://127.0.0.1:18766/#assistant');
  await page.locator('[name=mode][value=browser]').check();
  assert.equal(requests.filter(r=>r.url.includes('huggingface.co')||r.url.includes('jsdelivr.net')).length,0);
  const before=Date.now();await page.locator('#load-model').click();
  console.log('Carregamento real iniciado');
  await page.waitForFunction(()=>/IA pronta|Não foi possível|não conseguiu|tempo limite/.test(document.getElementById('model-status').textContent),{timeout:180000});
  const loadStatus=await page.locator('#model-status').textContent();console.log('STATUS',loadStatus);
  assert.match(loadStatus,/IA pronta/);
  const loadMs=Date.now()-before;
  // Vetores e ranking são inspecionados pelo mesmo worker de produção.
  const cases=[
    ['Como remarcar uma consulta?','POP-01'],
    ['Como tratar uma guia sem autorização do convênio?','POP-02'],
    ['Como solicitar segunda via de boleto?','POP-03'],
    ['Quero mudar o dia do meu atendimento.','POP-01'],
    ['A operadora ainda não liberou a autorização da guia.','POP-02'],
    ['Preciso de outra cópia da cobrança para pagar.','POP-03'],
    ['Esqueci minha senha e não consigo acessar o sistema.','POP-04'],
    ['Meu usuário não entra no programa da clínica.','POP-04'],
    ['Quais são as regras de privacidade dos dados?','POP-05'],
    ['Como funciona a fusão nuclear no Sol?',null],
    ['Como preparar um bolo de chocolate?',null],
    ['Como conseguir desconto no estacionamento?',null],
  ];
  for(const entry of retrievalCases){if(!cases.some(([q])=>q===entry[0]))cases.push(entry);}
  const results=[];
  for(const [question,expected,allowAbstain=false] of cases){
    const start=Date.now();await page.locator('#question').fill(question);await page.locator('#ask-button').click();
    await page.locator('#ask-button').waitFor({state:'visible'});
    await page.waitForFunction(()=>!document.getElementById('ask-button').disabled);
    const text=await page.locator('#answer').textContent();const match=/POP-\d+/.exec(text)?.[0]??null;
    results.push({question,expected,allowAbstain,actual:match,ms:Date.now()-start,ranking:await page.evaluate(()=>window.__modelResults.at(-1)?.ranking),reason:await page.evaluate(()=>window.__modelResults.at(-1)?.reason),text});console.log('CONSULTA',question,'=>',match??'revisão humana');
  }
  const afterLoad=requests.length;
  await page.locator('#question').fill('Como remarcar uma consulta?');await page.locator('#ask-button').click();await page.waitForFunction(()=>!document.getElementById('ask-button').disabled);
  assert.equal(requests.length,afterLoad,'A consulta após carregar não deve fazer requisição de rede');
  assert.ok(requests.every(r=>r.method==='GET'&&!r.body),'A inferência não deve enviar POST ou corpo de perguntas');
  await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});await page.screenshot({path:'evidence/browser-ai.png',fullPage:true});
  const cacheBefore=await page.evaluate(async()=>{
    const c=await caches.open('transformers-cache');
    const modelKeys=(await c.keys()).filter(r=>r.url.startsWith('https://huggingface.co/Xenova/multilingual-e5-small/resolve/')).map(r=>r.url);
    await c.put('https://example.com/other-model',new Response('preserve'));
    await (await caches.open('clinicops-test-unrelated')).put('/unrelated',new Response('preserve'));
    return modelKeys;
  });
  assert.ok(cacheBefore.some(url=>url.includes('.onnx')),'Os pesos reais precisam estar no cache antes da limpeza');
  const requestsBeforeDelete=requests.length;
  await page.locator('#delete-model').click();await page.waitForFunction(()=>!document.getElementById('delete-model').disabled);
  assert.match(await page.locator('#model-status').textContent(),/Modelo removido/);
  const cacheAfter=await page.evaluate(async()=>{
    const c=await caches.open('transformers-cache');return{
      modelKeys:(await c.keys()).filter(r=>r.url.startsWith('https://huggingface.co/Xenova/multilingual-e5-small/resolve/')).map(r=>r.url),
      unrelatedModel:await (await c.match('https://example.com/other-model')).text(),
      unrelatedCache:await (await (await caches.open('clinicops-test-unrelated')).match('/unrelated')).text(),
    };
  });
  assert.deepEqual(cacheAfter.modelKeys,[]);assert.equal(cacheAfter.unrelatedModel,'preserve');assert.equal(cacheAfter.unrelatedCache,'preserve');
  assert.equal(await page.locator('#load-model').isEnabled(),true);assert.equal(await page.locator('#stop-model').isHidden(),true);
  assert.equal(requests.length,requestsBeforeDelete,'Apagar não deve iniciar download');
  await page.locator('#ask-button').click();await page.waitForFunction(()=>!document.getElementById('ask-button').disabled);
  assert.match(await page.locator('#answer').textContent(),/Carregar IA no navegador/);
  const beforeReload=requests.length;await page.locator('#load-model').click();
  await page.waitForFunction(()=>/IA pronta|Não foi possível|não conseguiu|tempo limite/.test(document.getElementById('model-status').textContent));
  assert.match(await page.locator('#model-status').textContent(),/IA pronta/);
  assert.ok(requests.slice(beforeReload).some(r=>r.url.includes('/onnx/')&&r.url.includes('.onnx')),'Recarregar precisa solicitar novamente os pesos após exclusão');
  await page.locator('#stop-model').click();assert.match(await page.locator('#model-status').textContent(),/descarregada/);
  const cacheDeletion={beforeCount:cacheBefore.length,afterCount:cacheAfter.modelKeys.length,unrelatedDataPreserved:true,noAutomaticDownload:true,reloadSucceeded:true};
  await writeFile('evidence/browser-ai-results.json',JSON.stringify({model:'Xenova/multilingual-e5-small',runtime:'Transformers.js 3.8.1 / WASM / q8',loadMs,results,cacheDeletion,noNetworkAfterLoad:true,requestHosts:[...new Set(requests.map(r=>new URL(r.url).host))],errors},null,2)+'\n');
  assert.deepEqual(errors,[]);for(const r of results){if(r.allowAbstain && r.actual===null)continue;assert.equal(r.actual,r.expected,`Caso: ${r.question}`);}
}finally{await browser?.close();server.kill();await once(server,'exit');}
