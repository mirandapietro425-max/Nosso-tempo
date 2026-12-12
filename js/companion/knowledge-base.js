import { GENERATED_KNOWLEDGE } from './generated-knowledge.js';
import { CURATED_CORPUS, searchCorpus } from './educational-corpus.js';

/*
 * Biblioteca inicial de conhecimento geral do Soso.
 * Conteúdo autoral, local e editável. Não depende de chave, servidor ou API.
 * O mecanismo recupera conceitos por palavras-chave e sinônimos; não é um LLM.
 */
const CURATED_KNOWLEDGE = [
  // Ciências e natureza
  ['fotossíntese','biologia plantas clorofila luz','Fotossíntese é o processo pelo qual plantas, algas e algumas bactérias usam energia da luz para transformar água e gás carbônico em açúcares. Nesse processo, muitas plantas liberam oxigênio. É como se a planta fabricasse parte do próprio alimento usando a luz.'],
  ['respiração celular','biologia mitocondria energia glicose','Respiração celular é o conjunto de reações em que as células obtêm energia aproveitável a partir de nutrientes, como a glicose. Nas células humanas, grande parte desse processo ocorre nas mitocôndrias. Ela não é simplesmente respirar com os pulmões: é um processo que acontece dentro das células.'],
  ['gravidade','fisica peso massa planeta queda','Gravidade é a interação que atrai corpos que têm massa. É por isso que objetos caem em direção ao chão e a Lua permanece em órbita da Terra. Quanto maior a massa dos corpos, maior a atração gravitacional entre eles.'],
  ['atomo','quimica materia proton neutron eletron','Um átomo é uma unidade básica de um elemento químico. Ele tem um núcleo com prótons e, geralmente, nêutrons, rodeado por elétrons. O número de prótons define qual elemento é: por exemplo, todo átomo com seis prótons é carbono.'],
  ['molecula','quimica atomos ligacao substancia','Uma molécula é um conjunto de dois ou mais átomos ligados quimicamente. A água, por exemplo, é formada por dois átomos de hidrogênio e um de oxigênio, por isso sua fórmula é H₂O.'],
  ['dna','biologia genetica genes hereditariedade','DNA é a molécula que armazena instruções genéticas usadas no desenvolvimento e funcionamento dos seres vivos. Partes do DNA chamadas genes participam da determinação de características e da produção de moléculas, como proteínas.'],
  ['evolucao','biologia selecao natural especies darwin','Evolução biológica é a mudança das características hereditárias de populações ao longo das gerações. A seleção natural é um dos mecanismos: características que favorecem a sobrevivência e a reprodução em certo ambiente podem se tornar mais comuns com o tempo.'],
  ['ecossistema','biologia ambiente seres vivos fatores abioticos','Ecossistema é o conjunto dos seres vivos de uma região e dos fatores não vivos com os quais interagem, como água, solo, luz e temperatura. Uma floresta, um lago e até uma poça podem formar ecossistemas.'],
  ['cadeia alimentar','biologia produtor consumidor decompositor energia','Cadeia alimentar representa uma sequência de transferência de matéria e energia entre organismos. Plantas podem ser produtoras, herbívoros consumidores e fungos ou bactérias decompositores. Na natureza, várias cadeias se cruzam e formam teias alimentares.'],
  ['bacterias','biologia microorganismos procariontes','Bactérias são seres vivos microscópicos formados por uma única célula sem núcleo organizado. Muitas são úteis, por exemplo na digestão, na decomposição e na produção de alimentos; algumas podem causar doenças.'],
  ['virus','biologia virologia celula replicacao','Vírus são agentes infecciosos acelulares que precisam entrar em células hospedeiras para produzir novas cópias. Não têm metabolismo independente como uma célula. Existem vírus que infectam animais, plantas, fungos e bactérias.'],
  ['vacina','biologia imunidade anticorpos sistema imune','Vacinas treinam o sistema imunológico para reconhecer um agente infeccioso ou parte dele. Assim, o corpo pode responder com mais rapidez e eficiência quando encontra o agente no futuro. A proteção varia conforme a vacina e a doença.'],
  ['aquecimento global','clima efeito estufa carbono temperatura','Aquecimento global é o aumento da temperatura média do planeta, principalmente devido ao aumento de gases de efeito estufa causado por atividades humanas, como queima de combustíveis fósseis e desmatamento. O efeito estufa natural é necessário; o problema é sua intensificação.'],
  ['ciclo da agua','geografia evaporacao condensacao precipitacao','O ciclo da água é a circulação contínua da água entre superfície, atmosfera e subsolo. A água evapora, o vapor condensa formando nuvens, cai como precipitação e pode infiltrar no solo ou voltar a rios e oceanos.'],
  ['energia renovavel','fisica solar eolica hidreletrica biomassa','Fontes renováveis são repostas naturalmente em escala humana, como energia solar, eólica, hidrelétrica e biomassa sustentável. Renovável não significa impacto zero: cada fonte precisa ser avaliada pelos efeitos ambientais e sociais.'],
  ['eletricidade','fisica corrente tensao resistencia circuito','Eletricidade envolve fenômenos ligados à presença e ao movimento de cargas elétricas. Em um circuito, a tensão impulsiona a corrente, enquanto a resistência dificulta sua passagem. A relação básica em muitos circuitos é a lei de Ohm: tensão igual a resistência vezes corrente.'],
  ['ondas','fisica frequencia amplitude comprimento som luz','Uma onda é uma perturbação que transporta energia sem transportar matéria de forma líquida junto com ela. Ondas sonoras precisam de um meio material; ondas eletromagnéticas, como a luz, podem viajar no vácuo.'],
  ['sistema solar','astronomia sol planetas lua orbita','O Sistema Solar é formado pelo Sol e pelos corpos que ficam ligados gravitacionalmente a ele, incluindo oito planetas, planetas anões, luas, asteroides e cometas. Os planetas orbitam o Sol em trajetórias aproximadamente elípticas.'],
  ['lua','astronomia fases satelite natural terra','A Lua é o satélite natural da Terra. As fases lunares acontecem porque vemos porções diferentes da metade iluminada pelo Sol enquanto a Lua orbita nosso planeta. A Lua não produz luz própria: ela reflete a luz solar.'],
  ['buraco negro','astronomia relatividade gravidade horizonte eventos','Um buraco negro é uma região do espaço cuja gravidade é tão intensa que, dentro de uma fronteira chamada horizonte de eventos, nada consegue escapar, nem mesmo a luz. Ele pode se formar, por exemplo, após o colapso de estrelas muito massivas.'],
  // Matemática e lógica
  ['porcentagem','matematica percentual cem fracao desconto','Porcentagem significa uma parte em cada cem. Assim, 25% é 25/100, ou um quarto. Para calcular 25% de 80, multiplicamos 80 por 0,25 e obtemos 20.'],
  ['regra de tres','matematica proporcao grandezas','Regra de três é um método para encontrar um valor desconhecido quando existe uma relação proporcional entre grandezas. Primeiro identificamos se a relação é direta ou inversa; depois montamos a proporção e resolvemos. É importante verificar se a proporcionalidade realmente existe.'],
  ['probabilidade','matematica chance eventos resultados possiveis','Probabilidade mede a chance de um evento acontecer. Em casos equiprováveis, calculamos dividindo o número de resultados favoráveis pelo número total de resultados possíveis. O resultado fica entre zero e um, ou entre 0% e 100%.'],
  ['media aritmetica','matematica media somar dividir','A média aritmética é obtida somando os valores e dividindo pela quantidade de valores. Por exemplo, a média de 6, 8 e 10 é (6 + 8 + 10) ÷ 3 = 8.'],
  ['equacao','matematica incognita igualdade algebra','Uma equação é uma igualdade que contém um ou mais valores desconhecidos. Resolver uma equação é encontrar os valores que tornam a igualdade verdadeira. O que fazemos de um lado da igualdade precisa preservar o equilíbrio dos dois lados.'],
  ['pi','matematica circulo circunferencia 3,14','Pi (π) é a razão entre o comprimento de qualquer circunferência e seu diâmetro. Seu valor começa em 3,14159… e continua infinitamente sem apresentar um padrão periódico. Ele aparece em cálculos de círculos, ondas e muitos outros campos.'],
  ['geometria','matematica formas area perimetro volume','Geometria estuda formas, tamanhos, posições e propriedades do espaço. Perímetro mede o contorno de uma figura, área mede a superfície interna e volume mede o espaço ocupado por um corpo tridimensional.'],
  ['logica','matematica raciocinio argumento conclusao','Lógica estuda regras de raciocínio e quando uma conclusão decorre de determinadas premissas. Um argumento válido não garante que as premissas sejam verdadeiras; garante que, se elas forem verdadeiras, a conclusão segue delas.'],
  // História e geografia
  ['revolucao industrial','historia maquinas fabricas trabalho seculo xviii','A Revolução Industrial começou na Grã-Bretanha no século XVIII e transformou a produção com máquinas, fábricas e novas fontes de energia. Ela aumentou a produção e acelerou a urbanização, mas também trouxe jornadas difíceis, desigualdades e mudanças profundas no trabalho.'],
  ['independencia do brasil','historia 1822 dom pedro imperio','A Independência do Brasil foi proclamada em 1822, com Dom Pedro, e rompeu os vínculos políticos com Portugal. O processo não significou mudanças sociais imediatas para toda a população: a escravidão continuou e muitas estruturas de desigualdade permaneceram.'],
  ['abolição','historia lei aurea 1888 escravidao brasil','A escravidão foi oficialmente abolida no Brasil em 13 de maio de 1888, pela Lei Áurea. A lei não veio acompanhada de políticas amplas de reparação, acesso à terra ou inclusão social, e os efeitos da escravidão continuam importantes para entender a sociedade brasileira.'],
  ['primeira guerra mundial','historia 1914 1918 europa conflito','A Primeira Guerra Mundial ocorreu de 1914 a 1918. Rivalidades entre potências, alianças militares, nacionalismos e disputas imperialistas contribuíram para o conflito. A guerra redesenhou fronteiras e teve consequências políticas e sociais profundas.'],
  ['segunda guerra mundial','historia 1939 1945 nazismo aliados','A Segunda Guerra Mundial ocorreu de 1939 a 1945 e envolveu países de vários continentes. Foi marcada pela agressão expansionista do Eixo, pelo Holocausto e por enormes perdas humanas. Terminou com a derrota do Eixo e contribuiu para a criação da ONU e para uma nova ordem internacional.'],
  ['onu','historia organizacao nacoes unidas paz cooperacao','A Organização das Nações Unidas foi criada em 1945, depois da Segunda Guerra Mundial. Seu objetivo inclui promover a paz e a segurança internacionais, a cooperação entre países, os direitos humanos e o desenvolvimento.'],
  ['democracia','politica cidadania voto direitos participacao','Democracia é uma forma de organização política em que o poder deve ter origem na participação do povo. Pode envolver eleições, direitos fundamentais, liberdade de expressão, pluralismo, instituições e limites ao poder. Não se resume apenas a votar.'],
  ['latitude longitude','geografia coordenadas paralelos meridianos','Latitude indica a posição ao norte ou ao sul da linha do Equador. Longitude indica a posição a leste ou a oeste do meridiano de Greenwich. Juntas, ajudam a localizar pontos na superfície terrestre.'],
  ['clima tempo','geografia meteorologia diferenca previsao','Tempo atmosférico é a condição do ar em um momento ou período curto, como chuva hoje. Clima é o padrão observado em uma região durante longos períodos, geralmente décadas. Um dia frio não contradiz necessariamente uma tendência de aquecimento global.'],
  ['continentes','geografia america africa europa asia oceania antartida','Em um modelo comum, consideramos seis continentes: América, África, Europa, Ásia, Oceania e Antártida. Algumas classificações dividem a América em América do Norte e América do Sul, chegando a sete.'],
  ['brasil','geografia pais america do sul brasilia estados','O Brasil fica na América do Sul e é o maior país do continente em área e população. Sua capital é Brasília, e o território está dividido em 26 estados e o Distrito Federal.'],
  // Linguagem e conhecimento
  ['metafora','portugues figura linguagem comparacao sentido figurado','Metáfora é uma figura de linguagem que aproxima duas ideias sem usar necessariamente uma palavra comparativa. Quando alguém diz “o tempo é um rio”, não está afirmando que o tempo é água: está sugerindo que ele flui continuamente.'],
  ['ironia','portugues figura linguagem sentido contrario','Ironia acontece quando a intenção de uma fala contrasta com seu sentido literal, muitas vezes para criticar ou provocar humor. O contexto e o tom ajudam a perceber quando alguém está sendo irônico.'],
  ['etimologia','portugues origem palavras linguistica','Etimologia é o estudo da origem e da história das palavras. Ela investiga como uma palavra surgiu, de quais línguas veio e como seu significado mudou ao longo do tempo.'],
  ['comunicacao','linguagem emissor receptor mensagem contexto','Comunicação é o processo de compartilhar informações, ideias ou sentimentos. Em um modelo simples há emissor, mensagem, meio e receptor, mas o contexto, o código e o retorno também influenciam a interpretação.'],
  ['pensamento critico','educacao evidencia fonte argumento vies','Pensamento crítico é analisar informações antes de aceitar uma conclusão. Isso envolve perguntar qual é a evidência, quem produziu a informação, se há outras explicações e se a fonte é confiável.'],
  ['metodo cientifico','ciencia hipotese experimento evidencia','O método científico reúne práticas para investigar perguntas sobre o mundo. Pode envolver observação, hipótese, testes, análise de dados e revisão por outras pessoas. Não é uma receita rígida: métodos variam conforme a área e a pergunta.'],
  ['inteligencia artificial','ia tecnologia modelos dados aprendizado maquina','Inteligência artificial é uma área da computação que cria sistemas capazes de realizar tarefas como reconhecer padrões, compreender linguagem ou gerar conteúdo. Muitos sistemas aprendem regularidades a partir de dados, mas podem errar e não entendem o mundo exatamente como uma pessoa.'],
  ['internet','tecnologia redes protocolo computadores web','A internet é uma rede mundial de redes de computadores que trocam dados usando protocolos, como TCP/IP. A Web é um dos serviços que funcionam sobre a internet, formado por páginas e aplicações acessadas por navegadores.'],
  ['senha segura','tecnologia ciberseguranca privacidade autenticacao','Uma senha segura deve ser longa, exclusiva para cada serviço e difícil de adivinhar. Um gerenciador de senhas ajuda a criar e guardar senhas diferentes. A autenticação em dois fatores acrescenta uma camada de proteção. Nunca compartilhe senhas em conversas.'],
  ['phishing','tecnologia golpe mensagem link fraude','Phishing é uma tentativa de enganar alguém para obter dados ou induzir uma ação, geralmente por mensagens ou páginas falsas. Desconfie de urgência, confira o endereço do site e não informe senhas por links recebidos inesperadamente.'],
  ['algoritmo','tecnologia programacao passos instrucao','Um algoritmo é uma sequência finita e organizada de passos para resolver um problema ou executar uma tarefa. Uma receita culinária é uma analogia simples: ela descreve etapas e condições para chegar a um resultado.'],
  ['programacao','tecnologia codigo linguagem computador','Programação é escrever instruções que um computador pode executar. Linguagens como JavaScript, Python e C oferecem formas diferentes de expressar algoritmos. Programar envolve decompor problemas, testar e corrigir erros.'],
  ['banco de dados','tecnologia informacao tabelas registros consulta','Banco de dados é um sistema organizado para armazenar, consultar e atualizar informações. Pode guardar dados em tabelas, documentos ou outros formatos, dependendo da necessidade.'],
  // Sociedade, arte e cotidiano
  ['economia','sociedade recursos producao consumo escassez','Economia estuda como pessoas e sociedades produzem, distribuem e consomem bens e serviços diante de recursos limitados. Ela analisa escolhas, incentivos, preços, trabalho e políticas públicas.'],
  ['inflacao','economia precos poder compra indice','Inflação é o aumento generalizado dos preços ao longo do tempo. Quando os preços sobem, a mesma quantia de dinheiro compra menos coisas. A inflação é medida por índices que acompanham cestas de produtos e serviços.'],
  ['direitos humanos','sociedade dignidade liberdade igualdade onu','Direitos humanos são direitos e liberdades fundamentais atribuídos a todas as pessoas, sem distinção. Incluem vida, liberdade, educação, saúde, igualdade e proteção contra discriminação e violência.'],
  ['cultura','sociedade costumes arte valores conhecimento','Cultura reúne conhecimentos, costumes, crenças, artes, valores, línguas e práticas compartilhadas por grupos humanos. Ela é dinâmica: muda com o tempo e também se transforma pelo contato entre sociedades.'],
  ['musica','arte ritmo melodia harmonia som','Música organiza sons e silêncios no tempo. Ritmo organiza durações e pulsações; melodia é uma sequência de notas percebida como uma linha musical; harmonia trata da combinação de sons simultâneos.'],
  ['pintura','arte cores desenho composicao imagem','Pintura é uma forma de arte visual que aplica pigmentos ou outros materiais sobre uma superfície. Cor, luz, composição, textura e perspectiva são recursos que artistas usam para criar efeitos e comunicar ideias.'],
  ['fotografia','arte luz camera imagem exposicao','Fotografia é a criação de imagens por meio da captação de luz. A exposição depende principalmente de abertura, tempo de exposição e sensibilidade ISO, que influenciam brilho, movimento e ruído.'],
  ['esporte','saude atividade fisica regras equipe competicao','Esporte reúne práticas físicas organizadas por regras, que podem envolver competição, cooperação, técnica e estratégia. Além do desempenho, a atividade física regular pode contribuir para saúde e bem-estar, respeitando limites e orientação adequada.'],
  ['sono','saude descanso memoria ritmo circadiano','O sono é um estado biológico essencial para o funcionamento do corpo e do cérebro. Ele participa da memória, da regulação emocional e da recuperação física. A necessidade varia com a idade; adolescentes geralmente precisam de mais sono que adultos.'],
  ['alimentacao equilibrada','saude nutricao nutrientes variedade','Uma alimentação equilibrada oferece variedade de alimentos e nutrientes em quantidades adequadas às necessidades da pessoa. Frutas, verduras, legumes, grãos, fontes de proteína e água podem fazer parte de uma rotina saudável. Necessidades individuais variam.'],
  ['amizade','convivencia respeito confianca apoio','Amizade é uma relação construída com convivência, confiança, respeito e apoio mútuo. Pessoas amigas podem ter opiniões diferentes; ouvir, conversar com honestidade e respeitar limites ajuda a cuidar da relação.'],
  ['emocoes','psicologia sentimentos nomear regular','Emoções são respostas que envolvem experiências subjetivas, reações do corpo e tendências de ação. Alegria, medo, tristeza, raiva e surpresa são exemplos. Nomear o que sentimos pode ajudar a entender necessidades e escolher como agir.'],
  ['tempo','fisica relogio medida duracao relatividade','Tempo é uma grandeza usada para ordenar acontecimentos e medir durações. Na vida cotidiana usamos relógios e calendários. Na física moderna, a relatividade mostra que medidas de tempo podem depender do movimento e da gravidade.'],
  ['universo','astronomia galaxias estrelas cosmologia','O Universo inclui espaço, tempo, matéria e energia. Ele contém bilhões de galáxias, cada uma com muitas estrelas. As observações indicam que o Universo está em expansão e que sua história começou há cerca de 13,8 bilhões de anos.'],

  // Ampliação: biologia, química, física, matemática, humanas, linguagem, tecnologia e cotidiano
  ["celula", "biologia unidade basica membrana citoplasma", "A célula é a menor unidade estrutural e funcional dos seres vivos. Ela pode realizar atividades como obter energia, produzir moléculas e responder ao ambiente. Em geral, possui membrana plasmática, citoplasma e material genético; células eucarióticas também têm núcleo organizado."],
  ["membrana plasmatica", "biologia celula permeabilidade seletiva fosfolipidios", "A membrana plasmática envolve a célula e controla a entrada e a saída de substâncias. Sua estrutura é formada principalmente por uma dupla camada de lipídios com proteínas. Por ser seletivamente permeável, permite algumas passagens e regula outras."],
  ["nucleo celular", "biologia dna cromossomos eucarionte", "O núcleo celular é uma estrutura das células eucarióticas que abriga a maior parte do DNA. Ele ajuda a organizar a atividade celular porque os genes contêm instruções usadas na produção de moléculas e no funcionamento da célula."],
  ["mitocondria", "biologia organela respiracao celular atp energia", "Mitocôndrias são organelas que participam da respiração celular aeróbia e da produção de ATP, uma molécula usada como fonte imediata de energia pelas células. Elas possuem material genético próprio e duas membranas."],
  ["ribossomo", "biologia organela sintese proteinas traducao", "Ribossomos são estruturas que produzem proteínas a partir das instruções trazidas pelo RNA mensageiro. Existem ribossomos livres no citoplasma e ligados ao retículo endoplasmático rugoso."],
  ["mitose", "biologia divisao celular cromossomos crescimento", "Mitose é a divisão do núcleo que, em condições usuais, origina duas células-filhas com o mesmo número de cromossomos da célula original. Ela é importante para crescimento, renovação e reparação de tecidos."],
  ["meiose", "biologia divisao celular gametas variabilidade genetica", "Meiose é um tipo de divisão celular que envolve duas divisões sucessivas e reduz à metade o número de cromossomos. Em animais, participa da formação de células reprodutivas. A recombinação e a distribuição dos cromossomos aumentam a variabilidade genética."],
  ["cromossomos", "biologia dna genes cromatina cariotipo", "Cromossomos são estruturas formadas por DNA associado a proteínas. Eles organizam e compactam o material genético. Cada espécie costuma ter um número característico de cromossomos nas células somáticas, embora existam variações."],
  ["gene", "biologia dna hereditariedade alelo caracteristica", "Um gene é uma sequência de DNA que contribui para a produção de um RNA funcional ou de uma proteína. Genes participam da hereditariedade, mas muitas características dependem da interação entre vários genes e o ambiente."],
  ["mutacao genetica", "biologia dna variacao alteracao gene", "Mutação é uma alteração no material genético. Ela pode surgir por erros na replicação do DNA ou pela ação de agentes mutagênicos. Seus efeitos variam: podem ser neutros, prejudiciais ou, em certos contextos, vantajosos."],
  ["alelos", "biologia genetica variantes gene dominante recessivo", "Alelos são versões diferentes de um mesmo gene, localizadas em posições correspondentes de cromossomos homólogos. Em alguns modelos simples, um alelo pode ser dominante sobre outro, mas muitas características não seguem uma herança tão simples."],
  ["sistema circulatorio", "biologia coracao sangue arterias veias", "O sistema circulatório transporta sangue pelo corpo. O coração funciona como uma bomba, as artérias levam sangue para fora do coração, as veias o trazem de volta e os capilares permitem trocas de gases e nutrientes com os tecidos."],
  ["sistema nervoso", "biologia cerebro neuronios impulsos nervosos", "O sistema nervoso recebe informações, integra sinais e coordena respostas. O cérebro, a medula espinhal e os nervos participam desse sistema. Neurônios transmitem sinais elétricos e químicos, permitindo comunicação rápida entre regiões do corpo."],
  ["hormonios", "biologia endocrino glandulas mensageiros quimicos", "Hormônios são mensageiros químicos produzidos por células ou glândulas. Eles circulam pelo corpo ou atuam localmente e regulam processos como crescimento, metabolismo, reprodução e resposta ao estresse."],
  ["enzimas", "biologia proteinas catalisadores reacoes quimicas", "Enzimas são moléculas, geralmente proteínas, que aceleram reações químicas sem serem consumidas no processo. Cada enzima atua melhor em determinadas condições, como faixa de temperatura e pH, e costuma reconhecer substratos específicos."],
  ["digestao", "biologia sistema digestorio nutrientes intestino", "Digestão é o conjunto de processos que transforma alimentos em moléculas menores que podem ser absorvidas. Ela envolve ações mecânicas e químicas na boca, no estômago e no intestino. Os nutrientes absorvidos passam para o sangue ou para a linfa."],
  ["ciclo do nitrogenio", "biologia ecologia nitrogenio rhizobium nitrificacao desnitrificacao", "O ciclo do nitrogênio descreve a circulação desse elemento entre atmosfera, solo, água e seres vivos. Bactérias podem fixar o nitrogênio atmosférico, realizar nitrificação e desnitrificação. Plantas absorvem principalmente nitrato e amônio, e os animais obtêm nitrogênio pela alimentação."],
  ["eutrofizacao", "biologia ecologia agua algas nutrientes fosforo nitrogenio", "Eutrofização é o enriquecimento excessivo da água por nutrientes, especialmente compostos de nitrogênio e fósforo. Isso pode favorecer crescimento intenso de algas e cianobactérias. Quando a matéria orgânica se decompõe, o oxigênio dissolvido pode diminuir e prejudicar organismos aquáticos."],
  ["bioma", "biologia geografia ecossistema vegetacao fauna", "Bioma é uma grande região ecológica caracterizada por condições de clima, vegetação e conjuntos de seres vivos. No Brasil, exemplos importantes são Amazônia, Cerrado, Caatinga, Mata Atlântica, Pantanal e Pampa."],
  ["biodiversidade", "biologia ecologia especies genetica ecossistemas", "Biodiversidade é a variedade da vida, incluindo diversidade genética, de espécies e de ecossistemas. Ela contribui para o funcionamento dos ambientes e para serviços como polinização, formação do solo e regulação da água."],
  ["selecao natural", "biologia evolucao darwin adaptacao hereditariedade", "Seleção natural ocorre quando indivíduos com características hereditárias diferentes deixam quantidades diferentes de descendentes em determinado ambiente. Ao longo das gerações, características que aumentam o sucesso reprodutivo podem ficar mais frequentes na população."],
  ["tabela periodica", "quimica elementos grupos periodos numero atomico", "A tabela periódica organiza os elementos químicos em ordem crescente de número atômico. Elementos de uma mesma coluna costumam apresentar propriedades químicas semelhantes porque têm configurações parecidas na camada mais externa de elétrons."],
  ["ligacao ionica", "quimica eletrons cations anions sal", "Ligação iônica é a atração elétrica entre íons de cargas opostas. Em muitos casos, ocorre transferência de elétrons entre átomos, formando cátions e ânions. Compostos iônicos, como o cloreto de sódio, organizam-se em redes cristalinas."],
  ["ligacao covalente", "quimica compartilhamento eletrons moleculas", "Ligação covalente ocorre quando átomos compartilham pares de elétrons. É comum entre elementos não metálicos e participa da formação de moléculas como água, gás carbônico e metano."],
  ["ligacao metalica", "quimica metais eletrons deslocalizados condutividade", "Ligação metálica é a interação entre átomos em uma estrutura de metal, na qual elétrons podem ficar deslocalizados. Esse modelo ajuda a explicar propriedades como condutividade elétrica, brilho e capacidade de deformação dos metais."],
  ["acidos e bases", "quimica arrhenius bronsted ph neutralizacao", "Ácidos e bases podem ser definidos por diferentes teorias. Pela definição de Arrhenius, ácidos aumentam a concentração de H⁺ em água e bases aumentam a de OH⁻. Em uma neutralização, ácido e base reagem e podem formar sal e água."],
  ["ph", "quimica acidez basicidade escala hidrogenio", "pH é uma medida relacionada à acidez de uma solução aquosa. Em uma escala simplificada a 25 °C, pH abaixo de 7 indica meio ácido, pH 7 é neutro e acima de 7 indica meio básico. A escala é logarítmica, então uma unidade representa mudança de dez vezes na atividade de H⁺."],
  ["mol", "quimica quantidade materia avogadro particulas", "Mol é a unidade do Sistema Internacional para quantidade de matéria. Um mol contém exatamente 6,02214076 × 10²³ entidades elementares, como átomos, moléculas ou íons. Ele permite relacionar a quantidade microscópica de partículas com medidas macroscópicas."],
  ["massa molar", "quimica mol gramas tabela periodica", "Massa molar é a massa de um mol de uma substância, geralmente expressa em gramas por mol. Para uma molécula, somamos as massas atômicas de todos os átomos presentes em sua fórmula."],
  ["estequiometria", "quimica reagentes produtos proporcao mol balanceamento", "Estequiometria estuda as proporções entre reagentes e produtos de uma reação química. Primeiro, a equação precisa estar balanceada; depois, os coeficientes indicam as proporções em mol que permitem calcular massas ou quantidades de substâncias."],
  ["balanceamento quimico", "quimica equacao conservacao massa coeficientes", "Balancear uma equação química significa ajustar os coeficientes para que o número de átomos de cada elemento seja igual nos reagentes e nos produtos. Isso representa a conservação dos átomos durante uma reação química."],
  ["reacao quimica", "quimica reagentes produtos transformacao materia", "Uma reação química transforma substâncias iniciais, chamadas reagentes, em novas substâncias, chamadas produtos. Os átomos são reorganizados por quebra e formação de ligações; não são simplesmente criados ou destruídos em uma reação química comum."],
  ["oxidacao e reducao", "quimica redox eletrons numero oxidacao pilha", "Oxidação é a perda de elétrons e redução é o ganho de elétrons. Esses processos acontecem juntos em reações de oxirredução. O agente redutor doa elétrons e sofre oxidação; o agente oxidante recebe elétrons e sofre redução."],
  ["pilha eletroquimica", "quimica eletroquimica anodo catodo eletricidade redox", "Uma pilha transforma energia química de uma reação espontânea em energia elétrica. Na pilha, a oxidação ocorre no ânodo e a redução no cátodo. Os elétrons percorrem o circuito externo do ânodo para o cátodo."],
  ["eletrolise", "quimica eletroquimica corrente reacao nao espontanea", "Eletrólise usa energia elétrica para provocar uma reação química que não ocorreria espontaneamente nas mesmas condições. Ela é usada, por exemplo, na produção de certas substâncias e no revestimento de objetos com metais."],
  ["funcoes organicas", "quimica organica alcool fenol eter aldeido cetona acido ester", "Funções orgânicas são grupos de compostos que apresentam características estruturais e químicas semelhantes. Entre elas estão álcool, fenol, éter, aldeído, cetona, ácido carboxílico, éster, amina e amida. Identificar o grupo funcional ajuda a reconhecer propriedades e reações."],
  ["isomeria", "quimica organica isomeros formula molecular funcao cadeia posicao", "Isomeria ocorre quando compostos têm a mesma fórmula molecular, mas estruturas diferentes. Na isomeria constitucional, muda a ligação entre os átomos, como na isomeria de cadeia, posição ou função. Na estereoisomeria, a conectividade é a mesma, mas a disposição espacial muda."],
  ["esterificacao", "quimica organica acido carboxilico alcool ester agua", "Esterificação é uma reação em que, de forma comum, um ácido carboxílico reage com um álcool e forma um éster e água. Muitos ésteres têm aromas característicos e também são importantes na produção de materiais e compostos orgânicos."],
  ["saponificacao", "quimica organica triglicerideos base sabao hidrolise", "Saponificação é a reação de gorduras ou óleos com uma base forte, como hidróxido de sódio ou de potássio. Ela produz glicerol e sais de ácidos graxos, que são os sabões. A parte apolar do sabão interage com gordura e a parte iônica interage com água."],
  ["forcas intermoleculares", "quimica polaridade dipolo dipolo ligacao hidrogenio london", "Forças intermoleculares são atrações entre moléculas. Incluem forças de dispersão de London, interações dipolo-dipolo e ligações de hidrogênio. Em geral, influenciam propriedades como ponto de ebulição, ponto de fusão e solubilidade."],
  ["densidade", "quimica fisica massa volume flutuar", "Densidade é a razão entre massa e volume: d = m/V. Para uma mesma substância, ela pode variar com temperatura e pressão. Comparar densidades ajuda a entender por que alguns materiais flutuam em certos líquidos."],
  ["misturas", "quimica homogenea heterogenea solucao fases", "Mistura reúne duas ou mais substâncias sem formar necessariamente uma nova substância. Misturas homogêneas apresentam uma única fase visível, como água com sal dissolvido; misturas heterogêneas apresentam duas ou mais fases, como água e óleo."],
  ["separacao de misturas", "quimica filtracao decantacao destilacao centrifugacao flotacao", "Métodos de separação aproveitam diferenças físicas entre os componentes de uma mistura. Filtração separa sólido de fluido, decantação usa diferenças de densidade, destilação explora diferenças de ponto de ebulição, centrifugação acelera a separação e flotação usa diferenças de interação com o fluido."],
  ["solubilidade", "quimica soluto solvente dissolucao temperatura", "Solubilidade é a quantidade máxima de soluto que pode se dissolver em certa quantidade de solvente, sob condições definidas de temperatura e pressão. A dissolução depende da natureza das substâncias e das condições do sistema."],
  ["concentracao de solucoes", "quimica molaridade massa volume soluto solvente", "Concentração indica quanto soluto existe em determinada quantidade de solução ou solvente. A concentração comum pode ser expressa em gramas por litro; a molaridade é a quantidade de matéria do soluto dividida pelo volume da solução em litros."],
  ["carbono ciclo", "quimica biologia atmosfera fotossintese combustiveis", "O ciclo do carbono descreve as trocas de carbono entre atmosfera, oceanos, solo, rochas e seres vivos. Fotossíntese retira CO₂ do ar, enquanto respiração, decomposição e combustão podem devolvê-lo. Atividades humanas alteram o equilíbrio desse ciclo."],
  ["movimento uniforme", "fisica cinemática velocidade constante espaco tempo", "No movimento uniforme, a velocidade permanece constante e o móvel percorre distâncias iguais em intervalos de tempo iguais. Em uma trajetória retilínea, a posição pode ser descrita por s = s₀ + vt."],
  ["velocidade media", "fisica deslocamento intervalo tempo unidade", "Velocidade média é o deslocamento dividido pelo intervalo de tempo. Já a rapidez média costuma usar a distância total percorrida dividida pelo tempo. Em uma viagem com retornos, essas duas medidas podem ser diferentes."],
  ["aceleracao", "fisica variacao velocidade tempo movimento", "Aceleração mede a variação da velocidade ao longo do tempo. Pode ocorrer quando o objeto aumenta ou diminui a rapidez ou muda de direção. No Sistema Internacional, sua unidade é metro por segundo ao quadrado."],
  ["leis de newton", "fisica inercia dinamica acao reacao forca", "As leis de Newton relacionam força e movimento. A primeira trata da inércia; a segunda afirma que a força resultante é igual à massa vezes a aceleração; a terceira diz que forças de interação aparecem em pares de mesma intensidade e sentidos opostos, atuando em corpos diferentes."],
  ["energia cinetica", "fisica movimento massa velocidade trabalho", "Energia cinética é a energia associada ao movimento. Para um corpo de massa m e rapidez v, em mecânica clássica, ela é dada por Ec = mv²/2. Quanto maior a massa ou a velocidade, maior a energia cinética."],
  ["energia potencial", "fisica gravitacional elastica altura mola", "Energia potencial está associada à posição ou à configuração de um sistema. Exemplos são a energia potencial gravitacional, relacionada à altura em um campo gravitacional, e a energia potencial elástica, armazenada quando uma mola é deformada."],
  ["trabalho fisica", "fisica forca deslocamento energia joule", "Em física, trabalho é a transferência de energia associada à ação de uma força durante um deslocamento. Para uma força constante, vale W = F·d·cos(θ), em que θ é o ângulo entre força e deslocamento."],
  ["potencia fisica", "fisica energia tempo watts trabalho", "Potência mede a rapidez com que energia é transferida ou trabalho é realizado. É calculada pela energia ou trabalho dividido pelo intervalo de tempo. Sua unidade no Sistema Internacional é o watt."],
  ["calor e temperatura", "fisica termologia energia termometro equilibrio", "Temperatura está relacionada ao estado térmico de um sistema e à distribuição de energia microscópica de suas partículas. Calor é energia transferida entre sistemas por diferença de temperatura. Portanto, calor e temperatura não são a mesma coisa."],
  ["termodinamica", "fisica calor energia interna trabalho maquinas termicas", "Termodinâmica estuda relações entre calor, trabalho, temperatura e energia interna. A primeira lei expressa a conservação de energia; a segunda mostra que processos naturais têm direção e que a entropia total tende a aumentar em sistemas isolados."],
  ["pressao", "fisica forca area pascal fluidos", "Pressão é a força perpendicular distribuída por unidade de área: p = F/A. Em fluidos em repouso, a pressão aumenta com a profundidade, dependendo também da densidade do fluido e da gravidade."],
  ["empuxo", "fisica arquimedes flutuacao liquido volume", "Empuxo é a força vertical para cima exercida por um fluido sobre um corpo imerso. Pelo princípio de Arquimedes, seu valor é igual ao peso do fluido deslocado. Isso ajuda a explicar a flutuação de barcos e outros objetos."],
  ["reflexao da luz", "fisica optica espelho incidencia reflexao", "Reflexão da luz ocorre quando a luz atinge uma superfície e retorna ao meio de origem. Na reflexão regular em uma superfície lisa, o ângulo de reflexão é igual ao ângulo de incidência, medidos em relação à normal."],
  ["refracao da luz", "fisica optica indice refracao lente velocidade", "Refração é a mudança de direção e velocidade da luz ao passar de um meio para outro com índice de refração diferente. Esse fenômeno explica, por exemplo, por que um objeto parcialmente mergulhado na água parece deslocado."],
  ["inducao eletromagnetica", "fisica faraday fluxo magnetico corrente", "Indução eletromagnética é a produção de força eletromotriz quando o fluxo magnético através de um circuito varia. Esse princípio está presente em geradores elétricos, transformadores e carregadores por indução."],
  ["som", "fisica ondas frequencia amplitude timbre audicao", "Som é uma onda mecânica produzida por vibrações e que precisa de um meio material para se propagar. Frequência está relacionada à altura percebida, amplitude à intensidade e o formato da onda ao timbre."],
  ["fracao", "matematica numerador denominador parte inteiro", "Fração representa uma ou mais partes de um todo dividido em partes iguais. O numerador indica quantas partes são consideradas e o denominador em quantas partes iguais o todo foi dividido. Frações diferentes podem representar o mesmo valor."],
  ["potenciacao", "matematica potencia base expoente multiplicacao", "Potenciação representa multiplicações repetidas de um mesmo fator. Em aⁿ, a é a base e n é o expoente. Por exemplo, 2³ significa 2 × 2 × 2, que vale 8."],
  ["radiciacao", "matematica raiz quadrada indice radicando", "Radiciação é a operação inversa da potenciação em casos apropriados. A raiz quadrada de 25 é 5 porque 5² = 25. O número dentro do radical é o radicando e o número que indica o tipo de raiz é o índice."],
  ["funcao matematica", "matematica dominio contradominio imagem variavel", "Função é uma relação que associa cada elemento de um conjunto de entrada a exatamente um elemento de um conjunto de saída. O domínio reúne as entradas permitidas, e a imagem contém os resultados que a função realmente assume."],
  ["funcao afim", "matematica primeiro grau reta coeficiente angular", "Função afim tem forma f(x) = ax + b. Seu gráfico é uma reta. O coeficiente a determina a inclinação e b indica onde a reta cruza o eixo vertical. Se a é positivo, a função cresce; se é negativo, decresce."],
  ["funcao quadratica", "matematica segundo grau parabola delta raizes", "Função quadrática tem forma f(x) = ax² + bx + c, com a diferente de zero. Seu gráfico é uma parábola. O sinal de a indica se ela tem concavidade para cima ou para baixo, e o discriminante ajuda a determinar as raízes reais."],
  ["teorema de pitagoras", "matematica triangulo retangulo hipotenusa catetos", "O teorema de Pitágoras afirma que, em um triângulo retângulo, o quadrado da hipotenusa é igual à soma dos quadrados dos catetos: a² = b² + c². Ele relaciona os comprimentos dos três lados."],
  ["trigonometria", "matematica seno cosseno tangente triangulo angulo", "Trigonometria estuda relações entre ângulos e lados de triângulos e também funções periódicas. No triângulo retângulo, seno é cateto oposto sobre hipotenusa, cosseno é cateto adjacente sobre hipotenusa e tangente é oposto sobre adjacente."],
  ["juros simples", "matematica financas capital taxa tempo rendimento", "Juros simples são calculados sempre sobre o capital inicial. A fórmula é J = C·i·t, em que C é o capital, i é a taxa por período e t é o número de períodos. O montante é o capital somado aos juros."],
  ["juros compostos", "matematica financas juros sobre juros capitalizacao montante", "Nos juros compostos, os juros de cada período são incorporados ao saldo e passam a render juros nos períodos seguintes. O montante é M = C(1+i)ⁿ, quando a taxa i é constante e compatível com o número de períodos n."],
  ["estatistica", "matematica dados frequencia amostra populacao", "Estatística reúne métodos para coletar, organizar, analisar e interpretar dados. Ela usa medidas como média, mediana e moda, além de gráficos e medidas de dispersão. Uma amostra bem escolhida ajuda a estudar uma população maior."],
  ["mediana", "matematica estatistica valor central ordenar dados", "Mediana é o valor central de um conjunto de dados depois de ordená-los. Se houver quantidade par de valores, é a média dos dois valores centrais. Ela é menos sensível a valores extremos do que a média aritmética."],
  ["moda estatistica", "matematica frequencia valor mais comum dados", "Moda é o valor que aparece com maior frequência em um conjunto de dados. Um conjunto pode ter uma moda, mais de uma moda ou nenhuma moda, caso todos os valores apareçam com a mesma frequência."],
  ["feudalismo", "historia idade media senhores feudais servidao feudos", "Feudalismo é um termo usado para descrever relações políticas, econômicas e sociais comuns em partes da Europa medieval. A sociedade era marcada pela posse da terra, relações de dependência e trabalho camponês. O sistema variou conforme a região e o período."],
  ["renascimento", "historia arte ciencia humanismo europa idade moderna", "O Renascimento foi um movimento cultural que se desenvolveu na Europa, especialmente entre os séculos XIV e XVI. Valorizou referências da Antiguidade clássica, o humanismo, a observação da natureza e novas técnicas artísticas e científicas."],
  ["iluminismo", "historia filosofia razao liberdade sec xviii", "O Iluminismo foi um movimento intelectual do século XVIII que valorizou razão, debate e crítica à autoridade tradicional. Ideias iluministas influenciaram discussões sobre direitos, constituições, soberania e organização dos governos."],
  ["revolucao francesa", "historia 1789 liberdade igualdade burguesia monarquia", "A Revolução Francesa começou em 1789 e derrubou estruturas do Antigo Regime na França. Envolveu crise fiscal, desigualdades sociais e disputas políticas. Seus acontecimentos difundiram ideias de cidadania e direitos, mas também incluíram violência e conflitos internos."],
  ["guerra fria", "historia estados unidos uniao sovietica capitalismo socialismo", "Guerra Fria foi a rivalidade política, militar, econômica e ideológica entre Estados Unidos e União Soviética após a Segunda Guerra Mundial. As potências evitaram uma guerra direta em grande escala, mas disputaram influência e participaram de conflitos indiretos."],
  ["ditadura militar no brasil", "historia brasil 1964 1985 autoritarismo censura", "A ditadura militar brasileira durou de 1964 a 1985. O período foi marcado por restrições a direitos políticos, censura, perseguição e graves violações de direitos humanos, além de mudanças econômicas e resistência de diferentes setores da sociedade."],
  ["constituicao de 1988", "brasil cidadania direitos fundamentais redemocratizacao", "A Constituição Federal de 1988 foi promulgada durante a redemocratização do Brasil. Ela estabelece direitos e garantias fundamentais, organiza os poderes e define princípios do Estado brasileiro. Por sua ênfase em direitos, é conhecida como Constituição Cidadã."],
  ["cidadania", "sociedade direitos deveres participacao democracia", "Cidadania envolve direitos, deveres e participação na vida coletiva. Inclui votar, acompanhar decisões públicas, respeitar direitos de outras pessoas e participar de debates e ações que afetam a comunidade."],
  ["globalizacao", "geografia economia cultura comercio tecnologia fluxos", "Globalização é a intensificação das conexões entre diferentes regiões do mundo por meio de comércio, investimentos, migrações, informação e cultura. Ela aproxima sociedades, mas seus benefícios e custos são distribuídos de maneira desigual."],
  ["urbanizacao", "geografia cidades populacao infraestrutura metropolizacao", "Urbanização é o crescimento da proporção da população que vive em áreas urbanas. Pode envolver expansão das cidades, migração e mudanças no trabalho. Quando ocorre sem planejamento adequado, pode ampliar problemas de moradia, mobilidade e saneamento."],
  ["placas tectonicas", "geografia geologia terremoto vulcao deriva continental", "A litosfera terrestre é dividida em placas tectônicas que se movimentam lentamente sobre materiais mais deformáveis do manto superior. O movimento e a interação entre placas ajudam a explicar terremotos, vulcões e a formação de montanhas."],
  ["biomas brasileiros", "geografia amazonia cerrado caatinga pantanal pampa mata atlantica", "Os seis grandes biomas brasileiros são Amazônia, Cerrado, Caatinga, Mata Atlântica, Pantanal e Pampa. Cada um possui condições ambientais e biodiversidade próprias e enfrenta pressões diferentes, como desmatamento, queimadas e mudança no uso da terra."],
  ["bacia hidrografica", "geografia rios afluentes divisor aguas drenagem", "Bacia hidrográfica é a área em que a água da chuva escoa para um mesmo rio principal e seus afluentes. Seus limites são definidos por divisores de água, geralmente áreas mais elevadas do relevo."],
  ["escala cartografica", "geografia mapa distancia proporcao legenda", "Escala cartográfica expressa a relação entre uma distância no mapa e a distância correspondente no terreno. Em escala 1:100.000, por exemplo, um centímetro no mapa representa 100.000 centímetros no terreno, ou um quilômetro."],
  ["transicao demografica", "geografia populacao natalidade mortalidade envelhecimento", "Transição demográfica é o processo histórico em que taxas de mortalidade e natalidade mudam. Em muitos países, primeiro cai a mortalidade e depois a natalidade, levando a fases de crescimento populacional e, mais tarde, ao envelhecimento da população."],
  ["matriz energetica", "geografia energia fontes combustiveis renovaveis", "Matriz energética representa o conjunto de fontes usadas para atender à demanda de energia de uma sociedade. Pode incluir petróleo, gás, carvão, biomassa, hidrelétrica, solar e eólica. A matriz elétrica considera especificamente a geração de eletricidade."],
  ["agronegocio", "geografia economia agricultura pecuaria cadeia produtiva", "Agronegócio reúne atividades ligadas à produção agropecuária e suas cadeias, como fornecimento de insumos, transporte, processamento e comercialização. Ele tem grande importância econômica, mas seus impactos sociais e ambientais dependem das práticas adotadas."],
  ["tese redacao", "portugues enem argumento ponto de vista introducao", "Em uma redação argumentativa, a tese é a ideia central que o autor pretende defender. Uma boa tese responde ao tema proposto e apresenta um posicionamento claro, que será desenvolvido por argumentos ao longo do texto."],
  ["argumentacao", "portugues redacao justificativa evidencia repertorio", "Argumentar é apresentar razões e evidências para sustentar uma ideia. Uma argumentação consistente explica a relação entre o exemplo usado e a tese, em vez de apenas citar uma frase, um autor ou uma informação."],
  ["coesao textual", "portugues conectivos referencia progressao ideias", "Coesão textual é a ligação entre partes de um texto. Pode ser construída por conectivos, pronomes, retomadas de termos e relações de sentido. Ela ajuda o leitor a acompanhar como as ideias se conectam."],
  ["coerencia textual", "portugues sentido logica contradicao organizacao", "Coerência é a construção de sentido de um texto. As ideias precisam manter relações compreensíveis entre si, respeitar o contexto e evitar contradições sem explicação. Um texto pode ter conectivos e ainda assim não ser coerente."],
  ["concordancia verbal", "portugues gramatica sujeito verbo plural singular", "Concordância verbal é a relação entre o verbo e o sujeito. Em regra, o verbo concorda em número e pessoa com o núcleo do sujeito: “as pessoas estudam” e “a pessoa estuda”. Há casos especiais definidos pela gramática."],
  ["crase", "portugues gramatica a fusao preposicao artigo", "Crase é a fusão da preposição “a” com outro “a”, geralmente o artigo feminino “a” ou o início de certos pronomes. O acento grave indica essa fusão, como em “fui à escola”. Não ocorre antes de todo substantivo feminino."],
  ["generos textuais", "portugues narracao artigo noticia carta receita", "Gêneros textuais são formas relativamente reconhecíveis de comunicação usadas em situações sociais. Notícia, carta, receita, artigo de opinião, crônica e relatório têm objetivos, estruturas e linguagens diferentes."],
  ["interpretacao de texto", "portugues leitura inferencia contexto ideia central", "Interpretar um texto envolve identificar informações explícitas, inferir sentidos, reconhecer a ideia central e observar como linguagem e contexto produzem significado. É importante distinguir o que o texto afirma daquilo que o leitor apenas supõe."],
  ["repertorio sociocultural", "enem redacao citacao filosofia historia lei exemplo", "Repertório sociocultural é o conjunto de conhecimentos relevantes que podem ajudar a analisar um tema, como referências históricas, científicas, filosóficas, artísticas ou legais. No texto, a referência precisa ser explicada e conectada ao argumento."],
  ["malware", "tecnologia seguranca virus trojan ransomware software malicioso", "Malware é um programa ou código criado para realizar ações prejudiciais, como roubar dados, danificar arquivos ou controlar dispositivos. Vírus, cavalos de Troia, spyware e ransomware são categorias de malware. Atualizações e downloads de fontes confiáveis ajudam na proteção."],
  ["criptografia", "tecnologia seguranca cifragem chave dados privacidade", "Criptografia transforma informações em uma forma que só pode ser lida por quem possui a chave adequada. Ela protege dados em trânsito e armazenados. Em sistemas modernos, algoritmos e gestão correta das chaves são essenciais para a segurança."],
  ["autenticacao em dois fatores", "tecnologia seguranca 2fa codigo aplicativo conta", "Autenticação em dois fatores acrescenta uma segunda prova de identidade além da senha, como um código temporário ou uma chave de segurança. Isso dificulta invasões quando uma senha é descoberta, embora nenhum método elimine todos os riscos."],
  ["cookie navegador", "internet web rastreamento sessao preferencias privacidade", "Cookies são pequenos dados que um site armazena no navegador. Podem manter uma sessão conectada, lembrar preferências ou ajudar a medir uso. Alguns também são usados para rastreamento, por isso controles de privacidade e consentimento são importantes."],
  ["html css javascript", "programacao web estrutura estilo interatividade navegador", "HTML estrutura o conteúdo de uma página, CSS controla sua apresentação visual e JavaScript adiciona comportamento e interatividade. Juntos, esses recursos formam a base de muitos sites e aplicações web."],
  ["sistema operacional", "tecnologia computador kernel processos arquivos memoria", "Sistema operacional é o software que gerencia os recursos de um dispositivo e oferece serviços aos programas. Ele coordena memória, processos, arquivos, dispositivos e interação com o usuário. Exemplos incluem Linux, Windows, Android e macOS."],
  ["hardware e software", "tecnologia computador componentes programas sistema", "Hardware é a parte física de um sistema computacional, como processador, memória, tela e teclado. Software é o conjunto de programas e instruções que fazem o hardware executar tarefas."],
  ["computacao em nuvem", "tecnologia internet servidores armazenamento servicos", "Computação em nuvem é o uso de recursos computacionais fornecidos por servidores acessados pela rede, como armazenamento, bancos de dados e processamento. Facilita acesso e escalabilidade, mas depende de conexão, segurança e políticas do serviço."],
  ["inteligencia artificial generativa", "tecnologia ia modelos linguagem imagens vies alucinacao", "IA generativa é um tipo de inteligência artificial que produz conteúdo, como texto, imagens, áudio ou código, a partir de padrões aprendidos em dados. Ela pode ser útil, mas também pode gerar erros convincentes, reproduzir vieses ou apresentar informações inventadas."],
  ["fake news", "sociedade internet desinformacao boato verificacao fontes", "Desinformação é conteúdo falso ou enganoso divulgado de forma intencional para confundir ou influenciar. Antes de compartilhar uma informação, vale verificar a fonte original, a data, outras confirmações independentes e se imagem ou vídeo foi tirado de contexto."],
  ["lgpd", "brasil lei geral protecao dados pessoais privacidade", "A Lei Geral de Proteção de Dados Pessoais (LGPD) estabelece regras para o tratamento de dados pessoais no Brasil. Ela prevê princípios como finalidade, necessidade, transparência e segurança, além de direitos para os titulares dos dados."],
  ["acessibilidade digital", "tecnologia inclusao leitor tela contraste teclado", "Acessibilidade digital busca permitir que pessoas com diferentes capacidades usem sites, aplicativos e conteúdos. Boas práticas incluem texto alternativo em imagens, navegação por teclado, contraste adequado, legendas e estrutura semântica."],
  ["pib", "economia produto interno bruto producao pais", "Produto Interno Bruto (PIB) é o valor monetário dos bens e serviços finais produzidos dentro de um território em determinado período. É um indicador de atividade econômica, mas não mede sozinho distribuição de renda, qualidade de vida ou sustentabilidade."],
  ["impostos", "economia tributos estado arrecadacao servicos publicos", "Impostos são tributos cobrados pelo poder público sem uma contraprestação individual direta. A arrecadação financia políticas e serviços públicos. No Brasil, existem tributos federais, estaduais e municipais com regras diferentes."],
  ["orcamento pessoal", "financas renda despesas planejamento poupanca", "Orçamento pessoal é o registro e planejamento de receitas e despesas. Ele ajuda a entender para onde o dinheiro vai, priorizar necessidades e planejar objetivos. Uma prática simples é anotar gastos, separar despesas fixas e variáveis e revisar o plano regularmente."],
  ["consumo consciente", "sociedade sustentabilidade compras residuos recursos", "Consumo consciente considera os impactos sociais, ambientais e econômicos das escolhas de compra e uso. Pode envolver evitar desperdício, reparar e reutilizar produtos, avaliar necessidade e durabilidade e descartar resíduos corretamente."],
  ["sustentabilidade", "sociedade ambiente economia futuro recursos", "Sustentabilidade envolve atender às necessidades atuais sem comprometer a capacidade das gerações futuras de atender às próprias necessidades. Costuma considerar dimensões ambientais, sociais e econômicas, que precisam ser avaliadas em conjunto."],
  ["voluntariado", "sociedade cidadania solidariedade comunidade participacao", "Voluntariado é a participação livre e não remunerada em atividades de interesse público ou comunitário. Pode fortalecer redes de apoio e contribuir com causas sociais, desde que respeite as pessoas atendidas e as necessidades reais da comunidade."],
  ["bullying", "sociedade escola intimidacao repeticao desequilibrio poder", "Bullying é uma forma de violência repetida em que existe desequilíbrio de poder e uma pessoa ou grupo agride, humilha ou exclui outra pessoa. Não é uma brincadeira quando causa sofrimento. É importante procurar um adulto de confiança e apoio da escola."],
  ["empatia", "sociedade psicologia perspectiva escuta respeito", "Empatia é a capacidade de tentar compreender a perspectiva e os sentimentos de outra pessoa. Não significa concordar com tudo, mas ouvir com respeito e considerar como nossas ações podem afetar os outros."],
  ["sono adolescente", "saude adolescencia descanso memoria rotina", "Durante a adolescência, o sono é importante para aprendizagem, memória, humor e desenvolvimento. Recomendações gerais costumam indicar cerca de oito a dez horas por noite para adolescentes, embora necessidades individuais variem."],
  ["primeiros socorros", "saude emergencia seguranca ajuda profissional", "Primeiros socorros são cuidados iniciais prestados a alguém que sofreu acidente ou mal súbito até a chegada de ajuda especializada. A prioridade é garantir a segurança do local e chamar o serviço de emergência. Não se deve realizar procedimentos para os quais não se tem treinamento."],

  // Conceitos fundamentais de ciência e natureza
  ["ciencia", "conhecimento investigacao observacao metodo evidencias pesquisa", "Ciência é uma forma organizada de produzir conhecimento sobre o mundo por meio de observações, perguntas, hipóteses, testes e análise de evidências. As áreas científicas usam métodos diferentes, e explicações podem ser revistas quando surgem dados melhores."],
  ["materia", "fisica quimica massa volume substancia corpo", "Matéria é tudo aquilo que possui massa e ocupa espaço. Ela pode existir em diferentes estados físicos, como sólido, líquido e gasoso, e é formada por partículas. A composição e a organização dessas partículas ajudam a explicar as propriedades dos materiais."],
  ["energia", "fisica capacidade realizar trabalho transformacao conservacao", "Energia é uma grandeza física associada à capacidade de produzir transformações. Pode aparecer como energia cinética, potencial, térmica, química, elétrica e outras formas. A energia pode ser transferida e transformada; em um sistema isolado, a quantidade total se conserva."],
  ["forca", "fisica interacao movimento newton vetor dinamica", "Força é uma interação capaz de alterar o movimento de um corpo ou deformá-lo. É uma grandeza vetorial, com intensidade, direção e sentido. Na mecânica de Newton, a força resultante está relacionada à massa e à aceleração do corpo."],
  ["ecologia", "biologia ambiente populacoes comunidades ecossistemas relacoes", "Ecologia é a área da biologia que estuda as relações dos seres vivos entre si e com o ambiente. Investiga organismos, populações, comunidades e ecossistemas, incluindo fluxo de energia e ciclos da matéria."],
  ["clima", "geografia meteorologia media longo prazo temperatura precipitacao", "Clima é o padrão das condições atmosféricas de uma região observado ao longo de períodos longos, geralmente décadas. Considera médias e variações de temperatura, chuva, umidade e ventos. Não é a mesma coisa que o tempo de um dia específico."],
  ["tempo atmosferico", "geografia meteorologia previsao chuva temperatura vento curto prazo", "Tempo atmosférico é o estado da atmosfera em um lugar e momento, incluindo temperatura, chuva, vento, umidade e nebulosidade. Pode mudar de uma hora para outra; a previsão do tempo estima como essas condições devem evoluir nos próximos dias."],

  // Pessoas e pensadores para cultura geral e repertório histórico-científico
  ["isaac newton", "cientista fisico matematica gravidade leis movimento", "Isaac Newton foi um físico e matemático inglês do século XVII. Formulou leis fundamentais do movimento e a lei da gravitação universal, que ajudaram a explicar movimentos na Terra e no espaço. Também fez contribuições importantes para a matemática e a óptica."],
  ["albert einstein", "cientista fisica relatividade energia massa e mc2", "Albert Einstein foi um físico do século XX, conhecido especialmente pela teoria da relatividade. Sua relação E = mc² expressa a equivalência entre massa e energia. Suas ideias transformaram a compreensão de espaço, tempo, gravidade e luz."],
  ["charles darwin", "cientista biologia evolucao selecao natural origem especies", "Charles Darwin foi um naturalista britânico que desenvolveu uma explicação da evolução por seleção natural. Em sua obra sobre a origem das espécies, apresentou evidências de que populações mudam ao longo das gerações e compartilham ancestrais comuns."],
  ["marie curie", "cientista fisica quimica radioatividade polonio radio", "Marie Curie foi uma cientista pioneira na pesquisa sobre radioatividade. Trabalhou com Pierre Curie, contribuiu para a descoberta do polônio e do rádio e recebeu prêmios Nobel em Física e Química. Seu trabalho teve grande impacto na ciência moderna."],
  ["galileu galilei", "cientista astronomia fisica telescopio heliocentrismo", "Galileu Galilei foi um cientista italiano que contribuiu para a física e a astronomia. Usou telescópios para observar corpos celestes, estudou o movimento e defendeu a importância da observação e de testes para investigar a natureza."],
  ["alan turing", "matematica computacao algoritmo inteligencia artificial guerra", "Alan Turing foi um matemático britânico que ajudou a estabelecer fundamentos teóricos da computação. Seu trabalho sobre máquinas abstratas influenciou a ideia de algoritmo e computabilidade; durante a Segunda Guerra Mundial, também participou de esforços de criptoanálise."],
  ["ada lovelace", "matematica computacao programacao algoritmo maquina analitica", "Ada Lovelace foi uma matemática do século XIX que escreveu notas sobre a Máquina Analítica idealizada por Charles Babbage. Essas notas incluíam um procedimento para a máquina, por isso ela é frequentemente lembrada na história da programação."],
  ["socrates", "filosofia grecia dialogo maiêutica conhecimento", "Sócrates foi um filósofo ateniense da Antiguidade, conhecido por usar diálogos e perguntas para examinar ideias e pressupostos. Não deixou obras escritas; seu pensamento é conhecido principalmente por relatos de autores como Platão."],
  ["platao", "filosofia grecia ideias alegoria caverna conhecimento", "Platão foi um filósofo grego antigo e discípulo de Sócrates. Em seus diálogos discutiu conhecimento, justiça, política e realidade. A alegoria da caverna é uma de suas imagens mais conhecidas para refletir sobre aparência, conhecimento e educação."],
  ["aristoteles", "filosofia grecia logica etica politica natureza", "Aristóteles foi um filósofo grego, aluno de Platão e tutor de Alexandre da Macedônia. Escreveu sobre lógica, ética, política, biologia, física e arte. Seu pensamento influenciou profundamente tradições filosóficas e científicas posteriores."],
  ["john locke", "filosofia iluminismo liberalismo direitos naturais propriedade", "John Locke foi um filósofo inglês do século XVII associado ao empirismo e ao liberalismo político. Defendeu que o conhecimento deriva da experiência e discutiu direitos naturais, governo por consentimento e limites do poder político."],
  ["rousseau", "filosofia contrato social soberania vontade geral educacao", "Jean-Jacques Rousseau foi um filósofo do século XVIII. Em O contrato social, discutiu soberania popular e vontade geral; em Emílio, refletiu sobre educação. Suas ideias influenciaram debates políticos e educacionais, embora sejam objeto de diferentes interpretações."],
  ["hannah arendt", "filosofia politica totalitarismo banalidade do mal esfera publica", "Hannah Arendt foi uma pensadora política do século XX. Analisou o totalitarismo, a liberdade, a ação política e a responsabilidade individual. A expressão “banalidade do mal” aparece em sua análise do julgamento de Adolf Eichmann e exige compreender a reflexão sobre pensamento e responsabilidade."],
  ["zygmunt bauman", "sociologia modernidade liquida consumo relacoes sociedade", "Zygmunt Bauman foi um sociólogo polonês conhecido pela ideia de modernidade líquida. Usou essa metáfora para discutir uma sociedade em que instituições, relações e referências podem se tornar mais instáveis e mutáveis."],
  ["amartya sen", "economia filosofia desenvolvimento capacidades liberdade pobreza", "Amartya Sen é um economista e filósofo indiano, conhecido por sua abordagem das capacidades. Para avaliar desenvolvimento, propõe observar as liberdades reais que as pessoas têm para viver a vida que valorizam, não apenas indicadores de renda."],
  ["frantz fanon", "filosofia descolonizacao racismo colonialismo identidade", "Frantz Fanon foi um pensador e psiquiatra da Martinica que analisou colonialismo, racismo e descolonização. Em suas obras, investigou efeitos psicológicos e sociais da dominação colonial e influenciou movimentos anticoloniais."],
  ["milton santos", "geografia brasil territorio globalizacao cidadania espaco", "Milton Santos foi um geógrafo brasileiro que estudou território, urbanização e globalização. Analisou como técnicas, economia e poder organizam o espaço geográfico e como a globalização produz conexões, desigualdades e diferentes formas de participação."],
  ["manuel castells", "sociologia comunicacao internet sociedade em rede informacao", "Manuel Castells é um sociólogo conhecido por estudar a sociedade em rede. Analisa como tecnologias de informação e comunicação transformam economia, cultura, política e relações sociais, sem reduzir essas mudanças apenas à tecnologia."],
  ["machado de assis", "literatura brasil escritor realismo memoria postumas bras cubas", "Machado de Assis foi um escritor brasileiro do século XIX e um dos principais nomes da literatura em língua portuguesa. Suas obras exploram ironia, psicologia, relações sociais e desigualdade. Memórias Póstumas de Brás Cubas é um de seus romances mais conhecidos."],
  ["carolina maria de jesus", "literatura brasil escritora quarto despejo desigualdade fome", "Carolina Maria de Jesus foi uma escritora brasileira cuja obra registrou experiências de pobreza e desigualdade urbana. Em Quarto de Despejo, publicado em 1960, transformou registros de seu cotidiano na favela do Canindé, em São Paulo, em um relato literário e social."],

  // Novos conceitos: sociedade, tecnologia, saúde, linguagem e raciocínio científico
  ["desinformacao", "fake news boatos noticias falsas checagem fontes internet", "Desinformação é conteúdo falso ou enganoso apresentado de forma a confundir ou influenciar pessoas. Para avaliar uma informação, confira autoria, data, fonte original, evidências e se veículos confiáveis também a noticiaram. Uma imagem ou frase compartilhada muitas vezes não se torna verdadeira por isso."],
  ["algoritmo", "programacao passos instrucoes logica computador", "Algoritmo é uma sequência finita e organizada de passos para resolver um problema ou executar uma tarefa. Uma receita pode ser vista como uma analogia: há entradas, instruções e um resultado. Um algoritmo não precisa ser escrito em uma linguagem de programação."],
  ["banco de dados", "tecnologia informacao armazenamento consulta tabela registros", "Banco de dados é uma coleção organizada de informações que permite guardar, consultar, atualizar e relacionar registros. Uma agenda de contatos é um exemplo simples; sistemas maiores usam bancos relacionais ou outros modelos para lidar com muitos dados."],
  ["internet", "rede computadores protocolos comunicacao web", "A internet é uma rede mundial de redes de computadores que trocam dados usando protocolos comuns, como TCP/IP. A Web é um dos serviços que funcionam sobre a internet; e-mail, jogos online e chamadas também podem usar a infraestrutura da internet."],
  ["nuvem computacional", "cloud servidor armazenamento remoto internet", "Computação em nuvem é o uso de recursos de processamento, armazenamento e serviços oferecidos por computadores remotos acessados pela rede. Ela facilita escalar sistemas e acessar arquivos em vários dispositivos, mas depende de conexão, segurança e gestão dos dados."],
  ["sistema operacional", "software windows linux android ios computador", "Sistema operacional é o software básico que gerencia o hardware e oferece serviços para os programas. Ele administra memória, arquivos, processos e dispositivos. Windows, Linux, Android e iOS são exemplos."],
  ["machine learning", "aprendizado de maquina ia dados modelo treinamento", "Aprendizado de máquina é uma área da inteligência artificial em que sistemas identificam padrões em dados para fazer previsões ou tomar decisões. O modelo é ajustado durante o treinamento e precisa ser avaliado com dados adequados para verificar se generaliza bem."],
  ["rede neural artificial", "inteligencia artificial neuronios pesos camadas treinamento", "Rede neural artificial é um modelo computacional inspirado de forma simplificada em conexões entre neurônios. Ela combina operações matemáticas em camadas e ajusta parâmetros durante o treinamento para aprender padrões. Não funciona exatamente como um cérebro humano."],
  ["criptografia", "seguranca digital cifrar chave proteger dados", "Criptografia transforma informações legíveis em dados protegidos por meio de algoritmos e chaves. Quem possui a chave apropriada consegue recuperar a informação. Ela ajuda a proteger mensagens, pagamentos e arquivos, mas não substitui senhas fortes e outros cuidados."],
  ["autenticacao de dois fatores", "2fa mfa seguranca login codigo segundo fator", "Autenticação de dois fatores acrescenta uma segunda prova de identidade ao login, além da senha. Pode usar um aplicativo autenticador, chave de segurança ou outro método. Isso dificulta invasões mesmo quando uma senha é descoberta."],
  ["privacidade digital", "dados pessoais rastreamento consentimento internet protecao", "Privacidade digital é o cuidado com a coleta, o uso, o compartilhamento e o armazenamento de informações sobre pessoas em ambientes digitais. É importante entender permissões, limitar dados desnecessários e verificar como serviços tratam as informações."],
  ["pegada digital", "internet rastros dados historico publicacoes comportamento", "Pegada digital é o conjunto de rastros deixados ao usar serviços digitais, como publicações, comentários, pesquisas e registros de acesso. Parte é criada voluntariamente e parte é coletada pelos serviços. Revisar configurações e pensar antes de publicar ajuda a cuidar da própria presença online."],
  ["sustentabilidade", "ambiente desenvolvimento recursos geracoes futuro social economico", "Sustentabilidade envolve atender necessidades atuais sem comprometer a capacidade das gerações futuras de atender às próprias necessidades. Inclui dimensões ambientais, sociais e econômicas, como conservação de recursos, justiça e condições dignas de vida."],
  ["biodiversidade", "biologia variedade genetica especies ecossistemas", "Biodiversidade é a variedade de vida, incluindo diversidade genética, de espécies e de ecossistemas. Ela contribui para o funcionamento dos ambientes e para benefícios como polinização, alimentos e equilíbrio ecológico. Perda de habitats, poluição e mudanças climáticas são ameaças importantes."],
  ["eutrofizacao", "biologia agua nutrientes algas fertilizantes oxigenio", "Eutrofização é o enriquecimento excessivo de um ambiente aquático por nutrientes, especialmente nitrogênio e fósforo. Isso pode favorecer crescimento intenso de algas; quando a matéria orgânica é decomposta, o oxigênio dissolvido pode cair e prejudicar organismos aquáticos."],
  ["biorremediacao", "biologia ambiente microorganismos contaminacao poluentes", "Biorremediação utiliza organismos, como microrganismos ou plantas, para degradar, remover ou reduzir contaminantes no ambiente. É aplicada em alguns solos e águas contaminados, mas sua eficácia depende do poluente e das condições locais."],
  ["mitocondria", "biologia organela respiracao celular atp energia", "Mitocôndrias são organelas presentes na maioria das células eucarióticas. Elas participam da respiração celular e da produção de ATP, uma molécula usada em muitos processos celulares. Também têm material genético próprio e outras funções importantes."],
  ["ribossomo", "biologia organela sintese proteinas traducao rna", "Ribossomos são estruturas celulares que realizam a síntese de proteínas. Eles leem a informação trazida pelo RNA mensageiro e unem aminoácidos na sequência indicada. Podem estar livres no citoplasma ou associados ao retículo endoplasmático rugoso."],
  ["mitose", "biologia divisao celular cromossomos crescimento reparo", "Mitose é uma divisão do núcleo celular que, em condições típicas, origina duas células-filhas com o mesmo número de cromossomos da célula inicial. É importante para crescimento, renovação e reparo de tecidos em organismos eucarióticos."],
  ["meiose", "biologia divisao celular gametas variabilidade genetica cromossomos", "Meiose é um tipo de divisão celular que envolve duas divisões sucessivas e reduz à metade o número de cromossomos. Em animais, participa da formação de células reprodutivas. A recombinação e a distribuição dos cromossomos contribuem para a variabilidade genética."],
  ["isomeria", "quimica organica mesma formula estrutural compostos", "Isomeria ocorre quando compostos têm a mesma fórmula molecular, mas diferem na estrutura ou na organização espacial dos átomos. Por isso, podem apresentar propriedades diferentes. Isomeria plana inclui diferenças de cadeia, posição e função; estereoisomeria envolve arranjos espaciais."],
  ["isomeria de funcao", "quimica organica alcool eter aldeido cetona mesma formula", "Isomeria de função acontece quando substâncias têm a mesma fórmula molecular, mas pertencem a funções orgânicas diferentes. Um exemplo clássico é etanol, que é um álcool, e metoximetano, que é um éter: ambos têm fórmula C₂H₆O, mas os átomos estão conectados de maneiras diferentes."],
  ["esterificacao", "quimica organica acido carboxilico alcool ester agua", "Esterificação é uma reação em que, em um caso comum, um ácido carboxílico reage com um álcool formando um éster e água. É uma reação importante na química orgânica e pode ser catalisada por ácido."],
  ["saponificacao", "quimica organica triglicerideo base sabao hidrolise", "Saponificação é a hidrólise básica de ésteres, como triglicerídeos presentes em óleos e gorduras. Com uma base forte, formam-se glicerol e sais de ácidos graxos, que constituem o sabão."],
  ["ligacao ionica", "quimica eletrons cations anions atracao sal", "Ligação iônica é a atração eletrostática entre íons de cargas opostas. Em geral, envolve transferência de elétrons entre átomos, formando cátions e ânions. Compostos iônicos costumam formar redes cristalinas, como o cloreto de sódio."],
  ["ligacao covalente", "quimica compartilhamento eletrons moleculas", "Ligação covalente ocorre quando átomos compartilham pares de elétrons. É comum entre ametais e pode formar moléculas, como água e gás carbônico, ou redes covalentes, como o diamante."],
  ["ph", "quimica acidez basicidade escala hidrogenio", "pH é uma medida relacionada à atividade dos íons hidrogênio em uma solução. Em soluções aquosas diluídas, valores abaixo de 7 são geralmente ácidos, 7 é neutro e acima de 7 são básicos a 25 °C. A escala é logarítmica: uma unidade representa fator dez."],
  ["eletrolise", "quimica eletricidade reacao nao espontanea eletrodos", "Eletrólise usa energia elétrica para provocar uma reação química não espontânea. Ocorre em uma célula eletrolítica com eletrodos e eletrólito. É usada, por exemplo, na produção de substâncias e no revestimento de objetos com metais."],
  ["seleção natural", "biologia evolucao adaptacao variacao reproducao darwin", "Seleção natural é um mecanismo evolutivo em que diferenças hereditárias influenciam o sucesso reprodutivo em determinado ambiente. Características vantajosas naquele contexto podem se tornar mais frequentes ao longo das gerações. Não significa que indivíduos mudem porque precisam."],
  ["democracia", "politica governo participacao voto direitos instituicoes", "Democracia é uma forma de organização política em que o poder tem origem no povo e é exercido por mecanismos de participação e representação. Inclui eleições, direitos, pluralismo, instituições e limites ao poder; não se resume apenas ao voto."],
  ["cidadania", "sociedade direitos deveres participacao civil politica social", "Cidadania envolve pertencer a uma comunidade política e exercer direitos e responsabilidades. Pode incluir dimensões civis, políticas e sociais, como liberdade, participação nas decisões e acesso a condições básicas de vida."],
  ["desigualdade social", "sociologia renda oportunidades acesso recursos pobreza", "Desigualdade social é a distribuição desigual de recursos, oportunidades, poder e condições de vida entre grupos. Pode envolver renda, educação, saúde, moradia, raça, gênero e território. Suas causas são históricas e estruturais, e não se explicam apenas por escolhas individuais."],
  ["globalizacao", "geografia economia cultura comercio tecnologia fluxos", "Globalização é a intensificação das conexões entre diferentes regiões do mundo por fluxos de mercadorias, capitais, pessoas, informações e cultura. Ela cria oportunidades e interdependências, mas seus benefícios e custos são distribuídos de maneira desigual."],
  ["inflacao", "economia precos poder compra indice dinheiro", "Inflação é o aumento generalizado e persistente dos preços de bens e serviços em uma economia. Quando os preços sobem, o dinheiro perde poder de compra. Ela pode ter diferentes causas, como demanda aquecida, custos de produção e expectativas."],
  ["produto interno bruto", "economia pib producao bens servicos pais", "Produto Interno Bruto, ou PIB, mede o valor dos bens e serviços finais produzidos em um território durante certo período. É um indicador da atividade econômica, mas não mostra sozinho como a renda é distribuída nem resume o bem-estar da população."],
  ["argumentacao", "portugues redacao tese argumento evidencia repertorio conclusao", "Argumentação é a construção de razões e evidências para sustentar uma ideia. Uma boa argumentação apresenta uma tese clara, explica relações de causa e consequência, usa exemplos ou dados pertinentes e considera a coerência entre as partes."],
  ["tese redacao", "portugues enem introducao ponto de vista tema", "Na redação dissertativo-argumentativa, a tese é o ponto de vista central que será defendido. Ela responde ao problema proposto e orienta os argumentos dos parágrafos de desenvolvimento. Uma tese específica facilita manter o texto coerente."],
  ["coesao textual", "portugues conectivos articulacao frases paragrafos texto", "Coesão textual é a ligação entre palavras, frases e parágrafos por meio de recursos como pronomes, conectivos e retomadas. Ela ajuda o leitor a acompanhar a sequência das ideias. Coesão não é apenas colocar muitos conectivos, mas usá-los com sentido."],
  ["pensamento critico", "filosofia avaliar fontes evidencias argumentos vieses", "Pensamento crítico é a capacidade de examinar informações e argumentos antes de aceitar uma conclusão. Envolve verificar fontes, distinguir fatos de opiniões, reconhecer pressupostos e vieses e comparar explicações com evidências."],

];

