import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export default registerAs('database', (): TypeOrmModuleOptions => ({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'online_courses',

  // Tự load tất cả entity từ module
  autoLoadEntities: true,

  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV !== 'production',

  // Nếu bạn không dùng migration thì tắt migrations cho nhẹ
  migrations: [],
  migrationsRun: false,

  charset: 'utf8mb4',
}));
