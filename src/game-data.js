/* Catálogo estático do jogo. Não contém fluxo de combate nem estado de run. */
const HIMIKO_DATA_VERSION = '1.4.1-stacking-relics';

const blocks = [
  { x: 150, y: 122, w: 125, h: 37 },
  { x: 686, y: 125, w: 115, h: 38 },
  { x: 333, y: 378, w: 118, h: 34 },
  { x: 650, y: 343, w: 49, h: 112 },
  { x: 180, y: 305, w: 42, h: 112 }
];

/* [nome, ícone, descrição, chave mecânica, valor-base] */
const cards = [
  ['DANO ARCANO', '✦', 'Projéteis mais fortes.', 'damage', 1],
  ['RAIOS DE DADOS', 'ϟ', 'Raios atingem a arena.', 'lightning', .12],
  ['VITALIDADE', '♥', 'Mais vida e cura.', 'health', 9],
  ['RAJADA TRIPLA', '≋', '+1 tiro e chance de rajada extra.', 'shots', 1],
  ['ECO RÚNICO', '≈', 'Chance de repetir o tiro.', 'echo', .025],
  ['PERFURAR VÉU', '↠', '+1 perfuração.', 'pierce', 1],
  ['PASSO BRUXO', '⌁', 'Mais velocidade.', 'speed', .05],
  ['FOCO CRÍTICO', '✧', 'Mais críticos.', 'crit', .03],
  ['ORBE DE CADÊNCIA', '◉', 'Mais cadência de tiro.', 'projectile', .03],
  ['SIFÃO LILÁS', '♰', 'Cura por abate. Mínimo: 1.', 'leech', .01],
  ['FRAGMENTAÇÃO', '✶', 'Abates soltam estilhaços.', 'fragmentation', 1],
  ['MANTO DE ÉTER', '◇', 'Reduz dano recebido.', 'armor', .5],
  ['ESCUDO LUNAR', '◒', 'Escudo permanente. Vida restaurada por fase.', 'shield', 1],
  ['CAMPO DE GRAVIDADE', '◉', 'Desacelera inimigos próximos.', 'gravity', .05],
  ['AURA DE ESPINHOS', '✹', 'Fere inimigos próximos.', 'thorns', 1.5],
  ['FLECHA DE CRISTAL', '△', 'Projéteis maiores.', 'size', .075],
  ['MALDIÇÃO', '☠', 'Mais dano, menos vida.', 'curse', .06],
  ['VÉU DO CAOS', '∞', 'Magia ganha um eco aleatório.', 'chaos', 1],
  ['VÍRUS RECURSIVO', '☣', 'Todo dano infecta.', 'virus', .012],
  ['ÚLTIMO SUSPIRO', '☾', 'Evita a morte uma vez por fase.', 'lastbreath', 1],
  ['BIBLIOTECA PROIBIDA', '▣', '+1 opção de carta.', 'library', 1],
  ['LÂMINA ASTRAL', '⚔', 'Mais dano de contato.', 'physical', 2.5],
  ['DRONE SERAFIM', '◈', 'Invoca um drone.', 'drone', 1],
  ['ATAQUE DO GATO', '♞', 'O gato entra em combate.', 'cat_attack_unlock', 1],
  ['TREINO FELINO', '爪', 'Fortalece os ataques do gato.', 'cat_attack', 1],
  ['GATO SUPORTE', '♧', 'O gato solta itens.', 'cat_support_unlock', 1],
  ['BOLSA ENCANTADA', '✿', 'Itens mais fortes e duradouros.', 'cat_support', 1]
];

const relics = [
  ['PRISMA DO SERAFIM', '✧', 'Tiros ganham +1 perfuração e +5 dano.', () => { P.pierce += 1; P.damage += 5; }],
  ['COROA DE SANGUE', '♛', 'Vida máxima +20, cura total e +1 armadura.', () => { P.maxHp += 20; P.hp = P.maxHp; P.armor += 1; }],
  ['AMPULHETA VAZIA', '⌛', 'Magias custam 20% menos mana e congelam por mais tempo. Cópias reduzem mais 10% do custo atual, até 55%, e acrescentam +0,75s ao congelamento.', () => { const stacks = (P.hourglassStacks || 0) + 1; P.hourglassStacks = stacks; if (stacks === 1) { P.manaDiscount = Math.min(P.manaDiscount || 1, .8); P.freezeBonus = (P.freezeBonus || 0) + 1.25; } else { P.manaDiscount = Number(Math.max(.45, (P.manaDiscount || .8) * .9).toFixed(4)); P.freezeBonus = Number(((P.freezeBonus || 0) + .75).toFixed(2)); } }],
  ['ECO UMBRAL', '◐', 'Invoca uma sombra autônoma de Himiko. Ela caça seus próprios alvos e dispara com 20% do dano e da cadência. Cópias fortalecem a mesma sombra em +10% de dano e cadência; projéteis mantêm a velocidade normal.', () => globalThis.summonHimikoShadow()],
  ['ESTRELA DA RUÍNA', '★', 'Dano físico +10. O dash permanece uma ferramenta de fuga.', () => { P.physical += 10; P.dashShock = false; }]
];

