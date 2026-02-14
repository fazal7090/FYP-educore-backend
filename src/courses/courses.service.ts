// src/courses/courses.service.ts
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from './dto/create-course.dto';
import slugify from 'slugify';
import { randomUUID } from 'crypto';
import { Prisma, CourseStatus } from '../generated/client.js';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { UpdateCourseDto } from './dto/update-course.dto';
import { Logger } from '@nestjs/common';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  // Create a new course with unique slug generation and collision handling
  async createCourse(dto: CreateCourseDto, teacherId: string) {
    const baseSlug = slugify(dto.title, {
      lower: true,
      strict: true,
      trim: true,
    });

    const createData = (slug: string) => ({
      title: dto.title.trim(),
      slug,
      description: dto.description?.trim() || null,
      thumbnailUrl: dto.thumbnailUrl || null,
      language: dto.language || null,
      level: dto.level || null,
      priceCents: dto.priceCents ?? null,
      status: CourseStatus.DRAFT,
      teacherId,
    });

    try {
      // first attempt
      return await this.prisma.course.create({
        data: createData(baseSlug),
      });
    } catch (err: any) {
      // retry once if slug collision
      if (this.isSlugConflict(err)) {
        const retrySlug = `${baseSlug}-${randomUUID().slice(0, 6)}`;

        try {
          return await this.prisma.course.create({
            data: createData(retrySlug),
          });
        } catch (retryErr: any) {
          if (this.isSlugConflict(retryErr)) {
            throw new ConflictException(
              'Could not generate a unique course slug',
            );
          }
          throw retryErr;
        }
      }

      throw err;
    }
  }

  private isSlugConflict(err: any): boolean {
    return (
      err?.code === 'P2002' &&
      err?.meta?.target?.includes('slug')
    );
  }

    // ---------------------------
  // PATCH /courses/update/:id (TEACHER, owner)
  // ---------------------------
  async updateCourse(courseId: string, dto: UpdateCourseDto, teacherId: string) {
    // 1) fetch minimal for ownership + current slug
    const existing = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, teacherId: true, slug: true, title: true },
    });

    if (!existing) throw new NotFoundException('Course not found');
    if (existing.teacherId !== teacherId) {
            Logger.warn(`User ${teacherId} attempted to update course ${courseId} without ownership`);
      throw new ForbiddenException('You do not own this course');
    }

    // 2) build update data (trim strings, allow nulls)
    const data: Prisma.CourseUpdateInput = {
      ...(dto.title != null ? { title: dto.title.trim() } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description === null ? null : dto.description.trim() }
        : {}),
      ...(dto.thumbnailUrl !== undefined ? { thumbnailUrl: dto.thumbnailUrl } : {}),
      ...(dto.language !== undefined ? { language: dto.language } : {}),
      ...(dto.level !== undefined ? { level: dto.level } : {}),
      ...(dto.priceCents !== undefined ? { priceCents: dto.priceCents } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    };

    // 3) if title changed, optionally regenerate slug
    let newSlug: string | undefined;
    if (dto.title != null) {
      const baseSlug = slugify(dto.title, { lower: true, strict: true, trim: true });
      if (baseSlug && baseSlug !== existing.slug) newSlug = baseSlug;
    }

    try {
      return await this.prisma.course.update({
        where: { id: courseId },
        data: {
          ...data,
          ...(newSlug ? { slug: newSlug } : {}),
        },
      });
    } catch (err: any) {
      // slug collision handling (same as create)
      if (newSlug && this.isSlugConflict(err)) {
        const retrySlug = `${newSlug}-${randomUUID().slice(0, 6)}`;

        try {
          return await this.prisma.course.update({
            where: { id: courseId },
            data: { ...data, slug: retrySlug },
          });
        } catch (retryErr: any) {
          if (this.isSlugConflict(retryErr)) {
            throw new ConflictException('Could not generate a unique course slug');
          }
          throw retryErr;
        }
      }
      throw err;
    }
  }

   // DELETE /courses/delete:id (TEACHER, owner)
  // ---------------------------
  async deleteCourse(courseId: string, teacherId: string) {
    const existing = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, teacherId: true },
    });

    if (!existing) throw new NotFoundException('Course not found');
    if (existing.teacherId !== teacherId) {
      throw new ForbiddenException('You do not own this course');
    }

    await this.prisma.course.delete({ where: { id: courseId } });

    return { message: 'Course deleted' };
  }
 
  // GET /courses/list (PUBLIC, STUDENT) with pagination, filtering, and search
    async listCourses(params: {
    q?: string;
    page: number;
    limit: number;
    language?: string;
    level?: string;
  }) {
    const page = params.page < 1 ? 1 : params.page;
    const limit = params.limit < 1 ? 12 : Math.min(params.limit, 50); // max 50
    const skip = (page - 1) * limit;

    // Build WHERE filter
    const where : any = {
      status: CourseStatus.PUBLISHED, // public/student can see only published
    };

    if (params.language) where.language = params.language;
    if (params.level) where.level = params.level;

    if (params.q && params.q.trim() !== '') {
      const q = params.q.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    // Fetch data + total count
    const [items, total] = await this.prisma.$transaction([
      this.prisma.course.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          thumbnailUrl: true,
          language: true,
          level: true,
          priceCents: true,
          status: true,
          createdAt: true,
          teacher: { select: { id: true, name: true } },
        },
      }),
      this.prisma.course.count({ where }),
    ]);

    return {
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getCourseById(id: string) {
  return this.prisma.course.findUnique({
    where: { id },
    // include related data when you add relations later:
    // include: { teacher: true, lessons: true }
  });
}

  async getCoursesByTeacherId(teacherId: string) {
    return this.prisma.course.findMany({
      where: { teacherId },
      orderBy: { createdAt: 'desc' },
    });
  }

}

