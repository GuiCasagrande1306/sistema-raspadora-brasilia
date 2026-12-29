import { randomUUID } from 'node:crypto';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, USING_SUPABASE, docStatus, supabase, BUCKET, categorizarMov } from './db.js';
import { sendTextMessage, WHATSAPP_ON } from './whatsappService.js';
import { sicoobStatus, getSaldo as sicoobSaldo, getExtrato as sicoobExtrato, CONTAS as SICOOB_CONTAS, saldoPrincipalCentavos } from './sicoobService.js';
import { createZip } from './zip.js';
import { META_LEADS_ON, verificarDesafio, assinaturaValida, buscarLead, leadParaRegistro, listarLeadsRecentes } from './metaLeads.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(cors());
// corpo cru só nos webhooks — a assinatura da Meta é calculada sobre os bytes originais
app.use(express.json({ verify: (req, _res, buf) => { if (req.url.startsWith('/api/webhooks/')) req.rawBody = buf; } }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// upload em memória (10 MB) — PDFs e imagens de documentos
// tipo pela extensão quando o navegador manda genérico (PDF como application/octet-stream o bucket recusa)
const MIME_EXT = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
const mimePorNome = (nome, tipo) => {
  const ext = String(nome || '').toLowerCase().split('.').pop();
  return (!tipo || tipo === 'application/octet-stream' || tipo === 'binary/octet-stream') ? (MIME_EXT[ext] || tipo || 'application/octet-stream') : tipo;
};
const _multer = multer({
  storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => { file.mimetype = mimePorNome(file.originalname, file.mimetype); cb(null, true); },
});
// Arquivo grande (> ~4 MB) não passa pela função da Vercel (corta em 4,5 MB): o navegador sobe direto
// pro Storage (tmp/upload/...) e manda `<campo>__direto` = {path,nome,tipo}. Aqui ele vira req.file/req.files
// como se tivesse vindo no formulário — as rotas de upload não mudam.
function hidrataDireto(campo, multi) {
  return async (req, _res, next) => {
    try {
      const ref = req.body && req.body[campo + '__direto'];
      if (!ref || !USING_SUPABASE) return next();
      const files = [];
      for (const raw of [].concat(ref)) {
        const r = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!/^tmp\/upload\/[\w-]+\/[\w.\-]+$/.test(String(r.path || ''))) { const e = new Error('arquivo inválido'); e.status = 400; throw e; }
        const { data, error } = await supabase.storage.from(BUCKET).download(r.path);
        if (error) throw error;
        const buffer = Buffer.from(await data.arrayBuffer());
        files.push({ fieldname: campo, originalname: r.nome || 'arquivo', mimetype: mimePorNome(r.nome, r.tipo), buffer, size: buffer.length });
        supabase.storage.from(BUCKET).remove([r.path]).catch(() => {});   // temporário: a rota grava a cópia definitiva
      }
      if (multi) req.files = [...(req.files || []), ...files]; else req.file = req.file || files[0];
      next();
    } catch (e) { if (e.status) return _res.status(e.status).json({ erro: e.message }); next(e); }
  };
}
const upload = {
  single: campo => [_multer.single(campo), hidrataDireto(campo, false)],
  array: (campo, max) => [_multer.array(campo, max), hidrataDireto(campo, true)],
};

// ---------- AUTENTICAÇÃO / ROLES ----------
// Sem Supabase (dev/mock) a autenticação é desligada e tudo roda como ADMIN.
const AUTH_ON = USING_SUPABASE;

async function validarToken(token) {
  const r = await fetch(`${process.env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
  });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? u : null;
}
async function requireAuth(req, res, next) {
  if (!AUTH_ON) { req.user = { id: 'dev', email: 'dev@local', role: 'ADMIN' }; return next(); }
  try {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return res.status(401).json({ erro: 'não autenticado' });
    const u = await validarToken(token);
    if (!u) return res.status(401).json({ erro: 'sessão inválida' });
    const prof = await db.getProfile(u.id);
    req.user = { id: u.id, email: u.email, role: (prof && prof.role) || 'OPERACIONAL' };
    next();
  } catch (e) { next(e); }
}
function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ erro: 'acesso restrito ao administrador' });
    next();
  });
}
// Cronograma Diário: ADMIN e CAMPO (Adelino). VISITA (Victor/tablet) não entra.
function requireCronograma(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role === 'ADMIN' || req.user.role === 'CAMPO') return next();
    return res.status(403).json({ erro: 'acesso restrito ao cronograma' });
  });
}

// Config pública para o frontend (a anon key é pública por design)
app.get('/api/config', (_req, res) => res.json({
  auth: AUTH_ON,
  supabaseUrl: process.env.SUPABASE_URL || null,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || null,
}));

// ---------- MATRIZ DE PERMISSÕES (gating por rota) ----------
// ADMIN: tudo. OPERACIONAL: apenas Orçamentos e registro de VT (presença).
app.use('/api/financeiro', requireAdmin);
app.use('/api/dp/kanban', requireAdmin);
app.use('/api/dp/colaborador', requireAdmin);   // ficha, docs, mover, cadastro
app.use('/api/dp/documento', requireAdmin);
app.use('/api/dp/vt/balanco', requireAdmin);     // valores totais p/ PIX/carteirinha
app.use('/api/dp/vt/registro', requireAuth);     // presença de campo (operacional)
app.use('/api/dp/vt/colaboradores', requireAuth);
app.use('/api/dp/vt/semana', requireAuth);       // VT semanal editável
app.use('/api/orcamentos', requireAuth);         // orçamentos & medições (operacional)
app.use('/api/perfil', requireAuth);             // cada usuário edita o próprio perfil
// Gestão v2
app.use('/api/dp/apontamento', requireAuth);     // apontamento de campo (equipe)
app.use('/api/dp/pedreiros-producao', requireAuth);
app.use('/api/dp/fulget-config', requireAuth);         // Apontar produção — Fulget (serviços com valor/m² + 2 equipes)   // lista de quem aparece no Apontar produção
app.use('/api/dp/vale', requireAdmin);           // vale debita caixa — controle admin
app.use('/api/dp/desconto', requireAdmin);       // falta / INSS / outros descontos na folha
app.use('/api/dp/folha-fechamento', requireAdmin);
app.use('/api/dp/folha-fechar', requireAdmin);   // fechamento efetivo (gera recibos, abate vales)
app.use('/api/recibos', requireAdmin);
app.use('/api/obras', requireAdmin);
app.use('/api/bancos', requireAdmin);
app.use('/api/fluxo-caixa', requireAdmin);
app.use('/api/dashboard', requireAdmin);
app.use('/api/documentos', requireAdmin);

// ---------- PERFIL DO USUÁRIO LOGADO ----------
app.get('/api/perfil', async (req, res, next) => {
  try {
    const p = await db.getProfile(req.user.id);
    res.json(p || { id: req.user.id, email: req.user.email, role: req.user.role, nome: null, avatar_url: null });
  } catch (e) { next(e); }
});

app.patch('/api/perfil', async (req, res, next) => {
  try {
    const patch = {};
    if (typeof req.body.nome === 'string' && req.body.nome.trim()) patch.nome = req.body.nome.trim().slice(0, 100);
    if (req.body.avatar_url !== undefined) patch.avatar_url = req.body.avatar_url;
    if (!Object.keys(patch).length) return res.status(400).json({ erro: 'nada para atualizar' });
    res.json(await db.updateProfile(req.user.id, patch));
  } catch (e) { next(e); }
});

app.post('/api/perfil/avatar', upload.single('arquivo'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ erro: 'arquivo é obrigatório' });
    res.json(await db.uploadAvatar(req.user.id, req.file));
  } catch (e) { next(e); }
});

// margem = (contrato - insumos - mão de obra) / contrato
const resumoObra = (o) => {
  const custo = (o.custo_insumos || 0) + (o.custo_mao_obra || 0);
  const lucro = o.valor_contrato - custo;
  const margem = o.valor_contrato ? lucro / o.valor_contrato : 0;
  const m2 = Number(o.metragem_m2) || 0;
  return {
    ...o,
    custo_operacional: custo,
    lucro,
    margem_pct: Math.round(margem * 1000) / 10,
    valor_por_m2: m2 ? Math.round(o.valor_contrato / m2) : 0,
    custo_por_m2: m2 ? Math.round(custo / m2) : 0,
  };
};

// resumo dos alertas de documento de um colaborador (para o card)
const alertaDocs = (docs) => {
  let vencidos = 0, alertas = 0, pendentes = 0, prox = null;
  for (const d of docs) {
    const s = docStatus(d.data_vencimento);
    if (s.nivel === 'vencido') { vencidos++; if (!prox || (d.data_vencimento && d.data_vencimento < prox.data)) prox = { tipo: d.tipo_doc, data: d.data_vencimento, nivel: 'vencido', dias: s.dias }; }
    else if (s.nivel === 'alerta') { alertas++; if (!prox || prox.nivel !== 'vencido') { if (!prox || (d.data_vencimento && d.data_vencimento < prox.data)) prox = { tipo: d.tipo_doc, data: d.data_vencimento, nivel: 'alerta', dias: s.dias }; } }
    else if (s.nivel === 'pendente') pendentes++;
  }
  return { vencidos, alertas, pendentes, prox };
};

// ---------- DP ----------
const DP_STATUS = ['admissao', 'ativo', 'ferias', 'desligamento'];

app.get('/api/dp/kanban', async (_req, res, next) => {
  try {
    const [colaboradores, documentos] = await Promise.all([db.listColaboradores(), db.listDocumentos()]);
    const docsPorColab = {};
    for (const d of documentos) (docsPorColab[d.colaborador_id] ||= []).push(d);
    const colunas = { admissao: [], ativo: [], ferias: [], desligamento: [] };
    for (const c of colaboradores) {
      (colunas[c.status] ||= []).push({ ...c, alerta_docs: alertaDocs(docsPorColab[c.id] || []) });
    }
    res.json(colunas);
  } catch (e) { next(e); }
});

app.post('/api/dp/colaborador', async (req, res, next) => {
  try {
    const { nome, cargo } = req.body;
    if (!nome || !cargo) return res.status(400).json({ erro: 'nome e cargo são obrigatórios' });
    res.status(201).json(await db.createColaborador(req.body));
  } catch (e) { next(e); }
});

app.patch('/api/dp/colaborador/:id', async (req, res, next) => {
  try {
    const patch = {};
    const campos = ['nome', 'apelido', 'cpf', 'rg', 'orgao_emissor_rg', 'pis', 'ctps', 'data_nascimento', 'nacionalidade',
      'pcd', 'primeiro_emprego', 'is_diarista', 'numero_registro', 'escolaridade', 'data_admissao', 'data_demissao',
      'cargo', 'telefone', 'email', 'empresa', 'status_colaborador'];
    for (const k of campos) if (req.body[k] !== undefined) patch[k] = req.body[k] === '' ? null : req.body[k];
    if (!Object.keys(patch).length) return res.status(400).json({ erro: 'nada para atualizar' });
    const c = await db.updateColaborador(req.params.id, patch);
    if (!c) return res.status(404).json({ erro: 'colaborador não encontrado' });
    res.json(c);
  } catch (e) { next(e); }
});
app.post('/api/dp/colaborador/:id/foto', upload.single('foto'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ erro: 'arquivo é obrigatório' });
    res.status(201).json(await db.uploadFotoColaborador(req.params.id, req.file));
  } catch (e) { next(e); }
});
app.get('/api/dp/colaborador/:id', async (req, res, next) => {
  try {
    const c = await db.getColaboradorDetalhe(req.params.id);
    if (!c) return res.status(404).json({ erro: 'colaborador não encontrado' });
    c.documentos = (c.documentos || []).map(d => ({ ...d, status: docStatus(d.data_vencimento) }));
    res.json(c);
  } catch (e) { next(e); }
});

// Upload de documento (CNH/ASO/EPI/comprovante) → Supabase Storage + registro
app.post('/api/dp/colaborador/:id/documento', upload.single('arquivo'), async (req, res, next) => {
  try {
    const { tipo_doc, data_vencimento } = req.body;
    if (!tipo_doc) return res.status(400).json({ erro: 'tipo_doc é obrigatório' });
    const doc = await db.uploadDocumento(req.params.id, { tipo_doc, data_vencimento, file: req.file });
    res.status(201).json({ ...doc, status: docStatus(doc.data_vencimento) });
  } catch (e) { next(e); }
});

// URL assinada temporária para visualizar o arquivo
app.get('/api/dp/documento/:id/url', async (req, res, next) => {
  try {
    const url = await db.getDocumentoUrl(req.params.id);
    if (!url) return res.status(404).json({ erro: 'documento sem arquivo' });
    res.json({ url });
  } catch (e) { next(e); }
});

// ---------- ORÇAMENTOS & MEDIÇÕES ----------
const STATUS_ORC = ['PENDENTE_MEDICAO', 'MEDIDO', 'AGUARDANDO_PROPOSTA', 'PROPOSTA_ENVIADA', 'APROVADO', 'CONCLUIDO', 'CANCELADO'];
// normaliza itens de medição e calcula totais (área × valor unitário)
const prepararItens = (itens) => {
  const lista = Array.isArray(itens) ? itens : [];
  const norm = lista.map(i => {
    const area = Number(i.area_m2) || 0;
    const unit = Number(i.valor_unit) || 0;
    const unidade = ['m2', 'ml', 'm3'].includes(i.unidade) ? i.unidade : 'm2';
    const metragem_minima = Number(i.metragem_minima) || 0;
    const valor_fixo = Number(i.valor_fixo) || 0;
    // abaixo da metragem mínima cobra o valor fixo do serviço (mínimo por causa das máquinas)
    const usaFixo = metragem_minima > 0 && valor_fixo > 0 && area < metragem_minima;
    const total = usaFixo ? valor_fixo : Math.round(area * unit * 100) / 100;
    return { descricao: String(i.descricao || '').slice(0, 4000), area_m2: area, unidade, valor_unit: unit, metragem_minima, valor_fixo, total };
  });
  const valor_total = Math.round(norm.reduce((s, i) => s + i.total, 0) * 100) / 100;
  return { itens: norm, valor_total };
};

app.get('/api/orcamentos', async (_req, res, next) => {
  try {
    const lista = await db.listOrcamentos();
    const resumo = {
      total: lista.length,
      pendentes: lista.filter(o => o.status === 'PENDENTE_MEDICAO').length,
      aprovados: lista.filter(o => o.status === 'APROVADO').length,
      valor_aprovado: Math.round(lista.filter(o => o.status === 'APROVADO').reduce((s, o) => s + Number(o.valor_total || 0), 0) * 100) / 100,
    };
    res.json({ orcamentos: lista, resumo });
  } catch (e) { next(e); }
});

app.get('/api/orcamentos/:id', async (req, res, next) => {
  try {
    const o = await db.getOrcamento(req.params.id);
    if (!o) return res.status(404).json({ erro: 'orçamento não encontrado' });
    res.json(o);
  } catch (e) { next(e); }
});

// Medição de orçamento (multipart: fotos/vídeos de campo)
app.post('/api/orcamentos', upload.array('midias', 15), async (req, res, next) => {
  try {
    const { cliente_nome, cliente_fone, endereco_obra, servico_tipo, data_orcamento, observacoes } = req.body;
    if (!cliente_nome) return res.status(400).json({ erro: 'cliente_nome é obrigatório' });
    let itensRaw = req.body.itens;
    if (typeof itensRaw === 'string') { try { itensRaw = JSON.parse(itensRaw); } catch { itensRaw = []; } }
    const { itens, valor_total } = prepararItens(itensRaw);
    // upload das mídias de campo para o Storage
    const midias = [];
    if (req.files && req.files.length && USING_SUPABASE) {
      for (const f of req.files) {
        const safe = (f.originalname || 'midia').replace(/[^\w.\-]+/g, '_');
        const path = `orcamentos/${Date.now()}_${safe}`;
        const { error } = await supabase.storage.from(BUCKET).upload(path, f.buffer, { contentType: f.mimetype });
        if (!error) {
          const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365);
          midias.push({ nome: f.originalname, url: data?.signedUrl || path, tipo: f.mimetype });
        }
      }
    }
    // Nasce em "A Medir" (PENDENTE_MEDICAO): o admin preenche a parte do cliente e a equipe
    // completa medições/fotos em campo; ao concluir, passa para AGUARDANDO_PROPOSTA.
    const status = STATUS_ORC.includes(req.body.status) ? req.body.status : 'PENDENTE_MEDICAO';
    const novo = await db.createOrcamento({
      cliente_nome, cliente_fone, endereco_obra, servico_tipo, data_orcamento, observacoes,
      observacoes_medicao: req.body.observacoes_medicao || null,
      responsavel_tecnico: req.body.responsavel_tecnico || null, google_maps_link: req.body.google_maps_link || null,
      itens, valor_total, status, midias,
    });
    res.status(201).json({ ...novo, notificacao: `O Orçamento N° ${novo.numero_orcamento} está pronto para desenvolver a proposta!` });
  } catch (e) { next(e); }
});

app.patch('/api/orcamentos/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['cliente_nome', 'cliente_fone', 'endereco_obra', 'servico_tipo', 'data_orcamento', 'observacoes', 'observacoes_medicao', 'responsavel_tecnico', 'google_maps_link']) {
      if (req.body[k] !== undefined) patch[k] = req.body[k];
    }
    if (req.body.status !== undefined) {
      if (!STATUS_ORC.includes(req.body.status)) return res.status(400).json({ erro: 'status inválido' });
      patch.status = req.body.status;
    }
    if (req.body.itens !== undefined) {
      const { itens, valor_total } = prepararItens(req.body.itens);
      patch.itens = itens; patch.valor_total = valor_total;
    }
    // detecta transição para APROVADO (só lança o recebível na virada, sem duplicar)
    let anterior = null;
    if (patch.status === 'APROVADO') { try { anterior = await db.getOrcamento(req.params.id); } catch { } }
    const o = await db.updateOrcamento(req.params.id, patch);
    if (!o) return res.status(404).json({ erro: 'orçamento não encontrado' });
    if (patch.status === 'APROVADO' && (!anterior || anterior.status !== 'APROVADO')) {
      try { await db.lancarRecebivelProposta(o, req.body.hoje); } catch (e) { console.error('[recebivel-proposta]', e); }
    }
    res.json(o);
  } catch (e) { next(e); }
});
app.delete('/api/orcamentos/:id', async (req, res, next) => {
  try { res.json(await db.deleteOrcamento(req.params.id)); }
  catch (e) { next(e); }
});

// ---------- NOTAS FISCAIS (arquivo PDF: empresa > tipo > ano) ----------
const NF_EMPRESAS = ['RB', 'ECO'];
const NF_TIPOS = ['MO', 'MAT']; // Mão de Obra / Materiais
app.get('/api/notas', requireAdmin, async (req, res, next) => {
  try {
    res.json(await db.listNotas({ empresa: req.query.empresa, tipo: req.query.tipo, ano: req.query.ano }));
  } catch (e) { next(e); }
});
app.post('/api/notas', requireAdmin, upload.single('arquivo'), async (req, res, next) => {
  try {
    const { empresa, tipo, ano } = req.body;
    if (!NF_EMPRESAS.includes(empresa)) return res.status(400).json({ erro: 'empresa inválida' });
    if (!NF_TIPOS.includes(tipo)) return res.status(400).json({ erro: 'tipo inválido' });
    const anoN = Number(ano);
    if (!anoN || anoN < 2000 || anoN > 2100) return res.status(400).json({ erro: 'ano inválido' });
    if (!req.file) return res.status(400).json({ erro: 'arquivo é obrigatório' });
    let arquivo_url = null;
    if (USING_SUPABASE) {
      const safe = (req.file.originalname || 'nota.pdf').replace(/[^\w.\-]+/g, '_');
      const path = `notas/${empresa}/${tipo}/${anoN}/${Date.now()}_${safe}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, req.file.buffer, { contentType: req.file.mimetype });
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365);
      arquivo_url = signed?.signedUrl || path;
    }
    const nota = await db.createNota({
      empresa, tipo, ano: anoN, nome: req.body.nome || req.file.originalname || 'Nota fiscal',
      arquivo_url, criado_por: req.user?.email || null,
    });
    res.status(201).json(nota);
  } catch (e) { next(e); }
});
app.delete('/api/notas/:id', requireAdmin, async (req, res, next) => {
  try { res.json(await db.deleteNota(req.params.id)); }
  catch (e) { next(e); }
});