/*
 * A magia é a assinatura de combate da classe.  Os valores iniciais são
 * deliberadamente fixos: a escolha muda a primeira fase de forma nítida,
 * mas nenhuma classe recebe vantagem em todos os eixos ao mesmo tempo.
 * fire é intervalo entre tiros; menor valor significa maior cadência.
 */
const magicBook = {
  1: { name: 'RAIO DE EXECUÇÃO', icon: 'ϟ', desc: 'Raio guiado: inimigos marcados.', color: '#ae8cff' },
  2: { name: 'INVESTIDA DE KERNEL', icon: '➤', desc: 'Investida que deixa fogo digital.', color: '#ff8b68' },
  3: { name: 'SANTUÁRIO DE DADOS', icon: '✚', desc: 'Cura, fortalece e freia tiros.', color: '#80dfff' },
  4: { name: 'ECOS PREDATÓRIOS', icon: '◐', desc: 'Três sombras caçam e explodem.', color: '#c9a8ff' },
  5: { name: 'SATÉLITE DE MIRA', icon: '◉', desc: 'Satélite replica seus disparos.', color: '#ffe29a' }
};

const schoolBuilds = {
  1: {
    name: 'TECNOMANTE ARCANA', color: '#ae8cff', keys: ['damage', 'echo', 'gravity', 'lightning', 'virus'], style: 'Magia forte e controle da arena.',
    primary: 'RAIO GUIADO', restriction: 'Sem tiros extras nem contato.', compensation: 'Rajada e contato viram magia.', resource: 'CIRCUITO: acertos carregam a magia.', difficulty: 'TÁTICA',
    evolutions: ['G3 BIFURCAÇÃO: o raio pula para outro alvo.', 'G6 SOBRECARGA: mais uma corrente de raio.', 'G9 QUEDA DO SISTEMA: explode a área atingida.'],
    stats: { maxHp: 48, maxMana: 85, speed: 180, fire: 980, damage: 10, physical: 0, crit: .02, spellCost: 15, spellPower: 1.24 }
  },
  2: {
    name: 'VANGUARDA DE CHROME', color: '#ff8b68', keys: ['physical', 'thorns', 'armor'], style: 'Luta de perto e aguenta pressão.',
    primary: 'CORTE DE CHROME', restriction: 'Sem tiro principal.', compensation: 'Cortes protegem, quebram tiros e desarmam explosivos.', resource: 'RUPTURA: ataques carregam um corte forte.', difficulty: 'AGRESSIVA',
    evolutions: ['G3 ARÍETE: investida atravessa tiros.', 'G6 ONDA SÍSMICA: correr causa impacto.', 'G9 RASTRO EM CHAMAS: o rastro queima mais.'],
    stats: { maxHp: 78, maxMana: 45, speed: 176, fire: 880, damage: 8, physical: 14, crit: 0, spellCost: 24, spellPower: 1.05 }
  },
  3: {
    name: 'NOVIÇA DE REDE', color: '#80dfff', keys: ['health', 'shield', 'drone'], style: 'Escudos, cura e aliados.',
    primary: 'RITO SERAFIM', restriction: 'Sem dash.', compensation: 'Ganha cargas de Fé.', resource: 'FÉ: bloqueia dano e recarrega em segurança.', difficulty: 'PROTETORA',
    evolutions: ['G3 PURIFICAÇÃO: o santuário apaga tiros.', 'G6 SALMO: ondas ferem vírus e restauram Fé.', 'G9 CATEDRAL: santuário maior e mais forte.'],
    stats: { maxHp: 68, maxMana: 75, speed: 188, fire: 1000, damage: 8, physical: 6, crit: 0, spellCost: 18, spellPower: 1.10 }
  },
  4: {
    name: 'INFILTRADORA FANTASMA', color: '#c9a8ff', keys: ['speed', 'crit', 'physical'], style: 'Velocidade, críticos e sombras.',
    primary: 'TIRO CINÉTICO', restriction: 'Não atira parada.', compensation: 'Mover aumenta dano e dá 3 dashes.', resource: 'IMPULSO: mover carrega perfuração.', difficulty: 'RÁPIDA',
    evolutions: ['G3 MARCA: impactos deixam dano extra.', 'G6 REENTRADA: sombras caçam mais um alvo.', 'G9 CAÇADA: sombras atacam até três alvos.'],
    stats: { maxHp: 52, maxMana: 50, speed: 220, fire: 850, damage: 9, physical: 11, crit: .12, spellCost: 24, spellPower: 1.02 }
  },
  5: {
    name: 'ATIRADORA DE PULSO', color: '#ffe29a', keys: ['projectile', 'crit', 'pierce'], style: 'Tiros fortes, críticos e perfuração.',
    primary: 'RIFLE DE PULSO', restriction: 'Fraca de perto.', compensation: 'Tiros ficam mais fortes de longe.', resource: 'FOCO: distância carrega perfuração.', difficulty: 'PRECISA',
    evolutions: ['G3 SINCRONIA: satélite fica mais forte.', 'G6 CANHÃO ORBITAL: tiro perfurante automático.', 'G9 HORIZONTE ZERO: habilidade no máximo.'],
    stats: { maxHp: 48, maxMana: 50, speed: 200, fire: 720, damage: 12, physical: 0, crit: .12, spellCost: 25, spellPower: 1.02 }
  }
};

