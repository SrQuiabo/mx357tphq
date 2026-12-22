/* Experimento local e opcional: abra o jogo com ?kaykit=1 para usar o Mage. */
(() => {
  'use strict';

  if (!new URLSearchParams(location.search).has('kaykit')) return;

  const ROOT = 'assets/himiko/models/KayKit_Adventurers_2.0_FREE/KayKit_Adventurers_2.0_FREE/';
  const MODEL = `${ROOT}Characters/gltf/Mage.glb`;
  const MOVEMENT = `${ROOT}Animations/gltf/Rig_Medium/Rig_Medium_MovementBasic.glb`;
  const GENERAL = `${ROOT}Animations/gltf/Rig_Medium/Rig_Medium_General.glb`;
  const baseDraw = drawHimikoSprite;
  const status = document.createElement('div');
  Object.assign(status.style, {
    position: 'fixed', zIndex: '10000', top: '12px', left: '50%', transform: 'translateX(-50%)',
    padding: '8px 12px', border: '1px solid #9cecff88', borderRadius: '8px',
    background: '#080713dd', color: '#dffaff', font: '12px system-ui', letterSpacing: '.04em',
    boxShadow: '0 0 20px #6feaff33', pointerEvents: 'auto'
  });
  status.innerHTML = 'TESTE 3D · MAGE KAYKIT · carregando… <button style="margin-left:10px;color:#dffaff;background:#242036;border:1px solid #8d7bab;border-radius:4px;cursor:pointer">fechar teste</button>';
  status.querySelector('button').addEventListener('click', () => {
    const url = new URL(location.href); url.searchParams.delete('kaykit'); location.href = url.href;
  });
  document.body.append(status);

  let renderer, scene, camera, model, mixer, currentAction, lastFrame = performance.now(), loaded = false;
  let repeatMode, onceMode, yaw = 0, lastPlayerPosition = null, heading = '↓';
  let drawCount = 0;
  let previousState = '';
  const clips = new Map();
  const actions = new Map();

  async function load() {
    try {
      const [{ WebGLRenderer, Scene, OrthographicCamera, AmbientLight, DirectionalLight, AnimationMixer,
        LoopRepeat, LoopOnce, SRGBColorSpace, ACESFilmicToneMapping, Box3, Vector3 }, { GLTFLoader }] = await Promise.all([
        import('https://esm.sh/three@0.180.0'),
        import('https://esm.sh/three@0.180.0/examples/jsm/loaders/GLTFLoader.js')
      ]);
      repeatMode = LoopRepeat; onceMode = LoopOnce;
      const loader = new GLTFLoader();
      const [character, movement, general] = await Promise.all([
        loader.loadAsync(MODEL), loader.loadAsync(MOVEMENT), loader.loadAsync(GENERAL)
      ]);
      scene = new Scene();
      scene.add(new AmbientLight(0xffffff, 2.0));
      const keyLight = new DirectionalLight(0xffffff, 2.8); keyLight.position.set(-3, 5, 4); scene.add(keyLight);
      const fillLight = new DirectionalLight(0x9fcaff, 1.15); fillLight.position.set(3, 2, -3); scene.add(fillLight);
      model = character.scene;
      const bounds = new Box3().setFromObject(model), size = bounds.getSize(new Vector3()), center = bounds.getCenter(new Vector3());
      const height = Math.max(size.y, 0.001), scale = 1.72 / height;
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
      scene.add(model);
      camera = new OrthographicCamera(-1.02, 1.02, 1.02, -1.02, 0.01, 30);
      camera.position.set(0, 1.45, 4.7); camera.lookAt(0, .86, 0);
      renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      renderer.setSize(144, 144, false); renderer.setPixelRatio(1); renderer.outputColorSpace = SRGBColorSpace;
      renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
      renderer.setClearColor(0x000000, 0);
      mixer = new AnimationMixer(model);
      for (const clip of [...movement.animations, ...general.animations]) clips.set(clip.name, clip);
      for (const name of ['Idle_A', 'Running_A', 'Use_Item', 'Throw', 'Hit_A', 'Death_A', 'Jump_Full_Short']) {
        const clip = clips.get(name);
        if (clip) actions.set(name, mixer.clipAction(clip));
      }
      if (!actions.has('Idle_A') || !actions.has('Running_A')) throw new Error('O pacote não trouxe Idle_A e Running_A para o rig do Mage.');
      const missing = ['Use_Item', 'Throw', 'Hit_A', 'Death_A', 'Jump_Full_Short'].filter(name => !actions.has(name));
      loaded = true;
      status.firstChild.textContent = `TESTE 3D · MAGE KAYKIT${missing.length ? ` · faltam ${missing.join(', ')}` : ''} · `;
      play('Idle_A', true);
    } catch (error) {
      console.error('[KayKit playtest]', error);
      status.firstChild.textContent = `TESTE 3D · não carregou: ${error.message} · `;
    }
  }

  function play(name, loop) {
    const next = actions.get(name) || actions.get('Idle_A');
    if (next === currentAction) return;
    next.reset(); next.enabled = true; next.clampWhenFinished = !loop;
    next.setLoop(loop ? repeatMode : onceMode, loop ? Infinity : 1);
    next.fadeIn(.12).play();
    if (currentAction) currentAction.fadeOut(.12);
    currentAction = next;
  }

  function animationForState() {
    const stateName = globalThis.HimikoAnimation?.state?.() || 'idle';
    const map = {
      idle: ['Idle_A', true], run: ['Running_A', true], run_shoot: ['Running_A', true],
      shoot: ['Use_Item', true], cast: ['Throw', false], hurt: ['Hit_A', false],
      dash: ['Jump_Full_Short', false], death: ['Death_A', false]
    };
    return map[stateName] || ['Idle_A', true];
  }

  drawHimikoSprite = function () {
    drawCount++;
    if (!loaded || state === 'dead') return baseDraw();
    const [name, loop] = animationForState();
    if (name !== previousState) { previousState = name; play(name, loop); }
    const now = performance.now(), dt = Math.min(.05, Math.max(0, (now - lastFrame) / 1000)); lastFrame = now;
    if (lastPlayerPosition) {
      const dx = P.x - lastPlayerPosition.x, dy = P.y - lastPlayerPosition.y, distance = Math.hypot(dx, dy);
      if (distance > .35 && distance < 40) {
        const targetYaw = Math.atan2(dx, dy);
        const turn = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
        yaw += turn * Math.min(1, dt * 12);
        heading = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '→' : '←') : (dy > 0 ? '↓' : '↑');
      }
    }
    lastPlayerPosition = { x: P.x, y: P.y };
    if (drawCount % 60 === 1) status.firstChild.textContent = `TESTE 3D · MAGE KAYKIT · ${previousState.toUpperCase()} ${heading} · `;
    mixer.update(dt);
    model.rotation.y = yaw;
    renderer.render(scene, camera);
    HimikoShadow?.draw?.();
    x.save(); x.imageSmoothingEnabled = true; x.drawImage(renderer.domElement, -36, -72, 72, 76); x.restore();
  };

  load();
})();
