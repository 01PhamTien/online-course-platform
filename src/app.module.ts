import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import databaseConfig from './config/database.config';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module'; // Thêm dòng này
import { CoursesModule } from './modules/courses/courses.module';
import { CategoriesModule } from './modules/categories/categories.module'; // Thêm
import { EnrollmentsModule } from './modules/enrollments/enrollments.module'; // Thêm
import { LessonsModule } from './modules/lessons/lessons.module';
import { PaymentsModule } from './modules/payments/payments.module';




@Module({
  imports: [
    // Configuration module
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig],
    }),
    
    // Database module - FIXED VERSION (giữ nguyên)
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => 
        configService.get('database') as any,
      inject: [ConfigService],
    }),
    
    // Feature modules
    UsersModule,
    AuthModule, // Thêm dòng này
    CoursesModule, 
    CategoriesModule,
    EnrollmentsModule,
    // Mock payments module for testing payment flows
    PaymentsModule,
    LessonsModule,

  ],
  controllers: [AppController],
})
export class AppModule {}