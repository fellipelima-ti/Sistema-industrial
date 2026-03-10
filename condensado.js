(function () {
  'use strict';
  var STORAGE_KEY = 'condensado-analises';
  var dataPorData = {};

  var PLANILHAS = {
    mistura: {
      cols: [
        { id: 'hora', label: 'HORA' },
        { id: 'tq', label: 'TQ' },
        { id: 'acidez', label: 'ACIDEZ' },
        { id: 'temp', label: 'TEMPERATURA (°C)', suffix: '°C' },
        { id: 'brix', label: 'BRIX' },
        { id: 'mg', label: 'MG (%)', suffix: '%' },
        { id: 'tanque', label: 'TANQUE DESTINO' }
      ],
      rows: 25
    },
    flash: {
      cols: [
        { id: 'hora', label: 'HORA' },
        { id: 'tq', label: 'TQ (°C)', suffix: '°C' },
        { id: 'brix', label: 'BRIX' },
        { id: 'umd', label: 'UMD' },
        { id: 'acidez', label: 'ACIDEZ' },
        { id: 'viscosidade', label: 'VISCOSIDADE' }
      ],
      rows: 16,
      medias: true
    },
    cristal: {
      cols: [
        { id: 'hora', label: 'HORA' },
        { id: 'tq', label: 'TQ' },
        { id: 'temp', label: 'TEMPERATURA (°C)', suffix: '°C' },
        { id: 'cristais', label: 'CRISTAIS' },
        { id: 'viscosidade', label: 'VISCOSIDADE' },
        { id: 'umidade', label: 'UMIDADE' },
        { id: 'solidos', label: 'SOLIDOS TOTAIS' },
        { id: 'brix', label: 'BRIX' },
        { id: 'mg', label: 'MG (%)', suffix: '%' },
        { id: 'sabor', label: 'SABOR' },
        { id: 'cor', label: 'COR' },
        { id: 'acidez', label: 'ACIDEZ' }
      ],
      rows: 22
    }
  };

  function getDataHoje() {
    var el = document.getElementById('condensado-data');
    var key = el && el.value ? el.value : new Date().toISOString().slice(0, 10);
    if (!dataPorData[key]) {
      dataPorData[key] = { mistura: [], flash: [], cristal: [] };
      ['mistura', 'flash', 'cristal'].forEach(function (pid) {
        var p = PLANILHAS[pid];
        for (var r = 0; r < p.rows; r++) {
          var row = {};
          p.cols.forEach(function (c) { row[c.id] = ''; });
          dataPorData[key][pid].push(row);
        }
      });
    }
    return dataPorData[key];
  }

  function toast(msg) {
    var el = document.getElementById('condensado-toast');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); setTimeout(function () { el.classList.add('hidden'); }, 2500); }
  }

  function parseNum(s) {
    if (s == null || s === '') return NaN;
    return parseFloat(String(s).replace(/\./g, '').replace(',', '.')) || NaN;
  }

  function fmtVal(n, suffix) {
    if (n === undefined || n === null || isNaN(n)) return '–';
    var v = Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
    return suffix ? v + ' ' + suffix : v;
  }

  function renderTable(planilhaId) {
    var p = PLANILHAS[planilhaId];
    var tbodyId = 'condensado-tbody-' + (planilhaId === 'mistura' ? 'mistura' : planilhaId === 'flash' ? 'flash' : 'cristal');
    var tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    var d = getDataHoje();
    var rows = d[planilhaId] || [];
    tbody.innerHTML = '';
    for (var r = 0; r < p.rows; r++) {
      var rowData = rows[r] || {};
      var tr = document.createElement('tr');
      p.cols.forEach(function (col, ci) {
        var td = document.createElement('td');
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.value = rowData[col.id] || '';
        inp.dataset.planilha = planilhaId;
        inp.dataset.row = r;
        inp.dataset.col = col.id;
        inp.dataset.suffix = col.suffix || '';
        if (col.suffix === '°C') inp.placeholder = '°C';
        else if (col.suffix === '%') inp.placeholder = '%';
        inp.addEventListener('change', function () {
          var pl = this.dataset.planilha, ro = parseInt(this.dataset.row, 10), co = this.dataset.col;
          getDataHoje()[pl][ro][co] = this.value;
          if (planilhaId === 'flash' && p.medias) renderMediasFlash();
        });
        td.appendChild(inp);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
    if (planilhaId === 'flash' && p.medias) renderMediasFlash();
  }

  function renderMediasFlash() {
    var tfoot = document.getElementById('condensado-tfoot-flash');
    if (!tfoot) return;
    var d = getDataHoje();
    var rows = d.flash || [];
    var p = PLANILHAS.flash;
    var sums = {};
    var counts = {};
    p.cols.forEach(function (c) {
      if (c.id !== 'hora') { sums[c.id] = 0; counts[c.id] = 0; }
    });
    rows.forEach(function (row) {
      p.cols.forEach(function (c) {
        if (c.id === 'hora') return;
        var n = parseNum(row[c.id]);
        if (!isNaN(n)) { sums[c.id] += n; counts[c.id]++; }
      });
    });
    tfoot.innerHTML = '';
    var tr = document.createElement('tr');
    tr.className = 'condensado-row-medias';
    var tdHora = document.createElement('td');
    tdHora.textContent = 'MÉDIAS';
    tdHora.className = 'condensado-medias-label';
    tr.appendChild(tdHora);
    p.cols.slice(1).forEach(function (c) {
      var td = document.createElement('td');
      var avg = counts[c.id] > 0 ? sums[c.id] / counts[c.id] : NaN;
      td.textContent = fmtVal(avg, c.suffix);
      td.className = 'condensado-medias-cell';
      tr.appendChild(td);
    });
    tfoot.appendChild(tr);
  }

  function setDataInput() {
    var el = document.getElementById('condensado-data');
    if (el && !el.value) el.value = new Date().toISOString().slice(0, 10);
  }

  function onDataChange() {
    renderTable('mistura');
    renderTable('flash');
    renderTable('cristal');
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

  document.getElementById('condensado-salvar') && document.getElementById('condensado-salvar').addEventListener('click', salvar);
  document.getElementById('condensado-carregar') && document.getElementById('condensado-carregar').addEventListener('click', carregar);
  document.getElementById('condensado-data') && document.getElementById('condensado-data').addEventListener('change', onDataChange);

  document.querySelectorAll('.condensado-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var aba = this.dataset.aba;
      document.querySelectorAll('.condensado-tab').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.condensado-panel').forEach(function (p) { p.classList.remove('active'); });
      this.classList.add('active');
      var panel = document.getElementById('condensado-panel-' + aba);
      if (panel) panel.classList.add('active');
    });
  });

  setDataInput();
  renderTable('mistura');
  renderTable('flash');
  renderTable('cristal');
})();
