/**
 * Camada de dados NeuroSim
 * Funciona com backend (localhost:3001) ou 100% offline (GitHub Pages).
 */

const API_BASE = "http://localhost:3001/api";

const CASOS_LOCAIS = [
  {
    id: "caso-001",
    titulo: "Tontura posicional",
    resumo: "Paciente de 62 anos com episódios breves de vertigem ao deitar ou virar na cama.",
    dificuldade: "Intermediário",
    tags: ["Dix-Hallpike", "BPPV", "Romberg"],
    anamnese: "Sr. João, 62 anos, relata há 3 semanas episódios de tontura giratória de curta duração (menos de 1 minuto) que surgem ao deitar, ao virar na cama ou ao olhar para cima. Sem zumbido, hipoacusia ou sintomas neurológicos focais. Exame neurológico de base normal.",
    achadosEsperados: {
      "dix-hallpike": "positivo-direito",
      "romberg": "negativo",
      "forca": "grau5",
      "tonus": "normal",
      "sinergia-tronco": "normal",
      "sensibilizadas": "normal",
      "rechaco": "normal",
      "fournier": "normal",
      "deficitarias": "normal"
    }
  },
  {
    id: "caso-002",
    titulo: "Paresia sutil de membro superior",
    resumo: "Paciente com queixa de dificuldade leve no braço direito após episódio de fraqueza transitória.",
    dificuldade: "Intermediário",
    tags: ["Mingazzini", "Pronador", "Força"],
    anamnese: "Sr. João, 58 anos, refere há 10 dias sensação de “braço pesado” à direita e dificuldade para abotoar a camisa. Sem dor. História de hipertensão. Exame de força contra resistência aparentemente normal, mas manobras deficitárias alteradas.",
    achadosEsperados: {
      "dix-hallpike": "negativo",
      "romberg": "negativo",
      "forca": "grau4",
      "tonus": "normal",
      "sinergia-tronco": "normal",
      "sensibilizadas": "normal",
      "rechaco": "normal",
      "fournier": "normal",
      "deficitarias": "alterada"
    }
  },
  {
    id: "caso-003",
    titulo: "Síndrome cerebelar",
    resumo: "Paciente com incoordenação de tronco e alterações de equilíbrio.",
    dificuldade: "Avançado",
    tags: ["Romberg", "Sinergia tronco", "Fournier", "Rechaço"],
    anamnese: "Sr. João, 55 anos, com história de ataxia progressiva. Relata dificuldade para caminhar em linha reta e sensação de instabilidade mesmo com olhos abertos. Sem paresia evidente.",
    achadosEsperados: {
      "dix-hallpike": "negativo",
      "romberg": "instavel-olhos-abertos",
      "forca": "grau5",
      "tonus": "normal",
      "sinergia-tronco": "incoordenacao",
      "sensibilizadas": "dificuldade",
      "rechaco": "aumentado",
      "fournier": "nao-freia",
      "deficitarias": "normal"
    }
  }
];

const MANOBRAS = {
  "sinergia-tronco": { nome: "Sinergia do tronco", pagina: "manobra-sinergia.html" },
  "romberg": { nome: "Manobra de Romberg", pagina: "manobra-romberg.html" },
  "sensibilizadas": { nome: "Manobras sensibilizadas", pagina: "manobra-sensibilizadas.html" },
  "dix-hallpike": { nome: "Dix-Hallpike", pagina: "manobra-dix-hallpike.html" },
  "rechaco": { nome: "Manobra do rechaço", pagina: "manobra-rechaco.html" },
  "fournier": { nome: "Manobra de Fournier", pagina: "manobra-fournier.html" },
  "deficitarias": { nome: "Manobras deficitárias", pagina: "manobra-deficitarias.html" },
  "tonus": { nome: "Tônus", pagina: "manobra-tonus.html" },
  "forca": { nome: "Força", pagina: "manobra-forca.html" }
};

const sessoesLocais = {};

function criarSessaoLocal(casoId, modo) {
  const sid = "local-" + Date.now();
  sessoesLocais[sid] = {
    id: sid,
    casoId,
    modo,
    iniciadoEm: new Date().toISOString(),
    pontos: 0,
    progresso: {},
    acoes: []
  };
  return sessoesLocais[sid];
}

