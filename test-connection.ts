// test-connection.ts - FIXED TypeScript version
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '.env') });

// Type-safe interface
interface MySQLConnectionOptions {
  type: 'mysql';
  host: string;
  port: number;
  username: string;
  password: string;
  database?: string;
}

async function testConnection() {
  console.log('🔍 Testing MySQL Connection with XAMPP...');
  console.log('===========================================\n');
  
  // Get configuration
  const config: MySQLConnectionOptions = {
    type: 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    username: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'online_courses',
  };
  
  console.log('📊 CONFIGURATION:');
  console.log(`   Host: ${config.host}`);
  console.log(`   Port: ${config.port}`);
  console.log(`   Username: ${config.username}`);
  console.log(`   Database: ${config.database}`);
  console.log('\n===========================================\n');
  
  try {
    console.log('🔄 Step 1: Testing MySQL server connection...');
    
    // Test connection to MySQL server (without database)
    const serverConfig: MySQLConnectionOptions = {
      ...config,
      database: undefined, // Không dùng database ban đầu
    };
    
    const serverDataSource = new DataSource(serverConfig as any);
    await serverDataSource.initialize();
    
    console.log('✅ MySQL server connection successful!');
    
    // Get MySQL version
    const versionResult = await serverDataSource.query('SELECT VERSION() as version');
    console.log(`🔧 MySQL Version: ${versionResult[0].version}\n`);
    
    // Check if database exists
    console.log(`🔍 Step 2: Checking database '${config.database}'...`);
    
    const dbCheck = await serverDataSource.query(
      `SELECT SCHEMA_NAME 
       FROM INFORMATION_SCHEMA.SCHEMATA 
       WHERE SCHEMA_NAME = ?`,
      [config.database]
    );
    
    if (dbCheck.length === 0) {
      console.log(`📦 Database '${config.database}' not found. Creating...`);
      
      await serverDataSource.query(
        `CREATE DATABASE ${config.database} 
         CHARACTER SET utf8mb4 
         COLLATE utf8mb4_unicode_ci`
      );
      
      console.log(`✅ Database '${config.database}' created successfully!\n`);
    } else {
      console.log(`✅ Database '${config.database}' already exists.\n`);
    }
    
    // Close server connection
    await serverDataSource.destroy();
    
    console.log(`🔄 Step 3: Connecting to database '${config.database}'...`);
    
    // Now connect with database
    const appDataSource = new DataSource({
      ...config,
      database: config.database,
    } as any);
    
    await appDataSource.initialize();
    
    // Verify database connection
    const dbResult = await appDataSource.query('SELECT DATABASE() as db');
    console.log(`✅ Connected to database: ${dbResult[0].db}`);
    
    // Check tables
    const tables = await appDataSource.query(
      `SELECT TABLE_NAME 
       FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = ?`,
      [config.database]
    );
    
    console.log(`📋 Total tables: ${tables.length}`);
    
    if (tables.length > 0) {
      console.log('📋 Tables:', tables.map((t: any) => t.TABLE_NAME).join(', '));
    }
    
    // Clean up
    await appDataSource.destroy();
    
    console.log('\n===========================================');
    console.log('🎉 SUCCESS! Database is ready for NestJS.');
    console.log('===========================================');
    console.log('\n🚀 Next steps:');
    console.log('1. Run: npm run start:dev');
    console.log('2. Open: http://localhost:3000');
    console.log('\n✅ Setup completed successfully!');
    
  } catch (error: any) {
    console.error('\n❌ CONNECTION FAILED!');
    console.error('===========================================');
    console.error(`Error Code: ${error.code}`);
    console.error(`Error Message: ${error.message}`);
    console.error('\n🔧 TROUBLESHOOTING GUIDE:');
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n1. XAMPP MySQL is not running.');
      console.log('   → Open XAMPP Control Panel');
      console.log('   → Click START on MySQL row');
      console.log('   → Wait for green button');
      
    } else if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.log('\n1. Wrong username/password.');
      console.log('   → XAMPP default: username=root, password=empty');
      console.log('   → Check your .env file:');
      console.log('     DB_USERNAME=root');
      console.log('     DB_PASSWORD=');
      
    } else if (error.code === 'ER_BAD_DB_ERROR') {
      console.log('\n1. Database does not exist.');
      console.log('   → Please create database manually:');
      console.log('   → Open phpMyAdmin: http://localhost/phpmyadmin');
      console.log('   → Click "New" → Name: online_courses → Create');
      
    } else if (error.code === 'ENOTFOUND') {
      console.log('\n1. Cannot find MySQL host.');
      console.log('   → Check .env: DB_HOST=localhost');
      console.log('   → Make sure XAMPP is installed correctly');
      
    } else {
      console.log('\n1. Unknown error. Please check:');
      console.log('   → XAMPP installation');
      console.log('   → MySQL service status');
      console.log('   → Port 3306 availability');
    }
    
    console.log('\n💡 QUICK FIX:');
    console.log('1. Open XAMPP Control Panel');
    console.log('2. Stop MySQL (if running)');
    console.log('3. Start MySQL again');
    console.log('4. Run this test again');
    
    process.exit(1);
  }
}

// Run the test
testConnection().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});