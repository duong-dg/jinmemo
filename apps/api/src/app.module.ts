import {HomeLayoutModule} from './content/home-layout.module';
import {EngagementModule} from './engagement/engagement.module';
import {StaysModule} from './stays/stays.module';
import {FeaturesModule} from './content/features.module';
import {RefundsModule} from './payments/refunds.module';
import {GiftsModule} from './gifts/gifts.module';
import{NotificationsModule}from'./admin/notifications.module';
import{AreaSourceModule}from'./transport/area-source.module';
import{RidesModule}from'./transport/rides.module';
import{TransportPlanningModule}from'./transport/planning.module';
import{ManualMethodsModule}from'./payments/manual-methods';
import{TransportModule}from'./transport/transport.module';
import {BackupsModule} from './admin/backups.module';
import{OverviewModule}from'./admin/overview.module';
import{ContactRequestsModule}from'./content/contact-requests.module';
import{PagesModule}from'./content/pages.module';
import{WeatherModule}from'./weather/weather.module';
import{SiteSeoModule}from'./content/site-seo.module';
import{CartsModule}from'./orders/carts.module';
import{TicketFilesModule}from'./orders/ticket-files.module';
import{PaymentsModule}from'./payments/payments.module';
import{VouchersModule}from'./vouchers/vouchers.module';
import{SuppliersModule}from'./suppliers/suppliers.module';
import{PosModule}from'./pos/pos.module';
import{OperationsModule}from'./operations/operations.module';
import{TranslationsModule}from'./content/translations.module';
import { Controller, Get, Module,RequestMethod,type MiddlewareConsumer,type NestModule } from '@nestjs/common';
import {PrivateResponseMiddleware} from './http/private-response';
import { CatalogModule } from './catalog/catalog.module';
import { PricingModule } from './pricing/pricing.module';
import { DatabaseModule } from './database/database.module';
import { AdminModule } from './admin/admin.module';
import { OrdersModule } from './orders/orders.module';
import{PostsModule}from'./content/posts.module';
import{PartnersModule}from'./partners/partners.module';

@Controller('health')
class HealthController {
  @Get() health() { return { status: 'ok', service: 'jinmemo-api', mode: process.env.NODE_ENV==='production'?'production':'development', brand:'JinMemo', version: '1.0.0' }; }
}

@Module({ imports: [HomeLayoutModule,EngagementModule,StaysModule,FeaturesModule,RefundsModule,GiftsModule,NotificationsModule,AreaSourceModule,RidesModule,TransportPlanningModule,ManualMethodsModule,TransportModule,BackupsModule,OverviewModule,ContactRequestsModule,PagesModule,WeatherModule,SiteSeoModule,CartsModule,TicketFilesModule,PaymentsModule,VouchersModule,SuppliersModule,DatabaseModule, CatalogModule, PricingModule, AdminModule, OrdersModule,PostsModule,PartnersModule,TranslationsModule,OperationsModule,PosModule], controllers: [HealthController] })
export class AppModule implements NestModule{
 configure(consumer:MiddlewareConsumer){consumer.apply(PrivateResponseMiddleware).forRoutes({path:'{*path}',method:RequestMethod.ALL});}
}
