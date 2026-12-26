import { ApiProperty } from '@nestjs/swagger';

export class CreditAccountBalanceHttpDto {
  @ApiProperty({ example: 0 })
  balanceCredits!: number;
}
