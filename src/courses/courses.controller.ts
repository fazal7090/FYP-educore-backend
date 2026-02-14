import { Controller , Post , Body , Req , UseGuards, Patch, Delete , Get , Query , Param , ParseUUIDPipe} from '@nestjs/common';
import { CreateCourseDto } from './dto/create-course.dto';
import { CoursesService } from './courses.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UpdateCourseDto } from './dto/update-course.dto';

@Controller('courses')
export class CoursesController {
    constructor(private readonly CoursesService: CoursesService) {}
   
    @Post('create')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('TEACHER')
    createCourse(
    @Body() dto: CreateCourseDto,
    @Req() req: any,
  ) {
    return this.CoursesService.createCourse(dto, req.user.userId);
  }

   @Patch('update/:courseId')
   @UseGuards(JwtAuthGuard, RolesGuard)
   @Roles('TEACHER')
   updateCourse(
     @Body() dto: UpdateCourseDto,
     @Req() req: any,
   ) {
     const courseId = req.params.courseId;
     return this.CoursesService.updateCourse(courseId, dto, req.user.userId);
   }

   @Delete('delete/:id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('TEACHER')
    deleteCourse(
      @Req() req: any,
    ) {
      const courseId = req.params.id;
      return this.CoursesService.deleteCourse(courseId, req.user.userId);
}

      // GET /courses?q=nest&page=1&limit=12&language=en&level=beginner
  @Get()
  async listCourses(
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('language') language?: string,
    @Query('level') level?: string,
  ) {
    return this.CoursesService.listCourses({
      q,
      page: Number(page || 1),
      limit: Number(limit || 12),
      language,
      level,
    });
  }

   @Get('my-courses')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('TEACHER')
    getMyCourses(@Req() req: any) {
      return this.CoursesService.getCoursesByTeacherId(req.user.userId);
    }

    @Get(':id')
  getOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.CoursesService.getCourseById(id);
  }

    
   
}
