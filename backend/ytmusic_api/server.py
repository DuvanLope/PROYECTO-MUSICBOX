from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from ytmusicapi import YTMusic
import os

def _init_yt() -> YTMusic:
    # Intenta cargar headers_auth.json automáticamente si existe
    headers_path = os.path.join(os.path.dirname(__file__), "headers_auth.json")
    if os.path.isfile(headers_path):
        return YTMusic(headers_path)
    return YTMusic()

yt = _init_yt()

app = FastAPI(title="ytmusic-api-wrapper", version="0.1.0")

# CORS para permitir al frontend (Vite) conectarse
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


class Filters(BaseModel):
    artists: List[str] = []
    genres: List[str] = []
    moods: List[str] = []
    limit: Optional[int] = 30


def _duration_to_seconds(value):
    if value is None:
        return 180
    if isinstance(value, (int, float)):
        return int(value)
    # formato "mm:ss" o "hh:mm:ss"
    if isinstance(value, str) and ":" in value:
        parts = [int(p) for p in value.split(":")]
        if len(parts) == 2:
            m, s = parts
            return m * 60 + s
        if len(parts) == 3:
            h, m, s = parts
            return h * 3600 + m * 60 + s
    # fallback
    try:
        return int(float(value))
    except Exception:
        return 180


@app.get("/search/artists")
def search_artists(q: str = Query(..., min_length=1), limit: int = 20):
    try:
        res = yt.search(q, filter="artists") or []
        items = [
            {
                "id": it.get("browseId") or it.get("channelId") or it.get("artist") or it.get("title"),
                "name": it.get("artist") or it.get("title") or "",
                "thumbnails": it.get("thumbnails") or [],
            }
            for it in res[: max(1, min(limit, 50))]
        ]
        return {"artists": items}
    except Exception as e:
        return {"artists": [], "error": str(e)}


@app.get("/browse/trending-artists")
def trending_artists(genres: Optional[str] = "", limit: int = 40):
    try:
        items = []
        genre_list = [g.strip() for g in (genres.split(",") if genres else []) if g.strip()]
        if not genre_list:
            genre_list = ["pop", "rock", "latin", "hip hop", "electronic"]
        per_genre = max(5, (limit // max(1, len(genre_list))))
        for g in genre_list:
            res = yt.search(g, filter="artists") or []
            for it in res[:per_genre]:
                items.append(
                    {
                        "id": it.get("browseId") or it.get("channelId") or it.get("artist") or it.get("title"),
                        "name": it.get("artist") or it.get("title") or "",
                        "thumbnails": it.get("thumbnails") or [],
                    }
                )
        # dedupe por id
        seen, dedup = set(), []
        for a in items:
            if not a.get("id"):
                continue
            if a["id"] in seen:
                continue
            seen.add(a["id"])
            dedup.append(a)
        return {"artists": dedup[: max(1, min(limit, 100))]}
    except Exception as e:
        return {"artists": [], "error": str(e)}


@app.get("/browse/genres")
def list_genres():
    # Puedes mejorar esta lista desde otra fuente o mantenerla simple
    return {
        "genres": [
            {"id": "pop", "name": "Pop"},
            {"id": "rock", "name": "Rock"},
            {"id": "hip-hop", "name": "Hip Hop"},
            {"id": "latin", "name": "Latino"},
            {"id": "electronic", "name": "Electrónica"},
            {"id": "indie", "name": "Indie"},
            {"id": "classical", "name": "Clásica"},
            {"id": "jazz", "name": "Jazz"},
        ]
    }


@app.post("/playlist/from-filters")
def playlist_from_filters(body: Filters):
    try:
        # Heurística simple: combina artistas, géneros y moods
        terms = (body.artists or [])[:3] + (body.genres or [])[:2] + (body.moods or [])[:2]
        query = " ".join([t for t in terms if t]) or "music"
        res = yt.search(query, filter="songs") or []
        limit = max(1, min(body.limit or 30, 50))
        items = []
        for it in res[:limit]:
            artists = it.get("artists") or []
            album = it.get("album") or {}
            items.append(
                {
                    "videoId": it.get("videoId"),
                    "title": it.get("title"),
                    "artists": [{"name": (artists[0].get("name") if artists else "")}],
                    "album": {"name": album.get("name", "")},
                    # Normaliza duración a segundos
                    "duration_seconds": _duration_to_seconds(it.get("duration_seconds") or it.get("duration")),
                    "thumbnails": it.get("thumbnails") or [],
                }
            )
        return {"tracks": items}
    except Exception as e:
        return {"tracks": [], "error": str(e)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)


