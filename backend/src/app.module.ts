import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ItemsModule } from './items/items.module';
import { postgresConfig } from './database/postgres.config';

@Module({
  imports: [
    TypeOrmModule.forRoot(postgresConfig),
    ItemsModule,
  ],
})
export class AppModule {}
