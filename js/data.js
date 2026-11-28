/**
 * Camada de dados — conectada ao backend NeuroSim
 * Backend: http://localhost:3001
 */

const API_BASE = "http://localhost:3001/api";

const MANOBRAS = {
  "romberg": { nome: "Manobra de Romberg", pagina: "manobra-romberg.html" },
  "dix-hallpike": { nome: "Dix-Hallpike", pagina: "manobra-dix-hallpike.html" },
  "forca": { nome: "Força", pagina: "manobra-forca.html" },
  "tonus": { nome: "Tônus", pagina: "manobra-tonus.html" },
  "deficitarias": { nome: "Manobras deficitárias", pagina: "manobra-deficitarias.html" }
};

const api = {
  async getCasos() {
    const res = await fetch(`${API_BASE}/casos`);
    if (!res.ok) throw new Error("Erro ao buscar casos");
    return res.json();
  },
  async getCaso(id) {
    const res = await fetch(`${API_BASE}/casos/${id}`);
    if (!res.ok) throw new Error("Caso não encontrado");
    return res.json();
  },
  async iniciarSessao(casoId, modo) {
    const res = await fetch(`${API_BASE}/sessao`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ casoId, modo })
    });
    if (!res.ok) throw new Error("Erro ao iniciar sessão");
    return res.json();
  },
  async registrarAcao(sessaoId, acao) {
    const res = await fetch(`${API_BASE}/sessao/${sessaoId}/acao`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(acao)
    });
    if (!res.ok) throw new Error("Erro ao registrar ação");
    return res.json();
  },
  async getResultado(sessaoId) {
    const res = await fetch(`${API_BASE}/sessao/${sessaoId}/resultado`);
    if (!res.ok) throw new Error("Erro ao buscar resultado");
    return res.json();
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

window.NeuroSim = { api, MANOBRAS, getSessao, setSessao, loadSessao, garantirSessao, API_BASE };