// ---------- DOCUMENTOS EMPRESARIAIS (empresa RB/ECO > pasta > PDFs) ----------
const DOC_EMP_PASTAS = ['CONSTITUTIVOS', 'CERTIDOES', 'OUTROS'];
app.get('/api/docs-empresa', requireAdmin, async (req, res, next) => {
  try { res.json(await db.listDocsEmpresa({ empresa: req.query.empresa, pasta: req.query.pasta })); }
  catch (e) { next(e); }
});
app.post('/api/docs-empresa', requireAdmin, upload.single('arquivo'), async (req, res, next) => {
  try {
    const { empresa, pasta } = req.body;
    if (!NF_EMPRESAS.includes(empresa)) return res.status(400).json({ erro: 'empresa inválida' });
    if (!DOC_EMP_PASTAS.includes(pasta)) return res.status(400).json({ erro: 'pasta inválida' });
    if (!req.file) return res.status(400).json({ erro: 'arquivo é obrigatório' });
    let arquivo_url = null;
    if (USING_SUPABASE) {
      const safe = (req.file.originalname || 'doc.pdf').replace(/[^\w.\-]+/g, '_');
      const path = `docs-empresa/${empresa}/${pasta}/${Date.now()}_${safe}`;
      const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, req.file.buffer, { contentType: req.file.mimetype });
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365);
      arquivo_url = signed?.signedUrl || path;
    }
    res.status(201).json(await db.createDocEmpresa({
      empresa, pasta, nome: req.body.nome || req.file.originalname || 'Documento',
      arquivo_url, criado_por: req.user?.email || null,
    }));
  } catch (e) { next(e); }
});
app.delete('/api/docs-empresa/:id', requireAdmin, async (req, res, next) => {
  try { res.json(await db.deleteDocEmpresa(req.params.id)); }
  catch (e) { next(e); }
});

// ---------- LEADS — entrada automática do formulário instantâneo da Meta ----------
// GET: verificação do webhook pela Meta (hub.challenge). POST: evento `leadgen` assinado com o App Secret.
app.get('/api/webhooks/meta-leads', (req, res) => {
  const ch = verificarDesafio(req.query);
  return ch ? res.status(200).send(ch) : res.sendStatus(403);
});
app.post('/api/webhooks/meta-leads', async (req, res) => {
  if (!assinaturaValida(req.rawBody, req.get('x-hub-signature-256'))) return res.sendStatus(401);
  try {
    for (const entry of req.body?.entry || []) {
      for (const ch of entry.changes || []) {
        if (ch.field !== 'leadgen' || !ch.value?.leadgen_id) continue;
        const r = await db.importarLead(leadParaRegistro(await buscarLead(ch.value.leadgen_id)));
        console.log('[meta-leads]', ch.value.leadgen_id, r.criado ? 'criado ' + r.lead.id : r.motivo);
      }
    }
    res.sendStatus(200);
  } catch (e) {
    console.error('[meta-leads] falhou', e.message);
    res.sendStatus(500);   // a Meta reenvia; externo_id único evita duplicar
  }
});

// Agendamento da Vercel (a cada 10 min): puxa os leads novos dos últimos 2 dias.
// Exige CRON_SECRET (a Vercel manda "Authorization: Bearer <CRON_SECRET>") — sem ele, recusa: evita consultas de fora na conta da Meta.
app.get('/api/cron/meta-leads', async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || (req.headers.authorization || '') !== `Bearer ${secret}`) return res.status(401).json({ erro: 'não autorizado' });
  if (!META_LEADS_ON) return res.json({ ok: false, motivo: 'integração Meta não configurada' });
  try {
    const r = await sincronizarLeadsMeta(2);
    console.log(`[cron-meta-leads] encontrados=${r.encontrados} novos=${r.novos}`);
    res.json({ ok: true, ...r });
  } catch (e) { console.error('[cron-meta-leads] falhou', e.message); res.status(500).json({ ok: false, motivo: e.message }); }
});

// ---------- LEADS (comercial) ----------
const LEAD_ORIGENS = ['GOOGLE', 'META', 'INSTAGRAM', 'INDICACAO', 'PARCEIRO'];
const LEAD_STATUS = ['MARCAR_VISITA', 'VISITA_AGENDADA', 'EM_NEGOCIACAO', 'EM_ESPERA', 'FECHADO', 'EM_EXECUCAO', 'OBRA_CONCLUIDA', 'PERDIDO'];
const LEAD_PAGTO = ['PENDENTE', 'CONCLUIDO'];
app.use('/api/leads', requireAdmin);
// Busca na Meta os leads dos últimos N dias que ainda não estão aqui (externo_id único → não duplica)
async function sincronizarLeadsMeta(dias) {
  const lista = await listarLeadsRecentes(Math.floor(Date.now() / 1000) - dias * 86400);
  let novos = 0;
  for (const { ml, form } of lista) if ((await db.importarLead(leadParaRegistro(ml, form))).criado) novos++;
  return { encontrados: lista.length, novos };
}
app.post('/api/leads/sincronizar-meta', async (req, res, next) => {
  try {
    if (!META_LEADS_ON) return res.status(503).json({ erro: 'Integração com a Meta não configurada (META_PAGE_ID / META_PAGE_TOKEN).' });
    const dias = Math.min(90, Math.max(1, Number(req.body?.dias) || 30));
    res.json({ ok: true, ...(await sincronizarLeadsMeta(dias)) });
  } catch (e) { next(e); }
});
app.get('/api/leads', async (req, res, next) => {
  try { res.json(await db.listLeads({ origem: req.query.origem, status: req.query.status })); }
  catch (e) { next(e); }
});
// "Data que chegou o lead" (AAAA-MM-DD) vira criado_em ao meio-dia de Brasília (não pula de dia por fuso)
const leadCriadoEm = d => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d + 'T12:00:00-03:00' : null);
app.post('/api/leads', async (req, res, next) => {
  try {
    const { nome, origem } = req.body;
    if (!nome) return res.status(400).json({ erro: 'nome é obrigatório' });
    if (origem && !LEAD_ORIGENS.includes(origem)) return res.status(400).json({ erro: 'origem inválida' });
    res.status(201).json(await db.createLead({
      nome, telefone: req.body.telefone || null, origem: origem || null,
      servico: req.body.servico || null, responsavel: req.body.responsavel || null,
      endereco: req.body.endereco || null, data_inicio: req.body.data_inicio || null,
      situacao_pagamento: LEAD_PAGTO.includes(req.body.situacao_pagamento) ? req.body.situacao_pagamento : 'PENDENTE',
      observacao: req.body.observacao || null,
      status: LEAD_STATUS.includes(req.body.status) ? req.body.status : 'MARCAR_VISITA',
      ...(leadCriadoEm(req.body.data_entrada) ? { criado_em: leadCriadoEm(req.body.data_entrada) } : {}),
    }));
  } catch (e) { next(e); }
});
app.patch('/api/leads/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['nome', 'telefone', 'servico', 'observacao', 'responsavel', 'endereco', 'data_inicio']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (leadCriadoEm(req.body.data_entrada)) patch.criado_em = leadCriadoEm(req.body.data_entrada);
    if (req.body.origem !== undefined) {
      if (req.body.origem && !LEAD_ORIGENS.includes(req.body.origem)) return res.status(400).json({ erro: 'origem inválida' });
      patch.origem = req.body.origem;
    }
    if (req.body.situacao_pagamento !== undefined) {
      if (!LEAD_PAGTO.includes(req.body.situacao_pagamento)) return res.status(400).json({ erro: 'situação de pagamento inválida' });
      patch.situacao_pagamento = req.body.situacao_pagamento;
    }
    if (req.body.status !== undefined) {
      if (!LEAD_STATUS.includes(req.body.status)) return res.status(400).json({ erro: 'status inválido' });
      patch.status = req.body.status;
    }
    let l = await db.updateLead(req.params.id, patch);
    if (!l) return res.status(404).json({ erro: 'lead não encontrado' });
    // Automação: lead "Negócio fechado" cria Cliente + Obra (uma única vez)
    let conversao = null;
    if (l.status === 'FECHADO' && !l.obra_id) {
      try {
        const { cliente, obra } = await db.converterLead(l);
        l = await db.updateLead(l.id, { cliente_id: cliente ? cliente.id : null, obra_id: obra ? obra.id : null }) || l;
        conversao = { cliente_nome: cliente ? cliente.nome : null, obra_id: obra ? obra.id : null };
      } catch (convErr) { console.error('[converterLead]', convErr); }
    }
    res.json({ ...l, conversao });
  } catch (e) { next(e); }
});
app.delete('/api/leads/:id', async (req, res, next) => {
  try { res.json(await db.deleteLead(req.params.id)); }
  catch (e) { next(e); }
});

// ---------- CLIENTES ----------
app.use('/api/clientes', requireAdmin);
app.get('/api/clientes', async (req, res, next) => {
  try { res.json(await db.listClientes({ q: req.query.q })); }
  catch (e) { next(e); }
});
app.post('/api/clientes', async (req, res, next) => {
  try {
    const { nome } = req.body;
    if (!nome) return res.status(400).json({ erro: 'nome é obrigatório' });
    res.status(201).json(await db.createCliente({
      nome, razao_social: req.body.razao_social || null, telefone: req.body.telefone || null, endereco: req.body.endereco || null,
      origem: req.body.origem || null, responsavel: req.body.responsavel || null,
      observacao: req.body.observacao || null,
    }));
  } catch (e) { next(e); }
});
app.patch('/api/clientes/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['nome', 'razao_social', 'telefone', 'endereco', 'origem', 'responsavel', 'observacao']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    const c = await db.updateCliente(req.params.id, patch);
    if (!c) return res.status(404).json({ erro: 'cliente não encontrado' });
    res.json(c);
  } catch (e) { next(e); }
});
app.delete('/api/clientes/:id', async (req, res, next) => {
  try { res.json(await db.deleteCliente(req.params.id)); }
  catch (e) { next(e); }
});

