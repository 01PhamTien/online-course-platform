import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Request } from '@nestjs/common';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { FilterCourseDto } from './dto/filter-course.dto';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('courses')
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new course (instructor/admin only)' })
  async create(
    @Body() createCourseDto: CreateCourseDto,
    @Request() req,
  ) {
    return await this.coursesService.create(createCourseDto, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all courses with filtering' })
  @ApiQuery({ type: FilterCourseDto })
  async findAll(@Query() filterDto: FilterCourseDto) {
    return await this.coursesService.findAll(filterDto);
  }

  @Get('instructor/:instructorId')
  @ApiOperation({ summary: 'Get courses by instructor' })
  async findByInstructor(@Param('instructorId') instructorId: string) {
    return await this.coursesService.findInstructorCourses(+instructorId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get course by ID' })
  async findOne(@Param('id') id: string) {
    return await this.coursesService.findOne(+id);
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Get course by slug' })
  async findOneBySlug(@Param('slug') slug: string) {
    return await this.coursesService.findOneBySlug(slug);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update course (instructor/admin only)' })
  async update(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
    @Request() req,
  ) {
    return await this.coursesService.update(+id, updateCourseDto, req.user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete course (instructor/admin only)' })
  async remove(
    @Param('id') id: string,
    @Request() req,
  ) {
    return await this.coursesService.remove(+id, req.user);
  }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish a course (instructor/admin only)' })
  async publishCourse(
    @Param('id') id: string,
    @Request() req,
  ) {
    return await this.coursesService.publishCourse(+id, req.user);
  }
}