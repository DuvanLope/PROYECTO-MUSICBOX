
  # MusicBox
## Backend ytmusicapi (FastAPI)

Requisitos: Python 3.10+

1) Instalar dependencias

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --upgrade pip
pip install -r backend/ytmusic_api/requirements.txt
```

2) Autenticación ytmusicapi

- Exporta tus headers de YouTube Music según la documentación de ytmusicapi y colócalos como `backend/ytmusic_api/headers_auth.json`.
- Edita `backend/ytmusic_api/server.py` y usa:

```python
from ytmusicapi import YTMusic
yt = YTMusic("headers_auth.json")
```

3) Ejecutar el servidor

```powershell
uvicorn backend.ytmusic_api.server:app --reload --port 8000
```

## Frontend (Vite + React)

1) Configura el endpoint del backend en tu `.env.local` (copia desde `.env.example`):

```
VITE_YTMUSIC_API_BASE=http://localhost:8000
```

2) Ejecuta el frontend

```powershell
npm run dev
```

La app buscará artistas, géneros y generará playlists únicamente a través del backend de ytmusicapi.


  This is a code bundle for MusicBox. The original project is available at https://www.figma.com/design/PYWOaTU0dE4y67aKr3DQ3Q/MusicBox.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.
  