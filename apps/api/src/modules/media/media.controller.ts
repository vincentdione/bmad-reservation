import {
  Controller, Post, Delete, Patch, Param, Body, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MediaService } from './media.service';
import { CurrentUser } from '../../core/decorators/current-user.decorator';

@Controller({ path: 'media', version: '1' })
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload/:propertyId')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  async upload(
    @Param('propertyId') propertyId: string,
    @CurrentUser('sub') userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.mediaService.upload(propertyId, userId, file);
  }

  @Delete(':id')
  async delete(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.mediaService.delete(id, userId);
  }

  @Patch('reorder/:propertyId')
  async reorder(
    @Param('propertyId') propertyId: string,
    @CurrentUser('sub') userId: string,
    @Body('mediaIds') mediaIds: string[],
  ) {
    return this.mediaService.reorder(propertyId, userId, mediaIds);
  }

  @Post('presigned/:propertyId')
  async presignedUpload(
    @Param('propertyId') propertyId: string,
    @CurrentUser('sub') userId: string,
    @Body() body: { filename: string; contentType: string },
  ) {
    return this.mediaService.generatePresignedUpload(propertyId, userId, body.filename, body.contentType);
  }
}
