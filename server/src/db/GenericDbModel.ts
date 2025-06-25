import * as pgTool from './pgTool';
import db from '.';
import { Client, PoolClient } from 'pg';
import configs from '../config';

export class GenericDbModel<ModelType> {
  tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  ///////////////////////////////////////////////////////////////////////////////
  ///
  find = async (param: any, order: any, client: Client | PoolClient): Promise<ModelType[]> => {
    let [whereClause, params] = pgTool.generateWhereClause(param);
    let orderClause = pgTool.generateOrder(order);
    let res = await (client ?? db.pool).query(
      `SELECT * FROM ${configs.db.schemaName}.${this.tableName} ${whereClause} ${orderClause}`,
      params
    );
    return res.rows;
  };

  ///////////////////////////////////////////////////////////////////////////////
  ///
  findOne = async (param: any, client: Client | PoolClient): Promise<ModelType | null> => {
    let [whereClause, params] = pgTool.generateWhereClause(param);
    let res = await (client ?? db.pool).query(
      `SELECT * FROM ${configs.db.schemaName}.${this.tableName} ${whereClause} LIMIT 1`,
      params
    );
    if (res.rowCount > 0)
      return res.rows[0];
    return null;
  };

  ///////////////////////////////////////////////////////////////////////////////
  ///
  insert = async (newValue: any, client: Client | PoolClient): Promise<ModelType | null> => {
    let [insertStatement, params] = pgTool.generateInsertQuery(
      `${configs.db.schemaName}.${this.tableName}`,
      newValue
    );
    let res = await (client ?? db.pool).query(
      `${insertStatement} RETURNING *`,
      params
    );
    if (res.rowCount)
      return res.rows[0];
    return null;
  };

  ///////////////////////////////////////////////////////////////////////////////
  ///
  update = async (newValue, where, client: Client | PoolClient): Promise<ModelType | null> => {
    let [updateStatement, params] = pgTool.generateUpdateQuery(
      `${configs.db.schemaName}.${this.tableName}`,
      newValue,
      where
    );
    let res = await (client ? client : db.pool).query(
      `${updateStatement} RETURNING *`,
      params
    );
    if (res.rowCount)
      return res.rows[0];
    return null;
  };

  ///////////////////////////////////////////////////////////////////////////////
  ///
  delete = async (where, client: Client | PoolClient) => {
    let [whereClause, params] = pgTool.generateWhereClause(where);
    let res = await (client ? client : db.pool).query(
      `DELETE FROM ${configs.db.schemaName}.${this.tableName} ${whereClause}`,
      params
    );
  };
}
