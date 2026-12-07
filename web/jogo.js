const canvas = document.getElementById("tela");
const ctx = canvas.getContext("2d");

const TAMANHO_TILE = 40;
const COLUNAS = 20;
const LINHAS = 15;
const DURACAO_MENSAGEM_MS = 2000;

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

const estado = {
    jogador: encontrarInicio(),
    itensNoMapa: ITENS_INICIAIS.map((item) => ({ ...item })),
    itensEncontrados: [],
    mensagem: "",
    temporizadorMensagem: null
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

// Exibe uma mensagem temporária no topo do canvas por cerca de 2 segundos.
function mostrarMensagem(texto) {
    estado.mensagem = texto;

    if (estado.temporizadorMensagem !== null) {
        clearTimeout(estado.temporizadorMensagem);
    }

    estado.temporizadorMensagem = setTimeout(() => {
        estado.mensagem = "";
        estado.temporizadorMensagem = null;
        desenhar();
    }, DURACAO_MENSAGEM_MS);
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

// Move o jogador em (dx, dy) tiles se o destino for andável, coleta itens e redesenha.
function mover(dx, dy) {
    const novoX = estado.jogador.x + dx;
    const novoY = estado.jogador.y + dy;

    if (!ehAndavel(novoX, novoY)) {
        return;
    }

    estado.jogador.x = novoX;
    estado.jogador.y = novoY;
    coletarItemNoTile();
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

// Desenha o personagem no tile atual com um círculo colorido e olhos.
function desenharJogador() {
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

// Desenha o contador de itens no canto e a mensagem temporária de coleta no topo.
function desenharInterface() {
    ctx.font = "bold 14px monospace";
    ctx.textBaseline = "middle";

    // Contador no canto superior direito
    const textoContador = "Itens: " + estado.itensEncontrados.length;
    const larguraContador = 104;
    const xContador = canvas.width - larguraContador - 10;

    ctx.fillStyle = "rgba(15, 15, 26, 0.85)";
    ctx.fillRect(xContador, 6, larguraContador, 28);
    ctx.strokeStyle = "#4fc3f7";
    ctx.strokeRect(xContador + 0.5, 6.5, larguraContador - 1, 27);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(textoContador, xContador + larguraContador / 2, 20);

    // Mensagem temporária no topo do canvas
    if (estado.mensagem) {
        const larguraTexto = ctx.measureText(estado.mensagem).width;
        const larguraCaixa = larguraTexto + 24;
        const xCaixa = Math.floor((canvas.width - larguraCaixa) / 2);

        ctx.fillStyle = "rgba(15, 15, 26, 0.9)";
        ctx.fillRect(xCaixa, 6, larguraCaixa, 28);
        ctx.strokeStyle = "#ffd54f";
        ctx.strokeRect(xCaixa + 0.5, 6.5, larguraCaixa - 1, 27);

        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(estado.mensagem, canvas.width / 2, 20);
    }
}

// Limpa o canvas e redesenha o mapa, os itens, o jogador e a interface.
function desenhar() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    desenharMapa();
    desenharItens();
    desenharJogador();
    desenharInterface();
}

// Captura as setas e WASD para movimentar o jogador, bloqueando a rolagem nas setas.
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
desenhar();