// A camada gerada amplia variações naturais sem tirar do site a capacidade de
// responder offline. O quarto campo é um exemplo opcional, preservado para a
// continuação da conversa e ignorado pelo ranking.
const INTENT_KNOWLEDGE = [
  ['falar em publico', 'falar em publico apresentação apresentar seminario palestra vergonha falar para pessoas', 'Para falar em público, prepara uma ideia principal e três pontos de apoio. Treina em voz alta, começa olhando para pessoas acolhedoras e fala um pouco mais devagar do que parece necessário. Se der branco, respira e retoma pelo ponto principal.', 'Antes de uma apresentação, escreve uma frase que resume o que queres que as pessoas lembrem e usa essa frase como guia.'],
  ['sono e insônia', 'sono insônia nao consigo dormir dormir melhor noite madrugada acordar cansado', 'Se não conseguires dormir, reduz luz e telas, deixa o quarto confortável e tenta uma atividade calma. Não transformes a cama numa luta: se continuares desperto por bastante tempo, levanta por alguns minutos e volta quando o sono aparecer. Se isso for frequente ou estiver atrapalhando teu dia, conversa com um profissional de saúde.', 'Anota preocupações e tarefas do dia seguinte antes de deitar para não precisar resolver tudo mentalmente na cama.'],
  ['ceu azul', 'ceu azul cor do ceu atmosfera luz espalhamento por que ceu muda cor', 'O céu parece azul porque a atmosfera espalha mais as componentes azuis da luz solar do que as vermelhas. No nascer e no pôr do sol, a luz atravessa uma distância maior de atmosfera, e vermelhos e laranjas ficam mais destacados.', 'É por isso que o céu perto do horizonte pode ficar alaranjado enquanto a parte acima continua azul.'],
  ['mas e mais', 'mas mais portugues diferença mas ou mais gramatica', '“Mas” indica contraste, como em “queria ir, mas choveu”. “Mais” indica quantidade ou comparação, como em “quero mais tempo” e “ela corre mais rápido”. Um teste simples é trocar “mas” por “porém”; se funcionar, provavelmente é “mas”.', '“Estudei, mas ainda tenho dúvidas” usa contraste; “estudei mais hoje” usa quantidade.'],
  ['limpar o celular', 'limpar celular telefone memoria armazenamento arquivos aplicativos espaço', 'Para liberar espaço no celular, começa por vídeos grandes, downloads e aplicativos que não usas. Confere os arquivos antes de apagar e faz backup do que for importante; limpar o cache pode ajudar, mas não substitui remover arquivos desnecessários.', 'Ordena a galeria por tamanho e revisa primeiro vídeos repetidos e mídias recebidas em grupos.'],
  ['media aritmetica', 'media aritmetica calcular media notas somar dividir média escolar', 'Para calcular a média aritmética, soma todos os valores e divide pela quantidade deles. A média de 6, 8 e 10 é 24 ÷ 3 = 8. Se algumas notas tiverem pesos diferentes, não basta usar a média simples.', 'Para quatro notas 7, 8, 9 e 10, soma 34 e divide por 4: a média é 8,5.'],
  ['estudar matematica', 'estudar matemática aprender matematica exercicios conta dificuldade prova', 'Começa identificando exatamente onde está a dúvida e resolve um exemplo simples passo a passo. Depois tenta uma questão parecida sem olhar a solução, confere o erro e explica com tuas palavras por que cada etapa funciona.', 'Se estiveres estudando equações, pratica primeiro isolar a incógnita e só depois mistura problemas com texto.'],
  ['organizar o quarto', 'organizar quarto arrumar quarto bagunça guardar roupas objetos limpeza', 'Divide o quarto por áreas e faz três grupos: guardar, doar ou descartar. Começa pelo chão e pelas superfícies mais visíveis, porque o resultado aparece rápido; depois dá um lugar fixo para cada tipo de objeto.', 'Usa uma caixa temporária para coisas sem lugar e decide o destino dela no fim, para não apenas deslocar a bagunça.'],
];

