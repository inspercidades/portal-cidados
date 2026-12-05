import "server-only";

const pt = {
  intro: {
    titleLine1:
      "Levar transporte até a periferia, ou deixar mais gente morar no centro?",
    titleLine2: "O que é melhor pra cidade?",
    authors:
      "Estudo desenvolvido por Vitor Theodoro Carboni e Adriano Borges Costa.",
    published: "Publicado em agosto de 2026.",
    shareTitle:
      "Levar transporte até a periferia, ou deixar mais gente morar no centro?",
    shareText: "O que é melhor pra cidade?",
    shareCopied: "Link copiado para a área de transferência!",
    shareAria: "Compartilhar",
    cards: [
      "Todos os dias, antes mesmo de o sol nascer, milhões de paulistanos já estão em movimento. Saem de **bairros na borda da cidade**, onde o aluguel é mais barato, em direção ao **centro expandido**, onde estão os **empregos e os melhores salários**. A viagem é longa, cara e cansativa.",
      "Esse deslocamento diário expõe um dos problemas centrais das grandes cidades do país: **as pessoas estão num lugar, as oportunidades estão em outro**. Para encurtar essa distância, há dois caminhos.",
      "O primeiro é **construir mais transporte**. Estender as linhas de metrô e trem, levar o transporte de alta capacidade até os bairros onde ele ainda não chega, e fazer com que quem mora longe alcance o emprego em menos tempo. Se a cidade é espalhada, é necessário conectá-la melhor.",
      "O segundo é **construir mais moradia**. Em vez de transportar gente por distâncias enormes, construir moradia perto de onde os empregos já estão. O centro de São Paulo concentra trabalho, infraestrutura e serviços, mas tem menos moradores do que poderia. Seria possível, com o mesmo dinheiro público investido na expansão do transporte público, erguer prédios de habitação no centro expandido e trazer mais gente para morar onde a cidade já funciona, em vez de levá-la para lá todos os dias.",
    ],
    budget: [
      "Se o poder público tem, digamos, 10 bilhões de reais para gastar, cada real aplicado em novos trilhos é um real que deixa de ir para moradia no centro, e vice-versa. A decisão vira uma escolha direta de orçamento.",
    ],
    budgetQuestion:
      "Qual das abordagens aproxima mais as pessoas das oportunidades da cidade para cada real de investimento público?",
    budgetBody:
      "Foi essa a pergunta que Vitor Theodoro Carboni fez na dissertação _Transporte até a periferia ou moradia no centro_, defendida no mestrado em Políticas Públicas do Insper. Ele reconstruiu São Paulo dentro de um modelo, com a cidade dividida em 325 pedaços, e simulou as duas políticas separadamente, medindo quanto cada uma melhora a vida da cidade como um todo. Mesma régua, mesmo orçamento, mesma cidade.",
    budgetClose:
      "A resposta tem um vencedor. Mas o que ela ensina não é quem ganha. É por que a disputa, no fundo, não deveria existir.",
  },
  map: {
    sourceCity:
      "Fonte: Pesquisa Origem-Destino 2023 (Metrô-SP) e GeoSampa (área de terreno). Elaboração: Carboni (2026)",
    sourceScenarios:
      "Fonte: simulações no Cities Spatial Model (Carboni, 2026)",
    noData: "Fora da amostra do estudo",
    pendingZones: "Fora do corredor ou ainda não destacado",
    buildingsNote: "Prédios ilustrativos; não representam imóveis reais.",
    views: {
      flat: "Onde as pessoas moram",
      mora: "Onde as pessoas moram",
      trab: "Onde as pessoas trabalham",
      centro: "Onde as pessoas trabalham",
      topo: "Onde as pessoas trabalham",
      reset: "Zonas OD do município de São Paulo",
      linha6: "Linha 6-Laranja",
      linha6centro: "Linha 6-Laranja",
      linha6cidade: "Linha 6-Laranja",
      linha6colunas: "Linha 6-Laranja",
      adensa: "Moradias no centro",
      adensagiro: "Moradias no centro",
      adensacidade: "Moradias no centro",
      adensacolunas: "Moradias no centro",
    },
    legendMora: {
      unit: "Trabalhadores por hectare (decis)",
      note: "Trabalhadores residentes por hectare de terreno desenvolvível.",
      classes: [
        "2,3 – 36,8",
        "36,8 – 54,1",
        "54,1 – 66",
        "66 – 74",
        "74 – 81,6",
        "81,6 – 91,1",
        "91,1 – 98,4",
        "98,4 – 114,4",
        "114,4 – 135,2",
        "135,2 – 369,1",
      ],
    },
    legendTrab: {
      unit: "Empregos por hectare (decis)",
      note: "Empregos por hectare de terreno desenvolvível.",
      classes: [
        "1,3 – 36,8",
        "36,8 – 47,5",
        "47,5 – 54,9",
        "54,9 – 63,6",
        "63,6 – 74,9",
        "74,9 – 96,8",
        "96,8 – 128,8",
        "128,8 – 178,1",
        "178,1 – 317,3",
        "317,3 – 1.764,4",
      ],
    },
    legendTransporte: {
      unit: "Ganho de bem-estar (%)",
      note: "Cores: faixas próprias de cada cenário. Altura das colunas: escala comum aos dois cenários.",
      classes: [
        "0,03 – 0,66",
        "0,66 – 1,36",
        "1,36 – 2,42",
        "2,42 – 4,08",
        "4,08 – 5,53",
      ],
    },
    legendAdensamento: {
      unit: "Ganho de bem-estar (%)",
      note: "Cores: faixas próprias de cada cenário. Altura das colunas: escala comum aos dois cenários.",
      classes: [
        "0,44 – 0,50",
        "0,50 – 0,55",
        "0,55 – 0,59",
        "0,59 – 0,90",
        "0,90 – 1,17",
      ],
    },
  },
  city: {
    cards: [
      {
        lead: "Para entender a escolha, primeiro olhe a cidade como ela é.",
        rest: "Um mapa de cada vez. Este é o primeiro: onde as pessoas moram.",
      },
      {
        lead: "A moradia se espalha.",
        rest: "Ela cobre a cidade inteira. As zonas mais cheias de moradores ficam no centro, mas é longe dele que vive a maioria: quase 7 em cada 10 trabalhadores moram a mais de 10 km da Sé.",
      },
      {
        lead: "O emprego se concentra.",
        rest: "Um décimo das zonas, todas a menos de 9 km da Sé, reúne um quinto dos empregos da cidade em só 2,4% do terreno. É uma mancha pequena cercada por uma cidade imensa.",
      },
      {
        lead: "Compare os dois desenhos.",
        rest: "Os dois mapas não coincidem. A moradia se espalha mais que o emprego: quem vive distante dos polos de trabalho precisa vencer essa separação todos os dias.",
      },
      {
        lead: "E tem um detalhe importante.",
        rest: "Num raio de 5 km da Sé está quase um quarto dos empregos da cidade, mas menos de 1 em cada 10 trabalhadores mora ali, e a mediana do preço do metro quadrado é cerca de 30% maior que a mediana da cidade. O estudo testa o que acontece quando se amplia a oferta de espaço construído nessas áreas.",
      },
      {
        lead: "Quem mora fora do centro expandido fica refém das políticas públicas implantadas pelo estado.",
        rest: "Ou o transporte chega até você, ou criam-se empregos próximos ao meu bairro.",
      },
    ],
  },
  method: {
    title: "Como o estudo foi feito",
    paragraphs: [
      "A pergunta colocada no início (investir em transporte, construindo o metrô até a Zona Norte, ou usar o mesmo dinheiro para construir moradias no centro da cidade?) tem um problema escondido: como comparar coisas tão diferentes? Uma linha de metrô se mede em quilômetros de trilho e estações; moradias no centro, em metros quadrados construídos. Para responder, Vitor Carboni precisava de uma régua única. A que ele escolheu foi **o bem-estar: o quanto a vida dos moradores melhora**, somando tempo de deslocamento, acesso a empregos, salários e custo da moradia.",
      "A ferramenta que permite essa conta é um **modelo de equilíbrio espacial**, o Cities Spatial Model, criado por pesquisadores da London School of Economics e do Banco Mundial. Funciona como **uma maquete matemática da cidade**: das 343 zonas OD de São Paulo, 325 entram na amostra do estudo. As demais aparecem em cinza no mapa. Cada zona da amostra carrega dados de trabalhadores residentes, empregos, preço do metro quadrado e terreno disponível, além de tempos de viagem calculados entre as zonas. Quando falamos em moradores nos resultados, estamos falando dos trabalhadores residentes representados pelo modelo.",
      "O primeiro passo foi reconstruir a cidade de hoje dentro do modelo. A partir dos dados observados, ele deduz o que não se vê diretamente, como o salário médio pago em cada zona e a intensidade de construção de cada lugar, até chegar a **uma réplica digital em equilíbrio**: uma São Paulo virtual em que cada família e cada empresa está onde está porque, dados os preços, salários e tempos de viagem, não há lugar melhor para ela. É a cidade que você acabou de percorrer, agora viva dentro do computador.",
      "Com a réplica calibrada, vêm os experimentos. Vitor aplica **um choque de cada vez** e deixa a cidade virtual reagir. No primeiro cenário, a Linha 6-Laranja entra em operação e os tempos de viagem caem ao longo do seu corredor. No segundo, os mesmos **R$ 10,3 bilhões** (o investimento estimado da Linha 6) viram construção em oito zonas do centro: cerca de **5,3 milhões de metros quadrados** a mais de moradia e espaço para empresas. A cada choque, moradores se mudam, empresas se realocam, preços e salários se ajustam, até a cidade se estabilizar num novo equilíbrio.",
      "No fim, cada futuro simulado é comparado com o presente pela mesma régua: **quanto o bem-estar da cidade inteira subiu**. Esse ganho pode ser traduzido em dinheiro (quanto de renda seria preciso dar às pessoas para produzir a mesma melhora) e confrontado com o custo de cada política. É essa análise custo-benefício que revela o que você vai ver a seguir: **as duas apostas se pagam, mas por caminhos diferentes**.",
    ],
  },
  scenarios: {
    cards: [
      {
        rest: "A réplica digital simulou dois futuros para aproximar as pessoas das oportunidades: num, elas chegam mais rápido até lá; no outro, passam a morar onde as oportunidades já estão. Vamos a eles, um de cada vez.",
      },
      {
        lead: "A primeira aposta: terminar a Linha 6-Laranja e colocá-la para rodar.",
        rest: "São 15 estações e 15,3 km ligando a Brasilândia, na Zona Norte, à Liberdade, no Centro, em 23 minutos de ponta a ponta, com conexões à rede de trem e metrô. Investimento estimado: R$ 10,3 bilhões.",
      },
      {
        lead: "Perto dos trilhos, o efeito é forte.",
        rest: "No trecho norte, a região vira ímã de moradores: em Vila Terezinha e Vila Souza, vizinhas à estação Brasilândia, os trabalhadores residentes aumentam mais de 35%. São os maiores ganhos de bem-estar de todo o cenário: até 5,5%.",
      },
      {
        lead: "No trecho mais central, acontece o oposto: vira polo de trabalho.",
        rest: "Nas zonas das estações 14 Bis, FAAP-Pacaembu, PUC-Cardoso de Almeida e Sesc Pompeia, os empregos saltam de 18% a 24% e o metro quadrado sobe de 15% a 21%. Já perto das quatro primeiras estações, de São Joaquim a Higienópolis-Mackenzie, os moradores diminuem quase 2%: parte deles cede lugar às empresas e se muda para as vizinhanças.",
      },
      {
        big: "+0,64%",
        lead: "A cidade inteira fica melhor.",
        rest: "É o ganho de bem-estar agregado da cidade, que soma tempo de viagem, acesso a empregos, salários e custo da moradia. Em dinheiro, vale R$ 1,3 bilhão por ano, ou R$ 209 por trabalhador. Em 30 anos, com desconto de 5% ao ano, a linha devolve quase o dobro do que custou.",
      },
      {
        lead: "E o mais marcante: todas as 325 zonas melhoram.",
        rest: "Nenhuma piora. Mesmo bairros longe dos trilhos ganham perto de 0,5%, porque a cidade inteira se reorganiza: empregos e moradias se redistribuem, e preços e salários se ajustam em todo canto.",
      },
      {
        lead: "A segunda aposta não coloca nenhum trilho no chão.",
        rest: "Ela pega os mesmos R$ 10,3 bilhões e os transforma em construção em oito zonas do centro velho (Sé, República e Santa Cecília): 5,3 milhões de metros quadrados a mais, um acréscimo de 28% sobre tudo o que já existe construído ali.",
      },
      {
        lead: "Com espaço sobrando, o centro volta a absorver gente e empresas.",
        rest: "Nas oito zonas, o preço do metro quadrado cai cerca de 5%, os empregos crescem 18% e os trabalhadores residentes, 4%. O lugar volta a receber moradores e atividades que a escassez de espaço vinha barrando.",
      },
      {
        big: "+0,55%",
        lead: "A cidade fica melhor no total, quase tanto quanto com o metrô.",
        rest: "São R$ 1,1 bilhão por ano de bem-estar, vindo de uma mudança que mexe diretamente em só 8 das 325 zonas. Essa aposta também se paga: em 30 anos, com desconto de 5% ao ano, devolve 1,7 vez o que custou.",
      },
      {
        lead: "De novo, todas as 325 zonas melhoram, mas o desenho do ganho é outro.",
        rest: "Uma mancha forte no centro e uma melhora quase igual espalhada pelo resto. O piso é mais alto: nenhuma zona ganha menos de 0,44%. E, em 228 das 325 zonas, essa aposta entrega ganho maior que a do metrô.",
      },
    ],
  },
  conclusion: {
    title: "Conclusão",
    paragraphs: [
      "A resposta do estudo é menos preto no branco do que a pergunta sugere. No total, o metrô vence: entrega um ganho de bem-estar maior (+0,64% contra +0,55%) e devolve mais por real investido em todos os cenários testados. Mas a moradia no centro chega perto e distribui melhor: nenhuma zona ganha menos de 0,44%, e em 228 das 325 zonas o ganho dela supera o do metrô. As duas apostas se pagam com folga. Não existe, portanto, uma escolha entre uma política que funciona e outra que não funciona.",
      "Existe algo mais interessante: as duas funcionam por caminhos que quase não se cruzam. O metrô melhora a vida quase inteiramente por um único canal: encurtar o tempo entre a casa e o trabalho. A moradia no centro não mexe em tempo de viagem nenhum: o centro mais barato atrai empresas, a disputa por trabalhadores empurra os salários para cima, e trabalhar ali passa a valer mais a pena para quem mora em qualquer canto da cidade, enquanto o metro quadrado cai perto de 1% na cidade inteira. São mecanismos diferentes, que não competem entre si.",
    ],
  },
  closing: {
    paragraphs: [
      'É por isso que a conclusão do trabalho não é "escolha o metrô". É que transporte e moradia são complementares, não substitutos. A acessibilidade (a facilidade de alcançar empregos e oportunidades) não é produzida por um setor isolado, mas pela estrutura da cidade inteira: onde estão as casas, onde estão os empregos e como a rede de transporte conecta tudo isso.',
      'Para São Paulo, a lição é dupla. Investir em transporte coletivo de massa segue sendo uma aposta de alto retorno social, mas esse retorno depende de a cidade permitir que as áreas bem conectadas sejam de fato ocupadas. Trilho novo com entorno vazio desperdiça parte do ganho; moradia construída longe de qualquer conexão também. A pergunta útil deixa de ser "transporte ou moradia?" e passa a ser: que combinação de transporte e moradia produz mais bem-estar, a que custo e para quem?',
      "No fim, o desafio da cidade não é decidir entre mover as pessoas mais rápido ou deixá-las morar perto das oportunidades. É construir uma política urbana capaz de fazer as duas coisas ao mesmo tempo, sob uma mesma lógica: o bem-estar de quem vive nela.",
    ],
  },
  footer: {
    description:
      "Acessibilidade urbana em São Paulo: transporte e uso do solo em um modelo de equilíbrio espacial",
    documentType: "Dissertação de Mestrado",
    institution: "Centro de Estudos das Cidades – Laboratório Arq.Futuro",
    program: "Iniciativa de Mobilidade e Habitação",
    centerAlt: "Centro de Estudos das Cidades",
    portalAlt: "Portal Cidados",
    studyTeam: "Equipe do estudo",
    author: "Autor",
    advisor: "Orientação",
    vizTeam: "Equipe do dataviz",
    coordinator: "Coordenador executivo",
    writer: "Roteirista",
    dataTreatment: "Tratamento de dados",
    designer: "Designer",
    development: "Desenvolvimento",
    sources: {
      od: "Pesquisa Origem-Destino 2023 (Metrô-SP): residentes e empregos por zona",
      itbi: "Transações imobiliárias com ITBI, 2006–2025 (Prefeitura de São Paulo): preço do metro quadrado",
      iptu: "Cadastro do IPTU 2025 (Prefeitura de São Paulo): área construída do centro",
      gtfs: "GTFS da SPTrans: rede de transporte coletivo para os tempos de viagem",
      osm: "OpenStreetMap (Geofabrik): rede viária para os tempos de viagem",
      pof: "Pesquisa de Orçamentos Familiares 2017–2018 (IBGE): peso da moradia no consumo",
      sinapi: "SINAPI (IBGE): custo do metro quadrado construído",
      zones: "Zonas OD 2023 (Metrô-SP)",
      zoning: "Zoneamento, Lei 18.177/2024 (GeoSampa): área de terreno",
      plazas: "Praças e largos (GeoSampa): área de terreno",
      line6: "Linha 6-Laranja, traçado e estações projetados (GeoSampa)",
      study: "Código e dados do estudo (Vitor Theodoro Carboni)",
    },
  },
} as const;

