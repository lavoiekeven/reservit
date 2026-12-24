"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const pg_pool_1 = __importDefault(require("pg-pool"));
const config_1 = __importDefault(require("../config"));
const database = __importStar(require("./database"));
const GenericDbModel_1 = require("./GenericDbModel");
const params = new URL(config_1.default.db.url);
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
const pool = new pg_pool_1.default(dbConfig);
const getConnection = async () => {
    return await pool.connect();
};
exports.default = {
    dropTestDataBase: async () => { await database.dropTestDataBase(); },
    init: () => database.validateDatabase(),
    reloadConfigs: () => database.reloadConfigs(),
    getConnection: getConnection,
    reservations: new GenericDbModel_1.GenericDbModel('reservation'),
    payments: new GenericDbModel_1.GenericDbModel('payment'),
    reservationSessions: new GenericDbModel_1.GenericDbModel('reservation_session'),
    users: new GenericDbModel_1.GenericDbModel('user'),
    cards: new GenericDbModel_1.GenericDbModel('card'),
    invoices: new GenericDbModel_1.GenericDbModel('invoice'),
    pricingModels: new GenericDbModel_1.GenericDbModel('pricing_model'),
    resources: new GenericDbModel_1.GenericDbModel('resource'),
    resourceTypes: new GenericDbModel_1.GenericDbModel('resource_type'),
    scheduleAvailabilities: new GenericDbModel_1.GenericDbModel('schedule_availability'),
    gates: new GenericDbModel_1.GenericDbModel('gate'),
    notifications: new GenericDbModel_1.GenericDbModel('notification'),
    policies: new GenericDbModel_1.GenericDbModel('policy'),
    sytemConfigurations: new GenericDbModel_1.GenericDbModel('system_configuration'), // 'any' because configuration can have different structures
    pool: pool,
};
//# sourceMappingURL=index.js.map