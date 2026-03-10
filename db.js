(function () {
  'use strict';

  const STORAGE_KEY = 'controle-perdas-relatorio';

  let supabase = null;

  function initSupabase() {
    const config = window.SUPABASE_CONFIG;
    if (!config || !config.url || !config.anonKey ||
        config.url === 'SUA_URL_AQUI' || config.anonKey === 'SUA_ANON_KEY_AQUI') {
      return null;
    }
    if (typeof window.supabase !== 'undefined') {
      return window.supabase.createClient(config.url, config.anonKey);
    }
    return null;
  }

  async function salvarSupabase(dados) {
    if (!supabase) supabase = initSupabase();
    if (!supabase) return null;

    const row = {
      data: dados.data || null,
      operadores: dados.operadoresPorTurno || [],
      materiais: dados.materiais || [],
      valores: dados.valores || [],
    };

    const { data: novo, error } = await supabase
      .from('relatorios')
      .insert(row)
      .select('id')
      .single();
    if (error) throw error;
    return novo?.id;
  }

  async function carregarSupabase() {
    if (!supabase) supabase = initSupabase();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from('relatorios')
      .select('data, operadores, materiais, valores')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      data: data.data || '',
      operadoresPorTurno: data.operadores || [[], [], []],
      materiais: data.materiais || [],
      valores: data.valores || [],
    };
  }

  function salvarLocal(dados) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
  }

  function carregarLocal() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  }

  async function listarSupabase(limite) {
    if (!supabase) supabase = initSupabase();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('relatorios')
      .select('id, data, created_at')
      .order('created_at', { ascending: false })
      .limit(limite || 50);
    if (error) throw error;
    return data || [];
  }

  async function carregarPorIdSupabase(id) {
    if (!supabase) supabase = initSupabase();
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('relatorios')
      .select('data, operadores, materiais, valores')
      .eq('id', id)
      .single();
    if (error) throw error;
    if (!data) return null;
    return {
      data: data.data || '',
      operadoresPorTurno: data.operadores || [[], [], []],
      materiais: data.materiais || [],
      valores: data.valores || [],
    };
  }

  window.controlePerdasDB = {
    async salvar(dados) {
      try {
        const id = await salvarSupabase(dados);
        if (id != null) {
          salvarLocal(dados);
          return { ok: true, origem: 'supabase' };
        }
      } catch (e) {
        console.warn('Supabase falhou, usando localStorage:', e);
      }
      salvarLocal(dados);
      return { ok: true, origem: 'local' };
    },
    async carregar() {
      try {
        const dados = await carregarSupabase();
        if (dados) return { dados, origem: 'supabase' };
      } catch (e) {
        console.warn('Supabase falhou, usando localStorage:', e);
      }
      const dados = carregarLocal();
      return dados ? { dados, origem: 'local' } : null;
    },
    async listar(limite) {
      try {
        return await listarSupabase(limite);
      } catch (e) {
        console.warn('Supabase falhou ao listar:', e);
        return [];
      }
    },
    async carregarPorId(id) {
      try {
        return await carregarPorIdSupabase(id);
      } catch (e) {
        console.warn('Supabase falhou ao carregar:', e);
        return null;
      }
    },
  };
})();
