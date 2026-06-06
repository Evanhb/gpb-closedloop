import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

/**
 * Seed initial data into the database.
 * Skips if data already exists (checks users table).
 */
export function seedData(db: Database.Database): void {
  // Check if users already exist
  const userCount: number = (
    db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }
  ).count;

  if (userCount > 0) {
    console.log('[GPB] Seed data already exists, skipping...');
    return;
  }

  const transaction = db.transaction(() => {
    // Insert top-level department: 总公司
    const headquartersId: string = uuidv4();
    db.prepare(
      `INSERT INTO departments (id, name, parent_id, manager_id, labor_rate)
       VALUES (?, ?, ?, ?, ?)`
    ).run(headquartersId, '总公司', null, null, 0);

    // Insert second-level department: 生产部
    const productionDeptId: string = uuidv4();
    db.prepare(
      `INSERT INTO departments (id, name, parent_id, manager_id, labor_rate)
       VALUES (?, ?, ?, ?, ?)`
    ).run(productionDeptId, '生产部', headquartersId, null, 150);

    // Insert second-level department: 财务部
    const financeDeptId: string = uuidv4();
    db.prepare(
      `INSERT INTO departments (id, name, parent_id, manager_id, labor_rate)
       VALUES (?, ?, ?, ?, ?)`
    ).run(financeDeptId, '财务部', headquartersId, null, 200);

    // Hash the default password: 123456
    const salt: string = bcrypt.genSaltSync(10);
    const passwordHash: string = bcrypt.hashSync('123456', salt);

    // Insert admin user (超级管理员) - belongs to 总公司
    const adminId: string = uuidv4();
    db.prepare(
      `INSERT INTO users (id, name, department_id, role, email, password_hash)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(adminId, '系统管理员', headquartersId, '超级管理员', 'admin@company.com', passwordHash);

    // Insert manager user (部门负责人) - belongs to 生产部
    const managerId: string = uuidv4();
    db.prepare(
      `INSERT INTO users (id, name, department_id, role, email, password_hash)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(managerId, '生产经理', productionDeptId, '部门负责人', 'manager@company.com', passwordHash);

    // Insert employee user (普通员工) - belongs to 生产部
    const employeeId: string = uuidv4();
    db.prepare(
      `INSERT INTO users (id, name, department_id, role, email, password_hash)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(employeeId, '普通员工', productionDeptId, '普通员工', 'employee@company.com', passwordHash);

    // Insert finance user (财务岗) - belongs to 财务部
    const financeUserId: string = uuidv4();
    db.prepare(
      `INSERT INTO users (id, name, department_id, role, email, password_hash)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(financeUserId, '财务专员', financeDeptId, '财务岗', 'finance@company.com', passwordHash);

    // Update department managers
    db.prepare(
      `UPDATE departments SET manager_id = ? WHERE id = ?`
    ).run(managerId, productionDeptId);

    db.prepare(
      `UPDATE departments SET manager_id = ? WHERE id = ?`
    ).run(financeUserId, financeDeptId);
  });

  transaction();
  console.log('[GPB] Seed data inserted successfully');
}
