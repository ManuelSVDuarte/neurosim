# NeuroSim Backend (Python)

Backend simples em Python puro (sem dependências externas).

## Como rodar

```bash
cd backend
python3 server.py
```

Sobe em `http://localhost:3001`.

## Endpoints

- `GET /api/casos`
- `GET /api/casos/:id`
- `POST /api/sessao`
- `POST /api/sessao/:id/acao`
- `GET /api/sessao/:id/resultado`
- `GET /health`
