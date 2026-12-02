# Revisão pré-publicação — 02/12/2026

## Escopo

Foram examinados os 24 arquivos originalmente versionados, os 24 blobs alcançáveis do histórico inicial, os metadados do commit, os relatórios de teste, as fontes de dados sintéticos, os manifests de dependências e as duas capturas de tela. Não havia arquivos extras não ignorados. Este relatório e as exclusões adicionais foram revisados antes do envio.

## Resultado

A busca por padrões de chaves privadas, tokens GitHub, credenciais de nuvem, chaves de API, JWT, URLs com senha, atribuições de credenciais, CPF, e-mails e caminhos de diretórios pessoais não encontrou ocorrências nos arquivos do projeto. A leitura do conteúdo confirmou cenários fictícios. As imagens mostram apenas a interface da demonstração e contêm somente chunks PNG de imagem, sem EXIF ou metadados textuais.

O histórico inicial continha uma identidade automática do computador no autor do commit. Ela foi substituída antes da publicação pelo nome público do autor e pelo endereço noreply da conta GitHub. O commit antigo não será enviado.

A demonstração mantém o nome profissional do autor de forma intencional. As URLs apontam para documentação pública, registro oficial de pacotes, exemplos ou loopback. A evidência do Ollama contém somente pergunta, fonte e resposta sintéticas e o nome de um modelo utilizado.

## Exclusões do envio

`.venv`, `node_modules`, caches Python, arquivos de ambiente, chaves, bancos locais e logs são ignorados. Apenas os arquivos explicitamente versionados serão enviados; a pasta `.git` local não é um arquivo do site. Nenhuma credencial local será incluída. O Pages publicará somente a pasta `docs`.

## Limites

Revisão de conteúdo e busca por padrões não constituem garantia absoluta de ausência de segredo. Esta verificação não é auditoria de segurança de produção nem análise de vulnerabilidades de dependências. A publicação preserva as limitações funcionais já documentadas em `VALIDATION.md`.

## Atualização de IA no navegador

Os novos módulos, testes, documentos e relatórios da busca semântica foram revisados antes da atualização pública. Não incluem credenciais nem dados de pacientes. A evidência de inferência contém somente perguntas fictícias, rankings e resultados. As capturas mostram apenas a aplicação. Runtime e pesos serão baixados pelo visitante após ação explícita; o texto da pergunta não compõe requisições de download. Não existe chamada a loopback ou a API de inferência nos novos módulos públicos. Dependências de desenvolvimento, ambiente Python e cache do modelo permanecem fora do envio.

## Atualização do botão de exclusão

Foram revisados o novo módulo de limpeza, os testes e a documentação. A operação usa apenas o armazenamento do próprio navegador: não envia dados, não usa credenciais e não solicita exclusão global do domínio. As URLs de teste são públicas ou fictícias; nenhum dado pessoal foi acrescentado. As imagens continuam mostrando somente a interface.

## Atualização da recuperação por intenção

Novos módulos de intenção e ranking, frases sintéticas de teste e resultados foram revisados. O modelo e os provedores de download permanecem os mesmos. A nova análise é inteiramente local; não introduz chamadas de rede, credenciais ou dados de pacientes. As capturas continuam limitadas à interface do protótipo.

## Preparação de estatísticas

Foram revisados os módulos de telemetria, testes e aviso de privacidade. A configuração permanece desativada e sem código de conta até a verificação do proprietário. Não há credenciais nem chave de API. Campos enviados são constantes e códigos genéricos de origem permitidos; os testes verificaram ausência de texto privado, URL completa, referrer e cookies. Não houve envio ao provedor real durante os testes. A ativação futura muda o fluxo de dados técnicos para GoatCounter e deve ser conferida no painel privado antes de considerar a tarefa concluída.

## Configuração do painel do proprietário

O código público `colonnezi` foi verificado em sessão autenticada e definido como destino da integração. Nenhum e-mail, senha, link de confirmação ou credencial da conta foi copiado para o projeto. A privacidade do painel foi conferida e a coleta foi reduzida às estatísticas agregadas necessárias. As capturas versionadas continuam mostrando somente a aplicação de demonstração.

## Origem agregada do GitHub

A leitura da referência fica no navegador. O único novo valor possível enviado é a constante pública `github.com`. Caminhos de repositórios, nomes de usuários, parâmetros, referências de outros serviços e o conteúdo da navegação não são enviados. As URLs privadas do teste são fictícias e o provedor foi interceptado, sem transmissão real.
