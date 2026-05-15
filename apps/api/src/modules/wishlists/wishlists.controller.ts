import { Controller, Get, Post, Patch, Delete, Param, Body, Query } from '@nestjs/common';
import { WishlistsService } from './wishlists.service';
import { CurrentUser } from '../../core/decorators/current-user.decorator';

@Controller({ path: 'wishlists', version: '1' })
export class WishlistsController {
  constructor(private readonly wishlistsService: WishlistsService) {}

  @Post()
  create(
    @CurrentUser('sub') userId: string,
    @Body('name') name: string,
    @Body('isPublic') isPublic?: boolean,
  ) {
    return this.wishlistsService.create(userId, name, isPublic);
  }

  @Get()
  findAll(@CurrentUser('sub') userId: string) {
    return this.wishlistsService.findByUser(userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.wishlistsService.findById(id, userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body() data: { name?: string; isPublic?: boolean },
  ) {
    return this.wishlistsService.update(id, userId, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.wishlistsService.delete(id, userId);
  }

  @Post(':id/items')
  addItem(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body('propertyId') propertyId: string,
  ) {
    return this.wishlistsService.addItem(id, userId, propertyId);
  }

  @Delete(':id/items/:propertyId')
  removeItem(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Param('propertyId') propertyId: string,
  ) {
    return this.wishlistsService.removeItem(id, userId, propertyId);
  }
}
