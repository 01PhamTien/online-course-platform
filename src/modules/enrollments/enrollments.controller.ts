import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Request } from '@nestjs/common';
import { EnrollmentsService } from './enrollments.service';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';
import { UpdateEnrollmentDto } from './dto/update-enrollment.dto';
import { EnrollmentProgressDto } from './dto/enrollment-progress.dto';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('enrollments')
@Controller('enrollments')
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enroll in a course' })
  async enroll(
    @Body() createEnrollmentDto: CreateEnrollmentDto,
    @Request() req,
  ) {
    return await this.enrollmentsService.enroll(createEnrollmentDto, req.user);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all enrollments (filtered by user)' })
  async findAll(
    @Request() req,
    @Query('status') status?: string,
    @Query('courseId') courseId?: string,
  ) {
    return await this.enrollmentsService.findAll(req.user, { status, courseId: courseId ? parseInt(courseId) : undefined });
  }

  @Get('my-courses')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my active enrollments' })
  async getMyEnrollments(@Request() req) {
    return await this.enrollmentsService.getMyEnrollments(req.user);
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get enrollment statistics' })
  async getStats(@Request() req) {
    return await this.enrollmentsService.getEnrollmentStats(req.user.id);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get enrollment by ID' })
  async findOne(@Param('id') id: string, @Request() req) {
    return await this.enrollmentsService.findOne(+id, req.user);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update enrollment' })
  async update(
    @Param('id') id: string,
    @Body() updateEnrollmentDto: UpdateEnrollmentDto,
    @Request() req,
  ) {
    return await this.enrollmentsService.update(+id, updateEnrollmentDto, req.user);
  }

  @Patch(':id/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update enrollment progress' })
  async updateProgress(
    @Param('id') id: string,
    @Body() progressDto: EnrollmentProgressDto,
    @Request() req,
  ) {
    return await this.enrollmentsService.updateProgress(+id, progressDto, req.user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel enrollment' })
  async cancel(@Param('id') id: string, @Request() req) {
    return await this.enrollmentsService.cancel(+id, req.user);
  }

  @Get('course/:courseId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get enrollments for a course (instructor/admin only)' })
  async getCourseEnrollments(
    @Param('courseId') courseId: string,
    @Request() req,
  ) {
    return await this.enrollmentsService.getCourseEnrollments(+courseId, req.user);
  }
}