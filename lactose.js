(function () {
  'use strict';
  var STORAGE_KEY = 'lactose-planilha';
  var ROWS = [
    { key: 'producaoCondensado', label: 'Produção de Condensado (Kg)' },
    { key: 'manufLactose', label: 'Manuf. Lactose (Kg)' },
    { key: 'consumoLactose', label: 'Consumo - Lactose (Kg)' },
    { key: 'diferencaLactose', label: 'Diferença - Lactose (Kg)', calc: 'manuf-consumo' },
    { key: 'aplicacaoStandard', label: 'Aplicação Standard (%)', default: '1,4' },
    { key: 'aplicacaoReal', label: 'Aplicação Real (%)', calc: 'consumo/producao' },
    { key: 'diferencaAplicacao', label: 'Diferença de Aplicação (%)', calc: 'real-standard' }
  ];
  var DIAS = 31;
  var MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
  var dataPrincipal = {};
  var dataMarco = {};
  var principalMonth = { year: new Date().getFullYear(), month: new Date().getMonth() };
  var marcoMonth = { year: new Date().getFullYear(), month: new Date().getMonth() };

  /** Usa o calendário para obter quantos dias tem o mês (28–31). */
  function diasNoMes(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function toast(msg) {
    var el = document.getElementById('lactose-toast');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); setTimeout(function () { el.classList.add('hidden'); }, 2500); }
  }

  function parseNum(s) {
    if (s == null || s === '') return NaN;
    return parseFloat(String(s).replace(/\./g, '').replace(',', '.')) || NaN;
  }

  function fmtNum(n, dec) {
    if (n === undefined || n === null || isNaN(n)) return '';
    return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 2 });
  }

  function getRowData(data, rowKey, dia) {
    if (!data[rowKey]) data[rowKey] = {};
    return data[rowKey][dia] !== undefined ? data[rowKey][dia] : (ROWByName(rowKey).default || '');
  }

  function ROWByName(key) {
    return ROWS.filter(function (r) { return r.key === key; })[0] || {};
  }

  function calcCell(tableId, rowKey, dia, data) {
    var row = ROWByName(rowKey);
    if (!row.calc) return '';
    if (row.calc === 'manuf-consumo') {
      var manuf = parseNum(getRowData(data, 'manufLactose', dia));
      var consumo = parseNum(getRowData(data, 'consumoLactose', dia));
      if (isNaN(manuf) && isNaN(consumo)) return '';
      return fmtNum((manuf || 0) - (consumo || 0), 0);
    }
    if (row.calc === 'consumo/producao') {
      var prod = parseNum(getRowData(data, 'producaoCondensado', dia));
      var cons = parseNum(getRowData(data, 'consumoLactose', dia));
      if (!prod || isNaN(cons)) return '';
      var pct = (cons / prod) * 100;
      return fmtNum(pct, 1) + '%';
    }
    if (row.calc === 'real-standard') {
      var real = getAplicacaoRealCalculada(data, dia);
      var standardStr = getRowData(data, 'aplicacaoStandard', dia);
      var standard = parseNum(String(standardStr).replace('%', ''));
      if (isNaN(real) || isNaN(standard)) return '';
      return fmtNum(real - standard, 1) + '%';
    }
    return '';
  }

  function renderTable(tableId, tbodyId, data) {
    var tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    var diasValidos = DIAS;
    if (tableId === 'marco') diasValidos = diasNoMes(marcoMonth.year, marcoMonth.month);
    else if (tableId === 'principal') diasValidos = diasNoMes(principalMonth.year, principalMonth.month);
    tbody.innerHTML = '';
    ROWS.forEach(function (row, rowIndex) {
      var tr = document.createElement('tr');
      var tdLabel = document.createElement('td');
      tdLabel.className = 'lactose-col-indice';
      tdLabel.textContent = row.label;
      tr.appendChild(tdLabel);
      for (var d = 1; d <= DIAS; d++) {
        var td = document.createElement('td');
        var foraDoMes = (tableId === 'marco' && d > diasValidos) || (tableId === 'principal' && d > diasValidos);
        if (foraDoMes) td.className = 'lactose-dia-fora';
        if (row.calc) {
          td.classList.add('lactose-cell-calc');
          td.textContent = foraDoMes ? '' : calcCell(tableId, row.key, d, data);
        } else {
          var inp = document.createElement('input');
          inp.type = 'text';
          inp.value = getRowData(data, row.key, d);
          inp.dataset.row = row.key;
          inp.dataset.dia = d;
          inp.dataset.table = tableId;
          if (foraDoMes) inp.disabled = true;
          inp.addEventListener('change', function () {
            var r = this.dataset.row, day = parseInt(this.dataset.dia, 10), t = this.dataset.table;
            var dat = t === 'marco' ? dataMarco : dataPrincipal;
            if (!dat[r]) dat[r] = {};
            dat[r][day] = this.value;
            renderTable(t, t === 'marco' ? 'lactose-tbody-marco' : 'lactose-tbody-principal', dat);
            updateAplicacaoMedia();
          });
          td.appendChild(inp);
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
    if (tableId === 'marco') atualizarClassesDiasMarco();
    if (tableId === 'principal') atualizarClassesDiasPrincipal();
  }

  function getAplicacaoRealCalculada(data, dia) {
    var prod = parseNum(getRowData(data, 'producaoCondensado', dia));
    var cons = parseNum(getRowData(data, 'consumoLactose', dia));
    if (!prod || isNaN(cons)) return NaN;
    return (cons / prod) * 100;
  }

  function updateAplicacaoMedia() {
    var diasValidos = diasNoMes(principalMonth.year, principalMonth.month);
    var soma = 0, n = 0;
    for (var d = 1; d <= diasValidos; d++) {
      var v = getAplicacaoRealCalculada(dataPrincipal, d);
      if (!isNaN(v)) { soma += v; n++; }
    }
    var el = document.getElementById('lactose-aplicacao-media');
    if (el) el.textContent = n > 0 ? fmtNum(soma / n, 1) + '%' : '0,0%';
    renderResultadoMg();
  }

  function preencherDiasResultadoMg(year, month) {
    var days = diasNoMes(year, month);
    var nomes = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    for (var d = 1; d <= DIAS; d++) {
      var dt = new Date(year, month, d);
      var label = d <= days ? nomes[dt.getDay()] + '/' + d : 'Dia ' + d;
      var h = document.getElementById('lactose-resultado-dia-' + d);
      if (h) {
        h.textContent = label;
        h.classList.toggle('lactose-dia-fora', d > days);
      }
    }
  }

  function renderResultadoMg() {
    var diasValidos = diasNoMes(principalMonth.year, principalMonth.month);
    for (var d = 1; d <= DIAS; d++) {
      var cell = document.getElementById('lactose-resultado-cell-' + d);
      if (cell) {
        cell.classList.toggle('lactose-dia-fora', d > diasValidos);
        var v = getAplicacaoRealCalculada(dataPrincipal, d);
        cell.textContent = !isNaN(v) ? fmtNum(v, 1) + '%' : '';
      }
    }
  }

  function preencherDiasPrincipal(year, month) {
    var days = diasNoMes(year, month);
    var nomes = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    for (var d = 1; d <= DIAS; d++) {
      var dt = new Date(year, month, d);
      var label = d <= days ? nomes[dt.getDay()] + '/' + d : 'Dia ' + d;
      var h = document.getElementById('lactose-dia-' + d);
      if (h) {
        h.textContent = label;
        h.classList.toggle('lactose-dia-fora', d > days);
      }
    }
  }

  function atualizarClassesDiasPrincipal() {
    var days = diasNoMes(principalMonth.year, principalMonth.month);
    for (var d = 1; d <= DIAS; d++) {
      var h = document.getElementById('lactose-dia-' + d);
      if (h) h.classList.toggle('lactose-dia-fora', d > days);
    }
  }

  function atualizarMesPrincipal() {
    var el = document.getElementById('lactose-principal-mes-nome');
    var days = diasNoMes(principalMonth.year, principalMonth.month);
    if (el) el.textContent = 'Controle diário – ' + MESES[principalMonth.month] + ' ' + principalMonth.year + ' (' + days + ' dias)';
    preencherDiasPrincipal(principalMonth.year, principalMonth.month);
    preencherDiasResultadoMg(principalMonth.year, principalMonth.month);
    renderTable('principal', 'lactose-tbody-principal', dataPrincipal);
    updateAplicacaoMedia();
  }

  function preencherDiasMarco(year, month) {
    var days = diasNoMes(year, month);
    var nomes = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    for (var d = 1; d <= DIAS; d++) {
      var dt = new Date(year, month, d);
      var label = d <= days ? nomes[dt.getDay()] + '/' + d : 'Dia ' + d;
      var h2 = document.getElementById('lactose-marco-dia-' + d);
      if (h2) {
        h2.textContent = label;
        h2.classList.toggle('lactose-dia-fora', d > days);
      }
    }
  }

  function atualizarClassesDiasMarco() {
    var days = diasNoMes(marcoMonth.year, marcoMonth.month);
    for (var d = 1; d <= DIAS; d++) {
      var h2 = document.getElementById('lactose-marco-dia-' + d);
      if (h2) h2.classList.toggle('lactose-dia-fora', d > days);
    }
  }

  function atualizarMesMarco() {
    var el = document.getElementById('lactose-mes-nome');
    var days = diasNoMes(marcoMonth.year, marcoMonth.month);
    if (el) el.textContent = MESES[marcoMonth.month] + ' ' + marcoMonth.year + ' (' + days + ' dias)';
    preencherDiasMarco(marcoMonth.year, marcoMonth.month);
    renderTable('marco', 'lactose-tbody-marco', dataMarco);
  }

  function preencherDias() {
    var now = new Date();
    principalMonth.year = now.getFullYear();
    principalMonth.month = now.getMonth();
    marcoMonth.year = now.getFullYear();
    marcoMonth.month = now.getMonth();
    atualizarMesPrincipal();
    atualizarMesMarco();
    toast('Controle diário e MARCO definidos para o mês atual.');
  }

  function salvar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        principal: dataPrincipal,
        marco: dataMarco
      }));
      toast('Salvo.');
    } catch (e) { toast('Erro ao salvar.'); }
  }

  function carregar() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { toast('Nenhum dado salvo.'); return; }
      var p = JSON.parse(raw);
      dataPrincipal = p.principal || {};
      dataMarco = p.marco || {};
      renderTable('principal', 'lactose-tbody-principal', dataPrincipal);
      renderTable('marco', 'lactose-tbody-marco', dataMarco);
      updateAplicacaoMedia();
      toast('Carregado.');
    } catch (e) { toast('Erro ao carregar.'); }
  }

  document.getElementById('lactose-salvar') && document.getElementById('lactose-salvar').addEventListener('click', salvar);
  document.getElementById('lactose-carregar') && document.getElementById('lactose-carregar').addEventListener('click', carregar);
  document.getElementById('lactose-preencher-dias') && document.getElementById('lactose-preencher-dias').addEventListener('click', preencherDias);

  document.getElementById('lactose-principal-mes-prev') && document.getElementById('lactose-principal-mes-prev').addEventListener('click', function () {
    principalMonth.month--;
    if (principalMonth.month < 0) { principalMonth.month = 11; principalMonth.year--; }
    atualizarMesPrincipal();
  });
  document.getElementById('lactose-principal-mes-next') && document.getElementById('lactose-principal-mes-next').addEventListener('click', function () {
    principalMonth.month++;
    if (principalMonth.month > 11) { principalMonth.month = 0; principalMonth.year++; }
    atualizarMesPrincipal();
  });
  document.getElementById('lactose-mes-prev') && document.getElementById('lactose-mes-prev').addEventListener('click', function () {
    marcoMonth.month--;
    if (marcoMonth.month < 0) { marcoMonth.month = 11; marcoMonth.year--; }
    atualizarMesMarco();
  });
  document.getElementById('lactose-mes-next') && document.getElementById('lactose-mes-next').addEventListener('click', function () {
    marcoMonth.month++;
    if (marcoMonth.month > 11) { marcoMonth.month = 0; marcoMonth.year++; }
    atualizarMesMarco();
  });

  renderTable('principal', 'lactose-tbody-principal', dataPrincipal);
  renderTable('marco', 'lactose-tbody-marco', dataMarco);
  updateAplicacaoMedia();
  preencherDiasResultadoMg(principalMonth.year, principalMonth.month);
  atualizarMesPrincipal();
  atualizarMesMarco();
})();
