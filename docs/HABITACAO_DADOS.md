# Habitação — substituição dos mocks pelos dados do estudo

## Origem e reprodução

Fonte principal: [repositório de Vitor Theodoro Carboni](https://github.com/vitortheodorocarboni/transporte_versus_adensamento),
commit **`f8c8b71ecff2010be5d8cfa25a346bda0dc7a552`**.
Autorização de reutilização confirmada pelo responsável do portal nesta tarefa.
O repositório do autor foi usado somente para leitura.

Os dados são exportados por `scripts/habitacao-estudo.py`. Para regenerar, a partir
da raiz do portal, com as dependências Node já instaladas e o `uv` disponível:

```bash
uv run scripts/habitacao-estudo.py --estudo ~/insper-projects/transporte_versus_adensamento
npm test
npx tsc --noEmit
```

O `uv` instala as versões de PyArrow, NumPy e PyProj fixadas no cabeçalho do script.
O gerador usa o Biome local para formatar as saídas. Não executa os modelos em R,
não recalcula os equilíbrios e não precisa do QGIS instalado.

Saídas versionáveis em
`src/app/[lang]/(app)/historias/(stories)/habitacao/data/estudo/`:

| Arquivo | Uso |
| --- | --- |
| `zonas.json` | Densidades, decis, bem-estar e classes dos dois cenários; 343 registros, sendo 325 na amostra. |
| `linha6.json` | Traçado, nomes/coordenadas das 15 estações e a zona OD de cada estação. |
| `resumo.json` | Agregados, números usados no texto, limites das legendas, oito zonas afetadas e proveniência. |

`resumo.json.meta` registra commit, caminhos e SHA-256 dos arquivos de entrada,
inclusive o projeto QGIS e o GeoJSON do portal. Saídas idênticas foram verificadas
em execuções sucessivas sobre os mesmos insumos. O site importa JSON pré-gerado;
não lê Parquet nem depende da pasta local do autor em produção.

## O que saiu e o que entrou

Todos os caminhos da coluna "Origem" abaixo são relativos ao repositório do autor.

| Elemento | Antes: mock/placeholder | Agora | Origem exata |
| --- | --- | --- | --- |
| Moradia, cor e altura | Decis de `1 / área da zona`. | Decis de **trabalhadores residentes / hectares de terreno desenvolvível**, calculados sobre 325 zonas. | `data/processed/final_dataset/od_complete.parquet`: `residents`, `land_area_ha`, `sample`. |
| Emprego, cor e altura | `1 / (área × distância à Sé²)`. | Decis de **empregos / hectares de terreno desenvolvível**. | Mesmo arquivo: `workplaces`, `land_area_ha`, `sample`. |
| Mancha/colunas do metrô | Intensidade e altura por proximidade aos nove pontos de uma rota aproximada. | Cor por classe do ganho de bem-estar; altura por ganho percentual real do modelo. | `data/results/transport_scenario/transport_variation.parquet`: `zona`, `welfare`. |
| Mancha/colunas do adensamento | Anéis de distância à Sé, com alturas arbitrárias. | Cor e altura pelo ganho de bem-estar de cada zona no cenário de adensamento. | `data/results/land_use_scenario/land_use_variation.parquet`: `zona`, `welfare`. |
| Trajeto do trem | Nove coordenadas desenhadas no protótipo. | Traçado do estudo, entre as projeções das estações terminais, simplificado para 54 pontos. | `data/processed/interventions/transport_intervention/line_6/line6_line.parquet`: `geometry`. |
| Estações | Ausentes. | Quinze pontos reais de estação sobre uma linha laranja, nas views do trem e da cidade. | `.../line_6/line6_stations.parquet`: `stop_id`, `stop_name`, `stop_lat`, `stop_lon`. |
| Área que recebe os prédios | Lista manual incluía Vila Buarque e omitia Marechal Deodoro. | Identificação por ID das oito zonas efetivamente afetadas. | `data/processed/interventions/land_use_intervention/affected_zones.parquet`: `zona`. |
| Novas construções ilustradas | Cerca de 55% das torres/residenciais escolhidas arbitrariamente. | Lotes procedurais selecionados e altura ajustada para calibrar o volume esquemático ao acréscimo de 27,9% sobre o estoque ilustrado. | `.../land_use_intervention/counterfactual_density.parquet`: razão `counterfactual_density / baseline_density` das zonas afetadas. |
| 343 zonas com valores | Todas recebiam valores artificiais, embora o texto mencionasse 325. | Dezoito zonas em cinza, sem resultados atribuídos. | `od_complete.parquet`: `sample`; interseção conferida com os resultados dos cenários. |
| Fontes do mapa/rodapé | Fonte única "OD 2023" e links Lorem ipsum. | Fonte diferenciada para dados de base e simulações; links reais das bases e do código. | Referências do artigo e scripts de download do autor. |

A geometria que já existia no portal (`public/historias/habitacao/data/zonas_od_sp.geojson`)
foi preservada. Seus IDs e nomes correspondem a `od_001`…`od_343` do estudo.
O gerador reprojeta os centroides do estudo de EPSG:31983 para WGS84 e verifica a
correspondência: maior diferença observada de aproximadamente **4 metros**.

## Dados observados, resultados do modelo e escolhas gráficas

### Observações de base

- `residents` conta **trabalhadores residentes**, não a população total. O gerador
  usa o campo original, não `residents_weighted` nem os residentes recuperados no
  equilíbrio-base. Isso reproduz as faixas de decis que a UI já exibia.
- `workplaces` representa trabalhadores com local de trabalho na zona.
- `land_area_ha` é área de terreno desenvolvível do estudo, que desconta áreas
  restritas. **Não é** `area_ha` do GeoJSON, que é a área bruta da zona.
- `price` é a mediana zonal do preço por m² do ITBI, deflacionado no estudo. As
  novas estatísticas de preço na narrativa são medianas entre zonas, sem
  ponderação por transações.
- Os 325 registros são os selecionados pelo autor; as 18 exclusões não são
  resultados nulos. Elas não entram no cálculo de decis ou de ganhos.

### Simulações

- `welfare` dos arquivos `*_variation.parquet` já está em **porcentagem**. O valor
  5,5299 significa aumento de aproximadamente 5,53%, não 552,99%.
- Os efeitos são **contrafactuais estimados pelo modelo**, não mudanças já
  observadas na cidade depois da obra.
- Ganho agregado e média simples zonal são medidas diferentes. Os destaques
  +0,64% e +0,55% usam o agregado de `compensating_variation.parquet`
  (`relative_welfare_change × 100`), não a média das alturas.
- `scenario_comparison_summary.parquet` fornece 228 zonas favoráveis ao
  adensamento, 74 ao transporte e 23 empates; o autor considera empate quando
  a diferença é de até 0,01 ponto percentual.

### Cores, alturas e animações

- As classes de bem-estar vêm **do projeto QGIS versionado pelo autor**,
  `qgis/projects/everything.qgz`, camadas `Transporte bem-estar` e
  `Adensamento bem-estar`, atributo `welfare`. A paleta azul é a do portal.
  São cinco classes por cenário, com limites diferentes. A legenda avisa disso:
  **a mesma cor não significa o mesmo ganho nos dois mapas**.
- Os números das classes são lidos do XML no `.qgz`, não transcritos de uma
  figura. A escolha substitui a ideia inicial de copiar as legendas do PDF e
  permite regeneração auditável.
- As colunas de bem-estar usam **a mesma escala linear nos dois cenários**:
  `120 + 650 × ganhoPercentual`, em unidades de altura do mapa. Não são alturas
  físicas de imóveis. Moradia e emprego usam alturas por posição no decil.
- A vista inicial tem espessura uniforme; saíram as pequenas alturas aleatórias.
- A mancha que acompanha o trem usa cores reais de bem-estar, mas seu
  **acendimento é coreografia**: centroide da zona projetado na rota e corredor
  visual de 4,5 km. Esse raio não é um limite estatístico de efeito da Linha 6.
  Nas vistas da cidade e das colunas aparecem os resultados das 325 zonas.
- Cinza claro durante a viagem significa "fora do corredor ou ainda não
  destacado". Um cinza distinto identifica zonas fora da amostra.
- Os prédios continuam **ilustrativos**, com tipologias, lotes, texturas e
  alturas exageradas. A proporção adicional foi calibrada, mas não há
  reconstrução do cadastro nem alocação espacial de 5,29 milhões de m² por
  edifício. O mapa informa explicitamente que não são imóveis reais.
- O trem também continua um modelo 3D ilustrativo, com escala e altitude
  exageradas para legibilidade. A duração é controlada pelo scroll, não pelos
  23 minutos da operação simulada.

## Mudanças na narrativa para alinhar com a equipe

As alterações foram feitas **em português e inglês**.

| Trecho | Alteração e motivo |
| --- | --- |
| Cidade: "A moradia se espalha" | Retirada a afirmação de que o mapa de densidade pesa nas bordas: os maiores decis estão em áreas centrais. Agora diferencia densidade e distribuição absoluta: cerca de 68,6% dos trabalhadores da amostra vivem em zonas cujo centroide está a mais de 10 km do centroide da zona Sé. |
| Cidade: "O emprego se concentra" | Saiu "quase tudo o que paga bem". Dado disponível é emprego, não remuneração observada. As 33 zonas do maior decil concentram 20,7% dos empregos em 2,4% do terreno desenvolvível e estão a menos de 9 km da Sé. |
| Cidade: comparação dos mapas | O card passa a pedir uma comparação dos desenhos, em vez de sugerir uma sobreposição que não existe na animação. Retirada a afirmação absoluta "onde tem gente, falta emprego", já que há zonas densas em ambas as medidas. |
| Cidade: "E tem um detalhe importante" | Substituída a afirmação de subocupação/causalidade pelas regras por números verificáveis e pela pergunta testada pelo estudo. Em zonas com centroide até 5 km da Sé estão 24,01% dos empregos e 9,07% dos trabalhadores residentes; mediana dos preços zonais de R$ 1.897/m², contra R$ 1.464/m² na amostra. |
| Método | Explicadas as 343 geometrias, 325 zonas na amostra, exclusões em cinza e o significado de trabalhadores residentes. Tempos de viagem são calculados, não microdados de viagens diretamente observadas. |
| Linha 6: apresentação | Mantidos 15 estações, 15,3 km e 23 minutos, conforme o estudo. Retirada a contagem "quatro linhas" de conexão, que não foi confirmada pelos insumos usados. |
| Linha 6: ponta norte | Identificadas Vila Souza e Vila Terezinha, com +37,12% e +38,26% de trabalhadores residentes. Retirada a generalização da queda do preço do m² para as zonas das estações: o sinal varia entre zonas. |
| Linha 6: trecho central | Substituídas Barra Funda, Consolação e Bela Vista pelas zonas das estações 14 Bis, FAAP-Pacaembu, PUC-Cardoso de Almeida e Sesc Pompeia: empregos +18% a +24% e preço +15% a +21%, arredondados. Perto das quatro primeiras estações, residentes caem aproximadamente 1,8%. |
| Retorno das intervenções | Explicitados 30 anos **e desconto de 5% ao ano** para B/C 1,98 e 1,69, evitando apresentar valor presente descontado como retorno bruto. |
| Adensamento | Corrigida a área de geração de prédios para incluir Marechal Deodoro, e não Vila Buarque. O texto usa trabalhadores residentes ao citar o ganho de cerca de 4%. |
| Mapas de cenários | Incluídas legendas de ganho de bem-estar, explicação das escalas e aviso de prédios ilustrativos. Linha e 15 pontos de estações foram adicionados ao mapa. |
| Overview e rodapé | Substituídas referências a embarques Motiva, PEMOB e alvarás pelos dados efetivamente usados. Removidos os `datasetIds` 3, 10 e 1; esses conjuntos não alimentam este estudo. |

Os recortes por distância e suas estatísticas são **derivações desta integração**,
não tabelas textualmente publicadas pelo autor. Distâncias são aproximações
planas entre centroides; uma zona inteira entra ou sai conforme seu centroide.
Não se trata de um recorte de população por buffer exato. Fórmulas e resultados
ficam em `scripts/habitacao-estudo.py` e `resumo.json.cidade`.

### Oito zonas corretas

1. `od_001` — Sé
2. `od_002` — Parque Dom Pedro
3. `od_003` — Praça João Mendes
4. `od_004` — Ladeira da Memória
5. `od_005` — República
6. `od_006` — Santa Ifigênia
7. `od_035` — Santa Cecília
8. `od_036` — Marechal Deodoro

## Números conferidos e arquivo de origem

| Informação | Valor sem o arredondamento editorial | Origem |
| --- | --- | --- |
| Bem-estar agregado, transporte / adensamento | +0,6413% / +0,5456% | `data/results/policy_comparison/compensating_variation.parquet`. |
| VC anual por trabalhador | R$ 209,23 / R$ 178,02 | Mesmo arquivo. |
| VC anual total | R$ 1,329 bi / R$ 1,131 bi | Mesmo arquivo. |
| B/C, 30 anos, 5% a.a. | 1,9838 / 1,6879 (aproximadamente 1,98 / 1,69) | `data/results/policy_comparison/benefit_cost_ratio.parquet`. |
| Menor ganho zonal | +0,0311% / +0,4389% | `transport_variation.parquet` / `land_use_variation.parquet`. |
| Maior ganho zonal | +5,5299% / +1,1708% | Mesmos arquivos. |
| Mediana dos ganhos zonais | +0,4860% / +0,5554% | Mesmos arquivos. |
| Área adicional e choque de densidade | 5.289.187 m² / +27,9% | Orçamento de R$ 10,3 bi dividido por `sinapi_sp_2025_m2_cost.parquet`; choque de `counterfactual_density.parquet`. |
| Efeito médio nas oito zonas | residentes +4,18%; empregos +18,17%; preço −5,02% | `land_use_variation.parquet`, média simples das oito zonas. |
| Variação média do preço, adensamento | −1,06%; cai em 324 zonas | Mesmo arquivo, média simples zonal. |

TIR e decomposição também estão em `resumo.json` para auditoria; não viraram novos
gráficos. A TIR é derivada no gerador do fluxo anual constante e do orçamento,
não lida de uma coluna existente. A decomposição vem de
`data/results/policy_comparison/welfare_decomposition_aggregate.parquet`.

## Pendências e limites que precisam permanecer visíveis

1. **Comprimento da Linha 6:** o texto do estudo informa 15,3 km. A geometria
   fornecida mede aproximadamente 14,72 km inteira e 13,43 km entre as projeções
   das duas estações terminais. A animação usa este último trecho; não há dados
   suficientes para explicar a diferença como extensão operacional, versão de
   projeto ou rabicho. Confirmar com o autor se é necessário outro traçado.
2. **Catálogo/GeoPortal:** os dados próprios deste estudo ainda não têm entrada
   no catálogo. A integração retirou os vínculos incorretos e publicou as fontes
   no rodapé. Cadastrar novos conjuntos é uma tarefa editorial posterior.
3. **Prédios reais:** não há imóveis individualizados suficientes nos arquivos
   usados para reconstituir os edifícios; o layer continua uma representação
   estilizada. Não interpretar cada torre como um projeto do estudo.
4. **Classes de cor:** as faixas são as do projeto QGIS no commit indicado.
   Legendas embutidas como imagem em versões do PDF podem apresentar outros
   cortes. Comparações quantitativas entre cenários devem usar os números ou a
   escala comum de altura, não a igualdade de tons.
5. **Texto para alinhamento:** especialmente os três cards da cidade, os dois
   cards de efeitos locais do metrô e os avisos de escala/ilustração devem ser
   apresentados ao designer e à equipe editorial. As novas estatísticas dos
   cards da cidade são recortes derivados, com as convenções descritas acima.
6. **Escopo da simulação:** os resultados não demonstram qual seria o efeito
   de implementar simultaneamente transporte e adensamento. A complementaridade
   no fechamento é uma interpretação do estudo, não um terceiro cenário calculado.

O anexo PDF não foi lido diretamente como entrada visual do modelo. O texto do
arquivo local foi extraído com `pypdf` para conferir as seções 3.5 e 4 e as
referências. Os dados do mapa vêm dos Parquets e a classificação vem do QGIS,
não de estimativas tiradas de imagens do PDF.

## Verificações

- `tests/habitacao-data.test.mjs`: contagens/IDs, amostra, classes, faixas de
  legendas pt/en e números dos cards contra `resumo.json`.
- `tests/habitacao-map.test.mjs`: mesma rota real usada pela história, projeção,
  heading contínuo e reversibilidade do progresso.
- Browser: passagem pelas views dos dois mapas, screenshots locais e checagem
  de console. Revisão de layout também em viewport móvel. Os testes locais
  usam renderização por software, portanto não certificam FPS em GPU real.