const KNOWLEDGE = [
  ...INTENT_KNOWLEDGE,
  ...CURATED_KNOWLEDGE,
  ...GENERATED_KNOWLEDGE,
];

const STOP = new Set('a o os as um uma uns umas de da do das dos em no na nos nas e ou que qual quais quem como quando onde por para com sem sobre me te se eu voce voces ele ela isso essa esse aquele aquela foi era ser estar tem tinha sao sendo mais muito muita pouco pouca tambem ja ainda nao sim aqui ali la pra pro porque pq ne ta to eh entre explica explique explicar fale fala falar conte conta contar ensina ensine ensinar quero gostaria poderia pode aprender entender resumo resuma resumir exemplo exemplos desenha desenhe desenho esquema esqueminha diagrama fluxograma mapa mental compara compare comparar diferenca google pesquisa pesquisar pesquise procura procurar procure busca buscar busque'.split(' '));
const SHORT_WORDS = new Set(['pi', 'ia', 'ph', 'pib', 'onu', 'dna', 'html', 'css', 'lgpd', '2fa']);
const norm = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const words = value => [...new Set(norm(value).split(' ').filter(w => (w.length > 2 || SHORT_WORDS.has(w)) && !STOP.has(w)))];
function differsByAtMostOneCharacter(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1;
}

