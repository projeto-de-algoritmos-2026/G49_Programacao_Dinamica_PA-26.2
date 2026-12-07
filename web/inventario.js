const CAPACIDADE_MOCHILA = 15;
const INTERVALO_PASSO_MS = 700;

// MOCK TEMPORÁRIO: o cálculo real é feito pelo servidor em /api/mochila
const USAR_MOCK = false;

// Guarda a última resposta completa da otimização para exibição da tabela DP.
var ultimoResultado = null;

// Guarda os itens usados na última otimização (para rotular as linhas da tabela DP).
let itensUltimaOtimizacao = [];

// Referências dos elementos do painel e da tabela DP criados via JavaScript.
const elementosInventario = {
    textoCapacidade: null,
    barraPreenchimento: null,
    listaItens: null,
    totais: null,
    resultado: null,
    erro: null,
    botaoOtimizar: null,
    blocoTabelaDP: null,
    rolagemTabelaDP: null,
    botaoPassoAPasso: null,
    textoPassoDP: null
};

// Controle da tabela DP renderizada e da animação passo a passo.
let celulasTabelaDP = [];
let temporizadorPassoDP = null;

// Cria o painel do inventário e o bloco da tabela DP por DOM dentro de <main>.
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

    // Bloco da Tabela DP exibido abaixo do canvas e do painel após otimizar.
    const blocoTabelaDP = document.createElement("section");
    blocoTabelaDP.id = "bloco-tabela-dp";
    blocoTabelaDP.className = "bloco-tabela-dp oculto";

    const cabecalhoDP = document.createElement("div");
    cabecalhoDP.className = "cabecalho-dp";

    const tituloDP = document.createElement("h3");
    tituloDP.textContent = "Tabela DP";

    const botaoPassoAPasso = document.createElement("button");
    botaoPassoAPasso.id = "botao-passo-a-passo";
    botaoPassoAPasso.type = "button";
    botaoPassoAPasso.textContent = "Mostrar passo a passo";
    botaoPassoAPasso.addEventListener("click", iniciarPassoAPasso);

    cabecalhoDP.appendChild(tituloDP);
    cabecalhoDP.appendChild(botaoPassoAPasso);

    const legendaDP = document.createElement("div");
    legendaDP.className = "legenda-dp";

    const itemLegendaCaminho = document.createElement("span");
    itemLegendaCaminho.className = "legenda-item";
    const amostraCaminho = document.createElement("span");
    amostraCaminho.className = "legenda-cor cor-caminho";
    itemLegendaCaminho.appendChild(amostraCaminho);
    itemLegendaCaminho.appendChild(
        document.createTextNode("Destaque = células usadas na reconstrução")
    );

    const itemLegendaOtima = document.createElement("span");
    itemLegendaOtima.className = "legenda-item";
    const amostraOtima = document.createElement("span");
    amostraOtima.className = "legenda-cor cor-otima";
    itemLegendaOtima.appendChild(amostraOtima);
    itemLegendaOtima.appendChild(
        document.createTextNode("Célula final = valor ótimo")
    );

    legendaDP.appendChild(itemLegendaCaminho);
    legendaDP.appendChild(itemLegendaOtima);

    const textoPassoDP = document.createElement("div");
    textoPassoDP.className = "texto-passo-dp oculto";

    const rolagemTabelaDP = document.createElement("div");
    rolagemTabelaDP.className = "tabela-dp-rolagem";

    blocoTabelaDP.appendChild(cabecalhoDP);
    blocoTabelaDP.appendChild(legendaDP);
    blocoTabelaDP.appendChild(textoPassoDP);
    blocoTabelaDP.appendChild(rolagemTabelaDP);

    main.appendChild(blocoTabelaDP);

    elementosInventario.textoCapacidade = textoCapacidade;
    elementosInventario.barraPreenchimento = barraPreenchimento;
    elementosInventario.listaItens = listaItens;
    elementosInventario.totais = totais;
    elementosInventario.resultado = resultado;
    elementosInventario.erro = erro;
    elementosInventario.botaoOtimizar = botaoOtimizar;
    elementosInventario.blocoTabelaDP = blocoTabelaDP;
    elementosInventario.rolagemTabelaDP = rolagemTabelaDP;
    elementosInventario.botaoPassoAPasso = botaoPassoAPasso;
    elementosInventario.textoPassoDP = textoPassoDP;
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

// Interrompe a animação do passo a passo caso esteja rodando.
function pararPassoAPasso() {
    if (temporizadorPassoDP !== null) {
        clearInterval(temporizadorPassoDP);
        temporizadorPassoDP = null;
    }
}

// Remove todas as classes de destaque das células da tabela DP.
function limparDestaquesTabelaDP() {
    for (const linha of celulasTabelaDP) {
        for (const celula of linha) {
            celula.classList.remove("celula-caminho");
            celula.classList.remove("celula-otima");
            celula.classList.remove("celula-atual");
        }
    }
}

