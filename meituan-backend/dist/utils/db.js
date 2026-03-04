"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.formatDateForMySQL = formatDateForMySQL;
exports.now = now;
exports.processDates = processDates;
exports.query = query;
exports.queryOne = queryOne;
exports.insert = insert;
exports.update = update;
exports.remove = remove;
exports.transaction = transaction;
const promise_1 = __importDefault(require("mysql2/promise"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// 数据库配置
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'meituan_db',
    port: parseInt(process.env.DB_PORT || '3306'),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: '+08:00',
    dateStrings: true // 返回日期为字符串格式
};
// 创建连接池
const pool = promise_1.default.createPool(dbConfig);
exports.pool = pool;
/**
 * 将日期转换为 MySQL 接受的格式
 * MySQL datetime 格式: 'YYYY-MM-DD HH:MM:SS'
 */
function formatDateForMySQL(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}
/**
 * 获取当前时间的 MySQL 格式
 */
function now() {
    return formatDateForMySQL(new Date());
}
/**
 * 处理数据中的日期字段
 */
function processDates(data) {
    const processed = { ...data };
    for (const key in processed) {
        if (Object.prototype.hasOwnProperty.call(processed, key)) {
            const value = processed[key];
            if (value && typeof value === 'object' && value.constructor === Date) {
                processed[key] = formatDateForMySQL(value);
            }
        }
    }
    return processed;
}
/**
 * 执行 SQL 查询
 */
async function query(sql, params) {
    const [rows] = await pool.execute(sql, params);
    return rows;
}
/**
 * 执行 SQL 查询（单条）
 */
async function queryOne(sql, params) {
    const rows = await query(sql, params);
    return rows.length > 0 ? rows[0] : null;
}
/**
 * 插入数据
 */
async function insert(table, data) {
    // 处理日期字段
    const processedData = processDates(data);
    const keys = Object.keys(processedData);
    const values = Object.values(processedData);
    const placeholders = keys.map(() => '?').join(', ');
    const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;
    const [result] = await pool.execute(sql, values);
    return result;
}
/**
 * 更新数据
 */
async function update(table, data, where, whereParams) {
    // 处理日期字段
    const processedData = processDates(data);
    const setClause = Object.keys(processedData)
        .map(key => `${key} = ?`)
        .join(', ');
    const sql = `UPDATE ${table} SET ${setClause} WHERE ${where}`;
    const params = [...Object.values(processedData), ...(whereParams || [])];
    const [result] = await pool.execute(sql, params);
    return result;
}
/**
 * 删除数据
 */
async function remove(table, where, params) {
    const sql = `DELETE FROM ${table} WHERE ${where}`;
    const [result] = await pool.execute(sql, params);
    return result;
}
/**
 * 事务执行
 */
async function transaction(callback) {
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    try {
        const result = await callback(connection);
        await connection.commit();
        return result;
    }
    catch (error) {
        await connection.rollback();
        throw error;
    }
    finally {
        connection.release();
    }
}
exports.default = pool;
//# sourceMappingURL=db.js.map