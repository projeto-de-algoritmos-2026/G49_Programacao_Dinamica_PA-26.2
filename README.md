# Dungeon da Mochila

Trabalho 4 da disciplina de **Projeto de Algoritmos** (UnB/FCTE) - Programação Dinâmica.

Integrantes: **Gabriel Fae** e **Samuel Lobo**.

## Síntese do projeto

Mini jogo de navegador no estilo *dungeon crawler*, bem simples e desenhado inteiramente em código (Canvas 2D, sem imagens externas). O personagem anda por salas em uma grade, encontra baús/itens e monstros simples e coleta os itens que achar pelo caminho.

O ponto central do jogo é o **inventário**: a mochila tem uma capacidade de peso limitada e cada item tem um **peso** e um **valor**. Quando o jogador quer otimizar a mochila, o jogo resolve o problema da **Mochila 0/1** por **programação dinâmica** e mostra qual combinação de itens dá o maior valor total sem passar da capacidade. Também existe um painel que exibe a **tabela DP**, destacando o caminho da reconstrução da solução, para servir de demonstração na apresentação.

## Objetivo acadêmico

Aplicar programação dinâmica ao problema da **Mochila 0/1** (cada item é levado inteiro ou não é levado, sem quebra):

- Dados `n` itens com peso `p[i]` e valor `v[i]`, e uma capacidade `W`, achar o subconjunto de maior valor total cujo peso somado não passe de `W`.
- Subproblema: `dp[i][w]` = maior valor usando só os `i` primeiros itens com capacidade `w`.
- Recorrência:
  - se `p[i] > w`: `dp[i][w] = dp[i-1][w]`
  - senão: `dp[i][w] = max(dp[i-1][w], dp[i-1][w - p[i]] + v[i])`
- Caso base: `dp[0][w] = 0` e `dp[i][0] = 0`.
- Reconstrução: partindo de `dp[n][W]`, se `dp[i][w] != dp[i-1][w]` o item `i` foi escolhido e `w` diminui de `p[i]`; senão o item não foi escolhido. Anda-se de `i = n` até `i = 0`.
- Complexidade: **O(n·W)** de tempo e de espaço (a reconstrução custa só O(n) a mais). É um tempo *pseudo-polinomial*, pois depende do valor numérico de `W` e não só do tamanho da entrada.

Serão implementadas duas versões, em Python, no servidor:

1. **Iterativa** (bottom-up), preenchendo a tabela linha a linha.
2. **Recursiva com memoização** (top-down).

Ambas com reconstrução da solução e devolvendo a tabela DP.

## Como rodar

Requisitos: Python 3.8 ou superior (só biblioteca padrão, não precisa instalar nada) e um navegador.

```
python servidor.py
```

O servidor sobe em `http://localhost:8000/` e abre o jogo no navegador automaticamente. Para encerrar, `Ctrl+C` no terminal.

Opções:

```
python servidor.py --porta 8080
python servidor.py --sem-navegador
```

## Gerar o executável (.exe)

Opcional, para rodar o jogo sem ter o Python instalado. Precisa do Python e do PyInstaller só na máquina que gera o `.exe`.

1. Dê dois cliques em `empacotar.bat` (ou rode no terminal), que executa:

```
pip install pyinstaller
python -m PyInstaller --onefile --name DungeonDaMochila --add-data "web;web" servidor.py
```

2. O executável sai em `dist/DungeonDaMochila.exe` (cerca de 9 MB). Basta dar dois cliques: abre uma janela de terminal com o servidor e o jogo no navegador. Para encerrar, feche a janela do terminal.
3. As mesmas opções funcionam: `DungeonDaMochila.exe --porta 8080` e `--sem-navegador`.

Observações:

- A pasta `web/` vai embutida dentro do `.exe` (`--add-data`). Se mudar algum arquivo de `web/`, gere o `.exe` de novo.
- Em Linux/macOS o separador do `--add-data` é `:` (`--add-data "web:web"`).
- As pastas `build/` e `dist/` e o arquivo `.spec` são gerados e ficam fora do git (`.gitignore`).
- Alguns antivírus desconfiam de `.exe` feitos com PyInstaller; se acontecer, rode com `python servidor.py`.

