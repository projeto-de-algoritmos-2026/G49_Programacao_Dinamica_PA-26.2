const CAPACIDADE_MOCHILA = 15;

// MOCK TEMPORÁRIO: o cálculo real é feito pelo servidor em /api/mochila
const USAR_MOCK = true;

// Guarda a última resposta completa da otimização para a próxima tarefa (tabela DP).
var ultimoResultado = null;

// Referências dos elementos do painel criados via JavaScript.
const elementosInventario = {
    textoCapacidade: null,
    barraPreenchimento: null,
    listaItens: null,
    totais: null,
    resultado: null,
    erro: null,
    botaoOtimizar: null
};

// Cria o painel do inventário por DOM e o insere ao lado do canvas dentro de <main>.
function criarPainelInventario() {
    const main = document.querySelector("main");
    if (!main) {
        return;
    }

    const painel = document.createElement("aside");
    painel.id = "painel-inventario";

    const titulo = document.createElement("h2");
    titulo.textContent = "Mochila";

    const blocoCapacidade = document.createElement("div");
    blocoCapacidade.className = "bloco-capacidade";

    const textoCapacidade = document.createElement("div");
    textoCapacidade.className = "texto-capacidade";

    const barraFundo = document.createElement("div");
    barraFundo.className = "barra-fundo";

    const barraPreenchimento = document.createElement("div");
    barraPreenchimento.className = "barra-preenchimento";

    barraFundo.appendChild(barraPreenchimento);
    blocoCapacidade.appendChild(textoCapacidade);
    blocoCapacidade.appendChild(barraFundo);

    const listaItens = document.createElement("ul");
    listaItens.className = "lista-itens";

    const totais = document.createElement("div");
    totais.className = "totais-mochila";

    const resultado = document.createElement("div");
    resultado.className = "resultado-otimizacao oculto";

    const erro = document.createElement("div");
    erro.className = "mensagem-erro oculto";

    const botaoOtimizar = document.createElement("button");
    botaoOtimizar.id = "botao-otimizar";
    botaoOtimizar.type = "button";
    botaoOtimizar.textContent = "Otimizar mochila";
    botaoOtimizar.addEventListener("click", tratarCliqueOtimizar);

    painel.appendChild(titulo);
    painel.appendChild(blocoCapacidade);
    painel.appendChild(listaItens);
    painel.appendChild(totais);
    painel.appendChild(resultado);
    painel.appendChild(erro);
    painel.appendChild(botaoOtimizar);

    main.appendChild(painel);

    elementosInventario.textoCapacidade = textoCapacidade;
    elementosInventario.barraPreenchimento = barraPreenchimento;
    elementosInventario.listaItens = listaItens;
    elementosInventario.totais = totais;
    elementosInventario.resultado = resultado;
    elementosInventario.erro = erro;
    elementosInventario.botaoOtimizar = botaoOtimizar;
}

// MOCK TEMPORÁRIO: resolve a Mochila 0/1 por programação dinâmica no formato da API.
function calcularMochilaMock(capacidade, itens) {
    const n = itens.length;
    const tabela = [];

    for (let i = 0; i <= n; i++) {
        tabela.push(new Array(capacidade + 1).fill(0));
    }

    for (let i = 1; i <= n; i++) {
        const pesoItem = itens[i - 1].peso;
        const valorItem = itens[i - 1].valor;

        for (let w = 0; w <= capacidade; w++) {
            const semItem = tabela[i - 1][w];
            let melhor = semItem;

            if (pesoItem <= w) {
                const comItem = tabela[i - 1][w - pesoItem] + valorItem;
                if (comItem > melhor) {
                    melhor = comItem;
                }
            }

            tabela[i][w] = melhor;
        }
    }

    const escolhidos = [];
    const caminho = [];
    let i = n;
    let w = capacidade;
    caminho.push([i, w]);

    while (i > 0) {
        if (tabela[i][w] !== tabela[i - 1][w]) {
            escolhidos.push(i - 1);
            w -= itens[i - 1].peso;
        }
        i -= 1;
        caminho.push([i, w]);
    }

    escolhidos.reverse();

    let pesoTotal = 0;
    for (const indice of escolhidos) {
        pesoTotal += itens[indice].peso;
    }

    return {
        valor_otimo: tabela[n][capacidade],
        peso_total: pesoTotal,
        escolhidos: escolhidos,
        tabela: tabela,
        caminho: caminho
    };
}

// Monta o pedido da mochila e retorna a resposta do mock ou de POST /api/mochila.
async function otimizarMochila(pedido) {
    const dados = pedido || {
        capacidade: CAPACIDADE_MOCHILA,
        itens: estado.itensEncontrados.map((item) => ({
            nome: item.nome,
            peso: item.peso,
            valor: item.valor
        }))
    };

    if (USAR_MOCK) {
        return calcularMochilaMock(dados.capacidade, dados.itens);
    }

    const resposta = await fetch("/api/mochila", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados)
    });

    if (!resposta.ok) {
        throw new Error("Falha ao consultar /api/mochila (status " + resposta.status + ").");
    }

    return await resposta.json();
}

