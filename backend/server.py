#!/usr/bin/env python3
"""
NeuroSim Backend — Python puro (stdlib)
Sem dependências externas. Roda com: python3 server.py
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import time
import uuid
from urllib.parse import urlparse, parse_qs

# Dados dos casos (achados esperados ficam só no servidor)
CASOS = [
    {
        "id": "caso-001",
        "titulo": "Tontura posicional",
        "resumo": "Paciente de 62 anos com episódios breves de vertigem ao deitar ou virar na cama.",
        "dificuldade": "Intermediário",
        "tags": ["Dix-Hallpike", "BPPV", "Romberg"],
        "anamnese": "Sr. João, 62 anos, relata há 3 semanas episódios de tontura giratória de curta duração (menos de 1 minuto) que surgem ao deitar, ao virar na cama ou ao olhar para cima. Sem zumbido, hipoacusia ou sintomas neurológicos focais. Exame neurológico de base normal.",
        "achadosEsperados": {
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
        "id": "caso-002",
        "titulo": "Paresia sutil de membro superior",
        "resumo": "Paciente com queixa de dificuldade leve no braço direito após episódio de fraqueza transitória.",
        "dificuldade": "Intermediário",
        "tags": ["Mingazzini", "Pronador", "Força"],
        "anamnese": "Sr. João, 58 anos, refere há 10 dias sensação de “braço pesado” à direita e dificuldade para abotoar a camisa. Sem dor. História de hipertensão. Exame de força contra resistência aparentemente normal, mas manobras deficitárias alteradas.",
        "achadosEsperados": {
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
        "id": "caso-003",
        "titulo": "Síndrome cerebelar",
        "resumo": "Paciente com incoordenação de tronco e alterações de equilíbrio.",
        "dificuldade": "Avançado",
        "tags": ["Romberg", "Sinergia tronco", "Fournier", "Rechaço"],
        "anamnese": "Sr. João, 55 anos, com história de ataxia progressiva. Relata dificuldade para caminhar em linha reta e sensação de instabilidade mesmo com olhos abertos. Sem paresia evidente.",
        "achadosEsperados": {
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
]

# Sessões em memória
sessoes = {}

def validar_resposta(caso_id, manobra, resposta):
    """Valida a resposta do usuário contra o achado esperado do caso."""
    caso = next((c for c in CASOS if c["id"] == caso_id), None)
    if not caso or not manobra:
        return None
    esperado = caso.get("achadosEsperados", {}).get(manobra)
    if esperado is None:
        return None
    return str(resposta).strip().lower() == str(esperado).strip().lower()

def criar_sessao(caso_id, modo):
    sid = f"sess-{int(time.time())}-{uuid.uuid4().hex[:6]}"
    sessoes[sid] = {
        "id": sid,
        "casoId": caso_id,
        "modo": modo,
        "iniciadoEm": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "progresso": {},
        "pontos": 0,
        "acoes": []
    }
    return sessoes[sid]

class Handler(BaseHTTPRequestHandler):
    def _set_headers(self, status=200, content_type="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_OPTIONS(self):
        self._set_headers(200)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/health":
            self._set_headers()
            self.wfile.write(json.dumps({"status": "ok", "service": "neurosim-backend-python"}).encode())
            return

        if path == "/api/casos":
            lista = [{k: v for k, v in c.items() if k != "achadosEsperados"} for c in CASOS]
            self._set_headers()
            self.wfile.write(json.dumps(lista).encode())
            return

        if path.startswith("/api/casos/"):
            cid = path.split("/")[-1]
            caso = next((c for c in CASOS if c["id"] == cid), None)
            if not caso:
                self._set_headers(404)
                self.wfile.write(json.dumps({"erro": "Caso não encontrado"}).encode())
                return
            publico = {k: v for k, v in caso.items() if k != "achadosEsperados"}
            self._set_headers()
            self.wfile.write(json.dumps(publico).encode())
            return

        if path.startswith("/api/sessao/") and path.endswith("/resultado"):
            sid = path.split("/")[3]
            sess = sessoes.get(sid)
            if not sess:
                self._set_headers(404)
                self.wfile.write(json.dumps({"erro": "Sessão não encontrada"}).encode())
                return
            caso = next((c for c in CASOS if c["id"] == sess["casoId"]), {})
            resultado = {
                "sessaoId": sess["id"],
                "casoId": sess["casoId"],
                "modo": sess["modo"],
                "pontos": sess["pontos"],
                "progresso": sess["progresso"],
                "achadosEsperados": caso.get("achadosEsperados", {}),
                "totalAcoes": len(sess["acoes"])
            }
            self._set_headers()
            self.wfile.write(json.dumps(resultado).encode())
            return

        self._set_headers(404)
        self.wfile.write(json.dumps({"erro": "Rota não encontrada"}).encode())

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length).decode() if length else "{}"
        try:
            data = json.loads(body) if body else {}
        except:
            data = {}

        if path == "/api/sessao":
            caso_id = data.get("casoId")
            modo = data.get("modo", "treino")
            if not any(c["id"] == caso_id for c in CASOS):
                self._set_headers(404)
                self.wfile.write(json.dumps({"erro": "Caso não encontrado"}).encode())
                return
            sess = criar_sessao(caso_id, modo)
            self._set_headers(201)
            self.wfile.write(json.dumps({
                "sessaoId": sess["id"],
                "casoId": sess["casoId"],
                "modo": sess["modo"],
                "iniciadoEm": sess["iniciadoEm"]
            }).encode())
            return

        if path.startswith("/api/sessao/") and path.endswith("/acao"):
            sid = path.split("/")[3]
            sess = sessoes.get(sid)
            if not sess:
                self._set_headers(404)
                self.wfile.write(json.dumps({"erro": "Sessão não encontrada"}).encode())
                return
            manobra = data.get("manobra")
            resposta = data.get("resposta")
            correto_servidor = validar_resposta(sess["casoId"], manobra, resposta)
            correto = correto_servidor if correto_servidor is not None else bool(data.get("correto"))

            acao = {
                "manobra": manobra,
                "passo": data.get("passo"),
                "resposta": resposta,
                "correto": correto,
                "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            }
            sess["acoes"].append(acao)
            pontos_acao = data.get("pontos", 10)
            if correto:
                sess["pontos"] += pontos_acao
            if manobra:
                if manobra not in sess["progresso"]:
                    sess["progresso"][manobra] = {"acertos": 0, "erros": 0}
                if correto:
                    sess["progresso"][manobra]["acertos"] += 1
                else:
                    sess["progresso"][manobra]["erros"] += 1
            self._set_headers()
            self.wfile.write(json.dumps({
                "ok": True,
                "correto": correto,
                "pontosAtuais": sess["pontos"],
                "feedback": "Correto" if correto else "Incorreto",
                "achadoEsperado": next((c.get("achadosEsperados", {}).get(manobra) for c in CASOS if c["id"] == sess["casoId"]), None)
            }).encode())
            return

        self._set_headers(404)
        self.wfile.write(json.dumps({"erro": "Rota não encontrada"}).encode())

    def log_message(self, format, *args):
        print(f"[{self.log_date_time_string()}] {args[0]}")

if __name__ == "__main__":
    port = 3001
    server = HTTPServer(("0.0.0.0", port), Handler)
    print(f"NeuroSim Backend (Python) rodando em http://localhost:{port}")
    server.serve_forever()
