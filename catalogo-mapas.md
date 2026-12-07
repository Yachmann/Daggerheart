# Catalogo de mapas (Daggerheart)

Este e o vocabulario FECHADO do gerador de mapas. Use somente os tipos e campos abaixo; qualquer outro e rejeitado.
Campos marcados com * sao obrigatorios. Coordenadas em QUADRADOS DA GRADE, origem no canto superior esquerdo (x cresce para a direita, y para baixo).

## Topo do JSON

- `formato`*: str - sempre "daggerheart-mapa"
- `versao`*: inteiro - sempre 1
- `nome`*: str - titulo do mapa
- `descricao`: str - uma linha sobre o local (aparece no site)
- `grade`*: grade - [colunas, linhas] em quadrados (8 a 60); o projetor em escala real mostra ~30x18 de cada vez, entao a area de cada luta deve caber nisso
- `bioma`*: floresta|planicie|deserto|neve|pantano|caverna|masmorra|cidade|vulcanico - terreno de fundo
- `seed`: inteiro - mesmo numero = mesmo mapa (padrao 1)
- `px_por_quadrado`: inteiro - resolucao, 40 a 140 (padrao 100)
- `cm_por_quadrado`: numero - tamanho impresso de cada quadrado (padrao 2.5)
- `fases`: fases - [{"id":"1","nome":"Antes","luz":{...}}] versoes do mapa (ex.: ponte inteira / desabada)
- `regioes`: lista - areas de material
- `linhas`: lista - estradas, rios, muros, cercas
- `estruturas`: lista - pontes, salas, paredes, portas
- `objetos`: lista - itens e vegetacao
- `luz`: luz - clima, nevoa e fontes de luz
- `detalhes`: nenhum|leve|normal|cheio (padrao nenhum) - tufos, pedrinhas e folhas automaticos no chao aberto do bioma (fora de salas, estradas e agua)

Biomas: floresta, planicie, deserto, neve, pantano, caverna, masmorra, cidade, vulcanico. Materiais: grama, terra, areia, neve, lama, cascalho, musgo, cinzas, gelo, palha, sal, barro, carvao, pedra, madeira, marmore, agua, abismo, lava.

## regioes[] (areas de material, pintadas na ordem)

- `material`*: grama|terra|areia|neve|lama|cascalho|musgo|cinzas|gelo|palha|sal|barro|carvao|pedra|madeira|marmore|agua|abismo|lava - superficie da regiao
- `forma`*: retangulo|elipse|poligono - geometria
- `x0`: numero - retangulo: borda esquerda
- `y0`: numero - retangulo: borda de cima
- `x1`: numero - retangulo: borda direita
- `y1`: numero - retangulo: borda de baixo
- `cx`: numero - elipse: centro x
- `cy`: numero - elipse: centro y
- `rx`: numero - elipse: raio x
- `ry`: numero - elipse: raio y
- `pontos`: pontos - poligono: vertices [[x,y],...] (minimo 3)
- `borda`: organica|reta|rochosa - organica = contorno irregular; reta = reto; rochosa = com borda de pedra escura (abismos, lava)
- `irregularidade`: numero - 0 a 3: quanto o contorno serpenteia (padrao depende do material)
- `corrente`: vertical|horizontal - agua/abismo: sentido da correnteza (espuma)
- `pedras_na_borda`: inteiro - quantidade de pedras espalhadas ao longo da borda

Por forma: retangulo usa x0,y0,x1,y1; elipse usa cx,cy,rx,ry; poligono usa pontos.

## linhas[]

- `tipo`*: estrada|trilha|calcada|rio|riacho|muro|cerca|sebe|trilho|palicada - tipo de linha; palicada = muralha de troncos apontados
- `pontos`*: pontos - caminho [[x,y],...]
- `largura`: numero - largura em quadrados (padrao: estrada 3, trilha 1.2, calcada 2, rio 3, riacho 1.5, muro 0.4, cerca 0.2, sebe 0.9, palicada 0.5; trilho tem largura fixa)
- `irregularidade`: numero - 0 a 3: quanto serpenteia

## estruturas[] (campo `tipo` escolhe a estrutura)

### ponte
- `x0`*: numero
- `y0`*: numero
- `x1`*: numero
- `y1`*: numero
- `material`: ferro|madeira|pedra (padrao ferro)
- `apoios`: bool (padrao True) - blocos de pedra nas duas cabeceiras
- `buraco`: buraco - trecho caido: {"x0":..,"x1":..} (ponte horizontal) ou {"y0":..,"y1":..} (vertical)

