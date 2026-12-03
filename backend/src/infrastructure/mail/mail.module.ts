import { Global, Module } from '@nestjs/common';
import { MailQueueService } from './mail-queue.service';
import { MailSender } from './mail.sender';

@Global()
@Module({
  providers: [MailSender, MailQueueService],
  exports: [MailQueueService],
})
export class MailModule {}
