(function () {
  'use strict';
  var STORAGE_KEY = 'producao-operador-planilha';
  var currentMonth = { year: new Date().getFullYear(), month: new Date().getMonth() };
  var data = {};
  /** Lista de máquinas com meta de cada uma (id, nome, meta). */
  var MAQUINAS = [
    { id: 'bosch', nome: 'Bosch', meta: 10 },
    { id: 'fast', nome: 'Fast', meta: 11 },
    { id: 'vs', nome: 'VS', meta: 21 },
    { id: 'j', nome: 'J', meta: 20 }
  ];

  function diasNoMes(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function toast(msg) {
    var el = document.getElementById('producao-operador-toast');
    if (el) { el.textContent = msg; el.classList.remove('hidden'); setTimeout(function () { el.classList.add('hidden'); }, 2500); }
  }

  function dataFormat(day) {
    var d = day < 10 ? '0' + day : String(day);
    var m = (currentMonth.month + 1) < 10 ? '0' + (currentMonth.month + 1) : String(currentMonth.month + 1);
    return d + '/' + m + '/' + currentMonth.year;
  }

  function getRow(day) {
    if (!data[day]) data[day] = { operador: '', setor: '', maquina: '', turno: '', produto: '', quantidade: '', meta: '', observacoes: '' };
    return data[day];
  }

  function parseNum(s) {
    if (s == null || s === '') return NaN;
    return parseFloat(String(s).replace(/\./g, '').replace(',', '.')) || NaN;
  }

  /** Eficiência = Quantidade produzida ÷ Meta (exibida em %) */
  function calcEficiencia(quantidade, meta) {
    var q = parseNum(quantidade);
    var m = parseNum(meta);
    if (isNaN(m) || m === 0 || isNaN(q)) return '–';
    return (q / m * 100).toFixed(1).replace('.', ',') + '%';
  }

  function renderTable() {
    var tbody = document.getElementById('producao-operador-tbody');
    if (!tbody) return;
    var days = diasNoMes(currentMonth.year, currentMonth.month);
    tbody.innerHTML = '';
    var campos = ['turno', 'produto', 'quantidade', 'meta'];
    for (var day = 1; day <= days; day++) {
      var row = getRow(day);
      var tr = document.createElement('tr');
      var tdData = document.createElement('td');
      tdData.className = 'producao-operador-col-data';
      tdData.textContent = dataFormat(day);
      tr.appendChild(tdData);
      var tdOperador = document.createElement('td');
      var inpOperador = document.createElement('input');
      inpOperador.type = 'text';
      inpOperador.value = row.operador || '';
      inpOperador.dataset.day = day;
      inpOperador.dataset.field = 'operador';
      inpOperador.addEventListener('change', function () { getRow(parseInt(this.dataset.day, 10))[this.dataset.field] = this.value; });
      tdOperador.appendChild(inpOperador);
      tr.appendChild(tdOperador);
      var tdSetor = document.createElement('td');
      var inpSetor = document.createElement('input');
      inpSetor.type = 'text';
      inpSetor.value = row.setor || '';
      inpSetor.dataset.day = day;
      inpSetor.dataset.field = 'setor';
      inpSetor.addEventListener('change', function () { getRow(parseInt(this.dataset.day, 10))[this.dataset.field] = this.value; });
      tdSetor.appendChild(inpSetor);
      tr.appendChild(tdSetor);
      var tdMaquina = document.createElement('td');
      var selMaquina = document.createElement('select');
      selMaquina.dataset.day = day;
      var opt0 = document.createElement('option');
      opt0.value = '';
      opt0.textContent = 'Selecione...';
      selMaquina.appendChild(opt0);
      MAQUINAS.forEach(function (m) {
        var opt = document.createElement('option');
        opt.value = m.id;
        opt.textContent = m.nome + ' (Meta: ' + m.meta + ')';
        if (row.maquina === m.id) opt.selected = true;
        selMaquina.appendChild(opt);
      });
      if (row.maquina && !MAQUINAS.some(function (m) { return m.id === row.maquina; })) selMaquina.value = '';
      selMaquina.addEventListener('change', function () {
        var d = parseInt(this.dataset.day, 10);
        var id = this.value;
        var maq = MAQUINAS.filter(function (m) { return m.id === id; })[0];
        getRow(d).maquina = id || '';
        if (maq) {
          getRow(d).meta = String(maq.meta);
          var metaInp = document.getElementById('producao-operador-meta-' + d);
          if (metaInp) { metaInp.value = maq.meta; }
          atualizarEficiencia(d);
        }
      });
      tdMaquina.appendChild(selMaquina);
      tr.appendChild(tdMaquina);
      campos.forEach(function (key) {
        var td = document.createElement('td');
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.value = row[key] || '';
        inp.dataset.day = day;
        inp.dataset.field = key;
        if (key === 'meta') inp.id = 'producao-operador-meta-' + day;
        inp.addEventListener('change', function () {
          getRow(parseInt(this.dataset.day, 10))[this.dataset.field] = this.value;
          atualizarEficiencia(parseInt(this.dataset.day, 10));
        });
        td.appendChild(inp);
        tr.appendChild(td);
      });
      var tdEfic = document.createElement('td');
      tdEfic.id = 'producao-operador-eficiencia-' + day;
      tdEfic.className = 'producao-operador-eficiencia';
      tdEfic.textContent = calcEficiencia(row.quantidade, row.meta);
      tr.appendChild(tdEfic);
      var tdObs = document.createElement('td');
      var inpObs = document.createElement('input');
      inpObs.type = 'text';
      inpObs.value = row.observacoes || '';
      inpObs.dataset.day = day;
      inpObs.addEventListener('change', function () {
        getRow(parseInt(this.dataset.day, 10)).observacoes = this.value;
      });
      tdObs.appendChild(inpObs);
      tr.appendChild(tdObs);
      tbody.appendChild(tr);
    }
  }

  function atualizarEficiencia(day) {
    var td = document.getElementById('producao-operador-eficiencia-' + day);
    if (td) td.textContent = calcEficiencia(getRow(day).quantidade, getRow(day).meta);
  }

  function updateMesLabel() {
    var el = document.getElementById('producao-operador-mes-nome');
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

  document.getElementById('producao-operador-salvar') && document.getElementById('producao-operador-salvar').addEventListener('click', salvar);
  document.getElementById('producao-operador-carregar') && document.getElementById('producao-operador-carregar').addEventListener('click', carregar);
  document.getElementById('producao-operador-mes-prev') && document.getElementById('producao-operador-mes-prev').addEventListener('click', function () { atualizarMes(-1); });
  document.getElementById('producao-operador-mes-next') && document.getElementById('producao-operador-mes-next').addEventListener('click', function () { atualizarMes(1); });

  updateMesLabel();
  renderTable();
})();