// ---------- GEFIP (Ano > Mês > Obra > PDFs, com download .zip por obra) ----------
app.use('/api/gefip', requireAdmin);
// pastas: sem ?mes → pastas de mês (obra null); com ?mes → pastas de obra daquele mês
app.get('/api/gefip/pastas', async (req, res, next) => {
  try {
    const { ano, mes } = req.query;
    const pastas = await db.listGefipPastas({ ano, mes: mes || null });
    res.json(mes ? pastas.filter(p => p.obra) : pastas.filter(p => !p.obra));
  } catch (e) { next(e); }
});
app.post('/api/gefip/pasta', async (req, res, next) => {
  try {
    const { ano, mes } = req.body;
    if (!Number(ano) || !mes) return res.status(400).json({ erro: 'ano e mes são obrigatórios' });
    res.status(201).json(await db.createGefipPasta({ ano: Number(ano), mes: String(mes), obra: req.body.obra ? String(req.body.obra) : null }));
  } catch (e) { next(e); }
});
app.delete('/api/gefip/pasta/:id', async (req, res, next) => {
  try { res.json(await db.deleteGefipPasta(req.params.id)); }
  catch (e) { next(e); }
});
app.get('/api/gefip/docs', async (req, res, next) => {
  try { res.json(await db.listGefipDocs({ ano: req.query.ano, mes: req.query.mes, obra: req.query.obra, geral: req.query.geral === '1' })); }
  catch (e) { next(e); }
});
// URL assinada p/ upload DIRETO do navegador pro Storage (arquivos grandes: a Vercel limita o corpo do request a ~4,5 MB)
app.post('/api/upload-direto', requireAuth, async (req, res, next) => {
  try {
    if (!USING_SUPABASE) return res.status(400).json({ erro: 'armazenamento indisponível' });
    const tipo = mimePorNome(req.body.nome, req.body.tipo);
    if (!Object.values(MIME_EXT).includes(tipo)) return res.status(415).json({ erro: 'só PDF ou imagem (PNG/JPG/WEBP)' });
    const safe = String(req.body.nome || 'arquivo').replace(/[^\w.\-]+/g, '_').slice(-80) || 'arquivo';
    const path = `tmp/upload/${randomUUID()}/${safe}`;
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error) throw error;
    res.json({ path, signedUrl: data.signedUrl, tipo });
  } catch (e) { next(e); }
});
app.post('/api/gefip/upload-url', async (req, res, next) => {
  try {
    if (!USING_SUPABASE) return res.status(400).json({ erro: 'armazenamento indisponível' });
    const { ano, mes } = req.body;
    const obra = req.body.obra ? String(req.body.obra) : null;
    if (!Number(ano) || !mes) return res.status(400).json({ erro: 'ano e mes são obrigatórios' });
    const safe = (req.body.nome || 'doc.pdf').replace(/[^\w.\-]+/g, '_');
    const pastaObra = obra ? String(obra).replace(/[^\w.\-]+/g, '_') : '_gerais';
    const arquivo_path = `gefip/${Number(ano)}/${mes}/${pastaObra}/${Date.now()}_${safe}`;
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(arquivo_path);
    if (error) throw error;
    res.json({ arquivo_path, signedUrl: data.signedUrl, token: data.token });
  } catch (e) { next(e); }
});
app.post('/api/gefip/doc', upload.single('arquivo'), async (req, res, next) => {
  try {
    const { ano, mes } = req.body;
    const obra = req.body.obra ? String(req.body.obra) : null;   // sem obra = documento GERAL do mês
    if (!Number(ano) || !mes) return res.status(400).json({ erro: 'ano e mes são obrigatórios' });
    let arquivo_url = null, arquivo_path = null, nomeArq = req.body.nome || 'Documento';
    if (req.body.arquivo_path) {
      // arquivo JÁ enviado direto pro Storage (fluxo novo, sem limite de tamanho da Vercel)
      arquivo_path = String(req.body.arquivo_path);
      if (USING_SUPABASE) {
        const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(arquivo_path, 60 * 60 * 24 * 365);
        arquivo_url = signed?.signedUrl || arquivo_path;
      }
    } else {
      // fluxo antigo (arquivo pequeno via multipart)
      if (!req.file) return res.status(400).json({ erro: 'arquivo é obrigatório' });
      nomeArq = req.body.nome || req.file.originalname || 'Documento';
      if (USING_SUPABASE) {
        const safe = (req.file.originalname || 'doc.pdf').replace(/[^\w.\-]+/g, '_');
        const pastaObra = obra ? String(obra).replace(/[^\w.\-]+/g, '_') : '_gerais';
        arquivo_path = `gefip/${Number(ano)}/${mes}/${pastaObra}/${Date.now()}_${safe}`;
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(arquivo_path, req.file.buffer, { contentType: req.file.mimetype });
        if (upErr) throw upErr;
        const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(arquivo_path, 60 * 60 * 24 * 365);
        arquivo_url = signed?.signedUrl || arquivo_path;
      }
    }
    res.status(201).json(await db.createGefipDoc({
      ano: Number(ano), mes: String(mes), obra,
      nome: nomeArq, arquivo_path, arquivo_url,
      criado_por: req.user?.email || null,
    }));
  } catch (e) { next(e); }
});
// Aloca um documento GERAL do mês em uma ou mais obras (copia a referência do mesmo arquivo)
app.post('/api/gefip/alocar', async (req, res, next) => {
  try {
    const { doc_id, obras } = req.body;
    if (!doc_id || !Array.isArray(obras) || !obras.length) return res.status(400).json({ erro: 'doc_id e obras são obrigatórios' });
    const src = await db.getGefipDoc(doc_id);
    if (!src) return res.status(404).json({ erro: 'documento não encontrado' });
    // obras existentes do mês (para não criar em obra inexistente)
    const validas = new Set((await db.listGefipPastas({ ano: src.ano, mes: src.mes })).filter(p => p.obra).map(p => p.obra));
    const existentes = await db.listGefipDocs({ ano: src.ano, mes: src.mes });
    let criados = 0;
    for (const obra of obras) {
      const o = String(obra);
      if (!validas.has(o)) continue;
      // evita duplicar: mesmo arquivo já nessa obra
      if (existentes.some(d => d.obra === o && d.arquivo_path === src.arquivo_path)) continue;
      await db.createGefipDoc({ ano: src.ano, mes: src.mes, obra: o, nome: src.nome, arquivo_path: src.arquivo_path, arquivo_url: src.arquivo_url, criado_por: src.criado_por });
      criados++;
    }
    res.json({ ok: true, criados });
  } catch (e) { next(e); }
});
app.delete('/api/gefip/doc/:id', async (req, res, next) => {
  try { res.json(await db.deleteGefipDoc(req.params.id)); }
  catch (e) { next(e); }
});
// Baixa TODOS os PDFs de uma obra num único .zip
app.get('/api/gefip/zip', async (req, res, next) => {
  try {
    const { ano, mes, obra } = req.query;
    if (!ano || !mes || !obra) return res.status(400).json({ erro: 'ano, mes e obra são obrigatórios' });
    const docs = await db.listGefipDocs({ ano, mes, obra });
    if (!docs.length) return res.status(404).json({ erro: 'nenhum documento nesta obra' });
    if (!USING_SUPABASE) return res.status(400).json({ erro: 'download .zip indisponível no modo local' });
    const files = [];
    for (const d of docs) {
      if (!d.arquivo_path) continue;
      const { data, error } = await supabase.storage.from(BUCKET).download(d.arquivo_path);
      if (error || !data) continue;
      const buf = Buffer.from(await data.arrayBuffer());
      files.push({ name: d.nome || 'documento.pdf', data: buf });
    }
    if (!files.length) return res.status(404).json({ erro: 'não foi possível baixar os arquivos' });
    const zip = createZip(files);
    const nomeZip = `GEFIP_${ano}_${mes}_${String(obra).replace(/[^\w.\-]+/g, '_')}.zip`;
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${nomeZip}"`);
    res.send(zip);
  } catch (e) { next(e); }
});

