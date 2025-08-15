/*
 * Este arquivo index.js é o mesmo existente em "src/index.js", ele só está aqui
 * para facilitar a execução do bot em algumas hosts.
 *
 * Se você clicou aqui é porque provavelmente já usou um bot de "case" e com um "index.js" de 20 mil linhas...
 * Eu sei, eu entendo você!
 * O que é melhor? Dar erro no seu play, você ir no arquivo "play.js" e corrigir
 * ou ir na linha 71023 do "index.js" e corrigir?
 *
 * Imagina se vc cola sua "case" errado e esquece de fechar
 * ou abrir um parênteses, uma chave...
 * Você põe o bot pra rodar, dá vários erros e você não sabe resolver...
 * Adivinha o que você faz?
 * Você volta "a index.js" pra que estava antes, não é verdade?
 *
 * É isso que não queremos! Queremos um código limpo, legível e de fácil manutenção!
 * Nós criamos código para humanos, não para máquinas, então, quanto mais simples, melhor!
 *
 * A partir de agora, vamos trocar a palavra "case" por "comando", ok? Vamos lá!
 *
 * ---------------- 🤖 ONDE ESTÃO OS COMANDOS? 🤖 ----------------
 *
 * Você encontra os comandos dentro da pasta "src/commands"
 * Não entendeu? Vamos lá:
 *
 * Abra a pasta "src"
 * Depois, abra a pasta "commands"
 *
 * Perceba que dentro dela tem 3 pastas:
 *
 * - 📁 admin
 * - 📁 member
 * - 📁 owner
 *
 * Dentro da pasta admin tem comandos administrativos.
 * Dentro da pasta member tem comandos para membros.
 * Dentro da pasta owner tem comandos que são acessados somente pelo dono do bot/grupo!
 *
 * Simples, não é mesmo? Ah, detalhe, não precisa colocar um "if" para saber se o comando é de admin ou de dono.
 * O bot já faz isso para você! Basta colocar o comando na pasta correspondente!
 *
 * ---------------- 🤖 ONDE MODIFICO O MENU? 🤖 ----------------
 *
 * Abra a pasta "src"
 * Vá no arquivo "menu.js" e edite o menu!
 * Só lembrando, faça tudo dentro das crases (`), pois é um template string!
 *
 * Não entendeu?
 * Veja:
 *
 * `Olá tudo bem?` - Isto está CORRETO ✅
 *
 * Olá `tudo bem?` - Isto está ERRADO (veja que o "Olá" está fora das crases) ❌
 *
 * ---------------- 🤖 COMO TROCO A FOTO DO BOT? 🤖 ----------------
 *
 * Abra a pasta "assets"
 * Depois, abra a pasta "images"
 * Substitua a imagem "takeshi-bot.png" por outra de sua preferência!
 * Só não esqueça de manter o nome "takeshi-bot.png"
 *
 * ---------------- 🚀 IMPORTANTE 🚀 ----------------
 *
 * Leia o tutorial completo em: https://github.com/guiireal/takeshi-bot?tab=readme-ov-file#instala%C3%A7%C3%A3o-no-termux-
 *
 * Não pule etapas! Leia-o completo, pois ele é muito importante para você entender como o bot funciona!
 *
 * By: Dev Gui
 *
 * Não modifique nada abaixo, a não ser que saiba o que está fazendo!
 */
const express = require("express");
const fs = require("fs");
const app = express();
const port = process.env.PORT || 3000;

const { connect } = require("./src/connection");
const { load } = require("./src/loader");
const { badMacHandler } = require("./src/utils/badMacHandler");
const {
  successLog,
  errorLog,
  warningLog,
  bannerLog,
  infoLog,
} = require("./src/utils/logger");

// ====== Painel Web ======
const mensagensRecebidas = [];
function registrarMonitor(msg) {
  mensagensRecebidas.push(msg);
  if (mensagensRecebidas.length > 150) mensagensRecebidas.shift();
}


let sock; // socket global do bot

// Arquivos de dados
const loadJSON = (file) => JSON.parse(fs.readFileSync(file));
const saveJSON = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