## Estrutura de pastas

```
/
├── servidor.py          # servidor HTTP + rotas da API
├── empacotar.bat        # gera dist/DungeonDaMochila.exe (PyInstaller)
├── algoritmos/
│   └── mochila.py       # mochila 0/1: iterativa, recursiva c/ memo, reconstrução
├── testes/
│   └── test_mochila.py  # testes com unittest (comparar com força bruta)
├── web/
│   ├── index.html
│   ├── estilo.css
│   ├── jogo.js          # loop, mapa, movimento, colisão, desenho
│   └── inventario.js    # UI do inventário + chamada à API + tabela DP
└── README.md
```

## API

`POST /api/mochila`

Requisição (JSON):

```json
{
  "capacidade": 5,
  "metodo": "iterativa",
  "itens": [
    {"nome": "adaga", "peso": 2, "valor": 3},
    {"nome": "pocao", "peso": 3, "valor": 4}
  ]
}
```

`metodo` é opcional (`"iterativa"` por padrão ou `"recursiva"`).

Resposta (JSON):

```json
{
  "valor_otimo": 7,
  "peso_total": 5,
  "escolhidos": [0, 1],
  "tabela": [[0, 0, 0, 0, 0, 0], [0, 0, 3, 3, 3, 3], [0, 0, 3, 4, 4, 7]],
  "caminho": [[2, 5], [1, 2], [0, 0]]
}
```

- `escolhidos`: índices (a partir de 0) dos itens escolhidos, na ordem em que foram enviados.
- `tabela`: tabela DP com `n + 1` linhas e `capacidade + 1` colunas. Na versão recursiva, as células que a memoização não visitou vêm como `null`.
- `caminho`: células `[i, w]` percorridas na reconstrução, de `[n, capacidade]` até a linha 0.

Entrada inválida (JSON quebrado, campos faltando, valores negativos) devolve status 400 com `{"erro": "..."}`.

## Testes

```
python -m unittest discover -s testes -t .
```

Cobrem casos simples, capacidade 0, item que não cabe, item de peso 0, entradas inválidas, comparação com força bruta (iterativa e recursiva) e o endpoint da API.

## Divisão de tarefas

### Gabriel Fae - base técnica e algoritmo

- [x] **G1.** Esqueleto do projeto: estrutura de pastas, `servidor.py` servindo a pasta `web/` e abrindo o navegador automaticamente, `index.html` com um canvas vazio, README inicial.
- [x] **G2.** `algoritmos/mochila.py`: mochila 0/1 iterativa e recursiva com memo, reconstrução dos itens, retorno da tabela.
- [x] **G3.** Endpoint `POST /api/mochila` e testes em `testes/test_mochila.py` (casos simples, capacidade 0, item que não cabe, comparação com força bruta).
- [x] **G4.** Empacotamento em `.exe` com PyInstaller e instruções no README.

### Samuel Lobo - jogo e interface

- [x] **S1.** Mapa da dungeon em grade (salas, paredes, portas) desenhado no canvas e movimentação do personagem com teclado, com colisão.
- [x] **S2.** Itens espalhados pelo mapa (nome, peso, valor, forma/cor desenhada em código) e coleta para uma lista de "itens encontrados".
- [x] **S3.** `inventario.js`: painel com itens encontrados e capacidade da mochila, botão "Otimizar mochila" que chama a API e aplica o resultado.
- [x] **S4.** Visualização da tabela DP no painel, destacando as células da reconstrução; inimigos simples e condição de vitória (ex.: chegar à saída com valor mínimo na mochila).

Dependência: **S3 depende de G3** (concluída: o inventário já usa a API real em `/api/mochila`).

### Link do vídeo

https://youtu.be/3TT56i1djEw