const uniqueAwakeningText = {
  damage: 'LANÇA DO FIM: a cada 7 disparos, um projétil colossal explode.',
  health: 'CORAÇÃO DE SAFIRA: uma morte por fase vira renascimento com 35% de vida.',
  shots: 'RODA DAS ESTRELAS: a cada 5 disparos, lança uma coroa de 8 estrelas.',
  echo: 'RESSONÂNCIA INFINITA: a cada 10 ataques, dispara uma salva de ecos.',
  pierce: 'FENDA DO VÉU: inimigos derrotados explodem e apagam tiros inimigos.',
  speed: 'PASSO FANTASMA: correr deixa ecos que ferem inimigos próximos.',
  crit: 'OLHO DO DESTINO: periodicamente fulmina o inimigo mais próximo.',
  projectile: 'COMETA VIVO: cada terceiro projétil persegue seu alvo.',
  leech: 'BANQUETE CARMESIM: cada abate libera uma nova de sangue que fere inimigos próximos e apaga projéteis inimigos.',
  fragmentation: 'NÚCLEO ESTILHAÇADO: cada estilhaço pode ricochetear uma vez, mas jamais cria outra fragmentação.',
  armor: 'MURALHA DO ECLIPSE: ao sofrer dano, uma onda defensiva repele inimigos.',
  shield: 'LUA NOVA: restaura periodicamente uma camada permanente perdida; cada camada quebrada apaga os tiros inimigos.',
  gravity: 'SINGULARIDADE: o campo arrasta e fere inimigos continuamente.',
  thorns: 'ROSÁRIO DE ESPINHOS: receber dano detona uma nova de espinhos.',
  size: 'CRESCENTE LENDÁRIO: a cada 4 ataques, duas luas perfurantes acompanham o tiro.',
  curse: 'JULGAMENTO DO VAZIO: inimigos feridos demais são executados em uma explosão.',
  chaos: 'CARNAVAL ARCANO: cada magia convoca dois ecos menores adicionais.',
  lastbreath: 'FÊNIX ARCANA: o Último Suspiro já renasce como uma grande explosão.',
  library: 'LIVRO DO DESTINO: o primeiro D20 de cada fase nunca fica abaixo de 10.',
  physical: 'PUNHO DO COMETA: contatos criam uma explosão de impacto.',
  drone: 'MECHA SERAFIM: a fusão de drones vira um robô de elite caçador.',
  lightning: 'TEMPESTADE DE DADOS: a cada terceira queda, dois relâmpagos secundários atingem o setor ao redor.',
  virus: 'INFECÇÃO TOTAL: alvos com muitas pilhas ficam retardados e emitem pulsos digitais visíveis.',
  cat_attack: 'NOVE GARRAS: a cada quinto ataque, o gato atinge até três criaturas ao mesmo tempo.',
  cat_support: 'PRESENTE DE BASTET: a cada terceiro drop, o gato deixa dois itens e um deles é no mínimo raro.'
};

