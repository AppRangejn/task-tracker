import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { MailMessage } from './mail.types';

interface SmtpConfig {
  host: string;
  port: number;
  user?: string;
  pass?: string;
  secure: boolean;
}


@Injectable()
export class MailSender {
  private readonly logger = new Logger(MailSender.name);
  private readonly transport: Transporter | null;
  private readonly from: string;

  constructor(configService: ConfigService) {
    const smtp = configService.get<SmtpConfig | null>('mail.smtp') ?? null;
    this.from = configService.getOrThrow<string>('mail.from');
    this.transport = smtp
      ? createTransport({
          host: smtp.host,
          port: smtp.port,
          secure: smtp.secure,
          auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
        })
      : null;
  }

  async send(message: MailMessage): Promise<void> {
    if (!this.transport) {
      this.logger.log(
        `SMTP is not configured, email not sent: "${message.subject}" to ${message.to}\n${message.text}`,
      );
      return;
    }
    await this.transport.sendMail({ from: this.from, ...message });
    this.logger.log(`Email sent: "${message.subject}" to ${message.to}`);
  }
}
