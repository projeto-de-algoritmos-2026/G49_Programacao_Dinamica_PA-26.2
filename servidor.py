import argparse
import os
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PASTA_BASE = os.path.dirname(os.path.abspath(__file__))
PASTA_WEB = os.path.join(PASTA_BASE, "web")
PORTA_PADRAO = 8000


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
