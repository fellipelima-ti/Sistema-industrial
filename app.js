(function () {
  'use strict';

  const STORAGE_KEY = 'controle-perdas-relatorio';

  const categoriasPadrao = ['BETANIA 200G', 'CAMPONESA 200G', 'BETANIA 750G', 'CAMPONESA 750G', 'MATÉRIA PRIMA'];

  const materiaisIniciais = [
    // BETANIA 200G — Utilizado = Paletes × fator
    { codigo: '192994', material: 'FILME FAST E BOSCH 200G BETANIA', un: 'KG', categoria: 'BETANIA 200G', fator: 15825 },
    { codigo: '193007', material: 'FILME RAUMAK 10KG', un: 'KG', categoria: 'BETANIA 200G', fator: 4500 },
    { codigo: '193522', material: 'FILME RAUMAK 5KG', un: 'KG', categoria: 'BETANIA 200G', fator: 5016 },
    // CAMPONESA 200G
    { codigo: '192849', material: 'FILME FAST E BOSCH 200G CAMPONESA', un: 'KG', categoria: 'CAMPONESA 200G', fator: 16875 },
    { codigo: '192969', material: 'FILME RAUMAK 10KG', un: 'KG', categoria: 'CAMPONESA 200G', fator: 4500 },
    { codigo: '193045', material: 'FILME RAUMAK 5KG', un: 'KG', categoria: 'CAMPONESA 200G', fator: 5016 },
    // BETANIA 750G
    { codigo: '192993', material: 'FILME INTEGRAL VS', un: 'KG', categoria: 'BETANIA 750G', fator: 10771 },
    { codigo: '193023', material: 'FILME INSTANTANEO VS', un: 'KG', categoria: 'BETANIA 750G', fator: 10771 },
    { codigo: '193515', material: 'FILME INTEGRAL RAUMAK', un: 'KG', categoria: 'BETANIA 750G', fator: 10771 },
    { codigo: '193523', material: 'FILME INSTANTANEO RAUMAK', un: 'KG', categoria: 'BETANIA 750G', fator: 10771 },
    // CAMPONESA 750G
    { codigo: '192856', material: 'FILME INTEGRAL VS', un: 'KG', categoria: 'CAMPONESA 750G', fator: 11385 },
    { codigo: '192852', material: 'FILME INSTANTANEO VS', un: 'KG', categoria: 'CAMPONESA 750G', fator: 11385 },
    { codigo: '193524', material: 'FILME INTEGRAL RAUMAK', un: 'KG', categoria: 'CAMPONESA 750G', fator: 11385 },
    { codigo: '193532', material: 'FILME INSTANTANEO RAUMAK', un: 'KG', categoria: 'CAMPONESA 750G', fator: 11385 },
    // MATÉRIA PRIMA (sem fator: utilizado manual)
    { codigo: '500340', material: 'BETANIA INTEGRAL', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '500480', material: 'CAMPONESA INTEGRAL', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '500482', material: 'CAMPONESA INTEGRAL VIT.', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '500483', material: 'CAMPONESA INSTANTANEO VIT', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '500484', material: 'CAMPONESA INSTANTANEO', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
    { codigo: '-', material: 'OUTROS', un: 'KG', categoria: 'MATÉRIA PRIMA', fator: 0 },
  ];

  let materiais = [...materiaisIniciais];

  const colsPorTurno = ['inicial', 'recebido', 'paletes', 'utiliz', 'perda', 'final'];
  const numTurnos = 3;

  const tableBody = document.getElementById('table-body');
  const totalsRow = document.getElementById('totals-row');
  const reportDate = document.getElementById('report-date');

  function showToast(msg, ms) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.classList.add('hidden');
    }, ms || 2500);
  }

  function getOperadoresPorTurno() {
    const out = [[], [], []];
    for (let t = 0; t < 3; t++) {
      for (let o = 1; o <= 3; o++) {
        const el = document.getElementById('operador-t' + t + '-' + o);
        out[t].push(el ? el.value.trim() : '');
      }
    }
    return out;
  }

  function setOperadoresPorTurno(arr) {
    if (!arr || !Array.isArray(arr)) return;
    for (let t = 0; t < 3; t++) {
      const turno = arr[t];
      if (!turno || !Array.isArray(turno)) continue;
      for (let o = 1; o <= 3; o++) {
        const el = document.getElementById('operador-t' + t + '-' + o);
        if (el) el.value = turno[o - 1] != null ? String(turno[o - 1]) : '';
      }
    }
  }

  function setDataHoje() {
    const hoje = new Date().toISOString().slice(0, 10);
    reportDate.value = hoje;
  }

  function criarCelulaNumérica(prefix, turno, col, item) {
    const td = document.createElement('td');
    td.className = 'cell-num cell-' + col + ' cell-turno-' + (turno + 1);
    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.dataset.turno = String(turno);
    input.dataset.col = col;
    input.dataset.prefix = prefix;
    const fator = item && (item.fator != null) ? Number(item.fator) : 0;
    if (col === 'final') {
      input.readOnly = true;
      input.className = 'cell-final';
    } else if (col === 'utiliz' && fator > 0) {
      input.readOnly = true;
      input.className = 'cell-utiliz';
    } else {
      input.addEventListener('input', atualizarTotais);
      input.addEventListener('change', atualizarTotais);
    }
    td.appendChild(input);
    return td;
  }

  function renderizarLinha(item, index) {
    const tr = document.createElement('tr');
    tr.dataset.index = String(index);

    const tdCode = document.createElement('td');
    const inputCode = document.createElement('input');
    inputCode.type = 'text';
    inputCode.className = 'code';
    inputCode.value = item.codigo;
    inputCode.dataset.field = 'codigo';
    inputCode.dataset.index = String(index);
    tdCode.appendChild(inputCode);
    tr.appendChild(tdCode);

    const tdMaterial = document.createElement('td');
    const inputMaterial = document.createElement('input');
    inputMaterial.type = 'text';
    inputMaterial.className = 'material';
    inputMaterial.value = item.material;
    inputMaterial.dataset.field = 'material';
    inputMaterial.dataset.index = String(index);
    tdMaterial.appendChild(inputMaterial);
    tr.appendChild(tdMaterial);

    const tdUn = document.createElement('td');
    const inputUn = document.createElement('input');
    inputUn.type = 'text';
    inputUn.value = item.un || 'KG';
    inputUn.dataset.field = 'un';
    inputUn.dataset.index = String(index);
    inputUn.style.width = '100%';
    tdUn.appendChild(inputUn);
    tr.appendChild(tdUn);

    for (let t = 0; t < numTurnos; t++) {
      for (const col of colsPorTurno) {
        tr.appendChild(criarCelulaNumérica(`m${index}`, t, col, item));
      }
    }

    const tdDel = document.createElement('td');
    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn btn-outline';
    btnDel.textContent = 'Remover';
    btnDel.style.fontSize = '0.75rem';
    btnDel.style.padding = '0.2rem 0.4rem';
    btnDel.addEventListener('click', function () {
      materiais.splice(index, 1);
      renderizarTabela();
      atualizarTotais();
    });
    tdDel.appendChild(btnDel);
    tr.appendChild(tdDel);

    return tr;
  }

  function agruparPorCategoria() {
    const grupos = {};
    materiais.forEach((item, index) => {
      const cat = item.categoria || 'OUTROS';
      if (!grupos[cat]) grupos[cat] = [];
      grupos[cat].push({ item, index });
    });
    const ordemCats = categoriasPadrao.filter(c => grupos[c]);
    const rest = Object.keys(grupos).filter(c => !categoriasPadrao.includes(c));
    return [...ordemCats, ...rest];
  }

  function renderizarLinhaCategoria(nomeCategoria) {
    const tr = document.createElement('tr');
    tr.className = 'category-row';
    tr.dataset.category = nomeCategoria;
    const td = document.createElement('td');
    td.colSpan = 3 + numTurnos * colsPorTurno.length + 1;
    td.className = 'category-cell';
    td.textContent = nomeCategoria;
    tr.appendChild(td);
    return tr;
  }

  function renderizarTabela() {
    tableBody.innerHTML = '';
    const grupos = {};
    materiais.forEach((item, index) => {
      const cat = item.categoria || 'OUTROS';
      if (!grupos[cat]) grupos[cat] = [];
      grupos[cat].push({ item, index });
    });
    const ordemCats = agruparPorCategoria();
    ordemCats.forEach(function (nomeCat) {
      const itens = grupos[nomeCat];
      if (!itens || !itens.length) return;
      tableBody.appendChild(renderizarLinhaCategoria(nomeCat));
      itens.forEach(function (_) {
        tableBody.appendChild(renderizarLinha(_.item, _.index));
      });
    });
    atualizarTotais();
  }

  function atualizarTotais() {
    // Utilizado = Paletes × fator (quando fator > 0). Final = Inicial + Recebido - Utilizado - Perda
    const linhas = tableBody.querySelectorAll('tr:not(.category-row)');
    linhas.forEach(function (tr) {
      const idx = parseInt(tr.dataset.index, 10);
      const fator = (materiais[idx] && materiais[idx].fator != null) ? Number(materiais[idx].fator) : 0;
      for (let t = 0; t < numTurnos; t++) {
        const inicial = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="inicial"]`)?.value);
        const recebido = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="recebido"]`)?.value);
        const paletes = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="paletes"]`)?.value);
        let utiliz;
        if (fator > 0) {
          utiliz = paletes * fator;
          const inputUtiliz = tr.querySelector(`input[data-turno="${t}"][data-col="utiliz"]`);
          if (inputUtiliz) inputUtiliz.value = formatarNumero(utiliz);
        } else {
          utiliz = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="utiliz"]`)?.value);
        }
        const perda = parseValor(tr.querySelector(`input[data-turno="${t}"][data-col="perda"]`)?.value);
        const finalCalculado = inicial + recebido - utiliz - perda;
        const inputFinal = tr.querySelector(`input[data-turno="${t}"][data-col="final"]`);
        if (inputFinal) {
          inputFinal.value = formatarNumero(finalCalculado);
          inputFinal.classList.toggle('valor-negativo', finalCalculado < 0);
        }
      }
    });

    const totais = {};
    for (let t = 0; t < numTurnos; t++) {
      for (const col of colsPorTurno) {
        totais[`t${t}_${col}`] = 0;
      }
    }

    const inputs = tableBody.querySelectorAll('input[data-turno][data-col]');
    inputs.forEach(function (input) {
      const turno = input.dataset.turno;
      const col = input.dataset.col;
      const val = parseValor(input.value);
      totais[`t${turno}_${col}`] += val;
    });

    // Total Final por turno = Total Inicial + Total Recebido - Total Utiliz - Total Perda
    for (let t = 0; t < numTurnos; t++) {
      totais[`t${t}_final`] =
        (totais[`t${t}_inicial`] || 0) +
        (totais[`t${t}_recebido`] || 0) -
        (totais[`t${t}_utiliz`] || 0) -
        (totais[`t${t}_perda`] || 0);
    }

    let html = '<tr><td colspan="2" style="text-align:right; font-weight:700;">TOTAL</td><td>KG</td>';
    for (let t = 0; t < numTurnos; t++) {
      for (const col of colsPorTurno) {
        const v = totais[`t${t}_${col}`];
        html += `<td class="input-cell cell-turno-${t + 1}">${formatarNumero(v)}</td>`;
      }
    }
    html += '<td></td></tr>';
    totalsRow.innerHTML = html;
  }

  function formatarNumero(n) {
    if (Number.isNaN(n) || n === 0) return '0';
    return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function parseValor(str) {
    const s = String(str || '').trim().replace(/\./g, '').replace(',', '.');
    return parseFloat(s) || 0;
  }

  function coletarDados() {
    const dados = {
      data: reportDate.value,
      operadoresPorTurno: getOperadoresPorTurno(),
      materiais: materiais.map((m) => ({
        codigo: m.codigo,
        material: m.material,
        un: m.un || 'KG',
        categoria: m.categoria || 'OUTROS',
        fator: m.fator != null ? m.fator : 0,
      })),
      valores: [],
    };

    const linhas = tableBody.querySelectorAll('tr:not(.category-row)');
    linhas.forEach(function (tr) {
      const idx = parseInt(tr.dataset.index, 10);
      const codigo = tr.querySelector('input[data-field="codigo"]').value;
      const material = tr.querySelector('input[data-field="material"]').value;
      const un = tr.querySelector('input[data-field="un"]').value || 'KG';
      const cat = tr.closest('tbody') && materiais[idx] ? (materiais[idx].categoria || 'OUTROS') : 'OUTROS';
      const fatorAtual = materiais[idx] && materiais[idx].fator != null ? materiais[idx].fator : 0;
      dados.materiais[idx] = { codigo, material, un, categoria: cat, fator: fatorAtual };

      const rowValores = {};
      tr.querySelectorAll('input[data-turno][data-col]').forEach(function (inp) {
        const t = inp.dataset.turno;
        const c = inp.dataset.col;
        if (!rowValores[t]) rowValores[t] = {};
        rowValores[t][c] = parseValor(inp.value);
      });
      dados.valores.push(rowValores);
    });

    return dados;
  }

  function aplicarDados(dados) {
    if (!dados || !dados.materiais || !Array.isArray(dados.materiais)) return;
    reportDate.value = dados.data || '';
    setOperadoresPorTurno(dados.operadoresPorTurno);
    materiais = dados.materiais.map(m => ({
      codigo: m.codigo || '',
      material: m.material || '',
      un: m.un || 'KG',
      categoria: m.categoria || 'OUTROS',
      fator: m.fator != null ? m.fator : 0,
    }));
    renderizarTabela();

    const linhas = tableBody.querySelectorAll('tr:not(.category-row)');
    const valores = dados.valores || [];
    linhas.forEach(function (tr, i) {
      const rowVal = valores[i];
      if (!rowVal) return;
      tr.querySelectorAll('input[data-turno][data-col]').forEach(function (inp) {
        const t = inp.dataset.turno;
        const c = inp.dataset.col;
        const v = rowVal[t] && rowVal[t][c];
        inp.value = v !== undefined && v !== null && v !== '' ? String(v) : '';
      });
    });
    atualizarTotais();
  }

  function setButtonLoading(btn, loading, loadingText) {
    if (!btn) return;
    if (loading) {
      btn.dataset.originalText = btn.textContent;
      btn.textContent = loadingText;
      btn.disabled = true;
    } else {
      btn.textContent = btn.dataset.originalText || btn.textContent;
      btn.disabled = false;
    }
  }

  async function salvar() {
    const btn = document.getElementById('save-data');
    const originalText = btn ? btn.textContent : 'Salvar';
    setButtonLoading(btn, true, 'Salvando...');
    const dados = coletarDados();
    try {
      const db = window.controlePerdasDB;
      if (db) {
        const res = await db.salvar(dados);
        showToast(res?.origem === 'supabase' ? 'Relatório salvo na nuvem.' : 'Relatório salvo localmente.');
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
        showToast('Relatório salvo com sucesso.');
      }
    } catch (e) {
      showToast('Erro ao salvar: ' + (e.message || 'storage'), 4000);
    } finally {
      setButtonLoading(btn, false, originalText);
    }
  }

  async function carregar() {
    const btn = document.getElementById('load-data');
    const originalText = btn ? btn.textContent : 'Carregar último';
    setButtonLoading(btn, true, 'Carregando...');
    try {
      const db = window.controlePerdasDB;
      let dados = null;
      if (db) {
        const res = await db.carregar();
        dados = res?.dados || null;
      } else {
        const raw = localStorage.getItem(STORAGE_KEY);
        dados = raw ? JSON.parse(raw) : null;
      }
      if (!dados) {
        showToast('Nenhum relatório salvo encontrado.');
        return;
      }
      aplicarDados(dados);
      showToast('Relatório carregado.');
    } catch (e) {
      showToast('Erro ao carregar: ' + (e.message || 'dados inválidos'), 4000);
    } finally {
      setButtonLoading(btn, false, originalText);
    }
  }

  async function abrirHistorico() {
    const modal = document.getElementById('modal-historico');
    const lista = document.getElementById('historico-lista');
    if (!modal || !lista) return;
    lista.innerHTML = '<li style="cursor:default">Carregando...</li>';
    modal.classList.remove('hidden');
    const db = window.controlePerdasDB;
    const relatorios = db ? await db.listar(50) : [];
    lista.innerHTML = '';
    if (!relatorios.length) {
      lista.innerHTML = '<li style="cursor:default">Nenhum relatório na nuvem.</li>';
      return;
    }
    relatorios.forEach(function (r) {
      const li = document.createElement('li');
      const dataStr = r.data ? String(r.data) : '-';
      const created = r.created_at ? new Date(r.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
      li.textContent = dataStr + ' — ' + created;
      li.dataset.id = r.id;
      li.addEventListener('click', async function () {
        const id = li.dataset.id;
        if (!id) return;
        const dados = db ? await db.carregarPorId(id) : null;
        if (dados) {
          aplicarDados(dados);
          modal.classList.add('hidden');
          showToast('Relatório carregado.');
        } else {
          showToast('Erro ao carregar relatório.', 4000);
        }
      });
      lista.appendChild(li);
    });
  }

  document.getElementById('modal-fechar')?.addEventListener('click', function () {
    document.getElementById('modal-historico')?.classList.add('hidden');
  });

  document.getElementById('modal-historico')?.addEventListener('click', function (e) {
    if (e.target === this) this.classList.add('hidden');
  });

  function csvCampo(v) {
    return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  }

  function exportarCSV() {
    const dados = coletarDados();
    const headers = ['Categoria', 'Código', 'Material', 'Un', 'Turno', 'Inicial', 'Recebido', 'Paletes', 'Utiliz.', 'Perda', 'Final'];
    const linhas = [headers.join(';')];

    dados.materiais.forEach((m, i) => {
      const val = dados.valores[i] || {};
      for (let t = 0; t < numTurnos; t++) {
        const v = val[t] || {};
        const row = [
          csvCampo(m.categoria || 'OUTROS'),
          csvCampo(m.codigo),
          csvCampo(m.material),
          csvCampo(m.un || 'KG'),
          'Turno ' + (t + 1),
          v.inicial ?? '',
          v.recebido ?? '',
          v.paletes ?? '',
          v.utiliz ?? '',
          v.perda ?? '',
          v.final ?? '',
        ];
        linhas.push(row.join(';'));
      }
    });

    const csv = '\uFEFF' + linhas.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'controle-perdas-' + (dados.data || 'relatorio') + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportarPDF() {
    if (typeof window.jspdf === 'undefined' || !window.jspdf.jsPDF) {
      showToast('Biblioteca de PDF não carregada. Verifique sua conexão.', 4000);
      return;
    }
    atualizarTotais();
    const dados = coletarDados();
    const jsPDF = window.jspdf.jsPDF;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    // Render the `.app` element to a high-resolution canvas via html2canvas
    const element = document.querySelector('.app');
    if (!element) {
      showToast('Conteúdo não encontrado para gerar o PDF.');
      return;
    }

    // Hide interactive controls for export (so buttons don't appear in PDF)
    const controls = element.querySelectorAll('.toolbar, .btn, button');
    controls.forEach(c => c.style.visibility = 'hidden');

    const dataRelatorio = dados.data || new Date().toISOString().slice(0, 10);

    const margin = 10; // mm
    const pdfPageWidth = doc.internal.pageSize.getWidth() - margin * 2;
    const pdfPageHeight = doc.internal.pageSize.getHeight() - margin * 2;

    // Choose a scale for better quality on the PDF (2 is typical). Reduce if memory issues.
    const scale = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

    // Render table and operadores separately so we can avoid splitting operadores across pages
    const tableEl = element.querySelector('.table-wrapper') || element;
    const operadoresEl = element.querySelector('.operadores');

    function addImageWithPagination(pdfDoc, imgData, imgWpx, imgHpx) {
      const pxPerMm = imgWpx / pdfPageWidth;
      const imgHmm = imgHpx / pxPerMm;

      // Draw the same full-height image on each page, shifted up so the
      // page window reveals the next slice (jsPDF clips to the page bounds).
      let positionY = margin;
      pdfDoc.addImage(imgData, 'PNG', margin, positionY, pdfPageWidth, imgHmm);
      let remaining = imgHmm - pdfPageHeight;
      while (remaining > 0) {
        positionY = positionY - pdfPageHeight;
        pdfDoc.addPage();
        pdfDoc.addImage(imgData, 'PNG', margin, positionY, pdfPageWidth, imgHmm);
        remaining -= pdfPageHeight;
      }
    }

    // Render table first
    html2canvas(tableEl, { scale: scale, useCORS: true, scrollY: -window.scrollY }).then(function (canvasTable) {
      const imgTable = canvasTable.toDataURL('image/png');
      // Add table image (may span multiple pages)
      addImageWithPagination(doc, imgTable, canvasTable.width, canvasTable.height / (canvasTable.width / pdfPageWidth));

      // Then render operadores (if exists) and ensure it is NOT split across pages
      if (operadoresEl) {
        html2canvas(operadoresEl, { scale: scale, useCORS: true, scrollY: -window.scrollY }).then(function (canvasOps) {
          const imgOps = canvasOps.toDataURL('image/png');
          // If operadores image is taller than a page, scale to fit one page height
          const pxPerMmOps = canvasOps.width / pdfPageWidth;
          let imgOpsHmm = canvasOps.height / pxPerMmOps;
          if (imgOpsHmm > pdfPageHeight) {
            // scale down to fit page height
            const scaleDown = pdfPageHeight / imgOpsHmm;
            const newWidth = pdfPageWidth * scaleDown;
            doc.addPage();
            doc.addImage(imgOps, 'PNG', margin, margin, newWidth, pdfPageHeight);
          } else {
            // Add operators image; if not enough space on current page, add new page
            const currentY = doc.internal.getCurrentPageInfo().pageContext ? 0 : 0;
            // simply add a new page to avoid splitting
            doc.addPage();
            doc.addImage(imgOps, 'PNG', margin, margin, pdfPageWidth, imgOpsHmm);
          }

          controls.forEach(c => c.style.visibility = '');
          try {
            doc.save('controle-perdas-' + dataRelatorio + '.pdf');
          } catch (e) {
            showToast('Erro ao salvar PDF: ' + (e.message || e), 4000);
          }
        }).catch(function (err) {
          controls.forEach(c => c.style.visibility = '');
          showToast('Erro ao renderizar: ' + (err && err.message ? err.message : err), 4000);
        });
      } else {
        controls.forEach(c => c.style.visibility = '');
        try {
          doc.save('controle-perdas-' + dataRelatorio + '.pdf');
        } catch (e) {
          showToast('Erro ao salvar PDF: ' + (e.message || e), 4000);
        }
      }
    }).catch(function (err) {
      controls.forEach(c => c.style.visibility = '');
      showToast('Erro ao renderizar: ' + (err && err.message ? err.message : err), 4000);
    });
  }

  function adicionarMaterial() {
    const categoria = prompt('Categoria (BETANIA 200G, CAMPONESA 200G, BETANIA 750G, CAMPONESA 750G, MATÉRIA PRIMA):', 'MATÉRIA PRIMA');
    if (categoria === null) return;
    const codigo = prompt('Código do material:');
    if (codigo === null) return;
    const material = prompt('Nome do material:');
    if (material === null) return;
    const fatorStr = prompt('Fator (Utilizado = Paletes × Fator; use 0 para digitar Utilizado manual):', '0');
    const fator = fatorStr !== null ? (parseValor(fatorStr) || 0) : 0;
    materiais.push({
      codigo: (codigo || '').trim(),
      material: (material || '').trim(),
      un: 'KG',
      categoria: (categoria || 'OUTROS').trim().toUpperCase(),
      fator: fator,
    });
    renderizarTabela();
  }

  document.getElementById('add-material').addEventListener('click', adicionarMaterial);
  document.getElementById('save-data').addEventListener('click', salvar);
  document.getElementById('load-data').addEventListener('click', carregar);
  document.getElementById('load-history')?.addEventListener('click', abrirHistorico);
  document.getElementById('export-csv').addEventListener('click', exportarCSV);
  document.getElementById('export-pdf').addEventListener('click', exportarPDF);

  const lossTableContainer = document.getElementById('loss-table-container');
  document.querySelectorAll('.turno-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const turno = btn.getAttribute('data-turno');
      if (!turno) return;
      if (lossTableContainer) {
        lossTableContainer.classList.remove('active-turno-1', 'active-turno-2', 'active-turno-3');
        lossTableContainer.classList.add('active-turno-' + turno);
      }
      document.querySelectorAll('.turno-tab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-turno') === turno);
        b.setAttribute('aria-selected', b.getAttribute('data-turno') === turno ? 'true' : 'false');
      });
    });
  });

  setDataHoje();
  renderizarTabela();
})();
