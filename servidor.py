import argparse
import json
import os
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from algoritmos.mochila import mochila_iterativa, mochila_recursiva

if getattr(sys, "frozen", False):
    PASTA_BASE = sys._MEIPASS
else:
    PASTA_BASE = os.path.dirname(os.path.abspath(__file__))
PASTA_WEB = os.path.join(PASTA_BASE, "web")
PORTA_PADRAO = 8000
LIMITE_CELULAS = 2000000
LIMITE_CORPO = 1000000


class Servidor(ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".css": "text/css",
        ".html": "text/html",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PASTA_WEB, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def responder_json(self, codigo, dados):
        corpo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_POST(self):
        if self.path != "/api/mochila":
            self.responder_json(404, {"erro": "Rota não encontrada."})
            return

        try:
            tamanho = int(self.headers.get("Content-Length", 0))
        except ValueError:
            tamanho = 0
        if tamanho <= 0 or tamanho > LIMITE_CORPO:
            self.responder_json(400, {"erro": "Corpo da requisição ausente ou grande demais."})
            return

        try:
            dados = json.loads(self.rfile.read(tamanho).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            self.responder_json(400, {"erro": "JSON inválido."})
            return

        try:
            resultado = resolver_mochila(dados)
        except (ValueError, KeyError, TypeError) as erro:
            self.responder_json(400, {"erro": str(erro)})
            return
        except RecursionError:
            self.responder_json(400, {"erro": "Itens demais para a versão recursiva."})
            return

        self.responder_json(200, resultado)


def resolver_mochila(dados):
    if not isinstance(dados, dict):
        raise ValueError("O corpo deve ser um objeto JSON.")

    itens = dados.get("itens")
    capacidade = dados.get("capacidade")
    metodo = dados.get("metodo", "iterativa")

    if not isinstance(itens, list) or not all(isinstance(i, dict) for i in itens):
        raise ValueError("O campo 'itens' deve ser uma lista de objetos com peso e valor.")
    for item in itens:
        if "peso" not in item or "valor" not in item:
            raise ValueError("Cada item precisa dos campos 'peso' e 'valor'.")
    if isinstance(capacidade, int) and (len(itens) + 1) * (capacidade + 1) > LIMITE_CELULAS:
        raise ValueError("Entrada grande demais para a tabela DP.")

    if metodo == "iterativa":
        return mochila_iterativa(itens, capacidade)
    if metodo == "recursiva":
        return mochila_recursiva(itens, capacidade)
    raise ValueError("Método inválido. Use 'iterativa' ou 'recursiva'.")


def ler_argumentos():
    parser = argparse.ArgumentParser(description="Servidor do jogo Dungeon da Mochila")
    parser.add_argument(
        "-p", "--porta",
        type=int,
        default=PORTA_PADRAO,
        help="porta do servidor (padrão: %d)" % PORTA_PADRAO,
    )
    parser.add_argument(
        "--sem-navegador",
        action="store_true",
        help="não abre o navegador automaticamente",
    )
    return parser.parse_args()


def main():
    args = ler_argumentos()

    if args.porta < 1 or args.porta > 65535:
        print("Porta inválida. Use um valor entre 1 e 65535.")
        sys.exit(1)

    try:
        servidor = Servidor(("127.0.0.1", args.porta), Handler)
    except OSError:
        print("Não foi possível usar a porta %d (já está em uso?)." % args.porta)
        print("Tente outra: python servidor.py --porta 8080")
        sys.exit(1)

    url = "http://localhost:%d/" % args.porta
    print("Servidor rodando em %s" % url)
    print("Pressione Ctrl+C para encerrar.")

    if not args.sem_navegador:
        webbrowser.open(url)

    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor encerrado.")
    finally:
        servidor.server_close()


if __name__ == "__main__":
    main()
