(function () {
  'use strict';
  var STORAGE_KEY = 'leite-po-planilhas';
  var MESES_ABREV = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var currentMonth = { year: new Date().getFullYear(), month: new Date().getMonth() };
  var dataVolume = {};
  var dataStatus = {};

  function diasNoMes(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function toast(msg) {
    var el = document.getElementById('leite-po-toast');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); setTimeout(function () { el.classList.add('hidden'); }, 2500); }
  }

  function dataLabel(day) {
    var d = day < 10 ? '0' + day : String(day);
    return d + '/' + MESES_ABREV[currentMonth.month];
  }

  function getVolume(day) {
    if (!dataVolume[day]) dataVolume[day] = { volumeSemConferente: '', fornecedor: '', observacoes: '' };
    return dataVolume[day];
  }

  function getStatus(day) {
    if (!dataStatus[day]) dataStatus[day] = { programacaoPcp: '', statusFabrica: '' };
    return dataStatus[day];
  }

  function renderVolumeTable() {
    var tbody = document.getElementById('leite-po-tbody-volume');
    if (!tbody) return;
    var days = diasNoMes(currentMonth.year, currentMonth.month);
    tbody.innerHTML = '';
    for (var day = 1; day <= days; day++) {
      var row = getVolume(day);
      var tr = document.createElement('tr');
      var tdData = document.createElement('td');
      tdData.className = 'leite-po-col-data';
      tdData.textContent = dataLabel(day);
      tr.appendChild(tdData);
      ['volumeSemConferente', 'fornecedor'].forEach(function (key) {
        var td = document.createElement('td');
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.value = row[key] || '';
        inp.dataset.day = day;
        inp.dataset.field = key;
        inp.addEventListener('change', function () {
          getVolume(parseInt(this.dataset.day, 10))[this.dataset.field] = this.value;
        });
        td.appendChild(inp);
        tr.appendChild(td);
      });
      var tdObs = document.createElement('td');
      var inpObs = document.createElement('input');
      inpObs.type = 'text';
      inpObs.value = row.observacoes || '';
      inpObs.dataset.day = day;
      inpObs.addEventListener('change', function () {
        getVolume(parseInt(this.dataset.day, 10)).observacoes = this.value;
      });
      tdObs.appendChild(inpObs);
      tr.appendChild(tdObs);
      tbody.appendChild(tr);
    }
  }

  function renderStatusTable() {
    var tbody = document.getElementById('leite-po-tbody-status');
    if (!tbody) return;
    var days = diasNoMes(currentMonth.year, currentMonth.month);
    tbody.innerHTML = '';
    for (var day = 1; day <= days; day++) {
      var row = getStatus(day);
      var tr = document.createElement('tr');
      var tdData = document.createElement('td');
      tdData.className = 'leite-po-col-data';
      tdData.textContent = dataLabel(day);
      tr.appendChild(tdData);
      ['programacaoPcp', 'statusFabrica'].forEach(function (key) {
        var td = document.createElement('td');
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.value = row[key] || '';
        inp.dataset.day = day;
        inp.dataset.field = key;
        inp.addEventListener('change', function () {
          getStatus(parseInt(this.dataset.day, 10))[this.dataset.field] = this.value;
        });
        td.appendChild(inp);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    }
  }

  function updateMesLabel() {
    var el = document.getElementById('leite-po-mes-nome');
    var days = diasNoMes(currentMonth.year, currentMonth.month);
    var nomes = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
    if (el) el.textContent = nomes[currentMonth.month] + ' ' + currentMonth.year + ' (' + days + ' dias)';
  }

  function atualizarMes(delta) {
    if (delta !== undefined) {
      currentMonth.month += delta;
      if (currentMonth.month < 0) { currentMonth.month = 11; currentMonth.year--; }
      if (currentMonth.month > 11) { currentMonth.month = 0; currentMonth.year++; }
    }
    updateMesLabel();
    renderVolumeTable();
    renderStatusTable();
  }

  function salvar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        dataVolume: dataVolume,
        dataStatus: dataStatus,
        month: currentMonth.month,
        year: currentMonth.year
      }));
      toast('Salvo.');
    } catch (e) { toast('Erro ao salvar.'); }
  }

  function carregar() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { toast('Nenhum dado salvo.'); return; }
      var p = JSON.parse(raw);
      dataVolume = p.dataVolume || {};
      dataStatus = p.dataStatus || {};
      if (p.year != null) currentMonth.year = p.year;
      if (p.month != null) currentMonth.month = p.month;
      updateMesLabel();
      renderVolumeTable();
      renderStatusTable();
      toast('Carregado.');
    } catch (e) { toast('Erro ao carregar.'); }
  }

  document.getElementById('leite-po-salvar') && document.getElementById('leite-po-salvar').addEventListener('click', salvar);
  document.getElementById('leite-po-carregar') && document.getElementById('leite-po-carregar').addEventListener('click', carregar);
  document.getElementById('leite-po-mes-prev') && document.getElementById('leite-po-mes-prev').addEventListener('click', function () { atualizarMes(-1); });
  document.getElementById('leite-po-mes-next') && document.getElementById('leite-po-mes-next').addEventListener('click', function () { atualizarMes(1); });

  document.querySelectorAll('.leite-po-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var aba = this.dataset.aba;
      document.querySelectorAll('.leite-po-tab').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.leite-po-panel').forEach(function (p) { p.classList.remove('active'); });
      this.classList.add('active');
      var panel = document.getElementById('leite-po-panel-' + aba);
      if (panel) panel.classList.add('active');
    });
  });

  updateMesLabel();
  renderVolumeTable();
  renderStatusTable();
})();
