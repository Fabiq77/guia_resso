import 'server-only';

interface SendEmailResult {
  sent: boolean;
  id?: string;
  reason?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapEditorialEmail(title: string, bodyHtml: string): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ressonantes.site';
  return `<!DOCTYPE html>
<html lang="pt-BR">
<body style="margin:0;padding:24px;background:#FAF8F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#161A1D;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #E7E2D8;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="padding:24px 28px;border-bottom:1px solid #E7E2D8;background:#0F3D3E;color:#FFFFFF;">
        <p style="margin:0;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#E7D7B9;">Guia Comercial Ressonantes Quânticos</p>
        <h1 style="margin:6px 0 0;font-size:20px;font-weight:600;">${escapeHtml(title)}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;font-size:15px;line-height:1.6;color:#161A1D;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px;border-top:1px solid #E7E2D8;background:#FAF8F5;font-size:12px;color:#525B63;">
        <a href="${escapeHtml(siteUrl)}" style="color:#0F3D3E;text-decoration:none;font-weight:600;">Guia Ressonantes Quânticos</a> · Curadoria por Confiança
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendResendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || 'Guia Ressonantes <contato@ressonantes.site>';
  if (!apiKey || apiKey.includes('xxxx')) {
    return { sent: false, reason: 'RESEND_API_KEY_NOT_CONFIGURED' };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });
    const data = (await res.json()) as { id?: string; message?: string };
    if (!res.ok) {
      return { sent: false, reason: data.message || `HTTP_${res.status}` };
    }
    return { sent: true, id: data.id };
  } catch (err) {
    return { sent: false, reason: err instanceof Error ? err.message : 'RESEND_NETWORK_ERROR' };
  }
}

export async function sendReviewVerificationEmail(params: {
  to: string;
  reviewerName: string;
  listingTitle: string;
  confirmUrl: string;
}) {
  return sendResendEmail({
    to: params.to,
    subject: `Confirme sua avaliação para ${params.listingTitle}`,
    html: wrapEditorialEmail(
      'Confirme sua avaliação',
      `<p>Olá, <strong>${escapeHtml(params.reviewerName)}</strong>.</p>
       <p>Recebemos sua avaliação para <strong>${escapeHtml(params.listingTitle)}</strong>. Para validar que seu e-mail é real e enviar o depoimento para moderação, clique abaixo:</p>
       <p style="margin:24px 0;"><a href="${escapeHtml(params.confirmUrl)}" style="display:inline-block;padding:12px 22px;background:#0F3D3E;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;">Confirmar avaliação</a></p>
       <p style="font-size:13px;color:#525B63;">Se você não enviou esta avaliação, pode ignorar este e-mail.</p>`
    ),
  });
}

export async function sendListingSubmittedEmail(params: {
  to: string;
  listingTitle: string;
}) {
  return sendResendEmail({
    to: params.to,
    subject: `Anúncio recebido para curadoria: ${params.listingTitle}`,
    html: wrapEditorialEmail(
      'Recebemos seu anúncio para curadoria',
      `<p>Seu anúncio <strong>${escapeHtml(params.listingTitle)}</strong> entrou na fila de curadoria humana.</p>
       <p>Nenhuma cobrança é feita antes da aprovação. Assim que concluirmos a análise, você receberá um e-mail com os próximos passos.</p>`
    ),
  });
}

export async function sendListingApprovedForPaymentEmail(params: {
  to: string;
  listingTitle: string;
  checkoutPageUrl: string;
}) {
  return sendResendEmail({
    to: params.to,
    subject: `Curadoria aprovada! Libere a publicação de ${params.listingTitle}`,
    html: wrapEditorialEmail(
      'Curadoria aprovada',
      `<p>Parabéns! O anúncio <strong>${escapeHtml(params.listingTitle)}</strong> foi aprovado na curadoria.</p>
       <p>Acesse o seu painel para escolher o pagamento (assinatura recorrente no cartão ou Pix avulso via Mercado Pago) e publicar imediatamente:</p>
       <p style="margin:24px 0;"><a href="${escapeHtml(params.checkoutPageUrl)}" style="display:inline-block;padding:12px 22px;background:#0F3D3E;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;">Ativar plano no Painel</a></p>`
    ),
  });
}

export async function sendListingPublishedEmail(params: {
  to: string;
  listingTitle: string;
  publicUrl: string;
}) {
  return sendResendEmail({
    to: params.to,
    subject: `Seu anúncio está no ar: ${params.listingTitle}`,
    html: wrapEditorialEmail(
      'Anúncio publicado no Guia',
      `<p>Seu pagamento foi confirmado e <strong>${escapeHtml(params.listingTitle)}</strong> já está visível para buscas no Guia Ressonantes Quânticos.</p>
       <p style="margin:24px 0;"><a href="${escapeHtml(params.publicUrl)}" style="display:inline-block;padding:12px 22px;background:#0F3D3E;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;">Ver meu mini-site</a></p>`
    ),
  });
}

export async function sendListingCourtesyPublishedEmail(params: {
  to: string;
  listingTitle: string;
  publicUrl: string;
  courtesyUntilIso?: string | null;
}) {
  const courtesyNote = params.courtesyUntilIso
    ? `<p>Sua cortesia está ativa até <strong>${escapeHtml(new Date(params.courtesyUntilIso).toLocaleDateString('pt-BR'))}</strong>.</p>`
    : '<p>Sua publicação foi liberada como <strong>Cortesia</strong> pela curadoria do Guia.</p>';

  return sendResendEmail({
    to: params.to,
    subject: `Publicação liberada (Cortesia): ${params.listingTitle}`,
    html: wrapEditorialEmail(
      'Anúncio publicado como Cortesia',
      `<p>A curadoria liberou a publicação do anúncio <strong>${escapeHtml(params.listingTitle)}</strong> no Guia Ressonantes Quânticos.</p>
       ${courtesyNote}
       <p style="margin:24px 0;"><a href="${escapeHtml(params.publicUrl)}" style="display:inline-block;padding:12px 22px;background:#0F3D3E;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;">Ver meu mini-site</a></p>`
    ),
  });
}

export async function sendListingChangesRequestedEmail(params: {
  to: string;
  listingTitle: string;
  reviewNotes: string;
  editUrl: string;
}) {
  return sendResendEmail({
    to: params.to,
    subject: `Ajustes solicitados na curadoria: ${params.listingTitle}`,
    html: wrapEditorialEmail(
      'Ajustes solicitados no seu anúncio',
      `<p>Nossa curadoria revisou <strong>${escapeHtml(params.listingTitle)}</strong> e pediu alguns ajustes antes da aprovação:</p>
       <blockquote style="margin:16px 0;padding:12px 16px;border-left:3px solid #C58B3A;background:#FAF8F5;color:#161A1D;">${escapeHtml(params.reviewNotes).replace(/\n/g, '<br/>')}</blockquote>
       <p style="margin:24px 0;"><a href="${escapeHtml(params.editUrl)}" style="display:inline-block;padding:12px 22px;background:#0F3D3E;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;">Editar e reenviar anúncio</a></p>`
    ),
  });
}

export async function sendListingRejectedEmail(params: {
  to: string;
  listingTitle: string;
  reviewNotes?: string | null;
}) {
  const noteBlock = params.reviewNotes
    ? `<blockquote style="margin:16px 0;padding:12px 16px;border-left:3px solid #A6342F;background:#FAF8F5;color:#161A1D;">${escapeHtml(params.reviewNotes).replace(/\n/g, '<br/>')}</blockquote>`
    : '';

  return sendResendEmail({
    to: params.to,
    subject: `Resultado da curadoria: ${params.listingTitle}`,
    html: wrapEditorialEmail(
      'Anúncio não aprovado na curadoria',
      `<p>No momento, o anúncio <strong>${escapeHtml(params.listingTitle)}</strong> não atendeu aos critérios editoriais do Guia Ressonantes Quânticos.</p>
       ${noteBlock}
       <p style="font-size:13px;color:#525B63;">Nenhuma cobrança foi realizada. Caso tenha dúvidas, responda a este e-mail ou fale com nossa equipe pela página de contato.</p>`
    ),
  });
}

export async function sendRenewalReminderEmail(params: {
  to: string;
  listingTitle: string;
  expiresAtIso: string;
  renewUrl: string;
}) {
  const formattedDate = new Date(params.expiresAtIso).toLocaleDateString('pt-BR');
  return sendResendEmail({
    to: params.to,
    subject: `Lembrete: seu plano de ${params.listingTitle} vence em ${formattedDate}`,
    html: wrapEditorialEmail(
      'Renovação de plano',
      `<p>O período atual do anúncio <strong>${escapeHtml(params.listingTitle)}</strong> vence em <strong>${escapeHtml(formattedDate)}</strong>.</p>
       <p>Para manter seu mini-site ativo sem interrupções, renove no seu painel:</p>
       <p style="margin:24px 0;"><a href="${escapeHtml(params.renewUrl)}" style="display:inline-block;padding:12px 22px;background:#0F3D3E;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;">Renovar agora</a></p>`
    ),
  });
}

export async function sendNewLeadNotificationEmail(params: {
  to: string;
  leadName: string;
  leadEmail: string;
  leadPhone: string | null;
  message: string;
  contextLabel: string;
}) {
  return sendResendEmail({
    to: params.to,
    subject: `Novo contato recebido (${params.contextLabel})`,
    html: wrapEditorialEmail(
      `Novo contato · ${params.contextLabel}`,
      `<p><strong>Nome:</strong> ${escapeHtml(params.leadName)}</p>
       <p><strong>E-mail:</strong> ${escapeHtml(params.leadEmail)}</p>
       <p><strong>WhatsApp/Telefone:</strong> ${escapeHtml(params.leadPhone || 'Não informado')}</p>
       <p><strong>Mensagem:</strong><br/>${escapeHtml(params.message).replace(/\n/g, '<br/>')}</p>`
    ),
  });
}

export async function sendNewBookingOwnerEmail(params: {
  to: string;
  listingTitle: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceName: string;
  serviceMode: string;
  startsAtIso: string;
  status: 'pending' | 'confirmed';
  panelUrl: string;
}) {
  const formattedDate = new Date(params.startsAtIso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'full',
    timeStyle: 'short',
  });
  return sendResendEmail({
    to: params.to,
    subject: `Novo agendamento: ${params.serviceName} (${params.listingTitle})`,
    html: wrapEditorialEmail(
      params.status === 'confirmed'
        ? 'Novo agendamento confirmado'
        : 'Nova solicitação de agendamento',
      `<p><strong>Anúncio:</strong> ${escapeHtml(params.listingTitle)}</p>
       <p><strong>Serviço:</strong> ${escapeHtml(params.serviceName)} (${escapeHtml(params.serviceMode)})</p>
       <p><strong>Data/Horário:</strong> ${escapeHtml(formattedDate)}</p>
       <p><strong>Cliente:</strong> ${escapeHtml(params.clientName)} · ${escapeHtml(params.clientPhone)} · ${escapeHtml(params.clientEmail)}</p>
       <p style="margin:24px 0;"><a href="${escapeHtml(params.panelUrl)}" style="display:inline-block;padding:12px 22px;background:#0F3D3E;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;">Gerenciar no Painel</a></p>`
    ),
  });
}

export async function sendBookingCreatedClientEmail(params: {
  to: string;
  clientName: string;
  listingTitle: string;
  serviceName: string;
  startsAtIso: string;
  status: 'pending' | 'confirmed';
  instructions?: string | null;
  googleCalendarUrl: string;
  icsUrl: string;
  cancelUrl: string;
}) {
  const formattedDate = new Date(params.startsAtIso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'full',
    timeStyle: 'short',
  });
  const instHtml = params.instructions
    ? `<p style="padding:12px 14px;background:#FAF8F5;border:1px solid #E7E2D8;border-radius:10px;"><strong>Instruções do profissional:</strong><br/>${escapeHtml(params.instructions).replace(/\n/g, '<br/>')}</p>`
    : '';
  return sendResendEmail({
    to: params.to,
    subject:
      params.status === 'confirmed'
        ? `Agendamento confirmado: ${params.listingTitle}`
        : `Solicitação recebida: ${params.listingTitle}`,
    html: wrapEditorialEmail(
      params.status === 'confirmed' ? 'Agendamento confirmado' : 'Solicitação de horário recebida',
      `<p>Olá, <strong>${escapeHtml(params.clientName)}</strong>.</p>
       <p>Registramos seu pedido com <strong>${escapeHtml(params.listingTitle)}</strong> para <strong>${escapeHtml(params.serviceName)}</strong> em <strong>${escapeHtml(formattedDate)}</strong>.</p>
       ${instHtml}
       <p style="margin:20px 0;">
         <a href="${escapeHtml(params.googleCalendarUrl)}" style="display:inline-block;padding:10px 18px;background:#0F3D3E;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:600;margin-right:8px;">Google Calendar</a>
         <a href="${escapeHtml(params.icsUrl)}" style="display:inline-block;padding:10px 18px;border:1px solid #E7E2D8;color:#161A1D;text-decoration:none;border-radius:10px;font-weight:600;">Baixar .ics</a>
       </p>
       <p style="font-size:12px;color:#525B63;">Caso precise cancelar: <a href="${escapeHtml(params.cancelUrl)}" style="color:#0F3D3E;">cancelar agendamento</a>.</p>`
    ),
  });
}

export async function sendBookingStatusUpdateClientEmail(params: {
  to: string;
  clientName: string;
  listingTitle: string;
  serviceName: string;
  startsAtIso: string;
  status: 'confirmed' | 'cancelled';
  ownerNotes?: string | null;
}) {
  const formattedDate = new Date(params.startsAtIso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'full',
    timeStyle: 'short',
  });
  const noteBlock = params.ownerNotes
    ? `<blockquote style="margin:14px 0;padding:10px 14px;border-left:3px solid #C58B3A;background:#FAF8F5;">${escapeHtml(params.ownerNotes)}</blockquote>`
    : '';
  return sendResendEmail({
    to: params.to,
    subject:
      params.status === 'confirmed'
        ? `Horário confirmado: ${params.listingTitle}`
        : `Agendamento cancelado: ${params.listingTitle}`,
    html: wrapEditorialEmail(
      params.status === 'confirmed' ? 'Agendamento confirmado' : 'Agendamento cancelado',
      `<p>Olá, <strong>${escapeHtml(params.clientName)}</strong>.</p>
       <p>O horário de <strong>${escapeHtml(params.serviceName)}</strong> com <strong>${escapeHtml(params.listingTitle)}</strong> em <strong>${escapeHtml(formattedDate)}</strong> foi <strong>${params.status === 'confirmed' ? 'confirmado' : 'cancelado'}</strong>.</p>
       ${noteBlock}`
    ),
  });
}
