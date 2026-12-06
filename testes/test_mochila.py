import itertools
import json
import os
import random
import sys
import threading
import unittest
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from algoritmos.mochila import mochila_iterativa, mochila_recursiva
from servidor import Handler, Servidor

VERSOES = [mochila_iterativa, mochila_recursiva]


class HandlerSilencioso(Handler):
    def log_message(self, formato, *args):
        pass


def item(peso, valor, nome="item"):
    return {"nome": nome, "peso": peso, "valor": valor}


def forca_bruta(itens, capacidade):
    melhor = 0
    for qtd in range(len(itens) + 1):
        for combinacao in itertools.combinations(itens, qtd):
            peso = sum(i["peso"] for i in combinacao)
            valor = sum(i["valor"] for i in combinacao)
            if peso <= capacidade and valor > melhor:
                melhor = valor
    return melhor


class TestCasosSimples(unittest.TestCase):
    def test_exemplo_classico(self):
        itens = [item(2, 3), item(3, 4), item(4, 5), item(5, 6)]
        for versao in VERSOES:
            resultado = versao(itens, 5)
            self.assertEqual(resultado["valor_otimo"], 7)
            self.assertEqual(resultado["escolhidos"], [0, 1])
            self.assertEqual(resultado["peso_total"], 5)

    def test_todos_cabem(self):
        itens = [item(1, 10), item(2, 20), item(3, 30)]
        for versao in VERSOES:
            resultado = versao(itens, 10)
            self.assertEqual(resultado["valor_otimo"], 60)
            self.assertEqual(resultado["escolhidos"], [0, 1, 2])

    def test_escolhe_um_item_de_maior_valor(self):
        itens = [item(5, 10), item(4, 40), item(6, 30), item(3, 50)]
        for versao in VERSOES:
            resultado = versao(itens, 10)
            self.assertEqual(resultado["valor_otimo"], 90)
            self.assertEqual(resultado["escolhidos"], [1, 3])

    def test_item_nao_e_dividido(self):
        itens = [item(10, 100), item(6, 60), item(6, 60)]
        for versao in VERSOES:
            resultado = versao(itens, 12)
            self.assertEqual(resultado["valor_otimo"], 120)
            self.assertEqual(resultado["escolhidos"], [1, 2])

    def test_lista_vazia(self):
        for versao in VERSOES:
            resultado = versao([], 10)
            self.assertEqual(resultado["valor_otimo"], 0)
            self.assertEqual(resultado["escolhidos"], [])
            self.assertEqual(resultado["caminho"], [[0, 10]])


class TestCasosLimite(unittest.TestCase):
    def test_capacidade_zero(self):
        itens = [item(1, 10), item(2, 20)]
        for versao in VERSOES:
            resultado = versao(itens, 0)
            self.assertEqual(resultado["valor_otimo"], 0)
            self.assertEqual(resultado["escolhidos"], [])
            self.assertEqual(len(resultado["tabela"][0]), 1)

    def test_item_que_nao_cabe(self):
        itens = [item(20, 100)]
        for versao in VERSOES:
            resultado = versao(itens, 10)
            self.assertEqual(resultado["valor_otimo"], 0)
            self.assertEqual(resultado["escolhidos"], [])

    def test_so_um_item_cabe(self):
        itens = [item(20, 100), item(3, 5), item(30, 200)]
        for versao in VERSOES:
            resultado = versao(itens, 10)
            self.assertEqual(resultado["valor_otimo"], 5)
            self.assertEqual(resultado["escolhidos"], [1])

    def test_item_com_peso_exato_da_capacidade(self):
        for versao in VERSOES:
            resultado = versao([item(7, 9)], 7)
            self.assertEqual(resultado["valor_otimo"], 9)
            self.assertEqual(resultado["escolhidos"], [0])

    def test_item_de_peso_zero(self):
        itens = [item(0, 5), item(4, 3)]
        for versao in VERSOES:
            resultado = versao(itens, 4)
            self.assertEqual(resultado["valor_otimo"], 8)
            self.assertEqual(resultado["escolhidos"], [0, 1])

    def test_entradas_invalidas(self):
        for versao in VERSOES:
            with self.assertRaises(ValueError):
                versao([item(1, 1)], -1)
            with self.assertRaises(ValueError):
                versao([item(-1, 1)], 5)
            with self.assertRaises(ValueError):
                versao([item(1, -1)], 5)
            with self.assertRaises(ValueError):
                versao([item(1.5, 1)], 5)


class TestTabelaECaminho(unittest.TestCase):
    def setUp(self):
        self.itens = [item(2, 3), item(3, 4), item(4, 5), item(5, 6)]

    def test_tabela_iterativa(self):
        resultado = mochila_iterativa(self.itens, 5)
        esperado = [
            [0, 0, 0, 0, 0, 0],
            [0, 0, 3, 3, 3, 3],
            [0, 0, 3, 4, 4, 7],
            [0, 0, 3, 4, 5, 7],
            [0, 0, 3, 4, 5, 7],
        ]
        self.assertEqual(resultado["tabela"], esperado)

    def test_caminho_vai_de_n_w_ate_linha_zero(self):
        resultado = mochila_iterativa(self.itens, 5)
        self.assertEqual(resultado["caminho"], [[4, 5], [3, 5], [2, 5], [1, 2], [0, 0]])

    def test_celulas_calculadas_da_recursiva_batem_com_a_iterativa(self):
        iterativa = mochila_iterativa(self.itens, 5)["tabela"]
        recursiva = mochila_recursiva(self.itens, 5)["tabela"]
        for i in range(len(iterativa)):
            for w in range(len(iterativa[i])):
                if recursiva[i][w] is not None:
                    self.assertEqual(recursiva[i][w], iterativa[i][w])

    def test_celulas_do_caminho_foram_calculadas_na_recursiva(self):
        resultado = mochila_recursiva(self.itens, 5)
        for i, w in resultado["caminho"]:
            self.assertIsNotNone(resultado["tabela"][i][w])


