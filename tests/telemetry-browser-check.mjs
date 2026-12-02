import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const base='https://colonnezi.github.io/clinicops-ai/';
const browser=await chromium.launch({headless:true});
const requests=[];
try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  await page.route(base+'**',async route=>{
    const path=new URL(route.request().url()).pathname.slice('/clinicops-ai/'.length)||'index.html';
    assert.match(path,/^[a-zA-Z0-9_./-]+$/);assert.equal(path.includes('..'),false);
    if(path==='assets/telemetry-config.js')return route.fulfill({contentType:'application/javascript',body:"export const telemetryConfig={enabled:true,siteCode:'clinicops-test'};"});
    const type=path.endsWith('.js')?'application/javascript':path.endsWith('.css')?'text/css':path.endsWith('.svg')?'image/svg+xml':'text/html';
    await route.fulfill({contentType:type,body:await readFile('docs/'+path)});
  });
  await page.route('https://clinicops-test.goatcounter.com/**',async route=>{requests.push({url:route.request().url(),headers:route.request().headers()});await route.fulfill({status:200,body:''});});
  const settle=async count=>{for(let i=0;i<100&&requests.length<count;i++)await new Promise(r=>setTimeout(r,10));assert.equal(requests.length,count);};
  await page.goto(base+'?origem=c03&privado=nao-enviar');await settle(1);
  await page.locator('[data-page=assistant]').click();await settle(2);
  await page.locator('#question').fill('PERGUNTA PRIVADA que não deve sair do navegador');
  await page.locator('#ask-button').click();await page.locator('#answer').waitFor();
  assert.equal(requests.length,2);
  assert.ok(requests.every(r=>new URL(r.url).searchParams.get('r')==='c03'));
  assert.ok(requests.every(r=>!r.url.includes('privad')&&!r.url.includes('PERGUNTA')&&!r.headers.referer&&!r.headers.cookie));
  await page.locator('.analytics-notice summary').click();await page.locator('#telemetry-toggle').uncheck();
  await page.reload();await page.locator('[data-page=assistant]').click();await new Promise(r=>setTimeout(r,100));assert.equal(requests.length,2);
  // Uma nova aba/contexto com o link de exclusão também não deve contar visita.
  await page.goto(base+'?telemetria=off');await new Promise(r=>setTimeout(r,100));assert.equal(requests.length,2);
  // Outra sessão, sem código de candidatura, navegando a partir do GitHub.
  await page.evaluate(()=>localStorage.removeItem('clinicops.analytics.optout'));
  await page.goto(base,{referer:'https://github.com/colonnezi/portfolio?privado=nao-enviar'});await settle(3);
  const githubVisit=requests[2];assert.equal(new URL(githubVisit.url).searchParams.get('r'),'github.com');assert.equal(githubVisit.url.includes('portfolio'),false);assert.equal(githubVisit.url.includes('nao-enviar'),false);assert.equal(githubVisit.headers.referer,undefined);
  console.log('PASS: acesso normal vindo do GitHub sem código; somente domínio fixo; campanha opcional; conteúdo privado ausente; opt-out respeitado; sem envio real ao provedor.');
}finally{await browser.close();}
