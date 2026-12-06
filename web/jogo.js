const canvas = document.getElementById("tela");
const ctx = canvas.getContext("2d");

const TAMANHO_TILE = 40;
const COLUNAS = 20;
const LINHAS = 15;
const DURACAO_MENSAGEM_MS = 2000;
const DURACAO_MENSAGEM_SAIDA_MS = 3000;
const INTERVALO_INIMIGOS_MS = 500;
const VIDAS_INICIAIS = 3;
const DURACAO_INVULNERAVEL_MS = 1500;
const INTERVALO_PISCAR_MS = 150;

// Soma dos valores de todos os itens do mapa = 77; 50% arredondado = 39 (altere aqui para mudar a dificuldade)
const VALOR_MINIMO = 39;

// Legenda: '#' parede, '.' chão, 'D' porta, 'S' início, 'X' saída
const MAPA = [
    "####################",
    "#.......####.......#",
    "#.S.....####.......#",
    "#.......D..D.......#",
    "#.......####.......#",
    "#.......####.......#",
    "####D##########D####",
    "####.##########.####",
    "####D##########D####",
    "#.......####.......#",
    "#.......####.......#",
    "#.......D..D.....X.#",
    "#.......####.......#",
    "#.......####.......#",
    "####################"
];

// Itens espalhados pelas salas em tiles de chão ('.'), com pesos (1-9) e valores (1-20)
const ITENS_INICIAIS = [
    { nome: "Poção", peso: 1, valor: 4, x: 5, y: 2, forma: "circulo", cor: "#e57373" },
    { nome: "Tocha", peso: 2, valor: 3, x: 3, y: 4, forma: "triangulo", cor: "#ffb74d" },
    { nome: "Corda", peso: 6, valor: 2, x: 6, y: 5, forma: "quadrado", cor: "#a1887f" },
    { nome: "Moeda de ouro", peso: 1, valor: 5, x: 13, y: 2, forma: "circulo", cor: "#ffd54f" },
    { nome: "Espada", peso: 4, valor: 11, x: 16, y: 2, forma: "triangulo", cor: "#90caf9" },
    { nome: "Escudo", peso: 8, valor: 4, x: 14, y: 5, forma: "quadrado", cor: "#90a4ae" },
    { nome: "Livro", peso: 3, valor: 9, x: 2, y: 10, forma: "quadrado", cor: "#ba68c8" },
    { nome: "Gema", peso: 2, valor: 14, x: 6, y: 12, forma: "losango", cor: "#4dd0e1" },
    { nome: "Armadura velha", peso: 9, valor: 5, x: 3, y: 13, forma: "quadrado", cor: "#78909c" },
    { nome: "Coroa", peso: 7, valor: 20, x: 14, y: 10, forma: "losango", cor: "#ffca28" }
];

// Inimigos que patrulham em linha reta (horizontal ou vertical) entre limiteA e limiteB
const INIMIGOS_INICIAIS = [
    { x: 13, y: 3, dx: 1, dy: 0, limiteA: 12, limiteB: 17 },
    { x: 5, y: 10, dx: 0, dy: 1, limiteA: 9, limiteB: 13 },
    { x: 15, y: 12, dx: 1, dy: 0, limiteA: 12, limiteB: 17 }
];

const estado = {
    jogador: encontrarInicio(),
    itensNoMapa: ITENS_INICIAIS.map((item) => ({ ...item })),
    itensEncontrados: [],
    inimigos: INIMIGOS_INICIAIS.map((inimigo) => ({ ...inimigo })),
    vidas: VIDAS_INICIAIS,
    invulneravel: false,
    visivelPiscar: true,
    status: "jogando",
    valorVitoria: 0,
    mensagem: "",
    temporizadorMensagem: null,
    temporizadorInvulneravel: null,
    temporizadorPiscar: null
};

// Procura o tile 'S' no mapa para definir a posição inicial do jogador.
function encontrarInicio() {
    for (let y = 0; y < LINHAS; y++) {
        for (let x = 0; x < COLUNAS; x++) {
            if (MAPA[y][x] === "S") {
                return { x, y };
            }
        }
    }
    return { x: 1, y: 1 };
}

