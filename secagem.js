(function () {
  'use strict';
  var STORAGE_KEY = 'acompanhamento-secagem';
  var secData = { '12': [], '13': [], '14': [] };
  var producao = [];
  var produtoAcabado = [];
  var mediaLeite = { ms: '', acidez: '', umidade: '0.10%', ph: '' };
  var mediaPa = { ms: '', acidez: '', umidade: '', ph: '' };
  var COLS_SEC = ['hora', 'silo', 'volume', 'horasSilo', 'status', 'temperatura', 'acidez', 'mg', 'esd', 'ph'];
  var COLS_PROD = ['data', 'hora', 'tipoSecagem', 'turno', 'horaSaida', 'qtd', 'umidade', 'acidez'];
  var COLS_PRODUTO = ['acidez', 'umidade', 'mg', 'sabor', 'odor', 'cor', 'aspecto'];

  function getSecArr(secId) {
    var id = String(secId);
    if (!secData[id]) secData[id] = [];
    return secData[id];
  }
  function getSecIds() {
    return Object.keys(secData).map(Number).sort(function (a, b) { return a - b; });
  }
  function nextSecId() {
    var ids = getSecIds();
    return ids.length ? Math.max.apply(null, ids) + 1 : 12;
  }

  function toast(msg) {
    var el = document.getElementById('secagem-toast');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); setTimeout(function () { el.classList.add('hidden'); }, 2500); }
  }
  function parseNum(s) {
    return parseFloat(String(s || '').replace(/\./g, '').replace(',', '.')) || NaN;
  }
  function fmtNum(n, dec) {
    if (n === undefined || n === null || (typeof n === 'number' && isNaN(n))) return '';
    return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 2 });
  }

  function updateEstCell(tr) {
    var esdInp = tr.querySelector('[data-col="esd"]');
    var mgInp = tr.querySelector('[data-col="mg"]');
    var estInp = tr.querySelector('.secagem-col-est input');
    if (estInp && esdInp && mgInp) {
      var v = parseNum(esdInp.value) + parseNum(mgInp.value);
      estInp.value = isNaN(v) ? '' : fmtNum(v, 4);
    }
  }

  function mkRowSec(arr, secId, index) {
    var tbody = document.getElementById('secagem-tbody-' + secId);
    if (!tbody) return;
    var row = arr[index] || {};
    var tr = document.createElement('tr');
    tr.dataset.index = index;
    COLS_SEC.forEach(function (col) {
      var td = document.createElement('td');
      if (col === 'temperatura') td.className = 'secagem-cell-temperatura';
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.value = row[col] !== undefined ? String(row[col]) : '';
      inp.dataset.col = col;
      inp.addEventListener('change', function () {
        if (arr[index]) arr[index][col] = inp.value;
        if (col === 'esd' || col === 'mg') updateEstCell(tr);
        renderSecMedias(secId);
      });
      if (col === 'temperatura') {
        var wrap = document.createElement('span');
        wrap.className = 'secagem-temp-wrap';
        wrap.innerHTML = '<span class="secagem-temp-icon" title="Temperatura" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg></span>';
        wrap.appendChild(inp);
        td.appendChild(wrap);
      } else {
        td.appendChild(inp);
      }
      tr.appendChild(td);
      if (col === 'esd') {
        var tdEst = document.createElement('td');
        tdEst.className = 'secagem-col-est';
        var inpEst = document.createElement('input');
        inpEst.type = 'text';
        inpEst.readOnly = true;
        inpEst.className = 'secagem-input-est';
        var esdVal = parseNum(row.esd);
        var mgVal = parseNum(row.mg);
        inpEst.value = (!isNaN(esdVal) || !isNaN(mgVal)) ? fmtNum((esdVal || 0) + (mgVal || 0), 4) : '';
        tdEst.appendChild(inpEst);
        tr.appendChild(tdEst);
      }
    });
    var tdDel = document.createElement('td');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-outline btn-sm';
    btn.textContent = 'Remover';
    btn.addEventListener('click', function () { arr.splice(index, 1); renderSec(secId); });
    tdDel.appendChild(btn);
    tr.appendChild(tdDel);
    tbody.appendChild(tr);
  }

  function renderSec(secId) {
    var arr = getSecArr(secId);
    var tbody = document.getElementById('secagem-tbody-' + secId);
    if (!tbody) return;
    tbody.innerHTML = '';
    arr.forEach(function (row, i) { mkRowSec(arr, secId, i); });
    renderSecMedias(secId);
  }

  function syncSecDataFromDom() {
    getSecIds().forEach(function (secId) {
      var id = String(secId);
      var tbody = document.getElementById('secagem-tbody-' + id);
      if (!tbody) return;
      var arr = getSecArr(secId);
      tbody.querySelectorAll('tr[data-index]').forEach(function (tr) {
        var i = parseInt(tr.dataset.index, 10);
        if (isNaN(i) || !arr[i]) return;
        COLS_SEC.forEach(function (col) {
          var inp = tr.querySelector('[data-col="' + col + '"]');
          if (inp) arr[i][col] = inp.value;
        });
      });
    });
  }

  function updateMediasLeiteFluidoFromSec() {
    syncSecDataFromDom();
    var sumMg = 0, sumAcidez = 0, sumPh = 0, nPh = 0;
    var sec12Mg = 0, sec12Acidez = 0, sec12Ph = 0, nSec12Ph = 0;
    getSecIds().forEach(function (secId) {
      var arr = getSecArr(secId);
      var isSec12 = secId === 12;
      arr.forEach(function (r) {
        var mg = parseNum(r.mg);
        if (!isNaN(mg)) {
          sumMg += mg;
          if (isSec12) sec12Mg += mg;
        }
        var ac = parseNum(r.acidez);
        if (!isNaN(ac)) {
          sumAcidez += ac;
          if (isSec12) sec12Acidez += ac;
        }
        var ph = parseNum(r.ph);
        if (!isNaN(ph)) {
          sumPh += ph;
          nPh++;
          if (isSec12) { sec12Ph += ph; nSec12Ph++; }
        }
      });
    });
    var elMs = document.getElementById('sec-media-ms');
    var elAc = document.getElementById('sec-media-acidez');
    var elPh = document.getElementById('sec-media-ph');
    if (elMs) elMs.value = sumMg !== 0 ? fmtNum(sumMg, 4) + '%' : '';
    if (elAc) elAc.value = sumAcidez !== 0 ? fmtNum(sumAcidez, 3) + '%' : '';
    if (elPh) elPh.value = nPh > 0 ? fmtNum(sumPh / nPh, 2) : '';
  }

  function syncProdutoAcabadoFromDom() {
    var tbody = document.getElementById('secagem-tbody-produto');
    if (!tbody) return;
    initProdutoAcabado();
    tbody.querySelectorAll('tr[data-index]').forEach(function (tr) {
      var i = parseInt(tr.dataset.index, 10);
      if (isNaN(i) || !produtoAcabado[i]) return;
      COLS_PRODUTO.forEach(function (col) {
        var inp = tr.querySelector('[data-col="' + col + '"]');
        if (inp) produtoAcabado[i][col] = inp.value;
      });
    });
  }

  function updateMediasProdutoAcabadoFromTable() {
    syncProdutoAcabadoFromDom();
    var sumMg = 0, sumAcidez = 0, sumUmidade = 0;
    produtoAcabado.forEach(function (r) {
      var mg = parseNum(r.mg);
      if (!isNaN(mg)) sumMg += mg;
      var ac = parseNum(r.acidez);
      if (!isNaN(ac)) sumAcidez += ac;
      var um = parseNum(r.umidade);
      if (!isNaN(um)) sumUmidade += um;
    });
    var elMs = document.getElementById('sec-media-pa-ms');
    var elAc = document.getElementById('sec-media-pa-acidez');
    var elUm = document.getElementById('sec-media-pa-umidade');
    if (elMs) elMs.value = sumMg !== 0 ? fmtNum(sumMg, 4) + '%' : '';
    if (elAc) elAc.value = sumAcidez !== 0 ? fmtNum(sumAcidez, 3) + '%' : '';
    if (elUm) elUm.value = sumUmidade !== 0 ? fmtNum(sumUmidade, 3) + '%' : '';
  }

  function renderSecMedias(secId) {
    var arr = getSecArr(secId);
    var tfoot = document.getElementById('secagem-tfoot-' + secId);
    if (!tfoot) return;
    var n = 0, sumTemp = 0, sumAc = 0, sumMg = 0, sumEsd = 0, sumEst = 0, sumPh = 0;
    var nTemp = 0, nAc = 0, nMg = 0, nEsd = 0, nPh = 0;
    var sumVolume = 0, sumHorasSilo = 0, sumAcidez = 0;
    arr.forEach(function (r) {
      var v = parseNum(r.volume); if (!isNaN(v)) sumVolume += v;
      var h = parseNum(r.horasSilo); if (!isNaN(h)) sumHorasSilo += h;
      var t = parseNum(r.temperatura); if (!isNaN(t)) { sumTemp += t; nTemp++; }
      var a = parseNum(r.acidez); if (!isNaN(a)) { sumAc += a; sumAcidez += a; nAc++; }
      var mg = parseNum(r.mg); if (!isNaN(mg)) { sumMg += mg; nMg++; }
      var e = parseNum(r.esd); if (!isNaN(e)) { sumEsd += e; nEsd++; }
      sumEst += (parseNum(r.esd) || 0) + (parseNum(r.mg) || 0); n++;
      var p = parseNum(r.ph); if (!isNaN(p)) { sumPh += p; nPh++; }
    });
    tfoot.innerHTML = '';
    var tr = document.createElement('tr');
    tr.className = 'secagem-medias-row';
    var td0 = document.createElement('td'); td0.innerHTML = '<strong>MÉDIAS</strong>'; tr.appendChild(td0);
    tr.appendChild(document.createElement('td')); // SILO
    var tdVol = document.createElement('td'); tdVol.textContent = sumVolume !== 0 ? fmtNum(sumVolume, 0) : ''; tr.appendChild(tdVol); // VOLUME (soma)
    var tdHor = document.createElement('td'); tdHor.textContent = sumHorasSilo !== 0 ? fmtNum(sumHorasSilo, 0) : ''; tr.appendChild(tdHor); // HORAS/SILO (soma)
    tr.appendChild(document.createElement('td')); // STATUS
    var tdT = document.createElement('td'); tdT.className = 'secagem-cell-temperatura';
    if (nTemp > 0) {
      tdT.innerHTML = '<span class="secagem-temp-icon"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg></span> ' + fmtNum(sumTemp / nTemp, 2);
    }
    tr.appendChild(tdT);
    var tdA = document.createElement('td'); tdA.textContent = sumAcidez !== 0 ? fmtNum(sumAcidez, 3) + '%' : ''; tr.appendChild(tdA); // ACIDEZ (soma)
    var mediaMgVezesSomaMg = nMg > 0 ? (sumMg / nMg) * sumMg : 0;
    var tdMg = document.createElement('td'); tdMg.textContent = mediaMgVezesSomaMg !== 0 ? fmtNum(mediaMgVezesSomaMg, 4) + '%' : ''; tr.appendChild(tdMg); // MÉDIA MG × soma de todas as MG
    var mediaEsdVezesSomaEsd = nEsd > 0 ? (sumEsd / nEsd) * sumEsd : 0;
    var tdE = document.createElement('td'); tdE.textContent = mediaEsdVezesSomaEsd !== 0 ? fmtNum(mediaEsdVezesSomaEsd, 4) + '%' : ''; tr.appendChild(tdE); // MÉDIA ESD × soma de todas as ESD
    var mediaEstVezesSomaEst = n > 0 ? (sumEst / n) * sumEst : 0;
    var tdEst = document.createElement('td'); tdEst.textContent = mediaEstVezesSomaEst !== 0 ? fmtNum(mediaEstVezesSomaEst, 4) + '%' : ''; tr.appendChild(tdEst); // MÉDIA EST × soma de todas as EST
    var tdP = document.createElement('td'); tdP.textContent = nPh > 0 ? fmtNum(sumPh / nPh, 2) + '%' : ''; tr.appendChild(tdP); // PH (média)
    tr.appendChild(document.createElement('td'));
    tfoot.appendChild(tr);
  }

  function mkRowProd(row, index) {
    var tbody = document.getElementById('secagem-tbody-prod');
    if (!tbody) return;
    var tr = document.createElement('tr');
    tr.dataset.index = index;
    COLS_PROD.forEach(function (col) {
      var td = document.createElement('td');
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.value = row[col] !== undefined ? String(row[col]) : '';
      inp.dataset.col = col;
      inp.addEventListener('change', function () { if (producao[index]) producao[index][col] = inp.value; });
      td.appendChild(inp);
      tr.appendChild(td);
    });
    var tdDel = document.createElement('td');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-outline btn-sm';
    btn.textContent = 'Remover';
    btn.addEventListener('click', function () { producao.splice(index, 1); renderProducao(); });
    tdDel.appendChild(btn);
    tr.appendChild(tdDel);
    tbody.appendChild(tr);
  }

  function renderProducao() {
    var tbody = document.getElementById('secagem-tbody-prod');
    if (!tbody) return;
    tbody.innerHTML = '';
    producao.forEach(function (row, i) { mkRowProd(row, i); });
  }

  function initProdutoAcabado() {
    if (produtoAcabado.length === 24) return;
    while (produtoAcabado.length < 24) {
      var row = {};
      COLS_PRODUTO.forEach(function (c) { row[c] = ''; });
      produtoAcabado.push(row);
    }
  }

  function mkRowProduto(row, index) {
    var tbody = document.getElementById('secagem-tbody-produto');
    if (!tbody) return;
    var tr = document.createElement('tr');
    tr.dataset.index = index;
    var hora = (index < 10 ? '0' + index : index) + ':00:00';
    var tdHora = document.createElement('td');
    tdHora.textContent = hora;
    tdHora.className = 'secagem-produto-hora';
    tr.appendChild(tdHora);
    COLS_PRODUTO.forEach(function (col) {
      var td = document.createElement('td');
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.value = row[col] !== undefined ? String(row[col]) : '';
      inp.dataset.col = col;
      inp.dataset.index = index;
      inp.addEventListener('change', function () {
        if (produtoAcabado[index]) produtoAcabado[index][col] = inp.value;
      });
      td.appendChild(inp);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  }

  function renderProdutoAcabado() {
    initProdutoAcabado();
    var tbody = document.getElementById('secagem-tbody-produto');
    if (!tbody) return;
    tbody.innerHTML = '';
    produtoAcabado.forEach(function (row, i) { mkRowProduto(row, i); });
  }

  function addRow(secId) {
    if (secId === 'prod') {
      producao.push({}); COLS_PROD.forEach(function (c) { producao[producao.length - 1][c] = ''; }); renderProducao();
    } else {
      var arr = getSecArr(secId);
      var row = {};
      COLS_SEC.forEach(function (c) { row[c] = ''; });
      row.silo = 'Silo ' + secId;
      arr.push(row);
      renderSec(secId);
    }
    toast('Linha adicionada.');
  }

  function salvar() {
    getSecIds().forEach(function (secId) {
      var arr = getSecArr(secId);
      var tbody = document.getElementById('secagem-tbody-' + secId);
      if (tbody) tbody.querySelectorAll('tr[data-index]').forEach(function (tr) {
        var i = parseInt(tr.dataset.index, 10);
        if (isNaN(i) || !arr[i]) return;
        COLS_SEC.forEach(function (col) {
          var inp = tr.querySelector('[data-col="' + col + '"]');
          if (inp) arr[i][col] = inp.value;
        });
      });
    });
    var tbodyProd = document.getElementById('secagem-tbody-prod');
    if (tbodyProd) tbodyProd.querySelectorAll('tr[data-index]').forEach(function (tr) {
      var i = parseInt(tr.dataset.index, 10);
      if (isNaN(i) || !producao[i]) return;
      COLS_PROD.forEach(function (col) {
        var inp = tr.querySelector('[data-col="' + col + '"]');
        if (inp) producao[i][col] = inp.value;
      });
    });
    var tbodyProduto = document.getElementById('secagem-tbody-produto');
    if (tbodyProduto) tbodyProduto.querySelectorAll('tr[data-index]').forEach(function (tr) {
      var i = parseInt(tr.dataset.index, 10);
      if (isNaN(i) || !produtoAcabado[i]) return;
      COLS_PRODUTO.forEach(function (col) {
        var inp = tr.querySelector('[data-col="' + col + '"]');
        if (inp) produtoAcabado[i][col] = inp.value;
      });
    });
    mediaLeite.ms = (document.getElementById('sec-media-ms') || {}).value || '';
    mediaLeite.acidez = (document.getElementById('sec-media-acidez') || {}).value || '';
    mediaLeite.ph = (document.getElementById('sec-media-ph') || {}).value || '';
    mediaPa.ms = (document.getElementById('sec-media-pa-ms') || {}).value || '';
    mediaPa.acidez = (document.getElementById('sec-media-pa-acidez') || {}).value || '';
    mediaPa.umidade = (document.getElementById('sec-media-pa-umidade') || {}).value || '';
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ secData: secData, producao: producao, produtoAcabado: produtoAcabado, mediaLeite: mediaLeite, mediaPa: mediaPa }));
      toast('Salvo.');
    } catch (e) { toast('Erro ao salvar.'); }
  }

  function carregar() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { toast('Nenhum dado salvo.'); return; }
      var p = JSON.parse(raw);
      if (p.secData && typeof p.secData === 'object') {
        secData = p.secData;
      } else {
        secData = {
          '12': p.sec12 || [],
          '13': p.sec13 || [],
          '14': p.sec14 || []
        };
      }
      getSecIds().forEach(function (id) {
        getSecArr(id).forEach(function (row) {
          row.volume = row.volume != null ? row.volume : (row.volumes != null ? row.volumes : '');
          row.temperatura = row.temperatura != null ? row.temperatura : (row.tempAmbiente != null ? row.tempAmbiente : '');
          row.silo = row.silo != null ? row.silo : ('Silo ' + id);
          if (row.horasSilo === undefined) row.horasSilo = '';
          if (row.status === undefined) row.status = '';
          if (row.mg === undefined) row.mg = '';
          if (row.esd === undefined) row.esd = '';
        });
      });
      producao = p.producao || [];
      produtoAcabado = p.produtoAcabado || [];
      if (p.mediaLeite) mediaLeite = p.mediaLeite;
      if (p.mediaPa) mediaPa = p.mediaPa;
      getSecIds().forEach(function (id) { ensureSecUi(String(id)); });
      getSecIds().forEach(function (id) { renderSec(String(id)); });
      renderProducao();
      renderProdutoAcabado();
      var       el = document.getElementById('sec-media-ms'); if (el) el.value = mediaLeite.ms || '';
      el = document.getElementById('sec-media-acidez'); if (el) el.value = mediaLeite.acidez || '';
      el = document.getElementById('sec-media-ph'); if (el) el.value = mediaLeite.ph || '';
      el = document.getElementById('sec-media-pa-ms'); if (el) el.value = mediaPa.ms || '';
      el = document.getElementById('sec-media-pa-acidez'); if (el) el.value = mediaPa.acidez || '';
      el = document.getElementById('sec-media-pa-umidade'); if (el) el.value = mediaPa.umidade || '';
      toast('Carregado.');
    } catch (e) { toast('Erro ao carregar.'); }
  }

  document.getElementById('secagem-panel-leite') && document.getElementById('secagem-panel-leite').addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('.secagem-add-row');
    if (btn && btn.getAttribute('data-sec')) addRow(btn.getAttribute('data-sec'));
  });
  var saveBtn = document.getElementById('secagem-salvar');
  var loadBtn = document.getElementById('secagem-carregar');
  if (saveBtn) saveBtn.addEventListener('click', salvar);
  if (loadBtn) loadBtn.addEventListener('click', carregar);
  var recalcBtn = document.getElementById('secagem-recalcular-medias');
  if (recalcBtn) recalcBtn.addEventListener('click', function () {
    updateMediasLeiteFluidoFromSec();
    updateMediasProdutoAcabadoFromTable();
    toast('Médias recalculadas.');
  });

  function ensureSecUi(secId) {
    var id = String(secId);
    if (document.getElementById('secagem-topico-' + id)) return;
    var topicos = document.getElementById('secagem-topicos');
    var content = document.querySelector('.secagem-topicos-content');
    if (!topicos || !content) return;
    var tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'secagem-topico-tab';
    tab.setAttribute('data-sec', id);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', 'false');
    tab.textContent = 'SEC ' + id;
    tab.addEventListener('click', function () { showSecagemTopico(id); });
    topicos.appendChild(tab);
    var panel = document.createElement('div');
    panel.className = 'secagem-topico';
    panel.id = 'secagem-topico-' + id;
    panel.setAttribute('data-sec', id);
    panel.setAttribute('role', 'tabpanel');
    panel.innerHTML =
      '<div class="secagem-block">' +
      '<h4 class="secagem-block-title">SEC ' + id + '</h4>' +
      '<div class="table-wrapper">' +
      '<table class="secagem-table">' +
      '<thead><tr><th>HORA</th><th>SILO</th><th>VOLUME</th><th>HORAS/SILO</th><th>STATUS</th><th>TEMPERATURA</th><th>ACIDEZ</th><th>MG</th><th>ESD</th><th>EST</th><th>PH</th><th></th></tr></thead>' +
      '<tbody id="secagem-tbody-' + id + '"></tbody>' +
      '<tfoot id="secagem-tfoot-' + id + '"></tfoot>' +
      '</table></div>' +
      '<button type="button" class="btn btn-outline btn-sm secagem-add-row" data-sec="' + id + '">+ Linha</button>' +
      '</div>';
    content.appendChild(panel);
  }

  function adicionarSec() {
    var id = nextSecId();
    getSecArr(id);
    ensureSecUi(id);
    showSecagemTopico(String(id));
    renderSec(String(id));
    toast('SEC ' + id + ' adicionado.');
  }

  var addSecBtn = document.getElementById('secagem-adicionar-sec');
  if (addSecBtn) addSecBtn.addEventListener('click', adicionarSec);

  var hasAnyData = getSecIds().some(function (id) { return getSecArr(id).length > 0; });
  if (!hasAnyData) {
    secData['12'] = [{ hora: '00:00', silo: 'Silo 12', volume: '21892', horasSilo: '54', status: '', temperatura: '5', acidez: '0,133', mg: '0', esd: '0,0846', ph: '6,79' }];
    secData['13'] = [{ hora: '07:00', silo: 'Silo 13', volume: '', horasSilo: '', status: '', temperatura: '', acidez: '', mg: '', esd: '', ph: '' }];
    secData['14'] = [{ hora: '07:00', silo: 'Silo 14', volume: '', horasSilo: '', status: '', temperatura: '', acidez: '', mg: '', esd: '', ph: '' }];
  }
  renderSec('12');
  renderSec('13');
  renderSec('14');
  renderProducao();
  renderProdutoAcabado();

  var secagemMenu = document.getElementById('secagem-menu');
  var secagemPanels = document.querySelectorAll('.secagem-panel');
  function showSecagemMenu() {
    if (secagemMenu) secagemMenu.classList.remove('hidden');
    secagemPanels.forEach(function (p) { p.classList.add('hidden'); });
  }
  function showSecagemPanel(panelId) {
    if (secagemMenu) secagemMenu.classList.add('hidden');
    secagemPanels.forEach(function (p) {
      p.classList.toggle('hidden', p.id !== 'secagem-panel-' + panelId);
    });
    if (panelId === 'medias') {
      updateMediasLeiteFluidoFromSec();
      updateMediasProdutoAcabadoFromTable();
    }
  }
  document.querySelectorAll('.secagem-menu-card').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var panel = btn.getAttribute('data-panel');
      if (panel) showSecagemPanel(panel);
    });
  });
  document.querySelectorAll('.secagem-panel-back').forEach(function (btn) {
    btn.addEventListener('click', showSecagemMenu);
  });

  function showSecagemTopico(secId) {
    var sid = String(secId);
    document.querySelectorAll('.secagem-topico-tab').forEach(function (t) {
      var active = t.getAttribute('data-sec') === sid;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.secagem-topico').forEach(function (p) {
      p.classList.toggle('active', p.getAttribute('data-sec') === sid);
    });
  }
  document.querySelectorAll('.secagem-topico-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var sec = btn.getAttribute('data-sec');
      if (sec) showSecagemTopico(sec);
    });
  });
})();
