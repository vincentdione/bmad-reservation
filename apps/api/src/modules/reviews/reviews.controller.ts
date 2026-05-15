import { Controller, Get, Post, Param, Body, Query } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { createReviewSchema, CreateReviewDto } from './dto/create-review.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Public } from '../../core/decorators/public.decorator';

@Controller({ path: 'reviews', version: '1' })
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  async create(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createReviewSchema)) dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(userId, dto);
  }

  @Post(':id/reply')
  async reply(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body('reply') reply: string,
  ) {
    return this.reviewsService.reply(id, userId, reply);
  }

  @Public()
  @Get('property/:propertyId')
  async findByProperty(
    @Param('propertyId') propertyId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reviewsService.findByProperty(propertyId, cursor, limit ? Number(limit) : undefined);
  }

  @Public()
  @Get('user/:userId')
  async findByUser(@Param('userId') userId: string) {
    return this.reviewsService.findByUser(userId);
  }
}
