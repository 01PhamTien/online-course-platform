import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LessonsService } from './lessons.service';
import { LessonsController } from './lessons.controller';
import { SectionsService } from './sections.service';
import { SectionsController } from './sections.controller';
import { Lesson } from './entities/lesson.entity';
import { Section } from './entities/section.entity';
import { Content } from './entities/content.entity';
import { Course } from '../courses/entities/course.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Lesson, Section, Content, Course])],
  controllers: [LessonsController, SectionsController],
  providers: [LessonsService, SectionsService],
  exports: [LessonsService, SectionsService],
})
export class LessonsModule {}