// ---------- BOLETOS + PAGAMENTO DIÁRIO (financeiro; valores em REAIS -> centavos) ----------
const cents = (v) => Math.round((Number(v) || 0) * 100);
const CAT_GASTO = ['ALIMENTACAO', 'JANTAR', 'SUPERMERCADO', 'COMBUSTIVEL', 'FRETE', 'MULTA', 'VALE_TRANSPORTE', 'CONSERTO_MAQUINA', 'LOCACAO_MAQUINA', 'FERRAMENTAS_MAQUINARIO', 'MANUTENCAO_CARRO', 'FORNECEDOR', 'FOLHA', 'FERIAS', 'DECIMO_TERCEIRO', 'IMPOSTO', 'INSUMO', 'DIARIA_PEDREIRO', 'DIARIA_SERVENTE', 'DIARIA', 'GRATIFICACAO_SERVENTE', 'GRATIFICACAO_PEDREIRO', 'DESPESA_FUNCIONARIO', 'DESPESAS_LOJA', 'MIDIA', 'EDVARD', 'GILSON', 'DEBORA', 'VALE', 'ENTRADA_OBRA_AVULSA', 'OUTRO'];
const FORMAS_PAG = ['PIX', 'TED_DOC', 'DINHEIRO', 'BOLETO', 'CHEQUE', 'CARTAO', 'OUTRO'];
const formaPag = v => (FORMAS_PAG.includes(v) ? v : null);
const obraIdOuNull = v => (/^[0-9a-f-]{36}$/i.test(v || '') ? v : null);   // obra (opcional) da saída — custo direto por serviço
// Administrativo (não vai a campo): fora do Cronograma Diário e do Vale-Transporte
const isAdminCargo = cg => /ADMINISTR|ESCRIT|FINANC|GERENT|\bRH\b|SECRET/i.test(String(cg || ''));
// administrativos que mesmo assim entram no Cronograma (p/ lançar falta) — pedido da Maressa 27/11: Victor Augusto
const CRONOGRAMA_ADMIN_INCLUI = new Set(['fdbf36b8-2e92-4254-b649-8ae3dc655397']);
const EMP_VALID = ['RB_PISOS', 'ECO_PISOS'];
async function subirComprovante(prefixo, id, file) {
  if (!file || !USING_SUPABASE) return null;
  const safe = (file.originalname || 'comprovante').replace(/[^\w.\-]+/g, '_');
  const path = `comprovantes/${prefixo}/${id}_${Date.now()}_${safe}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file.buffer, { contentType: file.mimetype });
  if (error) throw error;
  const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365);
  return data?.signedUrl || path;
}

app.use('/api/boletos', requireAdmin);
app.get('/api/boletos', async (req, res, next) => {
  try { res.json(await db.listBoletos({ status: req.query.status, mes: req.query.mes })); }
  catch (e) { next(e); }
});
app.post('/api/boletos', async (req, res, next) => {
  try {
    const { descricao, vencimento } = req.body;
    if (!descricao) return res.status(400).json({ erro: 'descrição é obrigatória' });
    if (!vencimento) return res.status(400).json({ erro: 'vencimento é obrigatório' });
    res.status(201).json(await db.createBoleto({
      descricao, fornecedor: req.body.fornecedor || null, vencimento,
      valor: cents(req.body.valor), categoria: CAT_GASTO.includes(req.body.categoria) ? req.body.categoria : 'OUTRO',
      categoria_custom: req.body.categoria === 'OUTRO' ? (req.body.categoria_custom || null) : null,
      empresa: EMP_VALID.includes(req.body.empresa) ? req.body.empresa : null,
      forma_pagamento: formaPag(req.body.forma_pagamento),
      obra_id: obraIdOuNull(req.body.obra_id),
      pago: false,
    }));
  } catch (e) { next(e); }
});
app.patch('/api/boletos/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['descricao', 'fornecedor', 'vencimento', 'data_pagamento']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (req.body.obra_id !== undefined) patch.obra_id = obraIdOuNull(req.body.obra_id);
    if (req.body.valor !== undefined) patch.valor = cents(req.body.valor);
    if (req.body.categoria !== undefined) { patch.categoria = CAT_GASTO.includes(req.body.categoria) ? req.body.categoria : 'OUTRO'; patch.categoria_custom = patch.categoria === 'OUTRO' ? (req.body.categoria_custom || null) : null; }
    if (req.body.empresa !== undefined) patch.empresa = EMP_VALID.includes(req.body.empresa) ? req.body.empresa : null;
    if (req.body.forma_pagamento !== undefined) patch.forma_pagamento = formaPag(req.body.forma_pagamento);
    if (req.body.pago !== undefined) { patch.pago = !!req.body.pago; if (patch.pago && !patch.data_pagamento) patch.data_pagamento = new Date().toISOString().slice(0, 10); }
    const b = await db.updateBoleto(req.params.id, patch);
    if (!b) return res.status(404).json({ erro: 'boleto não encontrado' });
    res.json(b);
  } catch (e) { next(e); }
});
app.post('/api/boletos/:id/comprovante', upload.single('arquivo'), async (req, res, next) => {
  try {
    const url = await subirComprovante('boletos', req.params.id, req.file);
    const b = await db.updateBoleto(req.params.id, { comprovante_url: url, pago: true, data_pagamento: new Date().toISOString().slice(0, 10) });
    if (!b) return res.status(404).json({ erro: 'boleto não encontrado' });
    res.json(b);
  } catch (e) { next(e); }
});
app.delete('/api/boletos/:id', async (req, res, next) => {
  try { res.json(await db.deleteBoleto(req.params.id)); }
  catch (e) { next(e); }
});
// Transformar um boleto já lançado em pagamento fixo mensal
app.post('/api/boletos/:id/fixar', async (req, res, next) => {
  try { res.json(await db.fixarBoleto(req.params.id)); }
  catch (e) { if (e.status) return res.status(e.status).json({ erro: e.message }); next(e); }
});

// ---- PAGAMENTOS FIXOS MENSAIS ----
app.use('/api/fixos', requireAdmin);
const diaMes = d => { const n = parseInt(d, 10); return Number.isFinite(n) ? Math.min(Math.max(1, n), 31) : 5; };
app.get('/api/fixos', async (_req, res, next) => {
  try { res.json(await db.listFixos()); } catch (e) { next(e); }
});
app.post('/api/fixos', async (req, res, next) => {
  try {
    const { descricao } = req.body;
    if (!descricao) return res.status(400).json({ erro: 'descrição é obrigatória' });
    res.status(201).json(await db.createFixo({
      descricao, fornecedor: req.body.fornecedor || null,
      valor: cents(req.body.valor), dia_vencimento: diaMes(req.body.dia_vencimento),
      categoria: CAT_GASTO.includes(req.body.categoria) ? req.body.categoria : 'OUTRO',
      categoria_custom: req.body.categoria === 'OUTRO' ? (req.body.categoria_custom || null) : null,
      forma_pagamento: formaPag(req.body.forma_pagamento),
      observacao: req.body.observacao || null, ativo: req.body.ativo === undefined ? true : !!req.body.ativo,
    }));
  } catch (e) { next(e); }
});
app.patch('/api/fixos/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['descricao', 'fornecedor', 'observacao']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (req.body.valor !== undefined) patch.valor = cents(req.body.valor);
    if (req.body.dia_vencimento !== undefined) patch.dia_vencimento = diaMes(req.body.dia_vencimento);
    if (req.body.categoria !== undefined) { patch.categoria = CAT_GASTO.includes(req.body.categoria) ? req.body.categoria : 'OUTRO'; patch.categoria_custom = req.body.categoria === 'OUTRO' ? (req.body.categoria_custom || null) : null; }
    if (req.body.forma_pagamento !== undefined) patch.forma_pagamento = formaPag(req.body.forma_pagamento);
    if (req.body.ativo !== undefined) patch.ativo = !!req.body.ativo;
    const fixo = await db.updateFixo(req.params.id, patch);
    // editar o fixo corrige também os boletos dele ainda não pagos (deste mês em diante)
    if (req.body.aplicar_pendentes) {
      const comp = /^\d{4}-\d{2}$/.test(req.body.competencia_min || '') ? req.body.competencia_min : new Date().toISOString().slice(0, 7);
      const r = await db.aplicarFixoNosPendentes(req.params.id, comp, req.body.exceto_boleto || null);
      return res.json({ ...fixo, boletos_atualizados: r.atualizados });
    }
    res.json(fixo);
  } catch (e) { next(e); }
});
app.delete('/api/fixos/:id', async (req, res, next) => {
  try { res.json(await db.deleteFixo(req.params.id)); } catch (e) { next(e); }
});
app.post('/api/fixos/gerar', async (req, res, next) => {
  try {
    const comp = (req.body.competencia || req.body.hoje || new Date().toISOString().slice(0, 10)).slice(0, 7);
    res.json(await db.gerarFixosDoMes(comp));
  } catch (e) { next(e); }
});

app.use('/api/pagamento-diario', requireAdmin);
app.get('/api/pagamento-diario', async (req, res, next) => {
  try {
    const r = await db.pagamentoDiario(req.query.data || new Date().toISOString().slice(0, 10));
    // soma o saldo REAL do Sicoob (ao vivo) ao Saldo de Caixa — mesma base do Bancos & Fluxo
    try { const sic = await saldoPrincipalCentavos(); r.resumo.saldo_caixa = (r.resumo.saldo_caixa || 0) + (sic || 0); r.resumo.saldo_final = r.resumo.saldo_caixa - (r.resumo.pago || 0); } catch (_) {}
    res.json(r);
  } catch (e) { next(e); }
});
// Busca de lançamento/boleto em TODAS as datas (barra de busca do Pagamento Diário).
// `cats` = códigos de categoria que casaram com o texto no front (ex.: "locação" → LOCACAO_MAQUINA).
app.get('/api/pagamento-diario/busca', async (req, res, next) => {
  try {
    const cats = String(req.query.cats || '').split(',').map(s => s.trim()).filter(c => CAT_GASTO.includes(c));
    res.json(await db.buscarPagamentos(req.query.q || '', cats));
  } catch (e) { next(e); }
});
app.get('/api/gastos/resumo', requireAdmin, async (req, res, next) => {
  try {
    let { desde, ate, mes } = req.query;
    const ultimoDiaMes = ym => { const [y, mm] = ym.split('-').map(Number); return ym + '-' + String(new Date(y, mm, 0).getDate()).padStart(2, '0'); };
    if ((!desde || !ate) && mes) { desde = mes + '-01'; ate = ultimoDiaMes(mes); }
    if (!desde || !ate) { const m = new Date().toISOString().slice(0, 7); desde = m + '-01'; ate = ultimoDiaMes(m); }
    res.json(await db.gastosPorCategoria(desde, ate));
  } catch (e) { next(e); }
});
// Itens de uma categoria no período (para ver/imprimir tudo de uma categoria)
app.get('/api/gastos/detalhe', requireAdmin, async (req, res, next) => {
  try {
    let { desde, ate, mes, categoria, busca } = req.query;
    if (!categoria && !(busca && busca.trim().length >= 2)) return res.status(400).json({ erro: 'categoria ou busca (2+ letras) é obrigatória' });
    const ultimoDiaMes = ym => { const [y, mm] = ym.split('-').map(Number); return ym + '-' + String(new Date(y, mm, 0).getDate()).padStart(2, '0'); };
    if ((!desde || !ate) && mes) { desde = mes + '-01'; ate = ultimoDiaMes(mes); }
    if (!desde || !ate) { const m = new Date().toISOString().slice(0, 7); desde = m + '-01'; ate = ultimoDiaMes(m); }
    res.json(await db.gastosDetalhe(desde, ate, categoria, busca));
  } catch (e) { next(e); }
});

// ---------- CRONOGRAMA DIÁRIO (funções/diárias editáveis + alocação por obra/dia) ----------
app.use('/api/cronograma', requireCronograma);
app.get('/api/cronograma/funcoes', async (_req, res, next) => {
  try { res.json(await db.listFuncoes()); }
  catch (e) { next(e); }
});
app.post('/api/cronograma/funcao', async (req, res, next) => {
  try {
    if (!req.body.nome) return res.status(400).json({ erro: 'nome é obrigatório' });
    res.status(201).json(await db.createFuncao({ nome: req.body.nome, valor: cents(req.body.valor) }));
  } catch (e) { next(e); }
});
app.patch('/api/cronograma/funcao/:id', async (req, res, next) => {
  try {
    const patch = {};
    if (req.body.nome !== undefined) patch.nome = req.body.nome;
    if (req.body.valor !== undefined) patch.valor = cents(req.body.valor);
    const f = await db.updateFuncao(req.params.id, patch);
    if (!f) return res.status(404).json({ erro: 'função não encontrada' });
    res.json(f);
  } catch (e) { next(e); }
});
app.delete('/api/cronograma/funcao/:id', async (req, res, next) => {
  try { res.json(await db.deleteFuncao(req.params.id)); }
  catch (e) { next(e); }
});
// dias trabalhados por colaborador num período (para preencher o Vale-Transporte)
app.get('/api/cronograma/dias-trabalhados', async (req, res, next) => {
  try {
    const { desde, ate } = req.query;
    if (!desde || !ate) return res.status(400).json({ erro: 'desde e ate são obrigatórios' });
    const alocs = await db.listAlocacoes({ desde, ate });
    const porColaborador = {};
    for (const a of alocs) {
      if (!a.colaborador_id) continue;
      (porColaborador[a.colaborador_id] ||= new Set()).add(a.data);
    }
    const dias = {};
    for (const [id, set] of Object.entries(porColaborador)) dias[id] = set.size;
    res.json({ desde, ate, porColaborador: dias });
  } catch (e) { next(e); }
});
// Relatório da semana: presença/falta por colaborador (para conferir Vale-Transporte)
app.get('/api/cronograma/relatorio', async (req, res, next) => {
  try {
    const ate = req.query.ate || new Date().toISOString().slice(0, 10);
    let desde = req.query.desde;
    if (!desde) { const d = new Date(ate + 'T00:00:00'); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); desde = d.toISOString().slice(0, 10); } // segunda-feira da semana
    const [alocs, faltas, colaboradores] = await Promise.all([
      db.listAlocacoes({ desde, ate }), db.listFaltasRange(desde, ate), db.listColaboradores(),
    ]);
    const dias = []; { const s = new Date(desde + 'T00:00:00'), e = new Date(ate + 'T00:00:00'); for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) dias.push(d.toISOString().slice(0, 10)); }
    const nomeMap = Object.fromEntries((colaboradores || []).map(c => [c.id, c]));
    const linhas = {};
    const get = (id) => (linhas[id] ||= { colaborador_id: id, nome: (nomeMap[id] && nomeMap[id].nome) || '—', is_diarista: !!(nomeMap[id] && nomeMap[id].is_diarista), dias: {}, presencas: 0, faltas: 0, atestados: 0 });
    for (const a of alocs) {
      if (!a.colaborador_id) continue;
      const L = get(a.colaborador_id);
      if (L.dias[a.data]) continue;
      // Obra/função "ATESTADO" → dia de atestado (A): faltou mas com atestado (recebe a diária). Não conta como presença nem falta.
      const atest = /ATESTADO/i.test((a.obra_nome || '') + ' ' + (a.funcao || ''));
      L.dias[a.data] = { status: atest ? 'A' : 'P', obra: a.obra_nome || null, funcao: a.funcao || null };
      if (atest) L.atestados++; else L.presencas++;
    }
    for (const f of faltas) { if (!f.colaborador_id) continue; const L = get(f.colaborador_id); const cur = L.dias[f.data_lancamento]; if (cur) continue; L.dias[f.data_lancamento] = { status: 'F' }; L.faltas++; }
    const arr = Object.values(linhas).sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt', { sensitivity: 'base' }));
    res.json({ desde, ate, dias, linhas: arr });
  } catch (e) { next(e); }
});
// quadro do dia: obras + colaboradores + alocações
app.get('/api/cronograma', async (req, res, next) => {
  try {
    const data = req.query.data || new Date().toISOString().slice(0, 10);
    const [obras, colaboradores, alocacoes, faltasRaw] = await Promise.all([
      db.listObras(), db.listColaboradores(), db.listAlocacoes({ data }), db.listFaltas(data),
    ]);
    // Cronograma do Adelino: só Raspagem fica de fora. Limpeza e as demais (Fulget/Concreto/Cimento) aparecem.
    const FORA_CRONOGRAMA = ['RASPAGEM'];   // só Raspagem fica fora; Limpeza aparece no cronograma
    // obra concluída no painel de execução (liquidado) CONTINUA no Cronograma até a Joana marcar "concluída" lá (cronograma_concluida)
    const obrasAtivas = (obras || []).filter(o => !FORA_CRONOGRAMA.includes(o.categoria_servico) && !(o.coluna_kanban === 'liquidado' && o.cronograma_concluida))
      .map(o => ({ id: o.id, cliente: o.cliente, endereco: o.endereco, responsavel: o.responsavel || o.equipe_responsavel || null, cor: o.cor || null, concluida: !!o.cronograma_concluida }));
    const nomeMap = Object.fromEntries((colaboradores || []).map(c => [c.id, c.nome]));
    const colabs = (colaboradores || [])
      .filter(c => (c.status_colaborador || 'ATIVO') !== 'DESLIGADO' && (!isAdminCargo(c.cargo) || CRONOGRAMA_ADMIN_INCLUI.has(c.id)))   // administrativo não vai pro cronograma (exceto os da lista)
      .map(c => ({ id: c.id, nome: c.nome, cargo: c.cargo, is_diarista: c.is_diarista || false, status_colaborador: c.status_colaborador || 'ATIVO' }))
      .sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
    const faltas = (faltasRaw || []).map(f => ({ id: f.id, colaborador_id: f.colaborador_id, colaborador_nome: nomeMap[f.colaborador_id] || '—', valor: f.valor, observacao: f.observacao || null }));
    const total = alocacoes.reduce((s, a) => s + (a.valor_diaria || 0), 0);
    res.json({ data, obras: obrasAtivas, colaboradores: colabs, alocacoes, faltas, total });
  } catch (e) { next(e); }
});
// "+ Adicionar diarista" do Cronograma: CAMPO (Adelino) também cadastra — só diarista, só os campos do cadastro rápido
app.post('/api/cronograma/diarista', async (req, res, next) => {
  try {
    const b = req.body || {};
    const nome = String(b.nome || '').trim(), cargo = String(b.cargo || '').trim();
    if (!nome || !cargo) return res.status(400).json({ erro: 'nome e função são obrigatórios' });
    res.status(201).json(await db.createColaborador({
      nome, cargo, cpf: b.cpf || null, telefone: b.telefone || null,
      empresa: EMP_VALID.includes(b.empresa) ? b.empresa : 'RB_PISOS',
      status_colaborador: ['DIARIA', 'ATIVO'].includes(b.status_colaborador) ? b.status_colaborador : 'DIARIA',
      data_admissao: /^\d{4}-\d{2}-\d{2}$/.test(b.data_admissao || '') ? b.data_admissao : null,
      is_diarista: true,
    }));
  } catch (e) { next(e); }
});
app.post('/api/cronograma/alocacao', async (req, res, next) => {
  try {
    const { data, colaborador_id } = req.body;
    if (!data || !colaborador_id) return res.status(400).json({ erro: 'data e colaborador são obrigatórios' });
    res.status(201).json(await db.createAlocacao({
      data, colaborador_id, colaborador_nome: req.body.colaborador_nome || null,
      obra_id: req.body.obra_id || null, obra_nome: req.body.obra_nome || null,
      funcao: req.body.funcao || null, valor_diaria: cents(req.body.valor_diaria),
      observacao: req.body.observacao || null,
    }));
  } catch (e) { next(e); }
});
app.patch('/api/cronograma/alocacao/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['obra_id', 'obra_nome', 'funcao', 'colaborador_id', 'colaborador_nome', 'data', 'observacao']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (req.body.valor_diaria !== undefined) patch.valor_diaria = cents(req.body.valor_diaria);
    // Gratificação paga → debita o caixa + registra no Pagamento Diário (desmarcar remove)
    if (req.body.gratificacao_paga !== undefined) {
      const a = await db.setGratificacaoPaga(req.params.id, !!req.body.gratificacao_paga);
      if (!a) return res.status(404).json({ erro: 'alocação não encontrada' });
      if (Object.keys(patch).length) await db.updateAlocacao(req.params.id, patch);
      return res.json(a);
    }
    const a = await db.updateAlocacao(req.params.id, patch);
    if (!a) return res.status(404).json({ erro: 'alocação não encontrada' });
    res.json(a);
  } catch (e) { next(e); }
});
app.delete('/api/cronograma/alocacao/:id', async (req, res, next) => {
  try { res.json(await db.deleteAlocacao(req.params.id)); }
  catch (e) { next(e); }
});
// Coluna FALTA do Cronograma — marca o colaborador como falta no dia (desconto valor 0, a lançar na folha)
app.post('/api/cronograma/falta', async (req, res, next) => {
  try {
    const { data, colaborador_id } = req.body;
    if (!data || !colaborador_id) return res.status(400).json({ erro: 'data e colaborador são obrigatórios' });
    res.status(201).json(await db.criarFalta({ data, colaborador_id, observacao: req.body.observacao }));
  } catch (e) { next(e); }
});
app.delete('/api/cronograma/falta/:id', async (req, res, next) => {
  try { res.json(await db.deleteDesconto(req.params.id)); }
  catch (e) { next(e); }
});
// Status da obra NO CRONOGRAMA (Em execução / Concluída) — acessível a ADMIN e CAMPO (Adelino).
// Fica sob /api/cronograma (requireCronograma) de propósito: o PATCH geral de obra é admin-only,
// e quem marca "concluída" no painel é o time de campo. Só mexe no cronograma_concluida.
app.patch('/api/cronograma/obra/:id/status', async (req, res, next) => {
  try {
    const concluida = !!req.body.concluida;
    const o = await db.updateObra(req.params.id, { cronograma_concluida: concluida });
    if (!o) return res.status(404).json({ erro: 'obra não encontrada' });
    res.json({ ok: true, id: req.params.id, concluida });
  } catch (e) { next(e); }
});

// ---------- CONFIG DO APP (dados da empresa / proposta) ----------
app.use('/api/config-app', requireAdmin);
app.get('/api/config-app/:chave', async (req, res, next) => {
  try { res.json((await db.getConfig(req.params.chave)) || {}); }
  catch (e) { next(e); }
});
app.put('/api/config-app/:chave', async (req, res, next) => {
  try { res.json(await db.setConfig(req.params.chave, req.body || {})); }
  catch (e) { next(e); }
});
app.post('/api/config-app/:chave/logo', upload.single('arquivo'), async (req, res, next) => {
  try {
    let url = null;
    if (req.file && USING_SUPABASE) {
      const safe = (req.file.originalname || 'logo').replace(/[^\w.\-]+/g, '_');
      const path = `config/${req.params.chave}_logo_${Date.now()}_${safe}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, req.file.buffer, { contentType: req.file.mimetype, upsert: true });
      if (error) throw error;
      const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      url = data?.signedUrl || path;
    }
    const cfg = (await db.getConfig(req.params.chave)) || {};
    cfg.logo_url = url;
    res.json(await db.setConfig(req.params.chave, cfg));
  } catch (e) { next(e); }
});