// Verifica se o tile (x, y) está dentro da grade e não é uma parede.
function ehAndavel(x, y) {
    if (x < 0 || x >= COLUNAS || y < 0 || y >= LINHAS) {
        return false;
    }
    return MAPA[y][x] !== "#";
}

// Exibe uma mensagem temporária no topo do canvas pela duração informada.
function mostrarMensagem(texto, duracao) {
    const tempoMs = duracao || DURACAO_MENSAGEM_MS;
    estado.mensagem = texto;

    if (estado.temporizadorMensagem !== null) {
        clearTimeout(estado.temporizadorMensagem);
    }

    estado.temporizadorMensagem = setTimeout(() => {
        estado.mensagem = "";
        estado.temporizadorMensagem = null;
        desenhar();
    }, tempoMs);
}

// Encerra os temporizadores da invulnerabilidade e garante o jogador visível.
function encerrarInvulnerabilidade() {
    if (estado.temporizadorInvulneravel !== null) {
        clearTimeout(estado.temporizadorInvulneravel);
        estado.temporizadorInvulneravel = null;
    }
    if (estado.temporizadorPiscar !== null) {
        clearInterval(estado.temporizadorPiscar);
        estado.temporizadorPiscar = null;
    }
    estado.invulneravel = false;
    estado.visivelPiscar = true;
}

// Ativa 1,5 segundo de invulnerabilidade com efeito de piscar no personagem.
function ativarInvulnerabilidade() {
    encerrarInvulnerabilidade();
    estado.invulneravel = true;
    estado.visivelPiscar = false;

    estado.temporizadorPiscar = setInterval(() => {
        estado.visivelPiscar = !estado.visivelPiscar;
        desenhar();
    }, INTERVALO_PISCAR_MS);

    estado.temporizadorInvulneravel = setTimeout(() => {
        encerrarInvulnerabilidade();
        desenhar();
    }, DURACAO_INVULNERAVEL_MS);
}

// Verifica se o jogador ocupa o mesmo tile que algum inimigo e aplica dano se vulnerável.
function verificarColisaoInimigo() {
    if (estado.status !== "jogando" || estado.invulneravel) {
        return;
    }

    const colidiu = estado.inimigos.some(
        (inimigo) => inimigo.x === estado.jogador.x && inimigo.y === estado.jogador.y
    );

    if (!colidiu) {
        return;
    }

    estado.vidas -= 1;

    if (estado.vidas <= 0) {
        estado.vidas = 0;
        estado.status = "derrota";
        encerrarInvulnerabilidade();
        return;
    }

    const inicio = encontrarInicio();
    estado.jogador.x = inicio.x;
    estado.jogador.y = inicio.y;
    mostrarMensagem("Atingido por inimigo! Vidas restantes: " + estado.vidas);
    ativarInvulnerabilidade();
}

// Verifica se há um item no tile atual do jogador e, se houver, coleta-o.
function coletarItemNoTile() {
    const indice = estado.itensNoMapa.findIndex(
        (item) => item.x === estado.jogador.x && item.y === estado.jogador.y
    );

    if (indice === -1) {
        return;
    }

    const [item] = estado.itensNoMapa.splice(indice, 1);
    estado.itensEncontrados.push({
        nome: item.nome,
        peso: item.peso,
        valor: item.valor
    });

    mostrarMensagem(
        "Coletou: " + item.nome + " (peso " + item.peso + ", valor " + item.valor + ")"
    );

    if (typeof atualizarInventario === "function") {
        atualizarInventario();
    }
}

// Verifica a condição de vitória quando o jogador chega ao tile de saída ('X').
function verificarSaida() {
    if (MAPA[estado.jogador.y][estado.jogador.x] !== "X") {
        return;
    }

    const valorAtual = typeof valorNaMochila === "function" ? valorNaMochila() : 0;

    if (valorAtual >= VALOR_MINIMO) {
        estado.status = "vitoria";
        estado.valorVitoria = valorAtual;
        encerrarInvulnerabilidade();
        return;
    }

    if (valorAtual === 0) {
        mostrarMensagem(
            "Você precisa de valor " + VALOR_MINIMO + " na mochila. Otimize antes de sair!",
            DURACAO_MENSAGEM_SAIDA_MS
        );
    } else {
        const faltam = VALOR_MINIMO - valorAtual;
        mostrarMensagem(
            "Sua mochila vale " + valorAtual + ", faltam " + faltam + ".",
            DURACAO_MENSAGEM_SAIDA_MS
        );
    }
}

