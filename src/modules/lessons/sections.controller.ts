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
  ParseIntPipe
} from '@nestjs/common';
import { SectionsService } from './sections.service';
import { CreateSectionDto } from './dto/create-section.dto';
import { UpdateSectionDto } from './dto/update-section.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'; // Sửa đường dẫn
import { RolesGuard } from '../../common/guards/roles.guard'; // Sửa đường dẫn
import { Roles } from '../../common/decorators/roles.decorator'; // Sửa đường dẫn
import { UserRole } from '../users/enums/user-role.enum';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('sections')
@ApiBearerAuth()
@Controller('sections')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SectionsController {
  constructor(private readonly sectionsService: SectionsService) {}

  @Post()
  @Roles(UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Create a new section (Instructor only)' })
  create(@Body() createSectionDto: CreateSectionDto, @Request() req) {
    return this.sectionsService.create(createSectionDto, req.user.id);
  }

  @Get('course/:courseId')
  @ApiOperation({ summary: 'Get all sections for a course' })
  findAllByCourse(@Param('courseId', ParseIntPipe) courseId: number) {
    return this.sectionsService.findAllByCourse(courseId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a section by ID' })
  findOne(@Param('id', ParseIntPipe) id: number, @Request() req) {
    return this.sectionsService.findOne(id, req.user.id);
  }

  @Patch(':id')
  @Roles(UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Update a section (Instructor only)' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateSectionDto: UpdateSectionDto,
    @Request() req
  ) {
    return this.sectionsService.update(id, updateSectionDto, req.user.id);
  }

  @Delete(':id')
  @Roles(UserRole.INSTRUCTOR)
  @ApiOperation({ summary: 'Delete a section (Instructor only)' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req
  ) {
    return this.sectionsService.remove(id, req.user.id);
  }
}