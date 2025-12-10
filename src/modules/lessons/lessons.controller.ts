import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  UseGuards, 
  Request,
  Query,
  ParseIntPipe
} from '@nestjs/common';
import { LessonsService } from './lessons.service';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { UpdateLessonDto } from './dto/update-lesson.dto';
import { CreateContentDto } from './dto/create-content.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'; // Sửa đường dẫn
import { RolesGuard } from '../../common/guards/roles.guard'; // Sửa đường dẫn
import { Roles } from '../../common/decorators/roles.decorator'; // Sửa đường dẫn
import { UserRole } from '../users/enums/user-role.enum';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';

@ApiTags('lessons')
@ApiBearerAuth()
@Controller('lessons')
@UseGuards(JwtAuthGuard, RolesGuard)
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Post()
  @Roles(UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Create a new lesson (Instructor only)' })
  create(@Body() createLessonDto: CreateLessonDto, @Request() req) {
    return this.lessonsService.create(createLessonDto, req.user.id);
  }

  @Get('section/:sectionId')
  @ApiOperation({ summary: 'Get all lessons for a section' })
  @ApiQuery({ name: 'role', required: false, enum: UserRole })
  async findAllBySection(
    @Param('sectionId', ParseIntPipe) sectionId: number,
    @Request() req,
    @Query('role') role?: UserRole
  ) {
    return this.lessonsService.findAllBySection(sectionId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a lesson by ID' })
  findOne(
    @Param('id', ParseIntPipe) id: number, 
    @Request() req
  ) {
    return this.lessonsService.findOne(id, req.user.id, req.user.role);
  }

  @Patch(':id')
  @Roles(UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Update a lesson (Instructor only)' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateLessonDto: UpdateLessonDto,
    @Request() req
  ) {
    return this.lessonsService.update(id, updateLessonDto, req.user.id);
  }

  @Delete(':id')
  @Roles(UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Delete a lesson (Instructor only)' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req
  ) {
    return this.lessonsService.remove(id, req.user.id);
  }

  @Post('content')
  @Roles(UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Add content to a lesson (Instructor only)' })
  addContent(
    @Body() createContentDto: CreateContentDto, 
    @Request() req
  ) {
    return this.lessonsService.addContent(createContentDto, req.user.id);
  }

  @Get(':id/contents')
  @ApiOperation({ summary: 'Get all contents of a lesson' })
  getContents(@Param('id', ParseIntPipe) lessonId: number) {
    return this.lessonsService.getContents(lessonId);
  }
}