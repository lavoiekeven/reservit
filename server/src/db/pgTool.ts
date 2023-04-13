///////////////////////////////////////////////////////////////////////////////
///
export const generateWhereClause = (whereParams: any[]): [string, any[]] => {
  let idx = 1;
  let whereClause = '';
  let params = [];

  if (whereParams) {
    for (let key in whereParams) {
      let val = whereParams[key];

      let condition = '';
      if (val === undefined)
        continue;
      else if (typeof val === 'string' || typeof val === 'boolean' || typeof val === 'number') {
        condition = key + ' = $' + idx;
        params.push(val);
        idx++;
      } else {
        if (val.$ne !== undefined) {
          params.push(val.$ne);
          condition += key + ' != $' + idx;
          idx++;
        }
        if (val.$lt !== undefined) {
          if (condition)
            condition += " AND ";

          params.push(val.$lt);
          condition += key + ' < $' + idx;
          idx++;
        }
        if (val.$lte !== undefined) {
          if (condition)
            condition += " AND ";

          params.push(val.$lte);
          condition += key + ' <= $' + idx;
          idx++;
        }
        if (val.$gt !== undefined) {
          if (condition)
            condition += " AND ";

          params.push(val.$gt);
          condition += key + ' > $' + idx;
          idx++;
        }
        if (val.$gte !== undefined) {
          if (condition)
            condition += " AND ";

          params.push(val.$gte);
          condition += key + ' >= $' + idx;
          idx++;
        }
        if (val.$in !== undefined) {
          if (condition)
            condition += " AND ";

          condition += key + ' IN (';
          for (let i in val.$in) {
            if (i != '0') condition += ', ';
            params.push(val.$in[i]);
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
            if (i != '0') condition += ', ';
            params.push(val.$nin[i]);
            condition += '$' + idx;
            idx++;
          }
          condition += ')';
        }
      }

      if (whereClause == '')
        whereClause += 'WHERE ' + condition;
      else
        whereClause += ' AND ' + condition;
    }
  }
  return [whereClause, params];
};

///////////////////////////////////////////////////////////////////////////////
///
const validateValue = (value: any) => {
  if (typeof value === 'object' || Array.isArray(value)) {
    return JSON.stringify(value);
  }
  return value;
}

///////////////////////////////////////////////////////////////////////////////
///
export const generateInsertQuery = (tableName: string, columnValues: any[]): [string, any[]] => {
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

///////////////////////////////////////////////////////////////////////////////
///
export const generateUpdateQuery = (tableName: string, columnValues: any[], whereParams: any[]): [string, any[]] => {
  let idx = 1;
  let columns = '';
  let params = [];

  for (let key in columnValues) {
    if (idx != 1) columns += ', ';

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
    if (whereClause == null) whereClause = 'WHERE ' + key + ' = $' + idx + ' ';
    else whereClause += 'AND ' + key + ' = $' + idx + ' ';

    params.push(whereParams[key]);
    idx++;
  }

  return [
    'UPDATE ' + tableName + ' SET ' + columns + ' ' + whereClause,
    params,
  ];
};

///////////////////////////////////////////////////////////////////////////////
///
export const generateOrder = (orderBys: any) => {

  let orderClause = '';
  const addOrder = (orderBy: object) => {
    for (let column in orderBy) {
      let sortDirection = orderBy[column];

      if (!orderClause)
        orderClause = 'ORDER BY ';
      else
        orderClause += ' ';
      orderClause += column + (sortDirection === 1 ? ' ASC' : ' DESC');
    }
  }

  if (Array.isArray(orderBys)) {
    for (let orderBy of orderBys) {
      addOrder(orderBy);
    }
  }
  else {
    addOrder(orderBys);
  }
  return '';
};