// Move cada inimigo um tile na sua direção de patrulha, invertendo nos limites ou paredes.
function moverInimigos() {
    if (estado.status !== "jogando") {
        return;
    }

    for (const inimigo of estado.inimigos) {
        let proxX = inimigo.x + inimigo.dx;
        let proxY = inimigo.y + inimigo.dy;
        let foraDoLimite =
            inimigo.dx !== 0
                ? proxX < inimigo.limiteA || proxX > inimigo.limiteB
                : proxY < inimigo.limiteA || proxY > inimigo.limiteB;

        if (foraDoLimite || !ehAndavel(proxX, proxY)) {
            inimigo.dx = -inimigo.dx;
            inimigo.dy = -inimigo.dy;
            proxX = inimigo.x + inimigo.dx;
            proxY = inimigo.y + inimigo.dy;
            foraDoLimite =
                inimigo.dx !== 0
                    ? proxX < inimigo.limiteA || proxX > inimigo.limiteB
                    : proxY < inimigo.limiteA || proxY > inimigo.limiteB;
        }

        if (!foraDoLimite && ehAndavel(proxX, proxY)) {
            inimigo.x = proxX;
            inimigo.y = proxY;
        }
    }

    verificarColisaoInimigo();
    desenhar();
}

// Move o jogador em (dx, dy) tiles se o destino for andável, verifica itens, inimigos e saída.
function mover(dx, dy) {
    if (estado.status !== "jogando") {
        return;
    }

    const novoX = estado.jogador.x + dx;
    const novoY = estado.jogador.y + dy;

    if (!ehAndavel(novoX, novoY)) {
        return;
    }

    estado.jogador.x = novoX;
    estado.jogador.y = novoY;
    coletarItemNoTile();
    verificarColisaoInimigo();
    if (estado.status === "jogando") {
        verificarSaida();
    }
    desenhar();
}

// Desenha todos os tiles do mapa (paredes, chão, portas e saída) no canvas.
function desenharMapa() {
    for (let y = 0; y < LINHAS; y++) {
        for (let x = 0; x < COLUNAS; x++) {
            const tile = MAPA[y][x];
            const px = x * TAMANHO_TILE;
            const py = y * TAMANHO_TILE;

            if (tile === "#") {
                ctx.fillStyle = "#222238";
                ctx.fillRect(px, py, TAMANHO_TILE, TAMANHO_TILE);
                ctx.strokeStyle = "#161626";
                ctx.strokeRect(px + 0.5, py + 0.5, TAMANHO_TILE - 1, TAMANHO_TILE - 1);
            } else {
                ctx.fillStyle = "#3c3c5c";
                ctx.fillRect(px, py, TAMANHO_TILE, TAMANHO_TILE);
                ctx.strokeStyle = "#32324e";
                ctx.strokeRect(px + 0.5, py + 0.5, TAMANHO_TILE - 1, TAMANHO_TILE - 1);
            }

            if (tile === "D") {
                ctx.fillStyle = "#9c6334";
                ctx.fillRect(px + 5, py + 5, TAMANHO_TILE - 10, TAMANHO_TILE - 10);
                ctx.strokeStyle = "#5e3819";
                ctx.strokeRect(px + 5.5, py + 5.5, TAMANHO_TILE - 11, TAMANHO_TILE - 11);

                ctx.fillStyle = "#f2d16b";
                ctx.beginPath();
                ctx.arc(px + TAMANHO_TILE - 12, py + TAMANHO_TILE / 2, 3, 0, Math.PI * 2);
                ctx.fill();
            } else if (tile === "X") {
                ctx.fillStyle = "#2e8b57";
                ctx.fillRect(px + 3, py + 3, TAMANHO_TILE - 6, TAMANHO_TILE - 6);
                ctx.strokeStyle = "#8ef0b5";
                ctx.strokeRect(px + 3.5, py + 3.5, TAMANHO_TILE - 7, TAMANHO_TILE - 7);

                ctx.fillStyle = "#ffffff";
                ctx.font = "bold 20px monospace";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText("X", px + TAMANHO_TILE / 2, py + TAMANHO_TILE / 2 + 1);
            }
        }
    }
}

