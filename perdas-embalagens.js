(function () {
  'use strict';
  var STORAGE_KEY = 'perdas-embalagens-planilha';
  var currentMonth = { year: new Date().getFullYear(), month: new Date().getMonth() };
  var data = {};
  var MAQUINAS = [
    { id: 'fast', label: 'FAST' },
    { id: 'vs', label: 'VS' },
    { id: 'bosch', label: 'BOSCH' },
    { id: 'maqk', label: 'MAQ K' },
    { id: 'maqj', label: 'MAQ J' }
  ];
  var PERDA_ALERTA = 2; // acima deste % destaca em vermelho

  function diasNoMes(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function toast(msg) {
    var el = document.getElementById('perdas-emb-toast');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); setTimeout(function () { el.classList.add('hidden'); }, 2500); }
  }

  function dataFormat(day) {
    var d = day < 10 ? '0' + day : String(day);
    var m = (currentMonth.month + 1) < 10 ? '0' + (currentMonth.month + 1) : String(currentMonth.month + 1);
    return d + '/' + m + '/' + currentMonth.year;
  }

  function parseNum(s) {
    if (s == null || s === '') return NaN;
    return parseFloat(String(s).replace(/\./g, '').replace(',', '.')) || NaN;
  }

  function fmtNum(n, dec) {
    if (n === undefined || n === null || isNaN(n)) return '';
    return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 2 });
  }

  function getCell(day, maqId, field) {
    if (!data[day]) data[day] = {};
    if (!data[day][maqId]) data[day][maqId] = { producao: '', descarte: '' };
    return data[day][maqId][field] !== undefined ? data[day][maqId][field] : '';
  }

  function setCell(day, maqId, field, value) {
    if (!data[day]) data[day] = {};
    if (!data[day][maqId]) data[day][maqId] = { producao: '', descarte: '' };
    data[day][maqId][field] = value;
  }

  /** Perda = descarte / (produção - descarte), exibida em % */
  function calcPerda(producao, descarte) {
    var p = parseNum(producao);
    var d = parseNum(descarte);
    if (isNaN(p) || isNaN(d)) return { texto: '–', alerta: false };
    var denominador = p - d;
    if (denominador <= 0) return { texto: '–', alerta: false };
    var perc = (d / denominador) * 100;
    return { texto: fmtNum(perc, 1) + '%', alerta: perc >= PERDA_ALERTA };
  }

  function renderTable() {
    var tbody = document.getElementById('perdas-emb-tbody');
    if (!tbody) return;
    var days = diasNoMes(currentMonth.year, currentMonth.month);
    tbody.innerHTML = '';
    for (var day = 1; day <= days; day++) {
      var tr = document.createElement('tr');
      var tdData = document.createElement('td');
      tdData.className = 'perdas-emb-col-data';
      tdData.textContent = dataFormat(day);
      tr.appendChild(tdData);
      MAQUINAS.forEach(function (maq) {
        var prod = getCell(day, maq.id, 'producao');
        var desc = getCell(day, maq.id, 'descarte');
        var perda = calcPerda(prod, desc);
        var tdProd = document.createElement('td');
        var inpProd = document.createElement('input');
        inpProd.type = 'text';
        inpProd.value = prod;
        inpProd.dataset.day = day;
        inpProd.dataset.maq = maq.id;
        inpProd.dataset.field = 'producao';
        inpProd.addEventListener('change', function () {
          setCell(parseInt(this.dataset.day, 10), this.dataset.maq, this.dataset.field, this.value);
          atualizarLinha(parseInt(this.dataset.day, 10));
          atualizarTotais();
        });
        tdProd.appendChild(inpProd);
        tr.appendChild(tdProd);
        var tdDesc = document.createElement('td');
        var inpDesc = document.createElement('input');
        inpDesc.type = 'text';
        inpDesc.value = desc;
        inpDesc.dataset.day = day;
        inpDesc.dataset.maq = maq.id;
        inpDesc.dataset.field = 'descarte';
        inpDesc.addEventListener('change', function () {
          setCell(parseInt(this.dataset.day, 10), this.dataset.maq, this.dataset.field, this.value);
          atualizarLinha(parseInt(this.dataset.day, 10));
          atualizarTotais();
        });
        tdDesc.appendChild(inpDesc);
        tr.appendChild(tdDesc);
        var tdPerda = document.createElement('td');
        tdPerda.className = 'perdas-emb-perda-cell';
        tdPerda.id = 'perdas-emb-perda-' + day + '-' + maq.id;
        tdPerda.textContent = perda.texto;
        if (perda.alerta) tdPerda.classList.add('perdas-emb-perda-alerta');
        tr.appendChild(tdPerda);
      });
      tbody.appendChild(tr);
    }
    atualizarTotais();
  }

  function atualizarLinha(day) {
    MAQUINAS.forEach(function (maq) {
      var prod = getCell(day, maq.id, 'producao');
      var desc = getCell(day, maq.id, 'descarte');
      var perda = calcPerda(prod, desc);
      var td = document.getElementById('perdas-emb-perda-' + day + '-' + maq.id);
      if (td) {
        td.textContent = perda.texto;
        td.classList.toggle('perdas-emb-perda-alerta', perda.alerta);
      }
    });
  }

  function atualizarTotais() {
    var days = diasNoMes(currentMonth.year, currentMonth.month);
    MAQUINAS.forEach(function (maq, idx) {
      var sumProd = 0, sumDesc = 0;
      for (var day = 1; day <= days; day++) {
        sumProd += parseNum(getCell(day, maq.id, 'producao')) || 0;
        sumDesc += parseNum(getCell(day, maq.id, 'descarte')) || 0;
      }
      var ids = ['fast', 'vs', 'bosch', 'maqk', 'maqj'];
      var id = ids[idx];
      var elProd = document.getElementById('perdas-emb-total-' + id + '-prod');
      var elDesc = document.getElementById('perdas-emb-total-' + id + '-desc');
      var elPerda = document.getElementById('perdas-emb-total-' + id + '-perda');
      /* Total Produção = soma de todas as produções do mês (por máquina) */
      if (elProd) elProd.textContent = fmtNum(sumProd, 0);
      /* Total Descarte = soma de todos os descartes do mês (por máquina) */
      if (elDesc) elDesc.textContent = fmtNum(sumDesc, 0);
      /* Total Perda % = descarte / (produção - descarte) com totais do mês */
      if (elPerda) {
        var den = sumProd - sumDesc;
        var p = (den > 0) ? (sumDesc / den * 100) : NaN;
        elPerda.textContent = !isNaN(p) ? fmtNum(p, 1) + '%' : '–';
        elPerda.classList.toggle('perdas-emb-perda-alerta', !isNaN(p) && p >= PERDA_ALERTA);
      }
    });
  }

  function updateMesLabel() {
    var el = document.getElementById('perdas-emb-mes-nome');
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

  document.getElementById('perdas-emb-salvar') && document.getElementById('perdas-emb-salvar').addEventListener('click', salvar);
  document.getElementById('perdas-emb-carregar') && document.getElementById('perdas-emb-carregar').addEventListener('click', carregar);
  document.getElementById('perdas-emb-mes-prev') && document.getElementById('perdas-emb-mes-prev').addEventListener('click', function () { atualizarMes(-1); });
  document.getElementById('perdas-emb-mes-next') && document.getElementById('perdas-emb-mes-next').addEventListener('click', function () { atualizarMes(1); });

  updateMesLabel();
  renderTable();
})();
