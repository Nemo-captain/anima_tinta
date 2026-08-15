from pydantic import BaseModel
from typing import List

class Taxonomy(BaseModel):
    domain: str
    tags: List[str]
    subdomain: str

class AccessControl(BaseModel):
    level: str
    owner: str

class DocumentMetadata(BaseModel):
    title: str
    source_url: str
    extraction_date: str
    content_hash: str
    taxonomy: Taxonomy
    access_control: AccessControl

class Payload(BaseModel):
    raw_text: str
    node_count: int
    char_length: int

class AnimaIngest(BaseModel):
    document_metadata: DocumentMetadata
    payload: Payload

class ApiKeyPayload(BaseModel):
    api_key: str

class DogmasPayload(BaseModel):
    system_prompt: str
    temperatura: float
    tolerancia: float

class ConsultaInfo(BaseModel):
    pregunta: str
    nodos: int = 3