import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CardsService } from './cards.service';
import { IssueCardDto } from './dto/issue-card.dto';

@Controller('cards')
export class CardsController {
  constructor(private readonly cardsService: CardsService) {}

  @Post('issue')
  @HttpCode(HttpStatus.ACCEPTED)
  issue(@Body() dto: IssueCardDto) {
    return this.cardsService.issueCard(dto);
  }
}
