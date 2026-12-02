import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {once} from 'node:events';
const port=18764;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','--directory','docs'],{stdio:'ignore'});
let browser;
const checks=[];
async function check(name,fn){await fn();checks.push(name);console.log('PASS',name);}
try{
  for(let i=0;i<50;i++){try{const r=await fetch(`http://127.0.0.1:${port}`);if(r.ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,100));}
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1050}});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.goto(`http://127.0.0.1:${port}`);
  await page.waitForSelector('#area-bars .area-row');
  await mkdir('evidence',{recursive:true});
  await check('desktop: indicadores iniciais e screenshot',async()=>{
    assert.equal(await page.locator('#metric-total').textContent(),'5');
    await page.screenshot({path:'evidence/desktop.png',fullPage:true});
  });
  await check('assistente: consulta e fonte POP-01',async()=>{
    await page.locator('[data-page=assistant]').click();
    await page.locator('[data-question]').first().click();
    await page.locator('#ask-button').click();
    await page.locator('#answer .source').waitFor();
    assert.match(await page.locator('#answer').textContent(),/POP-01/);
  });
  await check('assistente: assunto sem fonte não inventa orientação',async()=>{
    await page.locator('#question').fill('astronomia e galáxias');await page.locator('#ask-button').click();
    assert.match(await page.locator('#answer').textContent(),/Não encontrei/);
  });
  await check('IA no navegador: exige carregamento explícito, sem fallback silencioso',async()=>{
    await page.locator('[name=mode][value=browser]').check();
    await page.locator('#question').fill('remarcar consulta');await page.locator('#ask-button').click();
    await page.getByRole('heading',{name:'Não foi possível concluir'}).waitFor();
    assert.match(await page.locator('#answer').textContent(),/Carregar IA no navegador/);
  });
  await check('IA no navegador: falha de download permite nova tentativa',async()=>{
    await page.route('https://cdn.jsdelivr.net/**',route=>route.abort());
    await page.locator('#load-model').click();
    await page.waitForFunction(()=>!document.getElementById('load-model').disabled);
    assert.match(await page.locator('#model-status').textContent(),/Não foi possível|não conseguiu/);
    await page.unroute('https://cdn.jsdelivr.net/**');
  });
  await check('IA no navegador: cancelamento interrompe carregamento',async()=>{
    await page.route('https://cdn.jsdelivr.net/**',route=>route.fulfill({contentType:'application/javascript',body:'await new Promise(()=>{});'}));
    await page.locator('#load-model').click();assert.equal(await page.locator('#delete-model').isDisabled(),true);await page.locator('#stop-model').click();
    await page.waitForFunction(()=>!document.getElementById('load-model').disabled);
    assert.match(await page.locator('#model-status').textContent(),/interrompida|descarregada/);
    await page.unroute('https://cdn.jsdelivr.net/**');
    await page.locator('[name=mode][value=demo]').check();
  });
  await check('limpeza do modelo: ausência de arquivos e falha de armazenamento',async()=>{
    await page.locator('[name=mode][value=browser]').check();
    await page.locator('#delete-model').click();await page.waitForFunction(()=>!document.getElementById('delete-model').disabled);
    assert.match(await page.locator('#model-status').textContent(),/Nenhum arquivo/);
    await page.evaluate(()=>{window.__cacheKeys=caches.keys;caches.keys=async()=>{throw new Error('acesso bloqueado no teste');};});
    await page.locator('#delete-model').click();await page.waitForFunction(()=>!document.getElementById('delete-model').disabled);
    assert.match(await page.locator('#model-status').textContent(),/Não foi possível apagar/);
    await page.evaluate(()=>{caches.keys=window.__cacheKeys;delete window.__cacheKeys;});
    await page.locator('[name=mode][value=demo]').check();
  });
  await check('fila: aprovação, rejeição e atualização dos contadores',async()=>{
    await page.locator('[data-page=queue]').click();await page.getByRole('button',{name:'Aprovar REQ-1041',exact:true}).click();
    await page.getByRole('button',{name:'Rejeitar REQ-1042',exact:true}).click();
    assert.equal(await page.locator('#metric-approved').textContent(),'1');
    assert.equal(await page.locator('#metric-pending').textContent(),'3');
  });
  await check('fila: entrada HTML permanece texto e exige aprovação',async()=>{
    await page.locator('#request-text').fill('<img src=x onerror="window.injected=true"> boleto');await page.locator('#request-form button').click();
    assert.equal(await page.evaluate(()=>window.injected),undefined);assert.equal(await page.locator('#request-list img').count(),0);
    assert.equal(await page.locator('#metric-total').textContent(),'6');
    await page.locator('#status-filter').selectOption('Aprovada');assert.equal(await page.locator('#request-list tr').count(),1);
  });
  await check('simulador: alteração de premissa recalcula resultado',async()=>{
    await page.locator('[data-page=impact]').click();await page.locator('#volume').fill('1200');await page.locator('#impact-form button').click();
    assert.equal(await page.locator('#impact-hours').textContent(),'60 h');assert.match(await page.locator('#impact-value').textContent(),/2\.100,00/);
    await page.locator('#assisted').fill('10');await page.locator('#impact-form button').click();assert.equal(await page.locator('#impact-hours').textContent(),'0 h');
  });
  await check('governança: exportação JSON com eventos e dados sintéticos',async()=>{
    await page.locator('[data-page=governance]').click();const pending=page.waitForEvent('download');await page.locator('#export-audit').click();const download=await pending;
    const payload=JSON.parse(await readFile(await download.path(),'utf8'));assert.equal(payload.synthetic,true);assert.equal(payload.items.length,6);assert.ok(payload.events.length>=6);
  });
  await check('celular: navegação, conteúdo e ausência de overflow global',async()=>{
    await page.setViewportSize({width:390,height:844});await page.goto(`http://127.0.0.1:${port}`);await page.waitForSelector('#area-bars .area-row');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));await page.screenshot({path:'evidence/mobile.png',fullPage:true});
    for(const name of ['assistant','queue','impact','governance']){await page.locator(`[data-page=${name}]`).click();await page.locator(`#${name}`).waitFor({state:'visible'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));}
  });
  await check('caminho relativo: funciona em subpasta como no Pages',async()=>{
    // Serve a raiz do projeto em uma segunda porta para simular /repositorio/docs/.
    const nested=spawn('python3',['-m','http.server','18765','--bind','127.0.0.1'],{stdio:'ignore'});
    try{for(let i=0;i<50;i++){try{if((await fetch('http://127.0.0.1:18765')).ok)break;}catch{}await new Promise(resolve=>setTimeout(resolve,100));}
      await page.goto('http://127.0.0.1:18765/docs/');await page.waitForSelector('#area-bars .area-row');assert.equal(await page.locator('#metric-total').textContent(),'5');
    }finally{nested.kill();await once(nested,'exit');}
  });
  assert.deepEqual(errors,[]);
  await writeFile('evidence/browser-results.json',JSON.stringify({checks,errors},null,2)+'\n');
}finally{
  await browser?.close();server.kill();await once(server,'exit');
}