// Aplica os destaques estáticos nas células do caminho e na célula final [n, W].
function aplicarDestaquesTabelaDP(resultado) {
    if (!resultado || !resultado.tabela || resultado.tabela.length === 0) {
        return;
    }

    const n = resultado.tabela.length - 1;
    const W = resultado.tabela[0].length - 1;

    for (const par of resultado.caminho) {
        const i = par[0];
        const w = par[1];
        if (celulasTabelaDP[i] && celulasTabelaDP[i][w]) {
            celulasTabelaDP[i][w].classList.add("celula-caminho");
        }
    }

    if (celulasTabelaDP[n] && celulasTabelaDP[n][W]) {
        celulasTabelaDP[n][W].classList.add("celula-otima");
    }
}

// Gera o texto explicativo de um passo comparando dp[i][w] com dp[i-1][w].
function descreverPassoDP(tabela, itens, i, w) {
    const valorAtual = tabela[i][w];
    const valorAcima = tabela[i - 1][w];
    const item = itens[i - 1];
    const nomeItem = item ? item.nome : "Item " + i;

    if (valorAtual !== valorAcima) {
        const novaCapacidade = item ? w - item.peso : w;
        return (
            "dp[" + i + "][" + w + "] = " + valorAtual +
            " é diferente de dp[" + (i - 1) + "][" + w + "] = " + valorAcima +
            ", então o item " + i + " (" + nomeItem + ") foi escolhido e a capacidade cai para " +
            novaCapacidade + "."
        );
    }

    return (
        "dp[" + i + "][" + w + "] = " + valorAtual +
        " é igual a dp[" + (i - 1) + "][" + w + "] = " + valorAcima +
        ", então o item " + i + " (" + nomeItem + ") não foi escolhido."
    );
}

// Monta a frase final do passo a passo listando quais itens ficaram na mochila.
function montarResumoFinalDP(resultado, itens) {
    if (!resultado.escolhidos || resultado.escolhidos.length === 0) {
        return "Reconstrução concluída: nenhum item ficou na mochila.";
    }

    const nomes = resultado.escolhidos.map((indice) => {
        const item = itens[indice];
        return item ? item.nome : "Item " + (indice + 1);
    });

    return (
        "Reconstrução concluída! Na mochila: " +
        nomes.join(", ") +
        " (valor ótimo: " + resultado.valor_otimo + ", peso: " + resultado.peso_total + ")."
    );
}

// Ordena as células do caminho de reconstrução de [n, W] para baixo.
function obterCaminhoOrdenado(caminho) {
    const copia = caminho.map((par) => [par[0], par[1]]);
    if (copia.length > 1 && copia[0][0] < copia[copia.length - 1][0]) {
        copia.reverse();
    }
    return copia;
}

// Limpa os destaques e revela cada célula do caminho a cada 700 ms, explicando a decisão.
function iniciarPassoAPasso() {
    if (!ultimoResultado || !ultimoResultado.tabela || celulasTabelaDP.length === 0) {
        return;
    }

    pararPassoAPasso();
    limparDestaquesTabelaDP();

    const resultado = ultimoResultado;
    const itens = itensUltimaOtimizacao;
    const tabela = resultado.tabela;
    const n = tabela.length - 1;
    const W = tabela[0].length - 1;
    const passos = obterCaminhoOrdenado(resultado.caminho);

    elementosInventario.textoPassoDP.classList.remove("oculto");
    elementosInventario.textoPassoDP.textContent =
        "Iniciando reconstrução a partir de dp[" + n + "][" + W + "]...";

    let indicePasso = 0;
    let celulaAnterior = null;

    temporizadorPassoDP = setInterval(() => {
        if (celulaAnterior) {
            celulaAnterior.classList.remove("celula-atual");
        }

        if (indicePasso >= passos.length) {
            elementosInventario.textoPassoDP.textContent =
                montarResumoFinalDP(resultado, itens);
            pararPassoAPasso();
            return;
        }

        const i = passos[indicePasso][0];
        const w = passos[indicePasso][1];
        const celula = celulasTabelaDP[i] && celulasTabelaDP[i][w];

        if (celula) {
            celula.classList.add("celula-caminho");
            if (i === n && w === W) {
                celula.classList.add("celula-otima");
            }
            celula.classList.add("celula-atual");
            celulaAnterior = celula;
        }

        if (i > 0) {
            elementosInventario.textoPassoDP.textContent =
                descreverPassoDP(tabela, itens, i, w);
        } else {
            elementosInventario.textoPassoDP.textContent =
                montarResumoFinalDP(resultado, itens);
            pararPassoAPasso();
            return;
        }

        indicePasso += 1;
    }, INTERVALO_PASSO_MS);
}

// Oculta e limpa o bloco da tabela DP quando o resultado fica desatualizado.
function limparTabelaDP() {
    pararPassoAPasso();
    celulasTabelaDP = [];

    if (!elementosInventario.blocoTabelaDP) {
        return;
    }

    elementosInventario.rolagemTabelaDP.innerHTML = "";
    elementosInventario.textoPassoDP.textContent = "";
    elementosInventario.textoPassoDP.classList.add("oculto");
    elementosInventario.blocoTabelaDP.classList.add("oculto");
}

