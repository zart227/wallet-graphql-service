import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { GraphQLFloat } from 'graphql';
import { LedgerService } from './ledger.service.js';
import { TransactionModel, UserModel } from './graphql/types.js';
import { UserService } from './user.service.js';
import './graphql/enums.js';

@Resolver()
export class WalletResolver {
  constructor(
    private readonly userService: UserService,
    private readonly ledgerService: LedgerService,
  ) {}

  @Query(() => String)
  ping(): string {
    return 'pong';
  }

  @Query(() => UserModel)
  user(@Args('name') name: string): Promise<UserModel> {
    return this.userService.getUser(name);
  }

  @Mutation(() => TransactionModel)
  deposit(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => GraphQLFloat }) amount: number,
  ): Promise<TransactionModel> {
    return this.ledgerService.deposit(accountId, amount);
  }

  @Mutation(() => TransactionModel)
  withdraw(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => GraphQLFloat }) amount: number,
  ): Promise<TransactionModel> {
    return this.ledgerService.withdraw(accountId, amount);
  }

  @Mutation(() => TransactionModel)
  transfer(
    @Args('fromAccountId', { type: () => Int }) fromAccountId: number,
    @Args('toAccountId', { type: () => Int }) toAccountId: number,
    @Args('amount', { type: () => GraphQLFloat }) amount: number,
  ): Promise<TransactionModel> {
    return this.ledgerService.transfer(fromAccountId, toAccountId, amount);
  }
}
