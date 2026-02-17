import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma, CourseStatus } from '../generated/client.js';
import { ForbiddenException, ConflictException,BadRequestException,NotFoundException,Logger } from '@nestjs/common';


@Injectable()
export class SectionsService {
    constructor(private prisma: PrismaService) { }

    async createSection(courseId: string, title: string, order: number | null, teacherId: string) {
        const course = await this.prisma.course.findFirst({
            where: {
                id: courseId,
                teacherId: teacherId,
            },
            select: { id: true },
        });

        if (!course) {
            throw new ForbiddenException('You cannot add sections to this course.');
        }

        // 2) decide order
        let finalOrder = order;

        // If you prefer auto-ordering when order isn't provided:
        if (finalOrder == null) {
            const last = await this.prisma.section.findFirst({
                where: { courseId },
                orderBy: { order: 'desc' },
                select: { order: true },
            });
            finalOrder = (last?.order ?? 0) + 1;
        }

        // 3) create section
        try {
            return await this.prisma.section.create({
                data: {
                    title: title.trim(),
                    order: finalOrder,
                    courseId, // simpler than connect
                },
            });
        } catch (err: any) {
            // handles @@unique([courseId, order]) collisions
            if (err?.code === 'P2002') {
                throw new ConflictException('Section order already exists in this course.');
            }
            throw err;
        }

    }

    async getSectionsByCourse(courseId: string) {
        return this.prisma.section.findMany({
            where: { courseId },
            orderBy: { order: 'asc' },
            select: {
                id: true,
                title: true,
                order: true,
                courseId: true,
                createdAt: true,
                updatedAt: true,
                // include lectures count if you want:
                // _count: { select: { lectures: true } },
            },
        });
    }

    async updateSection(
        sectionId: string,
        dto: { title?: string; order?: number }, // replace with UpdateSectionDto
        teacherId: string,
    ) {
   
         Logger.log("Route hit");

        // 1) load section + course ownership in one query
        const section = await this.prisma.section.findUnique({
            where: { id: sectionId },
            select: {
                id: true,
                courseId: true,
                course: { select: { teacherId: true } },
            },
        });

        if (!section) {
            throw new NotFoundException('Section not found.');
        }

        if (section.course.teacherId !== teacherId) {
            throw new ForbiddenException('You cannot update this section.');
        }

        // 2) build update data
        const data: Prisma.SectionUpdateInput = {
            ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
            ...(dto.order !== undefined ? { order: dto.order } : {}),
        };

        // optional: prevent empty updates
        if (Object.keys(data).length === 0) {
            throw new BadRequestException('No fields to update.');
        }

        // 3) update (handle unique courseId+order conflict)
        try {
            return await this.prisma.section.update({
                where: { id: sectionId },
                data,
                select: {
                    id: true,
                    title: true,
                    order: true,
                    courseId: true,
                    updatedAt: true,
                },
            });
        } catch (err: any) {
            if (err?.code === 'P2002') {
                throw new ConflictException('Section order already exists in this course.');
            }
            throw err;
        }
    }

    async deleteSection(sectionId: string, teacherId: string) {
  // 1) load section + course ownership
  const section = await this.prisma.section.findUnique({
    where: { id: sectionId },
    select: {
      id: true,
      course: { select: { teacherId: true } },
    },
  });

  if (!section) {
    throw new NotFoundException('Section not found.');
  }

  if (section.course.teacherId !== teacherId) {
    throw new ForbiddenException('You cannot delete this section.');
  }

  // 2) delete
  return this.prisma.section.delete({
    where: { id: sectionId },
    select: { id: true },
  });
}


}