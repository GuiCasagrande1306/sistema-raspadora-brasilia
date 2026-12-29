// Camada de dados: usa Supabase se houver credenciais, senão cai em MOCK em memória.
import { createClient } from '@supabase/supabase-js';

const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_SERVICE_KEY, // compat com nome antigo
  SUPABASE_BUCKET,
} = process.env;

const SERVICE_KEY = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_SERVICE_KEY;
export const USING_SUPABASE = Boolean(SUPABASE_URL && SERVICE_KEY);
export const BUCKET = SUPABASE_BUCKET || 'documentos';

let supabase = null;
if (USING_SUPABASE) {
  // service role: acesso total no backend (bypassa RLS). Nunca exponha no frontend.
  supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
}
export { supabase };

const uid = () => 'm-' + Math.random().toString(36).slice(2, 10);

// ============================================================
//  MOCK (memória) — referência: hoje = 2026-07-31
// ============================================================
const O1 = uid(), O2 = uid(), O3 = uid(), O4 = uid(), O5 = uid();
const C = { and: uid(), van: uid(), die: uid(), cle: uid(), lui: uid(), mar: uid(), jul: uid(), rob: uid() };

const mock = {
  obras: [
    { id: O1, cliente: 'Construtora Opus', endereco: 'Galpão Logístico · SIA', metragem_m2: 350, tipo_piso: 'Piso Fulget Cinza', valor_contrato: 5250000, custo_insumos: 0, custo_mao_obra: 0, status_pagamento: 'aguardando_sinal', coluna_kanban: 'aprovado', progresso: 0 },
    { id: O2, cliente: 'TCI Construtora', endereco: 'Loja Âncora · Taguatinga', metragem_m2: 620, tipo_piso: 'Concreto Polido', valor_contrato: 8680000, custo_insumos: 1820000, custo_mao_obra: 2960000, status_pagamento: '50% sinal pago', coluna_kanban: 'execucao', progresso: 68 },
    { id: O3, cliente: 'CasaCor Brasília', endereco: 'Estande · Pavilhão', metragem_m2: 180, tipo_piso: 'Epóxi Autonivelante', valor_contrato: 3960000, custo_insumos: 940000, custo_mao_obra: 820000, status_pagamento: '50% sinal pago', coluna_kanban: 'execucao', progresso: 40 },
    { id: O4, cliente: 'Residencial Vila Rica', endereco: 'Área comum · Lago Norte', metragem_m2: 420, tipo_piso: 'Fulget Bege + Selante', valor_contrato: 5880000, custo_insumos: 1560000, custo_mao_obra: 1980000, status_pagamento: '50% sinal pago', coluna_kanban: 'afericao', progresso: 100 },
    { id: O5, cliente: 'Rede Supermercados Real', endereco: 'Filial 07 · Ceilândia', metragem_m2: 540, tipo_piso: 'Concreto Polido + Junta', valor_contrato: 7020000, custo_insumos: 1490000, custo_mao_obra: 2260000, status_pagamento: '100% pago', coluna_kanban: 'liquidado', progresso: 100 },
  ],
  colaboradores: [
    { id: C.and, nome: 'Anderson Reis', cargo: 'Aplicador de Epóxi', status: 'admissao', chave_pix: '(61) 97777-1234', telefone: '(61) 97777-1234', contato_emergencia: 'Marta Reis · (61) 98888-2211', data_admissao: null, valor_diaria: 25000, meta_m2: 0, feito_m2: 0, saldo_ferias_dias: 0 },
    { id: C.van, nome: 'Vanessa Torres', cargo: 'Vistoriadora / Orçamentista', status: 'admissao', chave_pix: null, telefone: '(61) 96666-7788', contato_emergencia: 'Pedro Torres · (61) 95555-1010', data_admissao: null, valor_diaria: null, meta_m2: 0, feito_m2: 0, saldo_ferias_dias: 0 },
    { id: C.die, nome: 'Diego Matos', cargo: 'Operador de Fulget', status: 'ativo', chave_pix: 'diego.matos@email.com', telefone: '(61) 99191-3030', contato_emergencia: 'Ana Matos · (61) 99292-4040', data_admissao: '2024-11-04', valor_diaria: 24000, obra_alocada: O3, obra_txt: 'Obra CasaCor', meta_m2: 180, feito_m2: 120, saldo_ferias_dias: 12 },
    { id: C.cle, nome: 'Cleber Estêvão', cargo: 'Encarregado de Obra', status: 'ativo', chave_pix: '(61) 99999-0000', telefone: '(61) 99999-0000', contato_emergencia: 'Rita Estêvão · (61) 98181-2323', data_admissao: '2022-03-15', valor_diaria: 30000, obra_alocada: O2, obra_txt: 'Obra TCI', meta_m2: 620, feito_m2: 420, saldo_ferias_dias: 8 },
    { id: C.lui, nome: 'Luiz Paulo', cargo: 'Aplicador de Epóxi', status: 'ativo', chave_pix: '(61) 98888-0000', telefone: '(61) 98888-0000', contato_emergencia: 'Sônia P. · (61) 97070-1212', data_admissao: '2023-08-01', valor_diaria: 26000, obra_alocada: O3, obra_txt: 'Obra CasaCor', meta_m2: 180, feito_m2: 90, saldo_ferias_dias: 20 },
    { id: C.mar, nome: 'Marcos Aurélio', cargo: 'Operador de Piso Industrial', status: 'ferias', chave_pix: '(61) 99999-4821', telefone: '(61) 99999-4821', contato_emergencia: 'Célia A. · (61) 96363-7474', data_admissao: '2021-09-19', valor_diaria: 28000, meta_m2: 0, feito_m2: 0, saldo_ferias_dias: 0, ferias_ate: '2026-08-14' },
    { id: C.jul, nome: 'Juliana Braga', cargo: 'Financeiro / Compras', status: 'ativo', chave_pix: null, telefone: '(61) 95454-8989', contato_emergencia: 'Carlos B. · (61) 94343-9090', data_admissao: '2020-05-11', valor_diaria: null, meta_m2: 0, feito_m2: 0, saldo_ferias_dias: 5 },
    { id: C.rob, nome: 'Roberto Lima', cargo: 'Ajudante Geral', status: 'desligamento', chave_pix: '(61) 93232-1515', telefone: '(61) 93232-1515', contato_emergencia: 'Ivo Lima · (61) 92121-3434', data_admissao: '2023-02-10', valor_diaria: 18000, meta_m2: 0, feito_m2: 0, saldo_ferias_dias: 0 },
  ],
  documentos: [
    { id: uid(), colaborador_id: C.die, tipo_doc: 'ASO Periódico', data_vencimento: '2026-08-10' },  // ~10d → alerta
    { id: uid(), colaborador_id: C.die, tipo_doc: 'CNH', data_vencimento: '2028-03-01' },
    { id: uid(), colaborador_id: C.die, tipo_doc: 'Ficha EPI', data_vencimento: '2027-01-20' },
    { id: uid(), colaborador_id: C.lui, tipo_doc: 'CNH', data_vencimento: '2026-07-15' },              // vencida → crítico
    { id: uid(), colaborador_id: C.lui, tipo_doc: 'Ficha EPI', data_vencimento: '2026-08-12' },        // ~12d → alerta
    { id: uid(), colaborador_id: C.lui, tipo_doc: 'ASO Periódico', data_vencimento: '2026-11-30' },
    { id: uid(), colaborador_id: C.cle, tipo_doc: 'CNH', data_vencimento: '2029-06-01' },
    { id: uid(), colaborador_id: C.cle, tipo_doc: 'ASO Periódico', data_vencimento: '2026-09-20' },
    { id: uid(), colaborador_id: C.cle, tipo_doc: 'Ficha EPI', data_vencimento: '2027-02-01' },
    { id: uid(), colaborador_id: C.and, tipo_doc: 'ASO Admissional', data_vencimento: null },          // pendente
    { id: uid(), colaborador_id: C.and, tipo_doc: 'CNH', data_vencimento: null },                       // pendente
  ],
  historico: [
    { id: uid(), colaborador_id: C.cle, data: '2022-03-15', evento: 'Admissão', observacao: 'Contratado como Operador' },
    { id: uid(), colaborador_id: C.cle, data: '2023-07-01', evento: 'Promoção', observacao: 'Promovido a Encarregado de Obra' },
    { id: uid(), colaborador_id: C.cle, data: '2024-05-10', evento: 'Elogio', observacao: 'Entrega da obra TCI antes do prazo' },
    { id: uid(), colaborador_id: C.die, data: '2024-11-04', evento: 'Admissão', observacao: 'Operador de Fulget' },
    { id: uid(), colaborador_id: C.die, data: '2025-06-18', evento: 'Transferência', observacao: 'Realocado para obra CasaCor' },
    { id: uid(), colaborador_id: C.lui, data: '2023-08-01', evento: 'Admissão', observacao: 'Aplicador de Epóxi' },
    { id: uid(), colaborador_id: C.lui, data: '2025-02-12', evento: 'Advertência', observacao: 'Atraso recorrente — advertência verbal' },
  ],
  folha: [
    { id: uid(), colaborador_id: C.die, mes_referencia: '2026-07', salario_base: 528000, comissoes: 84000, descontos_vales: 60000, valor_liquido: 552000 },
    { id: uid(), colaborador_id: C.cle, mes_referencia: '2026-07', salario_base: 660000, comissoes: 120000, descontos_vales: 0, valor_liquido: 780000 },
    { id: uid(), colaborador_id: C.lui, mes_referencia: '2026-07', salario_base: 572000, comissoes: 46000, descontos_vales: 80000, valor_liquido: 538000 },
    { id: uid(), colaborador_id: C.rob, mes_referencia: '2026-07', salario_base: 396000, comissoes: 0, descontos_vales: 30000, valor_liquido: 366000 },
  ],
  ponto: {  // resumo do mês por colaborador
    [C.die]: { dias_trabalhados: 22, faltas: 1, horas_extras: 6 },
    [C.cle]: { dias_trabalhados: 24, faltas: 0, horas_extras: 12 },
    [C.lui]: { dias_trabalhados: 20, faltas: 3, horas_extras: 2 },
  },
  lancamentos: [],
  registroVT: [],
  orcamentos: [],
  notasFiscais: [],
  docsEmpresa: [],
  leads: [],
  clientes: [],
  gefipPastas: [],
  gefipDocs: [],
  boletos: [],
  lancDiarios: [],
  funcoesDiaria: [
    // valores iniciais editáveis (Adelino ajusta na tela)
  ],
  cronogramaAloc: [],
  servicosCatalogo: [],
  config: {},
  _orcSeq: 193,
};

const VALOR_PASSAGEM = 4.30;

// status de documento SST/NR (janela de 30 dias)
export function sstStatus(dataVenc) {
  if (!dataVenc) return { status: 'SEM_VENCIMENTO', dias: null };
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dias = Math.round((new Date(dataVenc + 'T00:00:00') - hoje) / 86400000);
  if (dias < 0) return { status: 'VENCIDO', dias };
  if (dias <= 30) return { status: 'PRESTES_A_VENCER', dias };
  return { status: 'VALIDO', dias };
}

export const FULGET_CONFIG_PADRAO = {
  servicos: [
    { k: 'FULGET', nome: 'Fulget', valor: 6.50 },
    { k: 'PISO_TATIL', nome: 'Piso tátil', valor: 5.00 },
    { k: 'PREPARACAO', nome: 'Preparação de terreno', valor: 1.00 },
    { k: 'LAVAGEM', nome: 'Lavagem de Fulget', valor: 2.00 },
  ],
  equipes: [
    { nome: 'Equipe Tartaruga 🐢', ids: ['16ca8cdb-f48c-4737-baf2-ff1b1f61744d', '80fbf673-f40c-4cf9-9e64-68662dd716ef'] },   // Gilvan + Francisley
    { nome: 'Equipe Taz-Mânia 🌪️', ids: ['65388655-a51b-47c9-8663-f20796e00f0c', '9dbb7eda-244b-4811-8df9-7775e0bf20f9'] },   // Leandro + Moacir (Diego: escolher no ⚙ — há 2 no cadastro)
  ],
};
// Checklist padronizado de documentos do colaborador (padrão Inmeta)
export const CATALOGO_DOCS = [
  // Docs. Únicos
  { codigo: '01', nome: 'Ficha de Registro', vencivel: false, tab: 'unico' },
  { codigo: '02', nome: 'CTPS / e-Social / Contrato', vencivel: false, tab: 'unico' },
  { codigo: '23', nome: 'CPF / RG', vencivel: false, tab: 'unico' },
  { codigo: '03', nome: 'ASO (Atestado de Saúde Ocupacional)', vencivel: true, tab: 'unico' },
  { codigo: '04', nome: 'Cartão de Vacina', vencivel: false, tab: 'unico' },
  { codigo: '05', nome: 'Ordem de Serviço', vencivel: false, tab: 'unico' },
  { codigo: '07', nome: 'NR 06', vencivel: true, tab: 'unico' },
  { codigo: '08', nome: 'NR 07', vencivel: true, tab: 'unico' },
  { codigo: '11', nome: 'NR 12', vencivel: true, tab: 'unico' },
  { codigo: '14', nome: 'NR 18', vencivel: true, tab: 'unico' },
  { codigo: '15', nome: 'NR 23', vencivel: true, tab: 'unico' },
  { codigo: '19', nome: 'NR 35', vencivel: true, tab: 'unico' },
  { codigo: '20', nome: 'Anuência NR 35', vencivel: false, tab: 'unico' },
  { codigo: '21', nome: 'Avaliação NR 35', vencivel: true, tab: 'unico' },
  { codigo: '22', nome: 'Anuência NR 12', vencivel: false, tab: 'unico' },
  { codigo: 'CE', nome: 'Comprovante de Endereço', vencivel: false, tab: 'unico' },
  { codigo: 'F34', nome: 'Foto 3x4', vencivel: false, tab: 'unico' },
  // Docs. Mensais (vencimento mensal)
  { codigo: 'M06', nome: 'Ficha de EPI', vencivel: true, tab: 'mensal' },
  // Docs. Desligamento
  { codigo: 'D01', nome: 'ASO Demissional', vencivel: false, tab: 'desligamento' },
  { codigo: 'D02', nome: 'Aviso Prévio', vencivel: false, tab: 'desligamento' },
  { codigo: 'D03', nome: 'Multa FGTS', vencivel: false, tab: 'desligamento' },
  { codigo: 'D04', nome: 'Relatório Multa FGTS', vencivel: false, tab: 'desligamento' },
  { codigo: 'D05', nome: 'Requerimento Seguro Desemprego', vencivel: false, tab: 'desligamento' },
  { codigo: 'D06', nome: 'Termo de Quitação', vencivel: false, tab: 'desligamento' },
  { codigo: 'D07', nome: 'Termo de Rescisão', vencivel: false, tab: 'desligamento' },
  { codigo: 'D08', nome: 'Comprovante TRCT', vencivel: false, tab: 'desligamento' },
  { codigo: 'D09', nome: 'Informativo de Rescisão', vencivel: false, tab: 'desligamento' },
];

// alerta de documento a partir da data de vencimento
export function docStatus(dataVenc) {
  if (!dataVenc) return { nivel: 'pendente', dias: null };
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const venc = new Date(dataVenc + 'T00:00:00');
  const dias = Math.round((venc - hoje) / 86400000);
  if (dias < 0) return { nivel: 'vencido', dias };
  if (dias <= 15) return { nivel: 'alerta', dias };
  return { nivel: 'ok', dias };
}

// ============================================================
//  API unificada
// ============================================================
const sb = (table) => supabase.from(table);
// Detecta "coluna não existe" no erro do PostgREST (migração ainda não rodada) e devolve o nome da coluna
function _missingCol(error) {
  if (!error) return null;
  const msg = (error.message || '') + ' ' + (error.details || '') + ' ' + (error.hint || '');
  const m = msg.match(/'([a-z_]+)' column/i) || msg.match(/column "?([a-z_]+)"? .*does not exist/i);
  return m ? m[1] : null;
}
// INSERT tolerante: se uma coluna nova ainda não existe no banco, remove-a e tenta de novo (não quebra pré-migração)
async function insertSafe(table, obj) {
  let o = { ...obj };
  for (let i = 0; i < 6; i++) {
    const { data, error } = await sb(table).insert(o).select().single();
    if (!error) return data;
    const col = _missingCol(error);
    if (col && col in o) { delete o[col]; continue; }
    throw error;
  }
  throw new Error('insertSafe: colunas demais faltando em ' + table);
}
// UPDATE tolerante por id
async function updateSafeById(table, id, obj) {
  let o = { ...obj };
  for (let i = 0; i < 6; i++) {
    const { data, error } = await sb(table).update(o).eq('id', id).select().single();
    if (!error) return data;
    const col = _missingCol(error);
    if (col && col in o) { delete o[col]; continue; }
    throw error;
  }
  throw new Error('updateSafeById: colunas demais faltando em ' + table);
}

// Categoriza um lançamento do extrato bancário para os baldes que o DRE reconhece.
// SAÍDA precisa cair em: FOLHA_DP | VALE_CAMPO | COMPRA_INSUMOS | COMBUSTIVEL_LOGISTICA | MANUTENCAO | IMPOSTOS | OUTROS
// (categoria fora dessa lista some do custo do DRE). ENTRADA vira RECEITA_OBRA (cosmético).
export function categorizarMov(texto, credito) {
  const t = (texto || '').toUpperCase();
  const has = (...ks) => ks.some(k => t.includes(k));
  if (credito) return 'RECEITA_OBRA';
  if (has('DARF', 'DAS ', 'SIMPLES NAC', ' GPS', 'FGTS', 'INSS', 'TRIBUT', 'IMPOSTO', 'RECEITA FEDERAL', 'GOV.BR', 'PREFEITURA', 'ISSQN', 'DAE ', 'DARE', ' ISS ', 'GARE')) return 'IMPOSTOS';
  if (has('POSTO', 'COMBUSTIV', 'IPIRANGA', 'SHELL', 'PETROBR', 'AUTO POSTO', 'BR DISTRIB', 'GASOLINA', 'ETANOL', 'DIESEL', 'ALESAT', 'RODOIL')) return 'COMBUSTIVEL_LOGISTICA';
  if (has('OFICINA', 'MECANIC', 'MECÂNIC', 'AUTO CENTER', 'PNEU', 'CONSERTO', 'MANUTEN', 'RETIFICA', 'FUNILARIA', 'AUTO PECAS', 'AUTOPECAS', 'AUTO PEÇAS')) return 'MANUTENCAO';
  if (has('FOLHA', 'SALARIO', 'SALÁRIO', 'RESCIS', 'PRO LABORE', 'PRO-LABORE', 'PROLABORE', 'ADIANT SALAR')) return 'FOLHA_DP';
  if (has('VALE', 'ADIANTAMENTO')) return 'VALE_CAMPO';
  if (has('MADEIR', 'TINTA', 'VERNIZ', 'RESINA', 'FERRAGE', 'FERRAM', 'PARAFUSO', 'LIXA', 'MATERIA', 'CONSTRU', 'DISTRIBUIDORA', 'COMERCIO', 'COMÉRCIO', 'DEPOSITO DE', 'ATACAD', 'HOME CENTER', 'MADEIREIRA', 'INSUMO')) return 'COMPRA_INSUMOS';
  return 'OUTROS';
}

// Busca TODAS as linhas paginando de 1.000 em 1.000 (o Supabase corta em 1.000 sem avisar). `q()` monta a consulta do zero a cada página.
// Boleto PAGO conta no dia em que foi pago (sem data de pagamento, cai no vencimento)
const boletoPagoNoPeriodo = (desde, ate) => `and(data_pagamento.gte.${desde},data_pagamento.lte.${ate}),and(data_pagamento.is.null,vencimento.gte.${desde},vencimento.lte.${ate})`;
async function todasPaginas(q) {
  const out = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await q().range(de, de + 999);
    if (error) throw error;
    out.push(...(data || []));
    if (!data || data.length < 1000) return out;
  }
}

