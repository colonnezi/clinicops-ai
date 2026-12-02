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
