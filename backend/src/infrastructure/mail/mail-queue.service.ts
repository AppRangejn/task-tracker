import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job, Queue, Worker, type ConnectionOptions } from 'bullmq';
import { MAIL_JOB_OPTIONS } from '../../common/constants';
import { MailSender } from './mail.sender';
import { MAIL_QUEUE, type MailMessage } from './mail.types';


@Injectable()
export class MailQueueService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(MailQueueService.name);
  private readonly connection: ConnectionOptions;
  private queue?: Queue<MailMessage>;
  private worker?: Worker<MailMessage>;

  constructor(
    configService: ConfigService,
    private readonly sender: MailSender,
  ) {
    this.connection = {
      host: configService.getOrThrow<string>('redis.host'),
      port: configService.getOrThrow<number>('redis.port'),
      maxRetriesPerRequest: null,
    };
  }

  onModuleInit() {
    this.queue = new Queue<MailMessage>(MAIL_QUEUE, {
      connection: this.connection,
      defaultJobOptions: MAIL_JOB_OPTIONS,
    });
    this.worker = new Worker<MailMessage>(
      MAIL_QUEUE,
      (job: Job<MailMessage>) => this.sender.send(job.data),
      { connection: this.connection },
    );
    this.worker.on('failed', (job, error) => {
      this.logger.warn(
        `Email to ${job?.data.to} failed (attempt ${job?.attemptsMade}): ${error.message}`,
      );
    });
  }

  async enqueue(message: MailMessage): Promise<void> {
    if (!this.queue) throw new Error('Mail queue is not initialised');
    await this.queue.add('send', message);
  }

  async onApplicationShutdown() {
    await this.worker?.close();
    await this.queue?.close();
  }
}