export const db = {
  // ---- OBRAS ----
  async listObras() {
    if (USING_SUPABASE) { const { data, error } = await sb('obras_financeiro').select('*').order('created_at'); if (error) throw error; return data; }
    return mock.obras;
  },
  async moverObra(id, coluna_kanban) {
    if (USING_SUPABASE) { const { data, error } = await sb('obras_financeiro').update({ coluna_kanban }).eq('id', id).select().single(); if (error) throw error; return data; }
    const o = mock.obras.find(x => x.id === id); if (!o) return null; o.coluna_kanban = coluna_kanban; return o;
  },
  async createObra(o) {
    const base = { custo_insumos: 0, custo_mao_obra: 0, progresso: 0, coluna_kanban: 'aprovado', ...o };
    if (USING_SUPABASE) { return insertSafe('obras_financeiro', base); }   // tolerante: ignora coluna ausente (ex.: categoria_servico sem migration)
    const novo = { id: uid(), ...base }; mock.obras.push(novo); return novo;
  },
  async getObra(id) {
    if (USING_SUPABASE) { const { data, error } = await sb('obras_financeiro').select('*').eq('id', id).single(); if (error) throw error; return data; }
    return mock.obras.find(o => o.id === id) || null;
  },
  async updateObra(id, patch) {
    if (USING_SUPABASE) { return updateSafeById('obras_financeiro', id, patch); }   // tolerante: ignora coluna que ainda não existe (ex.: categoria_servico sem migration)
    const o = mock.obras.find(x => x.id === id); if (!o) return null; Object.assign(o, patch); return o;
  },
  // ---- Medições / Notas recebidas por obra ----
  async listMedicoesObra(obra_id) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('medicoes_obra').select('*').eq('obra_id', obra_id).order('data', { ascending: true });
      if (error) throw error;
      return data || [];
    }
    return (mock.medicoesObra || []).filter(m => m.obra_id === obra_id);
  },
  async createMedicaoObra(m) {
    if (USING_SUPABASE) { return insertSafe('medicoes_obra', m); }   // insertSafe: se a coluna `datas` ainda não existir, salva sem ela
    (mock.medicoesObra ||= []).push({ id: uid(), criado_em: new Date().toISOString(), ...m }); return mock.medicoesObra[mock.medicoesObra.length - 1];
  },
  async updateMedicaoObra(id, patch) {
    if (USING_SUPABASE) { return updateSafeById('medicoes_obra', id, patch); }   // tolerante: ignora coluna ausente (data_recebimento antes da migration)
    const m = (mock.medicoesObra || []).find(x => x.id === id); if (!m) return null; Object.assign(m, patch); return m;
  },
  async deleteMedicaoObra(id) {
    if (USING_SUPABASE) { const { error } = await sb('medicoes_obra').delete().eq('id', id); if (error) throw error; return { ok: true }; }
    mock.medicoesObra = (mock.medicoesObra || []).filter(m => m.id !== id); return { ok: true };
  },
  // Valores retidos ainda não resgatados — lembrete de cobrança (a construtora não avisa)
  async listRetencoes(hojeStr) {
    if (!USING_SUPABASE) return { retencoes: [], resumo: { total: 0, vencidos: 0, vencidos_valor: 0, proximos: 0 } };
    const hoje = hojeStr || new Date().toISOString().slice(0, 10);
    const { data: meds } = await sb('medicoes_obra').select('*').gt('valor_retido', 0).eq('retido_resgatado', false);
    const lista = meds || [];
    const ids = [...new Set(lista.map(m => m.obra_id))];
    let mapa = {};
    if (ids.length) { const { data: obras } = await sb('obras_financeiro').select('id,cliente').in('id', ids); mapa = Object.fromEntries((obras || []).map(o => [o.id, o.cliente])); }
    const d30 = new Date(hoje + 'T00:00:00'); d30.setDate(d30.getDate() + 30); const ate30 = d30.toISOString().slice(0, 10);
    const retencoes = lista.map(m => {
      const venc = m.data_resgate && m.data_resgate <= hoje;
      const prox = !venc && m.data_resgate && m.data_resgate <= ate30;
      return { id: m.id, obra_id: m.obra_id, obra_cliente: mapa[m.obra_id] || '—', nome_obra: m.nome_obra || null, descricao: m.descricao || null, valor_retido: m.valor_retido, data_resgate: m.data_resgate || null, data: m.data || null, status: venc ? 'VENCIDO' : (prox ? 'PROXIMO' : (m.data_resgate ? 'FUTURO' : 'SEM_DATA')) };
    }).sort((a, b) => (a.data_resgate || '9999-99').localeCompare(b.data_resgate || '9999-99'));
    const resumo = {
      total: retencoes.reduce((s, r) => s + r.valor_retido, 0),
      vencidos: retencoes.filter(r => r.status === 'VENCIDO').length,
      vencidos_valor: retencoes.filter(r => r.status === 'VENCIDO').reduce((s, r) => s + r.valor_retido, 0),
      proximos: retencoes.filter(r => r.status === 'PROXIMO').length,
    };
    return { retencoes, resumo };
  },
  async aReceberPrevisto(hojeStr) {
    if (!USING_SUPABASE) return [];
    const hoje = /^\d{4}-\d{2}-\d{2}$/.test(hojeStr || '') ? hojeStr : new Date().toISOString().slice(0, 10);
    const d3 = new Date(hoje + 'T00:00:00'); d3.setDate(d3.getDate() + 3); const ate = d3.toISOString().slice(0, 10);
    const { data: meds, error } = await sb('medicoes_obra').select('id,obra_id,descricao,nome_obra,valor,imposto_valor,valor_retido,data_pagamento_previsto')
      .eq('recebido', false).not('data_pagamento_previsto', 'is', null).lte('data_pagamento_previsto', ate).order('data_pagamento_previsto');
    if (error) throw error;
    const ids = [...new Set((meds || []).map(m => m.obra_id))];
    let mapa = {};
    if (ids.length) {
      const { data: obras, error: e2 } = await sb('obras_financeiro').select('id,cliente').in('id', ids);
      if (e2) throw e2;
      mapa = Object.fromEntries((obras || []).map(o => [o.id, o.cliente]));
    }
    return (meds || []).map(m => ({
      id: m.id, obra_id: m.obra_id, obra: m.nome_obra || mapa[m.obra_id] || '—', descricao: m.descricao || null,
      liquido: Math.max(0, (m.valor || 0) - (m.imposto_valor || 0) - (m.valor_retido || 0)), data_pagamento_previsto: m.data_pagamento_previsto,
      status: m.data_pagamento_previsto < hoje ? 'VENCIDO' : m.data_pagamento_previsto === hoje ? 'HOJE' : 'PROXIMO',
    }));
  },
  async createLancamento(l) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('lancamentos').insert(l).select().single(); if (error) throw error;
      if (l.tipo === 'saida' && l.obra_id) {
        const col = l.categoria === 'insumo' ? 'custo_insumos' : 'custo_mao_obra';
        const { data: obra } = await sb('obras_financeiro').select(col).eq('id', l.obra_id).single();
        if (obra) await sb('obras_financeiro').update({ [col]: (obra[col] || 0) + l.valor }).eq('id', l.obra_id);
      }
      return data;
    }
    const novo = { id: uid(), created_at: new Date().toISOString(), ...l };
    mock.lancamentos.push(novo);
    const obra = mock.obras.find(o => o.id === l.obra_id);
    if (obra && l.tipo === 'saida') { if (l.categoria === 'insumo') obra.custo_insumos += l.valor; else obra.custo_mao_obra += l.valor; }
    return novo;
  },
  async _obraCustoAjustar(obraId, col, delta) {
    if (!obraId || !delta) return;
    const { data: obra } = await sb('obras_financeiro').select(col).eq('id', obraId).single();
    if (obra) await sb('obras_financeiro').update({ [col]: Math.max(0, (obra[col] || 0) + delta) }).eq('id', obraId);
  },
  // Custos lançados no CAIXA (Pagamento Diário/Boletos) com a obra marcada. Somados na LEITURA — não grava em
  // obras_financeiro (não duplica com o "Lançar custo" da obra). INSUMO → materiais; o resto → mão de obra (mesma regra do DRE).
  async custosCaixaObras(ids = null) {
    const out = {};
    if (!USING_SUPABASE || (ids && !ids.length)) return out;
    const q = (t, sel) => todasPaginas(() => { let x = sb(t).select(sel).not('obra_id', 'is', null); if (ids) x = x.in('obra_id', ids); return x.order('id'); });
    const [ld, bo] = await Promise.all([
      q('lancamentos_diarios', 'id,obra_id,data,descricao,categoria,categoria_custom,valor'),
      q('boletos', 'id,obra_id,vencimento,data_pagamento,descricao,fornecedor,categoria,valor'),
    ]);
    const add = (obra_id, it) => { const o = (out[obra_id] ||= { insumos: 0, maoobra: 0, itens: [] }); o[it.insumo ? 'insumos' : 'maoobra'] += it.valor; o.itens.push(it); };
    for (const x of ld) add(x.obra_id, { id: x.id, origem: 'Pagamento diário', data: x.data, descricao: x.descricao || x.categoria_custom || x.categoria, categoria: x.categoria, valor: x.valor || 0, insumo: x.categoria === 'INSUMO' });
    for (const x of bo) add(x.obra_id, { id: x.id, origem: 'Boleto', data: x.data_pagamento || x.vencimento, descricao: [x.descricao, x.fornecedor].filter(Boolean).join(' · ') || x.categoria, categoria: x.categoria, valor: x.valor || 0, insumo: x.categoria === 'INSUMO' });
    for (const o of Object.values(out)) o.itens.sort((a, b) => String(a.data || '').localeCompare(String(b.data || '')));
    return out;
  },
  async comCustosCaixa(obras) {
    const lista = Array.isArray(obras) ? obras : [obras];
    const m = await this.custosCaixaObras(lista.length === 1 ? [lista[0].id] : null);
    const r = lista.map(o => { const c = m[o.id]; return c ? { ...o, custo_insumos: (o.custo_insumos || 0) + c.insumos, custo_mao_obra: (o.custo_mao_obra || 0) + c.maoobra } : o; });
    return Array.isArray(obras) ? r : r[0];
  },
  async listLancamentosObra(obra_id) {
    if (!USING_SUPABASE) return (mock.lancamentos || []).filter(l => l.obra_id === obra_id);
    const { data } = await sb('lancamentos').select('*').eq('obra_id', obra_id).order('created_at', { ascending: false });
    return data || [];
  },
  async updateLancamento(id, patch) {
    if (!USING_SUPABASE) { const l = (mock.lancamentos || []).find(x => x.id === id); if (l) Object.assign(l, patch); return l || null; }
    const { data: old } = await sb('lancamentos').select('*').eq('id', id).single();
    if (!old) return null;
    const { data: upd, error } = await sb('lancamentos').update(patch).eq('id', id).select().single();
    if (error) throw error;
    // acerta os custos denormalizados da obra: reverte o antigo e aplica o novo
    if (old.tipo === 'saida' && old.obra_id) await this._obraCustoAjustar(old.obra_id, old.categoria === 'insumo' ? 'custo_insumos' : 'custo_mao_obra', -(old.valor || 0));
    if (upd.tipo === 'saida' && upd.obra_id) await this._obraCustoAjustar(upd.obra_id, upd.categoria === 'insumo' ? 'custo_insumos' : 'custo_mao_obra', +(upd.valor || 0));
    return upd;
  },
  async deleteLancamento(id) {
    if (!USING_SUPABASE) { mock.lancamentos = (mock.lancamentos || []).filter(x => x.id !== id); return { ok: true }; }
    const { data: old } = await sb('lancamentos').select('*').eq('id', id).single();
    if (old && old.tipo === 'saida' && old.obra_id) await this._obraCustoAjustar(old.obra_id, old.categoria === 'insumo' ? 'custo_insumos' : 'custo_mao_obra', -(old.valor || 0));
    const { error } = await sb('lancamentos').delete().eq('id', id);
    if (error) throw error;
    return { ok: true };
  },
  async deleteObra(id) {
    if (!USING_SUPABASE) { mock.obras = mock.obras.filter(o => o.id !== id); mock.medicoesObra = (mock.medicoesObra || []).filter(m => m.obra_id !== id); return { ok: true }; }
    await sb('medicoes_obra').delete().eq('obra_id', id);   // medicoes_obra não tem FK — apaga manual
    const { error } = await sb('obras_financeiro').delete().eq('id', id);   // cascade: lancamentos, custos_obras, apontamentos; set null: movimentacoes
    if (error) throw error;
    return { ok: true };
  },

  // ---- COLABORADORES ----
  async listColaboradores() {
    if (USING_SUPABASE) { const { data, error } = await sb('colaboradores').select('*').order('created_at'); if (error) throw error; return data; }
    return mock.colaboradores;
  },
  async listDocumentos() {
    if (USING_SUPABASE) { const { data, error } = await sb('documentos_dp').select('*'); if (error) throw error; return data; }
    return mock.documentos;
  },
  // Upload de arquivo para o Storage + registro em documentos_dp.
  // file = { buffer, originalname, mimetype } (multer memoryStorage).
  async uploadDocumento(colaboradorId, { tipo_doc, data_vencimento, file }) {
    let url_arquivo = null;
    if (USING_SUPABASE) {
      if (file) {
        const safe = (file.originalname || 'arquivo').replace(/[^\w.\-]+/g, '_');
        const path = `${colaboradorId}/${Date.now()}_${safe}`;
        const { error: upErr } = await supabase.storage.from(BUCKET)
          .upload(path, file.buffer, { contentType: file.mimetype, upsert: false });
        if (upErr) throw upErr;
        url_arquivo = path; // bucket privado: guardamos o path, servimos via signed URL
      }
      const { data, error } = await sb('documentos_dp')
        .insert({ colaborador_id: colaboradorId, tipo_doc, data_vencimento: data_vencimento || null, url_arquivo })
        .select().single();
      if (error) throw error;
      return data;
    }
    // MOCK: simula o path do storage
    if (file) url_arquivo = `mock://${colaboradorId}/${(file.originalname || 'arquivo')}`;
    const novo = { id: uid(), colaborador_id: colaboradorId, tipo_doc, data_vencimento: data_vencimento || null, url_arquivo };
    mock.documentos.push(novo);
    return novo;
  },
  // URL assinada temporária para visualizar um documento privado.
  async getDocumentoUrl(id) {
    if (USING_SUPABASE) {
      const { data: doc, error } = await sb('documentos_dp').select('url_arquivo').eq('id', id).single();
      if (error) throw error;
      if (!doc || !doc.url_arquivo) return null;
      const { data: signed, error: sErr } = await supabase.storage.from(BUCKET).createSignedUrl(doc.url_arquivo, 60 * 10);
      if (sErr) throw sErr;
      return signed.signedUrl;
    }
    const doc = mock.documentos.find(d => d.id === id);
    return doc ? doc.url_arquivo : null;
  },
  async createColaborador(c) {
    if (USING_SUPABASE) { return insertSafe('colaboradores', c); }
    const novo = { id: uid(), status: 'admissao', meta_m2: 0, feito_m2: 0, saldo_ferias_dias: 0, ...c };
    mock.colaboradores.push(novo); return novo;
  },
  async updateColaborador(id, patch) {
    if (USING_SUPABASE) { return updateSafeById('colaboradores', id, patch); }
    const c = mock.colaboradores.find(x => x.id === id); if (!c) return null; Object.assign(c, patch); return c;
  },
  async uploadFotoColaborador(id, file) {
    if (!USING_SUPABASE) return { foto_url: `mock://foto/${id}` };
    const ext = (file.originalname || 'foto').split('.').pop().replace(/[^\w]/g, '') || 'jpg';
    const path = `fotos/${id}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file.buffer, { contentType: file.mimetype, upsert: true });
    if (upErr) throw upErr;
    const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
    const foto_url = signed?.signedUrl || path;
    await sb('colaboradores').update({ foto_url }).eq('id', id);
    return { foto_url };
  },
  async moverColaborador(id, status) {
    if (USING_SUPABASE) { const { data, error } = await sb('colaboradores').update({ status }).eq('id', id).select().single(); if (error) throw error; return data; }
    const c = mock.colaboradores.find(x => x.id === id); if (!c) return null; c.status = status; return c;
  },
  // Exclui o colaborador e os vínculos operacionais dele (cronograma, VT, docs, vales, descontos, apontamentos…)
  async deleteColaborador(id) {
    if (!USING_SUPABASE) { mock.colaboradores = (mock.colaboradores || []).filter(c => c.id !== id); return { ok: true }; }
    const deps = ['cronograma_alocacoes', 'vt_semanal', 'documentos_colaborador', 'registro_diario_vt',
      'vales_diaria', 'descontos_folha', 'apontamento_equipe', 'recibos', 'folha_pagamento',
      'historico_funcional', 'ponto_frequencia', 'vacinas_colaborador'];
    for (const t of deps) { try { await sb(t).delete().eq('colaborador_id', id); } catch (_) { /* tabela sem a coluna: ignora */ } }
    const { error } = await sb('colaboradores').delete().eq('id', id);
    if (error) throw error;
    return { ok: true };
  },
  // ---- PERFIS / ROLES ----
  async getProfile(userId) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('profiles').select('id,nome,email,role,avatar_url').eq('id', userId).single();
      if (error) return null;
      return data;
    }
    return { id: 'dev', nome: 'Dev', email: 'dev@local', role: 'ADMIN', avatar_url: null };
  },
  async updateProfile(userId, patch) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('profiles').update(patch).eq('id', userId).select('id,nome,email,role,avatar_url').single();
      if (error) throw error;
      return data;
    }
    return { id: userId, nome: patch.nome || 'Dev', email: 'dev@local', role: 'ADMIN', avatar_url: patch.avatar_url || null };
  },
  async uploadAvatar(userId, file) {
    if (!USING_SUPABASE) return { avatar_url: `mock://avatars/${userId}` };
    const ext = (file.originalname || 'foto').split('.').pop().replace(/[^\w]/g, '') || 'jpg';
    const path = `${userId}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('avatars')
      .upload(path, file.buffer, { contentType: file.mimetype, upsert: true });
    if (upErr) throw upErr;
    const { data } = supabase.storage.from('avatars').getPublicUrl(path);
    const avatar_url = data.publicUrl;
    await sb('profiles').update({ avatar_url }).eq('id', userId);
    return { avatar_url };
  },

  // ---- DOCUMENTOS (padrão Inmeta) ----
  async getDocsColaborador(id) {
    if (!USING_SUPABASE) return CATALOGO_DOCS.map(c => ({ ...c, presente: false, status_analise: 'NAO_VALIDADO' }));
    const { data } = await sb('documentos_colaborador').select('*').eq('colaborador_id', id);
    const porCodigo = Object.fromEntries((data || []).map(d => [d.codigo, d]));
    return CATALOGO_DOCS.map(cat => {
      const d = porCodigo[cat.codigo];
      if (!d) return { ...cat, presente: false, versao: null, status_analise: 'NAO_VALIDADO', arquivo_url: null, data_vencimento: null, atualizado_em: null, venc: { status: 'PENDENTE' } };
      return { ...cat, presente: true, id: d.id, versao: d.versao, data_emissao: d.data_emissao, tem_vencimento: d.tem_vencimento, data_vencimento: d.data_vencimento, status_analise: d.status_analise, arquivo_url: d.arquivo_url, anexos: d.anexos || [], atualizado_em: d.atualizado_em, venc: d.tem_vencimento && d.data_vencimento ? sstStatus(d.data_vencimento) : { status: 'SEM_VENCIMENTO' } };
    });
  },
  _pastaStatus(docs) {
    // Farol GD4: BLOQUEADO (vencido/reprovado/sem docs) · A_VENCER (≤30d) · OK
    let bloqueio = 0, prestes = 0, presentes = 0, pendencias = 0, prox = null;
    for (const d of docs) {
      if (!d.presente) { pendencias++; continue; }
      presentes++;
      if (d.status_analise === 'REPROVADO' || (d.venc && d.venc.status === 'VENCIDO')) bloqueio++;
      else if (d.venc && d.venc.status === 'PRESTES_A_VENCER') prestes++;
      if (d.data_vencimento && (!prox || d.data_vencimento < prox)) prox = d.data_vencimento;
    }
    const status = (!presentes || bloqueio) ? 'BLOQUEADO' : prestes ? 'A_VENCER' : 'OK';
    return { status, bloqueios: bloqueio, prestes, pendencias, vencimento_geral: prox };
  },
  async listColaboradoresDocs(filtros = {}) {
    if (!USING_SUPABASE) return [];
    let q = sb('colaboradores').select('*');
    if (filtros.empresa && filtros.empresa !== 'TODAS') q = q.eq('empresa', filtros.empresa);
    if (filtros.status_colaborador) q = q.eq('status_colaborador', filtros.status_colaborador);
    const { data: colabs } = await q;
    const { data: docs } = await sb('documentos_colaborador').select('*');
    const porColab = {};
    for (const d of (docs || [])) (porColab[d.colaborador_id] ||= []).push(d);
    const out = (colabs || []).map(c => {
      const catMerged = CATALOGO_DOCS.map(cat => {
        const d = (porColab[c.id] || []).find(x => x.codigo === cat.codigo);
        return d ? { ...cat, presente: true, status_analise: d.status_analise, data_vencimento: d.data_vencimento, venc: d.tem_vencimento && d.data_vencimento ? sstStatus(d.data_vencimento) : { status: 'SEM_VENCIMENTO' }, versao: d.versao } : { ...cat, presente: false, venc: { status: 'PENDENTE' }, versao: null };
      });
      const pasta = this._pastaStatus(catMerged);
      const versaoMax = Math.max(0, ...catMerged.filter(x => x.versao).map(x => x.versao));
      return { id: c.id, nome: c.nome, cpf: c.cpf, cargo: c.cargo, empresa: c.empresa, status: c.status, status_colaborador: c.status_colaborador || 'ATIVO', is_diarista: c.is_diarista || false, obras_vinculadas: c.obras_vinculadas || [], data_admissao: c.data_admissao || null, data_nascimento: c.data_nascimento || null, foto_url: c.foto_url || null, pasta, versao_atual: versaoMax || null };
    });
    let filtered = out;
    if (filtros.pendencias) filtered = filtered.filter(c => c.pasta.status === 'PENDENTE');
    if (filtros.q) { const s = filtros.q.toLowerCase(); filtered = filtered.filter(c => (c.nome || '').toLowerCase().includes(s) || (c.cpf || '').includes(s)); }
    return filtered;
  },
  async resumoColaboradorDocs(id) {
    if (!USING_SUPABASE) return null;
    const { data: c } = await sb('colaboradores').select('*').eq('id', id).single();
    if (!c) return null;
    const docs = await this.getDocsColaborador(id);
    const farol = this._pastaStatus(docs);
    return {
      colaborador: c,
      farol,
      contadores: {
        documentos: docs.filter(d => d.presente).length,
        documentos_total: docs.length,
        treinamentos: 0, treinamentos_expirados: 0, certificacoes: 0, ferias: 0, licencas: 0,
      },
    };
  },
  async upsertDocColaborador(colaboradorId, doc) {
    if (!USING_SUPABASE) return { id: uid(), ...doc };
    const { data: existente } = await sb('documentos_colaborador').select('versao').eq('colaborador_id', colaboradorId).eq('codigo', doc.codigo).maybeSingle();
    const versao = existente ? (existente.versao + 1) : 1;
    const row = {
      colaborador_id: colaboradorId, codigo: doc.codigo, versao,
      data_emissao: doc.data_emissao || null, tem_vencimento: !!doc.tem_vencimento,
      data_vencimento: doc.tem_vencimento ? (doc.data_vencimento || null) : null,
      arquivo_url: doc.arquivo_url || null, anexos: doc.anexos || [], status_analise: 'NAO_VALIDADO', atualizado_em: new Date().toISOString(),
    };
    let o = { ...row };
    for (let i = 0; i < 3; i++) {
      const { data, error } = await sb('documentos_colaborador').upsert(o, { onConflict: 'colaborador_id,codigo' }).select().single();
      if (!error) return data;
      const col = _missingCol(error);
      if (col && col in o) { delete o[col]; continue; }  // ex.: coluna anexos ainda não migrada
      throw error;
    }
    throw new Error('upsertDocColaborador: colunas faltando');
  },
  async setStatusDoc(docId, status) {
    if (!USING_SUPABASE) return { id: docId, status_analise: status };
    const { data, error } = await sb('documentos_colaborador').update({ status_analise: status }).eq('id', docId).select().single();
    if (error) throw error;
    return data;
  },
  async setVencimentoDoc(docId, data_vencimento) {
    if (!USING_SUPABASE) return { id: docId, data_vencimento };
    const { data, error } = await sb('documentos_colaborador').update({ data_vencimento: data_vencimento || null }).eq('id', docId).select().single();
    if (error) throw error;
    return data;
  },

  // ---- DASHBOARD FINANCEIRO ----
  async dashboardFinanceiro(empresa, periodo) {
    if (!USING_SUPABASE) return null;
    // período → intervalo de datas (aplica-se às movimentações datadas)
    const hoje = new Date(); const y = hoje.getFullYear(), m = hoje.getMonth();
    let d0, d1;
    if (periodo === 'anterior') { d0 = new Date(y, m - 1, 1); d1 = new Date(y, m, 0); }
    else if (periodo === 'trimestre') { d0 = new Date(y, m - 2, 1); d1 = new Date(y, m + 1, 0); }
    else if (periodo === 'ano') { d0 = new Date(y, 0, 1); d1 = new Date(y, 11, 31); }
    else { d0 = new Date(y, m, 1); d1 = new Date(y, m + 1, 0); } // mês atual
    const iso = dt => dt.toISOString().slice(0, 10);

    let obrasQ = sb('obras_financeiro').select('valor_contrato,custo_insumos,custo_mao_obra,tipo_piso,empresa_responsavel');
    if (empresa && empresa !== 'TODAS') obrasQ = obrasQ.eq('empresa_responsavel', empresa);
    const [{ data: obras }, { data: contas }, { data: movs }] = await Promise.all([
      obrasQ,
      sb('contas_bancarias').select('saldo_atual'),
      sb('movimentacoes_caixa').select('categoria,tipo,valor,data_movimento').gte('data_movimento', iso(d0)).lte('data_movimento', iso(d1)),
    ]);

    const faturamento = (obras || []).reduce((s, o) => s + (o.valor_contrato || 0), 0);
    const maoObraObra = (obras || []).reduce((s, o) => s + (o.custo_mao_obra || 0), 0);
    const insumosObra = (obras || []).reduce((s, o) => s + (o.custo_insumos || 0), 0);

    // movimentações de saída por categoria (dentro do período)
    const saidaPor = {};
    for (const mv of (movs || [])) if (mv.tipo === 'SAIDA') saidaPor[mv.categoria] = (saidaPor[mv.categoria] || 0) + mv.valor;

    const custos_categoria = [
      { nome: 'Mão de Obra (diárias, vales, salários)', valor: maoObraObra + (saidaPor.FOLHA_DP || 0) + (saidaPor.VALE_CAMPO || 0), orcamento: 8000000 },
      { nome: 'Insumos & Materiais', valor: insumosObra + (saidaPor.COMPRA_INSUMOS || 0), orcamento: 5000000 },
      { nome: 'Logística & Combustível', valor: (saidaPor.COMBUSTIVEL_LOGISTICA || 0), orcamento: 1500000 },
      { nome: 'Manutenção de Maquinário', valor: (saidaPor.MANUTENCAO || 0), orcamento: 1000000 },
      { nome: 'Custos Administrativos', valor: (saidaPor.IMPOSTOS || 0) + (saidaPor.OUTROS || 0), orcamento: 2000000 },
    ].map(c => ({ ...c, pct_orcamento: c.orcamento ? Math.round((c.valor / c.orcamento) * 1000) / 10 : 0, estouro: c.valor > c.orcamento }));

    const custos_totais = custos_categoria.reduce((s, c) => s + c.valor, 0);
    const saldo_caixa = (contas || []).reduce((s, c) => s + c.saldo_atual, 0);
    const lucro = faturamento - custos_totais;
    const margem = faturamento ? Math.round((lucro / faturamento) * 1000) / 10 : 0;

    // receitas por tipo de serviço (agrupa obras por tipo_piso)
    const recPor = {};
    for (const o of (obras || [])) { const k = o.tipo_piso || 'Outros'; recPor[k] = (recPor[k] || 0) + (o.valor_contrato || 0); }
    const receitas_servico = Object.entries(recPor).map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor);

    return {
      periodo, empresa: empresa || 'TODAS',
      cards: { faturamento, custos_totais, margem_pct: margem, saldo_caixa },
      custos_categoria: custos_categoria.filter(c => c.valor > 0 || c.orcamento > 0),
      receitas_servico,
    };
  },

  // ---- SST / PRONTUÁRIO / VACINAS / ANEXOS ----
  async getProntuario(id) {
    if (!USING_SUPABASE) return null;
    const [{ data: c }, { data: sst }, { data: vac }, { data: anexos }, { data: docs }] = await Promise.all([
      sb('colaboradores').select('*').eq('id', id).single(),
      sb('documentos_sst').select('*').eq('colaborador_id', id).order('data_vencimento', { ascending: true }),
      sb('vacinas_colaborador').select('*').eq('colaborador_id', id).order('data_aplicacao', { ascending: false }),
      sb('documentos_anexo').select('*').eq('colaborador_id', id).order('uploaded_at', { ascending: false }),
      sb('documentos_dp').select('*').eq('colaborador_id', id),
    ]);
    if (!c) return null;
    return {
      colaborador: c,
      empresa: c.empresa,
      sst: (sst || []).map(d => ({ ...d, status: sstStatus(d.data_vencimento) })),
      vacinas: vac || [],
      anexos: anexos || [],
      documentos_dp: (docs || []).map(d => ({ ...d, status: docStatus(d.data_vencimento) })),
    };
  },
  async addSST(colaboradorId, s) {
    if (!USING_SUPABASE) return { id: uid(), ...s };
    const { data, error } = await sb('documentos_sst').insert({
      colaborador_id: colaboradorId, tipo_documento: s.tipo_documento,
      data_elaboracao: s.data_elaboracao || null, data_vencimento: s.data_vencimento || null,
      arquivo_pdf_url: s.arquivo_pdf_url || null, observacoes: s.observacoes || null,
    }).select().single();
    if (error) throw error;
    return { ...data, status: sstStatus(data.data_vencimento) };
  },
  async addVacina(colaboradorId, v) {
    if (!USING_SUPABASE) return { id: uid(), ...v };
    const { data, error } = await sb('vacinas_colaborador').insert({
      colaborador_id: colaboradorId, tipo_vacina: v.tipo_vacina,
      data_aplicacao: v.data_aplicacao || null, data_vencimento_dose: v.data_vencimento_dose || null,
      comprovante_pdf_url: v.comprovante_pdf_url || null,
    }).select().single();
    if (error) throw error;
    return data;
  },
  async addAnexo(colaboradorId, { nome_documento, file }) {
    if (!USING_SUPABASE) return { id: uid(), nome_documento };
    let arquivo_url = null, mime_type = 'application/pdf';
    if (file) {
      const safe = (file.originalname || 'anexo').replace(/[^\w.\-]+/g, '_');
      const path = `anexos/${colaboradorId}/${Date.now()}_${safe}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file.buffer, { contentType: file.mimetype });
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365);
      arquivo_url = signed?.signedUrl || path; mime_type = file.mimetype;
    }
    const { data, error } = await sb('documentos_anexo').insert({ colaborador_id: colaboradorId, nome_documento, arquivo_url, mime_type }).select().single();
    if (error) throw error;
    return data;
  },
  // Lembretes de documentos com validade: pasta do colaborador (documentos_colaborador) + SST.
  // Vencidos e a vencer em até `dias`. Desligado fica de fora.
  async lembretesDocumentos(dias = 30) {
    if (!USING_SUPABASE) return [];
    const nomeDoc = Object.fromEntries(CATALOGO_DOCS.map(c => [c.codigo, c.nome]));
    const [{ data: dc }, sst] = await Promise.all([
      sb('documentos_colaborador').select('id,colaborador_id,codigo,data_vencimento,colaboradores(nome,status_colaborador)').not('data_vencimento', 'is', null),
      this.alertasSST(dias),
    ]);
    const out = [];
    for (const d of (dc || [])) {
      if ((d.colaboradores?.status_colaborador || '') === 'DESLIGADO') continue;
      const s = sstStatus(d.data_vencimento);
      if (s.status === 'VENCIDO' || (s.status === 'PRESTES_A_VENCER' && s.dias <= dias))
        out.push({ colaborador_id: d.colaborador_id, colaborador: d.colaboradores?.nome || '—', documento: nomeDoc[d.codigo] || ('Documento ' + d.codigo), data_vencimento: d.data_vencimento, dias: s.dias });
    }
    for (const x of [...sst.vencidos, ...sst.prestes]) out.push({ colaborador: x.colaborador || '—', documento: x.tipo_documento || 'Documento SST', data_vencimento: x.data_vencimento, dias: x.dias });
    return out.sort((a, b) => a.dias - b.dias);
  },
  async alertasSST(dias = 30) {
    if (!USING_SUPABASE) return { vencidos: [], prestes: [] };
    const { data: sst } = await sb('documentos_sst').select('*, colaboradores(nome,empresa)').not('data_vencimento', 'is', null);
    const vencidos = [], prestes = [];
    for (const d of (sst || [])) {
      const s = sstStatus(d.data_vencimento);
      const item = { id: d.id, colaborador: d.colaboradores?.nome, empresa: d.colaboradores?.empresa, tipo_documento: d.tipo_documento, data_vencimento: d.data_vencimento, dias: s.dias };
      if (s.status === 'VENCIDO') vencidos.push(item);
      else if (s.status === 'PRESTES_A_VENCER' && s.dias <= dias) prestes.push(item);
    }
    vencidos.sort((a, b) => a.dias - b.dias); prestes.sort((a, b) => a.dias - b.dias);
    return { vencidos, prestes };
  },
  // Eventos agregados para o calendário da Agenda (e o sino): vencimentos de pagamentos (boletos),
  // vencimentos de documentos SST/RH e datas de medições, num intervalo [desde, ate].
  // Obras de concreto ativas no calendário (todos os perfis): dias de serviço, início da obra e programação de concreto.
  // Sem categoria conta como concreto (ex.: FR Engenharia); Raspagem/Fulget/Limpeza/Cimento/Outro ficam de fora.
  async agendaObrasEventos(desde, ate, { valores = false } = {}) {
    const ehConcreto = cat => !cat || cat === 'CONCRETO';
    const [obR, pcR, ocR] = await Promise.all([
      sb('obras_financeiro').select('id,cliente,categoria_servico,tipo_piso,metragem_m2,coluna_kanban,dias_servico,data_inicio,valor_contrato'),
      sb('agenda_concreto')
        .select('id,data,obra_id,piso_polido,piso_vassourado,laje_polido,laje_vassourado,m2_piso_polido,m2_piso_vassourado,m2_laje_polido,m2_laje_vassourado,obras_financeiro(cliente)')
        .gte('data', desde).lte('data', ate),
      sb('agenda_ocultos').select('obra_id,data,tipo').gte('data', desde).lte('data', ate),
    ]);
    if (obR.error) throw obR.error;
    if (pcR.error) throw pcR.error;
    if (ocR.error) throw ocR.error;
    const ocultos = new Set((ocR.data || []).map(x => `${x.obra_id}|${x.data}|${x.tipo}`));
    const eventos = [];
    const push = ev => { if (!ocultos.has(`${ev.obra_id}|${ev.data}|${ev.tipo}`)) eventos.push(ev); };
    for (const o of obR.data || []) {
      if (o.coluna_kanban === 'liquidado') continue;
      const titulo = o.cliente || '(sem nome)';
      for (const d of Array.isArray(o.dias_servico) ? o.dias_servico : []) {
        const it = (typeof d === 'string') ? { data: d } : (d || {});
        const ds = String(it.data || '').slice(0, 10);
        if (!ds || ds < desde || ds > ate) continue;
        const cat = it.tipo || o.categoria_servico || null;   // tipo DO DIA; se não tiver, cai na categoria da obra
        if (!ehConcreto(cat)) continue;
        push({ tipo: it.acabamento || 'serv_concreto', data: ds, titulo, categoria: cat, m2: Number(it.m2) || 0, obra_id: o.id });
      }
      const ini = String(o.data_inicio || '').slice(0, 10);
      if (ini && ini >= desde && ini <= ate && ehConcreto(o.categoria_servico)) push({ tipo: 'obra', data: ini, titulo, obra_id: o.id, id: o.id, categoria: o.categoria_servico || null, servico: o.tipo_piso || null, m2: Number(o.metragem_m2) || 0, ...(valores ? { valor: o.valor_contrato || 0 } : {}) });
    }
    for (const p of pcR.data || []) {
      const nome = p.obras_financeiro?.cliente || '(sem nome)';
      if (p.piso_polido) eventos.push({ tipo: 'piso_polido', data: p.data, titulo: nome, m2: p.m2_piso_polido || 0, obra_id: p.obra_id, prog_id: p.id });
      if (p.piso_vassourado) eventos.push({ tipo: 'piso_vassourado', data: p.data, titulo: nome, m2: p.m2_piso_vassourado || 0, obra_id: p.obra_id, prog_id: p.id });
      if (p.laje_polido) eventos.push({ tipo: 'laje_polido', data: p.data, titulo: nome, m2: p.m2_laje_polido || 0, obra_id: p.obra_id, prog_id: p.id });
      if (p.laje_vassourado) eventos.push({ tipo: 'laje_vassourado', data: p.data, titulo: nome, m2: p.m2_laje_vassourado || 0, obra_id: p.obra_id, prog_id: p.id });
    }
    return eventos;
  },
  async agendaEventos(desde, ate, role) {
    if (!USING_SUPABASE) return [];
    // ---- Perfis restritos (CAMPO/AGENDA/OPERACIONAL): só as obras, SEM nenhum valor ----
    if ((role || 'ADMIN') !== 'ADMIN') {
      const eventos = await this.agendaObrasEventos(desde, ate);
      return eventos.sort((a, b) => String(a.data).localeCompare(String(b.data)));
    }
    // ---- ADMIN: agenda completa (pagamentos, documentos, medições + obras) ----
    const [boR, sstR, medR, obrasEv] = await Promise.all([
      sb('boletos').select('id,descricao,vencimento,valor,pago,empresa,categoria').gte('vencimento', desde).lte('vencimento', ate),
      sb('documentos_sst').select('id,tipo_documento,data_vencimento, colaboradores(nome,empresa)').not('data_vencimento', 'is', null).gte('data_vencimento', desde).lte('data_vencimento', ate),
      sb('medicoes_obra').select('id,obra_id,descricao,data,valor,recebido').gte('data', desde).lte('data', ate),
      this.agendaObrasEventos(desde, ate, { valores: true }),
    ]);
    const eventos = [...obrasEv];
    (boR.data || []).forEach(b => eventos.push({ tipo: 'pagamento', data: b.vencimento, titulo: b.descricao || 'Boleto', valor: b.valor || 0, empresa: b.empresa || null, pago: !!b.pago, id: b.id }));
    (sstR.data || []).forEach(d => eventos.push({ tipo: 'documento', data: d.data_vencimento, titulo: (d.colaboradores?.nome || '—') + ' — ' + (d.tipo_documento || 'documento'), empresa: d.colaboradores?.empresa || null, id: d.id }));
    const meds = medR.data || [];
    const obraIds = [...new Set(meds.map(m => m.obra_id).filter(Boolean))];
    let mapa = {};
    if (obraIds.length) { const { data: obras } = await sb('obras_financeiro').select('id,cliente').in('id', obraIds); mapa = Object.fromEntries((obras || []).map(o => [o.id, o.cliente])); }
    meds.forEach(m => eventos.push({ tipo: 'medicao', data: m.data, titulo: (mapa[m.obra_id] || 'Obra') + (m.descricao ? ' — ' + m.descricao : ''), valor: m.valor || 0, recebido: !!m.recebido, id: m.id }));
    return eventos.filter(e => e.data).sort((a, b) => String(a.data).localeCompare(String(b.data)));
  },
  // Busca global (barra do topo): colaboradores, obras, clientes e leads por nome.
  async buscaGlobal(q) {
    const vazio = { colaboradores: [], obras: [], clientes: [], leads: [], boletos: [], lancamentos: [] };
    if (!USING_SUPABASE) return vazio;
    const t = (q || '').trim();
    if (t.length < 2) return vazio;
    const s = t.replace(/[,%()]/g, ' ').trim(); // sanitiza para o filtro .or
    if (!s) return vazio;
    const like = `%${s}%`;
    const brDate = d => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '';
    const [colR, obrR, cliR, leaR, bolR, ldR] = await Promise.all([
      sb('colaboradores').select('id,nome,cargo,cpf,apelido').or(`nome.ilike.${like},cpf.ilike.${like},apelido.ilike.${like}`).limit(8),
      sb('obras_financeiro').select('id,cliente,endereco').or(`cliente.ilike.${like},endereco.ilike.${like}`).limit(8),
      sb('clientes').select('id,nome,telefone').or(`nome.ilike.${like},telefone.ilike.${like}`).limit(8),
      sb('leads').select('id,nome,servico').or(`nome.ilike.${like},servico.ilike.${like}`).limit(8),
      sb('boletos').select('id,descricao,fornecedor,valor,vencimento,pago').or(`descricao.ilike.${like},fornecedor.ilike.${like}`).order('vencimento', { ascending: false }).limit(8),
      sb('lancamentos_diarios').select('id,descricao,categoria,categoria_custom,valor,data').or(`descricao.ilike.${like},categoria_custom.ilike.${like}`).order('data', { ascending: false }).limit(8),
    ]);
    const fmt = c => 'R$ ' + Math.round((c || 0) / 100).toLocaleString('pt-BR');
    return {
      colaboradores: (colR.data || []).map(c => ({ id: c.id, label: c.nome, sub: c.cargo || '' })),
      obras: (obrR.data || []).map(o => ({ id: o.id, label: o.cliente, sub: o.endereco || '' })),
      clientes: (cliR.data || []).map(c => ({ id: c.id, label: c.nome, sub: c.telefone || '' })),
      leads: (leaR.data || []).map(l => ({ id: l.id, label: l.nome, sub: l.servico || '' })),
      boletos: (bolR.data || []).map(b => ({ id: b.id, label: b.descricao + (b.fornecedor ? ' · ' + b.fornecedor : ''), sub: fmt(b.valor) + (b.vencimento ? ' · vence ' + brDate(b.vencimento) : '') + (b.pago ? ' · pago' : '') })),
      lancamentos: (ldR.data || []).map(l => ({ id: l.id, label: l.descricao || l.categoria_custom || 'Lançamento', sub: fmt(l.valor) + (l.data ? ' · ' + brDate(l.data) : ''), data: l.data ? String(l.data).slice(0, 10) : '' })),
    };
  },
  // valida se um colaborador pode ser alocado numa obra (mesma empresa)
  async validarAlocacao(colaboradorIds, obraId) {
    if (!USING_SUPABASE) return { ok: true };
    const { data: obra, error: oErr } = await sb('obras_financeiro').select('*').eq('id', obraId).single();
    if (oErr || !obra) return { ok: false, erro: 'obra não encontrada' };
    const { data: cs } = await sb('colaboradores').select('id,nome,empresa').in('id', colaboradorIds);
    for (const c of (cs || [])) {
      if (c.empresa && obra.empresa_responsavel && c.empresa !== obra.empresa_responsavel) {
        return { ok: false, erro: `Colaborador ${c.nome} (${c.empresa}) não pode ser alocado nesta obra (${obra.empresa_responsavel}).` };
      }
    }
    // bloqueio por NR de segurança vencida (NR35 trabalho em altura, NR12 máquinas)
    const { data: nrs } = await sb('documentos_sst').select('colaborador_id,tipo_documento,data_vencimento')
      .in('colaborador_id', colaboradorIds).in('tipo_documento', ['NR35', 'NR12']);
    const nomeDe = Object.fromEntries((cs || []).map(c => [c.id, c.nome]));
    for (const d of (nrs || [])) {
      if (sstStatus(d.data_vencimento).status === 'VENCIDO') {
        return { ok: false, erro: `Alocação bloqueada: ${nomeDe[d.colaborador_id] || 'colaborador'} está com ${d.tipo_documento} VENCIDA. Regularize a documentação de segurança.` };
      }
    }
    return { ok: true };
  },

  // ---- ORÇAMENTOS & MEDIÇÕES ----
  async listOrcamentos() {
    if (USING_SUPABASE) {
      const { data, error } = await sb('orcamentos').select('*').order('numero_orcamento', { ascending: false });
      if (error) throw error;
      return data;
    }
    return [...mock.orcamentos].sort((a, b) => b.numero_orcamento - a.numero_orcamento);
  },
  async getOrcamento(id) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('orcamentos').select('*').eq('id', id).single();
      if (error) throw error;
      return data;
    }
    return mock.orcamentos.find(o => o.id === id) || null;
  },
  async createOrcamento(o) {
    if (USING_SUPABASE) { return insertSafe('orcamentos', o); }   // tolerante: ignora observacoes_medicao se a coluna não existir
    const novo = {
      id: uid(), numero_orcamento: ++mock._orcSeq,
      data_orcamento: o.data_orcamento || new Date().toISOString().slice(0, 10),
      status: 'PENDENTE_MEDICAO', itens: [], valor_total: 0,
      criado_em: new Date().toISOString(), ...o,
    };
    mock.orcamentos.push(novo);
    return novo;
  },
  async updateOrcamento(id, patch) {
    if (USING_SUPABASE) { return updateSafeById('orcamentos', id, patch); }
    const o = mock.orcamentos.find(x => x.id === id);
    if (!o) return null;
    Object.assign(o, patch);
    return o;
  },
  async deleteOrcamento(id) {
    if (USING_SUPABASE) { const { error } = await sb('orcamentos').delete().eq('id', id); if (error) throw error; return { ok: true }; }
    mock.orcamentos = (mock.orcamentos || []).filter(o => o.id !== id); return { ok: true };
  },

  // ---- NOTAS FISCAIS (arquivo PDF: empresa > tipo > ano) ----
  async listNotas({ empresa, tipo, ano } = {}) {
    if (USING_SUPABASE) {
      let q = sb('notas_fiscais').select('*').order('criado_em', { ascending: false });
      if (empresa) q = q.eq('empresa', empresa);
      if (tipo) q = q.eq('tipo', tipo);
      if (ano) q = q.eq('ano', Number(ano));
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    return mock.notasFiscais
      .filter(n => (!empresa || n.empresa === empresa) && (!tipo || n.tipo === tipo) && (!ano || n.ano === Number(ano)))
      .sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || ''));
  },
  async createNota(n) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('notas_fiscais').insert(n).select().single();
      if (error) throw error;
      return data;
    }
    const novo = { id: uid(), criado_em: new Date().toISOString(), ...n };
    mock.notasFiscais.push(novo);
    return novo;
  },
  async deleteNota(id) {
    if (USING_SUPABASE) {
      const { error } = await sb('notas_fiscais').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    }
    mock.notasFiscais = mock.notasFiscais.filter(n => n.id !== id);
    return { ok: true };
  },

  // ---- DOCUMENTOS EMPRESARIAIS (empresa RB/ECO > pasta > PDFs) ----
  async listDocsEmpresa({ empresa, pasta } = {}) {
    if (USING_SUPABASE) {
      let q = sb('documentos_empresa').select('*').order('criado_em', { ascending: false });
      if (empresa) q = q.eq('empresa', empresa);
      if (pasta) q = q.eq('pasta', pasta);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    return mock.docsEmpresa
      .filter(d => (!empresa || d.empresa === empresa) && (!pasta || d.pasta === pasta))
      .sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || ''));
  },
  async createDocEmpresa(d) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('documentos_empresa').insert(d).select().single();
      if (error) throw error;
      return data;
    }
    const novo = { id: uid(), criado_em: new Date().toISOString(), ...d };
    mock.docsEmpresa.push(novo);
    return novo;
  },
  async deleteDocEmpresa(id) {
    if (USING_SUPABASE) {
      const { error } = await sb('documentos_empresa').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    }
    mock.docsEmpresa = mock.docsEmpresa.filter(d => d.id !== id);
    return { ok: true };
  },

  // ---- LEADS (comercial) ----
  async listLeads({ origem, status } = {}) {
    if (USING_SUPABASE) {
      let q = sb('leads').select('*').order('criado_em', { ascending: false });
      if (origem) q = q.eq('origem', origem);
      if (status) q = q.eq('status', status);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    return mock.leads
      .filter(l => (!origem || l.origem === origem) && (!status || l.status === status))
      .sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || ''));
  },
  // Lead vindo de integração (Meta). externo_id é único: o mesmo lead chegando 2x não duplica.
  async importarLead(l) {
    if (!USING_SUPABASE) return { criado: false, motivo: 'sem banco' };
    const { data, error } = await sb('leads').insert(l).select('id,nome,origem').single();
    if (error) { if (error.code === '23505') return { criado: false, motivo: 'duplicado' }; throw error; }
    return { criado: true, lead: data };
  },
  async createLead(l) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('leads').insert(l).select().single();
      if (error) throw error;
      return data;
    }
    const novo = { id: uid(), status: 'MARCAR_VISITA', situacao_pagamento: 'PENDENTE', criado_em: new Date().toISOString(), ...l };
    mock.leads.push(novo);
    return novo;
  },
  async updateLead(id, patch) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('leads').update(patch).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const l = mock.leads.find(x => x.id === id);
    if (!l) return null;
    Object.assign(l, patch);
    return l;
  },
  async deleteLead(id) {
    if (USING_SUPABASE) {
      const { error } = await sb('leads').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    }
    mock.leads = mock.leads.filter(l => l.id !== id);
    return { ok: true };
  },

  // ---- CLIENTES ----
  async listClientes({ q } = {}) {
    let lista;
    if (USING_SUPABASE) {
      const { data, error } = await sb('clientes').select('*').order('criado_em', { ascending: false });
      if (error) throw error;
      lista = data || [];
    } else {
      lista = [...mock.clientes].sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || ''));
    }
    if (q) { const s = q.toLowerCase(); lista = lista.filter(c => (c.nome || '').toLowerCase().includes(s) || (c.telefone || '').includes(s)); }
    return lista;
  },
  async createCliente(c) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('clientes').insert(c).select().single();
      if (error) throw error;
      return data;
    }
    const novo = { id: uid(), criado_em: new Date().toISOString(), ...c };
    mock.clientes.push(novo);
    return novo;
  },
  async updateCliente(id, patch) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('clientes').update(patch).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const c = mock.clientes.find(x => x.id === id);
    if (!c) return null;
    Object.assign(c, patch);
    return c;
  },
  async deleteCliente(id) {
    if (USING_SUPABASE) {
      const { error } = await sb('clientes').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    }
    mock.clientes = mock.clientes.filter(c => c.id !== id);
    return { ok: true };
  },

  // ---- GEFIP (Ano > Mês > Obra > PDFs; pastas dinâmicas) ----
  // Pasta: obra=null representa uma pasta de MÊS; obra preenchida = pasta de OBRA dentro do mês.
  async listGefipPastas({ ano, mes } = {}) {
    if (USING_SUPABASE) {
      let q = sb('gefip_pastas').select('*').order('mes').order('obra');
      if (ano) q = q.eq('ano', Number(ano));
      if (mes === null) q = q.is('obra', null);
      if (mes) q = q.eq('mes', mes);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    return mock.gefipPastas.filter(p =>
      (!ano || p.ano === Number(ano)) &&
      (mes === undefined ? true : (mes === null ? !p.obra : p.mes === mes)));
  },
  async createGefipPasta(p) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('gefip_pastas').insert(p).select().single();
      if (error) throw error;
      return data;
    }
    const novo = { id: uid(), criado_em: new Date().toISOString(), obra: null, ...p };
    mock.gefipPastas.push(novo);
    return novo;
  },
  async deleteGefipPasta(id) {
    if (USING_SUPABASE) {
      const { error } = await sb('gefip_pastas').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    }
    mock.gefipPastas = mock.gefipPastas.filter(p => p.id !== id);
    return { ok: true };
  },
  async listGefipDocs({ ano, mes, obra, geral } = {}) {
    if (USING_SUPABASE) {
      let q = sb('gefip_docs').select('*').order('criado_em', { ascending: false });
      if (ano) q = q.eq('ano', Number(ano));
      if (mes) q = q.eq('mes', mes);
      if (geral) q = q.is('obra', null);       // docs gerais do mês (sem obra)
      else if (obra) q = q.eq('obra', obra);
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    return mock.gefipDocs
      .filter(d => (!ano || d.ano === Number(ano)) && (!mes || d.mes === mes) && (geral ? !d.obra : (!obra || d.obra === obra)))
      .sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || ''));
  },
  async getGefipDoc(id) {
    if (USING_SUPABASE) {
      const { data } = await sb('gefip_docs').select('*').eq('id', id).maybeSingle();
      return data || null;
    }
    return mock.gefipDocs.find(d => d.id === id) || null;
  },
  async createGefipDoc(d) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('gefip_docs').insert(d).select().single();
      if (error) throw error;
      return data;
    }
    const novo = { id: uid(), criado_em: new Date().toISOString(), ...d };
    mock.gefipDocs.push(novo);
    return novo;
  },
  async deleteGefipDoc(id) {
    if (USING_SUPABASE) {
      const { error } = await sb('gefip_docs').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    }
    mock.gefipDocs = mock.gefipDocs.filter(d => d.id !== id);
    return { ok: true };
  },

  // ---- BOLETOS ----
  async listBoletos({ status, mes } = {}) {
    if (USING_SUPABASE) {
      let q = sb('boletos').select('*').order('vencimento');
      if (status === 'PENDENTE') q = q.eq('pago', false);
      if (status === 'PAGO') q = q.eq('pago', true);
      if (mes) {
        const [y, m] = mes.split('-').map(Number);
        const prox = m >= 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;   // 1º dia do mês seguinte (evita data inválida tipo -31)
        q = q.gte('vencimento', mes + '-01').lt('vencimento', prox + '-01');
      }
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    }
    return mock.boletos
      .filter(b => (!status || (status === 'PENDENTE' ? !b.pago : b.pago)) && (!mes || (b.vencimento || '').startsWith(mes)))
      .sort((a, b) => (a.vencimento || '').localeCompare(b.vencimento || ''));
  },
  async createBoleto(b) {
    if (USING_SUPABASE) { return insertSafe('boletos', b); }
    const novo = { id: uid(), pago: false, criado_em: new Date().toISOString(), ...b };
    mock.boletos.push(novo);
    return novo;
  },
  async updateBoleto(id, patch) {
    if (USING_SUPABASE) {
      return updateSafeById('boletos', id, patch);   // tolerante: ignora coluna ausente (ex.: empresa antes da migration)
    }
    const b = mock.boletos.find(x => x.id === id);
    if (!b) return null;
    Object.assign(b, patch);
    return b;
  },
  async deleteBoleto(id) {
    if (USING_SUPABASE) {
      const { error } = await sb('boletos').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    }
    mock.boletos = mock.boletos.filter(b => b.id !== id);
    return { ok: true };
  },
  // ---- PAGAMENTOS FIXOS MENSAIS ----
  async listFixos() {
    if (!USING_SUPABASE) return [];
    const { data } = await sb('pagamentos_fixos').select('*').order('descricao');
    return data || [];
  },
  async createFixo(f) {
    if (!USING_SUPABASE) return { id: uid(), ...f };
    return insertSafe('pagamentos_fixos', f);
  },
  // Leva a edição do fixo para os boletos dele ainda NÃO pagos, da competência `compMin` em diante (pagos ficam como estão)
  async aplicarFixoNosPendentes(fixoId, compMin, excetoBoletoId = null) {
    if (!USING_SUPABASE) return { atualizados: 0 };
    const { data: f, error } = await sb('pagamentos_fixos').select('*').eq('id', fixoId).single();
    if (error) throw error;
    const { data: bs, error: e2 } = await sb('boletos').select('id,competencia').eq('fixo_id', fixoId).eq('pago', false).gte('competencia', compMin);
    if (e2) throw e2;
    const alvo = (bs || []).filter(b => b.id !== excetoBoletoId);   // o boleto editado à mão mantém o que foi digitado (ex.: vencimento)
    for (const b of alvo) {
      const [y, m] = String(b.competencia).split('-').map(Number);
      const dia = Math.min(Math.max(1, f.dia_vencimento || 5), new Date(y, m, 0).getDate());
      await updateSafeById('boletos', b.id, {
        descricao: f.descricao, fornecedor: f.fornecedor || null, valor: f.valor,
        categoria: f.categoria || 'OUTRO', categoria_custom: f.categoria_custom || null,
        forma_pagamento: f.forma_pagamento || null, vencimento: b.competencia + '-' + String(dia).padStart(2, '0'),
      });
    }
    return { atualizados: alvo.length };
  },
  async updateFixo(id, patch) {
    if (!USING_SUPABASE) return { id, ...patch };
    return updateSafeById('pagamentos_fixos', id, patch);   // tolerante: ignora forma_pagamento antes da migration
  },
  async deleteFixo(id) {
    if (USING_SUPABASE) {
      // remove os boletos PENDENTES gerados por este fixo (senão viram órfãos que duplicam o gasto).
      // Os já PAGOS ficam — são histórico do dinheiro que saiu do caixa.
      await sb('boletos').delete().eq('fixo_id', id).eq('pago', false);
      const { error } = await sb('pagamentos_fixos').delete().eq('id', id); if (error) throw error;
    }
    return { ok: true };
  },
  // Materializa os fixos ativos como boletos da competência (YYYY-MM), sem duplicar.
  async gerarFixosDoMes(competencia) {
    if (!USING_SUPABASE) return { gerados: 0 };
    const { data: fixos } = await sb('pagamentos_fixos').select('*').eq('ativo', true);
    if (!fixos || !fixos.length) return { gerados: 0 };
    const { data: ja } = await sb('boletos').select('fixo_id').eq('competencia', competencia).not('fixo_id', 'is', null);
    const feitos = new Set((ja || []).map(b => b.fixo_id));
    const [y, m] = competencia.split('-').map(Number);
    const ultimoDia = new Date(y, m, 0).getDate();   // último dia do mês da competência
    const novos = [];
    for (const f of fixos) {
      if (feitos.has(f.id)) continue;
      const dia = Math.min(Math.max(1, f.dia_vencimento || 5), ultimoDia);
      novos.push({
        descricao: f.descricao, fornecedor: f.fornecedor || null, valor: f.valor,
        categoria: f.categoria || 'OUTRO', categoria_custom: f.categoria_custom || null,
        forma_pagamento: f.forma_pagamento || null,
        vencimento: competencia + '-' + String(dia).padStart(2, '0'),
        pago: false, fixo_id: f.id, competencia,
      });
    }
    // insertSafe por linha: tolera a coluna forma_pagamento ainda não existir (degrada até a migration)
    for (const n of novos) await insertSafe('boletos', n);
    return { gerados: novos.length };
  },
  // Transforma um boleto já lançado em pagamento fixo mensal (sem relançar o mês atual).
  async fixarBoleto(boletoId) {
    if (!USING_SUPABASE) return { ja: false };
    const { data: b } = await sb('boletos').select('*').eq('id', boletoId).maybeSingle();
    if (!b) { const e = new Error('boleto não encontrado'); e.status = 404; throw e; }
    if (b.fixo_id) return { ja: true, fixo_id: b.fixo_id };
    const dia = Math.min(Math.max(1, Number((b.vencimento || '').slice(8, 10)) || 5), 31);
    const fixo = await this.createFixo({
      descricao: b.descricao, fornecedor: b.fornecedor || null,
      categoria: b.categoria || 'OUTRO', categoria_custom: b.categoria_custom || null,
      forma_pagamento: b.forma_pagamento || null,
      valor: b.valor, dia_vencimento: dia, ativo: true,
    });
    // vincula este boleto ao fixo e marca a competência para não duplicar no mês atual
    const comp = (b.vencimento || '').slice(0, 7);
    await sb('boletos').update({ fixo_id: fixo.id, competencia: comp || null }).eq('id', boletoId);
    return { ja: false, fixo };
  },

  // ---- LANÇAMENTOS DIÁRIOS (gastos do dia: pix, vale, dinheiro…) ----
  async listLancDiarios({ data } = {}) {
    if (USING_SUPABASE) {
      let q = sb('lancamentos_diarios').select('*').order('criado_em', { ascending: false });
      if (data) q = q.eq('data', data);
      const { data: rows, error } = await q;
      if (error) throw error;
      return rows || [];
    }
    return mock.lancDiarios.filter(l => !data || l.data === data);
  },
  async createLancDiario(l) {
    if (USING_SUPABASE) { return insertSafe('lancamentos_diarios', l); }   // tolerante: ignora categoria_custom se a coluna não existir
    const novo = { id: uid(), criado_em: new Date().toISOString(), ...l };
    mock.lancDiarios.push(novo);
    return novo;
  },
  // Vale que abate na folha SEM debitar o caixa (o caixa é o próprio lançamento diário)
  // Mesmo lançamento chegando 2x em poucos segundos (clique duplo / Enter + clique) → devolve o que já existe.
  // Vale com colaborador só é repetido se o vale já gravado for do MESMO colaborador (vales iguais p/ pessoas diferentes são legítimos).
  async lancDiarioRepetido({ data, descricao, valor, categoria, colaborador_id }, segundos = 10) {
    if (!USING_SUPABASE) return null;
    const desde = new Date(Date.now() - segundos * 1000).toISOString();
    const { data: rows, error } = await sb('lancamentos_diarios').select('*')
      .eq('data', data).eq('valor', valor).eq('categoria', categoria).eq('descricao', descricao).gte('criado_em', desde);
    if (error) throw error;
    for (const r of rows || []) {
      if (!colaborador_id) return r;
      const { data: v, error: e2 } = await sb('vales_diaria').select('id').eq('lancamento_diario_id', r.id).eq('colaborador_id', colaborador_id).limit(1);
      if (e2) throw e2;
      if (v && v.length) return r;
    }
    return null;
  },
  async criarValeAbate(v) {
    if (!USING_SUPABASE) return { id: uid(), ...v };
    return insertSafe('vales_diaria', {   // tolerante: ignora lancamento_diario_id antes da migration
      colaborador_id: v.colaborador_id, obra_id: null, tipo: 'ADIANTAMENTO_VALE',
      valor: v.valor, observacao: v.observacao || null, status_pagamento: 'PAGO', abatido_folha: false,
      movimentacao_id: null, lancamento_diario_id: v.lancamento_diario_id || null,
      data_lancamento: v.data_lancamento || new Date().toISOString().slice(0, 10),
    });
  },
  // Ao editar um VALE: atualiza o colaborador/valor do vale ligado (só se ainda não abatido na folha).
  // Se não existir vale ligado (lançamento antigo virou VALE agora), cria.
  async ajustarValeDoLancamento(lancamentoDiarioId, { colaborador_id, valor, data_lancamento, observacao }) {
    if (!USING_SUPABASE || !lancamentoDiarioId || !colaborador_id) return;
    let ex;
    try { ({ data: ex } = await sb('vales_diaria').select('id,abatido_folha').eq('lancamento_diario_id', lancamentoDiarioId).maybeSingle()); }
    catch (_) { return; } // coluna lancamento_diario_id ainda não existe (migration não rodada)
    if (!ex || ex.abatido_folha) return; // sem vale ligado, ou já abatido em folha fechada — não mexe
    const campos = { colaborador_id };
    if (valor != null) campos.valor = valor;
    if (data_lancamento) campos.data_lancamento = data_lancamento;
    if (observacao != null) campos.observacao = observacao;
    await sb('vales_diaria').update(campos).eq('id', ex.id);
  },
  async updateLancDiario(id, patch) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('lancamentos_diarios').update(patch).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const l = mock.lancDiarios.find(x => x.id === id);
    if (!l) return null;
    Object.assign(l, patch);
    return l;
  },
  async deleteLancDiario(id) {
    if (USING_SUPABASE) {
      try { await sb('vales_diaria').delete().eq('lancamento_diario_id', id).eq('abatido_folha', false); } catch (_) {}   // remove o vale ligado (se ainda não abatido)
      const { error } = await sb('lancamentos_diarios').delete().eq('id', id);
      if (error) throw error;
      return { ok: true };
    }
    mock.lancDiarios = mock.lancDiarios.filter(l => l.id !== id);
    return { ok: true };
  },
  // ---- CONFIG DO APP (chave/valor jsonb) ----
  // Apontar produção — Fulget: config salva no ⚙ ou o padrão abaixo
  async getFulgetConfig() { return (await this.getConfig('fulget_producao')) || FULGET_CONFIG_PADRAO; },
  async getConfig(chave) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('config_app').select('valor').eq('chave', chave).maybeSingle();
      if (error) throw error;
      return data ? data.valor : null;
    }
    return mock.config[chave] || null;
  },
  async setConfig(chave, valor) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('config_app').upsert({ chave, valor, atualizado_em: new Date().toISOString() }, { onConflict: 'chave' }).select().single();
      if (error) throw error;
      return data.valor;
    }
    mock.config[chave] = valor;
    return valor;
  },

  // ---- CATÁLOGO DE SERVIÇOS (descrição padrão + preço por unidade) ----
  async listServicos() {
    if (USING_SUPABASE) {
      const { data, error } = await sb('servicos_catalogo').select('*').order('nome');
      if (error) throw error;
      return data || [];
    }
    return [...mock.servicosCatalogo].sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  },
  async createServico(s) {
    if (USING_SUPABASE) { return insertSafe('servicos_catalogo', s); }   // tolerante: ignora metragem_minima/valor_fixo se a coluna não existir
    const novo = { id: uid(), criado_em: new Date().toISOString(), ...s };
    mock.servicosCatalogo.push(novo);
    return novo;
  },
  async updateServico(id, patch) {
    if (USING_SUPABASE) { return updateSafeById('servicos_catalogo', id, patch); }
    const s = mock.servicosCatalogo.find(x => x.id === id);
    if (!s) return null; Object.assign(s, patch); return s;
  },
  async deleteServico(id) {
    if (USING_SUPABASE) { const { error } = await sb('servicos_catalogo').delete().eq('id', id); if (error) throw error; return { ok: true }; }
    mock.servicosCatalogo = mock.servicosCatalogo.filter(s => s.id !== id); return { ok: true };
  },

  // ---- CRONOGRAMA DIÁRIO: funções/diárias (editáveis) + alocações do dia ----
  async listFuncoes() {
    if (USING_SUPABASE) {
      const { data, error } = await sb('funcoes_diaria').select('*').order('nome');
      if (error) throw error;
      return data || [];
    }
    return [...mock.funcoesDiaria].sort((a, b) => (a.nome || '').localeCompare(b.nome || ''));
  },
  async createFuncao(f) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('funcoes_diaria').insert(f).select().single();
      if (error) throw error;
      return data;
    }
    const novo = { id: uid(), criado_em: new Date().toISOString(), ...f };
    mock.funcoesDiaria.push(novo);
    return novo;
  },
  async updateFuncao(id, patch) {
    if (USING_SUPABASE) {
      const { data, error } = await sb('funcoes_diaria').update(patch).eq('id', id).select().single();
      if (error) throw error;
      return data;
    }
    const f = mock.funcoesDiaria.find(x => x.id === id);
    if (!f) return null; Object.assign(f, patch); return f;
  },
  async deleteFuncao(id) {
    if (USING_SUPABASE) { const { error } = await sb('funcoes_diaria').delete().eq('id', id); if (error) throw error; return { ok: true }; }
    mock.funcoesDiaria = mock.funcoesDiaria.filter(f => f.id !== id); return { ok: true };
  },
  async listAlocacoes({ data, colaborador_id, desde, ate } = {}) {
    if (USING_SUPABASE) {
      let q = sb('cronograma_alocacoes').select('*');
      if (data) q = q.eq('data', data);
      if (colaborador_id) q = q.eq('colaborador_id', colaborador_id);
      if (desde) q = q.gte('data', desde);
      if (ate) q = q.lte('data', ate);
      const { data: rows, error } = await q.order('data');
      if (error) throw error;
      return rows || [];
    }
    return mock.cronogramaAloc.filter(a =>
      (!data || a.data === data) && (!colaborador_id || a.colaborador_id === colaborador_id) &&
      (!desde || a.data >= desde) && (!ate || a.data <= ate));
  },
  async createAlocacao(a) {
    if (USING_SUPABASE) { return insertSafe('cronograma_alocacoes', a); }   // tolerante: ignora coluna ausente (observacao antes da migration)
    const novo = { id: uid(), criado_em: new Date().toISOString(), ...a };
    mock.cronogramaAloc.push(novo);
    return novo;
  },
  async updateAlocacao(id, patch) {
    if (USING_SUPABASE) { return updateSafeById('cronograma_alocacoes', id, patch); }   // tolerante
    const a = mock.cronogramaAloc.find(x => x.id === id);
    if (!a) return null; Object.assign(a, patch); return a;
  },
  // Gratificação paga na Folha → debita o caixa e registra no Pagamento Diário (e desmarcar remove).
  async setGratificacaoPaga(id, paga) {
    if (!USING_SUPABASE) { const a = mock.cronogramaAloc.find(x => x.id === id); if (a) a.gratificacao_paga = paga; return a || null; }
    const { data: a } = await sb('cronograma_alocacoes').select('*').eq('id', id).single();
    if (!a) return null;
    if (paga) {
      if (a.gratif_lancamento_id) return updateSafeById('cronograma_alocacoes', id, { gratificacao_paga: true });
      const dia = a.data || new Date().toISOString().slice(0, 10);
      const desc = 'Gratificação — ' + (a.colaborador_nome || 'colaborador');
      // dedupe: se já existe o lançamento dessa gratificação nesse dia, só religa (evita duplicar antes/depois da migration)
      const { data: ja } = await sb('lancamentos_diarios').select('id').eq('categoria', 'GRATIFICACAO_SERVENTE').eq('data', dia).ilike('descricao', desc).limit(1);
      if (ja && ja.length) return updateSafeById('cronograma_alocacoes', id, { gratificacao_paga: true, gratif_lancamento_id: ja[0].id });
      const lanc = await this.createLancDiario({
        data: dia, descricao: desc,
        valor: a.valor_diaria || 0, categoria: 'GRATIFICACAO_SERVENTE',
        forma: 'PIX', pago: true, data_pagamento: dia,
      });
      return updateSafeById('cronograma_alocacoes', id, { gratificacao_paga: true, gratif_lancamento_id: lanc.id });
    } else {
      if (a.gratif_lancamento_id) { try { await this.deleteLancDiario(a.gratif_lancamento_id); } catch (_) {} }
      return updateSafeById('cronograma_alocacoes', id, { gratificacao_paga: false, gratif_lancamento_id: null });
    }
  },
  async deleteAlocacao(id) {
    if (USING_SUPABASE) { const { error } = await sb('cronograma_alocacoes').delete().eq('id', id); if (error) throw error; return { ok: true }; }
    mock.cronogramaAloc = mock.cronogramaAloc.filter(a => a.id !== id); return { ok: true };
  },

  // Gastos por categoria num intervalo [desde, ate] (boletos por vencimento + lançamentos por data)
  async gastosPorCategoria(desde, ate) {
    let boletos, lancs;
    if (USING_SUPABASE) {
      const [b, l] = await Promise.all([
        todasPaginas(() => sb('boletos').select('categoria,categoria_custom,valor').eq('pago', true).or(boletoPagoNoPeriodo(desde, ate)).order('id')),
        todasPaginas(() => sb('lancamentos_diarios').select('categoria,categoria_custom,valor').eq('pago', true).gte('data', desde).lte('data', ate).order('id')),
      ]);
      boletos = b; lancs = l;
    } else {
      const noPer = (x, d) => x.pago && x[d] >= desde && x[d] <= ate;
      boletos = mock.boletos.filter(x => x.pago && (x.data_pagamento || x.vencimento) >= desde && (x.data_pagamento || x.vencimento) <= ate);
      lancs = mock.lancDiarios.filter(x => noPer(x, 'data'));
    }
    const acc = {}; const outroSub = {};
    for (const x of [...boletos, ...lancs]) {
      const c = x.categoria || 'OUTRO';
      acc[c] = (acc[c] || 0) + (x.valor || 0);
      if (c === 'OUTRO') { const k = ((x.categoria_custom || '').trim()) || 'Sem descrição'; outroSub[k] = (outroSub[k] || 0) + (x.valor || 0); }
    }
    const categorias = Object.entries(acc).map(([categoria, total]) => {
      const o = { categoria, total };
      if (categoria === 'OUTRO') o.subcategorias = Object.entries(outroSub).map(([nome, t]) => ({ nome, total: t })).sort((a, b) => b.total - a.total);
      return o;
    }).sort((a, b) => b.total - a.total);
    const total_geral = categorias.reduce((s, c) => s + c.total, 0);
    return { desde, ate, total_geral, categorias };
  },
  // Itens individuais de uma categoria no período (boletos + lançamentos diários) — para ver/imprimir tudo de uma categoria
  // busca (opcional): em vez da categoria, traz de TODAS as categorias o que tem o texto na descrição/fornecedor
  async gastosDetalhe(desde, ate, categoria, busca = '') {
    let boletos, lancs;
    const termo = String(busca || '').replace(/[,%()]/g, ' ').trim();   // sanitiza p/ o filtro .or
    if (USING_SUPABASE) {
      const txt = campos => campos.map(c => `${c}.ilike.%${termo}%`).join(',');
      // boleto já usa .or() p/ o período: período E texto vão num .or() só (dois .or() não combinam)
      const bolQ = () => { const q = sb('boletos').select('descricao,fornecedor,categoria,categoria_custom,valor,vencimento,data_pagamento,pago').eq('pago', true);
        return (termo ? q.or(`and(or(${boletoPagoNoPeriodo(desde, ate)}),or(${txt(['descricao', 'fornecedor'])}))`) : q.eq('categoria', categoria).or(boletoPagoNoPeriodo(desde, ate))).order('id'); };
      const ldQ = () => { const q = sb('lancamentos_diarios').select('descricao,categoria,categoria_custom,valor,data,pago').eq('pago', true).gte('data', desde).lte('data', ate);
        return (termo ? q.or(txt(['descricao', 'categoria_custom'])) : q.eq('categoria', categoria)).order('id'); };
      const [b, l] = await Promise.all([todasPaginas(bolQ), todasPaginas(ldQ)]);
      boletos = b; lancs = l;
    } else {
      const noPer = (x, d) => x.pago && x[d] >= desde && x[d] <= ate;
      const bate = (x, campos) => termo ? campos.some(c => String(x[c] || '').toLowerCase().includes(termo.toLowerCase())) : (x.categoria || 'OUTRO') === categoria;
      boletos = mock.boletos.filter(x => bate(x, ['descricao', 'fornecedor']) && x.pago && (x.data_pagamento || x.vencimento) >= desde && (x.data_pagamento || x.vencimento) <= ate);
      lancs = mock.lancDiarios.filter(x => bate(x, ['descricao', 'categoria_custom']) && noPer(x, 'data'));
    }
    const itens = [
      ...boletos.map(x => ({ data: x.data_pagamento || x.vencimento, descricao: x.descricao || '', detalhe: x.fornecedor || x.categoria_custom || '', valor: x.valor || 0, origem: 'Boleto', categoria_custom: x.categoria_custom || null, pago: !!x.pago })),
      ...lancs.map(x => ({ data: x.data, descricao: x.descricao || '', detalhe: x.categoria_custom || '', valor: x.valor || 0, origem: 'Pagamento diário', categoria_custom: x.categoria_custom || null, pago: !!x.pago })),
    ].sort((a, b) => (a.data || '').localeCompare(b.data || ''));
    const total = itens.reduce((s, i) => s + (i.valor || 0), 0);
    return { categoria, desde, ate, total, itens };
  },
  // Busca de lançamento/boleto por texto em TODAS as datas (barra do Pagamento Diário).
  // `cats` = códigos de categoria que o front resolveu a partir do texto (ex.: "locação" → LOCACAO_MAQUINA).
  async buscarPagamentos(q, cats = []) {
    if (!USING_SUPABASE) return [];
    const t = (q || '').trim();
    if (t.length < 2) return [];
    const s = t.replace(/[,%()]/g, ' ').trim();
    if (!s) return [];
    const like = `%${s}%`;
    const catList = (cats || []).filter(Boolean);
    const catFilter = catList.length ? `,categoria.in.(${catList.join(',')})` : '';
    const [boR, ldR] = await Promise.all([
      sb('boletos').select('*').or(`descricao.ilike.${like},fornecedor.ilike.${like},categoria_custom.ilike.${like}${catFilter}`).order('vencimento', { ascending: false }).limit(80),
      sb('lancamentos_diarios').select('*').or(`descricao.ilike.${like},categoria_custom.ilike.${like}${catFilter}`).order('data', { ascending: false }).limit(80),
    ]);
    const itens = [
      ...(boR.data || []).map(b => ({ ...b, origem: 'BOLETO', data: b.pago ? (b.data_pagamento || b.vencimento) : b.vencimento, atrasado: (b.vencimento < new Date().toISOString().slice(0, 10) && !b.pago) })),
      ...(ldR.data || []).map(l => ({ ...l, origem: 'LANCAMENTO', data: l.pago ? (l.data_pagamento || l.data) : l.data })),
    ];
    return itens.sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
  },
  // Pagamento diário de uma data = boletos vencendo nesse dia + lançamentos manuais do dia
  async pagamentoDiario(data) {
    const [boletos, lancs, contas] = await Promise.all([
      // PAGO → aparece no dia do PAGAMENTO (data_pagamento; legado sem data cai no vencimento).
      // PENDENTE → aparece no vencimento e ATRASADO arrasta pro dia atual até ser quitado.
      USING_SUPABASE
        ? sb('boletos').select('*').or(`and(pago.eq.true,data_pagamento.eq.${data}),and(pago.eq.true,data_pagamento.is.null,vencimento.eq.${data}),and(pago.eq.false,vencimento.lte.${data})`).then(r => r.data || [])
        : Promise.resolve(mock.boletos.filter(b => b.pago ? (b.data_pagamento ? b.data_pagamento === data : b.vencimento === data) : b.vencimento <= data)),
      this.listLancDiarios({ data }),
      USING_SUPABASE ? sb('contas_bancarias').select('saldo_atual,sicoob_ref').then(r => r.data || []) : Promise.resolve([]),
    ]);
    // colaborador do VALE (fica em vales_diaria, ligado ao lançamento) — pra aparecer na edição
    let valeColab = {};
    if (USING_SUPABASE) {
      const ids = (lancs || []).map(l => l.id).filter(Boolean);
      // tolerante: se a coluna lancamento_diario_id ainda não existe (migration não rodada), só ignora
      if (ids.length) { try { const { data: vd } = await sb('vales_diaria').select('lancamento_diario_id,colaborador_id').in('lancamento_diario_id', ids); (vd || []).forEach(v => { if (v.lancamento_diario_id) valeColab[v.lancamento_diario_id] = v.colaborador_id; }); } catch (_) {} }
    }
    const itens = [
      ...boletos.map(b => ({ ...b, origem: 'BOLETO', atrasado: (b.vencimento < data && !b.pago) })),
      ...lancs.map(l => ({ ...l, origem: 'LANCAMENTO', colaborador_id: valeColab[l.id] || null })),
    ];
    const total = itens.reduce((s, i) => s + (i.valor || 0), 0);
    const pago = itens.filter(i => i.pago).reduce((s, i) => s + (i.valor || 0), 0);
    // contas cadastradas (fora as espelho do Sicoob, que têm saldo 0). O saldo REAL do Sicoob é somado no endpoint (ao vivo).
    const saldo_caixa = (contas || []).filter(c => !c.sicoob_ref).reduce((s, c) => s + (c.saldo_atual || 0), 0);
    const saldo_final = saldo_caixa - pago;                                           // após o que já saiu hoje
    return { data, itens, resumo: { total, pago, pendente: total - pago, saldo_caixa, saldo_final } };
  },
  // Acha um cliente pelo nome (case-insensitive) ou cria a partir dos dados do lead
  async acharOuCriarCliente({ nome, telefone, endereco, origem, responsavel, observacao }) {
    const nomeTrim = (nome || '').trim();
    if (!nomeTrim) return null;
    if (USING_SUPABASE) {
      const { data } = await sb('clientes').select('*').ilike('nome', nomeTrim).limit(1);
      if (data && data.length) return data[0];
    } else {
      const achado = mock.clientes.find(c => (c.nome || '').toLowerCase() === nomeTrim.toLowerCase());
      if (achado) return achado;
    }
    return this.createCliente({ nome: nomeTrim, telefone: telefone || null, endereco: endereco || null, origem: origem || null, responsavel: responsavel || null, observacao: observacao || null });
  },
  // Converte um lead "fechado" em Cliente + Obra (uma vez). Retorna {cliente, obra}.
  async converterLead(lead) {
    const cliente = await this.acharOuCriarCliente({
      nome: lead.nome, telefone: lead.telefone, endereco: lead.endereco,
      origem: lead.origem, responsavel: lead.responsavel, observacao: lead.observacao,
    });
    const obra = await this.createObra({
      cliente: lead.nome, cliente_id: cliente ? cliente.id : null,
      endereco: lead.endereco || null, tipo_piso: lead.servico || null,
      data_inicio: lead.data_inicio || null, responsavel: lead.responsavel || null,
      origem_lead_id: lead.id || null, valor_contrato: 0, coluna_kanban: 'aprovado',
    });
    return { cliente, obra };
  },

  // ---- VALE-TRANSPORTE ----
  async listBalancoVT() {
    if (USING_SUPABASE) {
      const { data, error } = await sb('vw_balanco_semanal_vt').select('*').order('funcionario');
      if (error) throw error;
      return data;
    }
    // mock: espelha a lógica da view vw_balanco_semanal_vt
    return mock.colaboradores.map(c => {
      const regs = mock.registroVT.filter(r => r.colaborador_id === c.id);
      const total = regs.length ? regs.reduce((s, r) => s + (r.qtd_viagens ?? 2), 0) : 2;
      const forma = regs.length ? regs[regs.length - 1].forma_pagamento
        : (c.forma_pagamento_padrao || 'CARTEIRINHA');
      const obs = [...new Set(regs.map(r => r.observacao).filter(Boolean))].join(' | ') || null;
      return {
        colaborador_id: c.id, funcionario: c.nome,
        total_viagens: total, valor_passagem: VALOR_PASSAGEM,
        valor_total: +(total * VALOR_PASSAGEM).toFixed(2),
        forma_pagamento: forma, observacoes: obs,
      };
    });
  },
  // VT semanal (edição inline): lista pré-carregada de ativos + resumo dos 5 cards
  async getVTSemana(ano_mes, semana) {
    if (!USING_SUPABASE) return { linhas: [], resumo: {} };
    const [colabsR, { data: semRows }, { data: mesRows }] = await Promise.all([
      sb('colaboradores').select('id,nome,cargo,status_colaborador,carteirinha_vt,observacao_vt,is_diarista').order('nome'),
      sb('vt_semanal').select('*').eq('ano_mes', ano_mes).eq('semana', semana),
      sb('vt_semanal').select('qtd_viagens,valor_passagem').eq('ano_mes', ano_mes),
    ]);
    // se a coluna observacao_vt ainda não existe (migration não rodada), refaz sem ela
    let colabs = colabsR.data;
    if (colabsR.error) { const alt = await sb('colaboradores').select('id,nome,cargo,status_colaborador,carteirinha_vt,is_diarista').order('nome'); colabs = alt.data; }
    // administrativo não recebe vale-transporte (não vai a campo)
    const _isAdmin = cg => /ADMINISTR|ESCRIT|FINANC|GERENT|\bRH\b|SECRET/i.test(String(cg || ''));
    const porColab = Object.fromEntries((semRows || []).map(r => [r.colaborador_id, r]));
    // Férias, INSS e Desligado não aparecem no VT (pedido da Maressa 18/12) — salvo quem já tem viagem lançada NESTA semana (não some do total)
    const FORA_VT = ['FERIAS', 'INSS', 'DESLIGADO'];
    colabs = (colabs || []).filter(c => !_isAdmin(c.cargo) && (!FORA_VT.includes(c.status_colaborador) || (porColab[c.id] && porColab[c.id].qtd_viagens > 0)));
    const linhas = (colabs || []).map(c => {
      const r = porColab[c.id];
      const qtd = r ? r.qtd_viagens : 0;
      const vp = r ? Number(r.valor_passagem) : 4.30;
      return {
        colaborador_id: c.id, nome: c.nome, carteirinha: c.carteirinha_vt || '', is_diarista: !!c.is_diarista,
        qtd_viagens: qtd, valor_passagem: vp, total: +(qtd * vp).toFixed(2),
        forma_pagamento: r ? r.forma_pagamento : 'CARTEIRINHA', observacao: c.observacao_vt || '',
      };
    });
    const soma = (f) => linhas.filter(f).reduce((s, l) => s + l.total, 0);
    const resumo = {
      total_semanal: +soma(() => true).toFixed(2),
      total_carteirinha: +soma(l => l.forma_pagamento === 'CARTEIRINHA').toFixed(2),
      total_conta: +soma(l => l.forma_pagamento === 'CONTA').toFixed(2),
      total_colaboradores: linhas.length,
      balanco_mensal: +(mesRows || []).reduce((s, r) => s + r.qtd_viagens * Number(r.valor_passagem), 0).toFixed(2),
    };
    return { linhas, resumo, ano_mes, semana };
  },
  async upsertVTSemana({ colaborador_id, ano_mes, semana, qtd_viagens, valor_passagem, forma_pagamento, observacao }) {
    if (!USING_SUPABASE) return { ok: true };
    const row = { colaborador_id, ano_mes, semana, atualizado_em: new Date().toISOString() };
    if (qtd_viagens !== undefined) row.qtd_viagens = Math.max(0, parseInt(qtd_viagens, 10) || 0);
    if (valor_passagem !== undefined) row.valor_passagem = Number(valor_passagem) || 4.30;
    if (forma_pagamento !== undefined) row.forma_pagamento = ['CARTEIRINHA', 'CONTA'].includes(forma_pagamento) ? forma_pagamento : 'CARTEIRINHA';
    if (observacao !== undefined) row.observacao = observacao;
    const { data, error } = await sb('vt_semanal').upsert(row, { onConflict: 'colaborador_id,ano_mes,semana' }).select().single();
    if (error) throw error;
    return data;
  },
  // Código da carteirinha de VT (fica no cadastro do colaborador)
  async setCarteirinhaVT(colaborador_id, carteirinha) {
    if (!USING_SUPABASE) return { ok: true };
    const { data, error } = await sb('colaboradores').update({ carteirinha_vt: carteirinha || null }).eq('id', colaborador_id).select('id,carteirinha_vt').single();
    if (error) throw error;
    return data;
  },
  // Observação do VT fixada no colaborador (persiste entre semanas; editável/apagável)
  async setObservacaoVT(colaborador_id, observacao) {
    if (!USING_SUPABASE) return { ok: true };
    return updateSafeById('colaboradores', colaborador_id, { observacao_vt: observacao || null });
  },
  async upsertRegistroVT({ colaborador_id, data_registro, qtd_viagens, forma_pagamento, observacao }) {
    const dia = data_registro || new Date().toISOString().slice(0, 10);
    if (USING_SUPABASE) {
      const { data, error } = await sb('registro_diario_vt')
        .upsert({ colaborador_id, data_registro: dia, qtd_viagens, forma_pagamento, observacao },
          { onConflict: 'colaborador_id,data_registro' })
        .select().single();
      if (error) throw error;
      return data;
    }
    const ex = mock.registroVT.find(r => r.colaborador_id === colaborador_id && r.data_registro === dia);
    if (ex) { Object.assign(ex, { qtd_viagens, forma_pagamento, observacao }); return ex; }
    const novo = { id: uid(), colaborador_id, data_registro: dia, qtd_viagens, forma_pagamento, observacao };
    mock.registroVT.push(novo);
    return novo;
  },
  async getColaboradorDetalhe(id) {
    if (USING_SUPABASE) {
      const [{ data: c }, { data: docs }, { data: hist }, { data: folha }, { data: ponto }] = await Promise.all([
        sb('colaboradores').select('*').eq('id', id).single(),
        sb('documentos_dp').select('*').eq('colaborador_id', id),
        sb('historico_funcional').select('*').eq('colaborador_id', id).order('data', { ascending: false }),
        sb('folha_pagamento').select('*').eq('colaborador_id', id).order('mes_referencia', { ascending: false }).limit(1),
        sb('ponto_frequencia').select('presenca,horas_extras').eq('colaborador_id', id),
      ]);
      if (!c) return null;
      const resumoPonto = (ponto || []).reduce((a, p) => ({ dias_trabalhados: a.dias_trabalhados + (p.presenca ? 1 : 0), faltas: a.faltas + (p.presenca ? 0 : 1), horas_extras: a.horas_extras + Number(p.horas_extras || 0) }), { dias_trabalhados: 0, faltas: 0, horas_extras: 0 });
      return { ...c, documentos: docs || [], historico: hist || [], folha: (folha || [])[0] || null, ponto: resumoPonto };
    }
    const c = mock.colaboradores.find(x => x.id === id); if (!c) return null;
    return {
      ...c,
      documentos: mock.documentos.filter(d => d.colaborador_id === id),
      historico: mock.historico.filter(h => h.colaborador_id === id).sort((a, b) => b.data.localeCompare(a.data)),
      folha: mock.folha.find(f => f.colaborador_id === id) || null,
      ponto: mock.ponto[id] || { dias_trabalhados: 0, faltas: 0, horas_extras: 0 },
    };
  },

  // ================= GESTÃO v2 (bancos, DRE, produção) =================
  // Só faz sentido com Supabase; em mock retorna estruturas vazias.
  async _saldoAjustar(contaId, delta) {
    const { data } = await sb('contas_bancarias').select('saldo_atual').eq('id', contaId).single();
    const novo = (data?.saldo_atual || 0) + delta;
    await sb('contas_bancarias').update({ saldo_atual: novo }).eq('id', contaId);
    return novo;
  },
  async listContas() {
    if (!USING_SUPABASE) return [];
    const { data, error } = await sb('contas_bancarias').select('*').order('nome_instituicao');
    if (error) throw error; return data;
  },
  async createConta(c) {
    if (USING_SUPABASE) { const { data, error } = await sb('contas_bancarias').insert(c).select().single(); if (error) throw error; return data; }
    return { id: uid(), ...c };
  },
  async updateConta(id, patch) {
    if (!USING_SUPABASE) return { id, ...patch };
    const { data, error } = await sb('contas_bancarias').update(patch).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },
  async deleteConta(id) {
    if (USING_SUPABASE) { const { error } = await sb('contas_bancarias').delete().eq('id', id); if (error) throw error; }
    return { ok: true };
  },
  async getCaixinha() {
    const { data } = await sb('contas_bancarias').select('*').eq('is_caixinha', true).limit(1).maybeSingle();
    return data || null;
  },
  async criarMovimentacao(m) {
    const { data, error } = await sb('movimentacoes_caixa').insert(m).select().single();
    if (error) throw error;
    if (m.status !== 'PREVISTO') await this._saldoAjustar(m.conta_bancaria_id, m.tipo === 'ENTRADA' ? m.valor : -m.valor);
    return data;
  },
  // Lançamento futuro manual (entrada/saída previstas) — alimenta as previsões e o saldo projetado, sem mexer no saldo real.
  async listPrevistos() {
    if (!USING_SUPABASE) return [];
    const { data, error } = await sb('movimentacoes_caixa')
      .select('*').eq('status', 'PREVISTO').order('data_movimento');
    if (error) throw error;
    return data || [];
  },
  async criarPrevisto(p) {
    if (!USING_SUPABASE) return { id: uid(), status: 'PREVISTO', ...p };
    // insertSafe: se `forma_pagamento` ainda não existir na tabela, salva sem ela (degrada até a migration)
    return insertSafe('movimentacoes_caixa', {
      conta_bancaria_id: null, obra_id: null, colaborador_id: null,
      data_movimento: p.data_movimento, descricao: p.descricao || null,
      categoria: p.categoria || 'PREVISAO_MANUAL', tipo: p.tipo, valor: p.valor,
      forma_pagamento: p.forma || null,
      status: 'PREVISTO', conciliado: false,
    });
  },
  async deletePrevisto(id) {
    if (!USING_SUPABASE) return;
    const { error } = await sb('movimentacoes_caixa').delete().eq('id', id).eq('status', 'PREVISTO');
    if (error) throw error;
  },
  async updatePrevisto(id, p) {
    if (!USING_SUPABASE) return { id, ...p };
    return updateSafeById('movimentacoes_caixa', id, {
      tipo: p.tipo, valor: p.valor, data_movimento: p.data_movimento,
      descricao: p.descricao || null, categoria: p.categoria || 'PREVISAO_MANUAL', forma_pagamento: p.forma || null,
    });
  },
  // Entradas/saídas do mês = tudo que cai no mês, FEITO + PREVISTO (todas as obras).
  // Entradas: medições (recebidas pela data_recebimento; a receber pela data) + movimentações ENTRADA (qualquer status).
  // Saídas: lançamentos diários (pela data) + boletos (pelo vencimento) + movimentações SAIDA (qualquer status).
  async mesRealizado(mesStr, hojeStr) {
    if (!USING_SUPABASE) return { mes: mesStr, entradas: 0, saidas: 0 };
    const [y, m] = mesStr.split('-').map(Number);
    const ini = mesStr + '-01';
    const fim = new Date(y, m, 0).toISOString().slice(0, 10);
    const hoje = (hojeStr && /^\d{4}-\d{2}-\d{2}$/.test(hojeStr)) ? hojeStr : new Date().toISOString().slice(0, 10);
    const noMes = d => d && d >= ini && d <= fim;
    const [medR, ldR, boR, movR, obrR] = await Promise.all([
      sb('medicoes_obra').select('valor,recebido,data_recebimento,data,forma_pagamento,imposto_valor,valor_retido'),
      sb('lancamentos_diarios').select('valor,data').gte('data', ini).lte('data', fim),
      sb('boletos').select('valor,vencimento').gte('vencimento', ini).lte('vencimento', fim),
      sb('movimentacoes_caixa').select('valor,tipo,data_movimento,status').gte('data_movimento', ini).lte('data_movimento', fim),
      // entradas lançadas direto na obra (Novo Lançamento → Entrada) — datadas por created_at
      sb('lancamentos').select('valor,tipo,created_at').eq('tipo', 'entrada').gte('created_at', ini).lte('created_at', fim + 'T23:59:59'),
    ]);
    // no caixa entra o LÍQUIDO da medição (bruto − imposto − retenção técnica), não o bruto
    const liqMed = m => Math.max(0, (m.valor || 0) - (m.imposto_valor || 0) - (m.valor_retido || 0));
    let entradas = 0, saidas = 0;
    // Entrada do mês só conta medição/nota REALIZADA: marcada como recebida OU forma de pagamento PIX.
    (medR.data || []).forEach(x => { const realizado = x.recebido || x.forma_pagamento === 'PIX'; if (!realizado) return; const d = x.recebido ? (x.data_recebimento || x.data) : x.data; if (noMes(d)) entradas += liqMed(x); });
    (ldR.data || []).forEach(x => { saidas += (x.valor || 0); });
    (boR.data || []).forEach(x => { saidas += (x.valor || 0); });
    // movimentação só conta como realizada se status = REALIZADO; PREVISTO (mesmo vencido) não é entrada/saída real
    (movR.data || []).forEach(x => { if (x.status === 'PREVISTO') return; if (x.tipo === 'ENTRADA') entradas += (x.valor || 0); else saidas += (x.valor || 0); });
    (obrR.data || []).forEach(x => { entradas += (x.valor || 0); });
    return { mes: mesStr, entradas, saidas };
  },
  // Relatório detalhado do mês: lista cada ENTRADA e cada SAÍDA (mesma definição do mesRealizado,
  // então os totais batem com os cards "Entradas do mês"/"Saídas do mês"). Para o PDF mensal.
  // Relatório de entradas e saídas de um período [ini, fim] (mês inteiro ou parcial, ex.: quinzena)
  async relatorioPeriodo(ini, fim, hojeStr) {
    if (!USING_SUPABASE) return { desde: ini, ate: fim, entradas: [], saidas: [], total_entradas: 0, total_saidas: 0, saldo: 0 };
    const hoje = (hojeStr && /^\d{4}-\d{2}-\d{2}$/.test(hojeStr)) ? hojeStr : new Date().toISOString().slice(0, 10);
    const noMes = d => d && d >= ini && d <= fim;
    const [medR, ldR, boR, movR, obrEntR, obrasF] = await Promise.all([
      sb('medicoes_obra').select('obra_id,descricao,valor,recebido,data_recebimento,data,forma_pagamento,imposto_valor,valor_retido'),
      todasPaginas(() => sb('lancamentos_diarios').select('descricao,categoria,categoria_custom,valor,data,pago,obra_id').gte('data', ini).lte('data', fim).order('id')).then(data => ({ data })),
      todasPaginas(() => sb('boletos').select('descricao,fornecedor,categoria,categoria_custom,valor,vencimento,data_pagamento,pago,obra_id')
        // pago → no dia do pagamento (sem data → vencimento); pendente → no vencimento ("a pagar")
        .or(`and(pago.eq.true,data_pagamento.gte.${ini},data_pagamento.lte.${fim}),and(pago.eq.true,data_pagamento.is.null,vencimento.gte.${ini},vencimento.lte.${fim}),and(pago.eq.false,vencimento.gte.${ini},vencimento.lte.${fim})`).order('id')).then(data => ({ data })),
      sb('movimentacoes_caixa').select('valor,tipo,data_movimento,status,descricao').gte('data_movimento', ini).lte('data_movimento', fim),
      sb('lancamentos').select('valor,created_at,obra_id,descricao').eq('tipo', 'entrada').gte('created_at', ini).lte('created_at', fim + 'T23:59:59'),
      sb('obras_financeiro').select('id,cliente'),
    ]);
    const obraNome = Object.fromEntries((obrasF.data || []).map(o => [o.id, o.cliente]));
    const liqMed = x => Math.max(0, (x.valor || 0) - (x.imposto_valor || 0) - (x.valor_retido || 0));
    const entradas = [], saidas = [];
    // ENTRADAS (líquido no caixa)
    (medR.data || []).forEach(x => { const realizado = x.recebido || x.forma_pagamento === 'PIX'; if (!realizado) return; const d = x.recebido ? (x.data_recebimento || x.data) : x.data; if (!noMes(d)) return; entradas.push({ obra_id: x.obra_id, data: d, obra: obraNome[x.obra_id] || null, descricao: (obraNome[x.obra_id] || 'Obra') + (x.descricao ? ' · ' + x.descricao : ''), origem: 'Medição/nota', valor: liqMed(x) }); });
    // movimentações: só entra/sai de VERDADE se status = REALIZADO (PREVISTO vencido não aconteceu)
    (movR.data || []).forEach(x => { if (x.tipo !== 'ENTRADA') return; if (x.status === 'PREVISTO') return; entradas.push({ data: x.data_movimento, obra: null, descricao: x.descricao || 'Movimentação', origem: 'Recebimento', valor: x.valor || 0 }); });
    (obrEntR.data || []).forEach(x => entradas.push({ obra_id: x.obra_id, data: (x.created_at || '').slice(0, 10), obra: obraNome[x.obra_id] || null, descricao: obraNome[x.obra_id] || x.descricao || 'Entrada', origem: 'Entrada na obra', valor: x.valor || 0 }));
    // SAÍDAS
    const catLabel = { ALIMENTACAO: 'Almoço', JANTAR: 'Jantar', SUPERMERCADO: 'Supermercado', COMBUSTIVEL: 'Combustível', FRETE: 'Frete', MULTA: 'Multa', VALE_TRANSPORTE: 'Vale-transporte', CONSERTO_MAQUINA: 'Conserto máquinas', LOCACAO_MAQUINA: 'Locação de Maquinário', FERRAMENTAS_MAQUINARIO: 'Ferramentas/Maquinário', MANUTENCAO_CARRO: 'Manutenção carros', FORNECEDOR: 'Fornecedor', FOLHA: 'Folha', FERIAS: 'Férias', DECIMO_TERCEIRO: 'Décimo terceiro', IMPOSTO: 'Imposto', INSUMO: 'Materiais', DIARIA_PEDREIRO: 'Diária - Pedreiros', DIARIA_SERVENTE: 'Diária - Serventes', DIARIA: 'Diária (Pedreiros e Serventes - Sábado)', GRATIFICACAO_SERVENTE: 'Gratificação - Servente', GRATIFICACAO_PEDREIRO: 'Gratificação - Pedreiros', DESPESA_FUNCIONARIO: 'Despesa de Funcionário', DESPESAS_LOJA: 'Despesas - Loja', MIDIA: 'Mídia', EDVARD: 'Edvard', GILSON: 'Gilson', DEBORA: 'Débora', VALE: 'Vale', ENTRADA_OBRA_AVULSA: 'Entrada - Obras avulsas' };
    const catTxt = x => (x.categoria === 'OUTRO' && x.categoria_custom) ? x.categoria_custom : (catLabel[x.categoria] || x.categoria || '');
    (ldR.data || []).forEach(x => saidas.push({ obra_id: x.obra_id || null, cat: x.categoria, data: x.data, descricao: x.descricao || '', categoria: catTxt(x), origem: 'Pagamento diário', valor: x.valor || 0, pago: !!x.pago }));
    (boR.data || []).forEach(x => saidas.push({ obra_id: x.obra_id || null, cat: x.categoria, data: x.pago ? (x.data_pagamento || x.vencimento) : x.vencimento, descricao: x.descricao || '', categoria: catTxt(x), origem: 'Boleto', valor: x.valor || 0, pago: !!x.pago }));
    (movR.data || []).forEach(x => { if (x.tipo !== 'SAIDA') return; if (x.status === 'PREVISTO' && x.data_movimento > hoje) return; saidas.push({ data: x.data_movimento, descricao: x.descricao || 'Movimentação', categoria: '', origem: 'Movimentação', valor: x.valor || 0, pago: x.status !== 'PREVISTO' }); });
    entradas.sort((a, b) => String(a.data || '').localeCompare(String(b.data || '')));
    saidas.sort((a, b) => String(a.data || '').localeCompare(String(b.data || '')));
    const total_entradas = entradas.reduce((s, i) => s + i.valor, 0);
    const total_saidas = saidas.reduce((s, i) => s + i.valor, 0);
    // saiu DE VERDADE (realizado) = só as saídas pagas; o resto do mês é "a pagar"
    const total_saidas_pagas = saidas.reduce((s, i) => s + (i.pago ? i.valor : 0), 0);
    const total_saidas_a_pagar = total_saidas - total_saidas_pagas;
    // entradas agrupadas por obra (quais obras entraram e quanto) — p/ conferir se não falta lançar
    const porObra = {};
    entradas.forEach(e => { const k = e.obra || 'Outras entradas (sem obra)'; porObra[k] = (porObra[k] || 0) + e.valor; });
    const entradas_por_obra = Object.entries(porObra).map(([obra, total]) => ({ obra, total })).sort((a, b) => b.total - a.total);
    // Previsto (forward-looking, não é do mês): a receber das obras + previstos futuros / a pagar (boletos/lançamentos pendentes)
    const [fy, fm] = fim.split('-').map(Number);
    const fimMes = `${fy}-${String(fm).padStart(2, '0')}-${String(new Date(Date.UTC(fy, fm, 0)).getUTCDate()).padStart(2, '0')}`;
    const prev = await this.previstosTotais(hoje, fimMes);
    return { desde: ini, ate: fim, entradas, saidas, entradas_por_obra, total_entradas, total_saidas, total_saidas_pagas, total_saidas_a_pagar, saldo: total_entradas - total_saidas, saldo_realizado: total_entradas - total_saidas_pagas, entrada_prevista: prev.entradas, saida_prevista: prev.saidas, a_pagar_ate_fim_mes: prev.saidas_ate_fim, a_pagar_depois: prev.saidas_depois, fim_mes: fimMes, hoje };
  },
  // Por serviço (categoria da obra): recebido × custo. Custo = o que SAIU do caixa (mesmo "Saiu" do Entradas e Saídas).
  // Direto: saída com obra marcada; categoria GILSON → Raspagem (equipe fora do cronograma).
  // Sem obra (combustível, alimentação, folha…): dividido pelos dias trabalhados no Cronograma no período.
  // Custo de cada obra = MESMO custo do resultado da obra (dreObra no período): diárias/produção, insumos, refeições,
  // vale-transporte e caixa com a obra marcada. Despesas pagas sem obra marcada NÃO entram nas obras: vão numa linha à parte.
  async relatorioServicos(desde, ate, hojeStr) {
    const r = await this.relatorioPeriodo(desde, ate, hojeStr);
    const [obR, alR, apR, lcR] = await Promise.all([
      sb('obras_financeiro').select('id,cliente,categoria_servico'),
      todasPaginas(() => sb('cronograma_alocacoes').select('id,obra_id,data').gte('data', desde).lte('data', ate).order('id')),
      sb('apontamentos_diarios').select('obra_id').gte('data', desde).lte('data', ate),
      sb('lancamentos').select('obra_id').eq('tipo', 'saida').gte('created_at', desde).lte('created_at', ate + 'T23:59:59'),
    ]);
    if (obR.error) throw obR.error;
    const obra = Object.fromEntries((obR.data || []).map(o => [o.id, o]));
    const und = {};
    const U = (k, servico, nome, obra_id = null) => (und[k] ||= { obra_id, nome, servico, recebido: 0, custo_total: 0, datas: new Set() });
    const UO = id => U(id, obra[id].categoria_servico || 'SEM_CATEGORIA', obra[id].cliente || '—', id);
    for (const e of r.entradas) {
      if (obra[e.obra_id]) UO(e.obra_id).recebido += e.valor;
      else if (e.obra_id) U('OBRA_EXCLUIDA', 'SEM_CATEGORIA', 'Obra excluída').recebido += e.valor;
      else U('SEM_OBRA', 'SEM_OBRA', 'Entradas sem obra').recebido += e.valor;
    }
    let despesas_gerais = 0; const gilson_itens = [];   // p/ o PDF listar quais lançamentos são
    for (const x of r.saidas) {
      if (!x.pago || obra[x.obra_id]) continue;   // com obra marcada → já está no custo da obra (dreObra)
      if (x.cat === 'GILSON') { U('GILSON', 'RASPAGEM', 'Pagamentos ao Gilson sem obra marcada').custo_total += x.valor; gilson_itens.push({ data: x.data, descricao: x.descricao, origem: x.origem, valor: x.valor }); }
      else despesas_gerais += x.valor;
    }
    const alocs = alR.filter(a => obra[a.obra_id]);
    for (const a of alocs) UO(a.obra_id).datas.add(a.data);   // dias trabalhados = dias do calendário com equipe
    // obras com algum movimento no período → custo pelo resultado da obra (em lotes p/ não estourar o tempo da função)
    const ids = [...new Set([...r.entradas, ...r.saidas, ...alocs, ...(apR.data || []), ...(lcR.data || [])].map(x => x.obra_id).filter(id => obra[id]))];
    for (let i = 0; i < ids.length; i += 12) {
      const lote = await Promise.all(ids.slice(i, i + 12).map(id => this.dreObra(id, desde, ate)));
      for (const d of lote) if (d) UO(d.obra_id).custo_total += d.custo_direto_insumos + d.custo_direto_mao_obra + (d.custo_direto_refeicoes || 0) + (d.custo_direto_vale || 0);
    }
    const fecha = ({ datas, ...l }) => ({ ...l, dias_corridos: datas.size, resultado: l.recebido - l.custo_total });
    const ord = (a, b) => b.recebido - a.recebido || b.custo_total - a.custo_total;
    const porServ = {};
    for (const u of Object.values(und)) {
      if (!u.recebido && !u.custo_total && !u.datas.size) continue;
      const s = (porServ[u.servico] ||= { servico: u.servico, recebido: 0, custo_total: 0, datas: new Set(), obras: [] });
      s.recebido += u.recebido; s.custo_total += u.custo_total;
      for (const d of u.datas) s.datas.add(d);
      s.obras.push(fecha(u));
    }
    const servicos = Object.values(porServ).map(s => ({ ...fecha(s), obras: s.obras.sort(ord) })).sort(ord);
    return { desde, ate, servicos, despesas_gerais, gilson_itens, total_dias: new Set(alocs.map(a => a.data)).size, total_recebido: r.total_entradas, total_custos: r.total_saidas_pagas };
  },
  // Totais PREVISTOS até o fim (tudo que ainda vai entrar/sair, sem teto de 30 dias — inclui parcelamento futuro).
  // Entradas: medições não recebidas + movimentações PREVISTO ENTRADA.
  // Saídas: boletos não pagos + lançamentos diários não pagos + movimentações PREVISTO SAIDA.
  // fimMes (opcional): separa o que falta pagar até essa data (inclui atrasados) do que vence depois
  async previstosTotais(hojeStr, fimMes = null) {
    if (!USING_SUPABASE) return { entradas: 0, saidas: 0 };
    const hoje = (hojeStr && /^\d{4}-\d{2}-\d{2}$/.test(hojeStr)) ? hojeStr : new Date().toISOString().slice(0, 10);
    const [obrasR, medR, entR, boR, ldR, movR] = await Promise.all([
      sb('obras_financeiro').select('id,valor_contrato,coluna_kanban'),
      sb('medicoes_obra').select('obra_id,valor,recebido'),
      // entradas já lançadas direto na obra (dinheiro que JÁ entrou) — abatem do "a receber"
      sb('lancamentos').select('obra_id,valor,tipo').eq('tipo', 'entrada'),
      sb('boletos').select('valor,pago,vencimento').eq('pago', false),
      sb('lancamentos_diarios').select('valor,pago,data').eq('pago', false),
      sb('movimentacoes_caixa').select('valor,tipo,status,data_movimento').eq('status', 'PREVISTO'),
    ]);
    // por obra: faturado por notas (bruto) e já recebido (medições recebidas + entradas lançadas)
    const fatPorObra = {}, recPorObra = {};
    (medR.data || []).forEach(m => { if (!m.obra_id) return; fatPorObra[m.obra_id] = (fatPorObra[m.obra_id] || 0) + (m.valor || 0); if (m.recebido) recPorObra[m.obra_id] = (recPorObra[m.obra_id] || 0) + (m.valor || 0); });
    (entR.data || []).forEach(e => { if (!e.obra_id) return; recPorObra[e.obra_id] = (recPorObra[e.obra_id] || 0) + (e.valor || 0); });
    let entradas = 0, saidas = 0;
    // ENTRADAS PREVISTAS = a receber das obras ativas: contrato (ou faturado por notas) − tudo que já entrou.
    // Desconta automaticamente conforme lançam entradas/recebimentos na obra (pedido da Maressa).
    (obrasR.data || []).forEach(o => {
      if (o.coluna_kanban === 'liquidado') return;
      const base = (o.valor_contrato && o.valor_contrato > 0) ? o.valor_contrato : (fatPorObra[o.id] || 0);
      entradas += Math.max(0, base - (recPorObra[o.id] || 0));
    });
    // + entradas previstas manuais FUTURAS (data > hoje)
    let saidas_ate_fim = 0;
    const ateFim = d => fimMes && (!d || d <= fimMes);   // sem data conta como "agora"
    (movR.data || []).forEach(x => { if (x.tipo === 'ENTRADA') { if (x.data_movimento && x.data_movimento > hoje) entradas += (x.valor || 0); } else { saidas += (x.valor || 0); if (ateFim(x.data_movimento)) saidas_ate_fim += (x.valor || 0); } });
    (boR.data || []).forEach(x => { saidas += (x.valor || 0); if (ateFim(x.vencimento)) saidas_ate_fim += (x.valor || 0); });
    (ldR.data || []).forEach(x => { saidas += (x.valor || 0); if (ateFim(x.data)) saidas_ate_fim += (x.valor || 0); });
    return { entradas, saidas, saidas_ate_fim, saidas_depois: saidas - saidas_ate_fim };
  },
  // Importa o extrato do Sicoob para o Cofre: cria/acha a conta espelho (sicoob_ref), insere só lançamentos novos
  // (dedupe por sicoob_tx_id) e ajusta o saldo da conta para o saldo real do banco. Idempotente.
  async importarExtratoSicoob(ref, extrato, meta = {}) {
    if (!USING_SUPABASE) return { importados: 0, ignorados: 0, saldo: 0 };
    let { data: c } = await sb('contas_bancarias').select('*').eq('sicoob_ref', ref).limit(1).maybeSingle();
    if (!c) {
      c = await insertSafe('contas_bancarias', {
        nome_instituicao: meta.nome || ('Sicoob — ' + ref), tipo_conta: ref === 'cofre' ? 'POUPANCA_RESERVA' : 'CORRENTE',
        agencia: meta.agencia || null, conta: meta.conta || null, saldo_atual: 0, sicoob_ref: ref,
      });
    }
    const tx = (extrato && extrato.transacoes) || [];
    const ids = tx.map(t => t.transactionId).filter(Boolean);
    const existentes = new Set();
    for (let i = 0; i < ids.length; i += 200) {
      const { data } = await sb('movimentacoes_caixa').select('sicoob_tx_id').in('sicoob_tx_id', ids.slice(i, i + 200));
      (data || []).forEach(r => existentes.add(r.sicoob_tx_id));
    }
    const porCategoria = {};
    const novos = tx.filter(t => !(t.transactionId && existentes.has(t.transactionId))).map(t => {
      const cred = String(t.tipo || '').toUpperCase() === 'CREDITO';
      const categoria = categorizarMov([t.descricao, t.descInfComplementar].filter(Boolean).join(' '), cred);
      porCategoria[categoria] = (porCategoria[categoria] || 0) + 1;
      return {
        conta_bancaria_id: c.id,
        data_movimento: String(t.dataLote || t.data || '').slice(0, 10) || new Date().toISOString().slice(0, 10),
        descricao: [t.descricao, t.descInfComplementar].filter(Boolean).join(' — ').slice(0, 240) || 'Lançamento Sicoob',
        categoria, tipo: cred ? 'ENTRADA' : 'SAIDA',
        valor: Math.abs(Math.round((Number(t.valor) || 0) * 100)),
        status: 'REALIZADO', conciliado: true, sicoob_tx_id: t.transactionId || null,
      };
    });
    let importados = 0;
    for (let i = 0; i < novos.length; i += 100) {
      const { data, error } = await sb('movimentacoes_caixa').insert(novos.slice(i, i + 100)).select('id');
      if (error) throw error;
      importados += (data || []).length;
    }
    const saldoCent = Math.round((Number(extrato && extrato.saldoAtual) || 0) * 100);
    await sb('contas_bancarias').update({ saldo_atual: saldoCent }).eq('id', c.id);
    return { importados, ignorados: tx.length - importados, saldo: saldoCent, conta_id: c.id, conta_nome: c.nome_instituicao, por_categoria: porCategoria };
  },
  // Proposta aprovada → entrada PREVISTA no fluxo de caixa (recebível), uma única vez por orçamento
  async lancarRecebivelProposta(orc, hojeStr) {
    if (!USING_SUPABASE) return null;
    const valor = Math.round((Number(orc.valor_total) || 0) * 100); // valor_total do orçamento é em reais
    if (valor <= 0) return null;
    // evita duplicar: já existe recebível deste orçamento?
    const { data: existe } = await sb('movimentacoes_caixa').select('id')
      .eq('categoria', 'RECEBIVEL_PROPOSTA').ilike('descricao', `%Nº ${orc.numero_orcamento} %`).limit(1);
    if (existe && existe.length) return null;
    const { data: contas } = await sb('contas_bancarias').select('id').limit(1);
    const conta_id = contas && contas.length ? contas[0].id : null;
    const base = (hojeStr && /^\d{4}-\d{2}-\d{2}$/.test(hojeStr)) ? new Date(hojeStr + 'T12:00:00Z') : new Date();
    const data_prev = new Date(base.getTime() + 7 * 86400000).toISOString().slice(0, 10); // ~7 dias (sinal esperado)
    return this.criarMovimentacao({
      conta_bancaria_id: conta_id, obra_id: null, data_movimento: data_prev,
      descricao: `Recebível — Proposta Nº ${orc.numero_orcamento} (${orc.cliente_nome || ''})`,
      categoria: 'RECEBIVEL_PROPOSTA', tipo: 'ENTRADA', valor, status: 'PREVISTO', conciliado: false,
    });
  },
  // Vale: debita a caixinha e registra pendente de abate na folha
  async criarVale(v) {
    if (!USING_SUPABASE) return { vale: { ...v, id: uid() }, saldo_caixinha: 0, alerta_liquidez: false };
    const caixinha = await this.getCaixinha();
    // Se houver Caixinha PIX configurada, debita dela; senão, só registra o vale (pendente de abate na folha)
    let mov = null;
    if (caixinha) {
      mov = await this.criarMovimentacao({
        conta_bancaria_id: caixinha.id, obra_id: v.obra_id || null, colaborador_id: v.colaborador_id,
        data_movimento: v.data_lancamento || new Date().toISOString().slice(0, 10),
        descricao: 'Vale/adiantamento PIX' + (v.observacao ? ' — ' + v.observacao : ''),
        categoria: 'VALE_CAMPO', tipo: 'SAIDA', valor: v.valor, status: 'REALIZADO', conciliado: true,
      });
    }
    const { data, error } = await sb('vales_diaria').insert({
      colaborador_id: v.colaborador_id, obra_id: v.obra_id || null, tipo: v.tipo || 'ADIANTAMENTO_VALE',
      valor: v.valor, observacao: v.observacao || null, status_pagamento: 'PAGO', abatido_folha: false,
      movimentacao_id: mov ? mov.id : null, data_lancamento: v.data_lancamento || new Date().toISOString().slice(0, 10),
    }).select().single();
    if (error) throw error;
    const saldo = caixinha ? (caixinha.saldo_atual - v.valor) : null;
    return { vale: data, saldo_caixinha: saldo, alerta_liquidez: saldo != null && saldo < 100000, sem_caixinha: !caixinha };  // < R$ 1.000
  },
  // Desconto manual na folha (FALTA / INSS / OUTRO) — não mexe no caixa, só abate no líquido
  async criarDesconto(d) {
    if (!USING_SUPABASE) return { ...d, id: uid() };
    const { data, error } = await sb('descontos_folha').insert({
      colaborador_id: d.colaborador_id, tipo: d.tipo || 'FALTA', valor: d.valor,
      observacao: d.observacao || null, abatido_folha: false,
      data_lancamento: d.data_lancamento || new Date().toISOString().slice(0, 10),
    }).select().single();
    if (error) throw error;
    return data;
  },
  // Falta lançada pelo Cronograma (valor 0, a lançar depois pela Bárbara). Idempotente por colaborador+dia.
  async criarFalta({ data, colaborador_id, observacao }) {
    const obs = (observacao && observacao.trim()) || 'Falta (cronograma)';
    if (!USING_SUPABASE) return { id: uid(), colaborador_id, tipo: 'FALTA', valor: 0, observacao: obs, data_lancamento: data };
    const { data: existe } = await sb('descontos_folha').select('*')
      .eq('colaborador_id', colaborador_id).eq('tipo', 'FALTA').eq('data_lancamento', data).eq('abatido_folha', false).limit(1).maybeSingle();
    if (existe) {
      // já existe falta nesse dia: se veio uma justificativa nova, atualiza
      if (observacao && observacao.trim() && observacao.trim() !== existe.observacao) {
        const { data: upd } = await sb('descontos_folha').update({ observacao: observacao.trim() }).eq('id', existe.id).select().single();
        return upd || existe;
      }
      return existe;
    }
    const { data: row, error } = await sb('descontos_folha').insert({
      colaborador_id, tipo: 'FALTA', valor: 0, observacao: obs,
      data_lancamento: data, abatido_folha: false,
    }).select().single();
    if (error) throw error;
    return row;
  },
  async listFaltas(data) {
    if (!USING_SUPABASE) return [];
    const { data: rows } = await sb('descontos_folha').select('id,colaborador_id,valor,data_lancamento,observacao')
      .eq('tipo', 'FALTA').eq('data_lancamento', data).eq('abatido_folha', false);
    return rows || [];
  },
  async listFaltasRange(desde, ate) {
    if (!USING_SUPABASE) return [];
    const { data: rows } = await sb('descontos_folha').select('id,colaborador_id,valor,data_lancamento')
      .eq('tipo', 'FALTA').gte('data_lancamento', desde).lte('data_lancamento', ate).eq('abatido_folha', false);
    return rows || [];
  },
  async updateDesconto(id, patch) {
    if (!USING_SUPABASE) return { id, ...patch };
    const { data, error } = await sb('descontos_folha').update(patch).eq('id', id).eq('abatido_folha', false).select().single();
    if (error) throw error;
    return data;
  },
  async deleteDesconto(id) {
    if (USING_SUPABASE) { const { error } = await sb('descontos_folha').delete().eq('id', id).eq('abatido_folha', false); if (error) throw error; }
    return { ok: true };
  },
  // Excluir um vale (só se ainda não abatido na folha); reverte o débito no caixa se houver
  async deleteVale(id) {
    if (!USING_SUPABASE) return { ok: true };
    const { data: v } = await sb('vales_diaria').select('id,movimentacao_id,abatido_folha').eq('id', id).maybeSingle();
    if (!v) return { ok: true };
    if (v.abatido_folha) { const e = new Error('Vale já abatido na folha — não pode ser excluído.'); e.status = 409; throw e; }
    if (v.movimentacao_id) { await sb('movimentacoes_caixa').delete().eq('id', v.movimentacao_id); }
    const { error } = await sb('vales_diaria').delete().eq('id', id).eq('abatido_folha', false);
    if (error) throw error;
    return { ok: true };
  },
  // Apontamento diário com rateio de m² entre a equipe
  async criarApontamento(a) {
    if (!USING_SUPABASE) return { id: uid(), ...a, m2_por_colaborador: 0 };
    const equipe = Array.isArray(a.equipe_ids) ? a.equipe_ids.filter(Boolean) : [];
    const val = await this.validarAlocacao(equipe, a.obra_id);
    if (!val.ok) { const e = new Error(val.erro); e.status = 422; throw e; }
    const { data: ap, error } = await sb('apontamentos_diarios').insert({
      obra_id: a.obra_id, data: a.data || new Date().toISOString().slice(0, 10),
      metragem_dia_m2: a.metragem_dia_m2, observacoes_tecnicas: a.observacoes_tecnicas || null,
    }).select().single();
    if (error) throw error;
    const rateio = equipe.length ? Math.round((a.metragem_dia_m2 / equipe.length) * 100) / 100 : 0;
    const valorM2 = Number(a.valor_m2) || 0;   // taxa do acabamento (centavos/m²): vassourado 170 / polido 200
    if (equipe.length) {
      const rows = equipe.map(cid => ({ apontamento_id: ap.id, colaborador_id: cid, m2_rateado: rateio, data: ap.data, valor_m2: valorM2 || null }));
      let { error: e2 } = await sb('apontamento_equipe').insert(rows);
      if (e2 && _missingCol(e2) === 'valor_m2') { // coluna ainda não migrada: salva sem ela
        ({ error: e2 } = await sb('apontamento_equipe').insert(rows.map(({ valor_m2, ...r }) => r)));
      }
      if (e2) throw e2;
    }
    return { ...ap, m2_por_colaborador: rateio, valor_m2: valorM2, equipe: equipe.length };
  },
  // Detalhe de um apontamento (p/ editar): obra, data, metragem, taxa e equipe
  async getApontamento(id) {
    if (!USING_SUPABASE) return null;
    const { data: ap } = await sb('apontamentos_diarios').select('*').eq('id', id).maybeSingle();
    if (!ap) return null;
    const { data: eq } = await sb('apontamento_equipe').select('colaborador_id,valor_m2').eq('apontamento_id', id);
    return {
      id: ap.id, obra_id: ap.obra_id, data: ap.data, metragem_dia_m2: ap.metragem_dia_m2,
      observacoes_tecnicas: ap.observacoes_tecnicas || null,
      valor_m2: (eq && eq[0] && eq[0].valor_m2) || 0,
      equipe_ids: (eq || []).map(r => r.colaborador_id),
    };
  },
  async deleteApontamento(id) {
    if (!USING_SUPABASE) return { ok: true };
    await sb('apontamento_equipe').delete().eq('apontamento_id', id);
    const { error } = await sb('apontamentos_diarios').delete().eq('id', id);
    if (error) throw error;
    return { ok: true };
  },
  // Edita um apontamento: atualiza a nota e refaz o rateio da equipe
  async updateApontamento(id, a) {
    if (!USING_SUPABASE) return { id, ...a };
    const equipe = Array.isArray(a.equipe_ids) ? a.equipe_ids.filter(Boolean) : [];
    if (a.obra_id && equipe.length) {
      const val = await this.validarAlocacao(equipe, a.obra_id);
      if (!val.ok) { const e = new Error(val.erro); e.status = 422; throw e; }
    }
    const patch = {};
    if (a.obra_id !== undefined) patch.obra_id = a.obra_id;
    if (a.data !== undefined) patch.data = a.data;
    if (a.metragem_dia_m2 !== undefined) patch.metragem_dia_m2 = a.metragem_dia_m2;
    if (a.observacoes_tecnicas !== undefined) patch.observacoes_tecnicas = a.observacoes_tecnicas || null;
    const { data: ap, error } = await sb('apontamentos_diarios').update(patch).eq('id', id).select().single();
    if (error) throw error;
    // refaz a equipe/rateio
    await sb('apontamento_equipe').delete().eq('apontamento_id', id);
    const metr = a.metragem_dia_m2 != null ? a.metragem_dia_m2 : ap.metragem_dia_m2;
    const rateio = equipe.length ? Math.round((metr / equipe.length) * 100) / 100 : 0;
    const valorM2 = Number(a.valor_m2) || 0;
    if (equipe.length) {
      const rows = equipe.map(cid => ({ apontamento_id: id, colaborador_id: cid, m2_rateado: rateio, data: ap.data, valor_m2: valorM2 || null }));
      let { error: e2 } = await sb('apontamento_equipe').insert(rows);
      if (e2 && _missingCol(e2) === 'valor_m2') ({ error: e2 } = await sb('apontamento_equipe').insert(rows.map(({ valor_m2, ...r }) => r)));
      if (e2) throw e2;
    }
    return { ...ap, m2_por_colaborador: rateio, valor_m2: valorM2, equipe: equipe.length };
  },
  // Fechamento de folha no período [desde, ate]
  async fecharFolha(desde, ate) {
    if (!USING_SUPABASE) return { colaboradores: [], totais: {} };
    const [{ data: colabs }, { data: apeq }, { data: vales }, { data: alocs }, descRes, { data: apds }, { data: obrasF }] = await Promise.all([
      sb('colaboradores').select('id,nome,cargo,valor_diaria,comissao_por_m2,status,is_diarista'),
      sb('apontamento_equipe').select('*').gte('data', desde).lte('data', ate),
      sb('vales_diaria').select('id,colaborador_id,valor,tipo,abatido_folha,data_lancamento').eq('abatido_folha', false),
      // Cronograma Diário: alocações do período (fonte principal das diárias)
      sb('cronograma_alocacoes').select('*').gte('data', desde).lte('data', ate),
      // Descontos manuais (FALTA / INSS / OUTRO) — valores variáveis lançados na folha
      sb('descontos_folha').select('id,colaborador_id,valor,tipo,abatido_folha,data_lancamento,observacao').eq('abatido_folha', false),
      // apontamentos de produção (p/ saber a obra de cada apontamento) + obras (nome)
      sb('apontamentos_diarios').select('id,obra_id,data').gte('data', desde).lte('data', ate),
      sb('obras_financeiro').select('id,cliente'),
    ]);
    // serviços do Apontar produção — Fulget (taxa → nome), p/ a linha de produção dizer o serviço
    let fulgetPorTaxa = {};
    try { const cfg = await this.getFulgetConfig(); for (const s of (cfg && cfg.servicos) || []) fulgetPorTaxa[Math.round(Number(s.valor) * 100)] = s.nome; } catch (_) {}
    const descontos = descRes && descRes.data ? descRes.data : [];
    const obraNome = Object.fromEntries((obrasF || []).map(o => [o.id, o.cliente]));
    const apObra = Object.fromEntries((apds || []).map(a => [a.id, obraNome[a.obra_id] || null]));
    const apObraId = Object.fromEntries((apds || []).map(a => [a.id, a.obra_id || null]));   // p/ dedup por obra_id (robusto a renome do cliente)
    const porColab = {};
    for (const c of (colabs || [])) porColab[c.id] = { ...c, dias: new Set(), m2: 0, comissaoProd: 0, m2SemRate: 0, vales: 0, faltas: 0, inss: 0, outros_desc: 0, gratificacoes: 0, gratifPagas: 0, faltas_itens: [], lancamentos: [], cronDiarias: 0, cronDias: new Set(), detalhe: [] };
    for (const r of (apeq || [])) {
      const p = porColab[r.colaborador_id]; if (!p) continue;
      p.dias.add(r.data);
      const m = Number(r.m2_rateado) || 0; p.m2 += m;
      const rate = r.valor_m2 ? Number(r.valor_m2) : (p.comissao_por_m2 || 0);
      if (r.valor_m2) p.comissaoProd += Math.round(m * Number(r.valor_m2)); else p.m2SemRate += m;
      // acabamento derivado da taxa (centavos/m²): 170 = Vassourado, 200 = Polido; outras/sem taxa = não identificado
      const acab = Number(r.valor_m2) === 170 ? 'Vassourado' : (Number(r.valor_m2) === 200 ? 'Polido' : (fulgetPorTaxa[Number(r.valor_m2)] || null));
      // linha de produção no detalhe: mostra por dia/obra o valor que o pedreiro ganha pelo m²
      p.detalhe.push({ id: 'ap-' + r.id, apontamento_id: r.apontamento_id, obra_id: apObraId[r.apontamento_id] || null, data: r.data, obra: apObra[r.apontamento_id] || '—', m2: Math.round(m * 100) / 100, acabamento: acab, funcao: 'Produção — ' + (Math.round(m * 100) / 100) + ' m²', valor: Math.round(m * rate), is_producao: true });
    }
    // vale, falta e demais descontos entram só na folha do período em que foram lançados
    // (nenhuma folha era fechada no sistema → os "não abatidos" de meses anteriores somavam em todos os meses)
    const noPeriodo = d => d >= desde && d <= ate;
    for (const v of (vales || [])) {
      const p = porColab[v.colaborador_id]; if (!p) continue;
      if (!noPeriodo(v.data_lancamento)) continue;
      p.vales += v.valor;
      p.lancamentos.push({ id: v.id, origem: 'vale', tipo: 'VALE', data: v.data_lancamento, valor: v.valor });
    }
    for (const d of descontos) {
      const p = porColab[d.colaborador_id]; if (!p) continue;
      if (!noPeriodo(d.data_lancamento)) continue;
      if (d.tipo === 'INSS') p.inss += d.valor;
      else if (d.tipo === 'FALTA') { p.faltas += d.valor; p.faltas_itens.push({ id: d.id, data: d.data_lancamento, valor: d.valor, observacao: d.observacao || null }); }
      else p.outros_desc += d.valor;
      p.lancamentos.push({ id: d.id, origem: 'desconto', tipo: d.tipo, data: d.data_lancamento, valor: d.valor, observacao: d.observacao || null });
    }
    for (const a of (alocs || [])) {
      const p = porColab[a.colaborador_id]; if (!p) continue;
      const ehGratif = /GRATIFICA/i.test(a.funcao || '');
      const gratifPaga = ehGratif && !!a.gratificacao_paga;
      // gratificação vai pra coluna Gratificação (não pra Diárias). Mostra TODAS (pagas + a pagar);
      // as já pagas à parte (caixa) ficam separadas p/ não somar de novo no líquido.
      if (ehGratif) { p.gratificacoes += (a.valor_diaria || 0); if (gratifPaga) p.gratifPagas += (a.valor_diaria || 0); }
      else p.cronDiarias += (a.valor_diaria || 0);
      p.cronDias.add(a.data);
      p.detalhe.push({ id: a.id, obra_id: a.obra_id || null, data: a.data, obra: a.obra_nome, funcao: a.funcao, valor: a.valor_diaria || 0, is_gratificacao: ehGratif, gratificacao_paga: gratifPaga, observacao: a.observacao || null });
    }
    // dedup: a linha da produção (m²) SUBSTITUI a alocação vazia do cronograma no mesmo dia+OBRA
    // (pedreiro entra no cronograma sem valor porque é pago por m² — evita duplicar).
    // Casa por obra_id (robusto a renome/espaço no nome do cliente); cai no nome só se faltar o id.
    const _normObra = s => String(s || '').trim().toLowerCase();
    const _chaveObra = d => d.data + '|' + (d.obra_id || _normObra(d.obra));
    for (const p of Object.values(porColab)) {
      if (/PEDREIRO/i.test(p.cargo || '')) {
        // Pedreiro é pago por m² — dias do cronograma SEM valor não geram linha no recibo;
        // diária com valor (ex.: Vanderlan no vibrador) aparece, senão some da folha embora entre no total
        p.detalhe = p.detalhe.filter(d => d.is_producao || d.is_gratificacao || (d.valor || 0) > 0);
      } else {
        const prodKeys = new Set(p.detalhe.filter(d => d.is_producao).map(_chaveObra));
        if (prodKeys.size) p.detalhe = p.detalhe.filter(d => d.is_producao || d.is_gratificacao || (d.valor || 0) > 0 || !prodKeys.has(_chaveObra(d)));
      }
    }
    // INSS padrão do SERVENTE FICHADO (registrado) = R$ 100,98 descontado AUTOMÁTICO na folha.
    // Só quando trabalhou no período e não há INSS lançado à mão (não duplica). Pedreiro e diarista não entram.
    const INSS_SERVENTE_PADRAO = 10098;
    for (const p of Object.values(porColab)) {
      const servFichado = /SERVENTE/i.test(p.cargo || '') && !p.is_diarista;
      const trabalhou = p.cronDias.size > 0 || p.dias.size > 0;
      if (servFichado && trabalhou && !p.inss) p.inss = INSS_SERVENTE_PADRAO;
    }
    const linhas = Object.values(porColab).map(p => {
      const temCron = p.cronDias.size > 0;
      // Diárias: preferir o Cronograma; se não houver alocação, cai no antigo (dias de apontamento × diária base)
      const dias = temCron ? p.cronDias.size : p.dias.size;
      const diarias = temCron ? p.cronDiarias : (p.dias.size * (p.valor_diaria || 0));
      // comissão de produção: taxa do acabamento (vassourado/polido) × m²; apontamentos antigos sem taxa caem no comissao_por_m2 do colaborador
      const comissao = p.comissaoProd + Math.round(p.m2SemRate * (p.comissao_por_m2 || 0));
      const bonus_assiduidade = dias > 22 ? 50000 : 0;   // R$ 500 (assiduidade) — somado à coluna Gratificação
      const gratificacoes = p.gratificacoes + bonus_assiduidade;   // coluna "Gratificação" (todas do período)
      // no total só entra o que ainda NÃO foi pago à parte (as pagas já saíram pelo caixa)
      // Pedreiro: gratificação é extra pago à parte quando dá — a NÃO paga também fica fora do líquido (Maressa); só a assiduidade soma
      const gratifNoLiquido = /PEDREIRO/i.test(p.cargo || '') ? bonus_assiduidade : gratificacoes - p.gratifPagas;
      const bruto = diarias + comissao + gratifNoLiquido;
      const total_liquido = bruto - p.vales - p.faltas - p.inss - p.outros_desc;
      return {
        colaborador_id: p.id, nome: p.nome, cargo: p.cargo, is_diarista: !!p.is_diarista,
        dias_trabalhados: dias, m2_processados: Math.round(p.m2 * 100) / 100,
        origem_diaria: temCron ? 'cronograma' : 'apontamento',
        diarias, comissao, gratificacoes, gratificacoes_pagas: p.gratifPagas, bonus_assiduidade, vales_abatidos: p.vales,
        faltas: p.faltas, inss: p.inss, outros_desconto: p.outros_desc, total_liquido,
        faltas_itens: p.faltas_itens.sort((a, b) => (a.data || '').localeCompare(b.data || '')),
        lancamentos: p.lancamentos.sort((a, b) => (a.data || '').localeCompare(b.data || '')),
        detalhe: p.detalhe.sort((a, b) => (a.data || '').localeCompare(b.data || '')),
      };
    }).filter(l => l.dias_trabalhados || l.vales_abatidos || l.faltas || l.inss || l.outros_desconto || (l.faltas_itens && l.faltas_itens.length))
      .sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
    // "Pago no dia" = SÓ diarista PEDREIRO. Diarista SERVENTE (e demais) recebe no FIM DO MÊS (entra na folha como fichado).
    const pagoNoDia = l => l.is_diarista && /PEDREIRO/i.test(l.cargo || '');
    const fichados = linhas.filter(l => !pagoNoDia(l));     // fichados + diarista servente → recebem no mês
    const diaristas = linhas.filter(l => pagoNoDia(l));      // só pedreiro diarista → pago no dia
    const totais = {
      // Total a pagar = fichados + diarista servente (recebem no mês). Só o pedreiro diarista fica de fora (pago no dia).
      a_pagar: fichados.reduce((s, l) => s + l.total_liquido, 0),
      diaristas_pago: diaristas.reduce((s, l) => s + l.total_liquido, 0),   // diárias de pedreiros diaristas (já pagas no dia)
      diaristas_qtd: diaristas.length,
      comissoes: linhas.reduce((s, l) => s + l.comissao, 0),
      diarias: linhas.reduce((s, l) => s + l.diarias, 0),
      vales: linhas.reduce((s, l) => s + l.vales_abatidos, 0),
      bonus: linhas.reduce((s, l) => s + l.bonus_assiduidade, 0),
      gratificacoes: linhas.reduce((s, l) => s + (l.gratificacoes || 0), 0),
      faltas: linhas.reduce((s, l) => s + l.faltas, 0),
      inss: linhas.reduce((s, l) => s + l.inss, 0),
    };
    return { periodo: { desde, ate }, colaboradores: linhas, totais };
  },
  // Fechamento EFETIVO: trava o período, gera 1 recibo por colaborador e abate os vales.
  async fecharFolhaEfetivar(desde, ate, hojeStr) {
    if (!USING_SUPABASE) return { fechamento: { id: uid(), desde, ate }, recibos: 0, vales_abatidos: 0 };
    const resumo = await this.fecharFolha(desde, ate);
    if (!resumo.colaboradores.length) { const e = new Error('Nada a fechar neste período.'); e.status = 422; throw e; }
    // impede fechar o mesmo período duas vezes
    const { data: existe } = await sb('folha_fechamentos').select('id').eq('desde', desde).eq('ate', ate).limit(1).maybeSingle();
    if (existe) { const e = new Error('Este período já foi fechado.'); e.status = 409; throw e; }
    const hoje = hojeStr || new Date().toISOString().slice(0, 10);
    const t = resumo.totais;
    const { data: fech, error: ef } = await sb('folha_fechamentos').insert({
      desde, ate, data: hoje,
      total_a_pagar: t.a_pagar || 0, total_diarias: t.diarias || 0, total_comissoes: t.comissoes || 0,
      total_vales: t.vales || 0, total_bonus: t.bonus || 0, colaboradores: resumo.colaboradores,
    }).select().single();
    if (ef) throw ef;
    const ref = 'Folha ' + desde.split('-').reverse().slice(0, 2).join('/') + ' a ' + ate.split('-').reverse().join('/');
    const recibos = resumo.colaboradores.map(l => ({
      tipo: 'FOLHA', colaborador_id: l.colaborador_id, colaborador_nome: l.nome, referencia: ref,
      periodo_desde: desde, periodo_ate: ate, valor: l.total_liquido, folha_fechamento_id: fech.id, data: hoje,
      detalhe: { cargo: l.cargo || null, dias: l.dias_trabalhados, m2: l.m2_processados, diarias: l.diarias, comissao: l.comissao, bonus: l.bonus_assiduidade, vales: l.vales_abatidos, faltas: l.faltas || 0, inss: l.inss || 0, outros_desconto: l.outros_desconto || 0, presenca: l.detalhe || [], faltas_lista: l.faltas_itens || [] },
    }));
    if (recibos.length) { const { error: er } = await sb('recibos').insert(recibos); if (er) throw er; }
    // abate os vales e descontos que entraram nesta folha (todos os pendentes)
    const { data: abatidos } = await sb('vales_diaria').update({ abatido_folha: true, folha_fechamento_id: fech.id })
      .eq('abatido_folha', false).select('id');
    const { data: descAbat } = await sb('descontos_folha').update({ abatido_folha: true, folha_fechamento_id: fech.id })
      .eq('abatido_folha', false).select('id');
    return { fechamento: fech, recibos: recibos.length, vales_abatidos: (abatidos || []).length, descontos_abatidos: (descAbat || []).length, totais: t };
  },
  async listRecibos() {
    if (!USING_SUPABASE) return [];
    const { data } = await sb('recibos').select('*').order('criado_em', { ascending: false });
    return data || [];
  },
  // DRE individual da obra
  // desde/ate (AAAA-MM-DD, opcionais): só o que aconteceu no período; receita vira o RECEBIDO no período
  async dreObra(obraId, desde = null, ate = null) {
    if (!USING_SUPABASE) return null;
    const { data: obra } = await sb('obras_financeiro').select('*').eq('id', obraId).single();
    if (!obra) return null;
    const per = !!(desde && ate);
    const noPer = d => !per || (!!d && d >= desde && d <= ate);
    let [{ data: custos }, { data: aps }, { data: lancs }] = await Promise.all([
      sb('custos_obras').select('descricao_insumo,custo_total').eq('obra_id', obraId),
      sb('apontamentos_diarios').select('id,data').eq('obra_id', obraId),
      sb('lancamentos').select('categoria,valor,descricao,tipo,created_at').eq('obra_id', obraId).eq('tipo', 'saida'),
    ]);
    if (per) {
      custos = [];   // custos_obras não tem data (tabela vazia hoje) — fora do filtro por período
      aps = (aps || []).filter(a => noPer(a.data));
      lancs = (lancs || []).filter(l => noPer(String(l.created_at || '').slice(0, 10)));
    }
    // INSUMOS/MATERIAIS: custos de obra (planilha) + lançamentos marcados como insumo
    const insumos_itens = [
      ...(custos || []).map(c => ({ descricao: c.descricao_insumo || 'Material', valor: c.custo_total || 0 })),
      ...(lancs || []).filter(l => l.categoria === 'insumo').map(l => ({ descricao: l.descricao || 'Material', valor: l.valor || 0, data: String(l.created_at || '').slice(0, 10) || null })),
    ];
    // MÃO DE OBRA: mesmo cálculo da folha, agrupado por colaborador — produção m² (taxa do apontamento),
    // diárias do Cronograma e gratificações (pedreiro: só as pagas) + demais lançamentos de saída
    const maoobra_itens = [];
    let cx = (await this.custosCaixaObras([obraId]))[obraId];
    if (cx && per) cx = { ...cx, itens: cx.itens.filter(it => noPer(it.data)) };
    const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    const apIds = (aps || []).map(a => a.id);
    const [apeq, alocs] = await Promise.all([
      apIds.length ? todasPaginas(() => sb('apontamento_equipe').select('id,m2_rateado,valor_m2,colaborador_id,data').in('apontamento_id', apIds).order('id')) : [],
      todasPaginas(() => sb('cronograma_alocacoes').select('id,colaborador_id,data,funcao,valor_diaria,gratificacao_paga').eq('obra_id', obraId).order('id')).then(a => a.filter(x => noPer(x.data))),
    ]);
    const ids = [...new Set([...apeq, ...alocs].map(r => r.colaborador_id))];
    const { data: cs } = ids.length ? await sb('colaboradores').select('id,nome,cargo,valor_diaria,comissao_por_m2').in('id', ids) : { data: [] };
    const cmap = Object.fromEntries((cs || []).map(c => [c.id, c]));
    // diária/gratificação já lançada no caixa com esta obra (mesmo dia + tipo + nome na descrição) → não conta de novo.
    // 1º nome repetido no dia (2 ANTONIOs) desempata pelos demais nomes.
    const nomes = id => semAcento((cmap[id] || {}).nome).split(/[^A-Z]+/).filter(t => t.length >= 3 && !['DAS', 'DOS'].includes(t));
    const jaNoCaixa = new Set();
    const SOBRENOME_COMUM = new Set(['SILVA', 'SANTOS', 'SOUSA', 'SOUZA', 'OLIVEIRA', 'PEREIRA', 'LIMA', 'COSTA', 'ALVES', 'RODRIGUES', 'FERREIRA', 'GOMES', 'RIBEIRO', 'CARVALHO', 'ARAUJO', 'MARTINS', 'BATISTA', 'NUNES', 'CONCEICAO']);
    for (const it of (cx ? cx.itens : [])) {
      const cat = semAcento(it.categoria), desc = semAcento(it.descricao);
      const gratif = /GRATIFICA/.test(cat); if (!gratif && !/DIARIA/.test(cat)) continue;
      // casa pelo 1º nome ou por outro nome que não seja sobrenome comum (ex.: "DIÁRIA - PREGÃO" → ANTONIO (PREGÃO))
      const casa = a => { const t = nomes(a.colaborador_id); return desc.includes(t[0] || '#') || t.slice(1).some(x => x.length >= 4 && !SOBRENOME_COMUM.has(x) && desc.includes(x)); };
      let cand = alocs.filter(a => a.data === it.data && /GRATIFICA/i.test(a.funcao || '') === gratif && casa(a));
      const porPrimeiro = {};
      for (const a of cand) (porPrimeiro[nomes(a.colaborador_id)[0]] ||= []).push(a);
      cand = Object.values(porPrimeiro).flatMap(g => g.length > 1 ? g.filter(a => nomes(a.colaborador_id).slice(1).some(t => desc.includes(t))) : g);
      for (const a of cand) jaNoCaixa.add(a.id);
    }
    // apontamento antigo sem Cronograma no dia: diária base do cadastro (igual à folha)
    const datasAp = [...new Set(apeq.map(r => r.data))];
    const cronDia = new Set(datasAp.length ? (await todasPaginas(() => sb('cronograma_alocacoes').select('id,colaborador_id,data').in('data', datasAp).in('colaborador_id', ids).order('id'))).map(a => a.colaborador_id + '|' + a.data) : []);
    const grupos = {};
    // data/data_fim = primeiro e último dia daquele colaborador nesta linha
    const soma = (c, tipo, valor, m2 = 0, dia = null) => { if (!valor) return; const g = (grupos[c.id + '|' + tipo] ||= { nome: c.nome || 'Colaborador', tipo, n: 0, m2: 0, valor: 0, d0: null, d1: null }); g.n++; g.m2 += m2; g.valor += valor; if (dia) { if (!g.d0 || dia < g.d0) g.d0 = dia; if (!g.d1 || dia > g.d1) g.d1 = dia; } };
    for (const r of apeq) {
      const c = cmap[r.colaborador_id] || { id: r.colaborador_id };
      const m = Number(r.m2_rateado) || 0;
      soma(c, 'producao', Math.round(m * (r.valor_m2 ? Number(r.valor_m2) : (c.comissao_por_m2 || 0))), m, r.data);
      if (!cronDia.has(r.colaborador_id + '|' + r.data)) soma(c, 'diaria', c.valor_diaria || 0, 0, r.data);
    }
    // alocado no Cronograma sem função/valor (e sem produção no dia) também aparece, com R$ 0, pra não sumir da obra
    const prodDia = new Set(apeq.map(r => r.colaborador_id + '|' + r.data));
    for (const a of alocs) {
      const c = cmap[a.colaborador_id] || { id: a.colaborador_id };
      const gratif = /GRATIFICA/i.test(a.funcao || '');
      if (gratif && /PEDREIRO/i.test(c.cargo || '') && !a.gratificacao_paga) continue;   // extra não pago não é custo
      if (jaNoCaixa.has(a.id)) continue;
      if (!a.valor_diaria && !gratif) {
        if (!prodDia.has(a.colaborador_id + '|' + a.data)) {
          const g = (grupos[c.id + '|sem_valor'] ||= { nome: c.nome || a.colaborador_nome || 'Colaborador', tipo: 'sem_valor', n: 0, m2: 0, valor: 0, d0: null, d1: null });
          g.n++; if (!g.d0 || a.data < g.d0) g.d0 = a.data; if (!g.d1 || a.data > g.d1) g.d1 = a.data;
        }
        continue;
      }
      soma(c, gratif ? 'gratificacao' : 'diaria', a.valor_diaria || 0, 0, a.data);
    }
    const fmtM2 = v => (Math.round(v * 100) / 100).toLocaleString('pt-BR');
    for (const g of Object.values(grupos).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.tipo.localeCompare(b.tipo))) {
      const det = g.tipo === 'producao' ? 'produção ' + fmtM2(g.m2) + ' m²' : g.tipo === 'diaria' ? g.n + (g.n > 1 ? ' diárias' : ' diária')
        : g.tipo === 'sem_valor' ? g.n + (g.n > 1 ? ' dias' : ' dia') + ' no Cronograma sem função/valor'
        : g.n + (g.n > 1 ? ' gratificações' : ' gratificação');
      maoobra_itens.push({ descricao: g.nome + ' — ' + det, valor: g.valor, data: g.d0, data_fim: g.d1 !== g.d0 ? g.d1 : null, sem_valor: g.tipo === 'sem_valor' || undefined });
    }
    for (const l of (lancs || [])) if (l.categoria !== 'insumo') maoobra_itens.push({ descricao: l.descricao || 'Mão de obra', valor: l.valor || 0, data: String(l.created_at || '').slice(0, 10) || null });

    let custo_insumos = insumos_itens.reduce((s, i) => s + i.valor, 0);
    let custo_mao_obra = maoobra_itens.reduce((s, i) => s + i.valor, 0);
    if (!per && !insumos_itens.length && obra.custo_insumos) custo_insumos = obra.custo_insumos;   // fallback denormalizado
    if (!per && !maoobra_itens.length && obra.custo_mao_obra) custo_mao_obra = obra.custo_mao_obra;
    // + o que foi lançado no caixa com esta obra marcada
    // refeições (almoço/janta) e vale-transporte do caixa ficam numa linha própria, fora da mão de obra
    const refeicoes_itens = [], vale_itens = [];
    let custo_refeicoes = 0, custo_vale = 0;
    const SUB_REFEICAO = { ALIMENTACAO: 'Almoço', JANTAR: 'Jantar' };
    for (const it of (cx ? cx.itens : [])) {
      const item = { descricao: it.descricao + ' (caixa)', valor: it.valor, data: it.data || null };
      if (it.insumo) { insumos_itens.push(item); custo_insumos += it.valor; }
      else if (SUB_REFEICAO[it.categoria]) { refeicoes_itens.push({ ...item, sub: SUB_REFEICAO[it.categoria] }); custo_refeicoes += it.valor; }
      else if (it.categoria === 'VALE_TRANSPORTE') { vale_itens.push(item); custo_vale += it.valor; }
      else { maoobra_itens.push(item); custo_mao_obra += it.valor; }
    }
    let receita_bruta = obra.valor_contrato || 0;
    let receita_origem = per ? 'periodo' : 'contrato';
    if (!per && !receita_bruta) {   // contrato em branco → soma das medições/notas lançadas na obra
      const { data: meds } = await sb('medicoes_obra').select('valor').eq('obra_id', obraId);
      receita_bruta = (meds || []).reduce((t, x) => t + (x.valor || 0), 0);
      receita_origem = 'medicoes';
    }
    if (per) {   // recebido no período, mesma regra do relatório de Entradas e Saídas (líquido de imposto/retenção)
      const [{ data: meds }, { data: ents }] = await Promise.all([
        sb('medicoes_obra').select('valor,recebido,data_recebimento,data,forma_pagamento,imposto_valor,valor_retido').eq('obra_id', obraId),
        sb('lancamentos').select('valor,created_at').eq('obra_id', obraId).eq('tipo', 'entrada'),
      ]);
      receita_bruta = (meds || []).filter(x => (x.recebido || x.forma_pagamento === 'PIX') && noPer(x.recebido ? (x.data_recebimento || x.data) : x.data))
        .reduce((t, x) => t + Math.max(0, (x.valor || 0) - (x.imposto_valor || 0) - (x.valor_retido || 0)), 0)
        + (ents || []).filter(x => noPer(String(x.created_at || '').slice(0, 10))).reduce((t, x) => t + (x.valor || 0), 0);
    }
    const custo_direto = custo_insumos + custo_mao_obra + custo_refeicoes + custo_vale;
    const lucro_bruto = receita_bruta - custo_direto;
    const margem = receita_bruta ? Math.round((lucro_bruto / receita_bruta) * 1000) / 10 : 0;
    return {
      obra_id: obraId, periodo: per ? { desde, ate } : null, receita_origem, cliente: obra.cliente, tipo_servico: obra.tipo_piso, metragem_m2: Number(obra.metragem_m2),
      m2_produzido: Math.round(apeq.reduce((t, r) => t + (Number(r.m2_rateado) || 0), 0) * 100) / 100,   // soma da produção dos pedreiros (respeita o período)
      receita_bruta, custo_direto_insumos: custo_insumos, custo_direto_mao_obra: custo_mao_obra, custo_direto_refeicoes: custo_refeicoes, custo_direto_vale: custo_vale,
      insumos_itens, maoobra_itens, refeicoes_itens, vale_itens,
      lucro_bruto, margem_lucro_percentual: margem,
    };
  },
  async addCustoObra(obraId, ci) {
    if (!USING_SUPABASE) return { id: uid(), ...ci };
    const custo_total = Math.round((Number(ci.quantidade_utilizada) || 1) * (ci.custo_unitario || 0));
    const { data, error } = await sb('custos_obras').insert({
      obra_id: obraId, descricao_insumo: ci.descricao_insumo,
      quantidade_utilizada: ci.quantidade_utilizada || 1, custo_unitario: ci.custo_unitario || 0, custo_total,
    }).select().single();
    if (error) throw error;
    // mantém o board financeiro em sincronia
    const { data: obra } = await sb('obras_financeiro').select('custo_insumos').eq('id', obraId).single();
    if (obra) await sb('obras_financeiro').update({ custo_insumos: (obra.custo_insumos || 0) + custo_total }).eq('id', obraId);
    return data;
  },
  async transferenciaInterna(origemId, destinoId, valor, descricao) {
    if (!USING_SUPABASE) return { ok: true };
    const { data: origem } = await sb('contas_bancarias').select('*').eq('id', origemId).single();
    if (!origem) throw new Error('conta de origem inválida');
    if (origem.saldo_atual < valor) throw new Error('saldo insuficiente na conta de origem');
    const saida = await this.criarMovimentacao({ conta_bancaria_id: origemId, data_movimento: new Date().toISOString().slice(0, 10), descricao: descricao || 'Transferência interna', categoria: 'TRANSFERENCIA', tipo: 'SAIDA', valor, status: 'REALIZADO', conciliado: true });
    await this.criarMovimentacao({ conta_bancaria_id: destinoId, data_movimento: new Date().toISOString().slice(0, 10), descricao: descricao || 'Transferência interna', categoria: 'TRANSFERENCIA', tipo: 'ENTRADA', valor, status: 'REALIZADO', conciliado: true });
    return { ok: true, movimentacao_id: saida.id };
  },
  async fluxoProjetado(dias, hojeStr) {
    if (!USING_SUPABASE) return { dias: [], resumo: {} };
    // usa a data enviada pelo cliente (mesma linha do tempo dos dados); senão, o relógio do servidor
    const base = (hojeStr && /^\d{4}-\d{2}-\d{2}$/.test(hojeStr)) ? new Date(hojeStr + 'T12:00:00Z') : new Date();
    const ate = new Date(base.getTime() + dias * 86400000);
    const d0 = base.toISOString().slice(0, 10), d1 = ate.toISOString().slice(0, 10);
    // janela também mostra os DIAS RECENTES (31 dias pra trás) — pra as entradas já lançadas aparecerem no dia delas
    const dStart = new Date(base.getTime() - 31 * 86400000).toISOString().slice(0, 10);
    const { data: contas } = await sb('contas_bancarias').select('saldo_atual,sicoob_ref');
    const saldo_atual = (contas || []).filter(c => !c.sicoob_ref).reduce((s, c) => s + c.saldo_atual, 0);
    const [{ data: movs }, { data: boletos }, { data: lancs }, { data: medicoes }, { data: obraEnt }, { data: obrasF }] = await Promise.all([
      // movimentações (previstas e realizadas) na janela — cada uma no seu dia real
      sb('movimentacoes_caixa').select('data_movimento,tipo,valor,status,descricao').gte('data_movimento', dStart).lte('data_movimento', d1),
      // boletos: pagos entram no dia do pagamento; pendentes no vencimento (inclui atrasados no próprio dia de vencimento)
      sb('boletos').select('vencimento,valor,pago,data_pagamento').lte('vencimento', d1),
      // lançamentos do dia (pagos e a pagar) no dia deles
      sb('lancamentos_diarios').select('data,valor').gte('data', dStart).lte('data', d1),
      // medições/notas: LÍQUIDO (bruto − imposto − retenção). recebida/PIX = entrou; senão a receber (futura na janela)
      sb('medicoes_obra').select('data,valor,forma_pagamento,recebido,data_recebimento,imposto_valor,valor_retido,obra_id,descricao'),
      // entradas lançadas na obra (dinheiro que já entrou) — no dia real (created_at)
      sb('lancamentos').select('valor,created_at,obra_id,descricao,categoria').eq('tipo', 'entrada').gte('created_at', dStart).lte('created_at', d1 + 'T23:59:59'),
      sb('obras_financeiro').select('id,cliente'),
    ]);
    const obraNome = Object.fromEntries((obrasF || []).map(o => [o.id, o.cliente]));
    const liqMed = m => Math.max(0, (m.valor || 0) - (m.imposto_valor || 0) - (m.valor_retido || 0));
    const porDia = {};
    const emJanela = d => d && d >= dStart && d <= d1;
    const add = (data, campo, valor, item) => {
      if (!emJanela(data) || !valor) return;
      porDia[data] ||= { data, entradas: 0, saidas: 0, entradas_itens: [] };
      porDia[data][campo] += valor;
      if (campo === 'entradas' && item) porDia[data].entradas_itens.push({ ...item, valor });
    };
    // ENTRADAS já entraram (obra) → no dia real
    for (const e of (obraEnt || [])) add((e.created_at || '').slice(0, 10), 'entradas', e.valor, { origem: 'Entrada na obra', descricao: obraNome[e.obra_id] || e.descricao || 'Entrada' });
    // movimentações no dia real (entrada/saída, previstas ou realizadas)
    for (const m of (movs || [])) add(m.data_movimento, m.tipo === 'ENTRADA' ? 'entradas' : 'saidas', m.valor, m.tipo === 'ENTRADA' ? { origem: m.status === 'PREVISTO' ? 'Previsto' : 'Recebimento', descricao: m.descricao || 'Movimentação' } : null);
    // boletos: pago → dia do pagamento; pendente → vencimento
    for (const b of (boletos || [])) add(b.pago ? (b.data_pagamento || b.vencimento) : b.vencimento, 'saidas', b.valor);
    // lançamentos do dia → saída no dia
    for (const l of (lancs || [])) add(l.data, 'saidas', l.valor);
    // medições: recebida/PIX → entrada LÍQUIDA no dia do recebimento; a receber (não PIX) → líquida, só futura na janela
    for (const med of (medicoes || [])) {
      const realizado = med.recebido || med.forma_pagamento === 'PIX';
      const item = { origem: 'Medição/nota', descricao: (obraNome[med.obra_id] || '') + (med.descricao ? (obraNome[med.obra_id] ? ' · ' : '') + med.descricao : '') || 'Medição' };
      if (realizado) add(med.recebido ? (med.data_recebimento || med.data) : med.data, 'entradas', liqMed(med), item);
      else if (med.data && med.data > d0) add(med.data, 'entradas', liqMed(med), item); // a receber futura
    }
    const linhas = Object.values(porDia).sort((a, b) => a.data.localeCompare(b.data));
    // Saldo corrido ANCORADO no saldo real de HOJE: hoje = saldo_atual; o futuro projeta somando;
    // o passado é reconstruído subtraindo os movimentos (o caixa "anda" em cada dia, não congela).
    let acc = 0;
    for (const d of linhas) { acc += d.entradas - d.saidas; d._acc = acc; }        // acumulado bruto ao longo da janela
    let accHoje = 0;
    for (const d of linhas) { if (d.data <= d0) accHoje = d._acc; else break; }      // acumulado até o fim de hoje
    linhas.forEach(d => { d.saldo_projetado = saldo_atual + (d._acc - accHoje); delete d._acc; });
    const saldo = linhas.length ? linhas[linhas.length - 1].saldo_projetado : saldo_atual;
    const totEnt = linhas.reduce((s, d) => s + d.entradas, 0), totSai = linhas.reduce((s, d) => s + d.saidas, 0);
    // "previstas" = só o que ainda vai acontecer (futuro), pros cards
    const fut = linhas.filter(d => d.data > d0);
    const entFut = fut.reduce((s, d) => s + d.entradas, 0), saiFut = fut.reduce((s, d) => s + d.saidas, 0);
    return { saldo_atual, hoje: d0, dias: linhas, resumo: { entradas_previstas: entFut, saidas_previstas: saiFut, entradas_total: totEnt, saidas_total: totSai, saldo_final_projetado: saldo } };
  },

  // ---- PROGRAMAÇÃO DE CONCRETO (polido / vassourado por obra / dia) ----
  async getProgConcreto(desde, ate) {
    if (!USING_SUPABASE) return [];
    const { data, error } = await sb('agenda_concreto')
      .select('*, obras_financeiro(id,cliente)')
      .gte('data', desde).lte('data', ate)
      .order('data');
    if (error) throw error;
    return (data || []).map(p => ({ ...p, obra_nome: p.obras_financeiro?.cliente || '—', obras_financeiro: undefined }));
  },
  async getObrasConcreto() {
    if (!USING_SUPABASE) return [];
    const { data, error } = await sb('obras_financeiro')
      .select('id,cliente,categoria_servico,coluna_kanban');
    if (error) throw error;
    return (data || [])
      .filter(o => o.coluna_kanban !== 'liquidado' && (!o.categoria_servico || o.categoria_servico === 'CONCRETO'))
      .map(o => ({ ...o, cliente: o.cliente || '(sem nome)' }))
      .sort((a, b) => a.cliente.localeCompare(b.cliente, 'pt-BR'));
  },
  async addProgConcreto(p) {
    if (!USING_SUPABASE) return { id: uid(), ...p, created_at: new Date().toISOString() };
    const { data, error } = await sb('agenda_concreto').insert({
      data: p.data,
      obra_id: p.obra_id,
      piso_polido: !!p.piso_polido,
      piso_vassourado: !!p.piso_vassourado,
      laje_polido: !!p.laje_polido,
      laje_vassourado: !!p.laje_vassourado,
      m2_piso_polido: Math.round(Number(p.m2_piso_polido) || 0),
      m2_piso_vassourado: Math.round(Number(p.m2_piso_vassourado) || 0),
      m2_laje_polido: Math.round(Number(p.m2_laje_polido) || 0),
      m2_laje_vassourado: Math.round(Number(p.m2_laje_vassourado) || 0),
      criado_por: p.criado_por || null,
    }).select().single();
    if (error) throw error;
    return data;
  },
  async delProgConcreto(id) {
    if (!USING_SUPABASE) return;
    const { error } = await sb('agenda_concreto').delete().eq('id', id);
    if (error) throw error;
  },
  async ocultarItemAgenda({ obra_id, data, tipo, criado_por }) {
    if (!USING_SUPABASE) return;
    const { error } = await sb('agenda_ocultos')
      .upsert({ obra_id, data, tipo, criado_por: criado_por || null }, { onConflict: 'obra_id,data,tipo', ignoreDuplicates: true });
    if (error) throw error;
  },
};
