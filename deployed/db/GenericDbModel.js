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
exports.GenericDbModel = void 0;
const pgTool = __importStar(require("./pgTool"));
const _1 = __importDefault(require("."));
const pg_1 = require("pg");
const config_1 = __importDefault(require("../config"));
pg_1.types.setTypeParser(1700, // NUMERIC
(value) => Number(value));
class GenericDbModel {
    tableName;
    constructor(tableName) {
        this.tableName = tableName;
    }
    ///////////////////////////////////////////////////////////////////////////////
    ///
    find = async (param, order, client) => {
        let [whereClause, params] = pgTool.generateWhereClause(param);
        let orderClause = pgTool.generateOrder(order);
        let res = await (client ?? _1.default.pool).query(`SELECT * FROM ${config_1.default.db.schemaName}.${this.tableName} ${whereClause} ${orderClause}`, params);
        return res.rows;
    };
    ///////////////////////////////////////////////////////////////////////////////
    ///
    findOne = async (param, client) => {
        let [whereClause, params] = pgTool.generateWhereClause(param);
        let res = await (client ?? _1.default.pool).query(`SELECT * FROM ${config_1.default.db.schemaName}.${this.tableName} ${whereClause} LIMIT 1`, params);
        if (res.rowCount > 0)
            return res.rows[0];
        return null;
    };
    ///////////////////////////////////////////////////////////////////////////////
    ///
    insert = async (newValue, client) => {
        let [insertStatement, params] = pgTool.generateInsertQuery(`${config_1.default.db.schemaName}.${this.tableName}`, newValue);
        let res = await (client ?? _1.default.pool).query(`${insertStatement} RETURNING *`, params);
        if (res.rowCount)
            return res.rows[0];
        return null;
    };
    ///////////////////////////////////////////////////////////////////////////////
    ///
    update = async (newValue, where, client) => {
        let [updateStatement, params] = pgTool.generateUpdateQuery(`${config_1.default.db.schemaName}.${this.tableName}`, newValue, where);
        let res = await (client ? client : _1.default.pool).query(`${updateStatement} RETURNING *`, params);
        if (res.rowCount)
            return res.rows[0];
        return null;
    };
    ///////////////////////////////////////////////////////////////////////////////
    ///
    delete = async (where, client) => {
        let [whereClause, params] = pgTool.generateWhereClause(where);
        let res = await (client ? client : _1.default.pool).query(`DELETE FROM ${config_1.default.db.schemaName}.${this.tableName} ${whereClause}`, params);
    };
}
exports.GenericDbModel = GenericDbModel;
//# sourceMappingURL=GenericDbModel.js.map