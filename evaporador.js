(function () {
  'use strict';
  var evapData = { 1: [], 2: [] };
  var COLS = ['inicio', 'fim', 'tempoCiclo', 'status', 'batelada', 'produto', 'volume', 'comentarios'];

  function parseDateTime(str) {
    if (!str || !str.trim()) return NaN;
    str = str.trim();
    var m = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (m) return new Date(parseInt(m[3], 10), parseInt(m[2], 10) - 1, parseInt(m[1], 10), parseInt(m[4], 10), parseInt(m[5], 10), parseInt(m[6] || 0, 10), 0).getTime();
    var d = new Date(str);
    return isNaN(d.getTime()) ? NaN : d.getTime();
  }

  function calcularTempoCiclo(inicioStr, fimStr) {
    var t0 = parseDateTime(inicioStr);
    var t1 = parseDateTime(fimStr);
    if (isNaN(t0) || isNaN(t1) || t1 < t0) return '';
    var ms = t1 - t0;
    var h = Math.floor(ms / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    var s = Math.floor((ms % 60000) / 1000);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function fmtPct(num, total) {
    if (!total || total === 0) return '–';
    var pct = (num / total) * 100;
    return (Math.round(pct * 100) / 100) + '%';
  }

  function atualizarResumo(evapId) {
    var rows = evapData[evapId] || [];
    var total = rows.length;
    var completos = rows.filter(function (r) {
      var s = (r.status || '').toLowerCase();
      return s.indexOf('completo') !== -1 || s.indexOf('dentro') !== -1;
    }).length;
    var interrompidos = rows.filter(function (r) {
      return (r.status || '').toLowerCase().indexOf('interrompido') !== -1;
    }).length;
    var atingimento80 = rows.filter(function (r) { return r.atingimento80 === '1' || (r.atingimento80 || '').toLowerCase() === 'sim'; }).length;

    document.getElementById('evap' + evapId + '-total-ciclos').textContent = total;
    document.getElementById('evap' + evapId + '-total-ciclos-pct').textContent = total ? '100%' : '–';
    document.getElementById('evap' + evapId + '-ciclos-completos').textContent = completos;
    document.getElementById('evap' + evapId + '-ciclos-completos-pct').textContent = fmtPct(completos, total);
    document.getElementById('evap' + evapId + '-ciclos-80').textContent = atingimento80;
    document.getElementById('evap' + evapId + '-ciclos-80-pct').textContent = fmtPct(atingimento80, total);
    document.getElementById('evap' + evapId + '-ciclos-interrompidos').textContent = interrompidos;
    document.getElementById('evap' + evapId + '-ciclos-interrompidos-pct').textContent = fmtPct(interrompidos, total);
  }

  function updateTempoCicloCell(tr, evapId, index) {
    var rows = evapData[evapId] || [];
    var row = rows[index];
    if (!row) return;
    var ciclo = calcularTempoCiclo(row.inicio || '', row.fim || '');
    row.tempoCiclo = ciclo;
    var cell = tr.querySelector('.evap-tempo-ciclo-cell');
    if (cell) cell.textContent = ciclo || '–';
  }

  function renderRow(evapId, row, index) {
    var tbody = document.getElementById('evap' + evapId + '-tbody');
    if (!tbody) return;
    var rows = evapData[evapId] || [];
    var tr = document.createElement('tr');
    tr.dataset.index = index;
    COLS.forEach(function (col) {
      var td = document.createElement('td');
      if (col === 'tempoCiclo') {
        td.className = 'evap-tempo-ciclo-cell';
        td.textContent = calcularTempoCiclo(row.inicio || '', row.fim || '') || '–';
        tr.appendChild(td);
        return;
      }
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.value = row[col] !== undefined ? String(row[col]) : '';
      inp.dataset.col = col;
      inp.placeholder = col === 'status' ? 'ex: Dentro' : (col === 'inicio' || col === 'fim' ? 'dd/mm/aaaa hh:mm' : '');
      inp.addEventListener('change', function () {
        if (rows[index]) rows[index][col] = inp.value;
        if (col === 'inicio' || col === 'fim') updateTempoCicloCell(tr, evapId, index);
        atualizarResumo(evapId);
      });
      td.appendChild(inp);
      tr.appendChild(td);
    });
    var tdDel = document.createElement('td');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-outline btn-sm';
    btn.textContent = 'Remover';
    btn.addEventListener('click', function () {
      rows.splice(index, 1);
      render(evapId);
    });
    tdDel.appendChild(btn);
    tr.appendChild(tdDel);
    tbody.appendChild(tr);
  }

  function render(evapId) {
    var tbody = document.getElementById('evap' + evapId + '-tbody');
    if (!tbody) return;
    var rows = evapData[evapId] || [];
    tbody.innerHTML = '';
    rows.forEach(function (row, i) { renderRow(evapId, row, i); });
    atualizarResumo(evapId);
  }

  function addRow(evapId) {
    var rows = evapData[evapId] || [];
    var row = {};
    COLS.forEach(function (c) { row[c] = ''; });
    rows.push(row);
    render(evapId);
  }

  [1, 2].forEach(function (evapId) {
    var btn = document.getElementById('evap' + evapId + '-add-row');
    if (btn) btn.addEventListener('click', function () { addRow(evapId); });
    render(evapId);
  });
})();
