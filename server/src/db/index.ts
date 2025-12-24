import { Invoice, PaymentHistory, Reservation, ReservationSession } from '../types/Reservation';
import Pool from 'pg-pool';
import { PoolClient } from 'pg';
import config from '../config'
import log from '../tools/Logger';
import * as database from './database'
import { GenericDbModel } from './GenericDbModel';
import { User } from '../types/User';
import { Card } from '../types/Card';
import { Policy, PricingModel } from '../types/PricingModel';
import { Resource, ResourceType } from '../types/Resource';
import { ScheduleAvailability } from '../types/ScheduleAvailability';
import { Notification } from '../types/Notification';
import { Gate } from '../types/Gate';

const params = new URL(config.db.url);

const dbConfig = {
    user: params.username,
    password: params.password,
    host: params.hostname,
    port: parseInt(params.port),
    database: params.pathname.split('/')[1],
    max: 10,
    idleTimeoutMillis: 10000, // close idle clients after 10 second
    connectionTimeoutMillis: 5000, // return an error after 5 second if connection could not be established
    maxUses: 7500, // close (and replace) a connection after it has been used 7500 times (see below for discussion)
};

const pool = new Pool(dbConfig);

const getConnection = async (): Promise<PoolClient> => {
    return await pool.connect();
};

export default {
    dropTestDataBase: async () => { await database.dropTestDataBase(); },
    init: () => database.validateDatabase(),
    reloadConfigs: () => database.reloadConfigs(),
    getConnection: getConnection,
    reservations: new GenericDbModel<Reservation>('reservation'),
    reservationPaymentHistory: new GenericDbModel<PaymentHistory>('reservation_payment_history'),
    reservationSessions: new GenericDbModel<ReservationSession>('reservation_session'),
    users: new GenericDbModel<User>('user'),
    cards: new GenericDbModel<Card>('card'),
    invoices: new GenericDbModel<Invoice>('invoice'),
    pricingModels: new GenericDbModel<PricingModel>('pricing_model'),
    resources: new GenericDbModel<Resource>('resource'),
    resourceTypes: new GenericDbModel<ResourceType>('resource_type'),
    scheduleAvailabilities: new GenericDbModel<ScheduleAvailability>('schedule_availability'),
    gates: new GenericDbModel<Gate>('gate'),
    notifications: new GenericDbModel<Notification>('notification'),
    policies: new GenericDbModel<Policy>('policy'),
    sytemConfigurations: new GenericDbModel<any>('system_configuration'), // 'any' because configuration can have different structures
    pool: pool,
}