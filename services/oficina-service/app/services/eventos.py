import json
import os
import threading
import uuid
from datetime import datetime, timezone

import pika

from app.logger import log

EXCHANGE = "oficina"
_urls = [u for u in os.environ.get("RABBITMQ_URLS", "").split(",") if u]
_lock = threading.Lock()
_ligacao = None
_canal = None


def _ligar():
    """Liga ao primeiro nó do cluster que responder."""
    global _ligacao, _canal
    erro = RuntimeError("RABBITMQ_URLS não definido")
    for url in _urls:
        try:
            parametros = pika.URLParameters(url)
            parametros.socket_timeout = parametros.stack_timeout = parametros.blocked_connection_timeout = 3
            parametros.connection_attempts = 1
            parametros.heartbeat = 0
            _ligacao = pika.BlockingConnection(parametros)
            _canal = _ligacao.channel()
            _canal.exchange_declare(EXCHANGE, "topic", durable=True)
            _canal.confirm_delivery()
            return
        except Exception as e:
            erro = e
    raise erro


def _enviar(tipo, evento):
    _canal.basic_publish(
        EXCHANGE, tipo, json.dumps(evento).encode(),
        pika.BasicProperties(delivery_mode=2, content_type="application/json", message_id=evento["id"]),
    )


def publicar(tipo: str, dados: dict, request_id: str):
    """Se o RabbitMQ falhar, a operação fica guardada na mesma e o erro vai para os logs."""
    global _canal
    evento = {"id": str(uuid.uuid4()), "tipo": tipo, "data": datetime.now(timezone.utc).isoformat(), "requestId": request_id, "dados": dados}
    with _lock:
        for tentativa in (1, 2):  # a ligação guardada pode ter caído: volta a ligar uma vez
            try:
                if _canal is None or not _canal.is_open:
                    _ligar()
                _enviar(tipo, evento)
                log("info", "evento publicado", request_id=request_id, evento=tipo, eventoId=evento["id"])
                return
            except Exception as erro:
                _canal = None
                if tentativa == 2:
                    log("error", "evento não publicado", request_id=request_id, evento=tipo, dados=dados, erro=repr(erro))
