import db, { schemaName } from '.';
import log from '../tools/Logger';
import { PoolClient } from 'pg';
import { cryptPassword } from '../tools/PasswordTool';

///////////////////////////////////////////////////////////////////////////////
///
export const validateDatabase = async () => {
  let client: PoolClient | null = null;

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
      last_name text NOT NULL, email text NOT NULL, password text NOT NULL, creation_date timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT user_pkey PRIMARY KEY (id), team_id TEXT, CONSTRAINT user_username_key UNIQUE (username))`
    );

    await client.query(
      `INSERT INTO ${schemaName}."user"(username,first_name,last_name,email,password) SELECT $1, $2, $3, $4, $5 ` +
      `WHERE NOT EXISTS ( SELECT username FROM ${schemaName}.user WHERE username = $1 AND email = $4)`,
      ['admin', 'Admin', 'User', 'admin.user@imagemsoft.com', cryptPassword('0'),]
    );

    // TABLE Resource type
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.resource_type(id TEXT DEFAULT uuid_generate_v4(), name text NOT NULL, description text, 
      data_models json, team_id TEXT, creation_date TIMESTAMPTZ NOT NULL DEFAULT NOW())`
    );

    // TABLE Resource
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.resource(id TEXT DEFAULT uuid_generate_v4(), name text NOT NULL, description text, 
      resource_type_id TEXT NOT NULL, active bool NOT NULL DEFAULT true, specs json, pricing_model_ids json, team_id TEXT,
      creation_date TIMESTAMPTZ NOT NULL DEFAULT NOW())`
    );

    // TABLE schedule_availability
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.schedule_availability(id TEXT DEFAULT uuid_generate_v4(), start_date timestamptz NOT NULL, 
      end_date timestamptz NOT NULL DEFAULT now(), resource_id TEXT NOT NULL, allow_online_reservation bool NOT NULL DEFAULT true,
      pricing_model_id TEXT, resource_type_id TEXT NOT NULL, team_id TEXT, creation_date TIMESTAMPTZ NOT NULL DEFAULT NOW())`
    );

    // TABLE reservation
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.reservation(id TEXT DEFAULT uuid_generate_v4(), resource_id TEXT NOT NULL, 
      resource_type_id TEXT NOT NULL, billing_address json, payment_status text not null,card_ids json, note text, 
      bill json, status text not null, start_date timestamptz, end_date timestamptz, team_id TEXT,
      creation_date TIMESTAMPTZ NOT NULL DEFAULT NOW())`
    );

    // TABLE reservation_inprogress
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.reservation_inprogress(id TEXT DEFAULT uuid_generate_v4(), resource_id TEXT NOT NULL, 
      client_ip_address TEXT NOT NULL, start_date timestamptz, end_date timestamptz, expiration_date timestamptz, 
      creation_date TIMESTAMPTZ NOT NULL DEFAULT NOW())`
    );

    // TABLE PricingModel
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schemaName}.pricing_model(id TEXT DEFAULT uuid_generate_v4(), name text NOT NULL, description text,
      allow_online_reservation bool NOT NULL DEFAULT true, type TEXT NOT NULL, start_date timestamptz, end_date timestamptz,
      unavailable_dates json, default_unit_price numeric, custom_unit_prices json, team_id TEXT,
      creation_date TIMESTAMPTZ NOT NULL DEFAULT NOW())`
    );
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