type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : { [K in keyof T]: Widen<T[K]> };

const en = {
  intro: {
    titleLine1:
      "Bring transit out to the periphery, or let more people live in the center?",
    titleLine2: "What is better for the city?",
    authors: "Study by Vitor Theodoro Carboni and Adriano Borges Costa.",
    published: "Published in August 2026.",
    shareTitle:
      "Bring transit out to the periphery, or let more people live in the center?",
    shareText: "What is better for the city?",
    shareCopied: "Link copied to the clipboard!",
    shareAria: "Share",
    cards: [
      "Every day, before the sun is even up, millions of people in São Paulo are already moving. They leave **neighborhoods on the edge of the city**, where rent is cheaper, for the **expanded center**, where the **jobs and the better wages** are. The trip is long, expensive, and exhausting.",
      "That daily commute exposes one of the central problems of the country's large cities: **people are in one place, and opportunity is in another**. There are two ways to shorten that distance.",
      "The first is **to build more transit**. Extend the metro and train lines, take high-capacity transit to the neighborhoods it still does not reach, and let people who live far away get to work in less time. If the city is spread out, it has to be better connected.",
      "The second is **to build more housing**. Instead of moving people across huge distances, build homes near where the jobs already are. The center of São Paulo concentrates work, infrastructure, and services, but it has fewer residents than it could. With the same public money spent on expanding transit, it would be possible to raise housing in the expanded center and bring more people to live where the city already works, instead of taking them there every day.",
    ],
    budget: [
      "If the public sector has, say, 10 billion reais to spend, every real put into new tracks is a real that does not go to housing in the center, and the other way around. The decision becomes a straight budget choice.",
    ],
    budgetQuestion:
      "Which approach brings people closer to the city's opportunities for each real of public investment?",
    budgetBody:
      "That is the question Vitor Theodoro Carboni asked in the dissertation _Transit to the periphery or housing in the center_, defended in the master's in Public Policy at Insper. He rebuilt São Paulo inside a model, with the city split into 325 pieces, and simulated the two policies separately, measuring how much each one improves life in the city as a whole. Same yardstick, same budget, same city.",
    budgetClose:
      "The answer has a winner. But what it teaches is not who wins. It is why the contest, at bottom, should not exist.",
  },
  map: {
    sourceCity:
      "Source: 2023 Origin-Destination Survey (Metrô-SP) and GeoSampa (land area). Compiled by Carboni (2026)",
    sourceScenarios: "Source: Cities Spatial Model simulations (Carboni, 2026)",
    noData: "Outside the study sample",
    pendingZones: "Outside the corridor or not highlighted yet",
    buildingsNote: "Illustrative buildings; not actual properties.",
    views: {
      flat: "Where people live",
      mora: "Where people live",
      trab: "Where people work",
      centro: "Where people work",
      topo: "Where people work",
      reset: "OD zones of the city of São Paulo",
      linha6: "Line 6-Orange",
      linha6centro: "Line 6-Orange",
      linha6cidade: "Line 6-Orange",
      linha6colunas: "Line 6-Orange",
      adensa: "Housing in the center",
      adensagiro: "Housing in the center",
      adensacidade: "Housing in the center",
      adensacolunas: "Housing in the center",
    },
    legendMora: {
      unit: "Workers per hectare (deciles)",
      note: "Resident workers per hectare of developable land.",
      classes: [
        "2.3 – 36.8",
        "36.8 – 54.1",
        "54.1 – 66",
        "66 – 74",
        "74 – 81.6",
        "81.6 – 91.1",
        "91.1 – 98.4",
        "98.4 – 114.4",
        "114.4 – 135.2",
        "135.2 – 369.1",
      ],
    },
    legendTrab: {
      unit: "Jobs per hectare (deciles)",
      note: "Jobs per hectare of developable land.",
      classes: [
        "1.3 – 36.8",
        "36.8 – 47.5",
        "47.5 – 54.9",
        "54.9 – 63.6",
        "63.6 – 74.9",
        "74.9 – 96.8",
        "96.8 – 128.8",
        "128.8 – 178.1",
        "178.1 – 317.3",
        "317.3 – 1,764.4",
      ],
    },
    legendTransporte: {
      unit: "Welfare gain (%)",
      note: "Colors: separate ranges for each scenario. Column height: a common scale across scenarios.",
      classes: [
        "0.03 – 0.66",
        "0.66 – 1.36",
        "1.36 – 2.42",
        "2.42 – 4.08",
        "4.08 – 5.53",
      ],
    },
    legendAdensamento: {
      unit: "Welfare gain (%)",
      note: "Colors: separate ranges for each scenario. Column height: a common scale across scenarios.",
      classes: [
        "0.44 – 0.50",
        "0.50 – 0.55",
        "0.55 – 0.59",
        "0.59 – 0.90",
        "0.90 – 1.17",
      ],
    },
  },
  city: {
    cards: [
      {
        lead: "To understand the choice, first look at the city as it is.",
        rest: "One map at a time. This is the first: where people live.",
      },
      {
        lead: "Housing spreads out.",
        rest: "It covers the whole city. The zones most packed with residents are in the center, but most people live far from it: almost 7 in 10 workers live more than 10 km from Sé.",
      },
      {
        lead: "Jobs concentrate.",
        rest: "A tenth of the zones, all within 9 km of Sé, holds a fifth of the city's jobs on just 2.4% of its land. It is a small patch surrounded by an immense city.",
      },
      {
        lead: "Compare the two patterns.",
        rest: "The two maps do not match. Homes are more spread out than jobs: people who live far from employment centers have to bridge that gap every day.",
      },
      {
        lead: "And there is an important detail.",
        rest: "Within 5 km of Sé sits almost a quarter of the city's jobs, but fewer than 1 in 10 workers lives there, and the median price per square meter is about 30% above the city median. The study tests what happens when more built space is made available in these areas.",
      },
      {
        lead: "Whoever lives outside the expanded center is hostage to the public policies the state puts in place.",
        rest: "Either transit reaches you, or jobs are created near my neighborhood.",
      },
    ],
  },
  method: {
    title: "How the study was done",
    paragraphs: [
      "The question posed at the start (invest in transit, building the metro out to the North Zone, or use the same money to build housing in the center?) hides a problem: how do you compare things so different? A metro line is measured in kilometers of track and stations; housing in the center, in square meters built. To answer, Vitor Carboni needed a single yardstick. The one he chose was **welfare: how much residents' lives improve**, adding up travel time, access to jobs, wages, and the cost of housing.",
      "The tool that makes that calculation possible is a **spatial equilibrium model**, the Cities Spatial Model, created by researchers at the London School of Economics and the World Bank. It works as **a mathematical model of the city**: 325 of São Paulo's 343 OD zones enter the study sample. The others appear in gray on the map. Each sample zone carries data on resident workers, jobs, price per square meter and available land, plus travel times calculated between zones. Residents in the results means the resident workers represented by the model.",
      "The first step was to rebuild today's city inside the model. From the observed data, he infers what cannot be seen directly, such as the average wage paid in each zone and how intensely each place is built, until he reaches **a digital replica in equilibrium**: a virtual São Paulo in which every household and every firm is where it is because, given prices, wages, and travel times, there is no better place for it. It is the city you just walked through, now alive inside the computer.",
      "With the replica calibrated, the experiments begin. Vitor applies **one shock at a time** and lets the virtual city react. In the first scenario, Line 6-Orange starts running and travel times fall along its corridor. In the second, the same **R$ 10.3 billion** (the estimated investment in Line 6) becomes construction in eight zones of the center: about **5.3 million square meters** more of housing and space for firms. With each shock, residents move, firms relocate, and prices and wages adjust, until the city settles into a new equilibrium.",
      "In the end, each simulated future is compared with the present on the same yardstick: **how much the whole city's welfare rose**. That gain can be translated into money (how much income people would need to produce the same improvement) and set against the cost of each policy. That cost-benefit analysis is what you will see next: **both bets pay for themselves, but along different paths**.",
    ],
  },
  scenarios: {
    cards: [
      {
        rest: "The digital replica simulated two futures for bringing people closer to opportunity: in one, they get there faster; in the other, they come to live where opportunity already is. Let's take them one at a time.",
      },
      {
        lead: "The first bet: finish Line 6-Orange and put it into service.",
        rest: "Fifteen stations and 15.3 km linking Brasilândia, in the North Zone, to Liberdade, in the center, in 23 minutes end to end, connecting to the train and metro network. Estimated investment: R$ 10.3 billion.",
      },
      {
        lead: "Near the tracks, the effect is strong.",
        rest: "On the northern stretch, the area becomes a magnet for residents: in Vila Terezinha and Vila Souza, next to Brasilândia station, resident workers increase by more than 35%. These are the largest welfare gains in the whole scenario: up to 5.5%.",
      },
      {
        lead: "On the more central stretch, the opposite happens: it becomes a jobs hub.",
        rest: "In the zones around the 14 Bis, FAAP-Pacaembu, PUC-Cardoso de Almeida, and Sesc Pompeia stations, jobs jump by 18% to 24% and the price per square meter rises by 15% to 21%. Around the first four stations, from São Joaquim to Higienópolis-Mackenzie, residents fall by almost 2%: some give way to firms and move to the surrounding areas.",
      },
      {
        big: "+0.64%",
        lead: "The whole city gets better.",
        rest: "That is the city's aggregate welfare gain, adding up travel time, access to jobs, wages, and the cost of housing. In money, it is worth R$ 1.3 billion a year, or R$ 209 per worker. Over 30 years, discounted at 5% a year, the line returns almost twice what it cost.",
      },
      {
        lead: "And the most striking part: all 325 zones improve.",
        rest: "None gets worse. Even neighborhoods far from the tracks gain close to 0.5%, because the whole city reorganizes: jobs and homes are redistributed, and prices and wages adjust everywhere.",
      },
      {
        lead: "The second bet lays no track at all.",
        rest: "It takes the same R$ 10.3 billion and turns it into construction in eight zones of the old center (Sé, República, and Santa Cecília): 5.3 million extra square meters, a 28% increase over everything already built there.",
      },
      {
        lead: "With room to spare, the center starts absorbing people and firms again.",
        rest: "In the eight zones, the price per square meter falls by about 5%, jobs grow by 18%, and resident workers by 4%. The place starts receiving residents and activities that the shortage of space had been blocking.",
      },
      {
        big: "+0.55%",
        lead: "The city gets better overall, almost as much as with the metro.",
        rest: "That is R$ 1.1 billion a year in welfare, from a change that directly touches only 8 of the 325 zones. This bet pays for itself too: over 30 years, discounted at 5% a year, it returns 1.7 times what it cost.",
      },
      {
        lead: "Again, all 325 zones improve, but the shape of the gain is different.",
        rest: "A strong patch in the center and an almost even improvement spread across the rest. The floor is higher: no zone gains less than 0.44%. And in 228 of the 325 zones, this bet delivers a larger gain than the metro.",
      },
    ],
  },
  conclusion: {
    title: "Conclusion",
    paragraphs: [
      "The study's answer is less black and white than the question suggests. In total, the metro wins: it delivers a larger welfare gain (+0.64% against +0.55%) and returns more per real invested in every scenario tested. But housing in the center comes close and spreads the gain better: no zone gains less than 0.44%, and in 228 of the 325 zones its gain beats the metro's. Both bets pay for themselves comfortably. There is, then, no choice between a policy that works and one that does not.",
      "There is something more interesting: the two work along paths that barely cross. The metro improves life almost entirely through a single channel: shortening the time between home and work. Housing in the center does not change travel time at all: a cheaper center attracts firms, competition for workers pushes wages up, and working there becomes more worthwhile for people who live anywhere in the city, while the price per square meter falls by close to 1% citywide. They are different mechanisms, and they do not compete with each other.",
    ],
  },
  closing: {
    paragraphs: [
      'That is why the paper\'s conclusion is not "choose the metro". It is that transit and housing are complements, not substitutes. Accessibility (the ease of reaching jobs and opportunity) is not produced by one sector on its own, but by the structure of the whole city: where the homes are, where the jobs are, and how the transit network connects all of it.',
      'For São Paulo, the lesson is twofold. Investing in mass transit remains a bet with a high social return, but that return depends on the city allowing well-connected areas to actually be occupied. New track with an empty surroundings wastes part of the gain; housing built far from any connection does too. The useful question stops being "transit or housing?" and becomes: which combination of transit and housing produces more welfare, at what cost, and for whom?',
      "In the end, the city's challenge is not to decide between moving people faster or letting them live near opportunity. It is to build an urban policy able to do both at once, under the same logic: the welfare of the people who live there.",
    ],
  },
  footer: {
    description:
      "Urban accessibility in São Paulo: transit and land use in a spatial equilibrium model",
    documentType: "Master's dissertation",
    institution: "Centro de Estudos das Cidades – Laboratório Arq.Futuro",
    program: "Mobility and Housing Initiative",
    centerAlt: "Centro de Estudos das Cidades",
    portalAlt: "Portal Cidados",
    studyTeam: "Study team",
    author: "Author",
    advisor: "Advisor",
    vizTeam: "Dataviz team",
    coordinator: "Executive coordinator",
    writer: "Writer",
    dataTreatment: "Data processing",
    designer: "Designer",
    development: "Development",
    sources: {
      od: "2023 Origin-Destination Survey (Metrô-SP): residents and jobs per zone",
      itbi: "Property transactions with ITBI, 2006–2025 (City of São Paulo): price per square meter",
      iptu: "2025 IPTU property register (City of São Paulo): built area in the center",
      gtfs: "SPTrans GTFS: transit network for travel times",
      osm: "OpenStreetMap (Geofabrik): street network for travel times",
      pof: "2017–2018 Household Budget Survey (IBGE): housing share of spending",
      sinapi: "SINAPI (IBGE): construction cost per square meter",
      zones: "2023 OD zones (Metrô-SP)",
      zoning: "Zoning, Law 18,177/2024 (GeoSampa): land area",
      plazas: "Squares and plazas (GeoSampa): land area",
      line6: "Line 6-Orange, planned route and stations (GeoSampa)",
      study: "Study code and data (Vitor Theodoro Carboni)",
    },
  },
} satisfies Widen<typeof pt>;

export const habitacaoCopy = { pt, en };
export type HabitacaoCopy = Widen<typeof pt>;
