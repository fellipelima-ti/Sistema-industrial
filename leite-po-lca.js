(function () {
  'use strict';
  var STORAGE_KEY = 'leite-po-lca-planilha';
  var TURNO_LABELS = ['00:00 às 06:00', '06:00 às 12:00', '12:00 às 18:00', '18:00 às 00:00'];
  var PRODUCAO_ROWS = [
    { id: 'fast200', label: 'FAST 200g' },
    { id: 'vs300', label: 'VS 300' },
    { id: 'bosch', label: 'BOSCH' },
    { id: 'maqj', label: 'Máq. J' },
    { id: 'maqk', label: 'Máq. K' }
  ];
  var TOTAL_ROWS = [
    { id: 'total750', label: 'TOTAL 750g', source: 'vs300' },
    { id: 'total200', label: 'TOTAL 200 g', source: 'fast200' },
    { id: 'totalmaqj', label: 'TOTAL MÁQ J', source: 'maqj' },
    { id: 'totalmaqk', label: 'TOTAL MÁQ K', source: 'maqk' }
  ];
  var EVAP_ROWS = [{ id: 'lpi', label: 'LPI' }, { id: 'lca', label: 'LCA' }];
  var dataPorData = {};

  function getDataHoje() {
    var el = document.getElementById('leite-lca-data');
    var key = el && el.value ? el.value : new Date().toISOString().slice(0, 10);
    if (!dataPorData[key]) {
      dataPorData[key] = {
        producao: {},
        obs: ['', '', '', ''],
        evap1: { lpi: ['', '', '', ''], lca: ['', '', '', ''] },
        evap2: { lpi: ['', '', '', ''], lca: ['', '', '', ''] }
      };
      PRODUCAO_ROWS.forEach(function (r) { dataPorData[key].producao[r.id] = ['', '', '', '']; });
    }
    return dataPorData[key];
  }

  function toast(msg) {
    var el = document.getElementById('leite-lca-toast');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); setTimeout(function () { el.classList.add('hidden'); }, 2500); }
  }

  function parseNum(s) {
    if (s == null || s === '') return NaN;
    return parseFloat(String(s).replace(/\./g, '').replace(',', '.')) || NaN;
  }

  function fmtNum(n) {
    if (n === undefined || n === null || isNaN(n)) return '';
    return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  }

  function renderProducaoTurno() {
    var tbody = document.getElementById('leite-lca-tbody-turno');
    var tfoot = document.getElementById('leite-lca-tfoot-turno');
    if (!tbody || !tfoot) return;
    var d = getDataHoje();
    tbody.innerHTML = '';
    PRODUCAO_ROWS.forEach(function (row) {
      var vals = d.producao[row.id] || ['', '', '', ''];
      var tr = document.createElement('tr');
      var tdLabel = document.createElement('td');
      tdLabel.className = 'leite-lca-col-item';
      tdLabel.textContent = row.label;
      tr.appendChild(tdLabel);
      for (var i = 0; i < 4; i++) {
        var td = document.createElement('td');
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.placeholder = 'kg';
        inp.value = vals[i] || '';
        inp.dataset.row = row.id;
        inp.dataset.turno = i;
        inp.addEventListener('change', function () {
          var r = this.dataset.row, t = parseInt(this.dataset.turno, 10);
          getDataHoje().producao[r][t] = this.value;
          atualizarTotaisTurno();
        });
        td.appendChild(inp);
        tr.appendChild(td);
      }
      var tdTotal = document.createElement('td');
      tdTotal.className = 'leite-lca-total-cell';
      var sum = 0;
      vals.forEach(function (v) { sum += parseNum(v) || 0; });
      tdTotal.textContent = sum > 0 ? fmtNum(sum) + ' kg' : '0 kg';
      tdTotal.id = 'leite-lca-total-' + row.id;
      tr.appendChild(tdTotal);
      tbody.appendChild(tr);
    });
    tfoot.innerHTML = '';
    TOTAL_ROWS.forEach(function (row) {
      var src = d.producao[row.source] || ['', '', '', ''];
      var sum = 0;
      src.forEach(function (v) { sum += parseNum(v) || 0; });
      var tr = document.createElement('tr');
      tr.className = 'leite-lca-row-total';
      var tdLabel = document.createElement('td');
      tdLabel.className = 'leite-lca-col-item';
      tdLabel.textContent = row.label;
      tr.appendChild(tdLabel);
      for (var i = 0; i < 4; i++) tr.appendChild(document.createElement('td'));
      var tdTotal = document.createElement('td');
      tdTotal.className = 'leite-lca-col-total';
      tdTotal.textContent = sum > 0 ? fmtNum(sum) + ' kg' : '0 kg';
      tr.appendChild(tdTotal);
      tfoot.appendChild(tr);
    });
  }

  function atualizarTotaisTurno() {
    var d = getDataHoje();
    PRODUCAO_ROWS.forEach(function (row) {
      var vals = d.producao[row.id] || ['', '', '', ''];
      var sum = 0;
      vals.forEach(function (v) { sum += parseNum(v) || 0; });
      var el = document.getElementById('leite-lca-total-' + row.id);
      if (el) el.textContent = sum > 0 ? fmtNum(sum) + ' kg' : '0 kg';
    });
    TOTAL_ROWS.forEach(function (row) {
      var src = d.producao[row.source] || ['', '', '', ''];
      var sum = 0;
      src.forEach(function (v) { sum += parseNum(v) || 0; });
      var tr = document.querySelector('#leite-lca-tfoot-turno tr');
      var tfoot = document.getElementById('leite-lca-tfoot-turno');
      if (tfoot && tfoot.rows.length) {
        var idx = TOTAL_ROWS.indexOf(row);
        if (tfoot.rows[idx] && tfoot.rows[idx].cells.length >= 6)
          tfoot.rows[idx].cells[5].textContent = sum > 0 ? fmtNum(sum) + ' kg' : '0 kg';
      }
    });
    renderTotaisFoot(); // re-render foot to update all
  }

  function renderTotaisFoot() {
    var tfoot = document.getElementById('leite-lca-tfoot-turno');
    if (!tfoot) return;
    var d = getDataHoje();
    tfoot.innerHTML = '';
    TOTAL_ROWS.forEach(function (row) {
      var src = d.producao[row.source] || ['', '', '', ''];
      var sum = 0;
      src.forEach(function (v) { sum += parseNum(v) || 0; });
      var tr = document.createElement('tr');
      tr.className = 'leite-lca-row-total';
      var tdLabel = document.createElement('td');
      tdLabel.className = 'leite-lca-col-item';
      tdLabel.textContent = row.label;
      tr.appendChild(tdLabel);
      for (var i = 0; i < 4; i++) tr.appendChild(document.createElement('td'));
      var tdTotal = document.createElement('td');
      tdTotal.className = 'leite-lca-col-total';
      tdTotal.textContent = sum > 0 ? fmtNum(sum) + ' kg' : '0 kg';
      tr.appendChild(tdTotal);
      tfoot.appendChild(tr);
    });
  }

  function renderEvap(tbodyId, evapKey) {
    var tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    var d = getDataHoje();
    var ev = evapKey === 'evap1' ? d.evap1 : d.evap2;
    tbody.innerHTML = '';
    EVAP_ROWS.forEach(function (row) {
      var vals = ev[row.id] || ['', '', '', ''];
      var tr = document.createElement('tr');
      var tdLabel = document.createElement('td');
      tdLabel.className = 'leite-lca-col-item';
      tdLabel.textContent = row.label;
      tr.appendChild(tdLabel);
      for (var i = 0; i < 4; i++) {
        var td = document.createElement('td');
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.placeholder = 'L';
        inp.value = vals[i] || '';
        inp.dataset.evap = evapKey;
        inp.dataset.row = row.id;
        inp.dataset.turno = i;
        inp.addEventListener('change', function () {
          var evap = this.dataset.evap, r = this.dataset.row, t = parseInt(this.dataset.turno, 10);
          getDataHoje()[evap][r][t] = this.value;
          atualizarTotalEvap(evap, r);
        });
        td.appendChild(inp);
        tr.appendChild(td);
      }
      var sum = 0;
      vals.forEach(function (v) { sum += parseNum(v) || 0; });
      var tdTotal = document.createElement('td');
      tdTotal.className = 'leite-lca-total-cell';
      tdTotal.textContent = sum > 0 ? fmtNum(sum) + ' L' : '0 L';
      tdTotal.id = 'leite-lca-evap-total-' + evapKey + '-' + row.id;
      tr.appendChild(tdTotal);
      tbody.appendChild(tr);
    });
  }

  function atualizarTotalEvap(evapKey, rowId) {
    var d = getDataHoje();
    var ev = evapKey === 'evap1' ? d.evap1 : d.evap2;
    var vals = ev[rowId] || ['', '', '', ''];
    var sum = 0;
    vals.forEach(function (v) { sum += parseNum(v) || 0; });
    var el = document.getElementById('leite-lca-evap-total-' + evapKey + '-' + rowId);
    if (el) el.textContent = sum > 0 ? fmtNum(sum) + ' L' : '0 L';
  }

  function bindObsChange() {
    var idx = parseInt(this.id.replace('leite-lca-obs-', ''), 10);
    getDataHoje().obs[idx] = this.value;
  }

  function bindObs() {
    var d = getDataHoje();
    [0, 1, 2, 3].forEach(function (i) {
      var el = document.getElementById('leite-lca-obs-' + i);
      if (el) {
        el.value = d.obs[i] || '';
        el.removeEventListener('change', bindObsChange);
        el.addEventListener('change', bindObsChange);
      }
    });
  }

  function setDataInput() {
    var el = document.getElementById('leite-lca-data');
    if (el && !el.value) el.value = new Date().toISOString().slice(0, 10);
  }

  function onDataChange() {
    renderProducaoTurno();
    renderEvap('leite-lca-tbody-evap1', 'evap1');
    renderEvap('leite-lca-tbody-evap2', 'evap2');
    bindObs();
  }

  function salvar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataPorData));
      toast('Salvo.');
    } catch (e) { toast('Erro ao salvar.'); }
  }

  function carregar() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { toast('Nenhum dado salvo.'); return; }
      dataPorData = JSON.parse(raw);
      onDataChange();
      toast('Carregado.');
    } catch (e) { toast('Erro ao carregar.'); }
  }

  document.getElementById('leite-lca-salvar') && document.getElementById('leite-lca-salvar').addEventListener('click', salvar);
  document.getElementById('leite-lca-carregar') && document.getElementById('leite-lca-carregar').addEventListener('click', carregar);
  document.getElementById('leite-lca-data') && document.getElementById('leite-lca-data').addEventListener('change', onDataChange);

  document.querySelectorAll('.leite-lca-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var aba = this.dataset.aba;
      document.querySelectorAll('.leite-lca-tab').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.leite-lca-panel').forEach(function (p) { p.classList.remove('active'); });
      this.classList.add('active');
      var panel = document.getElementById('leite-lca-panel-' + aba);
      if (panel) panel.classList.add('active');
    });
  });

  setDataInput();
  renderProducaoTurno();
  renderEvap('leite-lca-tbody-evap1', 'evap1');
  renderEvap('leite-lca-tbody-evap2', 'evap2');
  bindObs();
})();
