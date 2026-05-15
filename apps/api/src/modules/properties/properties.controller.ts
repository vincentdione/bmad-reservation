import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { PropertiesService } from './properties.service';
import { createPropertySchema, CreatePropertyDto } from './dto/create-property.dto';
import { updatePropertySchema, UpdatePropertyDto } from './dto/update-property.dto';
import { searchPropertySchema, SearchPropertyDto } from './dto/search-property.dto';
import { ZodValidationPipe } from '../../core/pipes/zod-validation.pipe';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Public } from '../../core/decorators/public.decorator';

@Controller({ path: 'properties', version: '1' })
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Post()
  async create(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createPropertySchema)) dto: CreatePropertyDto,
  ) {
    return this.propertiesService.create(userId, dto);
  }

  @Public()
  @Get('search')
  async search(@Query(new ZodValidationPipe(searchPropertySchema)) dto: SearchPropertyDto) {
    return this.propertiesService.search(dto);
  }

  @Public()
  @Get('slug/:slug')
  async findBySlug(@Param('slug') slug: string) {
    return this.propertiesService.findBySlug(slug);
  }

  @Public()
  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.propertiesService.findById(id);
  }

  @Get()
  async myProperties(@CurrentUser('sub') userId: string) {
    return this.propertiesService.findByOwner(userId);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(updatePropertySchema)) dto: UpdatePropertyDto,
  ) {
    return this.propertiesService.update(id, userId, dto);
  }

  @Post(':id/publish')
  async publish(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.propertiesService.publish(id, userId);
  }

  @Post(':id/unpublish')
  async unpublish(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.propertiesService.unpublish(id, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.propertiesService.softDelete(id, userId);
  }

  @Get(':id/availability')
  async getAvailability(
    @Param('id') id: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.propertiesService.getAvailability(id, startDate, endDate);
  }

  @Patch(':id/availability')
  async updateAvailability(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body() dates: { date: string; isAvailable: boolean; price?: number }[],
  ) {
    return this.propertiesService.updateAvailability(id, userId, dates);
  }
}
