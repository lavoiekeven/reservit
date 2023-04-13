import { PoolClient } from 'pg';
import db from '../src/db';

import jsonwebtoken from 'jsonwebtoken';
import config from '../src/config';

let isInitialized = false;
export let token = '';
export let client: PoolClient | null = null;

export const initTestHelper = async (reset?: boolean) => {
  if (reset || !isInitialized) {

    token = jsonwebtoken.sign({}, config.jwt.secret, { expiresIn: config.jwt.expires_in });

    await db.dropTestDataBase();
    db.enableTestDataBase();
    await db.init();

    client = await db.getConnection();

    isInitialized = true;
  }
}