// ---------- CATÁLOGO DE SERVIÇOS (descrição padrão + preço por unidade, em REAIS) ----------
const UNID_SERV = ['m2', 'ml', 'm3'];
app.use('/api/catalogo-servicos', requireAdmin);
app.get('/api/catalogo-servicos', async (_req, res, next) => {
  try { res.json(await db.listServicos()); }
  catch (e) { next(e); }
});
app.post('/api/catalogo-servicos', async (req, res, next) => {
  try {
    if (!req.body.nome) return res.status(400).json({ erro: 'nome é obrigatório' });
    res.status(201).json(await db.createServico({
      nome: req.body.nome, descricao: req.body.descricao || null,
      unidade: UNID_SERV.includes(req.body.unidade) ? req.body.unidade : 'm2',
      preco: Number(req.body.preco) || 0,
      metragem_minima: Number(req.body.metragem_minima) || 0,
      valor_fixo: Number(req.body.valor_fixo) || 0,
    }));
  } catch (e) { next(e); }
});
app.patch('/api/catalogo-servicos/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['nome', 'descricao']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (req.body.unidade !== undefined) patch.unidade = UNID_SERV.includes(req.body.unidade) ? req.body.unidade : 'm2';
    if (req.body.preco !== undefined) patch.preco = Number(req.body.preco) || 0;
    if (req.body.metragem_minima !== undefined) patch.metragem_minima = Number(req.body.metragem_minima) || 0;
    if (req.body.valor_fixo !== undefined) patch.valor_fixo = Number(req.body.valor_fixo) || 0;
    const s = await db.updateServico(req.params.id, patch);
    if (!s) return res.status(404).json({ erro: 'serviço não encontrado' });
    res.json(s);
  } catch (e) { next(e); }
});
app.delete('/api/catalogo-servicos/:id', async (req, res, next) => {
  try { res.json(await db.deleteServico(req.params.id)); }
  catch (e) { next(e); }
});
app.use('/api/lancamentos-diarios', requireAdmin);
app.post('/api/lancamentos-diarios', async (req, res, next) => {
  try {
    const { descricao, data } = req.body;
    if (!descricao) return res.status(400).json({ erro: 'descrição é obrigatória' });
    const dia = data || new Date().toISOString().slice(0, 10);
    const categoria = CAT_GASTO.includes(req.body.categoria) ? req.body.categoria : 'OUTRO';
    const valor = cents(req.body.valor);
    const colaborador_id = categoria === 'VALE' ? (req.body.colaborador_id || null) : null;
    const repetido = await db.lancDiarioRepetido({ data: dia, descricao, valor, categoria, colaborador_id });
    if (repetido) return res.status(200).json({ ...repetido, repetido: true });
    const lanc = await db.createLancDiario({
      data: dia, descricao, valor, categoria,
      categoria_custom: req.body.categoria === 'OUTRO' ? (req.body.categoria_custom || null) : null,
      forma: req.body.forma || 'PIX', pago: req.body.pago !== undefined ? !!req.body.pago : true, obra_id: obraIdOuNull(req.body.obra_id),
      data_pagamento: (req.body.pago === false ? null : dia),
    });
    // Vale com colaborador → também abate na folha (sem debitar o caixa de novo; o caixa é este lançamento)
    if (categoria === 'VALE' && req.body.colaborador_id) {
      await db.criarValeAbate({ colaborador_id: req.body.colaborador_id, valor, data_lancamento: dia, observacao: descricao, lancamento_diario_id: lanc.id });
    }
    res.status(201).json(lanc);
  } catch (e) { next(e); }
});
app.patch('/api/lancamentos-diarios/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['descricao', 'data', 'forma', 'data_pagamento']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (req.body.obra_id !== undefined) patch.obra_id = obraIdOuNull(req.body.obra_id);
    if (req.body.valor !== undefined) patch.valor = cents(req.body.valor);
    if (req.body.categoria !== undefined) { patch.categoria = CAT_GASTO.includes(req.body.categoria) ? req.body.categoria : 'OUTRO'; patch.categoria_custom = patch.categoria === 'OUTRO' ? (req.body.categoria_custom || null) : null; }
    if (req.body.pago !== undefined) { patch.pago = !!req.body.pago; if (patch.pago && !patch.data_pagamento) patch.data_pagamento = new Date().toISOString().slice(0, 10); }
    const l = await db.updateLancDiario(req.params.id, patch);
    if (!l) return res.status(404).json({ erro: 'lançamento não encontrado' });
    // VALE editado: mantém o colaborador/valor do vale ligado em sincronia
    if ((patch.categoria === 'VALE' || l.categoria === 'VALE') && req.body.colaborador_id) {
      try { await db.ajustarValeDoLancamento(req.params.id, { colaborador_id: req.body.colaborador_id, valor: patch.valor, data_lancamento: patch.data || l.data, observacao: patch.descricao }); } catch (_) {}
    }
    res.json(l);
  } catch (e) { next(e); }
});
app.post('/api/lancamentos-diarios/:id/comprovante', upload.single('arquivo'), async (req, res, next) => {
  try {
    const url = await subirComprovante('lancamentos', req.params.id, req.file);
    const l = await db.updateLancDiario(req.params.id, { comprovante_url: url, pago: true, data_pagamento: new Date().toISOString().slice(0, 10) });
    if (!l) return res.status(404).json({ erro: 'lançamento não encontrado' });
    res.json(l);
  } catch (e) { next(e); }
});
app.delete('/api/lancamentos-diarios/:id', async (req, res, next) => {
  try { res.json(await db.deleteLancDiario(req.params.id)); }
  catch (e) { next(e); }
});

// ---------- VALE-TRANSPORTE ----------
app.get('/api/dp/vt/balanco', async (_req, res, next) => {
  try {
    const linhas = await db.listBalancoVT();
    const total_geral = linhas.reduce((s, l) => s + Number(l.valor_total || 0), 0);
    const total_viagens = linhas.reduce((s, l) => s + Number(l.total_viagens || 0), 0);
    res.json({ linhas, resumo: { total_geral: Math.round(total_geral * 100) / 100, total_viagens, valor_passagem: 4.30 } });
  } catch (e) { next(e); }
});

// lista enxuta (id + nome) — operacional registra presença sem ver dados sensíveis
app.get('/api/dp/vt/colaboradores', async (_req, res, next) => {
  try {
    const cs = await db.listColaboradores();
    res.json(cs.map(c => ({ id: c.id, nome: c.nome, cargo: c.cargo || null, is_diarista: !!c.is_diarista })));
  } catch (e) { next(e); }
});

// VT semanal — lista de edição inline
app.get('/api/dp/vt/semana', async (req, res, next) => {
  try {
    const ano_mes = req.query.ano_mes || new Date().toISOString().slice(0, 7);
    const semana = parseInt(req.query.semana, 10) || 1;
    res.json(await db.getVTSemana(ano_mes, semana));
  } catch (e) { next(e); }
});
app.post('/api/dp/vt/semana', async (req, res, next) => {
  try {
    const { colaborador_id, ano_mes, semana } = req.body;
    if (!colaborador_id || !ano_mes || !semana) return res.status(400).json({ erro: 'colaborador_id, ano_mes e semana são obrigatórios' });
    res.json(await db.upsertVTSemana(req.body));
  } catch (e) { next(e); }
});
// Código da carteirinha (fica no cadastro do colaborador)
app.use('/api/dp/vt/carteirinha', requireAuth);
app.post('/api/dp/vt/carteirinha', async (req, res, next) => {
  try {
    const { colaborador_id, carteirinha } = req.body;
    if (!colaborador_id) return res.status(400).json({ erro: 'colaborador_id é obrigatório' });
    res.json(await db.setCarteirinhaVT(colaborador_id, carteirinha));
  } catch (e) { next(e); }
});
// Observação do VT (persiste no colaborador, entre semanas)
app.use('/api/dp/vt/observacao', requireAuth);
app.post('/api/dp/vt/observacao', async (req, res, next) => {
  try {
    const { colaborador_id, observacao } = req.body;
    if (!colaborador_id) return res.status(400).json({ erro: 'colaborador_id é obrigatório' });
    res.json(await db.setObservacaoVT(colaborador_id, observacao));
  } catch (e) { next(e); }
});

app.post('/api/dp/vt/registro', async (req, res, next) => {
  try {
    const { colaborador_id, data_registro, forma_pagamento, observacao } = req.body;
    if (!colaborador_id) return res.status(400).json({ erro: 'colaborador_id é obrigatório' });
    const qtd_viagens = Number.isInteger(req.body.qtd_viagens) ? req.body.qtd_viagens : 2;
    const reg = await db.upsertRegistroVT({
      colaborador_id, data_registro, qtd_viagens,
      forma_pagamento: forma_pagamento || 'CARTEIRINHA', observacao: observacao || null,
    });
    res.status(201).json(reg);
  } catch (e) { next(e); }
});

// ---------- PRONTUÁRIO / SST / VACINAS / ANEXOS ----------
app.get('/api/dp/colaborador/:id/prontuario', async (req, res, next) => {
  try {
    const p = await db.getProntuario(req.params.id);
    if (!p) return res.status(404).json({ erro: 'colaborador não encontrado' });
    res.json(p);
  } catch (e) { next(e); }
});
app.post('/api/dp/colaborador/:id/sst', upload.single('arquivo'), async (req, res, next) => {
  try {
    const { tipo_documento } = req.body;
    if (!tipo_documento) return res.status(400).json({ erro: 'tipo_documento é obrigatório' });
    let arquivo_pdf_url = req.body.arquivo_pdf_url || null;
    if (req.file) {
      const r = await db.uploadDocumento(req.params.id, { tipo_doc: 'SST_' + tipo_documento, data_vencimento: req.body.data_vencimento, file: req.file });
      arquivo_pdf_url = r.url_arquivo || arquivo_pdf_url;
    }
    res.status(201).json(await db.addSST(req.params.id, {
      tipo_documento, data_elaboracao: req.body.data_elaboracao, data_vencimento: req.body.data_vencimento,
      arquivo_pdf_url, observacoes: req.body.observacoes,
    }));
  } catch (e) { next(e); }
});
app.post('/api/dp/colaborador/:id/vacina', async (req, res, next) => {
  try {
    if (!req.body.tipo_vacina) return res.status(400).json({ erro: 'tipo_vacina é obrigatório' });
    res.status(201).json(await db.addVacina(req.params.id, req.body));
  } catch (e) { next(e); }
});
app.post('/api/dp/colaborador/:id/anexo', upload.single('arquivo'), async (req, res, next) => {
  try {
    const nome = req.body.nome_documento;
    if (!nome) return res.status(400).json({ erro: 'nome_documento é obrigatório' });
    res.status(201).json(await db.addAnexo(req.params.id, { nome_documento: nome, file: req.file }));
  } catch (e) { next(e); }
});
app.get('/api/lembretes/documentos', requireAdmin, async (req, res, next) => {
  try { res.json(await db.lembretesDocumentos(Number(req.query.dias) || 30)); }
  catch (e) { next(e); }
});
app.get('/api/sst/alertas-vencimento', requireAdmin, async (req, res, next) => {
  try { res.json(await db.alertasSST(Number(req.query.dias) || 30)); }
  catch (e) { next(e); }
});

// Rotina diária (Vercel Cron) — verifica vencimentos e alerta em 30/15/7 dias.
// Protegido por CRON_SECRET quando definido (header Authorization: Bearer <secret>).
app.get('/api/sst/cron-alertas', async (req, res, next) => {
  try {
    const secret = process.env.CRON_SECRET;
    if (secret) {
      const h = req.headers.authorization || '';
      if (h !== `Bearer ${secret}`) return res.status(401).json({ erro: 'não autorizado' });
    }
    const { vencidos, prestes } = await db.alertasSST(30);
    const buckets = { d30: [], d15: [], d7: [], vencidos };
    for (const p of prestes) {
      if (p.dias <= 7) buckets.d7.push(p);
      else if (p.dias <= 15) buckets.d15.push(p);
      else buckets.d30.push(p);
    }
    console.log(`[cron-alertas] vencidos=${vencidos.length} · 7d=${buckets.d7.length} · 15d=${buckets.d15.length} · 30d=${buckets.d30.length}`);
    for (const v of vencidos) console.log(`  VENCIDO: ${v.colaborador} (${v.empresa}) — ${v.tipo_documento} há ${-v.dias}d`);
    for (const p of [...buckets.d7, ...buckets.d15, ...buckets.d30]) console.log(`  A VENCER em ${p.dias}d: ${p.colaborador} — ${p.tipo_documento}`);
    res.json({ ok: true, executado_em: new Date().toISOString(), resumo: { vencidos: vencidos.length, d7: buckets.d7.length, d15: buckets.d15.length, d30: buckets.d30.length }, buckets });
  } catch (e) { next(e); }
});

app.patch('/api/dp/colaborador/:id/mover', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!DP_STATUS.includes(status)) return res.status(400).json({ erro: 'status inválido' });
    const c = await db.moverColaborador(req.params.id, status);
    if (!c) return res.status(404).json({ erro: 'colaborador não encontrado' });
    res.json(c);
  } catch (e) { next(e); }
});
app.delete('/api/dp/colaborador/:id', async (req, res, next) => {
  try { res.json(await db.deleteColaborador(req.params.id)); }
  catch (e) { next(e); }
});

app.patch('/api/financeiro/obra/:id/mover', async (req, res, next) => {
  try {
    const { coluna_kanban } = req.body;
    const validos = ['aprovado', 'execucao', 'afericao', 'liquidado'];
    if (!validos.includes(coluna_kanban)) return res.status(400).json({ erro: 'coluna_kanban inválida' });
    const o = await db.moverObra(req.params.id, coluna_kanban);
    if (!o) return res.status(404).json({ erro: 'obra não encontrada' });
    res.json(o);
  } catch (e) { next(e); }
});

// ---------- FINANCEIRO ----------
app.get('/api/financeiro/obras', async (_req, res, next) => {
  try {
    const obras = (await db.comCustosCaixa(await db.listObras())).map(resumoObra);
    const colunas = { aprovado: [], execucao: [], afericao: [], liquidado: [] };
    for (const o of obras) (colunas[o.coluna_kanban] ||= []).push(o);
    const ativas = obras.filter(o => o.coluna_kanban !== 'liquidado');
    const resumo = {
      contratos_ativos: ativas.reduce((s, o) => s + o.valor_contrato, 0),
      custo_operacional: obras.reduce((s, o) => s + o.custo_operacional, 0),
      margem_media_pct: obras.length ? Math.round(obras.reduce((s, o) => s + o.margem_pct, 0) / obras.length * 10) / 10 : 0,
    };
    res.json({ colunas, resumo });
  } catch (e) { next(e); }
});