### sala
- `x0`*: numero
- `y0`*: numero
- `x1`*: numero
- `y1`*: numero
- `piso`: pedra|madeira|marmore|terra|areia|grama|lama|neve|cascalho|musgo|cinzas|gelo|palha|sal|barro|carvao - material do piso
- `forma`: retangular|redonda (padrao retangular) - redonda = elipse inscrita no retangulo (torres, rotundas, covis)
- `espessura`: numero - espessura da parede em quadrados (padrao 0.35)
- `ruina`: bool - paredes quebradas com entulho
- `ambiente`: taverna|casa|quarto|cozinha|armazem|oficina|forja|biblioteca|templo|cripta|masmorra|prisao|salao_nobre|alquimia|celeiro|estabulo|quartel|loja|ruina - o gerador completa a sala com mobilia de enfeite nas paredes, cantos e piso (o meio e a frente das portas ficam livres)
- `recheio`: leve|normal|cheio (padrao normal) - quanto enfeite o `ambiente` poe

### parede
- `x0`*: numero
- `y0`*: numero
- `x1`*: numero
- `y1`*: numero
- `espessura`: numero - padrao 0.35

### porta
- `x`*: numero - centro da abertura
- `y`*: numero - centro da abertura
- `orientacao`*: h|v - h = porta em parede horizontal (abre no eixo x); v = em parede vertical
- `larg`: numero - largura da abertura (padrao 1)
- `estilo`: fechada|aberta|arco|dupla|grade|quebrada (padrao fechada) - dupla = portao de duas folhas; grade = grade de ferro levadica; quebrada = arrombada, com lascas

### janela
- `x`*: numero - centro da janela, sobre a parede
- `y`*: numero - centro da janela, sobre a parede
- `orientacao`*: h|v - h = em parede horizontal; v = em parede vertical
- `larg`: numero - largura (padrao 1.2)
- `estilo`: vidro|aberta|grade (padrao vidro) - vidro = fechada com vidro; aberta = venezianas abertas; grade = barras de ferro

Recheio automatico: com `ambiente` (taverna, casa, quarto, cozinha, armazem, oficina, forja, biblioteca, templo, cripta, masmorra, prisao, salao_nobre, alquimia, celeiro, estabulo, quartel, loja, ruina) voce so posiciona o que importa para a cena (balcao, mesas, altar, a jaula do chefe); barris, prateleiras, teias, velas e o tapete vem sozinhos, encostados nas paredes e nos cantos, sem cair em cima dos seus objetos nem na frente das portas. `recheio`: leve, normal (padrao) ou cheio. No topo, `detalhes: "normal"` faz o mesmo com o chao de fora (capim, pedrinhas, folhas). Use os dois quase sempre: mapa vazio e mapa sem vida.

Regras de sala: x0,y0,x1,y1 e o retangulo EXTERNO (as paredes ficam dentro dele). Salas encostadas dividem a parede;
salas que se sobrepoem formam ambientes em L. Corredor = sala estreita (2 quadrados de largura). Toda sala precisa de pelo menos uma `porta`.

## objetos[] (campo `tipo` escolhe o item)

Camadas: `piso` = decalque rente ao chao, sem sombra, fica POR BAIXO da mobilia (liste tapetes, circulos e manchas em qualquer ordem); `chao` = itens com sombra, desenhados na ordem da lista; `efeito` = fogo, por cima da mobilia; `alto1`/`alto2` = copas, plantas altas e lustres, COBREM o que estiver embaixo; `ceu` = fumaca, translucida por cima de tudo. `ocupa` = tamanho aproximado em quadrados com os padroes (itens com `r`: diametro). `luz` = ja emite luz sozinho (nao precisa de `luz.fontes`).

### Mobilia e casa

