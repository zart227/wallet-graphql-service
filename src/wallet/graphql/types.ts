import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { TransactionStatus } from '../../generated/prisma/client.js';

@ObjectType()
export class MonthlyStat {
  @Field(() => Int)
  year!: number;

  @Field(() => Int)
  month!: number;

  @Field(() => Float)
  income!: number;

  @Field(() => Float)
  expense!: number;
}

@ObjectType()
export class TransactionModel {
  @Field(() => Int)
  id!: number;

  @Field(() => Int, { nullable: true })
  accountFromId!: number | null;

  @Field(() => Int, { nullable: true })
  accountToId!: number | null;

  @Field(() => Float)
  amount!: number;

  @Field(() => TransactionStatus)
  status!: TransactionStatus;

  @Field(() => Int, { nullable: true })
  parentId!: number | null;

  @Field()
  createdAt!: Date;
}

@ObjectType()
export class AccountModel {
  @Field(() => Int)
  id!: number;

  @Field()
  currency!: string;

  @Field(() => Float)
  balance!: number;

  @Field(() => Float)
  available!: number;

  @Field(() => [MonthlyStat])
  monthlyStats!: MonthlyStat[];

  @Field(() => [TransactionModel])
  transactions!: TransactionModel[];
}

@ObjectType()
export class UserModel {
  @Field(() => Int)
  id!: number;

  @Field()
  name!: string;

  @Field(() => [AccountModel])
  accounts!: AccountModel[];
}
