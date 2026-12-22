import { Module } from '@nestjs/common';
import { WalletResolver } from './wallet.resolver.js';
import { LedgerService } from './ledger.service.js';
import { UserService } from './user.service.js';

@Module({
  providers: [WalletResolver, UserService, LedgerService],
})
export class WalletModule {}
