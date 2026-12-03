import type { MailMessage } from '../../../infrastructure/mail/mail.types';

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ] ?? char,
  );

export function invitationEmail(params: {
  to: string;
  workspaceName: string;
  inviterName: string;
  link: string;
  expiresAt: Date;
}): MailMessage {
  const { to, workspaceName, inviterName, link, expiresAt } = params;
  const until = expiresAt.toISOString().slice(0, 10);
  const subject = `${inviterName} запрошує вас у «${workspaceName}» — Task Tracker`;
  const text = [
    `${inviterName} запрошує вас приєднатися до робочого простору «${workspaceName}» у Task Tracker.`,
    '',
    `Прийняти запрошення: ${link}`,
    '',
    `Посилання дійсне до ${until}. Якщо у вас ще немає акаунта, зареєструйтеся за цим посиланням.`,
    'Якщо ви не чекали цього листа, просто проігноруйте його.',
  ].join('\n');
  const html = `<p>${escapeHtml(inviterName)} запрошує вас приєднатися до робочого простору «<b>${escapeHtml(workspaceName)}</b>» у Task Tracker.</p>
<p><a href="${escapeHtml(link)}">Прийняти запрошення</a></p>
<p>Посилання дійсне до ${until}. Якщо у вас ще немає акаунта, зареєструйтеся за цим посиланням.</p>
<p style="color:#666">Якщо ви не чекали цього листа, просто проігноруйте його.</p>`;
  return { to, subject, text, html };
}