// Exibe ou oculta uma mensagem curta de erro no painel.
function definirErroInventario(mensagem) {
    if (!elementosInventario.erro) {
        return;
    }

    if (mensagem) {
        elementosInventario.erro.textContent = mensagem;
        elementosInventario.erro.classList.remove("oculto");
    } else {
        elementosInventario.erro.textContent = "";
        elementosInventario.erro.classList.add("oculto");
    }
}

// Atualiza visualmente a capacidade, a barra, a lista de itens, os totais e o resultado.
function renderizarInventario() {
    if (!elementosInventario.listaItens) {
        return;
    }

    const itens = estado.itensEncontrados;
    const conjuntoEscolhidos = ultimoResultado
        ? new Set(ultimoResultado.escolhidos)
        : null;

    let pesoNaMochila = 0;
    let valorNaMochila = 0;

    if (ultimoResultado) {
        pesoNaMochila = ultimoResultado.peso_total;
        valorNaMochila = ultimoResultado.valor_otimo;
    } else {
        for (const item of itens) {
            pesoNaMochila += item.peso;
            valorNaMochila += item.valor;
        }
    }

    elementosInventario.textoCapacidade.textContent =
        "Capacidade: " + pesoNaMochila + " / " + CAPACIDADE_MOCHILA;

    const percentual = Math.min(100, (pesoNaMochila / CAPACIDADE_MOCHILA) * 100);
    elementosInventario.barraPreenchimento.style.width = percentual + "%";
    if (pesoNaMochila > CAPACIDADE_MOCHILA) {
        elementosInventario.barraPreenchimento.classList.add("excedida");
    } else {
        elementosInventario.barraPreenchimento.classList.remove("excedida");
    }

    elementosInventario.listaItens.innerHTML = "";

    if (itens.length === 0) {
        const vazio = document.createElement("li");
        vazio.className = "lista-vazia";
        vazio.textContent = "Nenhum item coletado ainda.";
        elementosInventario.listaItens.appendChild(vazio);
    } else {
        itens.forEach((item, indice) => {
            const li = document.createElement("li");
            li.className = "item-inventario";

            const cabecalho = document.createElement("div");
            cabecalho.className = "item-cabecalho";

            const nome = document.createElement("span");
            nome.className = "item-nome";
            nome.textContent = item.nome;
            cabecalho.appendChild(nome);

            if (conjuntoEscolhidos) {
                const rotulo = document.createElement("span");
                rotulo.className = "item-rotulo";

                if (conjuntoEscolhidos.has(indice)) {
                    li.classList.add("na-mochila");
                    rotulo.textContent = "na mochila";
                } else {
                    li.classList.add("deixado");
                    rotulo.textContent = "deixado";
                }

                cabecalho.appendChild(rotulo);
            }

            const detalhes = document.createElement("div");
            detalhes.className = "item-detalhes";
            detalhes.textContent = "Peso: " + item.peso + " | Valor: " + item.valor;

            li.appendChild(cabecalho);
            li.appendChild(detalhes);
            elementosInventario.listaItens.appendChild(li);
        });
    }

    elementosInventario.totais.innerHTML = "";
    const linhaPeso = document.createElement("div");
    linhaPeso.textContent = "Peso na mochila: " + pesoNaMochila;
    const linhaValor = document.createElement("div");
    linhaValor.textContent = "Valor na mochila: " + valorNaMochila;
    elementosInventario.totais.appendChild(linhaPeso);
    elementosInventario.totais.appendChild(linhaValor);

    if (ultimoResultado) {
        elementosInventario.resultado.innerHTML = "";

        const linhaValorOtimo = document.createElement("div");
        linhaValorOtimo.textContent = "Valor ótimo: " + ultimoResultado.valor_otimo;

        const linhaPesoOtimo = document.createElement("div");
        linhaPesoOtimo.textContent =
            "Peso: " + ultimoResultado.peso_total + " / " + CAPACIDADE_MOCHILA;

        elementosInventario.resultado.appendChild(linhaValorOtimo);
        elementosInventario.resultado.appendChild(linhaPesoOtimo);
        elementosInventario.resultado.classList.remove("oculto");
    } else {
        elementosInventario.resultado.innerHTML = "";
        elementosInventario.resultado.classList.add("oculto");
    }

    elementosInventario.botaoOtimizar.disabled = itens.length === 0;
}

// Chamada pelo jogo.js quando um novo item é coletado; limpa otimização antiga e atualiza o painel.
function atualizarInventario() {
    ultimoResultado = null;
    definirErroInventario("");
    renderizarInventario();
}

// Executa a otimização ao clicar no botão e aplica o resultado na interface.
async function tratarCliqueOtimizar() {
    if (estado.itensEncontrados.length === 0) {
        return;
    }

    const pedido = {
        capacidade: CAPACIDADE_MOCHILA,
        itens: estado.itensEncontrados.map((item) => ({
            nome: item.nome,
            peso: item.peso,
            valor: item.valor
        }))
    };

    definirErroInventario("");
    elementosInventario.botaoOtimizar.disabled = true;

    try {
        ultimoResultado = await otimizarMochila(pedido);
        renderizarInventario();
    } catch (erro) {
        definirErroInventario("Erro ao otimizar mochila. Tente novamente.");
        elementosInventario.botaoOtimizar.disabled = estado.itensEncontrados.length === 0;
    }
}

criarPainelInventario();
renderizarInventario();
