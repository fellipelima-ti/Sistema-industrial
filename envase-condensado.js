(function () {
  'use strict';
  var STORAGE_KEY = 'envase-condensado-planilhas';
  var MESES_ABREV = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var PLANILHAS = [
    { id: 'condensado-395', label: 'Condensado 395g' },
    { id: 'fabrima-200', label: 'Fabrima 200g' },
    { id: 'mazipack-750', label: 'Mazipack 750g' },
    { id: 'bosch', label: 'BOSCH' }
  ];
  var currentMonth = { year: new Date().getFullYear(), month: new Date().getMonth() };
  var activePlanilha = 'condensado-395';
  var data = {};

  function diasNoMes(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function toast(msg) {
    var el = document.getElementById('envase-toast');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); setTimeout(function () { el.classList.add('hidden'); }, 2500); }
  }

  function getRow(planilhaId, day) {
    if (!data[planilhaId]) data[planilhaId] = {};
    if (!data[planilhaId][day]) data[planilhaId][day] = { inicio: '00:00', fim: '00:00', real: '', produto: '', observacoes: '' };
    return data[planilhaId][day];
  }

  function dataLabel(day) {
    var d = day < 10 ? '0' + day : String(day);
    return d + '/' + MESES_ABREV[currentMonth.month];
  }

  function renderTable() {
    var tbody = document.getElementById('envase-tbody');
    if (!tbody) return;
    var days = diasNoMes(currentMonth.year, currentMonth.month);
    tbody.innerHTML = '';
    for (var day = 1; day <= days; day++) {
      var row = getRow(activePlanilha, day);
      var tr = document.createElement('tr');
      var tdData = document.createElement('td');
      tdData.className = 'envase-col-data';
      tdData.textContent = dataLabel(day);
      tr.appendChild(tdData);
      ['inicio', 'fim'].forEach(function (key) {
        var td = document.createElement('td');
        var inp = document.createElement('input');
        inp.type = 'time';
        inp.value = row[key] || '00:00';
        inp.dataset.day = day;
        inp.dataset.field = key;
        inp.addEventListener('change', function () {
          var d = parseInt(this.dataset.day, 10);
          var f = this.dataset.field;
          getRow(activePlanilha, d)[f] = this.value;
        });
        td.appendChild(inp);
        tr.appendChild(td);
      });
      var tdReal = document.createElement('td');
      var inpReal = document.createElement('input');
      inpReal.type = 'text';
      inpReal.placeholder = 'kg';
      inpReal.value = row.real || '';
      inpReal.dataset.day = day;
      inpReal.dataset.field = 'real';
      inpReal.addEventListener('change', function () {
        var v = this.value.trim();
        if (v && !/kg$/i.test(v)) this.value = v + ' kg';
        getRow(activePlanilha, parseInt(this.dataset.day, 10)).real = this.value;
      });
      tdReal.appendChild(inpReal);
      tr.appendChild(tdReal);
      var tdProduto = document.createElement('td');
      var inpProduto = document.createElement('input');
      inpProduto.type = 'text';
      inpProduto.value = row.produto || '';
      inpProduto.dataset.day = day;
      inpProduto.dataset.field = 'produto';
      inpProduto.addEventListener('change', function () {
        getRow(activePlanilha, parseInt(this.dataset.day, 10)).produto = this.value;
      });
      tdProduto.appendChild(inpProduto);
      tr.appendChild(tdProduto);
      var tdObs = document.createElement('td');
      var inpObs = document.createElement('input');
      inpObs.type = 'text';
      inpObs.value = row.observacoes || '';
      inpObs.dataset.day = day;
      inpObs.dataset.field = 'observacoes';
      inpObs.addEventListener('change', function () {
        getRow(activePlanilha, parseInt(this.dataset.day, 10)).observacoes = this.value;
        tr.classList.toggle('envase-row-alerta', /falha|manutenção|ihm/i.test(this.value));
      });
      if (/falha|manutenção|ihm/i.test(row.observacoes || '')) tr.classList.add('envase-row-alerta');
      tdObs.appendChild(inpObs);
      tr.appendChild(tdObs);
      tbody.appendChild(tr);
    }
  }

  function updateTitulo() {
    var el = document.getElementById('envase-planilha-titulo');
    var p = PLANILHAS.filter(function (x) { return x.id === activePlanilha; })[0];
    if (el && p) el.textContent = p.label;
  }

  function updateMesLabel() {
    var el = document.getElementById('envase-mes-nome');
    var days = diasNoMes(currentMonth.year, currentMonth.month);
    var nomes = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
    if (el) el.textContent = nomes[currentMonth.month] + ' ' + currentMonth.year + ' (' + days + ' dias)';
  }

  function atualizarMes(delta) {
    if (delta) {
      currentMonth.month += delta;
      if (currentMonth.month < 0) { currentMonth.month = 11; currentMonth.year--; }
      if (currentMonth.month > 11) { currentMonth.month = 0; currentMonth.year++; }
    }
    updateMesLabel();
    renderTable();
  }

  function salvar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        data: data,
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
      data = p.data || {};
      if (p.year != null) currentMonth.year = p.year;
      if (p.month != null) currentMonth.month = p.month;
      updateMesLabel();
      renderTable();
      toast('Carregado.');
    } catch (e) { toast('Erro ao carregar.'); }
  }

  PLANILHAS.forEach(function (p) { if (!data[p.id]) data[p.id] = {}; });

  document.getElementById('envase-salvar') && document.getElementById('envase-salvar').addEventListener('click', salvar);
  document.getElementById('envase-carregar') && document.getElementById('envase-carregar').addEventListener('click', carregar);
  document.getElementById('envase-mes-prev') && document.getElementById('envase-mes-prev').addEventListener('click', function () { atualizarMes(-1); });
  document.getElementById('envase-mes-next') && document.getElementById('envase-mes-next').addEventListener('click', function () { atualizarMes(1); });

  document.querySelectorAll('.envase-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.envase-tab').forEach(function (b) { b.classList.remove('active'); });
      this.classList.add('active');
      activePlanilha = this.dataset.planilha;
      updateTitulo();
      renderTable();
    });
  });

  updateMesLabel();
  updateTitulo();
  renderTable();
})();
