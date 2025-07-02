import db from '.';
import log from '../tools/Logger';
import { PoolClient } from 'pg';
import { cryptPassword } from '../tools/PasswordTool';
import configs from '../config';
import { sendHtmlMail } from '../tools/MailJet';

export const reloadConfigs = async () => {
  let client: null | PoolClient = null;
  try {
    client = await db.getConnection();
    var conf = await db.sytemConfigurations.findOne({}, client);

    if (conf.emailTemplates)
      delete conf.emailTemplates;

    if (conf && conf.value)
      configs.fromDb = conf.value;

  }
  catch (err: any) {
    console.error("Error loading configurations:", err);
    throw err;
  } finally {
    if (client)
      client.release();
  }
}

///////////////////////////////////////////////////////////////////////////////
///
export const validateDatabase = async () => {
  let client: PoolClient | null = null;

  const schemaName = configs.db.schemaName;

  try {
    //TEST await pg.getPool().query('DROP SCHEMA IF EXISTS fs CASCADE');
    client = await db.getConnection();

    //Install uuid_generate_v4 Postgresql plugin
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

    // SCHEMA FS
    await client.query(`CREATE SCHEMA IF NOT EXISTS ${schemaName}`);

    // TABLE TEAM
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}."team" (id TEXT DEFAULT uuid_generate_v4(), name text NOT NULL)`
    );

    // TABLE USER
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}."user" (id TEXT DEFAULT uuid_generate_v4(), username text NOT NULL, first_name text NOT NULL, 
      last_name text NOT NULL, email text NOT NULL, password text NOT NULL, creation_date timestamp NOT NULL DEFAULT now(),
      CONSTRAINT user_pkey PRIMARY KEY (id), team_id TEXT, CONSTRAINT user_username_key UNIQUE (username))`
    );

    await client.query(
      `INSERT INTO ${schemaName}."user"(username,first_name,last_name,email,password) SELECT $1, $2, $3, $4, $5 ` +
      `WHERE NOT EXISTS ( SELECT username FROM ${schemaName}.user WHERE username = $1 AND email = $4)`,
      ['admin', 'Admin', 'User', 'admin.user@imagemsoft.com', cryptPassword('0'),]
    );

    // TABLE Resource type
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.resource_type(id TEXT DEFAULT uuid_generate_v4(), name text NOT NULL, alias text, description text, 
      data_models json, team_id TEXT, creation_date timestamp NOT NULL DEFAULT NOW())`
    );

    // TABLE Resource
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.resource(id TEXT DEFAULT uuid_generate_v4(), name text NOT NULL, description text, 
      resource_type_id TEXT NOT NULL, active bool NOT NULL DEFAULT true, specs json, pricing_model_ids json, team_id TEXT,
      creation_date timestamp NOT NULL DEFAULT NOW())`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.resource ADD COLUMN IF NOT EXISTS allow_online_reservation bool NOT NULL DEFAULT true`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.resource ADD COLUMN IF NOT EXISTS note TEXT`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.resource ADD COLUMN IF NOT EXISTS image_uids JSON`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.resource ADD COLUMN IF NOT EXISTS product_description TEXT`
    );

    // TABLE schedule_availability
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.schedule_availability(id TEXT DEFAULT uuid_generate_v4(), start_date timestamp NOT NULL, 
      end_date timestamp NOT NULL DEFAULT now(), resource_id TEXT NOT NULL, allow_online_reservation bool NOT NULL DEFAULT true,
      pricing_model_id TEXT, resource_type_id TEXT NOT NULL, team_id TEXT, creation_date timestamp NOT NULL DEFAULT NOW())`
    );

    // TABLE reservation
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.reservation(id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, ref SERIAL, 
      reservation_session_id TEXT, resource_id TEXT NOT NULL, resource_type_id TEXT NOT NULL, customer json, 
      payment_status text not null, card_ids json, note text, line_items json, invoice json, status text not null, start_date timestamp, 
      payment_total numeric, payment_deposit numeric, payment_taxes numeric, end_date timestamp, team_id TEXT, 
      stripe_session_id TEXT, creation_date timestamp NOT NULL DEFAULT NOW())`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.reservation ADD COLUMN IF NOT EXISTS payment_mode TEXT NOT NULL DEFAULT 'auto'`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.reservation ADD COLUMN IF NOT EXISTS approved_policy TEXT`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.reservation ADD COLUMN IF NOT EXISTS language TEXT`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.reservation ADD COLUMN IF NOT EXISTS search_params JSON`
    );

    // TABLE reservation_payment_history
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.reservation_payment_history(reservation_id TEXT NOT NULL, payment_source TEXT, 
      payment_amount numeric, creation_date timestamp NOT NULL DEFAULT NOW())`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.reservation_payment_history ADD COLUMN IF NOT EXISTS transaction_id TEXT`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.reservation_payment_history ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'paid'`
    );

    // TABLE reservation_session
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.reservation_session(id TEXT DEFAULT uuid_generate_v4() PRIMARY KEY, ref SERIAL, 
      resource_id TEXT NOT NULL, customer json, client_ip_address TEXT NOT NULL, start_date timestamp, end_date timestamp, 
      expiration_date timestamp, pricing_model_id TEXT,stripe_session_id TEXT, creation_date timestamp NOT NULL DEFAULT NOW())`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.reservation_session ADD COLUMN IF NOT EXISTS approved_policy TEXT`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.reservation_session ADD COLUMN IF NOT EXISTS language TEXT`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.reservation_session ADD COLUMN IF NOT EXISTS search_params JSON`
    );

    // TABLE PricingModel
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.pricing_model(id TEXT DEFAULT uuid_generate_v4(), name text NOT NULL, description text,
      allow_online_reservation bool NOT NULL DEFAULT true, type TEXT NOT NULL, start_date timestamp, end_date timestamp,
      unavailable_dates json, default_unit_price numeric, custom_unit_prices json, custom_fees json, team_id TEXT, policy_id TEXT,
      creation_date timestamp NOT NULL DEFAULT NOW())`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.pricing_model ADD COLUMN IF NOT EXISTS policy_id TEXT`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.pricing_model ADD COLUMN IF NOT EXISTS require_weekend_pair_booking bool default false`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.pricing_model ADD COLUMN IF NOT EXISTS require_full_weekend_booking bool default false`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.pricing_model ADD COLUMN IF NOT EXISTS weekend_price numeric default 0`
    );

    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.policy(id TEXT DEFAULT uuid_generate_v4(), name text NOT NULL, description text,
      markdown_content json, creation_date timestamp NOT NULL DEFAULT NOW())`
    );

    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.notification(id TEXT DEFAULT uuid_generate_v4(), type text NOT NULL, resource_type_id text,
      content_html json, creation_date timestamp NOT NULL DEFAULT NOW())`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.notification ADD COLUMN IF NOT EXISTS subject json`
    );

    await client.query(
      `ALTER TABLE ${schemaName}.notification ADD COLUMN IF NOT EXISTS sender_email text`
    );
    await client.query(
      `ALTER TABLE ${schemaName}.notification ADD COLUMN IF NOT EXISTS cc_email text`
    );

    await client.query(
      `DROP TABLE IF EXISTS ${schemaName}.configuration`
    );

    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.system_configuration(id TEXT DEFAULT uuid_generate_v4(), value JSON)`
    );

    await reloadConfigs();
  }
  catch (err) {
    log.error('validateDatabase: exception - ' + err.stack);
    console.log(err.stack);
  }
  finally {
    if (client)
      client.release();
  }
};

export const dropTestDataBase = async () => {
  let client: PoolClient | null = null;

  try {
    //TEST await pg.getPool().query('DROP SCHEMA IF EXISTS fs CASCADE');

    client = await db.getConnection();

    await client.query(`DROP SCHEMA IF EXISTS Reserv_test CASCADE`);
  }
  catch (err) {
    log.error('deleteSchema: exception - ' + err.stack);
    console.log(err.stack);
  }
  finally {
    if (client)
      client.release();
  }
}
