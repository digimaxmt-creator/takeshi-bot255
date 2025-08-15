const express = require("express");
const bodyParser = require("body-parser");
const { router: painelRouter } = require("./painel"); // Rotas do painel
const app = express();

// Middleware para JSON
app.use(bodyParser.json());

// Captura erros para evitar que o processo caia
process.on("uncaughtException", err => {
  console.error("Erro não tratado:", err);
});
process.on("unhandledRejection", reason => {
  console.error("Promessa rejeitada:", reason);
});

// Monta rotas do painel
app.use("/painel", painelRouter);

// Rota de teste
app.get("/", (req, res) => {
  res.send("🚀 Takeshi Bot rodando no Fly.io com painel ativo!");
});

// Inicia o bot
async function startBot() {
  try {
    console.log("Iniciando Takeshi Bot...");
    require("./index"); // se for loader.js, troque para require("./src/loader")
  } catch (err) {
    console.error("Erro ao iniciar o bot:", err);
  }
}

startBot();

// Mantém vivo mesmo se o bot parar
setInterval(() => {
  console.log("Bot rodando...");
}, 10000);

// Sobe servidor HTTP
app.listen(3000, () => {
  console.log("Servidor HTTP rodando na porta 3000");
});
