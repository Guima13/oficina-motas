import json
import logging
import sys
from datetime import datetime, timezone


class FormatoJson(logging.Formatter):
    """Uma linha JSON por registo, com o nome do serviço (como os serviços em Node.js)."""

    def format(self, record):
        linha = {
            "level": record.levelname.lower().replace("warning", "warn"),
            "time": datetime.now(timezone.utc).isoformat(),
            "servico": "oficina-service",
            "msg": record.getMessage(),
            **getattr(record, "extra", {}),
        }
        if record.exc_info:
            linha["erro"] = self.formatException(record.exc_info)
        return json.dumps(linha, ensure_ascii=False, default=str)


_saida = logging.StreamHandler(sys.stdout)
_saida.setFormatter(FormatoJson())
logging.basicConfig(level=logging.INFO, handlers=[_saida], force=True)
logging.getLogger("pika").setLevel(logging.CRITICAL)
logging.getLogger("httpx").setLevel(logging.WARNING)

NIVEIS = {"info": logging.INFO, "warn": logging.WARNING, "error": logging.ERROR}
_logger = logging.getLogger("oficina")


def log(nivel, msg, exc_info=False, **extra):
    _logger.log(NIVEIS[nivel], msg, exc_info=exc_info, extra={"extra": extra})
