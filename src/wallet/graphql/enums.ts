import { registerEnumType } from '@nestjs/graphql';
import { TransactionStatus } from '../../generated/prisma/client.js';

registerEnumType(TransactionStatus, {
  name: 'TransactionStatus',
});