// Gera e exibe a <table> da programação dinâmica a partir de ultimoResultado.
function renderizarTabelaDP(resultadoOpcional, itensOpcionais) {
    if (!elementosInventario.blocoTabelaDP) {
        return;
    }

    const resultado = resultadoOpcional || ultimoResultado;
    const itens = itensOpcionais || itensUltimaOtimizacao;

    if (!resultado || !resultado.tabela || resultado.tabela.length === 0) {
        limparTabelaDP();
        return;
    }

    pararPassoAPasso();

    if (resultadoOpcional) {
        ultimoResultado = resultadoOpcional;
    }
    if (itensOpcionais) {
        itensUltimaOtimizacao = itensOpcionais;
    }

    const tabelaMatriz = resultado.tabela;
    const totalLinhas = tabelaMatriz.length;
    const totalColunas = tabelaMatriz[0].length;

    elementosInventario.rolagemTabelaDP.innerHTML = "";
    elementosInventario.textoPassoDP.textContent = "";
    elementosInventario.textoPassoDP.classList.add("oculto");
    celulasTabelaDP = [];

    const tabelaEl = document.createElement("table");
    tabelaEl.className = "tabela-dp";

    const thead = document.createElement("thead");
    const trCabecalho = document.createElement("tr");

    const thCanto = document.createElement("th");
    thCanto.textContent = "Item \\ w";
    trCabecalho.appendChild(thCanto);

    for (let w = 0; w < totalColunas; w++) {
        const thColuna = document.createElement("th");
        thColuna.textContent = String(w);
        trCabecalho.appendChild(thColuna);
    }

    thead.appendChild(trCabecalho);
    tabelaEl.appendChild(thead);

    const tbody = document.createElement("tbody");

    for (let i = 0; i < totalLinhas; i++) {
        const tr = document.createElement("tr");
        const linhaCelulas = [];

        const thLinha = document.createElement("th");
        thLinha.className = "cabecalho-linha";
        if (i === 0) {
            thLinha.textContent = "sem itens";
        } else {
            const item = itens[i - 1];
            thLinha.textContent = item
                ? i + ". " + item.nome + " (p" + item.peso + ", v" + item.valor + ")"
                : i + ". Item " + i;
        }
        tr.appendChild(thLinha);

        for (let w = 0; w < totalColunas; w++) {
            const td = document.createElement("td");
            td.className = "celula-dp";
            td.textContent = String(tabelaMatriz[i][w]);
            tr.appendChild(td);
            linhaCelulas.push(td);
        }

        celulasTabelaDP.push(linhaCelulas);
        tbody.appendChild(tr);
    }

    tabelaEl.appendChild(tbody);
    elementosInventario.rolagemTabelaDP.appendChild(tabelaEl);
    aplicarDestaquesTabelaDP(resultado);
    elementosInventario.blocoTabelaDP.classList.remove("oculto");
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

// Chamada pelo jogo.js quando um novo item é coletado; limpa otimização antiga e a tabela DP.
function atualizarInventario() {
    ultimoResultado = null;
    itensUltimaOtimizacao = [];
    definirErroInventario("");
    limparTabelaDP();
    renderizarInventario();
}

// Executa a otimização ao clicar no botão e aplica o resultado no painel e na tabela DP.
async function tratarCliqueOtimizar() {
    if (estado.itensEncontrados.length === 0) {
        return;
    }

    const itensPedido = estado.itensEncontrados.map((item) => ({
        nome: item.nome,
        peso: item.peso,
        valor: item.valor
    }));

    const pedido = {
        capacidade: CAPACIDADE_MOCHILA,
        itens: itensPedido
    };

    definirErroInventario("");
    elementosInventario.botaoOtimizar.disabled = true;

    try {
        ultimoResultado = await otimizarMochila(pedido);
        itensUltimaOtimizacao = itensPedido;
        renderizarInventario();
        renderizarTabelaDP();
    } catch (erro) {
        definirErroInventario("Erro ao otimizar mochila. Tente novamente.");
        elementosInventario.botaoOtimizar.disabled = estado.itensEncontrados.length === 0;
    }
}

// Devolve o valor ótimo da mochila se o resultado estiver válido para os itens atuais, ou 0 caso contrário.
function valorNaMochila() {
    if (!ultimoResultado) {
        return 0;
    }

    const itensAtuais = estado.itensEncontrados;
    if (itensUltimaOtimizacao.length !== itensAtuais.length) {
        return 0;
    }

    for (let i = 0; i < itensAtuais.length; i++) {
        const antigo = itensUltimaOtimizacao[i];
        const atual = itensAtuais[i];
        if (
            antigo.nome !== atual.nome ||
            antigo.peso !== atual.peso ||
            antigo.valor !== atual.valor
        ) {
            return 0;
        }
    }

    return ultimoResultado.valor_otimo;
}

criarPainelInventario();
renderizarInventario();