- **mesa** (chao, ocupa ~2.0x1.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - padrao 2; `alt`: numero - padrao 1; `forma`: retangular|redonda (padrao retangular)
- **cadeira** (chao, ocupa ~0.7x0.7): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **banco** (chao, ocupa ~1.6x0.5): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - comprimento (padrao 1.6)
- **cama** (chao, ocupa ~1.2x2.2): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `cor`: cor - cor do cobertor [r,g,b]
- **bau** (chao, ocupa ~1.1x0.8): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **armario** (chao, ocupa ~1.3x0.8): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **estante** (chao, ocupa ~2.0x0.8): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - comprimento (padrao 2); profundidade fixa 0.8
- **prateleira** (chao, ocupa ~2.0x0.7): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - comprimento (padrao 2); potes e garrafas
- **balcao** (chao, ocupa ~3.0x0.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - comprimento (padrao 3); `alt`: numero - profundidade (padrao 0.9)
- **lareira** (chao, luz, ocupa ~2.3x1.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **tapete** (piso, ocupa ~3.4x2.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - padrao 3; `alt`: numero - padrao 2; `forma`: retangular|redonda (padrao retangular); `cor`: cor - [r,g,b] (padrao vinho)
- **livros** (chao, ocupa ~0.9x0.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **velas** (chao, luz, ocupa ~1.1x1.1): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio do grupo (padrao 0.35)
- **lustre** (alto1, luz, ocupa ~2.0x2.0): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.9)
- **candelabro** (chao, luz, ocupa ~0.8x0.8): `x`*: numero - centro x; `y`*: numero - centro y
- **banheira** (chao, ocupa ~1.0x1.8): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **vaso** (chao, ocupa ~0.8x0.8): `x`*: numero - centro x; `y`*: numero - centro y
- **potes** (chao, ocupa ~1.7x1.7): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio do grupo de jarros e potes de barro (padrao 0.6)
- **sacos** (chao, ocupa ~1.8x1.8): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio do monte de sacos de grao (padrao 0.6)
- **barril** (chao, ocupa ~0.8x0.8): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.4)
- **caixote** (chao, ocupa ~0.9x0.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `escala`: numero - lado em quadrados (padrao 0.9)
- **pano** (chao, ocupa ~0.7x0.5): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `cor`: cor - [r,g,b] (padrao vermelho)

### Oficio e oficina

- **forja** (chao, luz, ocupa ~1.9x1.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **bigorna** (chao, ocupa ~1.0x0.6): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **forno** (chao, luz, ocupa ~1.7x2.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `estilo`: pao|fundicao (padrao pao) - pao = cupula de tijolo com a boca para baixo (rot 0); fundicao = fornalha quadrada com cadinho em brasa
- **mesa_trabalho** (chao, ocupa ~2.0x0.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - padrao 2; `alt`: numero - padrao 0.9
- **bancada_alquimia** (chao, luz, ocupa ~2.0x0.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - padrao 2; `cor`: cor - cor da pocao principal e do brilho
- **caldeirao** (chao, luz, ocupa ~1.5x1.3): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.6); `cor`: cor - cor do liquido [r,g,b] (padrao verde)
- **mesa_mapa** (chao, ocupa ~2.0x1.4): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - padrao 2; `alt`: numero - padrao 1.4
- **orgao** (chao, ocupa ~3.0x1.2): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - largura (padrao 3); tubos e teclado
- **sino** (chao, ocupa ~1.9x1.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `r`: numero - raio da boca (padrao 0.9); `rachado`: bool - com rachadura; `cor`: cor - metal [r,g,b] (padrao bronze)
- **engrenagem** (chao, ocupa ~2.1x2.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `r`: numero - raio (padrao 1); `cor`: cor - metal [r,g,b]
- **roda_dagua** (chao, ocupa ~2.0x2.7): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - diametro (padrao 2.6); eixo horizontal com rot 0
- **alavanca** (chao, ocupa ~0.7x1.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **corda** (chao, ocupa ~1.0x1.0): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio do rolo (padrao 0.35)
- **escada_mao** (chao, ocupa ~0.6x2.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - comprimento (padrao 2); vertical com rot 0
- **balde** (chao, ocupa ~0.7x0.7): `x`*: numero - centro x; `y`*: numero - centro y

### Luz e fogo

- **fogueira** (chao, luz, ocupa ~1.4x1.4): `x`*: numero - centro x; `y`*: numero - centro y
- **tocha** (chao, luz, ocupa ~0.5x0.5): `x`*: numero - centro x; `y`*: numero - centro y
- **lampiao** (chao, luz, ocupa ~0.4x0.4): `x`*: numero - centro x; `y`*: numero - centro y
- **braseiro** (chao, luz, ocupa ~1.0x1.0): `x`*: numero - centro x; `y`*: numero - centro y
- **poste** (chao, luz, ocupa ~1.2x0.7): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **fogo** (efeito, luz, ocupa ~3.0x3.0): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio das chamas (padrao 1)
- **brasas** (piso, luz, ocupa ~2.2x2.2): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1)
- **fumaca** (ceu, ocupa ~3.9x3.9): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio da nuvem (padrao 1.5); `cor`: cor - [r,g,b] (padrao cinza escuro)

### Masmorra, cripta e rito

- **altar** (chao, luz, ocupa ~2.1x1.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **sarcofago** (chao, ocupa ~1.6x2.4): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `aberto`: bool - tampa deslocada, mostrando o interior escuro
- **tumulo** (chao, ocupa ~1.0x2.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **lapide** (chao, ocupa ~0.9x0.5): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **cova** (chao, ocupa ~2.2x2.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **urna** (chao, ocupa ~0.7x0.7): `x`*: numero - centro x; `y`*: numero - centro y; `cor`: cor - [r,g,b]
- **estatua** (chao, ocupa ~1.2x1.2): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `r`: numero - meia-largura do pedestal (padrao 0.55)
- **pilar** (chao, ocupa ~0.8x0.8): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.4)
- **coluna_caida** (chao, ocupa ~4.4x1.2): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - comprimento (padrao 3)
- **obelisco** (chao, luz, ocupa ~1.1x1.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `r`: numero - meia-largura (padrao 0.5); `cor`: cor - runas acesas [r,g,b]; omitida = apagado
- **trono** (chao, ocupa ~1.2x1.2): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `cor`: cor - cor da almofada [r,g,b]
- **jaula** (chao, ocupa ~1.8x1.8): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - lado em quadrados (padrao 1.5)
- **grilhoes** (chao, ocupa ~1.4x0.5): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - comprimento da corrente (padrao 1)
- **grade_chao** (piso, ocupa ~1.0x1.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - lado (padrao 0.9)
- **alcapao** (chao, ocupa ~1.2x1.2): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **armadilha** (chao, ocupa ~1.5x1.5): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.6); `estilo`: espetos|placa|fosso (padrao espetos) - espetos = poco de lancas; placa = placa de pressao; fosso = fosso com borda
- **circulo_ritual** (piso, luz, ocupa ~4.6x4.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 2); `cor`: cor - cor das runas [r,g,b] (padrao roxo)
- **runa** (piso, luz, ocupa ~1.5x1.5): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.6); `cor`: cor - cor do brilho (padrao azul)
- **portal** (chao, luz, ocupa ~2.6x2.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1.2); `cor`: cor - cor do vortice (padrao roxo)
- **ossos** (chao, ocupa ~1.6x1.4): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **cranios** (chao, ocupa ~1.5x1.5): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio da pilha (padrao 0.5)
- **esqueleto** (chao, ocupa ~1.0x1.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **corpo** (chao, ocupa ~1.2x1.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `cor`: cor - cor da roupa; `sangue`: bool - poca de sangue (padrao true)
- **teia** (piso, ocupa ~2.2x2.2): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1)
- **mancha** (piso, ocupa ~2.6x2.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.8); `estilo`: sangue|queimado|oleo|limo (padrao sangue)

### Natureza

- **arvore** (alto2, ocupa ~3.6x3.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio da copa (padrao 1.8)
- **pinheiro** (alto2, ocupa ~2.6x2.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio da copa (padrao 1.3)
- **palmeira** (alto2, ocupa ~3.2x3.2): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio das folhas (padrao 1.6)
- **arvore_morta** (alto2, ocupa ~3.8x3.8): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio dos galhos (padrao 1.6)
- **arbusto** (alto1, ocupa ~1.2x1.2): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.6)
- **samambaia** (alto1, ocupa ~1.5x1.5): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.7)
- **cacto** (alto1, ocupa ~1.3x1.3): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.5)
- **cogumelos** (chao, ocupa ~2.2x2.2): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio do grupo (padrao 0.8); `cor`: cor - cor dos chapeus [r,g,b] (padrao vermelho)
- **flores** (piso, ocupa ~2.3x2.3): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio do canteiro (padrao 1); `cor`: cor - cor unica das flores; omitida = coloridas
- **capim** (piso, ocupa ~2.1x2.1): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio da mancha de mato (padrao 0.8)
- **folhas** (piso, ocupa ~2.3x2.3): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1); `cor`: cor - cor unica; omitida = outono
- **raizes** (piso, ocupa ~2.4x2.4): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1)
- **vinhas** (piso, ocupa ~3.2x3.2): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1)
- **seixos** (piso, ocupa ~2.2x2.2): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1)
- **gravetos** (chao, ocupa ~1.3x1.3): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.4)
- **lirio** (piso, ocupa ~1.8x1.8): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio da area de vitorias-regias (padrao 0.5)
- **junco** (chao, ocupa ~2.4x2.4): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio da touceira (padrao 0.7)
- **pedra** (chao, ocupa ~1.0x1.0): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.5)
- **rochedo** (chao, ocupa ~2.3x2.3): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1.1); para pedras pequenas use 'pedra'
- **menhir** (chao, luz, ocupa ~1.4x1.4): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `r`: numero - raio (padrao 0.5); `cor`: cor - runas acesas [r,g,b]; omitida = pedra comum
- **toco** (chao, ocupa ~0.9x0.9): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.45)
- **tronco** (chao): `x0`*: numero; `y0`*: numero; `x1`*: numero; `y1`*: numero; `largura`: numero - diametro (padrao 0.5)
- **ninho** (chao, ocupa ~1.7x1.7): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.8); ninho gigante com ovos; `cor`: cor - cor dos ovos
- **cupinzeiro** (chao, ocupa ~1.3x1.3): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.6)

### Caverna e mina

- **estalagmite** (chao, ocupa ~1.1x1.1): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.5)
- **cristal** (chao, luz, ocupa ~1.6x1.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio do grupo (padrao 0.5); `cor`: cor - cor do cristal e da luz [r,g,b] (padrao azul)
- **fumarola** (chao, luz, ocupa ~1.5x1.5): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.6)
- **entulho** (chao, ocupa ~2.8x2.8): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio da area (padrao 1)
- **carrinho_mina** (chao, ocupa ~1.1x1.8): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **escora** (chao, ocupa ~2.2x0.4): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - vao entre os dois esteios (padrao 2.2); atravesse o tunel com ele
- **minerio** (chao, ocupa ~1.6x1.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio do monte (padrao 0.6); `cor`: cor - cor dos veios (padrao cobre)

### Vila, campo e estrada

- **poco** (chao, ocupa ~1.6x1.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.8)
- **fonte** (chao, ocupa ~2.6x2.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1.2)
- **barraca** (chao, ocupa ~2.6x2.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - largura da banca (padrao 2.4); toldo para cima com rot 0; `cor`: cor - cor do toldo [r,g,b] (padrao vermelho)
- **carroca** (chao, ocupa ~3.9x2.2): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **carrinho** (chao, ocupa ~1.1x2.4): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `carga`: nada|feno|caixas (padrao nada)
- **cavalo** (chao, ocupa ~1.0x2.3): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `cor`: cor - pelagem [r,g,b] (padrao castanho); `sela`: bool - com sela
- **cocho** (chao, ocupa ~1.6x0.6): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - comprimento (padrao 1.6)
- **feno** (chao, ocupa ~1.3x1.3): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio do fardo (padrao 0.6)
- **lenha** (chao, ocupa ~1.5x0.8): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - comprimento da pilha (padrao 1.4)
- **varal** (chao, ocupa ~3.3x1.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - comprimento (padrao 3)
- **placa** (chao, ocupa ~1.6x1.6): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **pelourinho** (chao, ocupa ~1.4x1.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **forca** (chao, ocupa ~2.9x2.4): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **tenda** (chao, ocupa ~2.8x2.8): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1.4)
- **saco_dormir** (chao, ocupa ~0.9x1.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `cor`: cor - [r,g,b]

### Porto e agua

- **barco** (chao, ocupa ~2.1x3.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **navio** (chao, ocupa ~4.2x10.5): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - comprimento (padrao 10); `larg`: numero - largura do casco (padrao 3.2)
- **ancora** (chao, ocupa ~1.0x1.1): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **rede** (piso, ocupa ~2.1x2.1): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 1)
- **cabeco** (chao, ocupa ~0.8x0.8): `x`*: numero - centro x; `y`*: numero - centro y
- **guindaste** (chao, ocupa ~1.3x6.2): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - comprimento do braco (padrao 3); braco para cima com rot 0
- **plataforma** (chao, ocupa ~3.0x2.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - padrao 3; `alt`: numero - padrao 2; `material`: madeira|pedra|metal (padrao madeira) - metal = grade de ferro; `postes`: bool - postes nos cantos (padrao true)

### Guerra e taticos

- **barricada** (chao, ocupa ~3.3x0.9): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - comprimento (padrao 3); `estilo`: madeira|sacos|pedra (padrao madeira)
- **espetos** (chao, ocupa ~2.8x1.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `comp`: numero - comprimento (padrao 2)
- **estaca** (chao, ocupa ~0.6x0.6): `x`*: numero - centro x; `y`*: numero - centro y; `r`: numero - raio (padrao 0.25)
- **estandarte** (chao, ocupa ~1.8x1.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `cor`: cor - cor da bandeira
- **suporte_armas** (chao, ocupa ~1.6x1.2): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario); `larg`: numero - comprimento (padrao 1.6)
- **boneco_treino** (chao, ocupa ~1.0x0.8): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **alvo** (chao, ocupa ~1.2x1.2): `x`*: numero - centro x; `y`*: numero - centro y
- **catapulta** (chao, ocupa ~2.6x3.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)
- **balista** (chao, ocupa ~1.6x2.0): `x`*: numero - centro x; `y`*: numero - centro y; `rot`: numero - rotacao em graus (sentido horario)

### Livres

- **escada** (chao): `x0`*: numero; `y0`*: numero; `x1`*: numero; `y1`*: numero; `direcao`*: n|s|l|o - para onde a escada sobe
- **forma** (chao): `pontos`*: pontos - poligono [[x,y],...] em quadrados (minimo 3); `material`: pedra|madeira|metal|tecido|terra (padrao pedra); `cor`: cor - [r,g,b] sobrepoe o material


### Geradores (tambem em `objetos[]`): repetem um item sem escrever um por um

Mesmo `seed` = mesma disposicao. Respeitam `fases`/`por_fase` como qualquer objeto. Evitam sozinhos estradas, pontes, paredes e (por padrao) agua, abismo e lava; `so_em`/`evitar` olham as `regioes` e tratam `rio`/`riacho` como agua. Para um bosque AO REDOR de uma clareira, ponha o material da clareira em `evitar`.

- **fileira**: `item`*: arvore|arbusto|pedra|entulho|caixote|barril|carroca|mesa|cadeira|banco|cama|bau|fogueira|tocha|lampiao|pilar|altar|ossos|pano|tenda|poco|estante|balcao|lareira|armario|tapete|estatua|sarcofago|jaula|trono|bigorna|forja|caldeirao|braseiro|candelabro|circulo_ritual|armadilha|alcapao|barraca|tumulo|fonte|mancha|teia|vaso|pinheiro|palmeira|cacto|cogumelos|flores|capim|lirio|junco|rochedo|estalagmite|cristal|fumarola|barco|feno|toco|barricada|espetos|sino|forno|prateleira|potes|sacos|mesa_trabalho|bancada_alquimia|orgao|lustre|velas|livros|mesa_mapa|escada_mao|corda|suporte_armas|boneco_treino|alvo|banheira|carrinho_mina|escora|minerio|balde|navio|ancora|rede|cabeco|guindaste|plataforma|grilhoes|pelourinho|forca|obelisco|runa|portal|esqueleto|corpo|cranios|urna|lapide|cova|coluna_caida|grade_chao|alavanca|engrenagem|roda_dagua|arvore_morta|samambaia|folhas|raizes|gravetos|ninho|cupinzeiro|menhir|vinhas|seixos|cavalo|poste|placa|carrinho|cocho|lenha|varal|estandarte|estaca|catapulta|balista|saco_dormir|fogo|fumaca|brasas - item repetido ao longo da linha; `x0`*: numero - inicio x; `y0`*: numero - inicio y; `x1`*: numero - fim x; `y1`*: numero - fim y; `passo`: numero - distancia aproximada entre itens (padrao 2); ajustada para fechar a linha exata; `girar`: bool - gira cada item no sentido da linha (bancos, barricadas, espetos, mesas); `variacao`: numero - tremida aleatoria de cada item, em quadrados (padrao 0); `opcoes`: objeto - campos do item, iguais aos do proprio item (sem x,y), ex.: {"r": 0.5} ou {"estilo": "sacos"}
- **espalhar**: `item`*: arvore|arbusto|pedra|entulho|caixote|barril|carroca|mesa|cadeira|banco|cama|bau|fogueira|tocha|lampiao|pilar|altar|ossos|pano|tenda|poco|estante|balcao|lareira|armario|tapete|estatua|sarcofago|jaula|trono|bigorna|forja|caldeirao|braseiro|candelabro|circulo_ritual|armadilha|alcapao|barraca|tumulo|fonte|mancha|teia|vaso|pinheiro|palmeira|cacto|cogumelos|flores|capim|lirio|junco|rochedo|estalagmite|cristal|fumarola|barco|feno|toco|barricada|espetos|sino|forno|prateleira|potes|sacos|mesa_trabalho|bancada_alquimia|orgao|lustre|velas|livros|mesa_mapa|escada_mao|corda|suporte_armas|boneco_treino|alvo|banheira|carrinho_mina|escora|minerio|balde|navio|ancora|rede|cabeco|guindaste|plataforma|grilhoes|pelourinho|forca|obelisco|runa|portal|esqueleto|corpo|cranios|urna|lapide|cova|coluna_caida|grade_chao|alavanca|engrenagem|roda_dagua|arvore_morta|samambaia|folhas|raizes|gravetos|ninho|cupinzeiro|menhir|vinhas|seixos|cavalo|poste|placa|carrinho|cocho|lenha|varal|estandarte|estaca|catapulta|balista|saco_dormir|fogo|fumaca|brasas - item espalhado ao acaso (mesmo seed = mesma disposicao); `quantidade`*: inteiro - quantos itens; `forma`*: retangulo|elipse - area de espalhamento; `x0`: numero - retangulo: borda esquerda; `y0`: numero - retangulo: borda de cima; `x1`: numero - retangulo: borda direita; `y1`: numero - retangulo: borda de baixo; `cx`: numero - elipse: centro x; `cy`: numero - elipse: centro y; `rx`: numero - elipse: raio x; `ry`: numero - elipse: raio y; `distancia_min`: numero - distancia minima entre os itens (padrao 1); `r_min`: numero - raio minimo sorteado (itens com 'r'); `r_max`: numero - raio maximo sorteado (itens com 'r'); `so_em`: lista de textos - so cai sobre regioes desses materiais (ex.: ["agua"] para lirios e juncos); `evitar`: lista de textos - nao cai sobre regioes desses materiais (padrao agua, abismo e lava); `em_salas`: bool - permite cair dentro de salas (padrao nao; use para ossos, teias e caixotes em salas); `opcoes`: objeto - campos do item, iguais aos do proprio item (sem x,y), ex.: {"r": 0.5} ou {"estilo": "sacos"}

Exemplos: `{"tipo":"fileira","item":"pilar","x0":4,"y0":6,"x1":16,"y1":6,"passo":3}` (5 pilares alinhados); `{"tipo":"espalhar","item":"pinheiro","quantidade":18,"forma":"retangulo","x0":0,"y0":0,"x1":30,"y1":6,"distancia_min":2.5,"r_min":1,"r_max":1.6,"evitar":["terra"]}`; `{"tipo":"fileira","item":"barricada","x0":10,"y0":8,"x1":16,"y1":8,"passo":3,"girar":true,"opcoes":{"estilo":"sacos"}}`.

## luz

- `clima`: dia|entardecer|noite|subterraneo - luz geral (padrao: depende do bioma)
- `escuridao`: numero - 0 a 1: escurece o mapa, fontes de luz abrem clareiras
- `nevoa`: nevoa - {"sobre_abismo":0..1, "densidade":0..1, "focos":[{"x","y","rx","ry","densidade"}]}
- `fontes`: fontes - [{"x","y","raio","cor":[r,g,b],"intensidade":0..1}]

Fontes de luz proprias: todo item marcado `luz` acima (fogueira, tocha, lampiao, poste, lareira, forja, forno, braseiro, candelabro, lustre, velas, fogo, brasas, cristal, runa, portal, circulo_ritual...).

## Escala e taticas

- Convencao sugerida: 1 quadrado ~ 1,5 m (5 pes). Figura media ocupa 1 quadrado; adversarios grandes, 2x2 ou mais.
- Cobertura = objeto de ~1 quadrado (caixote, barril, estatua, pilar, barricada) com espaco para contornar. Gargalo = passagem de 2 quadrados. Risco = lava, abismo, armadilha, fosso.
- Deixe 2 a 3 quadrados livres onde os personagens vao se mover; nao lote o mapa. Mesa/balcao/estante contra a parede; cadeiras e bancos coladas na mesa (a ~0.9 do centro).
- Altura e passagens: `escada`, `alcapao`, `ponte`. Visao: `sebe`, `muro`, `barricada`, copas (`alto`) bloqueiam a leitura do que fica embaixo.
- Salas encostadas dividem parede; `forma: redonda` serve para torres, rotundas e covis. Use `janela` na parede e `porta` com `estilo` (dupla, grade, quebrada) para contar a historia do lugar.
- Materiais de piso especiais: `marmore` (xadrez, salas nobres), `gelo`, `cinzas`, `musgo`, `cascalho`, `palha` (celeiro, estabulo), `sal` (salinas), `barro` (casas de taipa), `carvao` (mina, forja). Bioma `vulcanico` com `lava`, `fumarola`, `cinzas`.
- Linha `palicada` desenha uma muralha de troncos apontados (fortes, acampamentos, aldeias cercadas).

## Receitas por cena (combine, nao copie)

- **Taverna/casa**: sala `madeira`, `balcao`, `lareira`, `mesa`+`cadeira`/`banco`, `barril`, `tapete`, `estante`, `janela`, `porta` dupla na entrada.
- **Cripta/templo**: bioma `masmorra`, `sarcofago` (um `aberto`), `altar`, `fileira` de `pilar`, `candelabro`/`braseiro`, `teia`, `ossos`, `mancha`, `circulo_ritual`, `armadilha`.
- **Floresta/emboscada**: `espalhar` de `pinheiro`/`arvore` + `capim` + `flores`; `trilha`, `tronco`, `rochedo`, `barricada` de madeira na estrada, `toco`, `cogumelos`.
- **Pantano**: bioma `pantano`, regioes de `agua`/`lama`, `espalhar` de `junco` e `lirio` (`so_em` agua), `toco`, `barco`, `cogumelos`.
- **Caverna**: bioma `caverna`, `espalhar` de `estalagmite` e `cristal` (cor), `cogumelos`, `trilho` de mina, `abismo` com `nevoa`.
- **Vila/mercado**: bioma `cidade`, `calcada`, `fonte`, `barraca` (cores diferentes), `poco`, `carroca`, `feno`, `sebe`, `vaso`, `lampiao`.
- **Forja/oficina**: `forja`, `bigorna`, `balcao`, `barril`, `caixote`, `armario`, `braseiro`.
- **Acampamento**: `tenda`, `fogueira`, `banco`, `caldeirao`, `barricada` (sacos), `espetos`, `feno`, `barco` na margem.
- **Vulcao**: bioma `vulcanico`, `lava` com `pedras_na_borda`, `fumarola`, `rochedo`, `cinzas`, `nevoa` baixa.
- **Ritual/chefe**: `circulo_ritual` com `cor`, `caldeirao`, `altar`, `trono`, `jaula`, `estatua`, `runa`, `portal`, `luz.escuridao` alta.
- **Incendio**: `fogo` (varios, r 0.6 a 1.5) sobre caixotes, barris e carrocas; `fumaca` por cima; `brasas` e `mancha` queimado onde ja queimou; use `fases` para o fogo se espalhar.
- **Cais/porto**: regiao `agua` + `plataforma` (pier de madeira), `navio` atracado, `barco`, `cabeco` na borda do pier, `rede`, `ancora`, `guindaste`, `caixote`/`barril`/`sacos`.
- **Mina**: bioma `caverna`, `trilho` + `carrinho_mina`, `escora` atravessando o tunel a cada 4-6 quadrados, `minerio`, `balde`, `tocha`, `entulho`.
- **Fundicao/campanario**: `forno` estilo fundicao, `sino` (um `rachado`), `plataforma` metal como passarela, `escada_mao`, `engrenagem`, `corda`, `orgao`.
- **Cemiterio**: `fileira` de `lapide`, `tumulo`, `cova` aberta, `arvore_morta`, `cranios`, `urna`, `nevoa`, noite.
- **Praca de vila**: `poco`/`fonte`, `pelourinho` ou `forca`, `barraca`, `poste`, `placa`, `carrinho`, `cavalo` amarrado no `cocho`, `varal`, `lenha`.
- **Acampamento militar**: linha `palicada`, `tenda`, `estandarte`, `suporte_armas`, `catapulta`/`balista`, `boneco_treino`, `alvo`, `saco_dormir`, `fogueira`.
- **Interior rico**: `tapete`, `lustre`, `estante`, `prateleira`, `mesa_mapa`, `livros`, `velas`, `banheira`. Use o campo `ambiente` da sala para o resto da mobilia de enfeite.

## Erros comuns

- Porta/janela fora da parede: o gerador avisa. Coordenada da porta = centro da abertura, sobre a linha da parede.
- `espalhar` que nao coube: o gerador avisa quantos couberam; aumente a area ou diminua `distancia_min`.
- Itens `alto` (arvore, pinheiro, palmeira, cacto) cobrem tudo; nao os ponha sobre mobilia nem onde havera combate no centro.
- Luz: so use `luz.fontes` para luz sem objeto (lua, janela); tocha, lareira, forja, braseiro, candelabro, cristal e circulo_ritual ja brilham.

## Fases

Para a mesma cena em momentos diferentes (ex.: ponte inteira e ponte desabada) declare `fases` e use, nos elementos,
`fases` (aparece so nessas fases) ou `por_fase` (muda campos). `fases[].luz` muda nevoa/clima so naquela fase.
