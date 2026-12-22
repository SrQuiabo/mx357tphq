/* Pose anchors in artwork pixels. Shared by the runtime rig and editable layer export. */
(() => {
  'use strict';
  // faceLight is a soft ellipse; faceGain matches the preserved face to the retouched body.
  const poses = {
    nexus: { label: 'Comunicação', neck: [1310, 432], hip: [1300, 822], head: [1299, 294, 115, 139], chest: [1248, 555, 100, 73],
      bustSides: [[1192,554,39,48],[1276,559,54,51]], bustCenter: [1228,555,15,.08],
      bustContours: [[[1184,475],[1208,491],[1234,524],[1234,569],[1208,601],[1174,588],[1160,551],[1169,505]],[[1248,476],[1287,476],[1319,501],[1330,543],[1320,592],[1278,609],[1239,591],[1223,547],[1231,508]]],
      eyes: [[1258,300,30,24],[1258,300,30,24]], mouth: [1228,356,23,16], face: [0,0,1672,941], grade: [.66,.60,.65,1.12],
      faceLight: [1243,343,78,92], faceGain: [1.10,1.20,1.11],
      hair: [[1541,579,155,217],[1214,404,20,78]], fringe: [1203,277,23,59], accessories: [[1289,191,48,40],[1357,185,48,53]],
      arms: [[1138,690,46,123],[1390,513,57,108]], shoulders: [[1178,486],[1379,439]], hands: [[1133,794,39,64],[1345,385,39,61]],
      coat: [[1457,827,79,145],[1100,895,49,92]], legs: [[1230,924,87,50],[1415,922,82,50]], cat: [1000,788,109,142], catEyes: [[976,780,21,24],[1025,780,24,24]] },
    play: { label: 'Pronta para jogar', neck: [1345,435], hip: [1360,815], head: [1347,297,123,137], chest: [1364,552,109,75],
      bustSides: [[1316,550,64,47],[1422,558,46,46]], bustCenter: [1387,554,15,-.12],
      bustContours: [[[1286,472],[1339,477],[1384,515],[1390,564],[1367,607],[1307,621],[1269,593],[1256,535],[1260,490]],[[1410,490],[1441,500],[1469,531],[1472,569],[1454,603],[1407,612],[1387,573],[1390,531]]],
      eyes: [[1316,329,29,20],[1385,350,28,21]], mouth: [1341,390,23,14], face: [1230,270,210,160], grade: [.88,.78,.82,1.08],
      faceLight: [1346,380,83,92], faceGain: [1.21,1.45,1.35],
      hair: [[984,635,145,174],[1530,513,83,161]], fringe: [1448,336,27,99], accessories: [[1290,192,57,55],[1410,214,49,51]],
      arms: [[1145,617,77,106],[1510,672,51,93]], shoulders: [[1222,469],[1461,491]], hands: [[1229,747,37,53],[1451,721,43,55]],
      coat: [[1549,854,74,122],[1188,866,72,102]], legs: [[1319,905,85,57],[1451,903,70,55]], cat: [1034,786,109,150] },
    training: { label: 'Uma pausa no treino', neck: [1310,399], hip: [1320,665], head: [1317,266,127,137], chest: [1294,487,100,68],
      bustSides: [[1249,499,40,37],[1334,493,39,31]], bustCenter: [1292,509,13,-.06],
      bustContours: [[[1235,432],[1268,440],[1289,471],[1295,515],[1273,544],[1235,545],[1209,509],[1217,464]],[[1315,438],[1356,435],[1376,458],[1370,490],[1347,508],[1313,521],[1292,512],[1295,469]]],
      eyes: [[1282,302,28,20],[1361,306,28,20]], mouth: [1321,352,23,14], face: [1225,247,197,144], grade: [.86,.76,.80,1.08],
      faceLight: [1321,343,86,92], faceGain: [1.27,1.61,1.52],
      hair: [[1055,518,147,169],[1528,523,116,208]], fringe: [1419,298,27,90], accessories: [[1230,159,51,55],[1372,158,51,53]],
      arms: [[1111,574,75,105],[1438,485,92,55]], shoulders: [[1220,398],[1420,395]], hands: [[995,696,49,43],[1238,604,37,51]],
      coat: [[1571,802,88,107],[1119,863,70,64]], legs: [[1181,764,103,72],[1374,668,70,115]], cat: [944,775,101,152], crouched: true },
    settings: { label: 'De olho na cidade', neck: [1295,411], hip: [1355,833], head: [1296,277,112,138], chest: null,
      eyes: [[1251,324,26,20],[1251,324,26,20]], mouth: [1245,374,17,14], face: [1205,277,108,122], grade: [.92,.86,.91,1.05],
      faceLight: [1248,363,65,82], faceGain: [1.19,1.46,1.39],
      hair: [[1532,480,144,217],[1113,579,102,128]], fringe: [1215,283,27,57], accessories: [[1318,183,52,57],[1387,217,43,53]],
      arms: [[1160,700,47,115],[1509,733,50,110]], shoulders: [[1220,447],[1422,450]], hands: [[1150,828,35,48],[1524,825,36,48]],
      coat: [[1260,779,124,138],[1505,878,64,106]], legs: [[1263,920,79,43],[1402,920,81,43]], cat: [1027,786,109,147], back: true },
    exit: { label: 'Último aviso', neck: [1339,436], hip: [1370,817], head: [1349,299,122,139], chest: [1369,550,110,75],
      bustSides: [[1340,550,55,46],[1428,555,43,44]], bustCenter: [1399,557,14,.05],
      bustContours: [[[1307,480],[1354,483],[1394,518],[1406,558],[1380,598],[1328,615],[1304,594],[1297,543]],[[1410,490],[1448,503],[1475,537],[1470,572],[1451,596],[1420,601],[1399,576],[1397,536]]],
      eyes: [[1316,330,29,21],[1385,353,28,21]], mouth: [1343,390,23,14], face: [1230,275,210,156], grade: [.87,.77,.81,1.08],
      faceLight: [1347,381,83,92], faceGain: [1.20,1.48,1.41],
      hair: [[969,624,138,166],[1542,509,75,145]], fringe: [1446,334,27,88], accessories: [[1290,190,57,55],[1415,214,50,52]],
      arms: [[1198,548,78,107],[1514,668,54,91]], shoulders: [[1250,469],[1455,490]], hands: [[1155,488,60,66],[1470,734,46,51]], weapon: [1149,369,72,111],
      coat: [[1552,856,77,122],[1175,870,69,102]], legs: [[1329,906,82,57],[1450,903,75,55]], cat: [1039,784,109,151] },
    skins: { label: 'Ao vento', neck: [1175,396], hip: [1085,794], head: [1190,259,111,139], chest: [1119,536,105,78],
      bustSides: [[1045,533,41,48],[1158,548,57,48]], bustCenter: [1096,551,14,-.25],
      bustContours: [[[1040,448],[1070,458],[1096,493],[1101,536],[1082,574],[1046,579],[1016,556],[1008,515],[1019,475]],[[1125,471],[1182,476],[1220,506],[1228,548],[1202,592],[1167,611],[1115,592],[1093,558],[1099,509]]],
      eyes: [[1105,267,18,20],[1166,278,29,23]], mouth: [1110,315,20,15], face: [1074,220,179,148], grade: [.88,.78,.83,1.08],
      faceLight: [1123,308,76,88], faceGain: [1.40,1.93,1.80],
      hair: [[1470,630,185,235],[1085,366,34,60]], fringe: [1101,218,30,60], accessories: [[1204,151,51,45],[1309,211,54,55]],
      arms: [[897,676,64,126],[1292,662,66,90]], shoulders: [[1041,434],[1262,469]], hands: [[758,897,49,42],[1168,780,49,66]],
      coat: [[858,861,64,110],[1275,876,71,96]], legs: [[949,899,64,46],[1060,914,63,37]], cat: [589,732,111,162] }
  };
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
  const ellipse = (x,y,e) => e ? ((x-e[0])/e[2])**2+((y-e[1])/e[3])**2 : Infinity;
  const weight = (x,y,e) => 1-smooth(.36,1.38,ellipse(x,y,e));
  // Closed splines cover the visible volume, including the skin above the garment.
  // Sample once per pose; the mesh stores these two soft weights independently of the existing rig.
  const bustCurves=new WeakMap();
  function compileBustCurve(controls){
    const points=[],n=controls.length;
    for(let i=0;i<n;i++)for(let step=0;step<8;step++){
      const t=step/8,t2=t*t,t3=t2*t,a=controls[(i+n-1)%n],b=controls[i],c=controls[(i+1)%n],d=controls[(i+2)%n];
      points.push([0,1].map(k=>.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3)));
    }
    return {points,bounds:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]};
  }
  function curveWeight(x,y,curve){
    const {points,bounds}=curve;
    if(x<bounds[0]-8||x>bounds[2]+8||y<bounds[1]-8||y>bounds[3]+8)return 0;
    let inside=false,distance=Infinity;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[j],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/Math.max(1e-8,dx*dx+dy*dy),0,1);
      distance=Math.min(distance,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));
      if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    return smooth(-8,14,inside?distance:-distance)*smooth(bounds[1]+4,bounds[1]+34,y);
  }
  function bustWeightsAt(x,y,id='nexus'){
    const p=typeof id==='object'?id:poses[id]||poses.nexus;if(!p.bustContours)return [0,0];
    let curves=bustCurves.get(p);if(!curves){curves=p.bustContours.map(compileBustCurve);bustCurves.set(p,curves);}
    const support=curves.map(curve=>curveWeight(x,y,curve));if(!support.some(Boolean))return support;
    const [cx,cy,,tilt]=p.bustCenter,center=cx+(y-cy)*tilt,right=smooth(center-3,center+3,x);
    const pinned=Math.max(weight(x,y,[...p.neck,28,36]),...p.shoulders.map(a=>weight(x,y,[...a,22,24])));
    return support.map((value,i)=>value*(i?right:1-right)*(1-pinned));
  }
  function weightsAt(x,y,id='nexus') {
    const p=poses[id]||poses.nexus;
    const head=(1-smooth(p.neck[1]-47,p.neck[1]+39,y))*smooth(p.head[0]-p.head[2]-32,p.head[0]-p.head[2]+6,x);
    const chest=weight(x,y,p.chest);
    const armL=weight(x,y,p.arms[0]),armR=weight(x,y,p.arms[1]);
    const handL=weight(x,y,p.hands[0]),handR=weight(x,y,p.hands[1]);
    const weapon=weight(x,y,p.weapon);
    const solid=Math.max(chest,armL,armR,handL,handR,weapon);
    const hairL=weight(x,y,p.hair[0])*(1-solid)*(1-head);
    const hairR=weight(x,y,p.hair[1])*(1-solid)*(1-head);
    const upper=1-smooth(p.neck[1]+85,p.hip[1]+80,y);
    return [head*(1-weapon),upper,armL,armR,hairL,hairR,weight(x,y,p.fringe),
      Math.max(...p.coat.map(e=>weight(x,y,e)))*(1-head),chest,
      handL,handR,Math.max(...p.accessories.map(e=>weight(x,y,e))),
      weight(x,y,p.legs[0]),weight(x,y,p.legs[1]),weapon,0];
  }
  function regionAt(x,y,id='nexus') {
    const p=poses[id]||poses.nexus;
    if(ellipse(x,y,p.weapon)<1) return 'weapon';
    if(p.accessories.some(e=>ellipse(x,y,e)<1)) return 'accessory';
    if(ellipse(x,y,p.head)<1) return 'head';
    if(p.hands.some(e=>ellipse(x,y,e)<1)) return 'hand';
    if(ellipse(x,y,p.chest)<1||Math.max(...bustWeightsAt(x,y,p))>.18) return 'bust';
    if(p.arms.some(e=>ellipse(x,y,e)<1)) return 'arm';
    if(p.hair.some(e=>ellipse(x,y,e)<1.25)) return 'hair';
    if(p.legs.some(e=>ellipse(x,y,e)<1)) return 'leg';
    if(p.coat.some(e=>ellipse(x,y,e)<1.2)) return 'coat';
    return p.back?'back':'body';
  }
  function bustTargetAt(x,y,id='nexus'){
    const p=typeof id==='object'?id:poses[id]||poses.nexus;
    if(!p.bustSides||!p.bustCenter||ellipse(x,y,p.chest)>=1&&Math.max(...bustWeightsAt(x,y,p))<=.18)return null;
    const [cx,cy,width,tilt]=p.bustCenter,offset=x-cx-(y-cy)*tilt;
    return offset < -width?'left':offset > width?'right':'both';
  }
  function partAt(x,y,id='nexus') {
    const p=poses[id]||poses.nexus,r=regionAt(x,y,id);
    if(r==='head') {
      if(p.eyes.some(e=>ellipse(x,y,e)<1.35))return 'olhos';
      if(ellipse(x,y,p.mouth)<1.3)return 'boca';
      if(ellipse(x,y,p.fringe)<1 || y<p.head[1]-25)return 'franja';
      return 'cabeca';
    }
    const side = x<p.neck[0]?'esquerdo':'direito';
    return ({accessory:'acessorios',hair:'cabelo-'+side,arm:'braco-'+side,hand:'mao-'+side,
      bust:'torax',body:'abdomen',back:'costas',coat:'jaqueta-'+side,leg:'perna-'+side,weapon:'arma'})[r];
  }
  const lines = {
    head: ['Ai! Isso foi um peteleco?', 'Ei! Minha testa não é um botão.', 'Senti, viu?', 'Poxa… bem na cabeça?', 'Você podia só me chamar.', 'Ai. Precisava disso?', 'Estou aqui, não precisa testar.', 'Eu estava pensando, sabia?', 'Minha concentração foi embora com esse peteleco.', 'Se era pra chamar atenção, conseguiu.'],
    hair: ['Ei, cuidado com o cabelo.', 'O vento já está bagunçando o suficiente.', 'Devagar. Isso embaraça.', 'Gostou da cor das pontas?', 'Demorei para arrumar essas mechas.', 'Solta essa mecha, por favor.', 'O cabelo tem vontade própria hoje.', 'Eu senti esse puxãozinho.', 'Não vale fazer nó.', 'Pronto. Mais uma mecha fora do lugar.'],
    bust: ['Ei! Olha onde você clica.', 'Respeita o meu espaço.', 'Aí não. Entendeu?', 'Pode tirar essa mão daí.', 'Isso passou do limite.', 'Não gostei. Pare.', 'Os botões do menu ficam do outro lado.', 'Um pouco de respeito, por favor.', 'Você sabe muito bem que isso não é um botão.', 'Não vou achar graça disso.'],
    arm: ['Quer que eu te acompanhe?', 'Estou pronta. Pode escolher a missão.', 'O que foi? Estou ouvindo.', 'Esse braço ainda está cansado do treino.', 'Calma, não precisa me cutucar.', 'Pode falar, você tem minha atenção.', 'Mais uma missão?', 'Eu estava só alongando o ombro.'],
    hand: ['Quer uma mão?', 'Essa mão está ocupada.', 'Um toque já basta.', 'Está tentando me chamar para sair?', 'Cuidado com os dedos.', 'Pode deixar, eu te acompanho.', 'Você podia dizer “oi”.', 'Está tudo bem. Eu estou aqui.'],
    coat: ['Cuidado com a jaqueta.', 'Essa jaqueta já passou por muita coisa.', 'Ei, sem puxar a manga.', 'Gostou dos detalhes azuis?', 'Eu gosto dela assim mesmo.', 'Não mexe no bolso. É meu.', 'Já está ventando, ajuda aí.', 'Vai acabar soltando a costura.'],
    leg: ['Ei, deixa eu manter o equilíbrio.', 'Precisa de alguma coisa?', 'Estou tentando ficar confortável.', 'Sem rasteira, por favor.', 'Minhas pernas já correram o suficiente hoje.', 'Me dá um segundo para descansar.', 'Essa pose não se sustenta sozinha.', 'Assim eu perco o apoio.'],
    accessory: ['Cuidado com o fone!', 'Essas orelhinhas não são botões.', 'Você quase mudou a música.', 'Estou ouvindo minha parte favorita.', 'Gostou do fone?', 'Pode falar. Eu abaixo o volume.', 'O fone está no lugar certo, obrigada.', 'Só não mexe nos encaixes.'],
    body: ['O que foi?', 'Você quer me chamar?', 'Estou respirando fundo antes da próxima.', 'Um pouco de calma antes da missão.', 'Ei. Eu sinto cócegas.', 'Podia só falar comigo.', 'Estou aqui. Escolhe o próximo passo.', 'Vamos ficar aqui olhando a cidade?'],
    back: ['Eu ouvi você chegando.', 'Sim, estou de costas. Ainda sinto.', 'Quer que eu me vire?', 'A vista está bonita daqui.', 'Pode falar, estou ouvindo.', 'Um toque no ombro já resolvia.', 'Estava só olhando as luzes.', 'Está na hora de ir?'],
    weapon: ['Cuidado. Não mexe nisso.', 'Deixa o equipamento comigo.', 'Essa parte não é brinquedo.', 'Eu cuido da arma. Você escolhe a missão.', 'Mantenha os dedos longe do equipamento.', 'Está tentando inspecionar minha arma?'],
    repeat: ['Eu já senti da primeira vez.', 'Calma com esses cliques.', 'Um de cada vez. Eu estou aqui.', 'Você está testando minha paciência?', 'Já entendi. Pode parar de cutucar.', 'Está tentando bater algum recorde?', 'Pausa. Respira comigo.', 'Não precisa insistir tanto.', 'Vamos usar essa energia na missão?', 'Eu não vou desaparecer se você parar de clicar.'],
    headRepeat: ['Ai! Chega de peteleco.', 'Minha cabeça merece uma trégua.', 'Já deu. Isso incomoda.', 'Mais um desses e eu vou ficar brava.', 'Pode parar de mirar na minha testa?', 'Está vendo minha cara? Pois é.'],
    bustRepeat: ['Eu já pedi para parar.', 'Não. De novo: não.', 'Você está insistindo no lugar errado.', 'Chega. Respeita o que eu falei.', 'Não mudou de ideia nenhuma. Pare.', 'Eu não dei permissão para isso.']
  };
  function createDialogue(random=Math.random) {
    const bags=new Map(), history=[];
    let previousRegion='', streak=0, lastTime=-Infinity, rapid=0;
    return {
      next(region,now) {
        rapid=now-lastTime<1.1?rapid+1:1;
        streak=region===previousRegion&&now-lastTime<9?streak+1:1;
        previousRegion=region;lastTime=now;
        const repeated=streak>=3||rapid>=5;
        const key=region==='bust'&&streak>1?'bustRepeat':region==='head'&&repeated?'headRepeat':repeated?'repeat':region;
        let bag=bags.get(key);
        if(!bag?.length){bag=[...(lines[key]||lines.body)]; for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}bags.set(key,bag);}
        let index=bag.findIndex(s=>!history.includes(s));if(index<0)index=0;
        const text=bag.splice(index,1)[0];history.push(text);if(history.length>8)history.shift();
        return {text,angry:region==='bust'||repeated,streak,rapid};
      }
    };
  }
  globalThis.HimikoPortraitData=Object.freeze({poses,weightsAt,bustWeightsAt,regionAt,bustTargetAt,partAt,createDialogue,lines,ellipse});
})();