// Desenha todos os itens ainda presentes no mapa com suas formas e cores.
function desenharItens() {
    for (const item of estado.itensNoMapa) {
        const cx = item.x * TAMANHO_TILE + TAMANHO_TILE / 2;
        const cy = item.y * TAMANHO_TILE + TAMANHO_TILE / 2;

        ctx.fillStyle = item.cor;
        ctx.strokeStyle = "#121220";
        ctx.lineWidth = 2;

        ctx.beginPath();
        if (item.forma === "circulo") {
            ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        } else if (item.forma === "quadrado") {
            ctx.rect(cx - 9, cy - 9, 18, 18);
        } else if (item.forma === "triangulo") {
            ctx.moveTo(cx, cy - 11);
            ctx.lineTo(cx + 11, cy + 9);
            ctx.lineTo(cx - 11, cy + 9);
            ctx.closePath();
        } else if (item.forma === "losango") {
            ctx.moveTo(cx, cy - 12);
            ctx.lineTo(cx + 10, cy);
            ctx.lineTo(cx, cy + 12);
            ctx.lineTo(cx - 10, cy);
            ctx.closePath();
        }

        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 1;
    }
}

// Desenha os inimigos como quadrados vermelhos com olhos brancos.
function desenharInimigos() {
    for (const inimigo of estado.inimigos) {
        const px = inimigo.x * TAMANHO_TILE + 6;
        const py = inimigo.y * TAMANHO_TILE + 6;
        const lado = TAMANHO_TILE - 12;

        ctx.fillStyle = "#e53935";
        ctx.fillRect(px, py, lado, lado);

        ctx.strokeStyle = "#ffcdd2";
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, lado, lado);
        ctx.lineWidth = 1;

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(px + 5, py + 7, 6, 6);
        ctx.fillRect(px + lado - 11, py + 7, 6, 6);

        ctx.fillStyle = "#1b1b2f";
        ctx.fillRect(px + 7, py + 9, 3, 3);
        ctx.fillRect(px + lado - 9, py + 9, 3, 3);
    }
}

