# ClinicOps AI

**[Abrir demonstração online](https://colonnezi.github.io/clinicops-ai/)** · [Código no GitHub](https://github.com/colonnezi/clinicops-ai)

Prova de conceito independente de operações administrativas, criada por Humberto Colonnezi Neto. Demonstra triagem, consulta a procedimentos, aprovação humana e estimativa de impacto. **Todos os dados são fictícios.** Não representa nem está associada a uma clínica real.

## Executar a demonstração

Na pasta do projeto:

```bash
npx --yes http-server docs -a 127.0.0.1 -p 8000 -c-1
```

Abra http://127.0.0.1:8000. Alternativa sem Node: `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`.

A interface usa HTML, CSS e JavaScript. O modo por palavras-chave não carrega bibliotecas remotas; a IA opcional baixa um modelo e seu runtime. Nenhum modo público exige backend, chave de API ou build. Os cinco exemplos iniciais são sintéticos. Os contadores refletem ações reais da sessão. Recarregar a página reinicia a fila e o registro. A exportação JSON contém o texto das solicitações inseridas: use apenas dados fictícios.

## O que explorar

1. **Visão geral:** distribuição da fila e contadores da sessão.
2. **Assistente:** pergunte “Como remarcar uma consulta?”. Você pode escolher palavras-chave ou IA no navegador. Os dois modos exibem trechos dos procedimentos e suas fontes; não geram texto livre. A busca por regras e a classificação da fila usam a mesma análise contextual.
3. **Solicitações:** classifique “Preciso de segunda via do boleto”, aprove ou rejeite. A decisão atualiza fila, indicadores e eventos. Não há envio externo.
4. **Impacto:** altere volume, tempos e custo/hora. O cenário inicial calcula 600 × (8 − 5) ÷ 60 = 30 horas/mês e R$ 1.050 de valor equivalente. São premissas hipotéticas, sem comprovação de economia real; custos tecnológicos não foram descontados.
5. **Governança:** inspecione o histórico e exporte a sessão em JSON.

## IA real no navegador — sem backend

No assistente, selecione **IA no navegador · experimental** e clique em **Carregar IA no navegador**. O download só começa depois desse clique. O modelo é `Xenova/multilingual-e5-small`, versão quantizada q8, revisão fixa `761b726dd34fb83930e26aab4e9ac3899aa1fa78`.

O modelo produz embeddings da pergunta e dos cinco procedimentos. A busca híbrida combina essa comparação com expressões, proximidade entre ação e objeto, negações e possíveis pedidos múltiplos. Também compara assuntos fora do escopo e apresenta o texto original da fonte selecionada. **É busca semântica com IA, não chat generativo.** Não há treinamento próprio, inferência remota, chamada ao computador do autor ou envio da pergunta a uma API. A classificação da fila continua por regras e a aprovação continua humana.

O runtime Transformers.js 3.8.1 é carregado de jsDelivr; modelo e tokenizer vêm de Hugging Face e seus servidores de arquivos. Esses provedores recebem IP e dados normais de conexão durante os downloads. A aplicação não envia perguntas a eles. O modelo pesa cerca de 118 MB; com runtime e tokenizer, reserve aproximadamente 160 MB de download inicial. O cache depende do navegador e pode ser removido por ele; não se promete funcionamento offline completo.

A execução usa CPU/WebAssembly em um Web Worker com uma thread. Não exige GPU, WebGPU nem headers de isolamento entre origens. Memória e compatibilidade ainda variam por aparelho. Há progresso por arquivo, cancelamento, descarregamento e erro explícito. O botão de descarregar encerra o worker; não apaga o cache. Ao lado do carregamento, **Apagar modelo baixado** encerra a IA e remove somente as entradas deste modelo no armazenamento Cache API usado pelo site, incluindo revisões anteriores. Preserva entradas de outros modelos e outros caches. Informa cache vazio ou falha, e só confirma a exclusão após verificar que não restam entradas correspondentes.

A limpeza não apaga histórico, cookies, cache HTTP geral nem os arquivos compartilhados do runtime. Outras abas usando o mesmo modelo podem recriar o cache; feche-as antes de limpar se necessário. Uma nova utilização exige clicar em carregar e pode aproveitar arquivos temporários gerenciados pelo próprio navegador. O botão fica indisponível durante download e consulta; cancele o download primeiro.

No ranking híbrido, termos fracos recebem bônus limitado (até 0,06). Uma relação explícita entre ação e objeto pode corrigir o ranking se o procedimento correspondente tiver similaridade de pelo menos 0,78. Nos demais casos, exige-se similaridade original mínima de 0,82 e margem híbrida mínima de 0,005. Negação de intenção, pedidos conflitantes ou assuntos externos identificados pedem revisão. Esses valores são heurísticas exploratórias, **não probabilidade de acerto nem avaliação independente**. Resultado ambíguo ou fraco pede revisão. Alguns termos clínicos são barrados por regras antes da inferência; isso não é um detector clínico completo. Confira sempre a fonte.

## Código legado do backend

A pasta `backend/` e o prompt de geração registram a experiência anterior com FastAPI/Ollama. **A interface atual não possui conexão com esse backend**, e não é necessário executá-lo. Os testes Python preservados avaliam essa experiência histórica; a evidência anterior registrou geração de etapas sem suporte na fonte. A execução pública atual usa somente a busca no navegador.

## Testes

```bash
npm test
.venv/bin/python -m unittest discover -s tests -p 'test_*.py' -v
```

Os testes Python do backend legado usam mocks na geração e não certificam a qualidade do modelo. O teste de IA no navegador executa o modelo real. Consulte [evidence/VALIDATION.md](evidence/VALIDATION.md) para os checks executados nesta reconstrução.

## Publicação no GitHub Pages

A demonstração está publicada em **https://colonnezi.github.io/clinicops-ai/**. O GitHub Pages usa a pasta `docs` da branch `main`, com caminhos relativos e `.nojekyll`. Atualizações enviadas para essa pasta são publicadas automaticamente. O backend Python permanece local.

Antes do primeiro envio foi realizada uma [revisão de dados sensíveis](evidence/PUBLICATION_REVIEW.md), incluindo arquivos, histórico e imagens. A revisão não oferece garantia absoluta de ausência de segredos; revise novos conteúdos antes de publicar.

## Arquitetura

```text
Navegador / docs
  ├── core.js: classificação, recuperação, cálculo e decisões puras
  ├── intent.js: expressões, proximidade entre ação e objeto e negações
  ├── hybrid.js: combinação entre evidência lexical e similaridade
  ├── app.js: estado efêmero, navegação, renderização e exportação
  └── IA opcional → Web Worker → Transformers.js / WASM
                               └── embeddings E5 → trecho do procedimento
```

`backend/knowledge.json` espelha os procedimentos do frontend; o teste detecta divergência. Alterações na base devem atualizar os dois arquivos. As regras favorecem revisão humana em empate, assunto desconhecido ou termos clínicos identificados. O registro de eventos é didático, mutável e efêmero; não é trilha de auditoria de produção.

## Próximas etapas possíveis

Avaliação com conjunto de perguntas rotuladas, testes de segurança do modelo, persistência com política de retenção, autenticação e autorização, integração real com sistemas e medição de tempos antes/depois. React e banco vetorial só devem ser introduzidos quando houver necessidade demonstrada. Não há alegação de conformidade regulatória ou ganho financeiro comprovado.

## Referências técnicas

- [Modelo ONNX](https://huggingface.co/Xenova/multilingual-e5-small)
- [Modelo original e instruções de uso](https://huggingface.co/intfloat/multilingual-e5-small)
- [Transformers.js](https://huggingface.co/docs/transformers.js)
- [Ollama: API (experimento anterior)](https://docs.ollama.com/api)
- [FastAPI: CORS](https://fastapi.tiangolo.com/tutorial/cors/)
- [GitHub Pages: fonte de publicação](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

### Verificação no navegador

```bash
npm ci
npx playwright install chromium
npm run test:browser
```

O script abre servidores temporários nas portas 18764 e 18765 e os encerra ao terminar. Para reproduzir as dependências Python exatas desta validação, use `pip install -r backend/requirements-lock.txt` dentro do ambiente virtual.

### Inferência real: resultado observado

No experimento anterior, uma chamada real ao Ollama local foi bem-sucedida com um modelo já instalado, mas a resposta acrescentou passos sem suporte no procedimento fornecido. A evidência foi preservada. Esse caminho não integra mais a interface pública.

### Teste com IA real no navegador

```bash
npm run test:model
```

Requer conexão para baixar o modelo. Abre um servidor estático temporário na porta 18766 e o encerra ao final. Testa perguntas sintéticas em português, abstenção, carregamento opcional, descarregamento e ausência de tráfego de consulta após a inicialização. Resultado em `evidence/browser-ai-results.json`; não representa benchmark geral.

### Busca por intenção e significado

O agrupamento de palavras é feito por heurísticas locais: “mudar” + “dia” + “atendimento” pesa mais que a menção isolada de “consulta”. A proximidade é avaliada dentro da mesma oração. “Mudar a senha antes da consulta” privilegia o objeto “senha”; “mudar a data do pagamento” leva ao financeiro. Sujeitos genéricos como “eu” não recebem bônus artificial. Expressões de negação de intenção (“não quero”) são distinguidas de dificuldade de execução (“não consigo”). Pedidos múltiplos podem exigir reformulação.

Não se alteraram os pesos nem a atenção do transformer; a camada de recuperação foi aprimorada. Não é um parser gramatical completo, nem há compreensão garantida de toda frase portuguesa. A implementação não exige novos pesos de modelo ou backend. Casos exploratórios em `tests/retrieval-cases.mjs`; resultados com o modelo real em `evidence/browser-ai-results.json`.

## Estatísticas de visitas

A integração usa o painel privado https://colonnezi.goatcounter.com/, com coleta agregada e opção de desativação para o visitante. Ela conta visitas e interações mesmo com o link normal, registra `github.com` quando essa origem é informada pelo navegador e mantém códigos de candidatura como opção. Não envia o conteúdo das perguntas ou solicitações. Não identifica recrutadores. Configuração, campos transmitidos, links por candidatura e exclusão dos próprios acessos estão em [docs/TELEMETRY.md](docs/TELEMETRY.md). Teste isolado: `npm run test:telemetry`; o teste usa um provedor simulado e não gera estatísticas reais.
