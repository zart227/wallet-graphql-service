import { BadRequestException } from '@nestjs/common';

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function assertPositiveAmount(amount: number): number {
  const rounded = roundMoney(amount);
  if (!Number.isFinite(rounded) || rounded <= 0) {
    throw new BadRequestException('Amount must be greater than zero');
  }
  return rounded;
}
