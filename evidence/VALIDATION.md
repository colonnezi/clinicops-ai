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

## Atualização: busca híbrida por intenção

A consulta por regras e a triagem da fila passaram a usar expressões e relações próximas entre ação e objeto na mesma oração, com tratamento limitado de negação de intenção, questões externas e múltiplos pedidos. O modo com IA combina essa evidência com os vetores do mesmo E5 pequeno. Não há alteração de pesos do transformer, parser sintático completo ou novo modelo.

`npm test`: 59 testes aprovados. Incluem 34 frases de aceitação, contexto de ação/objeto, variação do sujeito, repetição, separação por oração, negação, ambiguidade, correspondência semântica mínima e consistência da fila.

`npm run test:browser`: 13 verificações aprovadas. `npm run test:model`: 41 perguntas com modelo real tiveram o resultado esperado, incluindo encaminhamento e recusa. As três perguntas administrativas antes recusadas agora selecionam POP-01, POP-02 e POP-04. A busca ainda pede esclarecimento para múltiplas intenções e não oferece procedimentos para bolo, turismo ou astronomia. A checagem de ausência de envio das perguntas pela rede e o teste de exclusão/recarregamento do modelo continuam na suíte.

Esse é um conjunto exploratório construído durante o desenvolvimento, não um benchmark independente nem alegação de acurácia geral. O código emprega limiares e regras explícitos; outras negações, gírias, erros de digitação, referências distantes ou frases complexas podem falhar. Comparações de similaridade são sinais de recuperação, não probabilidades.

## Preparação de telemetria — ainda desativada

A integração foi preparada com campos fixos e campanha permitida (`c01` a `c20`), sem encaminhar conteúdo do usuário, URL completa ou referrer. A configuração está desativada e sem código de conta, aguardando cadastro e verificação do proprietário. Não foi feita validação de dados recebidos por um painel real e não se alega coleta ativa.

`npm test`: 67 testes aprovados. Oito novos testes cobrem sanitização, eventos permitidos e deduplicação, ambiente de produção, conta desligada, DNT/GPC, opt-out persistente e falhas de envio/armazenamento. `node tests/telemetry-browser-check.mjs`: validação em navegador com páginas locais sob origem de produção simulada, conta fictícia e destino de contagem interceptado. Verificou visita, interação por campanha, ausência de texto privado/referrer/cookies e opt-out após recarregar. Nenhum dado foi enviado ao GoatCounter pelos testes. A suíte de interface existente também passou com a coleta desativada.

## Ativação no painel do proprietário

Foi conferida na conta autenticada a propriedade do código público `colonnezi`, em `colonnezi.goatcounter.com`. O painel está restrito a usuários autenticados. A coleta individual de pageviews estava desligada; foram desligados os detalhamentos de User-Agent/sistema, tamanho de tela, país e região. Idioma já estava desligado. Sessões e referências permanecem habilitadas para contagem agregada e códigos de candidatura. O serviço ainda exibia uma solicitação de confirmação do e-mail do proprietário no momento da configuração.

A configuração do site foi ativada para esse código. O parâmetro reservado `origem=teste` identifica a validação da integração; acessos com esse código não devem ser interpretados como visitas de recrutadores. Os 67 testes de lógica, o teste de telemetria com destino interceptado e as 13 verificações da interface passaram antes da publicação. O recebimento no painel real será verificado após o deploy; esta anotação, por si só, não confirma recebimento.

### Recebimento confirmado no painel real

Após o deploy, uma visita de validação pelo navegador integrado em `?origem=teste` e a abertura do assistente apareceram no dashboard autenticado. Foram observados `/clinicops-ai` e `clinicops-assistente-aberto`, com referência `teste` em Top referrers. O total de dois registros inclui um evento e não equivale a duas pessoas. Evidência descritiva sem dados privados em `telemetry-validation.json`; não se salvou captura do painel autenticado que pudesse conter informações da conta.

O painel permaneceu privado. O aviso de confirmação de e-mail observado no início não foi exibido na conferência final. A visita confirmou funcionamento da coleta, mas não comprova visitas futuras de contratantes, identidade ou ausência de bloqueio em outros navegadores.

## Origem do GitHub sem links especiais

O fallback da atribuição agora reconhece `document.referrer` em HTTPS no hostname exato `github.com` e envia somente o rótulo fixo `github.com`. Referências de outros domínios, vazias ou inválidas são agrupadas como `direto`, sem transmitir URLs completas. Códigos permitidos continuam opcionais e têm precedência quando presentes.

69 testes de lógica passaram. O teste de telemetria em navegador com destino interceptado navegou para o endereço normal, sem código, com referência simulada do GitHub contendo caminho e parâmetro privado fictício. A requisição continha apenas `r=github.com`, sem caminho, parâmetro privado, cabeçalho Referer ou cookies. Também preservou os testes de campanhas opcionais e opt-out. Nenhuma visita desse teste foi enviada ao provedor real. Isso verifica a lógica de atribuição; não garante que todo clique no GitHub forneça referrer.
