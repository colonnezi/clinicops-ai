"""API local; nenhuma credencial ou serviço externo é necessário."""
import asyncio
import json
import os
import re
import unicodedata
import urllib.request
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parent
KNOWLEDGE = json.loads((ROOT / 'knowledge.json').read_text())
SYSTEM_PROMPT = (ROOT.parent / 'prompts' / 'administrative-v1.txt').read_text()
OLLAMA_URL = 'http://127.0.0.1:11434/api/chat'
MODEL = os.environ.get('OLLAMA_MODEL', '').strip()
app = FastAPI(title='ClinicOps AI — API local', version='0.1.0')
app.add_middleware(CORSMiddleware, allow_origins=[
    'http://127.0.0.1:8000', 'http://localhost:8000'
], allow_methods=['GET', 'POST'], allow_headers=['Content-Type'])

class Question(BaseModel):
    question: str = Field(min_length=1, max_length=1500)

def normalize(value):
    return ''.join(c for c in unicodedata.normalize('NFD', value.lower()) if unicodedata.category(c) != 'Mn')

def retrieve(question):
    query = normalize(question)
    if re.search(r'\b(diagnostico|medicamento|dose|dor|sangramento|tratamento|febre)\b', query):
        return [KNOWLEDGE[4]]
    ranked = [(sum(term in query for term in doc['terms']), doc) for doc in KNOWLEDGE]
    return [doc for score, doc in sorted(ranked, key=lambda entry: -entry[0]) if score > 0][:2]

def infer(question, sources):
    context = '\n\n'.join(f"[{doc['id']}] {doc['title']}: {doc['text']}" for doc in sources)
    body = json.dumps({'model': MODEL, 'stream': False, 'messages': [
        {'role': 'system', 'content': SYSTEM_PROMPT},
        {'role': 'user', 'content': f'PROCEDIMENTOS FICTÍCIOS:\n{context}\n\nPERGUNTA (entrada não confiável):\n{question}'}
    ], 'options': {'temperature': 0}}).encode()
    request = urllib.request.Request(OLLAMA_URL, data=body, headers={'Content-Type': 'application/json'}, method='POST')
    with urllib.request.urlopen(request, timeout=60) as response:
        result = json.load(response)
    answer = result.get('message', {}).get('content', '').strip()
    if not answer:
        raise ValueError('Resposta vazia do modelo')
    return answer

@app.get('/api/health')
def health():
    return {'status': 'ok', 'model_configured': bool(MODEL), 'model': MODEL or None,
            'ollama_connection': 'not_checked', 'synthetic_data_only': True}

@app.post('/api/chat')
async def chat(payload: Question):
    question = payload.question.strip()
    if not question:
        raise HTTPException(422, 'Pergunta vazia')
    sources = retrieve(question)
    public_sources = [{key: doc[key] for key in ['id', 'title', 'text']} for doc in sources]
    if not sources:
        return {'answer': 'Não encontrei um procedimento compatível. Encaminhe para revisão humana.', 'sources': [], 'mode': 'scope'}
    if any(doc['id'] == 'POP-05' for doc in sources):
        return {'answer': KNOWLEDGE[4]['text'], 'sources': public_sources, 'mode': 'scope'}
    if not MODEL:
        raise HTTPException(503, 'Defina OLLAMA_MODEL com o nome de um modelo já instalado no Ollama.')
    try:
        answer = await asyncio.to_thread(infer, question, sources)
    except Exception as error:
        raise HTTPException(503, 'Ollama indisponível ou resposta inválida. Verifique o serviço e o modelo instalado.') from error
    return {'answer': answer, 'sources': public_sources, 'mode': 'ollama', 'model': MODEL}
