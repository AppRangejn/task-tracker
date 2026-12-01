import { Prisma } from '../../generated/prisma/client';

export const userSummarySelect = {
  id: true,
  email: true,
  name: true,
} satisfies Prisma.UserSelect;
