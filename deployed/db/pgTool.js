"use strict";
///////////////////////////////////////////////////////////////////////////////
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateOrder = exports.generateUpdateQuery = exports.generateInsertQuery = exports.generateWhereClause = void 0;
const moment_1 = __importDefault(require("moment"));
///
const generateConditions = (whereParams, params, idx) => {
    let conditionClause = '';
    if (whereParams) {
        for (let key in whereParams) {
            let val = whereParams[key];
            let condition = '';
            if (val === undefined)
                continue;
            else if (typeof val === 'string' || typeof val === 'boolean' || typeof val === 'number') {
                condition = key + ' = $' + idx;
                params.push(validateValue(val));
                idx++;
            }
            else {
                if (val.$jsonb_arr_includes !== undefined) {
                    params.push('["' + validateValue(val.$jsonb_arr_includes) + '"]');
                    condition += key + `::JSONB @> $${idx}`;
                    idx++;
                }
                if (val.$ne !== undefined) {
                    params.push(validateValue(val.$ne));
                    condition += key + ' != $' + idx;
                    idx++;
                }
                if (val.$lt !== undefined) {
                    if (condition)
                        condition += " AND ";
                    params.push(validateValue(val.$lt));
                    condition += key + ' < $' + idx;
                    idx++;
                }
                if (val.$lte !== undefined) {
                    if (condition)
                        condition += " AND ";
                    params.push(validateValue(val.$lte));
                    condition += key + ' <= $' + idx;
                    idx++;
                }
                if (val.$gt !== undefined) {
                    if (condition)
                        condition += " AND ";
                    params.push(validateValue(val.$gt));
                    condition += key + ' > $' + idx;
                    idx++;
                }
                if (val.$gte !== undefined) {
                    if (condition)
                        condition += " AND ";
                    params.push(validateValue(val.$gte));
                    condition += key + ' >= $' + idx;
                    idx++;
                }
                if (val.$in !== undefined) {
                    if (condition)
                        condition += " AND ";
                    condition += key + ' IN (';
                    for (let i in val.$in) {
                        if (i != '0')
                            condition += ', ';
                        params.push(validateValue(val.$in[i]));
                        condition += '$' + idx;
                        idx++;
                    }
                    condition += ')';
                }
                if (val.$nin !== undefined) {
                    if (condition)
                        condition += " AND ";
                    condition += key + ' NOT IN (';
                    for (let i in val.$nin) {
                        if (i != '0')
                            condition += ', ';
                        params.push(validateValue(val.$nin[i]));
                        condition += '$' + idx;
                        idx++;
                    }
                    condition += ')';
                }
                if (val.$like !== undefined) {
                    if (condition)
                        condition += " AND ";
                    params.push(validateValue(val.$like));
                    condition += key + ' LIKE $' + idx;
                    idx++;
                }
                else if (val.$ilike !== undefined) {
                    if (condition)
                        condition += " AND ";
                    params.push(validateValue(val.$ilike));
                    condition += key + ' ILIKE $' + idx;
                    idx++;
                }
            }
            if (conditionClause != '')
                conditionClause += ' AND ' + condition;
            else
                conditionClause += condition;
        }
    }
    return conditionClause;
};
const generateWhereClause = (whereParams) => {
    let idx = 1;
    let orClause = '';
    let params = [];
    if (whereParams.$or) {
        orClause += '(';
        let orConditions = whereParams.$or.map((condition) => {
            return generateConditions(condition, params, idx);
        });
        orClause += orConditions.join(' OR ') + ')';
        delete whereParams.$or;
    }
    let baseClause = generateConditions(whereParams, params, idx);
    let whereClause = '';
    if (baseClause != '' && orClause != '')
        whereClause = orClause + ' AND ' + baseClause;
    else if (baseClause != '')
        whereClause = baseClause;
    else if (orClause != '')
        whereClause = orClause;
    if (whereClause != '')
        whereClause = 'WHERE ' + whereClause;
    return [whereClause, params];
};
exports.generateWhereClause = generateWhereClause;
///////////////////////////////////////////////////////////////////////////////
///
const validateValue = (value) => {
    if (value instanceof Date) {
        return (0, moment_1.default)(value).format('YYYY-MM-DD HH:mm:ss');
    }
    if (typeof value === 'object' || Array.isArray(value)) {
        return JSON.stringify(value);
    }
    return value;
};
///////////////////////////////////////////////////////////////////////////////
///
const generateInsertQuery = (tableName, columnValues) => {
    let idx = 1;
    let columns = '';
    let values = '';
    let params = [];
    for (let key in columnValues) {
        if (idx != 1) {
            columns += ', ';
            values += ', ';
        }
        columns += key;
        if (columnValues[key] === 'NOW()') {
            values += 'NOW()';
        }
        else {
            values += '$' + idx;
            params.push(validateValue(columnValues[key]));
            idx++;
        }
    }
    return [
        'INSERT INTO ' + tableName + '(' + columns + ') VALUES (' + values + ') ',
        params,
    ];
};
exports.generateInsertQuery = generateInsertQuery;
///////////////////////////////////////////////////////////////////////////////
///
const generateUpdateQuery = (tableName, columnValues, whereParams) => {
    let idx = 1;
    let columns = '';
    let params = [];
    for (let key in columnValues) {
        if (idx != 1)
            columns += ', ';
        if (columnValues[key] === 'NOW()') {
            columns += key + ' = NOW()';
        }
        else {
            columns += key + ' = $' + idx;
            params.push(validateValue(columnValues[key]));
            idx++;
        }
    }
    let whereClause = null;
    for (let key in whereParams) {
        if (whereClause == null)
            whereClause = 'WHERE ' + key + ' = $' + idx + ' ';
        else
            whereClause += 'AND ' + key + ' = $' + idx + ' ';
        params.push(whereParams[key]);
        idx++;
    }
    return [
        'UPDATE ' + tableName + ' SET ' + columns + ' ' + whereClause,
        params,
    ];
};
exports.generateUpdateQuery = generateUpdateQuery;
///////////////////////////////////////////////////////////////////////////////
///
const generateOrder = (orderBys) => {
    let orderClause = '';
    const addOrder = (orderBy) => {
        for (let column in orderBy) {
            let sortDirection = orderBy[column];
            if (!orderClause)
                orderClause = 'ORDER BY ';
            else
                orderClause += ' ';
            orderClause += column + (sortDirection === 1 ? ' ASC' : ' DESC');
        }
    };
    if (Array.isArray(orderBys)) {
        for (let orderBy of orderBys) {
            addOrder(orderBy);
        }
    }
    else {
        addOrder(orderBys);
    }
    return orderClause;
};
exports.generateOrder = generateOrder;
//# sourceMappingURL=pgTool.js.map