/**
 * Mostra o ID do grupo ou contato.
 */

const { PREFIX } = require(`${BASE_DIR}/config`);

module.exports = {
  name: "id",
  description: "Mostra o ID do grupo ou contato",
  commands: ["id", "chatid"],
  usage: `${PREFIX}id`,

  /**
   * @param {CommandHandleProps} props
   * @returns {Promise<void>}
   */
  handle: async ({ client, chatId }) => {
    try {
      await client.sendMessage(chatId, {
        text: `🆔 ID deste chat:\n\n${chatId}`
      });
    } catch (error) {
      console.error("[Erro no comando /id]", error);
      await client.sendMessage(chatId, {
        text: "❌ Ocorreu um erro ao tentar mostrar o ID do chat."
      });
    }
  },
};