// Detalhe/execução da obra
app.get('/api/financeiro/obra/:id', async (req, res, next) => {
  try {
    const o = await db.getObra(req.params.id);
    if (!o) return res.status(404).json({ erro: 'obra não encontrada' });
    res.json(await db.comCustosCaixa(o));
  } catch (e) { next(e); }
});
app.patch('/api/financeiro/obra/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['cliente', 'endereco', 'tipo_piso', 'categoria_servico', 'responsavel', 'comissao_responsavel', 'equipe_responsavel', 'data_inicio', 'data_prevista_termino', 'status_pagamento', 'cor']) {
      if (req.body[k] !== undefined) patch[k] = req.body[k];
    }
    if (req.body.observacao !== undefined) patch.observacao = String(req.body.observacao || '').trim().slice(0, 5000) || null;
    if (req.body.dias_servico !== undefined) {
      // cada dia = {data, tipo, acabamento?, m2}; aceita string legada (vira {data}).
      // Concreto pode ter acabamento (mesmos da programação da Agenda); vários serviços no mesmo dia, dedup por data+tipo+acabamento
      const ACABAMENTOS = ['piso_polido', 'piso_vassourado', 'laje_polido', 'laje_vassourado'];
      const arr = Array.isArray(req.body.dias_servico) ? req.body.dias_servico : [];
      const byData = {};
      for (const d of arr) {
        const it = (typeof d === 'string') ? { data: d } : (d || {});
        const data = it.data ? String(it.data).slice(0, 10) : null;
        if (!data) continue;
        const tipo = it.tipo || null;
        const acabamento = tipo === 'CONCRETO' && ACABAMENTOS.includes(it.acabamento) ? it.acabamento : null;
        byData[`${data}|${tipo}|${acabamento}`] = { data, tipo, ...(acabamento ? { acabamento } : {}), m2: Number(it.m2) || 0 };
      }
      patch.dias_servico = Object.values(byData).sort((a, b) => a.data.localeCompare(b.data));
    }
    if (req.body.metragem_m2 !== undefined) patch.metragem_m2 = Number(req.body.metragem_m2) || 0;
    if (req.body.valor_contrato !== undefined) patch.valor_contrato = Math.round((Number(req.body.valor_contrato) || 0) * 100);
    if (req.body.progresso !== undefined) patch.progresso = Math.max(0, Math.min(100, Math.round(Number(req.body.progresso) || 0)));
    if (req.body.coluna_kanban !== undefined) {
      const v = ['aprovado', 'execucao', 'afericao', 'liquidado'];
      if (!v.includes(req.body.coluna_kanban)) return res.status(400).json({ erro: 'coluna_kanban inválida' });
      patch.coluna_kanban = req.body.coluna_kanban;
    }
    if (req.body.cronograma_concluida !== undefined) patch.cronograma_concluida = !!req.body.cronograma_concluida;   // concluída some do Cronograma Diário (independe do Kanban)
    const o = await db.updateObra(req.params.id, patch);
    if (!o) return res.status(404).json({ erro: 'obra não encontrada' });
    res.json(o);
  } catch (e) { next(e); }
});

// Medições / Notas recebidas de uma obra (valor em REAIS → centavos)
app.get('/api/financeiro/obra/:id/medicoes', async (req, res, next) => {
  try {
    const lista = await db.listMedicoesObra(req.params.id);
    const faturado = lista.reduce((s, m) => s + (m.valor || 0), 0);
    const recebido = lista.filter(m => m.recebido).reduce((s, m) => s + (m.valor || 0), 0);
    const retido = lista.filter(m => !m.retido_resgatado).reduce((s, m) => s + (m.valor_retido || 0), 0);
    res.json({ medicoes: lista, resumo: { faturado, recebido, a_receber: faturado - recebido, retido } });
  } catch (e) { next(e); }
});
app.post('/api/financeiro/obra/:id/medicoes', async (req, res, next) => {
  try {
    const datas = Array.isArray(req.body.datas) ? [...new Set(req.body.datas.filter(Boolean))].sort() : [];
    res.status(201).json(await db.createMedicaoObra({
      obra_id: req.params.id, data: req.body.data || datas[0] || null, nome_obra: req.body.nome_obra || null, descricao: req.body.descricao || null,
      datas, valor: Math.round((Number(req.body.valor) || 0) * 100), recebido: req.body.recebido === true || req.body.recebido === 'true',
      data_recebimento: (req.body.recebido === true || req.body.recebido === 'true') ? (req.body.data_recebimento || null) : null,
      forma_pagamento: req.body.forma_pagamento || null,
      sem_nota: req.body.sem_nota === true || req.body.sem_nota === 'true',
      valor_retido: Math.round((Number(req.body.valor_retido) || 0) * 100), data_resgate: req.body.data_resgate || null,
      imposto_valor: Math.round((Number(req.body.imposto_valor) || 0) * 100),
      data_pagamento_previsto: /^\d{4}-\d{2}-\d{2}$/.test(req.body.data_pagamento_previsto || '') ? req.body.data_pagamento_previsto : null,
    }));
  } catch (e) { next(e); }
});
app.patch('/api/financeiro/medicao/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['data', 'descricao', 'data_resgate', 'forma_pagamento']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (req.body.data_pagamento_previsto !== undefined) patch.data_pagamento_previsto = /^\d{4}-\d{2}-\d{2}$/.test(req.body.data_pagamento_previsto || '') ? req.body.data_pagamento_previsto : null;
    if (req.body.valor !== undefined) patch.valor = Math.round((Number(req.body.valor) || 0) * 100);
    if (req.body.valor_retido !== undefined) patch.valor_retido = Math.round((Number(req.body.valor_retido) || 0) * 100);
    if (req.body.imposto_valor !== undefined) patch.imposto_valor = Math.round((Number(req.body.imposto_valor) || 0) * 100);
    if (req.body.recebido !== undefined) {
      patch.recebido = !!req.body.recebido;
      // ao marcar recebido, grava a data do pagamento; ao desmarcar, limpa
      if (patch.recebido) patch.data_recebimento = req.body.data_recebimento || new Date().toISOString().slice(0, 10);
      else patch.data_recebimento = null;
    }
    if (req.body.data_recebimento !== undefined && patch.data_recebimento === undefined) patch.data_recebimento = req.body.data_recebimento || null;
    if (req.body.retido_resgatado !== undefined) {
      patch.retido_resgatado = !!req.body.retido_resgatado;
      patch.data_retido_resgatado = patch.retido_resgatado ? (req.body.hoje || new Date().toISOString().slice(0, 10)) : null;
    }
    const m = await db.updateMedicaoObra(req.params.id, patch);
    if (!m) return res.status(404).json({ erro: 'medição não encontrada' });
    res.json(m);
  } catch (e) { next(e); }
});
// Retenções: todas as notas com valor retido a resgatar (lembrete de cobrança)
// Notas não recebidas com pagamento previsto vencido, de hoje ou nos próximos 3 dias (lembrete do sino)
app.get('/api/financeiro/a-receber-previsto', async (req, res, next) => {
  try { res.json(await db.aReceberPrevisto(req.query.hoje)); } catch (e) { next(e); }
});
app.get('/api/financeiro/retencoes', async (req, res, next) => {
  try { res.json(await db.listRetencoes(req.query.hoje || null)); }
  catch (e) { next(e); }
});
app.delete('/api/financeiro/medicao/:id', async (req, res, next) => {
  try { res.json(await db.deleteMedicaoObra(req.params.id)); }
  catch (e) { next(e); }
});

app.post('/api/financeiro/lancamento', async (req, res, next) => {
  try {
    const { obra_id, tipo, categoria, valor } = req.body;
    if (!tipo || !['entrada', 'saida'].includes(tipo)) return res.status(400).json({ erro: "tipo deve ser 'entrada' ou 'saida'" });
    if (!Number.isInteger(valor)) return res.status(400).json({ erro: 'valor deve ser inteiro (centavos)' });
    // data do custo (AAAA-MM-DD) → created_at ao meio-dia de Brasília; sem data = agora
    const dataOk = /^\d{4}-\d{2}-\d{2}$/.test(req.body.data || '');
    res.status(201).json(await db.createLancamento({ obra_id, tipo, categoria, valor, descricao: req.body.descricao, ...(dataOk ? { created_at: req.body.data + 'T12:00:00-03:00' } : {}) }));
  } catch (e) { next(e); }
});
// Lista os lançamentos (custos/entradas) de uma obra — para editar/excluir
app.get('/api/financeiro/obra/:id/lancamentos', async (req, res, next) => {
  try {
    const [lancamentos, cx] = await Promise.all([db.listLancamentosObra(req.params.id), db.custosCaixaObras([req.params.id])]);
    res.json({ lancamentos, caixa: (cx[req.params.id] || {}).itens || [] });
  }
  catch (e) { next(e); }
});
// Editar um lançamento (valor em REAIS → centavos); ajusta os custos da obra
app.patch('/api/financeiro/lancamento/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['tipo', 'categoria', 'descricao']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (patch.tipo !== undefined && !['entrada', 'saida'].includes(patch.tipo)) return res.status(400).json({ erro: "tipo inválido" });
    if (req.body.valor !== undefined) patch.valor = Math.round((Number(req.body.valor) || 0) * 100);
    if (/^\d{4}-\d{2}-\d{2}$/.test(req.body.data || '')) patch.created_at = req.body.data + 'T12:00:00-03:00';
    const l = await db.updateLancamento(req.params.id, patch);
    if (!l) return res.status(404).json({ erro: 'lançamento não encontrado' });
    res.json(l);
  } catch (e) { next(e); }
});
// Excluir um lançamento (reverte o custo na obra)
app.delete('/api/financeiro/lancamento/:id', async (req, res, next) => {
  try { res.json(await db.deleteLancamento(req.params.id)); }
  catch (e) { next(e); }
});
// Excluir uma obra (e medições/lançamentos/custos vinculados)
app.delete('/api/financeiro/obra/:id', async (req, res, next) => {
  try { res.json(await db.deleteObra(req.params.id)); }
  catch (e) { next(e); }
});

// Cadastro de obra (valor em REAIS no corpo → centavos)
app.post('/api/financeiro/obra', async (req, res, next) => {
  try {
    const { cliente, endereco, metragem_m2, tipo_piso, valor_contrato } = req.body;
    res.status(201).json(await db.createObra({
      cliente, endereco: endereco || null, tipo_piso: tipo_piso || null,
      categoria_servico: req.body.categoria_servico || null,
      metragem_m2: Number(metragem_m2) || 0,
      valor_contrato: Math.round((Number(valor_contrato) || 0) * 100),
    }));
  } catch (e) { next(e); }
});

// ================= GESTÃO v2: DP produção · DRE · Bancos =================
// entrada dos endpoints de gestão é em REAIS → converte para centavos
const emCentavos = (v) => Math.round((Number(v) || 0) * 100);

// DP — Apontamento diário (metragem + rateio de m² entre a equipe)
app.post('/api/dp/apontamento', async (req, res, next) => {
  try {
    const { obra_id, metragem_dia_m2, equipe_ids } = req.body;
    if (!obra_id || !(Number(metragem_dia_m2) > 0)) return res.status(400).json({ erro: 'obra_id e metragem_dia_m2 (>0) são obrigatórios' });
    if (!Array.isArray(equipe_ids) || !equipe_ids.length) return res.status(400).json({ erro: 'equipe_ids deve ter ao menos 1 colaborador' });
    res.status(201).json(await db.criarApontamento({ obra_id, metragem_dia_m2: Number(metragem_dia_m2), equipe_ids, data: req.body.data, observacoes_tecnicas: req.body.observacoes_tecnicas, valor_m2: Math.round((Number(req.body.valor_m2) || 0) * 100) }));
  } catch (e) { if (e.status) return res.status(e.status).json({ erro: e.message }); next(e); }
});
app.get('/api/dp/apontamento/:id', async (req, res, next) => {
  try { const a = await db.getApontamento(req.params.id); if (!a) return res.status(404).json({ erro: 'apontamento não encontrado' }); res.json(a); }
  catch (e) { next(e); }
});
app.patch('/api/dp/apontamento/:id', async (req, res, next) => {
  try {
    const { obra_id, metragem_dia_m2, equipe_ids } = req.body;
    if (!obra_id || !(Number(metragem_dia_m2) > 0)) return res.status(400).json({ erro: 'obra_id e metragem_dia_m2 (>0) são obrigatórios' });
    if (!Array.isArray(equipe_ids) || !equipe_ids.length) return res.status(400).json({ erro: 'equipe_ids deve ter ao menos 1 colaborador' });
    res.json(await db.updateApontamento(req.params.id, { obra_id, metragem_dia_m2: Number(metragem_dia_m2), equipe_ids, data: req.body.data, observacoes_tecnicas: req.body.observacoes_tecnicas, valor_m2: Math.round((Number(req.body.valor_m2) || 0) * 100) }));
  } catch (e) { if (e.status) return res.status(e.status).json({ erro: e.message }); next(e); }
});
app.delete('/api/dp/apontamento/:id', async (req, res, next) => {
  try { res.json(await db.deleteApontamento(req.params.id)); }
  catch (e) { next(e); }
});
// Apontar produção — FULGET: serviços com valor fixo por m² e 2 equipes (o m² divide só entre quem é da equipe marcada).
// Valores e equipes passados pela Maressa em 29/12/2026; tudo editável no ⚙ da tela.
app.get('/api/dp/fulget-config', async (_req, res, next) => {
  try { res.json(await db.getFulgetConfig()); }
  catch (e) { next(e); }
});
app.post('/api/dp/fulget-config', async (req, res, next) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ erro: 'só o administrador muda valores e equipes' });
    const b = req.body || {};
    const servicos = (Array.isArray(b.servicos) ? b.servicos : []).map(s => ({ k: String(s.k || '').slice(0, 30), nome: String(s.nome || '').trim().slice(0, 60), valor: Math.round((Number(s.valor) || 0) * 100) / 100 })).filter(s => s.k && s.nome);
    const equipes = (Array.isArray(b.equipes) ? b.equipes : []).slice(0, 6).map(e => ({ nome: String(e.nome || '').trim().slice(0, 60) || 'Equipe', ids: (Array.isArray(e.ids) ? e.ids : []).filter(Boolean) }));
    if (!servicos.length || !equipes.length) return res.status(400).json({ erro: 'informe serviços e equipes' });
    res.json(await db.setConfig('fulget_producao', { servicos, equipes }));
  } catch (e) { next(e); }
});
// Pedreiros que aparecem no "Apontar produção" (lista gerenciável, sem mexer no cargo/pagamento)
app.get('/api/dp/pedreiros-producao', async (_req, res, next) => {
  try { const cfg = await db.getConfig('pedreiros_producao'); res.json({ ids: (cfg && Array.isArray(cfg.ids)) ? cfg.ids : [] }); }
  catch (e) { next(e); }
});
app.post('/api/dp/pedreiros-producao', async (req, res, next) => {
  try { const ids = Array.isArray(req.body.ids) ? req.body.ids.filter(Boolean) : []; await db.setConfig('pedreiros_producao', { ids }); res.json({ ok: true, ids }); }
  catch (e) { next(e); }
});

// DP — Vale/adiantamento (debita a Caixinha PIX; pendente de abate na folha)
app.post('/api/dp/vale', async (req, res, next) => {
  try {
    const { colaborador_id, valor } = req.body;
    if (!colaborador_id) return res.status(400).json({ erro: 'colaborador_id é obrigatório' });
    const cents = emCentavos(valor);
    if (!(cents > 0)) return res.status(400).json({ erro: 'valor deve ser > 0' });
    const r = await db.criarVale({ colaborador_id, obra_id: req.body.obra_id, tipo: req.body.tipo, valor: cents, observacao: req.body.observacao, data_lancamento: req.body.data_lancamento });
    res.status(201).json(r);
  } catch (e) { next(e); }
});

