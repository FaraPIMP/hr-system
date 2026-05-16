const pool = require('./db');

async function logChanges(userId, tableName, recordId, oldRow, newRow) {
  if (!newRow) return;
  const fields = Object.keys(newRow);
  for (const field of fields) {
    const oldVal = oldRow ? oldRow[field] : null;
    const newVal = newRow[field];
    if (String(oldVal == null ? '' : oldVal) !== String(newVal == null ? '' : newVal)) {
      await pool.query(
        `INSERT INTO change_logs
         (user_id, changed_at, table_name, record_id, field_name, old_value, new_value)
         VALUES (?, NOW(), ?, ?, ?, ?, ?)`,
        [
          userId,
          tableName,
          recordId,
          field,
          oldVal == null ? '' : String(oldVal),
          newVal == null ? '' : String(newVal),
        ]
      );
    }
  }
}

module.exports = { logChanges };
