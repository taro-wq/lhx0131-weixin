/**
 * 姓名：刘恒湘    学号：24001010131    时间：2026-11-30
 * 文件：backend/db.js
 * 说明：SQLite 数据库连接与建表入口（使用 Node 内置 node:sqlite，无需额外驱动）
 */
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const LHX_DB_PATH = process.env.LHX_DB_PATH || path.join(__dirname, 'db', 'lhx-weixin.db');

fs.mkdirSync(path.dirname(LHX_DB_PATH), { recursive: true });

const lhxDb = new DatabaseSync(LHX_DB_PATH);
lhxDb.exec('PRAGMA journal_mode = WAL;');
lhxDb.exec('PRAGMA foreign_keys = ON;');

/**
 * 执行 schema.sql，保证表结构存在（幂等，可重复执行）
 */
function lhxInitSchema() {
  const lhxSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  lhxDb.exec(lhxSql);
}

/**
 * 查询单值，便于统计
 */
function lhxCount(sql, ...params) {
  const lhxRow = lhxDb.prepare(sql).get(...params);
  return lhxRow ? Number(Object.values(lhxRow)[0]) : 0;
}

module.exports = { lhxDb, lhxInitSchema, lhxCount, LHX_DB_PATH };
