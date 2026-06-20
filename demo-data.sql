SET FOREIGN_KEY_CHECKS=0;

INSERT INTO positions (id, title, description) VALUES
(12, 'Логист', 'Планирование поставок, контроль складских остатков и взаимодействие с перевозчиками'),
(13, 'Специалист по обучению', 'Организация адаптации, внутренних курсов и сертификаций сотрудников')
ON DUPLICATE KEY UPDATE
title = VALUES(title),
description = VALUES(description);

INSERT INTO departments (id, name, description, parent_id, created_at, is_active, head_id) VALUES
(8, 'Склад и логистика', 'Приёмка, хранение и доставка товаров клиентам', 4, DATE_SUB(CURDATE(), INTERVAL 90 DAY), 1, NULL),
(9, 'Учебный центр', 'Адаптация сотрудников и развитие внутренних компетенций', 5, DATE_SUB(CURDATE(), INTERVAL 45 DAY), 1, NULL)
ON DUPLICATE KEY UPDATE
name = VALUES(name),
description = VALUES(description),
parent_id = VALUES(parent_id),
created_at = VALUES(created_at),
is_active = VALUES(is_active);

INSERT INTO employees (id, last_name, first_name, middle_name, birth_date, gender, phone, email, inn, snils, hire_date, fire_date, department_id, position_id, photo) VALUES
(19, 'Громова', 'Алиса', 'Викторовна', DATE_SUB(CURDATE(), INTERVAL 31 YEAR), 'F', '+7-900-100-01-19', 'gromova@company.ru', '771234567919', '001-234-568 19', DATE_SUB(CURDATE(), INTERVAL 10 DAY), NULL, 9, 13, NULL),
(20, 'Егоров', 'Максим', 'Ильич', DATE_SUB(CURDATE(), INTERVAL 29 YEAR), 'M', '+7-900-100-01-20', 'egorov@company.ru', '771234567920', '001-234-568 20', DATE_SUB(CURDATE(), INTERVAL 4 DAY), NULL, 8, 12, NULL)
ON DUPLICATE KEY UPDATE
last_name = VALUES(last_name),
first_name = VALUES(first_name),
middle_name = VALUES(middle_name),
birth_date = VALUES(birth_date),
gender = VALUES(gender),
phone = VALUES(phone),
email = VALUES(email),
inn = VALUES(inn),
snils = VALUES(snils),
hire_date = VALUES(hire_date),
fire_date = VALUES(fire_date),
department_id = VALUES(department_id),
position_id = VALUES(position_id),
photo = VALUES(photo);

UPDATE departments SET head_id = 20 WHERE id = 8;
UPDATE departments SET head_id = 19 WHERE id = 9;

INSERT INTO benefits (id, name, description) VALUES
(1, 'ДМС расширенный пакет', 'Медицинское обслуживание, стоматология и телемедицина для сотрудника'),
(2, 'Спорт и фитнес', 'Компенсация абонемента в фитнес-клуб или бассейн'),
(3, 'Компенсация питания', 'Ежемесячный лимит на корпоративное питание'),
(4, 'Корпоративная связь', 'Оплата мобильной связи и рабочего интернета'),
(5, 'Обучение и сертификация', 'Бюджет на курсы, конференции и профессиональные экзамены'),
(6, 'Транспортная компенсация', 'Частичная оплата проезда или парковки')
ON DUPLICATE KEY UPDATE
name = VALUES(name),
description = VALUES(description);