const specialCardKeys = new Set(['library', 'lastbreath', 'chaos', 'leech', 'fragmentation', 'cat_attack_unlock', 'cat_support_unlock']);
const specialCardWeights = { library: .14, lastbreath: .18, chaos: .18, leech: .15, fragmentation: .15, cat_attack_unlock: .18, cat_support_unlock: .17 };

const cardTramas = {
  arsenal: { name: 'TRAMA DO ARSENAL', color: '#9edfff', keys: ['damage', 'shots', 'pierce', 'projectile', 'crit', 'size'], effect: 'A cada 10 ataques, dispara um projétil prismático devastador.' },
  ritual: { name: 'TRAMA DO RITUAL', color: '#c89aff', keys: ['gravity', 'chaos', 'damage', 'curse', 'echo', 'lightning', 'virus'], effect: 'Mortes de inimigos marcados ou queimando liberam uma explosão arcana.' },
  bastion: { name: 'TRAMA DO BASTIÃO', color: '#ddd8ef', keys: ['health', 'armor', 'shield', 'thorns', 'lastbreath'], effect: 'Após 8 segundos sem sofrer impacto, recebe uma Guarda Rúnica.' },
  hunt: { name: 'TRAMA DA CAÇADA', color: '#ff8cbf', keys: ['speed', 'physical', 'leech', 'crit', 'curse'], effect: 'Cada abate ativa 2,8 segundos de Ímpeto Predador.' },
  seraph: { name: 'TRAMA SERAFIM', color: '#ffe29a', keys: ['drone', 'shield', 'health', 'pierce', 'projectile'], effect: 'Drones e Mecha recebem perfuração e poder prismático.' }
};

const cardAspects = {
  pure: { name: 'PURA', color: '#d9d3ea', mult: 1, desc: 'Sem custo adicional.' },
  resonant: { name: 'RESSONANTE', color: '#9edfff', mult: 1.22, desc: 'Carta afim: efeito +22%.' },
  voracious: { name: 'VORAZ', color: '#ff88ba', mult: 1.32, desc: 'Efeito +32%, mas consome 4% da vida máxima.' }
};