const closeWord = (a, b) => {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5) return differsByAtMostOneCharacter(a, b);
  const singular = value => value.replace(/(ões|ães|ãos|es|s)$/i, '');
  // Prefixos arbitrários confundem intenções: “célula” não é “celular” e
  // “média” não é “mediana”. Aceitamos somente flexões curtas ou um typo.
  return singular(a) === singular(b) || differsByAtMostOneCharacter(a, b);
};

// Perguntas de alta frequência ficam determinísticas. Isso evita que uma
// pergunta curta, com poucas palavras úteis, seja entregue ao conceito errado
// só porque compartilha um termo genérico com ele.
const BASIC_FACTS = [
  [/\bcapital do brasil\b|\bbrasilia e a capital\b/, 'A capital do Brasil é Brasília, no Distrito Federal.'],
  [/\bquantos planetas\b.*\bsistema solar\b|\bplanetas.*sistema solar\b/, 'O Sistema Solar tem oito planetas: Mercúrio, Vênus, Terra, Marte, Júpiter, Saturno, Urano e Netuno.'],
  [/\bmaior planeta\b|\bplaneta maior\b/, 'Júpiter é o maior planeta do Sistema Solar. Ele é um gigante gasoso.'],
  [/\bformula da agua\b|\bcomposicao da agua\b/, 'A fórmula da água é H₂O: cada molécula tem dois átomos de hidrogênio e um de oxigênio.'],
  [/\bquanto e 2\s+2\b|\b2\s+2\s+/, '2 + 2 = 4.'],
  [/\bquantos estados\b.*\bbrasil\b|\bestados.*brasil\b/, 'O Brasil tem 26 estados e o Distrito Federal.'],
];

