import mysql2 from 'mysql2/promise';
declare const pool: any;
/**
 * 将日期转换为 MySQL 接受的格式
 * MySQL datetime 格式: 'YYYY-MM-DD HH:MM:SS'
 */
export declare function formatDateForMySQL(date: Date | string | number): string;
/**
 * 获取当前时间的 MySQL 格式
 */
export declare function now(): string;
/**
 * 处理数据中的日期字段
 */
export declare function processDates<T extends Record<string, any>>(data: T): T;
/**
 * 执行 SQL 查询
 */
export declare function query<T = any>(sql: string, params?: any[]): Promise<T[]>;
/**
 * 执行 SQL 查询（单条）
 */
export declare function queryOne<T = any>(sql: string, params?: any[]): Promise<T | null>;
/**
 * 插入数据
 */
export declare function insert<T extends Record<string, any>>(table: string, data: T): Promise<{
    insertId: number;
    affectedRows: number;
}>;
/**
 * 更新数据
 */
export declare function update<T extends Record<string, any>>(table: string, data: T, where: string, whereParams?: any[]): Promise<{
    affectedRows: number;
}>;
/**
 * 删除数据
 */
export declare function remove(table: string, where: string, params?: any[]): Promise<{
    affectedRows: number;
}>;
/**
 * 事务执行
 */
export declare function transaction<T>(callback: (connection: mysql2.PoolConnection) => Promise<T>): Promise<T>;
export { pool };
export default pool;
//# sourceMappingURL=db.d.ts.map