// Desenha o personagem no tile atual com um círculo colorido e olhos, piscando se invulnerável.
function desenharJogador() {
    if (estado.invulneravel && !estado.visivelPiscar) {
        return;
    }

    const centroX = estado.jogador.x * TAMANHO_TILE + TAMANHO_TILE / 2;
    const centroY = estado.jogador.y * TAMANHO_TILE + TAMANHO_TILE / 2;

    ctx.fillStyle = "#4fc3f7";
    ctx.beginPath();
    ctx.arc(centroX, centroY, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1;

    ctx.fillStyle = "#1b1b2f";
    ctx.beginPath();
    ctx.arc(centroX - 4, centroY - 2, 2, 0, Math.PI * 2);
    ctx.arc(centroX + 4, centroY - 2, 2, 0, Math.PI * 2);
    ctx.fill();
}

// Desenha o HUD (vidas, itens, objetivo), mensagens temporárias e telas de fim de jogo ou vitória.
function desenharInterface() {
    ctx.font = "bold 14px monospace";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";

    // Contador de vidas no canto superior esquerdo
    const textoVidas = "Vidas: " + estado.vidas;
    const larguraVidas = 104;
    ctx.fillStyle = "rgba(15, 15, 26, 0.85)";
    ctx.fillRect(10, 6, larguraVidas, 28);
    ctx.strokeStyle = "#e57373";
    ctx.strokeRect(10.5, 6.5, larguraVidas - 1, 27);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(textoVidas, 10 + larguraVidas / 2, 20);

    // Contador de itens no canto superior direito
    const textoContador = "Itens: " + estado.itensEncontrados.length;
    const larguraContador = 104;
    const xContador = canvas.width - larguraContador - 10;

    ctx.fillStyle = "rgba(15, 15, 26, 0.85)";
    ctx.fillRect(xContador, 6, larguraContador, 28);
    ctx.strokeStyle = "#4fc3f7";
    ctx.strokeRect(xContador + 0.5, 6.5, larguraContador - 1, 27);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(textoContador, xContador + larguraContador / 2, 20);

    // Mensagem temporária no topo do canvas
    if (estado.mensagem && estado.status === "jogando") {
        const larguraTexto = ctx.measureText(estado.mensagem).width;
        const larguraCaixa = larguraTexto + 24;
        const xCaixa = Math.floor((canvas.width - larguraCaixa) / 2);

        ctx.fillStyle = "rgba(15, 15, 26, 0.9)";
        ctx.fillRect(xCaixa, 6, larguraCaixa, 28);
        ctx.strokeStyle = "#ffd54f";
        ctx.strokeRect(xCaixa + 0.5, 6.5, larguraCaixa - 1, 27);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(estado.mensagem, canvas.width / 2, 20);
    }

    // Objetivo na faixa inferior do canvas
    const textoObjetivo =
        "Objetivo: valor " + VALOR_MINIMO + " na mochila e chegar à saída";
    const larguraObjetivo = ctx.measureText(textoObjetivo).width + 24;
    const xObjetivo = Math.floor((canvas.width - larguraObjetivo) / 2);
    const yObjetivo = canvas.height - 34;

    ctx.fillStyle = "rgba(15, 15, 26, 0.85)";
    ctx.fillRect(xObjetivo, yObjetivo, larguraObjetivo, 28);
    ctx.strokeStyle = "#8ef0b5";
    ctx.strokeRect(xObjetivo + 0.5, yObjetivo + 0.5, larguraObjetivo - 1, 27);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(textoObjetivo, canvas.width / 2, yObjetivo + 14);

    // Tela de fim de jogo ou vitória
    if (estado.status === "derrota" || estado.status === "vitoria") {
        ctx.fillStyle = "rgba(15, 15, 26, 0.78)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const tituloFinal =
            estado.status === "vitoria"
                ? "Você escapou! Valor na mochila: " + estado.valorVitoria
                : "Fim de jogo";
        const corBorda = estado.status === "vitoria" ? "#4caf50" : "#e57373";

        ctx.fillStyle = "#1b1b2f";
        ctx.fillRect(140, 220, 520, 160);
        ctx.strokeStyle = corBorda;
        ctx.lineWidth = 3;
        ctx.strokeRect(140, 220, 520, 160);
        ctx.lineWidth = 1;

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 22px monospace";
        ctx.fillText(tituloFinal, canvas.width / 2, 280);

        ctx.fillStyle = "#c2c2db";
        ctx.font = "16px monospace";
        ctx.fillText("Pressione R para reiniciar", canvas.width / 2, 330);
    }
}

// Limpa o canvas e redesenha o mapa, os itens, os inimigos, o jogador e a interface.
function desenhar() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    desenharMapa();
    desenharItens();
    desenharInimigos();
    desenharJogador();
    desenharInterface();
}

// Captura as setas, WASD para movimentar e R para reiniciar ao final da partida.
function tratarTecla(evento) {
    const tecla = evento.key;

    if (
        tecla === "ArrowUp" ||
        tecla === "ArrowDown" ||
        tecla === "ArrowLeft" ||
        tecla === "ArrowRight"
    ) {
        evento.preventDefault();
    }

    if (estado.status !== "jogando") {
        if (tecla.toLowerCase() === "r") {
            location.reload();
        }
        return;
    }

    switch (tecla.toLowerCase()) {
        case "arrowup":
        case "w":
            mover(0, -1);
            break;
        case "arrowdown":
        case "s":
            mover(0, 1);
            break;
        case "arrowleft":
        case "a":
            mover(-1, 0);
            break;
        case "arrowright":
        case "d":
            mover(1, 0);
            break;
    }
}

window.addEventListener("keydown", tratarTecla);
setInterval(moverInimigos, INTERVALO_INIMIGOS_MS);
desenhar();