class TestForcaBruta(unittest.TestCase):
    def test_aleatorios_contra_forca_bruta(self):
        gerador = random.Random(49)
        for _ in range(300):
            n = gerador.randint(0, 9)
            itens = [item(gerador.randint(0, 12), gerador.randint(0, 40)) for _ in range(n)]
            capacidade = gerador.randint(0, 30)
            esperado = forca_bruta(itens, capacidade)

            for versao in VERSOES:
                resultado = versao(itens, capacidade)
                self.assertEqual(resultado["valor_otimo"], esperado, (itens, capacidade))

                peso = sum(itens[i]["peso"] for i in resultado["escolhidos"])
                valor = sum(itens[i]["valor"] for i in resultado["escolhidos"])
                self.assertLessEqual(peso, capacidade)
                self.assertEqual(valor, esperado)
                self.assertEqual(peso, resultado["peso_total"])

    def test_iterativa_e_recursiva_escolhem_os_mesmos_itens(self):
        gerador = random.Random(7)
        for _ in range(300):
            n = gerador.randint(0, 9)
            itens = [item(gerador.randint(0, 12), gerador.randint(0, 40)) for _ in range(n)]
            capacidade = gerador.randint(0, 30)
            a = mochila_iterativa(itens, capacidade)
            b = mochila_recursiva(itens, capacidade)
            self.assertEqual(a["escolhidos"], b["escolhidos"])
            self.assertEqual(a["caminho"], b["caminho"])


class TestApi(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.servidor = Servidor(("127.0.0.1", 0), HandlerSilencioso)
        cls.porta = cls.servidor.server_address[1]
        cls.thread = threading.Thread(target=cls.servidor.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.servidor.shutdown()
        cls.servidor.server_close()
        cls.thread.join()

    def enviar(self, corpo, rota="/api/mochila", bruto=False):
        dados = corpo if bruto else json.dumps(corpo).encode("utf-8")
        pedido = urllib.request.Request(
            "http://127.0.0.1:%d%s" % (self.porta, rota),
            data=dados,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(pedido) as resposta:
                return resposta.status, json.loads(resposta.read().decode("utf-8"))
        except urllib.error.HTTPError as erro:
            with erro:
                return erro.code, json.loads(erro.read().decode("utf-8"))

    def test_resposta_com_campos_esperados(self):
        corpo = {"capacidade": 5, "itens": [item(2, 3, "adaga"), item(3, 4, "pocao"), item(4, 5, "escudo")]}
        status, resposta = self.enviar(corpo)
        self.assertEqual(status, 200)
        self.assertEqual(resposta["valor_otimo"], 7)
        self.assertEqual(resposta["peso_total"], 5)
        self.assertEqual(resposta["escolhidos"], [0, 1])
        self.assertEqual(len(resposta["tabela"]), 4)
        self.assertEqual(len(resposta["tabela"][0]), 6)
        self.assertEqual(resposta["caminho"][0], [3, 5])

    def test_metodo_recursivo(self):
        corpo = {"capacidade": 5, "metodo": "recursiva", "itens": [item(2, 3), item(3, 4)]}
        status, resposta = self.enviar(corpo)
        self.assertEqual(status, 200)
        self.assertEqual(resposta["valor_otimo"], 7)

    def test_capacidade_zero(self):
        status, resposta = self.enviar({"capacidade": 0, "itens": [item(1, 1)]})
        self.assertEqual(status, 200)
        self.assertEqual(resposta["valor_otimo"], 0)
        self.assertEqual(resposta["escolhidos"], [])

    def test_json_invalido(self):
        status, resposta = self.enviar(b"{isso nao e json", bruto=True)
        self.assertEqual(status, 400)
        self.assertIn("erro", resposta)

    def test_campos_faltando(self):
        status, _ = self.enviar({"capacidade": 5})
        self.assertEqual(status, 400)
        status, _ = self.enviar({"capacidade": 5, "itens": [{"peso": 1}]})
        self.assertEqual(status, 400)
        status, _ = self.enviar({"itens": [item(1, 1)]})
        self.assertEqual(status, 400)

    def test_capacidade_negativa(self):
        status, _ = self.enviar({"capacidade": -3, "itens": [item(1, 1)]})
        self.assertEqual(status, 400)

    def test_metodo_invalido(self):
        status, _ = self.enviar({"capacidade": 5, "metodo": "xyz", "itens": [item(1, 1)]})
        self.assertEqual(status, 400)

    def test_rota_inexistente(self):
        status, _ = self.enviar({"capacidade": 5, "itens": []}, rota="/api/outra")
        self.assertEqual(status, 404)

    def test_pagina_inicial_continua_sendo_servida(self):
        with urllib.request.urlopen("http://127.0.0.1:%d/" % self.porta) as resposta:
            self.assertEqual(resposta.status, 200)


if __name__ == "__main__":
    unittest.main()
