# Validação da reconstrução — 02/12/2026

## Lógica da demonstração

`npm test`: **10 testes aprovados**. Classificação de quatro áreas; empate e assunto desconhecido; conteúdo clínico identificado; recuperação de fontes; paridade da base com o backend; cálculo e entradas inválidas; aprovação sem mutação; bloqueio de decisões repetidas.

## Backend

`.venv/bin/python -m unittest discover -s tests -p 'test_*.py' -v`: **8 testes aprovados**. Saúde sem alegar conexão, perguntas sem fonte, guardrail clínico, ausência de modelo, geração com mock, erro de conexão, validação e CORS.

A biblioteca Starlette emitiu aviso de descontinuação da integração de testes com httpx. A suíte passou; essa dependência de testes poderá exigir atualização futura. Versões resolvidas estão em `backend/requirements-lock.txt`.

## Navegador

`npm run test:browser`: teste em Chromium headless, com relatórios em `browser-results.json`. Verifica indicadores, consulta com fonte, assunto desconhecido, falha explícita no modo local, aprovação/rejeição, entrada HTML renderizada como texto, cálculo, exportação JSON, navegação mobile sem overflow global e carregamento por subpasta. Screenshots: `desktop.png` (1440 px) e `mobile.png` (390 px), inspecionados visualmente.

Os servidores temporários do teste são encerrados ao final. A tabela mantém rolagem horizontal própria em telas pequenas. Não houve publicação no GitHub. Não houve teste em Safari/Firefox nem auditoria completa de acessibilidade.

## Integração real com Ollama

Foi encontrado um serviço Ollama já instalado. Uma pergunta sintética foi enviada à API do backend via TestClient, com `OLLAMA_MODEL=qwen2.5-coder:3b`, modelo já disponível no computador. A chamada retornou HTTP 200 e `mode=ollama`. Resultado integral em `ollama-integration.json`.

**Limitação observada:** o modelo acrescentou passos de interface (nomes de botões e telas) que não existiam no documento recuperado e não citou o ID na resposta. Isso valida a conexão, não a fidelidade da geração. A interface exibe aviso de revisão das respostas locais. Os documentos recuperados não comprovam que toda afirmação do modelo esteja sustentada. O modo demo recupera texto sem geração e permanece o modo padrão.

O teste usa a busca lexical como contexto; não é um sistema de embeddings. Os guardrails são simples e incompletos. Não há autenticação, persistência ou autorização para operar sistemas reais. Não se alega segurança de produção nem conformidade regulatória.

## Atualização: IA no navegador — 02/12/2026

A interface passou a usar busca semântica opcional com `Xenova/multilingual-e5-small` q8, em Web Worker com CPU/WASM. Não há mais opção de conexão a backend na interface pública. O código Python permanece como experimento histórico.

O teste com modelo real (`npm run test:model`) carregou os arquivos e consultou 12 perguntas sintéticas em português. Foram selecionadas as fontes esperadas em 6 consultas; 2 perguntas válidas foram recusadas por correspondência insuficiente; 4 consultas ambíguas ou fora do escopo foram recusadas. Nenhuma fonte incorreta foi apresentada nessa amostra. O teste admite explicitamente a abstenção nos dois casos difíceis; isso não equivale a 100% de acerto. Os limiares foram ajustados usando esses exemplos, portanto a amostra é exploratória e não uma avaliação independente.

O teste também confirmou: nenhuma requisição externa antes do clique de carregar; consultas sem novas requisições após inicialização; requisições de download somente GET, sem corpo de perguntas; descarregamento do worker. O primeiro carregamento no ambiente de teste ficou em aproximadamente 10 segundos. Esse tempo não deve ser generalizado para outros aparelhos ou conexões.

Resultados completos e rankings em `browser-ai-results.json`, incluindo as recusas. Captura da interface em `browser-ai.png`. A similaridade não é probabilidade de correção. Exemplos de assuntos externos são usados como referências negativas no mesmo modelo; isso não constitui detecção completa de assunto desconhecido.

A suíte de lógica foi ampliada para 15 testes, incluindo ranqueamento, abstenção e vetores inválidos. A suíte de interface foi ampliada para 12 verificações, incluindo erro de download, tentativa sem modelo e cancelamento. A alternativa por palavras-chave continua disponível. Somente Chromium foi validado com modelo real; não há garantia para todo navegador ou celular.

## Atualização: apagar modelo baixado

O botão foi adicionado junto ao carregamento. A busca e os limiares de seleção não foram alterados nesta atualização. A exclusão encerra o worker e remove apenas entradas HTTPS de `huggingface.co/Xenova/multilingual-e5-small/resolve/` no cache `transformers-cache`, em qualquer revisão. Não apaga o cache compartilhado inteiro nem entradas de outros modelos.

`npm test`: 19 testes aprovados. Quatro novos testes cobrem seleção exata de URL, preservação de outros arquivos, ausência do cache, exclusão incompleta e armazenamento bloqueado.

`npm run test:browser`: 13 verificações aprovadas, incluindo cache vazio, falha sem mensagem falsa de sucesso e bloqueio da limpeza durante download.

`npm run test:model`: modelo real carregado no Chromium; quatro arquivos deste modelo estavam no Cache API antes da limpeza e zero depois. Foram preservados um registro de outro modelo no mesmo cache e um cache separado. Nenhum download foi iniciado pela exclusão; uma consulta posterior exigiu carregar novamente. O recarregamento real solicitou os pesos e terminou com sucesso. Resultado em `browser-ai-results.json`, campo `cacheDeletion`.

O teste não afirma apagamento de cache HTTP global ou exclusão segura do disco. Esses arquivos temporários são controlados pelo navegador. Em outras abas, uma nova utilização pode voltar a salvar o modelo.