// DP — Desconto na folha (FALTA / INSS / OUTRO) — valor manual, abate no líquido
app.post('/api/dp/desconto', async (req, res, next) => {
  try {
    const { colaborador_id, valor, tipo } = req.body;
    if (!colaborador_id) return res.status(400).json({ erro: 'colaborador_id é obrigatório' });
    const cents = emCentavos(valor);
    if (!(cents > 0)) return res.status(400).json({ erro: 'valor deve ser > 0' });
    const r = await db.criarDesconto({ colaborador_id, tipo: (tipo || 'FALTA'), valor: cents, observacao: req.body.observacao, data_lancamento: req.body.data_lancamento });
    res.status(201).json(r);
  } catch (e) { next(e); }
});
// Lançar/editar o valor de um desconto já existente (ex.: valor da falta vinda do Cronograma)
app.patch('/api/dp/desconto/:id', async (req, res, next) => {
  try {
    const patch = {};
    if (req.body.valor !== undefined) { const c = emCentavos(req.body.valor); if (!(c >= 0)) return res.status(400).json({ erro: 'valor inválido' }); patch.valor = c; }
    if (req.body.observacao !== undefined) patch.observacao = req.body.observacao || null;
    const r = await db.updateDesconto(req.params.id, patch);
    if (!r) return res.status(404).json({ erro: 'desconto não encontrado ou já abatido' });
    res.json(r);
  } catch (e) { next(e); }
});
// Excluir lançamentos direto da folha (falta/INSS/outro desconto e vale)
app.delete('/api/dp/desconto/:id', async (req, res, next) => {
  try { res.json(await db.deleteDesconto(req.params.id)); } catch (e) { next(e); }
});
app.delete('/api/dp/vale/:id', async (req, res, next) => {
  try { res.json(await db.deleteVale(req.params.id)); }
  catch (e) { if (e.status) return res.status(e.status).json({ erro: e.message }); next(e); }
});

// DP — Fechamento de folha (semana/mês)
app.get('/api/dp/folha-fechamento', async (req, res, next) => {
  try {
    const hoje = new Date();
    const desde = req.query.desde || new Date(hoje - 30 * 86400000).toISOString().slice(0, 10);
    const ate = req.query.ate || hoje.toISOString().slice(0, 10);
    res.json(await db.fecharFolha(desde, ate));
  } catch (e) { next(e); }
});

// Fechamento EFETIVO da folha — trava período, gera recibos, abate vales
app.post('/api/dp/folha-fechar', async (req, res, next) => {
  try {
    const { desde, ate, hoje } = req.body || {};
    if (!desde || !ate) return res.status(400).json({ erro: 'desde e ate são obrigatórios' });
    res.json(await db.fecharFolhaEfetivar(desde, ate, hoje));
  } catch (e) {
    if (e.status) return res.status(e.status).json({ erro: e.message });
    next(e);
  }
});

// Recibos gerados (folha e avulsos)
app.get('/api/recibos', async (req, res, next) => {
  try { res.json(await db.listRecibos()); } catch (e) { next(e); }
});

