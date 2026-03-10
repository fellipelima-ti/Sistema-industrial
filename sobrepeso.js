(function () {
  'use strict';
  var STORAGE_KEY = 'sobrepeso-sache';
  var LINHAS = ['bosch', 'fast', 'vs750'];
  var NOMES_LINHA = { bosch: 'BOSCH', fast: 'FAST', vs750: 'VS 750' };
  var COLS_INPUT = ['data', 'totalVerificado', 'totalAceito', 'rejeitadoUn', 'mediaSobrepeso', 'sobrepeso', 'produzidoKg', 'sobrepesoKg'];
  var REJEITADO_ALERTA = 2; // acima de 2% destaque vermelho

  var dados = { bosch: [], fast: [], vs750: [] };
  /** Linhas com fórmulas: constante para sobrepeso e produção (kg por unidade). */
  var LINHA_META = { bosch: 0.2, fast: 0.2, vs750: 0.75 };

  function temFormula(linhaId) { return LINHA_META.hasOwnProperty(linhaId); }

  /** Sincroniza a data da mesma linha em todas as planilhas (BOSCH, FAST, VS 750). */
  function syncDataAcrossLinhas(index, newDataValue) {
    LINHAS.forEach(function (id) {
      if (dados[id][index]) dados[id][index].data = newDataValue;
    });
    LINHAS.forEach(function (id) {
      var tr = document.querySelector('#sobrepeso-tbody-' + id + ' tr[data-index="' + index + '"]');
      if (tr) {
        var inp = tr.querySelector('[data-col="data"]');
        if (inp) inp.value = newDataValue;
      }
    });
  }

  function toast(msg) {
    var el = document.getElementById('sobrepeso-toast');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); setTimeout(function () { el.classList.add('hidden'); }, 2500); }
  }

  function parseNum(s) {
    if (s === undefined || s === null) return NaN;
    return parseFloat(String(s).replace(/\./g, '').replace(',', '.')) || NaN;
  }

  function fmtNum(n, dec) {
    if (n === undefined || n === null || (typeof n === 'number' && isNaN(n))) return '';
    return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 2 });
  }

  function calcRejeitadoPct(totalVerificado, rejeitadoUn) {
    var t = parseNum(totalVerificado);
    var r = parseNum(rejeitadoUn);
    if (isNaN(t) || t === 0) return null;
    if (isNaN(r)) return 0;
    return (r / t) * 100;
  }

  function calcSobrepesoPerdaPct(produzidoKg, sobrepesoKg) {
    var p = parseNum(produzidoKg);
    var s = parseNum(sobrepesoKg);
    if (isNaN(p) || p === 0) return null;
    if (isNaN(s)) return 0;
    return (s / p) * 100;
  }

  function mkRow(linhaId, rowData, index) {
    var tbody = document.getElementById('sobrepeso-tbody-' + linhaId);
    if (!tbody) return;
    var tr = document.createElement('tr');
    tr.dataset.index = index;
    var r = rowData || {};
    var nomeLinha = NOMES_LINHA[linhaId];
    var comFormula = temFormula(linhaId);

    var tdData = document.createElement('td');
    var inpData = document.createElement('input');
    inpData.type = 'text';
    inpData.value = r.data !== undefined ? r.data : '';
    inpData.dataset.col = 'data';
    inpData.placeholder = 'dd/mm';
    inpData.addEventListener('change', function () { syncRow(linhaId, index); syncDataAcrossLinhas(index, inpData.value); if (comFormula) updateCalculosComFormula(linhaId, index); else updateCalculos(linhaId, index); updateSoma(linhaId); });
    tdData.appendChild(inpData);
    tr.appendChild(tdData);

    var tdLinha = document.createElement('td');
    tdLinha.textContent = nomeLinha;
    tr.appendChild(tdLinha);

    ['totalVerificado', 'totalAceito', 'rejeitadoUn', 'mediaSobrepeso', 'sobrepeso', 'produzidoKg', 'sobrepesoKg'].forEach(function (col) {
      var td = document.createElement('td');
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.value = r[col] !== undefined ? String(r[col]) : '';
      inp.dataset.col = col;
      if (comFormula && (col === 'rejeitadoUn' || col === 'sobrepeso' || col === 'produzidoKg' || col === 'sobrepesoKg')) {
        inp.readOnly = true;
        inp.classList.add('sobrepeso-calc');
      } else {
        inp.addEventListener('change', function () { syncRow(linhaId, index); if (comFormula) updateCalculosComFormula(linhaId, index); else updateCalculos(linhaId, index); updateSoma(linhaId); });
      }
      td.appendChild(inp);
      if (col === 'sobrepeso' || col === 'produzidoKg') td.classList.add('sobrepeso-col-laranja');
      if (col === 'sobrepesoKg') td.classList.add('sobrepeso-col-azul');
      tr.appendChild(td);
    });

    var tdPerda = document.createElement('td');
    tdPerda.className = 'sobrepeso-col-perda';
    tdPerda.dataset.col = 'sobrepesoPerdaPct';
    tr.appendChild(tdPerda);

    var tdRej = document.createElement('td');
    tdRej.className = 'sobrepeso-col-rejeitado';
    tdRej.dataset.col = 'rejeitadoPct';
    tr.appendChild(tdRej);

    tbody.appendChild(tr);
  }

  function updateCalculosComFormula(linhaId, index) {
    var meta = LINHA_META[linhaId];
    if (meta === undefined) return;
    var tr = document.querySelector('#sobrepeso-tbody-' + linhaId + ' tr[data-index="' + index + '"]');
    if (!tr) return;
    var tv = parseNum(tr.querySelector('[data-col="totalVerificado"]').value);
    var ta = parseNum(tr.querySelector('[data-col="totalAceito"]').value);
    var media = parseNum(tr.querySelector('[data-col="mediaSobrepeso"]').value);
    if (isNaN(tv)) tv = 0;
    if (isNaN(ta)) ta = 0;
    if (isNaN(media)) media = 0;

    var rejeitadoUn = tv - ta;
    var sobrepeso = (media / 1000) - meta;
    var produzidoKg = ta * meta;
    var sobrepesoKg = (ta * sobrepeso - produzidoKg) / 1000;

    var arr = dados[linhaId];
    if (arr[index]) {
      arr[index].rejeitadoUn = rejeitadoUn;
      arr[index].sobrepeso = sobrepeso;
      arr[index].produzidoKg = produzidoKg;
      arr[index].sobrepesoKg = sobrepesoKg;
    }

    var inpRu = tr.querySelector('[data-col="rejeitadoUn"]');
    var inpSo = tr.querySelector('[data-col="sobrepeso"]');
    var inpPk = tr.querySelector('[data-col="produzidoKg"]');
    var inpSk = tr.querySelector('[data-col="sobrepesoKg"]');
    if (inpRu) inpRu.value = fmtNum(rejeitadoUn, 0);
    if (inpSo) inpSo.value = fmtNum(sobrepeso, 4);
    if (inpPk) inpPk.value = fmtNum(produzidoKg, 2);
    if (inpSk) inpSk.value = fmtNum(sobrepesoKg, 2);

    var rejPct = tv > 0 ? (rejeitadoUn / tv) * 100 : null;
    var tdRej = tr.querySelector('.sobrepeso-col-rejeitado');
    if (tdRej) {
      tdRej.textContent = rejPct === null ? '#DIV/0!' : fmtNum(rejPct, 2) + '%';
      tdRej.classList.remove('sobrepeso-rej-ok', 'sobrepeso-rej-alerta', 'sobrepeso-div0');
      if (rejPct !== null) {
        if (rejPct > REJEITADO_ALERTA) tdRej.classList.add('sobrepeso-rej-alerta');
        else tdRej.classList.add('sobrepeso-rej-ok');
      } else tdRej.classList.add('sobrepeso-div0');
    }

    var perdaPct = produzidoKg > 0 ? (sobrepesoKg / produzidoKg) * 100 : null;
    var tdPerda = tr.querySelector('.sobrepeso-col-perda');
    if (tdPerda) {
      tdPerda.textContent = perdaPct === null ? '#DIV/0!' : fmtNum(perdaPct, 2) + '%';
      tdPerda.classList.remove('sobrepeso-div0');
      if (perdaPct === null) tdPerda.classList.add('sobrepeso-div0');
    }
  }

  function syncRow(linhaId, index) {
    var arr = dados[linhaId];
    if (!arr[index]) arr[index] = {};
    var tr = document.querySelector('#sobrepeso-tbody-' + linhaId + ' tr[data-index="' + index + '"]');
    if (!tr) return;
    COLS_INPUT.forEach(function (col) {
      var inp = tr.querySelector('[data-col="' + col + '"]');
      if (inp) arr[index][col] = inp.value;
    });
    arr[index].linha = NOMES_LINHA[linhaId];
  }

  function updateCalculos(linhaId, index) {
    var tr = document.querySelector('#sobrepeso-tbody-' + linhaId + ' tr[data-index="' + index + '"]');
    if (!tr) return;
    var totalVerificado = tr.querySelector('[data-col="totalVerificado"]');
    var rejeitadoUn = tr.querySelector('[data-col="rejeitadoUn"]');
    var produzidoKg = tr.querySelector('[data-col="produzidoKg"]');
    var sobrepesoKg = tr.querySelector('[data-col="sobrepesoKg"]');
    totalVerificado = totalVerificado ? totalVerificado.value : '';
    rejeitadoUn = rejeitadoUn ? rejeitadoUn.value : '';
    produzidoKg = produzidoKg ? produzidoKg.value : '';
    sobrepesoKg = sobrepesoKg ? sobrepesoKg.value : '';

    var rejPct = calcRejeitadoPct(totalVerificado, rejeitadoUn);
    var tdRej = tr.querySelector('.sobrepeso-col-rejeitado');
    if (tdRej) {
      tdRej.textContent = rejPct === null ? '#DIV/0!' : fmtNum(rejPct, 2) + '%';
      tdRej.classList.remove('sobrepeso-rej-ok', 'sobrepeso-rej-alerta');
      if (rejPct !== null) {
        if (rejPct > REJEITADO_ALERTA) tdRej.classList.add('sobrepeso-rej-alerta');
        else tdRej.classList.add('sobrepeso-rej-ok');
      } else tdRej.classList.add('sobrepeso-div0');
    }

    var perdaPct = calcSobrepesoPerdaPct(produzidoKg, sobrepesoKg);
    var tdPerda = tr.querySelector('.sobrepeso-col-perda');
    if (tdPerda) {
      tdPerda.textContent = perdaPct === null ? '#DIV/0!' : fmtNum(perdaPct, 2) + '%';
      tdPerda.classList.remove('sobrepeso-div0');
      if (perdaPct === null) tdPerda.classList.add('sobrepeso-div0');
    }
  }

  function updateSoma(linhaId) {
    var arr = dados[linhaId];
    var sumTv = 0, sumTa = 0, sumRu = 0, sumPk = 0, sumSk = 0;
    for (var i = 0; i < arr.length; i++) {
      var r = arr[i];
      var tv = parseNum(r.totalVerificado); if (!isNaN(tv)) sumTv += tv;
      var ta = parseNum(r.totalAceito); if (!isNaN(ta)) sumTa += ta;
      var ru = parseNum(r.rejeitadoUn); if (!isNaN(ru)) sumRu += ru;
      var pk = parseNum(r.produzidoKg); if (!isNaN(pk)) sumPk += pk;
      var sk = parseNum(r.sobrepesoKg); if (!isNaN(sk)) sumSk += sk;
    }
    var rejPct = sumTv > 0 ? (sumRu / sumTv) * 100 : null;
    var perdaPct = sumPk > 0 ? (sumSk / sumPk) * 100 : null;
    var ids = { bosch: 'bosch', fast: 'fast', vs750: 'vs750' };
    var pre = 'sobrepeso-soma-' + ids[linhaId];
    var el = document.getElementById(pre + '-tv'); if (el) el.textContent = sumTv > 0 ? fmtNum(sumTv, 0) : '';
    el = document.getElementById(pre + '-ta'); if (el) el.textContent = sumTa > 0 ? fmtNum(sumTa, 0) : '';
    el = document.getElementById(pre + '-ru'); if (el) el.textContent = sumRu > 0 ? fmtNum(sumRu, 0) : '';
    el = document.getElementById(pre + '-pk'); if (el) el.textContent = sumPk > 0 ? fmtNum(sumPk, 2) : '';
    el = document.getElementById(pre + '-sk'); if (el) el.textContent = sumSk !== 0 ? fmtNum(sumSk, 2) : '';
    el = document.getElementById(pre + '-perda'); if (el) el.textContent = perdaPct !== null ? fmtNum(perdaPct, 2) + '%' : (sumPk === 0 && sumSk !== 0 ? '#DIV/0!' : '');
    el = document.getElementById(pre + '-rej'); if (el) el.textContent = rejPct !== null ? fmtNum(rejPct, 2) + '%' : (sumTv === 0 && sumRu !== 0 ? '#DIV/0!' : '');
  }

  function renderLinha(linhaId) {
    var tbody = document.getElementById('sobrepeso-tbody-' + linhaId);
    if (!tbody) return;
    tbody.innerHTML = '';
    var arr = dados[linhaId];
    for (var i = 0; i < arr.length; i++) mkRow(linhaId, arr[i], i);
    for (var j = 0; j < arr.length; j++) {
      if (temFormula(linhaId)) updateCalculosComFormula(linhaId, j);
      else updateCalculos(linhaId, j);
    }
    updateSoma(linhaId);
  }

  function preencherDiasDoMes() {
    var now = new Date();
    var ano = now.getFullYear();
    var mes = now.getMonth();
    var dias = new Date(ano, mes + 1, 0).getDate();
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    LINHAS.forEach(function (linhaId) {
      var arr = dados[linhaId];
      if (arr.length === 0) {
        for (var d = 1; d <= dias; d++) {
          var dataStr = pad(d) + '/' + pad(mes + 1);
          arr.push({ data: dataStr, linha: NOMES_LINHA[linhaId], totalVerificado: '', totalAceito: '', rejeitadoUn: '0', mediaSobrepeso: '', sobrepeso: '-0,200000', produzidoKg: '0', sobrepesoKg: '0' });
        }
        renderLinha(linhaId);
      }
    });
    toast('Dias do mês preenchidos.');
  }

  function salvar() {
    LINHAS.forEach(function (linhaId) {
      var arr = dados[linhaId];
      var tbody = document.getElementById('sobrepeso-tbody-' + linhaId);
      if (tbody) tbody.querySelectorAll('tr[data-index]').forEach(function (tr) {
        var i = parseInt(tr.dataset.index, 10);
        if (isNaN(i) || !arr[i]) return;
        COLS_INPUT.forEach(function (col) {
          var inp = tr.querySelector('[data-col="' + col + '"]');
          if (inp) arr[i][col] = inp.value;
        });
      });
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
      toast('Salvo.');
    } catch (e) { toast('Erro ao salvar.'); }
  }

  function carregar() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) { toast('Nenhum dado salvo.'); return; }
      var p = JSON.parse(raw);
      LINHAS.forEach(function (id) { dados[id] = p[id] || []; });
      LINHAS.forEach(function (id) { renderLinha(id); });
      toast('Carregado.');
    } catch (e) { toast('Erro ao carregar.'); }
  }

  document.getElementById('sobrepeso-salvar') && document.getElementById('sobrepeso-salvar').addEventListener('click', salvar);
  document.getElementById('sobrepeso-carregar') && document.getElementById('sobrepeso-carregar').addEventListener('click', carregar);
  document.getElementById('sobrepeso-preencher-dias') && document.getElementById('sobrepeso-preencher-dias').addEventListener('click', preencherDiasDoMes);

  LINHAS.forEach(function (linhaId) {
    if (dados[linhaId].length === 0) {
      var now = new Date();
      var dias = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      var pad = function (n) { return n < 10 ? '0' + n : String(n); };
      var mes = now.getMonth() + 1;
      for (var d = 1; d <= dias; d++) {
        dados[linhaId].push({ data: pad(d) + '/' + pad(mes), linha: NOMES_LINHA[linhaId], totalVerificado: '', totalAceito: '', rejeitadoUn: '0', mediaSobrepeso: '', sobrepeso: '-0,200000', produzidoKg: '0', sobrepesoKg: '0' });
      }
    }
    renderLinha(linhaId);
  });
})();