function parseHorarioBR(horario) {
  if (!horario) return null;
  if (horario.includes("T")) return new Date(horario);
  const [data, hora] = horario.split(" ");
  const [dia, mes, ano] = data.split("/");
  return new Date(`${ano}-${mes}-${dia}T${hora || "00:00"}:00`);
}

function normalizarDestinos(destino) {
  let destinos = [];
  if (typeof destino === "string") {
    if (destino.includes(",")) destinos = destino.split(",");
    else if (destino.includes("\n")) destinos = destino.split("\n");
    else destinos = [destino];
  } else if (Array.isArray(destino)) {
    destinos = destino;
  }
  return destinos
    .map((d) => d.trim())
    .filter((d) => d.length > 0)
    .map((d) => {
      if (!d.includes("@")) {
        if (d.startsWith("120")) return `${d}@g.us`;
        return `${d}@s.whatsapp.net`;
      }
      return d;
    });
}

function normalizarMensagens(mensagens) {
  if (!Array.isArray(mensagens)) return [];
  return mensagens.map((m) => ({
    texto: m.texto || "",
    imagem: m.imagem || "",
    incluirContato: !!m.incluirContato,
    contatoNome: m.contatoNome || "",
    contatoNumero: m.contatoNumero || "",
  }));
}

// Middleware para tratar erros de parsing JSON
app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    console.error('JSON Parse Error:', error.message);
    return res.status(400).json({
      error: "JSON inválido",
      details: "Verifique se o JSON está bem formatado e não contém caracteres especiais não escapados.",
      position: error.message.includes('position') ? error.message.match(/position (\d+)/)?.[1] : null
    });
  }
  next();
});
// ====== ROTAS DO PAINEL ======
app.use(express.static('public')); // Servir arquivos estáticos da pasta public

app.get("/", (req, res) => res.send("Bot online!"));

// Rota para acessar o painel
app.get("/painel", (req, res) => {
  res.sendFile(__dirname + "/public/painel.html");
});

