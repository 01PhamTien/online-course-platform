import { Controller, Get } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Controller()
export class AppController {
  constructor(
    @InjectDataSource() private dataSource: DataSource,
  ) {}

  @Get()
  getHello() {
    return {
      message: 'Welcome to Online Course Platform API',
      version: '1.0.0',
      status: 'running',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('health')
  async healthCheck() {
    try {
      await this.dataSource.query('SELECT 1');

      return {
        status: 'healthy',
        database: 'connected',
        timestamp: new Date().toISOString(),
        endpoints: {
          docs: '/api/docs',
          health: '/health',
          api: '/api/v1',
        },
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        database: 'disconnected',
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  @Get('db-info')
  async getDatabaseInfo() {
    try {
      const [dbInfo] = await this.dataSource.query('SELECT DATABASE() as db');
      const [version] = await this.dataSource.query('SELECT VERSION() as version');
      const tables = await this.dataSource.query('SHOW TABLES');

      return {
        success: true,
        database: {
          name: dbInfo.db,
          version: version.version,
          tableCount: tables.length,
          tables: tables.map((t: any) => Object.values(t)[0]),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}
