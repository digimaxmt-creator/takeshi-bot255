const express = require("express");
const fs = require("fs");
const router = express.Router();

router.post("/agendar-v2", (req, res) => {
    const agendamentos = JSON.parse(fs.readFileSync("agendador.json"));
    agendamentos.push({
        horario: req.body.horario,
        mensagens: req.body.mensagens,
        destino: req.body.destino || ""
    });
    fs.writeFileSync("agendador.json", JSON.stringify(agendamentos, null, 2));
    res.send("✅ Mensagens agendadas.");
});

router.get("/agendamentos", (req, res) => {
    const agendamentos = JSON.parse(fs.readFileSync("agendador.json"));
    res.json(agendamentos);
});

router.post("/add-resposta", (req, res) => {
    const respostas = JSON.parse(fs.readFileSync("respostas.json"));
    respostas.push(req.body);
    fs.writeFileSync("respostas.json", JSON.stringify(respostas, null, 2));
    res.send("✅ Resposta adicionada.");
});

router.get("/respostas", (req, res) => {
    const respostas = JSON.parse(fs.readFileSync("respostas.json"));
    res.json(respostas);
});

router.get("/auto-responder", (req, res) => {
    const status = req.query.on === "1";
    fs.writeFileSync("auto_status.json", JSON.stringify({ ativo: status }));
    res.send(status ? "🤖 Ativado" : "🛑 Desativado");
});

let mensagensRecebidas = [];
router.get("/monitor", (req, res) => {
    res.json(mensagensRecebidas);
});

// Rota para deletar mensagem do monitor
router.delete("/delete-message/:index", (req, res) => {
    const index = parseInt(req.params.index);
    if (index >= 0 && index < mensagensRecebidas.length) {
        const mensagemDeletada = mensagensRecebidas.splice(index, 1)[0];
        res.send(`✅ Mensagem deletada do monitor: ${mensagemDeletada.substring(0, 50)}...`);
    } else {
        res.status(404).send("❌ Mensagem não encontrada - Índice: " + index + " de " + mensagensRecebidas.length);
    }
});

// Rota para deletar agendamento
router.delete("/delete-scheduled/:index", (req, res) => {
    try {
        const agendamentos = JSON.parse(fs.readFileSync("agendador.json"));
        const index = parseInt(req.params.index);
        
        if (index >= 0 && index < agendamentos.length) {
            agendamentos.splice(index, 1);
            fs.writeFileSync("agendador.json", JSON.stringify(agendamentos, null, 2));
            res.send("✅ Agendamento deletado com sucesso");
        } else {
            res.status(404).send("❌ Agendamento não encontrado");
        }
    } catch (error) {
        console.error("Erro ao deletar agendamento:", error);
        res.status(500).send("❌ Erro ao deletar agendamento");
    }
});

function registrarMonitor(msg) {
    mensagensRecebidas.push(msg);
    if (mensagensRecebidas.length > 50) mensagensRecebidas.shift();
    // Não salva mais no banco SQLite, apenas mantém em memória
}

module.exports = { router, registrarMonitor };

// Também exportar apenas a função para compatibilidade
exports.registrarMonitor = registrarMonitor;