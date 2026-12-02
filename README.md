# ClinicOps AI

**[Abrir demonstração online](https://colonnezi.github.io/clinicops-ai/)** · [Código no GitHub](https://github.com/colonnezi/clinicops-ai)

Prova de conceito independente de operações administrativas, criada por Humberto Colonnezi Neto. Demonstra triagem, consulta a procedimentos, aprovação humana e estimativa de impacto. **Todos os dados são fictícios.** Não representa nem está associada a uma clínica real.

## Executar a demonstração

Na pasta do projeto:

```bash
npx --yes http-server docs -a 127.0.0.1 -p 8000 -c-1
```

Abra http://127.0.0.1:8000. Alternativa sem Node: `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`.

A interface usa HTML, CSS e JavaScript sem bibliotecas ou serviços remotos. Não precisa de backend, chave de API ou build. Os cinco exemplos iniciais são sintéticos. Os contadores refletem ações reais da sessão. Recarregar a página reinicia a fila e o registro. A exportação JSON contém o texto das solicitações inseridas: use apenas dados fictícios.

## O que explorar

1. **Visão geral:** distribuição da fila e contadores da sessão.
2. **Assistente:** pergunte “Como remarcar uma consulta?”. A demo recupera trechos dos procedimentos e exibe suas fontes; não há IA generativa nesse modo.
3. **Solicitações:** classifique “Preciso de segunda via do boleto”, aprove ou rejeite. A decisão atualiza fila, indicadores e eventos. Não há envio externo.
4. **Impacto:** altere volume, tempos e custo/hora. O cenário inicial calcula 600 × (8 − 5) ÷ 60 = 30 horas/mês e R$ 1.050 de valor equivalente. São premissas hipotéticas, sem comprovação de economia real; custos tecnológicos não foram descontados.
5. **Governança:** inspecione o histórico e exporte a sessão em JSON.

## Backend local opcional / Ollama

Implementação experimental com FastAPI. Recupera documentos por palavras-chave e usa seu conteúdo como contexto para geração local. **Não há embeddings, busca vetorial, autenticação ou banco de dados.** Os procedimentos são fictícios. O filtro de termos e o prompt não garantem bloqueio de todo conteúdo clínico ou prompt injection. Não use em produção nem insira dados pessoais.

```bash
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
ollama list
# Escolha o nome EXATO de um modelo que já esteja instalado:
OLLAMA_MODEL='NOME_DO_MODELO_INSTALADO' .venv/bin/uvicorn backend.main:app --host 127.0.0.1 --port 8001
```

O Ollama precisa estar rodando em `127.0.0.1:11434`. Não há download automático de modelo. A interface em localhost:8000 pode selecionar “Local · Ollama pelo backend”. Falhas são exibidas explicitamente; nenhuma resposta demo substitui silenciosamente uma falha do modelo. Questões sem fonte e itens fora do escopo retornam orientação de escopo, sem inferência. Fontes recuperadas indicam contexto fornecido, não prova de fidelidade da resposta gerada.

`GET /api/health` informa se um nome de modelo foi configurado; **não confirma disponibilidade do Ollama**. `POST /api/chat` recebe `{"question":"Como remarcar uma consulta?"}`. CORS permite somente localhost e 127.0.0.1 na porta 8000. A API não deve ser exposta em rede. A demo pública não se conecta ao backend local.

## Testes

```bash
npm test
.venv/bin/python -m unittest discover -s tests -p 'test_*.py' -v
```

Testes do caminho de geração usam mocks: não certificam inferência real nem qualidade de um modelo. Consulte [evidence/VALIDATION.md](evidence/VALIDATION.md) para os checks executados nesta reconstrução.

## Publicação no GitHub Pages

A demonstração está publicada em **https://colonnezi.github.io/clinicops-ai/**. O GitHub Pages usa a pasta `docs` da branch `main`, com caminhos relativos e `.nojekyll`. Atualizações enviadas para essa pasta são publicadas automaticamente. O backend Python permanece local.

Antes do primeiro envio foi realizada uma [revisão de dados sensíveis](evidence/PUBLICATION_REVIEW.md), incluindo arquivos, histórico e imagens. A revisão não oferece garantia absoluta de ausência de segredos; revise novos conteúdos antes de publicar.

## Arquitetura

```text
Navegador / docs
  ├── core.js: classificação, recuperação, cálculo e decisões puras
  ├── app.js: estado efêmero, navegação, renderização e exportação
  └── modo local opcional → FastAPI → busca lexical → Ollama
                                              └── prompt versionado
```

`backend/knowledge.json` espelha os procedimentos do frontend; o teste detecta divergência. Alterações na base devem atualizar os dois arquivos. As regras favorecem revisão humana em empate, assunto desconhecido ou termos clínicos identificados. O registro de eventos é didático, mutável e efêmero; não é trilha de auditoria de produção.

## Próximas etapas possíveis

Avaliação com conjunto de perguntas rotuladas, testes de segurança do modelo, persistência com política de retenção, autenticação e autorização, integração real com sistemas e medição de tempos antes/depois. React e banco vetorial só devem ser introduzidos quando houver necessidade demonstrada. Não há alegação de conformidade regulatória ou ganho financeiro comprovado.

## Referências técnicas

- [Ollama: API](https://docs.ollama.com/api)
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

Uma chamada real ao Ollama local foi bem-sucedida com um modelo já instalado, mas a resposta acrescentou passos sem suporte no procedimento fornecido. A evidência foi preservada. Este modo exige revisão humana de conteúdo e não está validado para uso operacional.