function rankKnowledge(question) {
  const qWords = words(question);
  if (!qWords.length) return [];
  return KNOWLEDGE.map(([title, aliases, answer, example = '']) => {
    const titleWords = words(title);
    const allWords = words(`${title} ${aliases}`);
    let score = 0;
    for (const word of qWords) {
      if (allWords.includes(word)) score += word.length >= 7 ? 2.2 : 1.35;
      else if (allWords.some(alias => closeWord(alias, word))) score += word.length >= 7 ? 1.5 : 0.9;
    }
    const matchedWords = qWords.filter(word => allWords.some(candidate => closeWord(candidate, word))).length;
    const titleMatched = titleWords.length > 0 && titleWords.some(word => qWords.some(qw => closeWord(word, qw)));
    const completeTitleMatch = titleWords.length > 0 && titleWords.every(word => qWords.some(qw => closeWord(word, qw)));
    if (completeTitleMatch) score += 4.5 + titleWords.length * 4;
    else if (titleMatched) score += 2.5;
    if (norm(question).includes(norm(title))) score += 8; // prioriza o nome completo do conceito
    const coverage = score / Math.max(2, Math.min(qWords.length, 5));
    return { title, answer, example, score: coverage, titleMatched, completeTitleMatch, matchedWords };
  }).sort((a, b) => b.score - a.score);
}