function validarLocal(casoId, manobra, resposta) {
  const caso = CASOS_LOCAIS.find(c => c.id === casoId);
  if (!caso || !manobra) return null;
  const esperado = caso.achadosEsperados?.[manobra];
  if (!esperado) return null;
  return String(resposta).trim().toLowerCase() === String(esperado).trim().toLowerCase();
}

const api = {
  async getCasos() {
    try {
      const res = await fetch(`${API_BASE}/casos`);
      if (res.ok) return res.json();
    } catch (e) {}
    return CASOS_LOCAIS.map(({ achadosEsperados, ...c }) => c);
  },

  async getCaso(id) {
    try {
      const res = await fetch(`${API_BASE}/casos/${id}`);
      if (res.ok) return res.json();
    } catch (e) {}
    const caso = CASOS_LOCAIS.find(c => c.id === id);
    if (!caso) throw new Error("Caso não encontrado");
    const { achadosEsperados, ...publico } = caso;
    return publico;
  },

  async iniciarSessao(casoId, modo) {
    try {
      const res = await fetch(`${API_BASE}/sessao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ casoId, modo })
      });
      if (res.ok) return res.json();
    } catch (e) {}
    const sess = criarSessaoLocal(casoId, modo);
    return { sessaoId: sess.id, casoId, modo, iniciadoEm: sess.iniciadoEm };
  },

  async registrarAcao(sessaoId, acao) {
    try {
      const res = await fetch(`${API_BASE}/sessao/${sessaoId}/acao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(acao)
      });
      if (res.ok) return res.json();
    } catch (e) {}

    const sess = sessoesLocais[sessaoId];
    if (!sess) return { ok: false, correto: false, pontosAtuais: 0 };

    const correto = validarLocal(sess.casoId, acao.manobra, acao.resposta);
    const pontosAcao = acao.pontos || 10;
    if (correto) sess.pontos += pontosAcao;

    if (acao.manobra) {
      if (!sess.progresso[acao.manobra]) sess.progresso[acao.manobra] = { acertos: 0, erros: 0 };
      if (correto) sess.progresso[acao.manobra].acertos++;
      else sess.progresso[acao.manobra].erros++;
    }
    sess.acoes.push({ ...acao, correto, timestamp: new Date().toISOString() });

    return {
      ok: true,
      correto,
      pontosAtuais: sess.pontos,
      feedback: correto ? "Correto" : "Incorreto",
      achadoEsperado: CASOS_LOCAIS.find(c => c.id === sess.casoId)?.achadosEsperados?.[acao.manobra]
    };
  },

  async getResultado(sessaoId) {
    try {
      const res = await fetch(`${API_BASE}/sessao/${sessaoId}/resultado`);
      if (res.ok) return res.json();
    } catch (e) {}

    const sess = sessoesLocais[sessaoId];
    if (!sess) return null;
    const caso = CASOS_LOCAIS.find(c => c.id === sess.casoId) || {};
    return {
      sessaoId: sess.id,
      casoId: sess.casoId,
      modo: sess.modo,
      pontos: sess.pontos,
      progresso: sess.progresso,
      achadosEsperados: caso.achadosEsperados || {},
      totalAcoes: sess.acoes.length
    };
  }
};

let sessaoAtual = null;

function getSessao() { return sessaoAtual; }
function setSessao(s) {
  sessaoAtual = s;
  try { sessionStorage.setItem("neurosim_sessao", JSON.stringify(s)); } catch (e) {}
}
function loadSessao() {
  try {
    const raw = sessionStorage.getItem("neurosim_sessao");
    if (raw) sessaoAtual = JSON.parse(raw);
  } catch (e) {}
  return sessaoAtual;
}

async function garantirSessao(casoId, modo) {
  let sess = getSessao();
  if (!sess || sess.casoId !== casoId) {
    sess = await api.iniciarSessao(casoId, modo);
    setSessao(sess);
  }
  return sess;
}

window.NeuroSim = {
  api,
  MANOBRAS,
  getSessao,
  setSessao,
  loadSessao,
  garantirSessao,
  API_BASE,
  CASOS_LOCAIS
};
