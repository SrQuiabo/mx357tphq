# Himiko Neon V2 — conjunto de prompts

Modo de geração: ImageGen integrado, criação e edição iterativa a partir do design aprovado da Himiko.

## Regras fixas

- PNG sem fundo, com transparência alfa verdadeira desde a geração.
- Pixel art 2D para roguelite low top-down; geração-mestre em alta definição e atlas final com densidade interna 4× para renderização Full HD.
- Himiko é uma mulher adulta. Visual alternativo mais sensual, porém não explícito e apropriado para jogo.
- Cabelo preto/azul muito longo com luzes ciano e violeta; chapéu de bruxa com orelhas redondas e coração; roupa preta curta com detalhes neon; botas; pistola de energia.
- Silhueta, rosto, roupa, proporções e volume corporal constantes em todos os quadros.
- Física secundária natural no cabelo, abas da roupa e busto, sempre derivada da aceleração, passada, recuo ou impacto; sem deformação e sem mudança de volume.
- Pés no mesmo chão, pivô central constante, corpo alinhado e sem saltos involuntários.
- Sem contorno branco, halo, checkerboard, texto, moldura, sombra de fundo ou fragmentos soltos.

## Estados

- `idle`, 8 quadros: respiração discreta e loop suave; pernas firmes; física secundária mínima e atrasada.
- `run`, 12 quadros: passada completa com alternância clara das pernas; contato, passagem, voo e recuperação; cabelo, roupa e busto seguem a inércia; loop perfeito.
- `shoot`, 8 quadros: pés plantados; levantar pistola, clarão, recuo e recuperação; tronco não sobe nem desce.
- `run_shoot`, 12 quadros: corrida contínua combinada com tiro; passada preservada; recuo menor e atrasado; sem pulos.
- `cast`, 16 quadros: materializar uma bazuca arcana, apoiar no ombro, erguer o cano verticalmente, disparar para o céu no quadro 10, recuar, abaixar e dissipar a arma; sem círculo mágico; loop não obrigatório.
- `hurt`, 6 quadros: impacto, compressão, reação atrasada do cabelo/roupa/busto e retorno à base; sem trocar a escala.
- `dash`, 8 quadros: antecipação curta, impulso horizontal baixo, corpo alongado pela pose, frenagem e recuperação; efeitos presos à silhueta.
- `death`, 16 quadros: impacto, queda, repouso e dissolução digital em zeros e uns ciano/violeta; sem gore; alfa verdadeiro até o último fragmento.

## Normalização

- Uma única escala corporal fixa dentro de cada animação, calculada pela altura; armas, cabelo e efeitos largos não podem encolher o corpo.
- Linha de chão `y=356` em células de 384px de altura.
- Margem alfa mínima de 1px em todas as bordas.
- `idle`, `run`, `shoot`, `hurt` e `death` usam células 384×384; `run_shoot`, `cast` e `dash` usam células largas 512×384.
- O centro é determinado pelo apoio do corpo/pés, e não pelo centro da caixa que inclui cabelo ou efeitos.
- As divisões da folha original são encontradas pelos intervalos transparentes do alfa; nenhuma pose pode ser cortada por uma grade matemática.
- O jogo exibe aproximadamente 72×108 coordenadas lógicas, equivalentes a 144×216 pixels no canvas Full HD, separando definição interna de tamanho visual e hitbox.