let lastKnowledgeEntry = null;

const EXAMPLES = {
  'fotossintese': 'Imagine uma pequena fábrica: a planta usa a luz como fonte de energia, água e gás carbônico como matérias-primas e produz açúcares. O oxigênio é liberado durante o processo.',
  'gravidade': 'Quando você solta uma bola, ela cai porque a Terra e a bola se atraem gravitacionalmente. A mesma interação ajuda a manter a Lua em órbita.',
  'porcentagem': 'Se uma camiseta custa R$ 100 e recebe desconto de 20%, o desconto é R$ 20 e o preço final fica R$ 80.',
  'probabilidade': 'Ao lançar uma moeda equilibrada, há dois resultados igualmente possíveis. A chance de sair cara é 1 em 2, ou 50%.',
  'algoritmo': 'Uma receita culinária é uma analogia: separar ingredientes, misturar, aquecer e esperar são passos organizados para chegar a um resultado.',
  'mitose': 'Quando a pele precisa repor células, a mitose permite que uma célula origine duas células-filhas com o mesmo número de cromossomos.',
  'meiose': 'Na formação de gametas, a meiose reduz o número de cromossomos à metade. Na fecundação, a união dos gametas restaura o número característico da espécie.',
  'isomeria de funcao': 'Etanol e metoximetano têm fórmula C₂H₆O. No etanol existe o grupo característico de álcool (–OH ligado a carbono); no metoximetano, o oxigênio fica entre dois carbonos, formando um éter.',
  'isomeria': 'Etanol e metoximetano são um exemplo: têm a mesma fórmula molecular C₂H₆O, mas estruturas diferentes. O primeiro é um álcool e o segundo é um éter.',
  'inducao eletromagnetica': 'Em um gerador, a rotação de uma bobina em um campo magnético altera o fluxo magnético e induz uma tensão elétrica.',
  'juros compostos': 'Com R$ 100 a 10% ao mês, após um mês há R$ 110. No mês seguinte, os 10% incidem sobre R$ 110, resultando em R$ 121.',
  'ph': 'Suco de limão costuma ser ácido e tem pH baixo; uma solução de sabão costuma ser básica e tem pH mais alto. O pH exato depende da concentração.',
  'criptografia': 'É como colocar uma mensagem em um cofre: o algoritmo protege o conteúdo e a chave correta permite abrir. Na prática, a segurança depende de métodos e chaves adequados.',
  'internet': 'Pense em uma rede de estradas: os dados são divididos em pacotes que passam por roteadores até chegar ao destino, seguindo regras comuns de comunicação.',
  'inflacao': 'Se o mesmo conjunto de compras custava R$ 100 e passa a custar R$ 106, houve aumento de 6% naquele conjunto de preços.',
  'cadeia alimentar': 'Capim pode servir de alimento para um gafanhoto, que pode ser comido por um sapo. A energia passa de um nível trófico a outro, com perdas em cada transferência.',
};