// Obras — cadastro
app.post('/api/obras', async (req, res, next) => {
  try {
    const { cliente_nome, metragem_total_m2, valor_contrato_total } = req.body;
    if (!cliente_nome) return res.status(400).json({ erro: 'cliente_nome é obrigatório' });
    // reaproveita a tabela obras_financeiro (genérica p/ madeira e industrial)
    const payload = {
      cliente: cliente_nome, cliente_telefone: req.body.cliente_telefone || null,
      endereco: req.body.endereco || null, bairro_regiao: req.body.bairro_regiao || null,
      metragem_m2: Number(metragem_total_m2) || 0, tipo_piso: req.body.tipo_piso || null,
      tipo_tratamento: req.body.tipo_tratamento || null, valor_contrato: emCentavos(valor_contrato_total || 0),
      status_pagamento: 'aguardando_sinal', coluna_kanban: 'aprovado', progresso: 0,
      data_inicio: req.body.data_inicio || null, data_previsao_fim: req.body.data_previsao_fim || null,
    };
    if (!supabase) return res.status(201).json({ id: 'mock', ...payload });
    const { data, error } = await supabase.from('obras_financeiro').insert(payload).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (e) { next(e); }
});

app.get('/api/obras/:id/dre', async (req, res, next) => {
  try {
    const ISO = /^\d{4}-\d{2}-\d{2}$/;
    const [de, ate] = [req.query.desde, req.query.ate];
    const dre = (ISO.test(de || '') && ISO.test(ate || '') && de <= ate) ? await db.dreObra(req.params.id, de, ate) : await db.dreObra(req.params.id);
    if (!dre) return res.status(404).json({ erro: 'obra não encontrada' });
    res.json(dre);
  } catch (e) { next(e); }
});

app.post('/api/obras/:id/insumos', async (req, res, next) => {
  try {
    const { descricao_insumo, custo_unitario } = req.body;
    if (!descricao_insumo) return res.status(400).json({ erro: 'descricao_insumo é obrigatório' });
    res.status(201).json(await db.addCustoObra(req.params.id, {
      descricao_insumo, quantidade_utilizada: Number(req.body.quantidade_utilizada) || 1, custo_unitario: emCentavos(custo_unitario || 0),
    }));
  } catch (e) { next(e); }
});

// Bancos — desbloqueio da área protegida (senha financeira)
app.post('/api/bancos/desbloquear', (req, res) => {
  const esperada = process.env.FINANCE_PASSWORD || 'raspadora@fin';
  if (!req.body || req.body.senha !== esperada) return res.status(401).json({ ok: false, erro: 'Senha incorreta' });
  res.json({ ok: true });
});
// Cofre — senha própria pra revelar o saldo (dedicada; cai na financeira se COFRE_PASSWORD não estiver setada)
app.post('/api/cofre/desbloquear', requireAdmin, (req, res) => {
  const esperada = (process.env.COFRE_PASSWORD || process.env.FINANCE_PASSWORD || 'raspadora@fin').trim();
  const enviada = ((req.body && req.body.senha) || '').trim();   // ignora espaços/quebras de linha nas pontas (comum ao colar na Vercel)
  if (!enviada || enviada !== esperada) return res.status(401).json({ ok: false, erro: 'Senha do Cofre incorreta' });
  res.json({ ok: true });
});

// Bancos — saldos consolidados
app.get('/api/bancos/saldos', async (_req, res, next) => {
  try {
    // Contas-espelho do Sicoob (sicoob_ref) ficam fora da soma das contas cadastradas;
    // o saldo REAL da Conta Principal (Sicoob, ao vivo) entra no consolidado. Cofre fica bloqueado (fora).
    const contas = (await db.listContas()).filter(c => !c.sicoob_ref);
    const totalContas = contas.reduce((s, c) => s + c.saldo_atual, 0);
    const sicoobPrincipal = await saldoPrincipalCentavos();
    res.json({ contas, total_consolidado: totalContas + sicoobPrincipal, sicoob_principal: sicoobPrincipal });
  } catch (e) { next(e); }
});

// Bancos — cadastro de conta bancária (saldo inicial em REAIS → centavos)
app.post('/api/bancos/conta', async (req, res, next) => {
  try {
    const { nome_instituicao, tipo_conta } = req.body;
    if (!nome_instituicao) return res.status(400).json({ erro: 'nome_instituicao é obrigatório' });
    res.status(201).json(await db.createConta({
      nome_instituicao, tipo_conta: tipo_conta || 'Conta Corrente',
      agencia: req.body.agencia || null, conta: req.body.conta || null,
      saldo_atual: Math.round((Number(req.body.saldo_inicial) || 0) * 100),
      is_caixinha: req.body.is_caixinha === true || req.body.is_caixinha === 'true',
    }));
  } catch (e) { next(e); }
});
// Ajustar/editar conta (concilia o saldo com o extrato do banco)
app.patch('/api/bancos/conta/:id', async (req, res, next) => {
  try {
    const patch = {};
    for (const k of ['nome_instituicao', 'tipo_conta', 'agencia', 'conta']) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (req.body.saldo_atual !== undefined) patch.saldo_atual = Math.round((Number(req.body.saldo_atual) || 0) * 100);
    if (req.body.is_caixinha !== undefined) patch.is_caixinha = req.body.is_caixinha === true || req.body.is_caixinha === 'true';
    const c = await db.updateConta(req.params.id, patch);
    res.json(c);
  } catch (e) { next(e); }
});
app.delete('/api/bancos/conta/:id', async (req, res, next) => {
  try { res.json(await db.deleteConta(req.params.id)); }
  catch (e) { next(e); }
});

// Bancos — transferência interna
app.post('/api/bancos/transferencia-interna', async (req, res, next) => {
  try {
    const { origem_id, destino_id, valor } = req.body;
    if (!origem_id || !destino_id) return res.status(400).json({ erro: 'origem_id e destino_id são obrigatórios' });
    if (origem_id === destino_id) return res.status(400).json({ erro: 'origem e destino devem ser diferentes' });
    const cents = emCentavos(valor);
    if (!(cents > 0)) return res.status(400).json({ erro: 'valor deve ser > 0' });
    res.status(201).json(await db.transferenciaInterna(origem_id, destino_id, cents, req.body.descricao));
  } catch (e) { next(e); }
});

// Fluxo de caixa projetado (próximos N dias)
app.get('/api/fluxo-caixa/projetado', async (req, res, next) => {
  try {
    const r = await db.fluxoProjetado(Number(req.query.dias) || 30, req.query.hoje);
    // base do fluxo parte do saldo REAL da Conta Principal (Sicoob), não só das contas cadastradas
    const base = await saldoPrincipalCentavos();
    if (base) {
      r.saldo_atual = (r.saldo_atual || 0) + base;
      if (r.resumo) r.resumo.saldo_final_projetado = (r.resumo.saldo_final_projetado || 0) + base;
      (r.dias || []).forEach(d => { d.saldo_projetado = (d.saldo_projetado || 0) + base; });
    }
    res.json(r);
  } catch (e) { next(e); }
});

// Lançamentos futuros (previstos) — entradas/saídas que alimentam as previsões e o saldo projetado
app.get('/api/fluxo-caixa/previstos', async (_req, res, next) => {
  try { res.json(await db.listPrevistos()); }
  catch (e) { next(e); }
});
app.get('/api/fluxo-caixa/mes', async (req, res, next) => {
  try {
    const mes = /^\d{4}-\d{2}$/.test(req.query.mes || '') ? req.query.mes : new Date().toISOString().slice(0, 7);
    res.json(await db.mesRealizado(mes, req.query.hoje));
  } catch (e) { next(e); }
});
// Relatório mensal detalhado de entradas e saídas (para o PDF — escolhe o mês)
app.get('/api/fluxo-caixa/relatorio-servicos', async (req, res, next) => {
  try {
    const ISO = /^\d{4}-\d{2}-\d{2}$/;
    const { desde, ate } = req.query;
    if (!ISO.test(desde || '') || !ISO.test(ate || '') || desde > ate) return res.status(400).json({ erro: 'período inválido' });
    res.json(await db.relatorioServicos(desde, ate, req.query.hoje));
  } catch (e) { next(e); }
});
app.get('/api/fluxo-caixa/relatorio-mensal', async (req, res, next) => {
  try {
    // período: ?desde=AAAA-MM-DD&ate=AAAA-MM-DD (ex.: quinzena) ou ?mes=AAAA-MM (mês inteiro)
    const ISO = /^\d{4}-\d{2}-\d{2}$/;
    const ultimoDia = (y, m) => `${y}-${String(m).padStart(2, '0')}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;
    let desde, ate;
    if (ISO.test(req.query.desde || '') && ISO.test(req.query.ate || '')) {
      [desde, ate] = [req.query.desde, req.query.ate];
      if (desde > ate) return res.status(400).json({ erro: 'A data inicial é depois da final.' });
      if ((Date.parse(ate) - Date.parse(desde)) / 86400000 > 366) return res.status(400).json({ erro: 'Período máximo de 1 ano.' });
    } else {
      const mes = /^\d{4}-\d{2}$/.test(req.query.mes || '') ? req.query.mes : new Date().toISOString().slice(0, 7);
      const [y, m] = mes.split('-').map(Number);
      [desde, ate] = [mes + '-01', ultimoDia(y, m)];
    }
    const r = await db.relatorioPeriodo(desde, ate, req.query.hoje);
    // mês fechado = do dia 1º ao último dia do MESMO mês → relatório só com entrou/saiu/saldo (sem "a pagar" e projeção)
    const [yi, mi] = desde.split('-').map(Number);
    r.mes_fechado = desde.endsWith('-01') && ate === ultimoDia(yi, mi);
    // saldo real de hoje (Conta Principal Sicoob + contas) e saldo projetado = saldo + entradas previstas − saídas previstas
    const base = await saldoPrincipalCentavos();
    r.saldo_atual = base || 0;
    r.saldo_projetado = (base || 0) + (r.entrada_prevista || 0) - (r.saida_prevista || 0);
    // saldo no INÍCIO do período = saldo de HOJE (Sicoob, ao vivo) − tudo que o extrato movimentou de `desde` até hoje.
    // (o campo saldoAnterior do extrato não é o saldo do dia anterior: veio −60.000 redondo em nov/26, real era −29.121,97)
    // fim = início + entrou − saiu do sistema. O mês não "zera" — pedido da Maressa 15/12.
    try {
      const hojeISO = /^\d{4}-\d{2}-\d{2}$/.test(req.query.hoje || '') ? req.query.hoje : new Date().toISOString().slice(0, 10);
      if (desde <= hojeISO && r.saldo_atual != null) {
        let liquido = 0, nTx = 0; const meses = [];
        let [y, m] = desde.split('-').map(Number);
        const [yh, mh, dh] = hojeISO.split('-').map(Number);
        while (y < yh || (y === yh && m <= mh)) {
          const ini = (y === Number(desde.slice(0, 4)) && m === Number(desde.slice(5, 7))) ? Number(desde.slice(8)) : 1;
          const fim = (y === yh && m === mh) ? dh : Number(ultimoDia(y, m).slice(8));
          const ext = await sicoobExtrato('principal', { mes: m, ano: y, diaInicial: ini, diaFinal: fim });
          let liqMes = 0, nMes = 0;
          for (const t of (ext && ext.transacoes) || []) {
            if (/^SALDO/i.test(String(t.descricao || '').trim())) continue;   // linha de saldo, não é movimento
            const v = Math.round(Math.abs(Number(t.valor) || 0) * 100);
            liqMes += String(t.tipo || '').toUpperCase() === 'CREDITO' ? v : -v; nMes++;
          }
          liquido += liqMes; nTx += nMes;
          // conferência (temporária): por mês, o que o extrato devolveu
          meses.push({ mes: `${String(m).padStart(2, '0')}/${y}`, dias: `${ini}-${fim}`, lancamentos: nMes, liquido: liqMes,
            saldoAnterior: ext && ext.saldoAnterior, saldoAtual: ext && ext.saldoAtual, total_bruto: ((ext && ext.transacoes) || []).length });
          if (++m > 12) { m = 1; y++; }
        }
        r.saldo_inicial = r.saldo_atual - liquido;
        r.saldo_final = r.saldo_inicial + (r.total_entradas || 0) - (r.total_saidas_pagas || 0);
        r.saldo_inicial_conferencia = { saldo_hoje: r.saldo_atual, movimento_extrato: liquido, transacoes: nTx, meses };
      }
    } catch (e) { console.error('saldo inicial (extrato Sicoob):', e.message); }
    res.json(r);
  } catch (e) { next(e); }
});
app.get('/api/fluxo-caixa/previstos-totais', async (req, res, next) => {
  try { res.json(await db.previstosTotais(req.query.hoje)); }
  catch (e) { next(e); }
});
// Busca global (barra do topo)
app.get('/api/busca', requireAuth, async (req, res, next) => {
  try {
    // Busca global expõe boletos/lançamentos com valores → só ADMIN. Campo/Agenda recebem vazio.
    if (req.user.role !== 'ADMIN') return res.json({ colaboradores: [], obras: [], clientes: [], leads: [], boletos: [], lancamentos: [] });
    res.json(await db.buscaGlobal(req.query.q || ''));
  } catch (e) { next(e); }
});
// Calendário da Agenda / sino: eventos (pagamentos, documentos, medições) num intervalo
app.get('/api/agenda/eventos', requireAuth, async (req, res, next) => {
  try {
    const hoje = new Date().toISOString().slice(0, 10);
    const desde = /^\d{4}-\d{2}-\d{2}$/.test(req.query.desde || '') ? req.query.desde : hoje;
    const ate = /^\d{4}-\d{2}-\d{2}$/.test(req.query.ate || '') ? req.query.ate : hoje;
    res.json(await db.agendaEventos(desde, ate, req.user.role));   // CAMPO/AGENDA recebem só dias de serviço (sem valores)
  } catch (e) { next(e); }
});
// ---- PROGRAMAÇÃO DE CONCRETO ----
app.get('/api/programacao-concreto/obras', requireAuth, async (req, res, next) => {
  try { res.json(await db.getObrasConcreto()); } catch (e) { next(e); }
});
app.get('/api/programacao-concreto/config', requireAuth, async (req, res, next) => {
  try {
    const cfg = (await db.getConfig('agenda_concreto_cores')) || {};
    res.json({ cor_polido: cfg.cor_polido || '#1d4ed8', cor_vassourado: cfg.cor_vassourado || '#78350f' });
  } catch (e) { next(e); }
});
app.put('/api/programacao-concreto/config', requireAdmin, async (req, res, next) => {
  try {
    const v = { cor_polido: String(req.body.cor_polido || '#1d4ed8'), cor_vassourado: String(req.body.cor_vassourado || '#78350f') };
    await db.setConfig('agenda_concreto_cores', v);
    res.json({ ok: true });
  } catch (e) { next(e); }
});
app.get('/api/programacao-concreto', requireAuth, async (req, res, next) => {
  try {
    const hoje = new Date().toISOString().slice(0, 10);
    const desde = /^\d{4}-\d{2}-\d{2}$/.test(req.query.desde || '') ? req.query.desde : hoje;
    const ate = /^\d{4}-\d{2}-\d{2}$/.test(req.query.ate || '') ? req.query.ate : hoje;
    res.json(await db.getProgConcreto(desde, ate));
  } catch (e) { next(e); }
});
app.post('/api/programacao-concreto', requireAuth, async (req, res, next) => {
  try {
    const { data, obra_id, piso_polido, piso_vassourado, laje_polido, laje_vassourado, m2_piso_polido, m2_piso_vassourado, m2_laje_polido, m2_laje_vassourado } = req.body;
    if (!data || !obra_id) return res.status(400).json({ erro: 'data e obra_id são obrigatórios' });
    if (!piso_polido && !piso_vassourado && !laje_polido && !laje_vassourado) return res.status(400).json({ erro: 'Selecione ao menos um tipo' });
    const entry = await db.addProgConcreto({ data, obra_id, piso_polido: !!piso_polido, piso_vassourado: !!piso_vassourado, laje_polido: !!laje_polido, laje_vassourado: !!laje_vassourado, m2_piso_polido: Number(m2_piso_polido) || 0, m2_piso_vassourado: Number(m2_piso_vassourado) || 0, m2_laje_polido: Number(m2_laje_polido) || 0, m2_laje_vassourado: Number(m2_laje_vassourado) || 0, criado_por: req.user?.nome || null });
    res.json(entry);
  } catch (e) { next(e); }
});
// Cadastro rápido de obra pela Agenda (campo/agenda não acessam /api/financeiro) — só nome, local, m² e categoria; nada de valor
app.post('/api/programacao-concreto/obra', requireAuth, async (req, res, next) => {
  try {
    const cat = req.body.categoria_servico;
    if (cat && !['CONCRETO', 'FULGET', 'CIMENTO_QUEIMADO', 'RASPAGEM'].includes(cat)) return res.status(400).json({ erro: 'categoria inválida' });
    const obra = await db.createObra({
      cliente: String(req.body.cliente || '').trim().slice(0, 200) || null,
      endereco: String(req.body.endereco || '').trim().slice(0, 300) || null,
      categoria_servico: cat || 'CONCRETO',
      metragem_m2: Math.max(0, Number(req.body.metragem_m2) || 0),
    });
    res.status(201).json({ id: obra.id, cliente: obra.cliente });
  } catch (e) { next(e); }
});
app.delete('/api/programacao-concreto/:id', requireAuth, async (req, res, next) => {
  try { await db.delProgConcreto(req.params.id); res.json({ ok: true }); } catch (e) { next(e); }
});
// Remove da Agenda um item vindo da obra (dia de serviço / início) — só esconde, não altera a obra
app.post('/api/agenda/ocultar', requireAuth, async (req, res, next) => {
  try {
    const { obra_id, data, tipo } = req.body || {};
    if (!obra_id || typeof obra_id !== 'string') return res.status(400).json({ erro: 'obra_id obrigatório' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data || '')) return res.status(400).json({ erro: 'data inválida' });
    if (!['serv_concreto', 'obra', 'piso_polido', 'piso_vassourado', 'laje_polido', 'laje_vassourado'].includes(tipo)) return res.status(400).json({ erro: 'tipo inválido' });
    await db.ocultarItemAgenda({ obra_id, data, tipo, criado_por: req.user?.nome || null });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

app.post('/api/fluxo-caixa/previsto', async (req, res, next) => {
  try {
    const tipo = req.body.tipo === 'SAIDA' ? 'SAIDA' : 'ENTRADA';
    const valor = cents(req.body.valor);
    if (!valor || valor <= 0) return res.status(400).json({ erro: 'valor inválido' });
    const data_movimento = /^\d{4}-\d{2}-\d{2}$/.test(req.body.data_movimento || '') ? req.body.data_movimento : new Date().toISOString().slice(0, 10);
    const categoria = CAT_GASTO.includes(req.body.categoria) ? req.body.categoria : null;
    res.status(201).json(await db.criarPrevisto({ tipo, valor, data_movimento, descricao: req.body.descricao || null, categoria, forma: req.body.forma || null }));
  } catch (e) { next(e); }
});
app.patch('/api/fluxo-caixa/previsto/:id', async (req, res, next) => {
  try {
    const tipo = req.body.tipo === 'SAIDA' ? 'SAIDA' : 'ENTRADA';
    const valor = cents(req.body.valor);
    if (!valor || valor <= 0) return res.status(400).json({ erro: 'valor inválido' });
    const data_movimento = /^\d{4}-\d{2}-\d{2}$/.test(req.body.data_movimento || '') ? req.body.data_movimento : new Date().toISOString().slice(0, 10);
    const categoria = CAT_GASTO.includes(req.body.categoria) ? req.body.categoria : null;
    res.json(await db.updatePrevisto(req.params.id, { tipo, valor, data_movimento, descricao: req.body.descricao || null, categoria, forma: req.body.forma || null }));
  } catch (e) { next(e); }
});
app.delete('/api/fluxo-caixa/previsto/:id', async (req, res, next) => {
  try { await db.deletePrevisto(req.params.id); res.json({ ok: true }); }
  catch (e) { next(e); }
});

// ---------- GESTÃO DE DOCUMENTOS (padrão Inmeta) ----------
app.get('/api/documentos/colaboradores', async (req, res, next) => {
  try {
    res.json(await db.listColaboradoresDocs({
      empresa: req.query.empresa, q: req.query.q, status_colaborador: req.query.status_colaborador || null,
      pendencias: req.query.pendencias === 'true' || req.query.pendencias === '1',
    }));
  } catch (e) { next(e); }
});
app.get('/api/dp/colaborador/:id/documentos', async (req, res, next) => {
  try { res.json(await db.getDocsColaborador(req.params.id)); }
  catch (e) { next(e); }
});
app.get('/api/dp/colaborador/:id/resumo-docs', async (req, res, next) => {
  try {
    const r = await db.resumoColaboradorDocs(req.params.id);
    if (!r) return res.status(404).json({ erro: 'colaborador não encontrado' });
    res.json(r);
  } catch (e) { next(e); }
});
app.post('/api/documentos/:colaboradorId/upload', upload.array('arquivo', 12), async (req, res, next) => {
  try {
    const { codigo } = req.body;
    if (!codigo) return res.status(400).json({ erro: 'codigo é obrigatório' });
    const arquivos = req.files || [];
    let arquivo_url = null; const anexos = [];
    if (arquivos.length && USING_SUPABASE) {
      for (let i = 0; i < arquivos.length; i++) {
        const fl = arquivos[i];
        const safe = (fl.originalname || 'doc').replace(/[^\w.\-]+/g, '_');
        const path = `docs/${req.params.colaboradorId}/${codigo}_${Date.now()}_${i}_${safe}`;
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, fl.buffer, { contentType: fl.mimetype });
        if (upErr) throw upErr;
        const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365);
        const url = signed?.signedUrl || path;
        if (i === 0) arquivo_url = url; else anexos.push({ url, nome: fl.originalname || ('arquivo ' + (i + 1)) });
      }
    }
    const tem_vencimento = req.body.tem_vencimento === 'true' || req.body.tem_vencimento === '1' || req.body.tem_vencimento === true;
    res.status(201).json(await db.upsertDocColaborador(req.params.colaboradorId, {
      codigo, data_emissao: req.body.data_emissao || null, tem_vencimento,
      data_vencimento: req.body.data_vencimento || null, arquivo_url, anexos,
    }));
  } catch (e) { next(e); }
});
app.patch('/api/documentos/:docId/status', async (req, res, next) => {
  try {
    const { status_analise } = req.body;
    if (!['VALIDADO', 'NAO_VALIDADO', 'REPROVADO'].includes(status_analise)) return res.status(400).json({ erro: 'status_analise inválido' });
    res.json(await db.setStatusDoc(req.params.docId, status_analise));
  } catch (e) { next(e); }
});
// Corrigir a data de vencimento de um documento (quando digitada errada, sem reenviar o arquivo)
app.patch('/api/documentos/:docId/vencimento', async (req, res, next) => {
  try {
    const dv = req.body.data_vencimento || null;
    if (dv && !/^\d{4}-\d{2}-\d{2}$/.test(dv)) return res.status(400).json({ erro: 'data_vencimento inválida (use AAAA-MM-DD)' });
    res.json(await db.setVencimentoDoc(req.params.docId, dv));
  } catch (e) { next(e); }
});
app.get('/api/documentos/relatorio-pendencias', async (req, res, next) => {
  try {
    const lista = await db.listColaboradoresDocs({ empresa: req.query.empresa, pendencias: true });
    res.json({ total_pendentes: lista.length, colaboradores: lista });
  } catch (e) { next(e); }
});

// Dashboard financeiro consolidado
app.get('/api/dashboard', async (req, res, next) => {
  try { res.json(await db.dashboardFinanceiro(req.query.empresa || 'TODAS', req.query.periodo || 'mes')); }
  catch (e) { next(e); }
});

// ---------- WHATSAPP (Evolution API) ----------
app.post('/api/test-whatsapp', requireAdmin, async (req, res, next) => {
  try {
    const { number, message } = req.body;
    if (!number || !message) return res.status(400).json({ erro: 'number e message são obrigatórios' });
    const r = await sendTextMessage(number, message);
    res.status(r.success ? 200 : 502).json(r);
  } catch (e) { next(e); }
});

app.get('/api/health', (_req, res) => res.json({ ok: true, storage: USING_SUPABASE ? 'supabase' : 'mock', whatsapp: WHATSAPP_ON, sicoob: sicoobStatus().configurado, cofre_pass: !!process.env.COFRE_PASSWORD, version: process.env.VERCEL_GIT_COMMIT_SHA || 'dev' }));
// Status da integração Sicoob (só presença das credenciais, sem expor valores) — para conferir env vars na Vercel
app.get('/api/sicoob/status', requireAdmin, (_req, res) => res.json(sicoobStatus()));
// Saldo de uma conta (:conta = principal | cofre)
app.get('/api/sicoob/:conta/saldo', requireAdmin, async (req, res) => {
  const acc = String(req.params.conta || '').toLowerCase();
  if (!SICOOB_CONTAS[acc]) return res.status(400).json({ erro: 'conta inválida (use principal ou cofre)' });
  try { res.json(await sicoobSaldo(acc)); }
  catch (e) { res.status(502).json({ erro: e.message || 'falha ao consultar saldo no Sicoob' }); }
});
// Extrato de uma conta e período. ?mes=&ano=&diaInicial=&diaFinal=
app.get('/api/sicoob/:conta/extrato', requireAdmin, async (req, res) => {
  const acc = String(req.params.conta || '').toLowerCase();
  if (!SICOOB_CONTAS[acc]) return res.status(400).json({ erro: 'conta inválida (use principal ou cofre)' });
  const num = (v) => (v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined);
  try {
    const ext = await sicoobExtrato(acc, { mes: num(req.query.mes), ano: num(req.query.ano), diaInicial: num(req.query.diaInicial), diaFinal: num(req.query.diaFinal) });
    if (ext && Array.isArray(ext.transacoes)) ext.transacoes = ext.transacoes.map(t => ({ ...t, categoria: categorizarMov([t.descricao, t.descInfComplementar].filter(Boolean).join(' '), String(t.tipo || '').toUpperCase() === 'CREDITO') }));
    res.json(ext);
  } catch (e) { res.status(502).json({ erro: e.message || 'falha ao consultar extrato no Sicoob' }); }
});
// Importa o extrato de um mês para o Cofre (movimentações), sem duplicar. Body: { mes, ano }
app.post('/api/sicoob/:conta/importar', requireAdmin, async (req, res) => {
  const acc = String(req.params.conta || '').toLowerCase();
  if (!SICOOB_CONTAS[acc]) return res.status(400).json({ erro: 'conta inválida (use principal ou cofre)' });
  const num = (v) => (v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : undefined);
  try {
    const ext = await sicoobExtrato(acc, { mes: num(req.body.mes), ano: num(req.body.ano), diaInicial: num(req.body.diaInicial), diaFinal: num(req.body.diaFinal) });
    const nome = acc === 'principal' ? 'Sicoob — Conta Principal (ECO PISOS)' : 'Sicoob — Cofre (R.B PISOS)';
    res.json(await db.importarExtratoSicoob(acc, ext, { nome }));
  } catch (e) { res.status(502).json({ erro: e.message || 'falha ao importar extrato' }); }
});

app.use((err, _req, res, _next) => {
  if (err && err.status) return res.status(err.status).json({ erro: err.message });
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ erro: 'Arquivo muito grande (máx. 10 MB por este caminho). Use o envio direto.' });
  console.error(err);
  res.status(500).json({ erro: 'erro interno', detalhe: err.message });
});

// Local: sobe o servidor. Na Vercel (serverless), apenas exporta o app.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3400;
  app.listen(PORT, () => {
    console.log(`\n  Raspadora Brasília  →  http://localhost:${PORT}`);
    console.log(`  Armazenamento: ${USING_SUPABASE ? 'Supabase' : 'MOCK (memória)'}\n`);
  });
}

export default app;
