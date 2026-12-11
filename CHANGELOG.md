# Changelog

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e o versionamento segue [SemVer](https://semver.org/lang/pt-BR/).

## [Não publicado]

### Alterado

- Rótulo de acesso restrito no Catálogo de Dados: "Acesso via sala segura"
  (antes "Download via Sala segura").
- Títulos das coleções Loft e QuintoAndar voltam ao texto da planilha:
  "Contratos e anúncios imobiliários Loft [2019-2026]" e
  "Contratos e anúncios imobiliários QuintoAndar [2011-2025]".
- Rodapés das histórias passam a ler bases, camadas e repositórios do
  catálogo.

### Corrigido

- Nomes dos grupos de camadas no Mapas em inglês para camadas sem item no
  catálogo.
- Link do repositório `inspercidades/geoses` deixou de aparecer como código
  do estudo.

### Removido

- Índice GeoSES do Catálogo de Dados e do rodapé de Desigualdades em saúde,
  depois da retirada da base no Dataverse. A camada continua no Mapas.

## [1.1.0] - 2026-10-21

Primeira sincronia com o repositório `inspercidades/portal-cidados` (commit
`82fe17c`, 19/10/2026). A partir desta versão o desenvolvimento acontece
neste repositório.

### Adicionado

- História "A Faixa Azul tornou o trânsito mais seguro?", com vídeos,
  pictogramas, linha do tempo de acidentes e mapa por fases.
- Banner de consentimento de cookies (Aceitar / Recusar) e página
  `/privacidade` com a política de privacidade e cookies.
- Google Analytics 4 e Microsoft Clarity, carregados só depois do aceite no
  banner de cookies.
- SEO: `sitemap.xml`, `robots.txt`, URLs canônicas, meta tags de verificação
  do Google Search Console e do Bing, e `noindex` automático fora do host
  `cidados.insper.edu.br`.
- Manual do Desenvolvedor em `docs/manual-do-desenvolvedor/` e testes
  automatizados (`npm test`).
- História de transporte e habitação preparada, oculta por padrão atrás da
  flag `NEXT_PUBLIC_FEATURE_HABITACAO`.

### Alterado

- Geoportal passa a se chamar Mapas, em `/mapas`; `/geoportal` redireciona
  permanentemente. Camadas geradas a partir do registro, novas paletas,
  legenda com "Sem dado" e valor 0, camadas de saúde apontando para o tileset
  `mapas_saude`, estado compartilhável na URL e links para o catálogo.
- Catálogo de Dados atualizado (outubro/2026): Censo e IPTU creditados nas
  bases combinadas, ITBI e Alvarás 2010-2024 arquivados, data exibida
  corrigida e filtro por tema corrigido.
- Histórias Adensamento, Desigualdades em Saúde SP e Ilhas de Calor revisadas:
  textos, imagens, áudio, créditos e bases de dados.
- Navegação: novo menu do site, header e footer dinâmicos, logo do Centro de
  Estudos das Cidades no lugar do Arq.Futuro, carrossel de histórias, rolagem
  suave e tema claro por padrão. Página Sobre com colaboradores e LinkedIn.
- Content Security Policy liberando Google Analytics e Microsoft Clarity.
- Build e deploy: `Dockerfile` com os build-args `NEXT_PUBLIC_SITE_URL`
  (default `https://cidados.insper.edu.br`), `NEXT_PUBLIC_GOOGLE_ANALYTICS_ID`
  e `NEXT_PUBLIC_CLARITY_ID`; `azure-pipelines.yml` passa os dois últimos e
  usa a service connection correta do Azure Container Registry.
- Dependências: `next` 15.5.15, `@microsoft/clarity`, `@next/third-parties`,
  `lenis`, `radix-ui`.

### Removido

- Nenhuma página removida: `/geoportal` continua acessível por
  redirecionamento para `/mapas`.

## [1.0.0] - 2026-04-15

### Adicionado

- Primeira versão publicada: histórias Ilhas de Calor, Adensamento e
  Desigualdades em Saúde SP, Geoportal, Catálogo de Dados e página Sobre.
- `Dockerfile` multi-stage, `azure-pipelines.yml` e workflows de tag e release.

[1.1.0]: https://github.com/techinsper/portal-cidados-web/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/techinsper/portal-cidados-web/releases/tag/v1.0.0
