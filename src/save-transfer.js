/* Transferência explícita entre navegador e Windows; somente dados deste jogo. */
(() => {
  'use strict';
  const KEYS = Object.freeze([
    'himiko_last_stand_meta_v1', 'himiko_last_stand_run_v1',
    'himiko_last_stand_settings_v1', 'himiko_last_stand_skin_v1',
    'himiko_threat_archive_v1', 'himiko_playtest_metrics_v1'
  ]);
  const MAX_BYTES = 5 * 1024 * 1024;
  function capture() {
    return { game: 'himiko-last-stand', version: 1, exportedAt: new Date().toISOString(),
      values: Object.fromEntries(KEYS.map(key => [key, localStorage.getItem(key)])) };
  }
  function validate(text) {
    if (typeof text !== 'string' || text.length > MAX_BYTES) throw new Error('Arquivo muito grande.');
    const data = JSON.parse(text);
    if (data?.game !== 'himiko-last-stand' || data.version !== 1 || !data.values || typeof data.values !== 'object' || Array.isArray(data.values)) throw new Error('Este arquivo não é um save de Himiko.');
    if (Object.keys(data.values).length !== KEYS.length || Object.keys(data.values).some(key => !KEYS.includes(key))) throw new Error('Save incompleto ou incompatível.');
    for (const key of KEYS) {
      const value = data.values[key];
      if (value === null) continue;
      if (typeof value !== 'string') throw new Error('Dados de progresso inválidos.');
      if (key === 'himiko_last_stand_skin_v1') {
        if (!/^[a-z0-9_-]{1,80}$/i.test(value)) throw new Error('Aparência inválida.');
        continue;
      }
      const decoded = JSON.parse(value);
      if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) throw new Error('Dados de progresso inválidos.');
      if (key.endsWith('_meta_v1') && (decoded.version !== 1 || !Array.isArray(decoded.ownedMementos))) throw new Error('Memórias incompatíveis.');
      if (key.endsWith('_run_v1') && (decoded.version !== 1 || !decoded.player || !decoded.run || !(decoded.phase >= 1))) throw new Error('Partida incompatível.');
      if (key === 'himiko_playtest_metrics_v1' && !Array.isArray(decoded.runs)) throw new Error('Histórico incompatível.');
    }
    return data;
  }
  function restore(text) {
    const data = validate(text);
    const previous = capture();
    try {
      for (const key of KEYS) {
        if (data.values[key] === null) localStorage.removeItem(key);
        else localStorage.setItem(key, data.values[key]);
      }
    } catch (error) {
      for (const key of KEYS) {
        if (previous.values[key] === null) localStorage.removeItem(key);
        else localStorage.setItem(key, previous.values[key]);
      }
      throw error;
    }
    return true;
  }
  function status(message) {
    const node = document.querySelector('#save-transfer-status');
    if (node) node.textContent = message;
  }
  function exportFile() {
    try {
      const blob = new Blob([JSON.stringify(capture(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = `Himiko-progresso-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      status('Cópia preparada. Guarde o arquivo para importar no outro jogo.');
    } catch (_) { status('Não foi possível exportar o progresso.'); }
  }
  function importFile() {
    if (globalThis.HimikoMeta?.getRun?.().started && !HimikoMeta.getRun().closed) {
      status('Use GUARDAR E SAIR e importe pelo menu inicial.'); return;
    }
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        if (file.size > MAX_BYTES) throw new Error('Arquivo muito grande.');
        const text = await file.text();
        validate(text);
        if (!window.confirm('Substituir o progresso e as configurações deste jogo pelo arquivo escolhido? Exporte uma cópia antes se quiser conservar o save atual.')) return;
        restore(text);
        location.reload();
      } catch (error) { status(`Não foi possível importar: ${error.message}`); }
    };
    input.click();
  }
  function panel() {
    return `<h2>PROGRESSO</h2><p class="settings-section-hint">Leve suas Memórias, configurações e partida entre o navegador e o Windows. A partida continua do último início de fase salvo.</p><div class="settings-actions"><button class="btn" onclick="HimikoSaveTransfer.exportFile()">EXPORTAR PROGRESSO</button><button class="btn" onclick="HimikoSaveTransfer.importFile()">IMPORTAR PROGRESSO</button></div><p class="settings-section-hint">A importação substitui o progresso deste jogo. Faça uma cópia antes.</p><p id="save-transfer-status" class="settings-section-hint" role="status"></p>`;
  }
  globalThis.HimikoSaveTransfer = Object.freeze({ capture, validate, restore, exportFile, importFile, panel });
})();