const DETAILS = {
  'fotossintese': 'A fotossíntese tem etapas dependentes de luz, que ocorrem nas membranas dos tilacoides, e o ciclo de Calvin, no estroma. A equação simplificada é 6 CO₂ + 6 H₂O + luz → C₆H₁₂O₆ + 6 O₂.',
  'gravidade': 'Na descrição de Newton, a gravitação é uma força de atração entre massas. Na relatividade geral, a gravidade é descrita como efeito da curvatura do espaço-tempo causada por massa e energia.',
  'mitose': 'As etapas clássicas são prófase, metáfase, anáfase e telófase, seguidas geralmente pela citocinese. A duplicação do DNA ocorre antes da mitose, na intérfase.',
  'meiose': 'A meiose I separa cromossomos homólogos e a meiose II separa cromátides-irmãs. O crossing-over e a distribuição independente dos cromossomos aumentam a diversidade genética.',
  'isomeria de funcao': 'O etanol e o metoximetano são isômeros de função: ambos possuem 2 carbonos, 6 hidrogênios e 1 oxigênio. A diferença está na conectividade dos átomos e, portanto, na função orgânica.',
  'inducao eletromagnetica': 'A lei de Faraday relaciona a força eletromotriz induzida à rapidez da variação do fluxo magnético. A lei de Lenz determina o sentido da corrente induzida: ela se opõe à variação que a produziu.',
  'juros compostos': 'A fórmula do montante é M = C(1+i)ⁿ, desde que taxa e períodos estejam na mesma unidade. A taxa mensal não deve ser usada diretamente com tempo em anos sem conversão.',
  'ph': 'A escala é logarítmica. Em condições usuais, uma diferença de uma unidade de pH representa uma diferença de dez vezes na atividade de íons hidrogênio.',
  'criptografia': 'Na criptografia simétrica, a mesma chave secreta cifra e decifra. Na assimétrica, há um par de chaves relacionadas: uma pública e uma privada.',
};

function titleCase(value) { return value.charAt(0).toUpperCase() + value.slice(1); }

