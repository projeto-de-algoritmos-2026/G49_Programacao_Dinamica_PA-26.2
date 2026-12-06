def validar_entrada(itens, capacidade):
    if not isinstance(capacidade, int) or capacidade < 0:
        raise ValueError("A capacidade deve ser um inteiro maior ou igual a 0.")
    for item in itens:
        peso = item["peso"]
        valor = item["valor"]
        if not isinstance(peso, int) or peso < 0:
            raise ValueError("O peso de cada item deve ser um inteiro maior ou igual a 0.")
        if not isinstance(valor, (int, float)) or valor < 0:
            raise ValueError("O valor de cada item deve ser um número maior ou igual a 0.")


def reconstruir(itens, capacidade, tabela):
    escolhidos = []
    w = capacidade
    for i in range(len(itens), 0, -1):
        if tabela[i][w] != tabela[i - 1][w]:
            escolhidos.append(i - 1)
            w -= itens[i - 1]["peso"]
    escolhidos.reverse()
    return escolhidos


def mochila_iterativa(itens, capacidade):
    validar_entrada(itens, capacidade)
    n = len(itens)
    tabela = [[0] * (capacidade + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        peso = itens[i - 1]["peso"]
        valor = itens[i - 1]["valor"]
        for w in range(capacidade + 1):
            if peso > w:
                tabela[i][w] = tabela[i - 1][w]
            else:
                sem_item = tabela[i - 1][w]
                com_item = tabela[i - 1][w - peso] + valor
                tabela[i][w] = max(sem_item, com_item)

    escolhidos = reconstruir(itens, capacidade, tabela)
    return {
        "valor": tabela[n][capacidade],
        "escolhidos": escolhidos,
        "tabela": tabela,
    }


def mochila_recursiva(itens, capacidade):
    validar_entrada(itens, capacidade)
    n = len(itens)
    tabela = [[None] * (capacidade + 1) for _ in range(n + 1)]

    def resolver(i, w):
        if i == 0:
            return 0
        if tabela[i][w] is not None:
            return tabela[i][w]

        peso = itens[i - 1]["peso"]
        valor = itens[i - 1]["valor"]
        sem_item = resolver(i - 1, w)
        if peso > w:
            melhor = sem_item
        else:
            com_item = resolver(i - 1, w - peso) + valor
            melhor = max(sem_item, com_item)

        tabela[i][w] = melhor
        return melhor

    valor_otimo = resolver(n, capacidade)
    for w in range(capacidade + 1):
        tabela[0][w] = 0

    escolhidos = reconstruir(itens, capacidade, tabela)
    return {
        "valor": valor_otimo,
        "escolhidos": escolhidos,
        "tabela": tabela,
    }
