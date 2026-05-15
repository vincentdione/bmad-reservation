import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../core/database/prisma.service';
import { ConfigService } from '../../core/config/config.service';
import { PutObjectCommand, DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.bucket = config.get<string>('S3_BUCKET');
    this.s3 = new S3Client({
      endpoint: config.get<string>('S3_ENDPOINT'),
      region: config.get<string>('S3_REGION'),
      credentials: {
        accessKeyId: config.get<string>('S3_ACCESS_KEY') || 'minioadmin',
        secretAccessKey: config.get<string>('S3_SECRET_KEY') || 'minioadmin123',
      },
      forcePathStyle: true,
    });
  }

  async upload(
    propertyId: string,
    userId: string,
    file: Express.Multer.File,
  ) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { ownerId: true },
    });
    if (!property || property.ownerId !== userId) {
      throw new NotFoundException('Propriété introuvable');
    }

    const key = `properties/${propertyId}/${uuidv4()}-${file.originalname.replace(/[^a-zA-Z0-9.]/g, '_')}`;

    await this.s3.send(new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: 'public-read',
    }));

    const media = await this.prisma.propertyMedia.create({
      data: {
        propertyId,
        url: `${this.config.get<string>('S3_ENDPOINT')}/${this.bucket}/${key}`,
        mimeType: file.mimetype,
        size: file.size,
        width: 0,
        height: 0,
        sortOrder: await this.getNextSortOrder(propertyId),
      },
    });

    // Set first image as cover
    if (media.sortOrder === 0) {
      await this.prisma.propertyMedia.update({
        where: { id: media.id },
        data: { isCover: true },
      });
    }

    this.logger.log(`Image uploadée: ${key}`);
    return media;
  }

  async delete(mediaId: string, userId: string) {
    const media = await this.prisma.propertyMedia.findUnique({
      where: { id: mediaId },
      include: { property: { select: { ownerId: true } } },
    });
    if (!media) throw new NotFoundException('Média introuvable');
    if (media.property.ownerId !== userId) {
      throw new BadRequestException('Non autorisé');
    }

    const key = media.url.split(`/${this.bucket}/`)[1];
    if (key) {
      await this.s3.send(new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }));
    }

    await this.prisma.propertyMedia.delete({ where: { id: mediaId } });
  }

  async reorder(propertyId: string, userId: string, mediaIds: string[]) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      select: { ownerId: true },
    });
    if (!property || property.ownerId !== userId) {
      throw new NotFoundException('Propriété introuvable');
    }

    const updates = mediaIds.map((id, index) =>
      this.prisma.propertyMedia.update({
        where: { id },
        data: { sortOrder: index, isCover: index === 0 },
      }),
    );

    return this.prisma.$transaction(updates);
  }

  async generatePresignedUpload(propertyId: string, userId: string, filename: string, contentType: string) {
    const key = `properties/${propertyId}/${uuidv4()}-${filename}`;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
    });

    const url = await getSignedUrl(this.s3, command, { expiresIn: 3600 });

    return { url, key };
  }

  private async getNextSortOrder(propertyId: string): Promise<number> {
    const last = await this.prisma.propertyMedia.findFirst({
      where: { propertyId },
      orderBy: { sortOrder: 'desc' },
    });
    return last ? last.sortOrder + 1 : 0;
  }
}
