export const triggerLabels: Record<string, string> = {
  DM_RECEIVED: 'Qualquer mensagem no Direct',
  COMMENT_RECEIVED: 'Qualquer comentário',
  DM_KEYWORD: 'Palavra-chave no Direct',
  COMMENT_KEYWORD: 'Palavra-chave em comentário',
  FIRST_DM_ELIGIBLE: 'Primeira mensagem no Direct',
  PRIVATE_REPLY_COMMENT: 'Resposta privada a comentário',
};

export const triggerDescriptions: Record<string, string> = {
  DM_RECEIVED: 'Responde sempre que alguém enviar Direct',
  COMMENT_RECEIVED: 'Responde a qualquer comentário elegível',
  DM_KEYWORD: 'Dispara quando a mensagem contém palavras-chave',
  COMMENT_KEYWORD: 'Dispara em comentários com palavras-chave',
  FIRST_DM_ELIGIBLE: 'Só na primeira interação de cada pessoa',
  PRIVATE_REPLY_COMMENT: 'Mensagem privada após comentário elegível',
};

export const resultLabels: Record<string, string> = {
  SIMULATED: 'Simulação',
  SENT: 'Enviado',
  SKIPPED: 'Ignorado',
  FAILED: 'Erro',
  BLOCKED: 'Bloqueado',
};

export const actionLabels: Record<string, string> = {
  SEND_DM: 'Mensagem no Direct',
  REPLY_COMMENT: 'Resposta pública no comentário',
  PRIVATE_REPLY_COMMENT: 'Direct após comentário (privado)',
};

export const actionDescriptions: Record<string, string> = {
  SEND_DM: 'A pessoa recebe a mensagem no Instagram Direct.',
  REPLY_COMMENT: 'Sua resposta aparece embaixo do comentário da pessoa, visível no post.',
  PRIVATE_REPLY_COMMENT:
    'Mensagem privada para quem comentou (regras e janela da Meta se aplicam).',
};

export const eventTypeLabels: Record<string, string> = {
  comment: 'Comentário no post',
  message: 'Mensagem no Direct',
};

export const statusLabels: Record<string, string> = {
  dry_run: 'Modo simulação',
  sent: 'Enviado com sucesso',
  send_failed: 'Falha ao enviar',
  no_rule: 'Nenhuma regra aplicável',
  global_pause: 'Pausa global',
  conversation_paused: 'Automação pausada na conversa',
  wrong_account: 'Conta não autorizada',
  own_account_comment: 'Própria conta (teste)',
  private_sent: 'Direct após comentário',
};