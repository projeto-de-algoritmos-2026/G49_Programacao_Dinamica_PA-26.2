const canvas = document.getElementById("tela");
const ctx = canvas.getContext("2d");

const personagem = {
    x: canvas.width / 2 - 16,
    y: canvas.height / 2 - 16,
    tamanho: 32,
    cor: "#4fc3f7"
};

function desenharFundo() {
    ctx.fillStyle = "#1b1b2f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function desenharTitulo() {
    ctx.textAlign = "center";

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 40px monospace";
    ctx.fillText("Dungeon da Mochila", canvas.width / 2, 90);

    ctx.fillStyle = "#9a9ab8";
    ctx.font = "16px monospace";
    ctx.fillText("Projeto de Algoritmos - Mochila 0/1 com Programação Dinâmica", canvas.width / 2, 125);
}

function desenharPersonagem() {
    ctx.fillStyle = personagem.cor;
    ctx.fillRect(personagem.x, personagem.y, personagem.tamanho, personagem.tamanho);
}

function desenhar() {
    desenharFundo();
    desenharTitulo();
    desenharPersonagem();
}

desenhar();