// Rota para envio de imagem com legenda
app.post("/send-media", async (req, res) => {
  try {
    // Verificar se o body existe
    if (!req.body) {
      return res.status(400).json({
        error: "Body da requisição está vazio",
        details: "Certifique-se de enviar um JSON válido com Content-Type: application/json"
      });
    }

    const { to, image, caption } = req.body;

    // Validação mais detalhada dos parâmetros
    if (!to) {
      return res.status(400).json({
        error: "Parâmetro 'to' é obrigatório",
        received: { to, image: !!image, caption: !!caption }
      });
    }

    if (!image) {
      return res.status(400).json({
        error: "Parâmetro 'image' é obrigatório",
        received: { to: !!to, image, caption: !!caption }
      });
    }

    // Verificar se o bot está conectado
    if (!sock || !sock.user) {
      return res.status(503).json({ error: "Bot não está conectado ao WhatsApp." });
    }

    // Validar se 'to' é uma string
    if (typeof to !== 'string') {
      return res.status(400).json({
        error: "Parâmetro 'to' deve ser uma string",
        received: { to: typeof to, value: to }
      });
    }

    // Validar se 'image' é uma string (URL)
    if (typeof image !== 'string') {
      return res.status(400).json({
        error: "Parâmetro 'image' deve ser uma string (URL)",
        received: { image: typeof image, value: image }
      });
    }

    // Formatar o número se necessário (adicionar @s.whatsapp.net se não tiver)
    const formattedTo = to.includes('@') ? to : `${to}@s.whatsapp.net`;

    await sock.sendMessage(formattedTo, {
      image: { url: image },
      caption: caption || "",
    });

    res.status(200).json({
      status: "success",
      message: "Imagem enviada com sucesso.",
      to: formattedTo
    });
  } catch (err) {
    console.error("Erro no /send-media:", err);
    res.status(500).json({
      error: err.message,
      details: "Verifique se a URL da imagem é válida e se o número do destinatário está correto.",
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
});

// Inicializa o servidor Express
app.listen(port, "0.0.0.0", () => {
  // Servidor iniciado silenciosamente
});

process.on("uncaughtException", (error) => {
  if (badMacHandler.handleError(error, "uncaughtException")) return;
  errorLog(`Erro crítico não capturado: ${error.message}`);
  errorLog(error.stack);
  if (!error.message.includes("ENOTFOUND") && !error.message.includes("timeout")) {
    process.exit(1);
  }
});

process.on("unhandledRejection", (reason, promise) => {
  if (badMacHandler.handleError(reason, "unhandledRejection")) return;
  errorLog(`Promessa rejeitada não tratada:`, reason);
});
// Endpoint para testar o recebimento de dados
app.post("/debug", (req, res) => {
  console.log("Headers recebidos:", req.headers);
  console.log("Body recebido:", req.body);
  console.log("Raw body:", req.rawBody);

  res.json({
    status: "debug",
    headers: req.headers,
    body: req.body,
    bodyType: typeof req.body,
    contentType: req.get('Content-Type')
  });
});

app.post("/painel/agendar-v2", (req, res) => {
  try {
    const agendamentos = loadJSON("agendador.json");

    const destinos = normalizarDestinos(req.body.destino || "");
    const mensagensFormatadas = normalizarMensagens(req.body.mensagens || []);
    const horario =
      req.body.diario === true
        ? req.body.horario
        : parseHorarioBR(req.body.horario)?.toISOString();

    const novoAgendamento = {
      horario,
      mensagens: mensagensFormatadas,
      destino: destinos,
      diario: !!req.body.diario,
    };

    agendamentos.push(novoAgendamento);
    saveJSON("agendador.json", agendamentos);

    registrarMonitor(
      `📅 AGENDAMENTO CRIADO: ${mensagensFormatadas.length} msg(s) para ${destinos.length} destino(s) às ${req.body.horario}`
    );

    res.send("✅ Agendamento salvo com sucesso!");
  } catch (error) {
    res.status(500).send("❌ Erro ao agendar: " + error.message);
  }
});

app.post("/painel/add-resposta", (req, res) => {
  try {
    console.log("Dados recebidos:", req.body); // Log para debug

    const { chave, resposta, incluirContato, contatoNome, contatoNumero } = req.body;
    if (!chave || !resposta) {
      console.log("Campos obrigatórios faltando:", { chave, resposta });
      return res.status(400).send("❌ Campos obrigatórios!");
    }

    if (incluirContato && (!contatoNome || !contatoNumero)) {
      console.log("Contato incompleto:", { incluirContato, contatoNome, contatoNumero });
      return res.status(400).send("❌ Para incluir contato, preencha nome e número!");
    }

    const respostas = loadJSON("respostas.json");
    const novaResposta = {
      chave,
      resposta,
      incluirContato: incluirContato || false,
      contatoNome: contatoNome || "",
      contatoNumero: contatoNumero || ""
    };

    respostas.push(novaResposta);
    saveJSON("respostas.json", respostas);

    console.log("Resposta salva com sucesso:", novaResposta);
    registrarMonitor(`✅ RESPOSTA AUTOMÁTICA ADICIONADA: "${chave}" → "${resposta}" às ${new Date().toLocaleString()}`);

    res.status(200).send("✅ Resposta adicionada com sucesso!");
  } catch (error) {
    console.error("Erro ao adicionar resposta:", error);
    registrarMonitor(`❌ ERRO ao adicionar resposta: ${error.message} - ${new Date().toLocaleString()}`);
    res.status(500).send("❌ Erro interno do servidor: " + error.message);
  }
});
app.get("/painel/respostas", (req, res) => {
  res.json(loadJSON("respostas.json"));
});

app.get("/painel/auto-responder", (req, res) => {
  const status = req.query.on === "1";
  saveJSON("auto_status.json", { ativo: status });
  res.send(status ? "🤖 Auto-resposta ativada" : "❌ Auto-resposta desativada");
});

app.get("/painel/toggle-assinatura", (req, res) => {
  const incluirAssinatura = req.query.incluir === "1";
  const config = loadJSON("auto_status.json");
  config.incluirAssinatura = incluirAssinatura;
  saveJSON("auto_status.json", config);
  res.send(incluirAssinatura ? "✅ Assinatura será incluída nas respostas" : "❌ Assinatura não será incluída");
});

app.get("/painel/monitor", (req, res) => {
  res.json(mensagensRecebidas.slice(-30));
});

app.get("/painel/agendamentos", (req, res) => {
  res.json(loadJSON("agendador.json"));
});

// Rota para testar agendamento imediatamente
app.post("/painel/testar-agendamento", async (req, res) => {
  try {
    const { mensagens, destino } = req.body;

    if (!mensagens || !destino) {
      return res.status(400).send("❌ Mensagens e destino são obrigatórios!");
    }

    // Processar destinos múltiplos
    let destinos = [];
    if (typeof destino === 'string') {
      if (destino.includes(',')) {
        destinos = destino.split(',').map(d => d.trim());
      } else if (destino.includes('\n')) {
        destinos = destino.split('\n').map(d => d.trim()).filter(d => d.length > 0);
      } else {
        destinos = [destino];
      }
    } else if (Array.isArray(destino)) {
      destinos = destino;
    }

    let sucessos = 0;
    let erros = 0;

    for (let destinoAtual of destinos) {
      // Garantir formato correto do destino
      if (!destinoAtual.includes('@')) {
        if (destinoAtual.startsWith('120')) {
          destinoAtual = `${destinoAtual}@g.us`;
        } else {
          destinoAtual = `${destinoAtual}@s.whatsapp.net`;
        }
      }

      for (let m of mensagens) {
        try {
          await new Promise(resolve => setTimeout(resolve, 1000)); // Delay entre mensagens

          if (m.texto && !m.imagem && !m.incluirContato) {
            await sock.sendMessage(destinoAtual, { text: m.texto });
          }

          if (m.imagem) {
            await sock.sendMessage(destinoAtual, {
              image: { url: m.imagem },
              caption: m.texto || ""
            });
          }

          if (m.incluirContato && m.contatoNome && m.contatoNumero) {
            let numeroFormatado = m.contatoNumero.replace(/\D/g, '');
            if (!numeroFormatado.startsWith('55')) {
              numeroFormatado = '55' + numeroFormatado;
            }

            const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${m.contatoNome}\nTEL:+${numeroFormatado}\nEND:VCARD`;

            await sock.sendMessage(destinoAtual, {
              contacts: {
                displayName: m.contatoNome,
                contacts: [{ vcard: vcard }]
              }
            });

            if (m.texto) {
              await new Promise(resolve => setTimeout(resolve, 1500));
              await sock.sendMessage(destinoAtual, { text: m.texto });
            }
          }

          sucessos++;
          registrarMonitor(`✅ TESTE ENVIADO: ${m.texto || 'Contato vCard'} para ${destinoAtual} às ${new Date().toLocaleString()}`);
        } catch (error) {
          erros++;
          console.error(`❌ Erro ao testar envio para ${destinoAtual}:`, error.message);
          registrarMonitor(`❌ ERRO no teste para ${destinoAtual}: ${error.message} - ${new Date().toLocaleString()}`);
        }
      }
    }

    res.send(`✅ Teste concluído: ${sucessos} sucessos, ${erros} erros para ${destinos.length} destino(s)`);
  } catch (error) {
    console.error("❌ Erro no teste de agendamento:", error);
    res.status(500).send("❌ Erro no teste: " + error.message);
  }
});

async function startBot() {
  try {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    process.setMaxListeners(1500);

    bannerLog();
    infoLog("Iniciando meus componentes internos...");

    const stats = badMacHandler.getStats();
    if (stats.errorCount > 0) {
      warningLog(`BadMacHandler stats: ${stats.errorCount}/${stats.maxRetries} erros`);
    }

    sock = await connect();
    load(sock);

    successLog("✅ Bot iniciado com sucesso!");

    // Responder mensagens + auto-resposta
    sock.ev.on("messages.upsert", async ({ messages }) => {
      const msg = messages[0];
      if (!msg.message || msg.key.fromMe) {
        console.log("Mensagem ignorada - fromMe ou sem conteúdo:", {
          hasMessage: !!msg.message,
          fromMe: msg.key.fromMe,
          messageId: msg.key.id
        });
        return; // Filtro contra loop adicionado aqui também
      }

      const texto = msg.message?.conversation || msg.message?.extendedTextMessage?.text || "";
      console.log("📨 MENSAGEM RECEBIDA:", {
        from: msg.key.remoteJid,
        participant: msg.key.participant,
        text: texto,
        messageType: Object.keys(msg.message)[0]
      });

      registrarMonitor(`📥 ${msg.key.remoteJid}: ${texto}`);

      const auto = loadJSON("auto_status.json");
      console.log("🤖 STATUS AUTO-RESPOSTA:", {
        ativo: auto.ativo,
        totalRespostas: loadJSON("respostas.json").length
      });

      if (auto.ativo) {
        const respostas = loadJSON("respostas.json");
        console.log("🔍 VERIFICANDO GATILHOS para texto:", texto);

        // Gerar lista de chaves para análise
        const chavesLista = respostas.map(r => r.chave);
        console.log("📋 LISTA DE CHAVES DISPONÍVEIS:", chavesLista);

        // Analisar cada resposta individualmente
        let respostaEncontrada = false;

        for (let i = 0; i < respostas.length; i++) {
          const r = respostas[i];
          console.log(`🎯 [${i + 1}/${respostas.length}] Analisando gatilho "${r.chave}" contra "${texto}"`);

          // Análise mais detalhada da chave
          const chaveFormatada = r.chave.toLowerCase().trim();
          const textoFormatado = texto.toLowerCase().trim();

          console.log(`   📝 Chave formatada: "${chaveFormatada}"`);
          console.log(`   📝 Texto formatado: "${textoFormatado}"`);

          const contemChave = textoFormatado.includes(chaveFormatada);
          console.log(`   🔍 Contém chave? ${contemChave ? 'SIM' : 'NÃO'}`);

          if (contemChave) {
            console.log(`✅ GATILHO ATIVADO: "${r.chave}" (Resposta ${i + 1} da lista)`);
            respostaEncontrada = true;

            try {
              // Obter informações do bot que está respondendo
              const botInfo = sock.user;
              const botName = botInfo?.name || 'Auto-Resposta Bot';

              // Obter o JID de quem enviou a mensagem original
              const senderJid = msg.key.participant || msg.key.remoteJid;

              // Verificar se deve incluir assinatura
              const incluirAssinatura = auto.incluirAssinatura !== false; // padrão é true

              // Enviar contato vCard se configurado
              if (r.incluirContato && r.contatoNome && r.contatoNumero) {
                const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${r.contatoNome}\nTEL:+${r.contatoNumero}\nEND:VCARD`;

                await sock.sendMessage(msg.key.remoteJid, {
                  contacts: {
                    displayName: r.contatoNome,
                    contacts: [{
                      vcard: vcard
                    }]
                  }
                });

                registrarMonitor(`✅ CONTATO vCard ENVIADO: ${r.contatoNome} (${r.contatoNumero}) para ${senderJid} em ${msg.key.remoteJid}`);
              }

              // Criar resposta (com ou sem identificação)
              let respostaCompleta = r.resposta;
              if (incluirAssinatura) {
                respostaCompleta += `\n\n📨 Msg : ${botName} _🗓️ Em:${new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}_`;
              }
              // Adicionar menção no final
              respostaCompleta += `\n\n@${senderJid.split('@')[0]}`;

              console.log("📤 TENTANDO ENVIAR RESPOSTA:", {
                para: msg.key.remoteJid,
                texto: respostaCompleta,
                mencoes: [senderJid]
              });

              // Enviar a resposta automática com menção ao remetente original
              const sendResult = await sock.sendMessage(msg.key.remoteJid, {
                text: respostaCompleta,
                mentions: [senderJid]
              });

              console.log("✅ RESPOSTA ENVIADA COM SUCESSO:", {
                messageId: sendResult?.key?.id,
                timestamp: new Date().toLocaleString()
              });

              // Marcar a mensagem original como lida/visualizada
              await sock.readMessages([msg.key]);

              registrarMonitor(`Resp: "${r.resposta}" para ${senderJid} em ${msg.key.remoteJid} (gatilho: "${r.chave}") por ${botName} às ${new Date().toLocaleString()}`);

              // Parar após encontrar a primeira resposta válida
              break;

            } catch (error) {
              console.error("❌ ERRO DETALHADO ao enviar resposta:", {
                error: error.message,
                stack: error.stack,
                para: msg.key.remoteJid,
                gatilho: r.chave,
                indiceResposta: i + 1
              });
              registrarMonitor(`❌ ERRO ao enviar auto-resposta: ${error.message} - ${new Date().toLocaleString()}`);
            }
          } else {
            console.log(`   ❌ Gatilho "${r.chave}" não encontrado no texto`);
          }
        }

        // Log final da análise
        console.log(`📊 ANÁLISE COMPLETA: ${respostas.length} chaves verificadas`);
        console.log(`📊 RESULTADO: ${respostaEncontrada ? 'Resposta enviada' : 'Nenhuma resposta encontrada'}`);

        if (!respostaEncontrada) {
          console.log("🔍 NENHUM GATILHO ATIVADO para a mensagem recebida");
        }
      }
    });

    // Sistema de agendamento otimizado - verificação a cada 60 segundos
    let ultimoMinutoProcessado = null;

    setInterval(async () => {
      try {
        const ags = loadJSON("agendador.json");
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

        // Evitar processamento duplicado no mesmo minuto
        if (ultimoMinutoProcessado === currentTime) {
          return;
        }

        console.log(`🕐 VERIFICANDO AGENDAMENTOS: ${currentTime} - Total: ${ags.length}`);

        if (ags.length === 0) return;

        for (let i = ags.length - 1; i >= 0; i--) {
          const a = ags[i];
          let shouldSend = false;

          if (a.diario) {
            shouldSend = currentTime === a.horario;
          } else {
            const agendadoPara = new Date(a.horario);
            shouldSend = agendadoPara <= now && !a.enviado;
          }

          if (shouldSend && sock?.user) {
            console.log(`🚀 ENVIANDO AGENDAMENTO: ${a.horario}`);

            const destinos = normalizarDestinos(a.destino);
            let sucessos = 0, erros = 0;

            for (const destino of destinos) {
              for (const [msgIndex, m] of a.mensagens.entries()) {
                try {
                  if (msgIndex > 0) await new Promise(r => setTimeout(r, 1500));

                  if (m.texto && !m.imagem && !m.incluirContato) {
                    await sock.sendMessage(destino, { text: m.texto });
                    sucessos++;
                  }

                  if (m.imagem) {
                    await sock.sendMessage(destino, {
                      image: { url: m.imagem },
                      caption: m.texto || ""
                    });
                    sucessos++;
                  }

                  if (m.incluirContato && m.contatoNome && m.contatoNumero) {
                    let numeroFormatado = m.contatoNumero.replace(/\D/g, '');
                    if (!numeroFormatado.startsWith('55')) numeroFormatado = '55' + numeroFormatado;

                    const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${m.contatoNome}\nTEL:+${numeroFormatado}\nEND:VCARD`;
                    await sock.sendMessage(destino, {
                      contacts: { displayName: m.contatoNome, contacts: [{ vcard }] }
                    });
                    sucessos++;

                    if (m.texto) {
                      await new Promise(r => setTimeout(r, 1000));
                      await sock.sendMessage(destino, { text: m.texto });
                      sucessos++;
                    }
                  }
                } catch (error) {
                  erros++;
                  console.error(`❌ Erro para ${destino}:`, error.message);
                }
              }
            }

            registrarMonitor(`✅ Agendamento enviado: ${sucessos} sucessos, ${erros} erros`);

            if (!a.diario) {
              a.enviado = true;
              ags.splice(i, 1);
            }
          }
        }

        ultimoMinutoProcessado = currentTime;
        saveJSON("agendador.json", ags);

      } catch (error) {
        console.error("❌ ERRO no agendador:", error.message);
      }
    }, 60 * 1000); // Verificar a cada 60 segundos

    setInterval(() => {
      const currentStats = badMacHandler.getStats();
      if (currentStats.errorCount > 0) {
        warningLog(`BadMacHandler stats: ${currentStats.errorCount}/${currentStats.maxRetries} erros`);
      }
    }, 300_000);
  } catch (error) {
    if (badMacHandler.handleError(error, "bot-startup")) {
      warningLog("Erro Bad MAC durante inicialização, tentando novamente...");
      setTimeout(() => startBot(), 5000);
      return;
    }

    errorLog(`Erro ao iniciar o bot: ${error.message}`);
    errorLog(error.stack);
    process.exit(1);
  }
}

startBot();