INSERT INTO users (id, login, password_hash, employee_id, is_active, created_at, failed_attempts, locked_until) VALUES
(10, 'manager.demo', '$2a$12$j.vBhjWlyl8cjXfNGUrJXOq.v0oYVeyT1wUnleIZYgTiuAnaRbR1q', 8, 1, DATE_SUB(NOW(), INTERVAL 20 DAY), 0, NULL),
(11, 'hr.demo', '$2a$12$j.vBhjWlyl8cjXfNGUrJXOq.v0oYVeyT1wUnleIZYgTiuAnaRbR1q', 2, 1, DATE_SUB(NOW(), INTERVAL 18 DAY), 0, NULL),
(12, 'employee.demo', '$2a$12$j.vBhjWlyl8cjXfNGUrJXOq.v0oYVeyT1wUnleIZYgTiuAnaRbR1q', 12, 1, DATE_SUB(NOW(), INTERVAL 16 DAY), 0, NULL),
(13, 'locked.demo', '$2a$12$j.vBhjWlyl8cjXfNGUrJXOq.v0oYVeyT1wUnleIZYgTiuAnaRbR1q', 14, 1, DATE_SUB(NOW(), INTERVAL 14 DAY), 5, DATE_ADD(NOW(), INTERVAL 2 HOUR)),
(14, 'inactive.demo', '$2a$12$j.vBhjWlyl8cjXfNGUrJXOq.v0oYVeyT1wUnleIZYgTiuAnaRbR1q', 10, 0, DATE_SUB(NOW(), INTERVAL 12 DAY), 0, NULL)
ON DUPLICATE KEY UPDATE
login = VALUES(login),
password_hash = VALUES(password_hash),
employee_id = VALUES(employee_id),
is_active = VALUES(is_active),
created_at = VALUES(created_at),
failed_attempts = VALUES(failed_attempts),
locked_until = VALUES(locked_until);

DELETE FROM user_roles WHERE user_id IN (10, 11, 12, 13, 14);
INSERT INTO user_roles (user_id, role_id)
SELECT 10, id FROM roles WHERE name = 'manager'
UNION ALL SELECT 11, id FROM roles WHERE name = 'hr'
UNION ALL SELECT 12, id FROM roles WHERE name = 'employee'
UNION ALL SELECT 13, id FROM roles WHERE name = 'employee'
UNION ALL SELECT 14, id FROM roles WHERE name = 'employee';

INSERT INTO work_schedules (id, department_id, name, start_time, end_time) VALUES
(10, 4, 'Продажи 9-18', '09:00:00', '18:00:00'),
(11, 5, 'HR 9-18', '09:00:00', '18:00:00'),
(12, 8, 'Логистика 8-17', '08:00:00', '17:00:00'),
(13, 9, 'Обучение 10-19', '10:00:00', '19:00:00')
ON DUPLICATE KEY UPDATE
department_id = VALUES(department_id),
name = VALUES(name),
start_time = VALUES(start_time),
end_time = VALUES(end_time);

INSERT INTO employee_benefits (id, employee_id, benefit_id, start_date, end_date) VALUES
(1, 12, 1, DATE_SUB(CURDATE(), INTERVAL 120 DAY), NULL),
(2, 12, 3, DATE_SUB(CURDATE(), INTERVAL 90 DAY), NULL),
(3, 12, 5, DATE_SUB(CURDATE(), INTERVAL 300 DAY), DATE_SUB(CURDATE(), INTERVAL 40 DAY)),
(4, 8, 1, DATE_SUB(CURDATE(), INTERVAL 220 DAY), NULL),
(5, 8, 4, DATE_SUB(CURDATE(), INTERVAL 200 DAY), NULL),
(6, 9, 2, DATE_SUB(CURDATE(), INTERVAL 60 DAY), NULL),
(7, 9, 3, DATE_SUB(CURDATE(), INTERVAL 60 DAY), NULL),
(8, 19, 5, DATE_SUB(CURDATE(), INTERVAL 8 DAY), NULL),
(9, 19, 3, DATE_SUB(CURDATE(), INTERVAL 8 DAY), NULL),
(10, 20, 6, DATE_SUB(CURDATE(), INTERVAL 3 DAY), NULL),
(11, 20, 4, DATE_SUB(CURDATE(), INTERVAL 3 DAY), NULL),
(12, 4, 2, DATE_SUB(CURDATE(), INTERVAL 160 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY))
ON DUPLICATE KEY UPDATE
employee_id = VALUES(employee_id),
benefit_id = VALUES(benefit_id),
start_date = VALUES(start_date),
end_date = VALUES(end_date);