export function answerFromKnowledge(question) {
  const q = norm(question);
  if (!q) { lastKnowledgeEntry = null; return null; }
  if (/\b(nossa historia|meu namoro|minha namorada|nossas memorias|o que eu fiz|o que aconteceu comigo|minha primeira viagem|nossa primeira viagem)\b/.test(q)) {
    lastKnowledgeEntry = null;
    return null;
  }

  const direct = BASIC_FACTS.find(([rule]) => rule.test(q));
  if (direct) {
    lastKnowledgeEntry = { title: 'resposta básica', answer: direct[1], example: '' };
    return direct[1];
  }

  const continuationMarker = q.lastIndexOf(' continuacao ');
  const followupQuestion = continuationMarker >= 0 ? q.slice(continuationMarker + ' continuacao '.length) : q;
  const contextualFollowUp = continuationMarker >= 0;
  const genericFollowup = /^(e um exemplo|me da um exemplo|da um exemplo|me mostra outro exemplo|mostra outro exemplo|exemplo|por exemplo|explica melhor|explica de novo|explica de um jeito simples|me explica (mais detalhes|melhor|de novo|de um jeito simples|isso)|nao entendi|mais simples|de um jeito simples|de outro jeito|outro jeito|explica como se eu fosse crianca|mais detalhes|aprofund[a-z]*|continua|resume|resuma|faz um resumo|resumo|me fala mais)\b/.test(followupQuestion);
  const referencesPrevious = /\b(isso|isso acontece|essa|esse|ele|ela|aquilo|o que eu perguntei|essa parte)\b/.test(followupQuestion);
  const followup = contextualFollowUp || genericFollowup || (referencesPrevious && /^(por que|porque|como assim|qual a relacao|o que isso significa)\b/.test(followupQuestion));
  if (followup && lastKnowledgeEntry) {
    const key = norm(lastKnowledgeEntry.title).replace(/ /g, ' ');
    if (/\b(exemplo|por exemplo)\b/.test(followupQuestion)) return lastKnowledgeEntry.example || EXAMPLES[key] || 'Um exemplo relacionado a ' + lastKnowledgeEntry.title + ': pense em uma situação cotidiana em que esse conceito aparece. ' + lastKnowledgeEntry.answer;
    if (/\b(resume|resuma|resumo)\b/.test(followupQuestion)) return lastKnowledgeEntry.title + ': ' + lastKnowledgeEntry.answer.split(/[.!?]/).slice(0, 2).join('. ').trim() + '.';
    if (/\b(por que|porque|como assim|qual a relacao|o que isso significa)\b/.test(followupQuestion)) {
      const detail = DETAILS[key] || lastKnowledgeEntry.example || lastKnowledgeEntry.answer;
      return 'Boa pergunta. O ponto que explica melhor ' + lastKnowledgeEntry.title + ' é este: ' + detail;
    }
    if (/\b(mais detalhes|aprofund|continua|fala mais|me fala mais)\b/.test(followupQuestion)) return lastKnowledgeEntry.answer + (DETAILS[key] ? '\n\nUm pouco mais a fundo: ' + DETAILS[key] : '\n\nA ideia central é observar a definição, as condições em que ela vale e como se aplica a situações concretas.');
    if (/\b(nao entendi|mais simples|de um jeito simples|de outro jeito|outro jeito|explica como se eu fosse crianca|explica melhor|explica de novo|me explica (mais detalhes|melhor|de novo|de um jeito simples|isso))\b/.test(followupQuestion)) return 'Vamos por partes. ' + (lastKnowledgeEntry.example || EXAMPLES[key] || lastKnowledgeEntry.answer) + ' O ponto principal é: ' + lastKnowledgeEntry.answer.split(/[.!?]/)[0] + '.';
  }

  const qWords = words(q);
  const ranked = rankKnowledge(question);
  const best = ranked[0];
  if (!best || best.score < 0.58) { lastKnowledgeEntry = null; return null; }
  if (best.matchedWords < Math.min(2, ranked.length) && !best.titleMatched && !(qWords.length === 1 && SHORT_WORDS.has(qWords[0]))) {
    lastKnowledgeEntry = null;
    return null;
  }

  const isComparison = /\b(diferenca|compare|comparar|comparacao|versus|vs|relacao entre)\b/.test(q);
  if (isComparison) {
    const direct = KNOWLEDGE
      .filter(([title]) => (` ${q} `).includes(` ${norm(title)} `))
      .map(([title, , answer]) => ({ title, answer }));
    const pair = direct.length >= 2
      ? direct.slice(0, 2)
      : ranked.filter(item => item.titleMatched && item.score >= 0.52).slice(0, 2);
    if (pair.length === 2 && pair[0].title !== pair[1].title) {
      lastKnowledgeEntry = null;
      return `A comparação fica mais clara separando os dois conceitos:\n\n${titleCase(pair[0].title)}: ${pair[0].answer}\n\n${titleCase(pair[1].title)}: ${pair[1].answer}\n\nA diferença principal está no que cada processo ou conceito faz.`;
    }
  }

  lastKnowledgeEntry = { title: best.title, answer: best.answer, example: best.example };
    if (/\b(exemplo|por exemplo)\b/.test(q)) return `${best.answer}\n\n${best.example || EXAMPLES[norm(best.title)] || 'Um jeito de visualizar é pensar em uma situação real em que esse conceito aparece.'}`;
  if (/\b(resumo|resuma|resumidamente)\b/.test(q)) return `${titleCase(best.title)}: ${best.answer.split(/[.!?]/).slice(0, 2).join('. ').trim()}.`;
  if (/\b(mais detalhes|aprofund[a-z]*)\b/.test(q) && DETAILS[norm(best.title)]) return `${best.answer}\n\nUm pouco mais a fundo: ${DETAILS[norm(best.title)]}`;
  if (/\b(mais simples|de um jeito simples|como se eu fosse crianca)\b/.test(q) && EXAMPLES[norm(best.title)]) return `${best.answer}\n\nDe um jeito mais simples: ${EXAMPLES[norm(best.title)]}`;
  return best.answer;
}


const STUDY_DIAGRAMS = {
  'fotossintese': {
    type: 'flow', title: 'Como a planta produz açúcares',
    nodes: [
      { label: 'Luz solar', detail: 'Fornece energia ao processo.' },
      { label: 'Água + CO₂', detail: 'Entram como matérias-primas.' },
      { label: 'Cloroplastos', detail: 'A energia luminosa é convertida em energia química.' },
      { label: 'Açúcares + O₂', detail: 'A planta produz moléculas orgânicas e libera oxigênio.' },
    ],
  },
  'ciclo da agua': {
    type: 'cycle', title: 'Etapas do ciclo da água',
    nodes: [
      { label: 'Evaporação', detail: 'A água líquida passa para vapor.' },
      { label: 'Condensação', detail: 'O vapor esfria e forma gotículas nas nuvens.' },
      { label: 'Precipitação', detail: 'A água retorna à superfície.' },
      { label: 'Infiltração e escoamento', detail: 'Parte entra no solo e parte segue para rios e oceanos.' },
    ],
  },
  'cadeia alimentar': {
    type: 'flow', title: 'Transferência de matéria e energia',
    nodes: [
      { label: 'Produtor', detail: 'Exemplo: capim, que produz matéria orgânica.' },
      { label: 'Consumidor primário', detail: 'Exemplo: gafanhoto, que se alimenta do produtor.' },
      { label: 'Consumidor secundário', detail: 'Exemplo: sapo, que pode comer o gafanhoto.' },
      { label: 'Decompositores', detail: 'Fungos e bactérias reciclam nutrientes da matéria orgânica.' },
    ],
  },
  'algoritmo': {
    type: 'flow', title: 'Estrutura básica de um algoritmo',
    nodes: [
      { label: 'Entrada', detail: 'Recebe dados ou informações.' },
      { label: 'Processamento', detail: 'Executa instruções e decisões.' },
      { label: 'Saída', detail: 'Apresenta o resultado.' },
    ],
  },
  'mitose': {
    type: 'flow', title: 'Resumo das etapas da mitose',
    nodes: [
      { label: 'Prófase', detail: 'Cromossomos se condensam e o fuso começa a se organizar.' },
      { label: 'Metáfase', detail: 'Cromossomos se alinham no plano equatorial.' },
      { label: 'Anáfase', detail: 'Cromátides-irmãs se separam.' },
      { label: 'Telófase + citocinese', detail: 'Núcleos se reorganizam e o citoplasma se divide.' },
    ],
  },
  'meiose': {
    type: 'flow', title: 'Duas divisões da meiose',
    nodes: [
      { label: 'Célula diploide', detail: 'O DNA é duplicado antes do início da meiose.' },
      { label: 'Meiose I', detail: 'Cromossomos homólogos são separados.' },
      { label: 'Meiose II', detail: 'Cromátides-irmãs são separadas.' },
      { label: 'Quatro células haploides', detail: 'Em geral, com combinações genéticas diferentes.' },
    ],
  },
  'isomeria de funcao': {
    type: 'compare', title: 'Mesma fórmula, funções orgânicas diferentes',
    items: [
      { label: 'Etanol', detail: 'CH₃CH₂OH · álcool · possui grupo –OH ligado ao carbono.' },
      { label: 'Metoximetano', detail: 'CH₃OCH₃ · éter · possui oxigênio entre dois carbonos.' },
    ],
  },
  'inducao eletromagnetica': {
    type: 'flow', title: 'Ideia central da indução eletromagnética',
    nodes: [
      { label: 'Fluxo magnético varia', detail: 'O campo ou o movimento relativo muda o fluxo através do circuito.' },
      { label: 'Tensão induzida', detail: 'A variação do fluxo induz uma força eletromotriz.' },
      { label: 'Corrente induzida', detail: 'Se o circuito estiver fechado, pode surgir corrente.' },
    ],
  },
};

export function getStudyMaterial(question, answerText = '') {
  const q = norm(question);
  if (!q || /\b(nossa historia|meu namoro|minha namorada|nossas memorias|o que eu fiz|o que aconteceu comigo)\b/.test(q)) return null;
  const ranked = rankKnowledge(question);
  const best = ranked[0];
  if (!best || best.score < 0.58) {
    if (/\b(uma coisa|algo|alguma coisa|isso|essa parte|esse assunto|um assunto|tudo)\b/.test(q)) return null;
    const corpusEntry = searchCorpus(question, CURATED_CORPUS, 1)[0];
    if (!corpusEntry) return null;
    return {
      intent: 'explain', title: corpusEntry.title,
      summary: corpusEntry.explanation, example: corpusEntry.example,
      detail: `Erro comum: ${corpusEntry.commonError}\n\nPergunta de verificação: ${corpusEntry.verification}`,
      diagram: { type: 'outline', title: 'Ficha estruturada do corpus', nodes: [
        { label: 'Objetivo', detail: corpusEntry.objectives.join(' · ') },
        { label: 'Pré-requisitos', detail: corpusEntry.prerequisites.join(' · ') },
        { label: 'Próxima conexão', detail: corpusEntry.related.join(' · ') },
      ]},
      source: `${corpusEntry.source.name} · ${corpusEntry.source.license}`,
      sourceUrl: corpusEntry.source.url,
      topicIds: [corpusEntry.id], relatedTopics: corpusEntry.related,
    };
  }
  if (best.matchedWords < Math.min(2, ranked.length) && !best.titleMatched) return null;

  const direct = [...new Map(KNOWLEDGE
    .filter(([title]) => q.includes(norm(title)))
    .map(([title, , answer, example = '']) => [norm(title), { title, answer, example }])).values()];
  const pair = direct.length >= 2
    ? direct.slice(0, 2)
    : ranked.filter(item => item.titleMatched && item.score >= 0.52).slice(0, 2);

  if (/\b(diferenca|compara|compare|comparar|comparacao|versus|vs|relacao entre)\b/.test(q) && pair.length === 2 && pair[0].title !== pair[1].title) {
    return {
      intent: 'compare',
      title: titleCase(pair[0].title) + ' × ' + titleCase(pair[1].title),
      summary: String(answerText || '').slice(0, 1800),
      diagram: {
        type: 'compare',
        title: 'Compare os dois conceitos',
        items: pair.map(item => ({ label: titleCase(item.title), detail: item.answer })),
      },
      example: '',
      detail: '',
      source: 'Base local de conhecimento do Soso',
    };
  }

  const key = norm(best.title);
  const example = best.example || EXAMPLES[key] || '';
  return {
    intent: 'explain',
    title: titleCase(best.title),
    summary: String(answerText || best.answer).slice(0, 1800),
    example: String(example).slice(0, 900),
    detail: String(DETAILS[key] || '').slice(0, 900),
    diagram: STUDY_DIAGRAMS[key] || {
      type: 'outline',
      title: 'Mapa rápido do conceito',
      nodes: [
        { label: 'Conceito', detail: titleCase(best.title) },
        { label: 'Ideia central', detail: best.answer.split(/[.!?]/).slice(0, 2).join('. ').trim().slice(0, 320) },
        { label: 'Exemplo ou aplicação', detail: example || 'Observe em qual situação esse conceito aparece e quais condições precisam ser consideradas.' },
      ],
    },
    source: 'Base local de conhecimento do Soso',
  };
}

export function getKnowledgeStats() {
  return { topics: KNOWLEDGE.length, areas: 8, mode: 'local-curated-retrieval' };
}
