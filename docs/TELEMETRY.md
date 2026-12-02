# Estatísticas de uso do ClinicOps AI

## Estado da integração

A integração está configurada para **https://colonnezi.goatcounter.com/**, no código público `colonnezi`. A propriedade foi conferida na conta autenticada. O painel está privado, a coleta individual de pageviews está desligada e foram desativados os detalhamentos de navegador/sistema, tela, país, região e idioma. Sessões agregadas e referências/códigos de origem permanecem habilitados.

O provedor pode solicitar confirmação de e-mail ao proprietário; conclua essa etapa pela mensagem enviada pelo próprio GoatCounter. Não publique credenciais nem links de confirmação.

## Configuração

1. Criar a conta em https://www.goatcounter.com/signup e concluir as verificações solicitadas pelo serviço. O código escolhido para este projeto é `colonnezi`.
2. Confirmar o código público do painel na conta autenticada. Ele não é senha nem token de administração. Não colocar e-mail, senha ou chave de API no repositório.
3. Verificar as configurações do painel: manter estatísticas privadas e desativar a coleta de pageviews individuais se ela estiver habilitada.
4. Em `assets/telemetry-config.js`, definir `siteCode` e `enabled:true`. Publicar após revisão e validar uma visita manual. Testes automatizados são marcados como bots.

## O que será contado

- Visita à página.
- Abertura do assistente.
- Modelo carregado com sucesso.
- Solicitação fictícia classificada.

Cada evento é contado no máximo uma vez por carregamento da página. São indicadores de uso da demo, não total de consultas, total de operações ou prova de que uma pessoa específica acessou. O painel GoatCounter faz seus próprios cálculos de visitas e sessões.

O código usa o endpoint público de contagem documentado pelo GoatCounter. A requisição contém somente caminho/título fixos, origem predefinida, tipo do evento e um valor aleatório para evitar cache. Não carrega um script remoto de analytics. Não envia perguntas, respostas, solicitações, URL completa, hash, endereço completo de referência, dimensões de tela ou cookies de autenticação. O provedor ainda recebe IP, User-Agent e outros dados técnicos normais do transporte, que processa conforme sua política; isso não equivale a ausência absoluta de dados pessoais.

## Acessos normais, sem códigos

Todo acesso ao site é contado, mesmo pelo link normal do README ou do portfólio. Se o navegador informar uma origem HTTPS em `github.com`, a integração envia apenas o rótulo fixo `github.com`, sem caminho de repositório, usuário ou parâmetros. Ele aparece em **Top referrers**.

Quando a origem não é informada ou não é reconhecida, o rótulo é `direto`: isso também pode incluir acessos originados do GitHub, e não significa que o visitante digitou o endereço. Links com `noreferrer`, políticas do navegador e bloqueadores podem limitar a atribuição ou a própria contagem. Não há identificação de contratantes nem recuperação retroativa da origem de visitas antigas.

O GoatCounter mede o site publicado. A simples leitura de perfil, README ou código em `github.com`, sem abrir a demonstração, não dispara esta integração. Para visitas ao repositório, o GitHub disponibiliza a seção Insights → Traffic separadamente: https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/viewing-traffic-to-a-repository.

## Links para candidaturas

Há 20 códigos de candidatura permitidos: `c01` a `c20`. O código adicional `teste` é reservado para a validação da integração; não interprete esses acessos como visitas de recrutadores. Exemplos:

- https://colonnezi.github.io/clinicops-ai/?origem=c01
- https://colonnezi.github.io/clinicops-ai/?origem=c02

Guarde fora do repositório qual candidatura corresponde a cada código. Valores desconhecidos são agrupados como `direto`; parâmetros extras e nomes livres não são enviados. A origem aparece em **Top referrers** no painel, e não necessariamente na seção Campaigns.

Uma visita prova apenas que o link foi acessado. Links podem ser encaminhados, compartilhados ou abertos por sistemas de segurança. Interação com a demo é um sinal adicional, sem comprovar identidade ou avaliação por recrutador. Bloqueadores, indisponibilidade de rede e sinais de privacidade podem impedir contagem. Não há recuperação retroativa de visitas anteriores à ativação.

## Excluir os próprios acessos

Abra https://colonnezi.github.io/clinicops-ai/?telemetria=off no navegador que você usa para testar. A opção é salva localmente, quando permitido. Também existe o controle “Permitir estatísticas de uso neste navegador” no aviso de privacidade ao final da página. Ele afeta envios futuros, não apaga contagens já recebidas pelo provedor. Sinais DNT e GPC são respeitados; não há envio em localhost nem em outros projetos do mesmo domínio.

## Referências

- https://www.goatcounter.com/help/pixel
- https://www.goatcounter.com/help/events
- https://www.goatcounter.com/help/privacy

## Validação no painel real

Após a publicação, o painel exibiu uma visualização de `/clinicops-ai` e um evento `clinicops-assistente-aberto`, ambos com referência `teste`. O total exibido de dois registros inclui o evento; não significa duas pessoas. Esses registros são de validação, não de contratantes. O aviso de confirmação de e-mail não foi exibido na conferência final do dashboard.