INSERT INTO vacation_requests (id, employee_id, start_date, end_date, type, status, approved_by, comment, created_at) VALUES
(101, 9, DATE_ADD(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 8 DAY), 'Ежегодный отпуск', 'pending', NULL, 'Плановая поездка с семьёй', DATE_SUB(NOW(), INTERVAL 4 HOUR)),
(102, 12, DATE_ADD(CURDATE(), INTERVAL 16 DAY), DATE_ADD(CURDATE(), INTERVAL 21 DAY), 'Ежегодный отпуск', 'pending', NULL, 'Прошу согласовать отпуск', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(103, 12, DATE_SUB(CURDATE(), INTERVAL 18 DAY), DATE_SUB(CURDATE(), INTERVAL 12 DAY), 'Ежегодный отпуск', 'approved', 2, 'Согласовано', DATE_SUB(NOW(), INTERVAL 20 DAY)),
(104, 12, DATE_SUB(CURDATE(), INTERVAL 42 DAY), DATE_SUB(CURDATE(), INTERVAL 36 DAY), 'Без сохранения зарплаты', 'rejected', 2, 'На этот период уже запланирована адаптация новых сотрудников', DATE_SUB(NOW(), INTERVAL 50 DAY)),
(105, 19, DATE_ADD(CURDATE(), INTERVAL 30 DAY), DATE_ADD(CURDATE(), INTERVAL 34 DAY), 'Учебный отпуск', 'approved', 2, 'Курс по внутреннему обучению', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(106, 20, DATE_ADD(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 12 DAY), 'Отгул', 'pending', NULL, 'Работа в выходной день на инвентаризации', DATE_SUB(NOW(), INTERVAL 1 HOUR))
ON DUPLICATE KEY UPDATE
employee_id = VALUES(employee_id),
start_date = VALUES(start_date),
end_date = VALUES(end_date),
type = VALUES(type),
status = VALUES(status),
approved_by = VALUES(approved_by),
comment = VALUES(comment),
created_at = VALUES(created_at);

INSERT INTO attendance (id, employee_id, check_in, check_out, is_late, note) VALUES
(1001, 1, CONCAT(CURDATE(), ' 08:55:00'), NULL, 0, NULL),
(1002, 2, CONCAT(CURDATE(), ' 09:07:00'), CONCAT(CURDATE(), ' 18:05:00'), 0, NULL),
(1003, 3, CONCAT(CURDATE(), ' 10:02:00'), NULL, 0, NULL),
(1004, 4, CONCAT(CURDATE(), ' 09:42:00'), NULL, 1, 'Опоздание из-за задержки транспорта'),
(1005, 6, CONCAT(CURDATE(), ' 08:59:00'), CONCAT(CURDATE(), ' 17:48:00'), 0, NULL),
(1006, 8, CONCAT(CURDATE(), ' 08:50:00'), NULL, 0, NULL),
(1007, 9, CONCAT(CURDATE(), ' 09:35:00'), NULL, 1, 'Встреча у клиента утром'),
(1008, 12, CONCAT(CURDATE(), ' 09:01:00'), CONCAT(CURDATE(), ' 17:55:00'), 0, NULL),
(1009, 19, CONCAT(CURDATE(), ' 10:12:00'), NULL, 1, 'Первый день внутреннего курса')
ON DUPLICATE KEY UPDATE
employee_id = VALUES(employee_id),
check_in = VALUES(check_in),
check_out = VALUES(check_out),
is_late = VALUES(is_late),
note = VALUES(note);

INSERT INTO attendance (id, employee_id, check_in, check_out, is_late, note)
SELECT *
FROM (
SELECT 1201 AS id, 1 AS employee_id, CONCAT(UTC_DATE(), ' 08:55:00') AS check_in, NULL AS check_out, 0 AS is_late, NULL AS note
UNION ALL SELECT 1202, 2, CONCAT(UTC_DATE(), ' 09:07:00'), CONCAT(UTC_DATE(), ' 18:05:00'), 0, NULL
UNION ALL SELECT 1203, 3, CONCAT(UTC_DATE(), ' 10:02:00'), NULL, 0, NULL
UNION ALL SELECT 1204, 4, CONCAT(UTC_DATE(), ' 09:42:00'), NULL, 1, 'Опоздание из-за задержки транспорта'
UNION ALL SELECT 1205, 6, CONCAT(UTC_DATE(), ' 08:59:00'), CONCAT(UTC_DATE(), ' 17:48:00'), 0, NULL
UNION ALL SELECT 1206, 8, CONCAT(UTC_DATE(), ' 08:50:00'), NULL, 0, NULL
UNION ALL SELECT 1207, 9, CONCAT(UTC_DATE(), ' 09:35:00'), NULL, 1, 'Встреча у клиента утром'
UNION ALL SELECT 1208, 12, CONCAT(UTC_DATE(), ' 09:01:00'), CONCAT(UTC_DATE(), ' 17:55:00'), 0, NULL
UNION ALL SELECT 1209, 19, CONCAT(UTC_DATE(), ' 10:12:00'), NULL, 1, 'Первый день внутреннего курса'
) AS utc_attendance
WHERE UTC_DATE() <> CURDATE()
ON DUPLICATE KEY UPDATE
employee_id = VALUES(employee_id),
check_in = VALUES(check_in),
check_out = VALUES(check_out),
is_late = VALUES(is_late),
note = VALUES(note);

INSERT INTO attendance (id, employee_id, check_in, check_out, is_late, note) VALUES
(1101, 1, CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 08:58:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 18:03:00'), 0, NULL),
(1102, 2, CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 09:04:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 18:01:00'), 0, NULL),
(1103, 3, CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 10:01:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 19:02:00'), 0, NULL),
(1104, 4, CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 09:28:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 18:07:00'), 1, NULL),
(1105, 8, CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 08:49:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 18:10:00'), 0, NULL),
(1106, 9, CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 09:17:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 2 DAY), ' 18:00:00'), 1, NULL),
(1111, 1, CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 08:56:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 18:00:00'), 0, NULL),
(1112, 2, CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 09:00:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 18:02:00'), 0, NULL),
(1113, 6, CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 08:57:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 17:50:00'), 0, NULL),
(1114, 12, CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 09:03:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 18:06:00'), 0, NULL),
(1115, 19, CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 10:04:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 5 DAY), ' 19:05:00'), 0, NULL),
(1121, 1, CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 08:55:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 18:00:00'), 0, NULL),
(1122, 3, CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 10:00:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 19:00:00'), 0, NULL),
(1123, 4, CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 09:33:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 18:12:00'), 1, NULL),
(1124, 8, CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 08:52:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 18:00:00'), 0, NULL),
(1125, 20, CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 08:02:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 9 DAY), ' 17:03:00'), 0, NULL),
(1131, 2, CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 09:02:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 18:04:00'), 0, NULL),
(1132, 3, CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 10:03:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 19:01:00'), 0, NULL),
(1133, 6, CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 09:11:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 17:56:00'), 1, NULL),
(1134, 8, CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 08:50:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 18:09:00'), 0, NULL),
(1135, 12, CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 09:00:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 14 DAY), ' 18:00:00'), 0, NULL),
(1141, 1, CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 08:59:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 18:05:00'), 0, NULL),
(1142, 4, CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 09:21:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 18:02:00'), 1, NULL),
(1143, 8, CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 08:48:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 18:00:00'), 0, NULL),
(1144, 9, CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 09:08:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 18:07:00'), 0, NULL),
(1145, 12, CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 09:02:00'), CONCAT(DATE_SUB(CURDATE(), INTERVAL 22 DAY), ' 17:55:00'), 0, NULL)
ON DUPLICATE KEY UPDATE
employee_id = VALUES(employee_id),
check_in = VALUES(check_in),
check_out = VALUES(check_out),
is_late = VALUES(is_late),
note = VALUES(note);

UPDATE attendance a
JOIN employees e ON e.id = a.employee_id
LEFT JOIN work_schedules ds ON ds.id = (
  SELECT ws.id
  FROM work_schedules ws
  WHERE ws.department_id = e.department_id
  ORDER BY ws.id DESC
  LIMIT 1
)
LEFT JOIN work_schedules gs ON gs.id = (
  SELECT ws.id
  FROM work_schedules ws
  WHERE ws.department_id IS NULL
  ORDER BY ws.id DESC
  LIMIT 1
)
SET a.is_late = CASE
  WHEN TIME(a.check_in) > COALESCE(ds.start_time, gs.start_time, '09:00:00') THEN 1
  ELSE 0
END;

INSERT INTO notifications (id, user_id, type, message, is_read, created_at) VALUES
(101, 1, 'vacation_new', 'Захаров Н.О. подал новую заявку на отпуск на ближайшую неделю', 0, DATE_SUB(NOW(), INTERVAL 20 MINUTE)),
(102, 1, 'birthday', 'Сегодня день рождения у Громова Алиса Викторовна из отдела Учебный центр', 0, DATE_SUB(NOW(), INTERVAL 35 MINUTE)),
(103, 10, 'vacation_new', 'Сотрудник отдела продаж ожидает согласования отпуска', 0, DATE_SUB(NOW(), INTERVAL 25 MINUTE)),
(104, 11, 'benefit_assigned', 'Сотруднику назначена льгота: Обучение и сертификация', 0, DATE_SUB(NOW(), INTERVAL 50 MINUTE)),
(105, 12, 'benefit_assigned', 'Вам назначена льгота: ДМС расширенный пакет', 0, DATE_SUB(NOW(), INTERVAL 45 MINUTE)),
(106, 12, 'vacation_approved', 'Ваша июньская заявка на отпуск одобрена', 1, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(107, 12, 'vacation_rejected', 'Заявка без сохранения зарплаты отклонена: период занят адаптацией', 0, DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(108, 13, 'info', 'Учётная запись заблокирована после нескольких неудачных попыток входа', 0, DATE_SUB(NOW(), INTERVAL 90 MINUTE)),
(109, 14, 'user_created', 'Учётная запись inactive.demo оставлена отключённой для проверки активации', 1, DATE_SUB(NOW(), INTERVAL 2 DAY))
ON DUPLICATE KEY UPDATE
user_id = VALUES(user_id),
type = VALUES(type),
message = VALUES(message),
is_read = VALUES(is_read),
created_at = VALUES(created_at);

INSERT INTO change_logs (id, user_id, changed_at, table_name, record_id, field_name, old_value, new_value) VALUES
(101, 11, DATE_SUB(NOW(), INTERVAL 3 DAY), 'benefits', 1, 'created', NULL, 'ДМС расширенный пакет'),
(102, 11, DATE_SUB(NOW(), INTERVAL 3 DAY), 'benefits', 5, 'created', NULL, 'Обучение и сертификация'),
(103, 11, DATE_SUB(NOW(), INTERVAL 2 DAY), 'employee_benefits', 8, 'created', NULL, 'Громова Алиса: Обучение и сертификация'),
(104, 1, DATE_SUB(NOW(), INTERVAL 1 DAY), 'users', 10, 'roles', 'employee', 'manager'),
(105, 10, DATE_SUB(NOW(), INTERVAL 4 HOUR), 'vacation_requests', 101, 'status', NULL, 'pending'),
(106, 11, DATE_SUB(NOW(), INTERVAL 2 HOUR), 'vacation_requests', 102, 'status', NULL, 'pending'),
(107, 1, DATE_SUB(NOW(), INTERVAL 80 MINUTE), 'departments', 8, 'head_id', NULL, '20'),
(108, 1, DATE_SUB(NOW(), INTERVAL 70 MINUTE), 'positions', 12, 'created', NULL, 'Логист'),
(109, 1, DATE_SUB(NOW(), INTERVAL 60 MINUTE), 'attendance', 1004, 'check_in', NULL, 'Опоздание Козловой Е.В.'),
(110, 11, DATE_SUB(NOW(), INTERVAL 50 MINUTE), 'employee_benefits', 10, 'created', NULL, 'Егоров Максим: Транспортная компенсация')
ON DUPLICATE KEY UPDATE
user_id = VALUES(user_id),
changed_at = VALUES(changed_at),
table_name = VALUES(table_name),
record_id = VALUES(record_id),
field_name = VALUES(field_name),
old_value = VALUES(old_value),
new_value = VALUES(new_value);

SET FOREIGN_KEY_CHECKS=1;
