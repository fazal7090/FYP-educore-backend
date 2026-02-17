import { Controller, Req, UseGuards } from '@nestjs/common';
import { Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from 'src/auth/roles.decorator';
import { CreateSectionDto } from './dto/create-section.dto';
import { SectionsService } from './sections.service';

@Controller('courses')
export class SectionsController {

    constructor(private SectionsService: SectionsService) { }

    @Post(':courseId/sections/create')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('TEACHER')
    createSection(
        @Body() createSectionDto: CreateSectionDto,
        @Param('courseId') courseId: string,
        @Req() req: any,
    ) {
        return this.SectionsService.createSection(
            courseId,
            createSectionDto.title,
            createSectionDto.order,
            req.user.userId,
        );
    }

    @Patch(':sectionId/sections/update')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('TEACHER')
    updateSection(
        @Body() createSectionDto: CreateSectionDto,
        @Param('sectionId') sectionId: string,
        @Req() req: any,
    ) {
        return this.SectionsService.updateSection(
            sectionId,
            createSectionDto,
            req.user.userId,      
        );
    }

    @Delete(':sectionId/sections/delete')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('TEACHER')
    deleteSection(
        @Param('sectionId') sectionId: string,
        @Req() req: any,
    ) {
        return this.SectionsService.deleteSection(sectionId, req.user.userId);
    }
       
    }


