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
exports.dropTestDataBase = exports.validateDatabase = exports.reloadConfigs = void 0;
const _1 = __importDefault(require("."));
const Logger_1 = __importDefault(require("../tools/Logger"));
const PasswordTool_1 = require("../tools/PasswordTool");
const config_1 = __importStar(require("../config"));
const reloadConfigs = async () => {
    let client = null;
    try {
        client = await _1.default.getConnection();
        var conf = await _1.default.sytemConfigurations.findOne({}, client);
        if (conf && conf.value)
            (0, config_1.updateDbConfigs)(conf.value);
    }
    catch (err) {
        console.error("Error loading configurations:", err);
        throw err;
    }
    finally {
        if (client)
            client.release();
    }
};
exports.reloadConfigs = reloadConfigs;
const addColumnIfNotExists = async (client, tableName, columnName, columnDefinition) => {
    const schemaName = config_1.default.db.schemaName;
    await client.query(`ALTER TABLE ${schemaName}.${tableName} ADD COLUMN IF NOT EXISTS ${columnName} ${columnDefinition}`);
};
const renameColumnIfExists = async (client, tableName, oldColumnName, newColumnName) => {
    const schemaName = config_1.default.db.schemaName;
    try {
        let sql = `ALTER TABLE ${schemaName}.${tableName} RENAME COLUMN ${oldColumnName} TO ${newColumnName}`;
        await client.query(sql);
    }
    catch (err) {
        // Column does not exist
    }
};
const dropColumn = async (client, tableName, columnName) => {
    const schemaName = config_1.default.db.schemaName;
    await client.query(`ALTER TABLE ${schemaName}.${tableName} DROP COLUMN IF EXISTS ${columnName}`);
};
///////////////////////////////////////////////////////////////////////////////
///
const validateDatabase = async () => {
    let client = null;
    const schemaName = config_1.default.db.schemaName;
    try {
        //TEST await pg.getPool().query('DROP SCHEMA IF EXISTS fs CASCADE');
        client = await _1.default.getConnection();
        //Install uuid_generate_v4 Postgresql plugin
        await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
        // SCHEMA FS
        await client.query(`CREATE SCHEMA IF NOT EXISTS ${schemaName}`);
        // TABLE TEAM
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}."team" (
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      name text NOT NULL)`);
        // TABLE USER
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}."user" (
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      username text NOT NULL UNIQUE, 
      first_name text NOT NULL, 
      last_name text NOT NULL, 
      email text NOT NULL, 
      password text NOT NULL, 
      creation_date timestamp NOT NULL DEFAULT now(),
      team_id TEXT)`);
        await client.query(`INSERT INTO ${schemaName}."user"(username,first_name,last_name,email,password) SELECT $1, $2, $3, $4, $5 ` +
            `WHERE NOT EXISTS ( SELECT username FROM ${schemaName}.user WHERE username = $1 AND email = $4)`, ['admin', 'Admin', 'User', 'admin.user@imagemsoft.com', (0, PasswordTool_1.cryptPassword)('0'),]);
        // TABLE Resource type
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.resource_type(
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      name text NOT NULL, 
      alias text, 
      description text, 
      data_models json, 
      team_id TEXT, 
      creation_date timestamp NOT NULL DEFAULT NOW())`);
        // TABLE Resource
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.resource(
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      name text NOT NULL, description text, 
      resource_type_id TEXT NOT NULL, 
      active bool NOT NULL DEFAULT true, 
      specs json, 
      pricing_model_ids json, 
      team_id TEXT,
      creation_date timestamp NOT NULL DEFAULT NOW())`);
        await addColumnIfNotExists(client, "resource", "allow_online_reservation", "bool NOT NULL DEFAULT true");
        await addColumnIfNotExists(client, "resource", "note", "TEXT");
        await addColumnIfNotExists(client, "resource", "image_uids", "JSON");
        await addColumnIfNotExists(client, "resource", "product_description", "TEXT");
        // TABLE schedule_availability
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.schedule_availability(
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      start_date timestamp NOT NULL, 
      end_date timestamp NOT NULL DEFAULT now(), 
      resource_id TEXT NOT NULL, 
      allow_online_reservation bool NOT NULL DEFAULT true,
      pricing_model_id TEXT, 
      resource_type_id TEXT NOT NULL, 
      team_id TEXT, 
      creation_date timestamp NOT NULL DEFAULT NOW())`);
        // TABLE invoice
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.invoice (
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY,
      reservation_session_id TEXT,
      reservation_id TEXT,
      discount NUMERIC,
      amount_paid NUMERIC NOT NULL,
      amount_remaining NUMERIC NOT NULL,
      total_excluding_tax NUMERIC NOT NULL,
      total NUMERIC NOT NULL,
      tax NUMERIC NOT NULL,
      taxes JSON,
      status VARCHAR(50) NOT NULL,
      line_items JSON,
      hosted_invoice_url TEXT,
      customer JSON,
      creation_date TIMESTAMP NOT NULL DEFAULT now())`);
        await dropColumn(client, "invoice", "number");
        await addColumnIfNotExists(client, "invoice", "short_id", "INT GENERATED BY DEFAULT AS IDENTITY");
        // TABLE reservation
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.reservation(
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      ref SERIAL, 
      reservation_session_id TEXT, 
      resource_id TEXT NOT NULL, 
      resource_type_id TEXT NOT NULL, 
      customer json,
      card_ids json, 
      note text,
      status text not null, 
      start_date timestamp, 
      end_date timestamp, 
      team_id TEXT, 
      stripe_session_id TEXT, 
      creation_date timestamp NOT NULL DEFAULT NOW())`);
        await addColumnIfNotExists(client, "reservation", "payment_mode", "TEXT NOT NULL DEFAULT 'auto'");
        await addColumnIfNotExists(client, "reservation", "approved_policy", "TEXT");
        await addColumnIfNotExists(client, "reservation", "language", "TEXT");
        await addColumnIfNotExists(client, "reservation", "search_params", "JSON");
        await addColumnIfNotExists(client, "reservation", "reminder_sent", "BOOLEAN NOT NULL DEFAULT false");
        await addColumnIfNotExists(client, "reservation", "invoice_id", "TEXT");
        await addColumnIfNotExists(client, "reservation", "adult_count", "NUMERIC DEFAULT 0");
        await addColumnIfNotExists(client, "reservation", "child_count", "NUMERIC DEFAULT 0");
        await dropColumn(client, "reservation", "line_items");
        await dropColumn(client, "reservation", "invoice");
        await dropColumn(client, "reservation", "payment_total");
        await dropColumn(client, "reservation", "payment_deposit");
        await dropColumn(client, "reservation", "payment_taxes");
        await dropColumn(client, "reservation", "payment_status");
        await dropColumn(client, "reservation", "payment_mode");
        // TABLE payment
        await client.query(`DROP TABLE IF EXISTS ${schemaName}.reservation_payment_history CASCADE;`);
        await client.query(`DROP TABLE IF EXISTS ${schemaName}.payment_history CASCADE;`);
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.payment (
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY,
      invoice_id TEXT,
      reservation_id TEXT,
      description TEXT,
      payment_source TEXT NOT NULL,
      payment_amount NUMERIC NOT NULL,
      payment_refund_amount NUMERIC,
      transaction_id TEXT,
      creation_date TIMESTAMP DEFAULT now(),
      refund_date TIMESTAMP,
      provider_payment_info JSONB)`);
        await addColumnIfNotExists(client, "payment", "description", "TEXT");
        await dropColumn(client, "payment", "payment_type");
        // TABLE reservation_session
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.reservation_session(
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      ref SERIAL, 
      resource_id TEXT NOT NULL, 
      customer json, 
      client_ip_address TEXT NOT NULL, 
      start_date timestamp, 
      end_date timestamp, 
      expiration_date timestamp, 
      pricing_model_id TEXT,
      stripe_session_id TEXT, 
      creation_date timestamp NOT NULL DEFAULT NOW())`);
        await addColumnIfNotExists(client, "reservation_session", "approved_policy", "TEXT");
        await addColumnIfNotExists(client, "reservation_session", "language", "TEXT");
        await addColumnIfNotExists(client, "reservation_session", "search_params", "JSON");
        await addColumnIfNotExists(client, "reservation_session", "invoice_id", "TEXT");
        await addColumnIfNotExists(client, "reservation_session", "adult_count", "NUMERIC DEFAULT 0");
        await addColumnIfNotExists(client, "reservation_session", "child_count", "NUMERIC DEFAULT 0");
        await addColumnIfNotExists(client, "reservation_session", "child_count", "NUMERIC DEFAULT 0");
        await addColumnIfNotExists(client, "reservation_session", "warning", "TEXT DEFAULT 'none'");
        // TABLE PricingModel
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.pricing_model(
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      name text NOT NULL, 
      description text,
      allow_online_reservation bool NOT NULL DEFAULT true, 
      type TEXT NOT NULL, 
      start_date timestamp, 
      end_date timestamp,
      unavailable_dates json, 
      default_unit_price numeric, 
      custom_unit_prices json, 
      custom_fees json, 
      team_id TEXT, 
      policy_id TEXT,
      creation_date timestamp NOT NULL DEFAULT NOW())`);
        await addColumnIfNotExists(client, "pricing_model", "policy_id", "TEXT");
        await addColumnIfNotExists(client, "pricing_model", "require_weekend_pair_booking", "bool default false");
        await addColumnIfNotExists(client, "pricing_model", "require_full_weekend_booking", "bool default false");
        await addColumnIfNotExists(client, "pricing_model", "weekend_price", "numeric default 0");
        await addColumnIfNotExists(client, "pricing_model", "included_adult_count", "numeric default 2");
        await addColumnIfNotExists(client, "pricing_model", "included_child_count", "numeric default 2");
        await addColumnIfNotExists(client, "pricing_model", "additional_adult_price", "numeric default 0");
        await addColumnIfNotExists(client, "pricing_model", "additional_child_price", "numeric default 0");
        /* TABLE Policy */
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.policy(
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      name text NOT NULL, 
      description text,
      markdown_content json, 
      creation_date timestamp NOT NULL DEFAULT NOW())`);
        /* TABLE Notification */
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.notification(
      id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, 
      type text NOT NULL, 
      resource_type_id text,
      content_html text, 
      cc_emails json, 
      to_emails json, 
      subject text, 
      enabled boolean, 
      creation_date timestamp NOT NULL DEFAULT NOW())`);
        await addColumnIfNotExists(client, "notification", "reminder_delay_days", "numeric default 1");
        await addColumnIfNotExists(client, "notification", "send_sms", "BOOLEAN DEFAULT false");
        await addColumnIfNotExists(client, "notification", "sms_content", "TEXT");
        await addColumnIfNotExists(client, "notification", "sms_to_numbers", "JSON");
        await addColumnIfNotExists(client, "notification", "sms_cc_numbers", "JSON");
        await client.query(`DROP TABLE IF EXISTS ${schemaName}.configuration`);
        await client.query(`CREATE TABLE IF NOT EXISTS ${schemaName}.system_configuration(id TEXT DEFAULT uuid_generate_v4(), value JSON)`);
        await (0, exports.reloadConfigs)();
    }
    catch (err) {
        Logger_1.default.error('validateDatabase: exception - ' + err.stack);
        console.log(err.stack);
    }
    finally {
        if (client)
            client.release();
    }
};
exports.validateDatabase = validateDatabase;
const dropTestDataBase = async () => {
    let client = null;
    try {
        //TEST await pg.getPool().query('DROP SCHEMA IF EXISTS fs CASCADE');
        client = await _1.default.getConnection();
        await client.query(`DROP SCHEMA IF EXISTS Reserv_test CASCADE`);
    }
    catch (err) {
        Logger_1.default.error('deleteSchema: exception - ' + err.stack);
        console.log(err.stack);
    }
    finally {
        if (client)
            client.release();
    }
};
exports.dropTestDataBase = dropTestDataBase;
//# sourceMappingURL=database.js.map