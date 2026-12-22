# Tabuleiro e forma corrompida

Arte criada com o gerador integrado. O piso completo de referência está em `chess-floor-source.png`; as superfícies de pedra dessa arte são aplicadas às casas projetadas no jogo. A projeção é compartilhada com a locomoção e recortada pela laje real, mantendo o limbo, a profundidade e a estação de Azarath. O resultado é armazenado em uma camada estática para evitar redesenhar dezenas de texturas por frame.

## Regras

- Apenas durante o Cavalo de Troia: caminhada entre centros de casas pretas diagonalmente, com deslocamento contínuo e apoio dos pés alinhado ao chão.
- Segurar duas direções diagonais move; soltar conclui o passo corrente. Movimento cardinal a pé não avança.
- Dash cardinal salta uma casa branca e termina na próxima preta. Dash diagonal termina na próxima preta diagonal.
- Destinos e trajetos são validados contra a laje e a mobília. Saltos inválidos não gastam stamina.
- A Noviça recebe o recurso temporário SALTO (duas cargas) apenas nesta luta; sua Fé e as regras de classe são preservadas fora dela.
- A luta começa com 3,4 segundos de invocação: luz dourada se expande do centro em perspectiva e revela o piso apenas dentro da frente de luz. Não há ataques nem dano real ao chefe durante a preparação. A restrição de movimento entra somente depois que o piso fica pronto.
- Na segunda etapa a armadura se desprende e a blindagem contra projéteis cai a zero. O cavalo exposto usa `corrupt-0.png` a `corrupt-15.png`. Deslocamento sobe de 54 para 86 e carga de 380 para 480; antecipação da carga mantém 0,95 segundo e recuperação 0,95 segundo.
- A terceira etapa usa `slime-0.png` a `slime-15.png`: massa escura deformada com restos do cavalo. Há 1,6 segundo de transformação. Peças e disparos antigos são removidos. Deslocamento é lento (19), alternando onda radial no chão e golpe de área com alvo fixado no começo do aviso.
- Pressão aumenta com a vida perdida dentro do último terço. Intervalo de repouso cai de 3,4 para 2,25 segundos; avisos permanecem em 1,2/1,45 segundo. Com pouca vida, a onda ganha um eco 0,6 segundo depois. Dash e seus frames de invulnerabilidade protegem contra ambos os ataques; tiros não apagam ondas.
- Dano explosivo não pula diretamente as formas. A morte limpa as ondas e continua concedendo recompensa uma única vez.

## Prompts finais

Piso (edição precisa): substituir somente a superfície horizontal e o tapete do quarto original por casas grandes de pedra cinza-marfim e carvão, circuitos gravados discretos e filetes bronze; preservar exatamente enquadramento, perspectiva, silhueta irregular da plataforma, faces inferiores, cabos, cristais e limbo. Sem personagens, peças, mobília, texto ou brilho excessivo.

Corrupção (folha 4×4): mesma escala, direção e câmera do cavalo original; remover armadura marfim e sela, revelar cavalo cibernético negro com estrutura torcida, costelas mecânicas, cabos quebrados e núcleo vermelho, sem carne ou gore. Quatro quadros de caminhada; repouso, levantar pata, abrir núcleo, atacar; antecipação, dois quadros de carga, frear; preparar coice, coice, convulsão, derrota. Fundo verde uniforme sem verde no personagem, sem sombra, grades ou cortes. Máscara verde aplicada pelo preparador existente; relatório de alfa incluído.

Prévia: `preview.html`. Os botões de etapa usam os scripts reais e armazenamento isolado.

Gosma (gerador integrado, nova folha 4×4): massa de lodo cibernético preto e ameixa, deformada e rastejante, expressão afundada e fragmentos esparsos da armadura do cavalo; sem pernas nem silhueta equina. Mesma pintura e perspectiva. Quatro quadros de arrasto, quatro de contração/inchaço/onda/recuperação, quatro de tentáculo/ataque de área e quatro de derretimento/colapso/resíduo final. Fundo verde uniforme removido por máscara; sem verde no personagem. Resultado salvo como `slime-source.png` e 16 quadros RGBA, com relatório de máscara.
