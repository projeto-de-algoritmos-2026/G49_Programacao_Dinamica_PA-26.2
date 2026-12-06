const canvas = document.getElementById("tela");
const ctx = canvas.getContext("2d");

const TAMANHO_TILE = 40;
const COLUNAS = 20;
const LINHAS = 15;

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

const estado = {
    jogador: encontrarInicio()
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

// Move o jogador em (dx, dy) tiles se o destino for andável e redesenha a tela.
function mover(dx, dy) {
    const novoX = estado.jogador.x + dx;
    const novoY = estado.jogador.y + dy;

    if (!ehAndavel(novoX, novoY)) {
        return;
    }

    estado.jogador.x = novoX;
    estado.jogador.y = novoY;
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

// Limpa o canvas e redesenha o mapa e o jogador.
function desenhar() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    desenharMapa();
    desenharJogador();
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