const bossPantheon = [
  { name: 'RAINHA ROOTKIT', title: 'A SOBERANA DO ACESSO', special: 'PRIVILÉGIO REAL', color: '#ff70db', sigil: 'R', intro: 'ACESSO TOTAL CONCEDIDO À RAINHA', stages: ['TRONO OCULTO','SOBERANIA','ACESSO ROOT'], deck: [['royalFan','ÉDITO RUBRO',.76],['royalCross','COSTURA REAL',.88],['royalSeek','AUDIÊNCIA',.94],['royalBurst','REVOGAÇÃO',.82]], hp: 1, spd: .94, rate: 1.08, charge: 1.15, cooldown: 7.4 },
  { name: 'HIDRA DE MALWARE', title: 'O COLOSSO DO ABISMO', special: 'SOPRO DAS CINCO GARGANTAS', color: '#8fdcff', sigil: 'H', intro: 'CINCO GARGANTAS EMERGEM DO ABISMO', stages: ['A BORDA DO ABISMO','FOME SERPENTINA','ÚLTIMO SOPRO'], deck: [['burst','MORDIDA TRIPLA',.66],['seekers','PESCOÇOS RASTREADORES',.88],['sweep','SOPRO CONVERGENTE',.72],['common','DENTES DE PACOTE',.54]], hp: 1.06, spd: 1.02, rate: .94, charge: 1.05, cooldown: 6.8 },
  { name: 'CÉREBRO FIREWALL', title: 'O ARQUITETO DA BARREIRA', special: 'MURALHA QUÁDRUPLA', color: '#ff9478', sigil: 'F', intro: 'TODO CAMINHO FOI MARCADO COMO AMEAÇA', stages: ['FILTRO','BLOQUEIO TOTAL','NÚCLEO ISOLADO'], deck: [['nova','ANEL DE BLOQUEIO',.94],['spiral','REGRAS RECURSIVAS',.92],['sweep','PORTAS FECHADAS',.76],['seekers','PACOTES NEGADOS',.9]], hp: 1.18, spd: .76, rate: 1.16, charge: 1.25, cooldown: 7.8 },
  { name: 'OLHO RANSOMWARE', title: 'O COBRADOR DO VAZIO', special: 'COBRANÇA DO OLHAR', color: '#ffe071', sigil: 'O', intro: 'O PREÇO DA LIBERDADE ACABA DE SUBIR', stages: ['VIGÍLIA','COBRANÇA','PRAZO FINAL'], deck: [['sweep','COBRANÇA LINEAR',.7],['seekers','JUROS PERSEGUIDORES',.9],['burst','RESGATE IMEDIATO',.64],['common','OLHAR DA DÍVIDA',.58]], hp: .94, spd: 1.12, rate: 1.12, charge: 1.35, cooldown: 7.1 },
  { name: 'CENTOPEIA BOTNET', title: 'A LEGIÃO DE UM CORPO', special: 'ENXAME BOTNET', color: '#9bffb0', sigil: 'B', intro: 'MIL MÁQUINAS RESPONDEM A UM ÚNICO PULSO', stages: ['NÓ MESTRE','REDE INFECTADA','ENXAME TOTAL'], deck: [['spiral','ROTA DO ENXAME',.88],['nova','PULSO DE NÓS',.92],['sweep','TRÁFEGO DISTRIBUÍDO',.7],['common','PACOTE ZUMBI',.54]], hp: 1.02, spd: 1.18, rate: .9, charge: .95, cooldown: 6.5 },
  { name: 'CAVALO DE TROIA', title: 'O PRESENTE ENVENENADO', special: 'PROCISSÃO DE FALSOS', color: '#ffc080', sigil: 'T', intro: 'O PRESENTE JÁ ESTAVA ABERTO POR DENTRO', stages: ['OFERTA','CARGA OCULTA','TRAIÇÃO'], deck: [['common','PRESENTE ABERTO',.54],['burst','CARGA OCULTA',.66],['seekers','FALSOS POSITIVOS',.88],['sweep','EMBOSCADA DOURADA',.72]], hp: .98, spd: 1.22, rate: 1.05, charge: 1.1, cooldown: 6.9 },
  { name: 'COLOSSO DE SOBRECARGA', title: 'A FORNALHA DO SISTEMA', special: 'COLAPSO DO REATOR', color: '#ff9c4c', sigil: 'G', intro: 'CADA PASSO CONSOME MAIS UM MUNDO', stages: ['PEDRA DE DADOS','SOBRECARGA','COLAPSO TÉRMICO'], deck: [['nova','IMPACTO DE BLOCO',.98],['seekers','BROCAS AUTÔNOMAS',.94],['spiral','CICLO DE HASH',.96],['burst','SOBRECARGA',.72]], hp: 1.3, spd: .68, rate: 1.2, charge: 1.4, cooldown: 8.2 },
  { name: 'ANJO CORROMPIDO', title: 'O SERAFIM SEM CÉU', special: 'JULGAMENTO CORROMPIDO', color: '#e8f5ff', sigil: 'A', intro: 'O CÉU NEGOU ACESSO AO PRÓPRIO MENSAGEIRO', stages: ['QUEDA','HERESIA','JULGAMENTO'], deck: [['sweep','ASAS PROFANAS',.74],['nova','HALO PARTIDO',.94],['seekers','PENAS CAÇADORAS',.9],['burst','VEREDITO',.68]], hp: 1.08, spd: 1.08, rate: .92, charge: 1.2, cooldown: 7.2 },
  { name: 'KRAKEN DO WORMHOLE', title: 'A FOME ENTRE PORTAIS', special: 'COLAPSO DE PORTAIS', color: '#9d83ff', sigil: 'K', intro: 'ALGO IMENSO OLHA ATRAVÉS DO ESPAÇO VAZIO', stages: ['FENDA','MARÉ DIMENSIONAL','BOCA DO VAZIO'], deck: [['nova','BOCA DO PORTAL',.96],['spiral','MARÉ DIMENSIONAL',.92],['seekers','TENTÁCULOS CAÇADORES',.9],['sweep','RASGO GÊMEO',.72]], hp: 1.04, spd: .92, rate: 1.02, charge: 1.25, cooldown: 7 },
  { name: 'NÓ TERMINAL', title: 'BRUNO MIYAUT & SHOGUN', special: 'FALHA DE SISTEMA', color: '#62b9ff', sigil: 'X', intro: 'DUAS VONTADES TOMARAM O CONTROLE DO SISTEMA', stages: ['INVASÃO','CAPTCHA','FALHA CRÍTICA'], deck: [['sweep','PACOTES HOSTIS',.76],['nova','BLOQUEIO DE TELA',1],['burst','TETRIS DE EMERGÊNCIA',.72],['seekers','CURSORES CORROMPIDOS',.94]], hp: 1.22, spd: .62, rate: 1.15, charge: 1.5, cooldown: 8.4 }
];

const bossVirusForms = bossPantheon.map(boss => boss.name);

