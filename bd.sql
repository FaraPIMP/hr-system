-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: hr_system
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `attendance`
--

DROP TABLE IF EXISTS `attendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attendance` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `employee_id` int unsigned NOT NULL COMMENT 'Сотрудник',
  `check_in` datetime NOT NULL COMMENT 'Время прихода',
  `check_out` datetime DEFAULT NULL COMMENT 'Время ухода (NULL — ещё на месте)',
  `is_late` tinyint(1) NOT NULL DEFAULT '0' COMMENT '1 — опоздал',
  `note` text COLLATE utf8mb4_unicode_ci COMMENT 'Примечание при ручной корректировке',
  PRIMARY KEY (`id`),
  KEY `idx_att_employee` (`employee_id`),
  KEY `idx_att_date` (`check_in`),
  CONSTRAINT `fk_att_employee` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=184 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance`
--

LOCK TABLES `attendance` WRITE;
/*!40000 ALTER TABLE `attendance` DISABLE KEYS */;
INSERT INTO `attendance` VALUES (1,3,'2026-04-13 09:08:00','2026-04-13 18:05:00',0,NULL),(2,4,'2026-04-13 09:35:00','2026-04-13 18:00:00',1,NULL),(3,5,'2026-04-13 10:02:00','2026-04-13 19:10:00',0,NULL),(4,6,'2026-04-13 09:00:00','2026-04-13 18:00:00',0,NULL),(5,7,'2026-04-13 09:20:00','2026-04-13 17:50:00',0,NULL),(6,8,'2026-04-13 08:55:00','2026-04-13 17:45:00',0,NULL),(7,9,'2026-04-13 09:40:00','2026-04-13 18:00:00',1,NULL),(8,11,'2026-04-13 10:05:00','2026-04-13 19:00:00',0,NULL),(9,3,'2026-04-14 09:10:00','2026-04-14 18:15:00',0,NULL),(10,4,'2026-04-14 09:00:00','2026-04-14 18:00:00',0,NULL),(11,5,'2026-04-14 10:15:00','2026-04-14 19:05:00',0,NULL),(12,6,'2026-04-14 09:05:00','2026-04-14 18:00:00',0,NULL),(13,7,'2026-04-14 09:00:00','2026-04-14 18:00:00',0,NULL),(14,8,'2026-04-14 09:00:00','2026-04-14 17:55:00',0,NULL),(15,9,'2026-04-14 09:00:00','2026-04-14 18:10:00',0,NULL),(16,11,'2026-04-14 10:00:00','2026-04-14 19:00:00',0,NULL),(17,12,'2026-04-14 09:00:00','2026-04-14 18:00:00',0,NULL),(18,3,'2026-04-15 09:20:00','2026-04-15 18:00:00',0,NULL),(19,5,'2026-04-15 10:00:00','2026-04-15 19:00:00',0,NULL),(20,6,'2026-04-15 09:00:00','2026-04-15 18:00:00',0,NULL),(21,7,'2026-04-15 09:30:00','2026-04-15 17:45:00',0,NULL),(22,8,'2026-04-15 09:00:00','2026-04-15 17:50:00',0,NULL),(23,11,'2026-04-15 10:10:00','2026-04-15 19:00:00',0,NULL),(24,3,'2026-04-16 09:05:00','2026-04-16 18:00:00',0,NULL),(25,4,'2026-04-16 09:50:00','2026-04-16 18:00:00',1,NULL),(26,5,'2026-04-16 10:00:00','2026-04-16 19:00:00',0,NULL),(27,6,'2026-04-16 09:00:00','2026-04-16 18:00:00',0,NULL),(28,8,'2026-04-16 09:00:00','2026-04-16 18:00:00',0,NULL),(29,9,'2026-04-16 09:00:00','2026-04-16 18:00:00',0,NULL),(30,11,'2026-04-16 10:00:00','2026-04-16 19:00:00',0,NULL),(31,12,'2026-04-16 09:00:00','2026-04-16 18:00:00',0,NULL),(32,3,'2026-04-17 09:00:00','2026-04-17 18:00:00',0,NULL),(33,5,'2026-04-17 10:00:00','2026-04-17 19:00:00',0,NULL),(34,7,'2026-04-17 09:00:00','2026-04-17 17:45:00',0,NULL),(35,8,'2026-04-17 09:00:00','2026-04-17 18:00:00',0,NULL),(36,11,'2026-04-17 10:00:00','2026-04-17 19:00:00',0,NULL),(37,3,'2026-04-20 09:05:00','2026-04-20 18:00:00',0,NULL),(38,4,'2026-04-20 09:00:00','2026-04-20 18:00:00',0,NULL),(39,5,'2026-04-20 10:10:00','2026-04-20 19:00:00',0,NULL),(40,6,'2026-04-20 09:00:00','2026-04-20 18:00:00',0,NULL),(41,7,'2026-04-20 09:00:00','2026-04-20 18:00:00',0,NULL),(42,8,'2026-04-20 09:00:00','2026-04-20 18:00:00',0,NULL),(43,9,'2026-04-20 09:55:00','2026-04-20 18:00:00',1,NULL),(44,10,'2026-04-20 09:00:00','2026-04-20 18:00:00',0,NULL),(45,11,'2026-04-20 10:00:00','2026-04-20 19:00:00',0,NULL),(46,12,'2026-04-20 09:00:00','2026-04-20 18:00:00',0,NULL),(47,13,'2026-04-20 10:00:00','2026-04-20 19:00:00',0,NULL),(48,3,'2026-04-21 09:00:00','2026-04-21 18:00:00',0,NULL),(49,4,'2026-04-21 09:00:00','2026-04-21 18:00:00',0,NULL),(50,5,'2026-04-21 10:00:00','2026-04-21 19:00:00',0,NULL),(51,6,'2026-04-21 09:00:00','2026-04-21 18:00:00',0,NULL),(52,7,'2026-04-21 09:00:00','2026-04-21 18:00:00',0,NULL),(53,8,'2026-04-21 09:00:00','2026-04-21 18:00:00',0,NULL),(54,9,'2026-04-21 09:00:00','2026-04-21 18:00:00',0,NULL),(55,10,'2026-04-21 09:00:00','2026-04-21 18:00:00',0,NULL),(56,11,'2026-04-21 10:00:00','2026-04-21 19:00:00',0,NULL),(57,13,'2026-04-21 10:00:00','2026-04-21 19:00:00',0,NULL),(58,3,'2026-04-22 09:00:00','2026-04-22 18:00:00',0,NULL),(59,5,'2026-04-22 10:00:00','2026-04-22 19:00:00',0,NULL),(60,6,'2026-04-22 09:00:00','2026-04-22 18:00:00',0,NULL),(61,8,'2026-04-22 09:00:00','2026-04-22 18:00:00',0,NULL),(62,9,'2026-04-22 09:00:00','2026-04-22 18:00:00',0,NULL),(63,11,'2026-04-22 10:00:00','2026-04-22 19:00:00',0,NULL),(64,12,'2026-04-22 09:00:00','2026-04-22 18:00:00',0,NULL),(65,3,'2026-04-23 09:00:00','2026-04-23 18:00:00',0,NULL),(66,4,'2026-04-23 09:20:00','2026-04-23 18:00:00',0,NULL),(67,5,'2026-04-23 10:00:00','2026-04-23 19:00:00',0,NULL),(68,6,'2026-04-23 09:00:00','2026-04-23 18:00:00',0,NULL),(69,7,'2026-04-23 09:00:00','2026-04-23 18:00:00',0,NULL),(70,8,'2026-04-23 09:00:00','2026-04-23 18:00:00',0,NULL),(71,9,'2026-04-23 09:00:00','2026-04-23 18:00:00',0,NULL),(72,10,'2026-04-23 09:00:00','2026-04-23 18:00:00',0,NULL),(73,11,'2026-04-23 10:00:00','2026-04-23 19:00:00',0,NULL),(74,13,'2026-04-23 10:00:00','2026-04-23 19:00:00',0,NULL),(75,3,'2026-04-24 09:00:00','2026-04-24 18:00:00',0,NULL),(76,5,'2026-04-24 10:00:00','2026-04-24 19:00:00',0,NULL),(77,6,'2026-04-24 09:00:00','2026-04-24 18:00:00',0,NULL),(78,8,'2026-04-24 09:00:00','2026-04-24 18:00:00',0,NULL),(79,11,'2026-04-24 10:00:00','2026-04-24 19:00:00',0,NULL),(80,3,'2026-04-27 09:05:00','2026-04-27 18:00:00',0,NULL),(81,4,'2026-04-27 09:00:00','2026-04-27 18:00:00',0,NULL),(82,5,'2026-04-27 10:00:00','2026-04-27 19:00:00',0,NULL),(83,6,'2026-04-27 09:00:00','2026-04-27 18:00:00',0,NULL),(84,7,'2026-04-27 09:00:00','2026-04-27 18:00:00',0,NULL),(85,8,'2026-04-27 08:58:00','2026-04-27 18:00:00',0,NULL),(86,9,'2026-04-27 09:30:00','2026-04-27 18:00:00',0,NULL),(87,10,'2026-04-27 09:00:00','2026-04-27 18:00:00',0,NULL),(88,11,'2026-04-27 10:00:00','2026-04-27 19:00:00',0,NULL),(89,12,'2026-04-27 09:00:00','2026-04-27 18:00:00',0,NULL),(90,13,'2026-04-27 10:05:00','2026-04-27 19:00:00',0,NULL),(91,14,'2026-04-27 09:00:00','2026-04-27 18:00:00',0,NULL),(92,3,'2026-04-28 09:00:00','2026-04-28 18:10:00',0,NULL),(93,4,'2026-04-28 09:00:00','2026-04-28 18:00:00',0,NULL),(94,5,'2026-04-28 10:00:00','2026-04-28 19:00:00',0,NULL),(95,6,'2026-04-28 09:00:00','2026-04-28 18:00:00',0,NULL),(96,7,'2026-04-28 09:00:00','2026-04-28 18:00:00',0,NULL),(97,8,'2026-04-28 09:00:00','2026-04-28 18:00:00',0,NULL),(98,9,'2026-04-28 09:00:00','2026-04-28 18:00:00',0,NULL),(99,10,'2026-04-28 09:00:00','2026-04-28 18:00:00',0,NULL),(100,11,'2026-04-28 10:00:00','2026-04-28 19:00:00',0,NULL),(101,12,'2026-04-28 09:00:00','2026-04-28 18:00:00',0,NULL),(102,13,'2026-04-28 10:00:00','2026-04-28 19:00:00',0,NULL),(103,3,'2026-04-29 09:10:00','2026-04-29 18:00:00',0,NULL),(104,5,'2026-04-29 10:00:00','2026-04-29 19:00:00',0,NULL),(105,6,'2026-04-29 09:00:00','2026-04-29 18:00:00',0,NULL),(106,7,'2026-04-29 09:00:00','2026-04-29 18:00:00',0,NULL),(107,8,'2026-04-29 09:00:00','2026-04-29 18:00:00',0,NULL),(108,11,'2026-04-29 10:00:00','2026-04-29 19:00:00',0,NULL),(109,13,'2026-04-29 10:00:00','2026-04-29 19:00:00',0,NULL),(110,14,'2026-04-29 09:00:00','2026-04-29 18:00:00',0,NULL),(111,3,'2026-04-30 09:00:00','2026-04-30 18:00:00',0,NULL),(112,4,'2026-04-30 09:40:00','2026-04-30 18:00:00',1,NULL),(113,5,'2026-04-30 10:00:00','2026-04-30 19:00:00',0,NULL),(114,6,'2026-04-30 09:00:00','2026-04-30 18:00:00',0,NULL),(115,8,'2026-04-30 09:00:00','2026-04-30 18:00:00',0,NULL),(116,9,'2026-04-30 09:00:00','2026-04-30 18:00:00',0,NULL),(117,10,'2026-04-30 09:00:00','2026-04-30 18:00:00',0,NULL),(118,11,'2026-04-30 10:00:00','2026-04-30 19:00:00',0,NULL),(119,12,'2026-04-30 09:00:00','2026-04-30 18:00:00',0,NULL),(120,3,'2026-05-04 09:05:00','2026-05-04 18:00:00',0,NULL),(121,4,'2026-05-04 09:00:00','2026-05-04 18:00:00',0,NULL),(122,5,'2026-05-04 10:00:00','2026-05-04 19:00:00',0,NULL),(123,6,'2026-05-04 09:00:00','2026-05-04 18:00:00',0,NULL),(124,7,'2026-05-04 09:00:00','2026-05-04 18:00:00',0,NULL),(125,8,'2026-05-04 09:00:00','2026-05-04 18:00:00',0,NULL),(126,9,'2026-05-04 09:50:00','2026-05-04 18:00:00',1,NULL),(127,10,'2026-05-04 09:00:00','2026-05-04 18:00:00',0,NULL),(128,11,'2026-05-04 10:00:00','2026-05-04 19:00:00',0,NULL),(129,12,'2026-05-04 09:00:00','2026-05-04 18:00:00',0,NULL),(130,13,'2026-05-04 10:00:00','2026-05-04 19:00:00',0,NULL),(131,14,'2026-05-04 09:00:00','2026-05-04 18:00:00',0,NULL),(132,15,'2026-05-04 09:00:00','2026-05-04 18:00:00',0,NULL),(133,3,'2026-05-05 09:00:00','2026-05-05 18:00:00',0,NULL),(134,4,'2026-05-05 09:00:00','2026-05-05 18:00:00',0,NULL),(135,5,'2026-05-05 10:00:00','2026-05-05 19:00:00',0,NULL),(136,6,'2026-05-05 09:00:00','2026-05-05 18:00:00',0,NULL),(137,7,'2026-05-05 09:00:00','2026-05-05 18:00:00',0,NULL),(138,8,'2026-05-05 09:00:00','2026-05-05 18:00:00',0,NULL),(139,9,'2026-05-05 09:00:00','2026-05-05 18:00:00',0,NULL),(140,10,'2026-05-05 09:00:00','2026-05-05 18:00:00',0,NULL),(141,11,'2026-05-05 10:00:00','2026-05-05 19:00:00',0,NULL),(142,12,'2026-05-05 09:00:00','2026-05-05 18:00:00',0,NULL),(143,13,'2026-05-05 10:00:00','2026-05-05 19:00:00',0,NULL),(144,14,'2026-05-05 09:00:00','2026-05-05 18:00:00',0,NULL),(145,3,'2026-05-06 09:10:00','2026-05-06 18:00:00',0,NULL),(146,5,'2026-05-06 10:00:00','2026-05-06 19:00:00',0,NULL),(147,6,'2026-05-06 09:00:00','2026-05-06 18:00:00',0,NULL),(148,7,'2026-05-06 09:00:00','2026-05-06 18:00:00',0,NULL),(149,8,'2026-05-06 09:00:00','2026-05-06 18:00:00',0,NULL),(150,11,'2026-05-06 10:00:00','2026-05-06 19:00:00',0,NULL),(151,12,'2026-05-06 09:00:00','2026-05-06 18:00:00',0,NULL),(152,13,'2026-05-06 10:00:00','2026-05-06 19:00:00',0,NULL),(153,3,'2026-05-07 09:00:00','2026-05-07 18:00:00',0,NULL),(154,4,'2026-05-07 09:30:00','2026-05-07 18:00:00',0,NULL),(155,5,'2026-05-07 10:00:00','2026-05-07 19:00:00',0,NULL),(156,6,'2026-05-07 09:00:00','2026-05-07 18:00:00',0,NULL),(157,8,'2026-05-07 09:00:00','2026-05-07 18:00:00',0,NULL),(158,9,'2026-05-07 09:00:00','2026-05-07 18:00:00',0,NULL),(159,10,'2026-05-07 09:00:00','2026-05-07 18:00:00',0,NULL),(160,11,'2026-05-07 10:00:00','2026-05-07 19:00:00',0,NULL),(161,12,'2026-05-07 09:00:00','2026-05-07 18:00:00',0,NULL),(162,13,'2026-05-07 10:00:00','2026-05-07 19:00:00',0,NULL),(163,14,'2026-05-07 09:00:00','2026-05-07 18:00:00',0,NULL),(164,15,'2026-05-07 09:00:00','2026-05-07 18:00:00',0,NULL),(165,3,'2026-05-08 09:00:00','2026-05-08 18:00:00',0,NULL),(166,5,'2026-05-08 10:00:00','2026-05-08 19:00:00',0,NULL),(167,6,'2026-05-08 09:00:00','2026-05-08 18:00:00',0,NULL),(168,7,'2026-05-08 09:00:00','2026-05-08 18:00:00',0,NULL),(169,8,'2026-05-08 09:00:00','2026-05-08 18:00:00',0,NULL),(170,11,'2026-05-08 10:00:00','2026-05-08 19:00:00',0,NULL),(171,3,'2026-05-10 09:05:00',NULL,0,NULL),(172,4,'2026-05-10 09:32:00',NULL,1,NULL),(173,5,'2026-05-10 10:01:00',NULL,0,NULL),(174,8,'2026-05-10 08:58:00',NULL,0,NULL),(175,9,'2026-05-10 09:45:00',NULL,1,NULL),(176,11,'2026-05-10 10:02:00',NULL,0,NULL),(177,7,'2026-05-10 01:28:29',NULL,0,NULL),(178,7,'2026-05-10 01:28:34',NULL,0,NULL),(179,7,'2026-05-10 01:28:34',NULL,0,NULL),(180,7,'2026-05-10 01:28:34',NULL,0,NULL),(181,7,'2026-05-10 01:28:34',NULL,0,NULL),(182,7,'2026-05-10 01:28:35',NULL,0,NULL),(183,7,'2026-05-16 05:07:57','2026-05-16 05:08:01',0,NULL);
/*!40000 ALTER TABLE `attendance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `benefits`
--

DROP TABLE IF EXISTS `benefits`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `benefits` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Название льготы',
  `description` text COLLATE utf8mb4_unicode_ci COMMENT 'Описание льготы',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `benefits`
--

LOCK TABLES `benefits` WRITE;
/*!40000 ALTER TABLE `benefits` DISABLE KEYS */;
/*!40000 ALTER TABLE `benefits` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `change_logs`
--

DROP TABLE IF EXISTS `change_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `change_logs` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned DEFAULT NULL COMMENT 'Пользователь, выполнивший операцию',
  `changed_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Дата и время события',
  `table_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Название изменённой таблицы',
  `record_id` int unsigned NOT NULL COMMENT 'ID изменённой записи',
  `field_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Название изменённого поля',
  `old_value` text COLLATE utf8mb4_unicode_ci COMMENT 'Прежнее значение',
  `new_value` text COLLATE utf8mb4_unicode_ci COMMENT 'Новое значение',
  PRIMARY KEY (`id`),
  KEY `idx_cl_table` (`table_name`),
  KEY `idx_cl_date` (`changed_at`),
  KEY `idx_cl_user` (`user_id`),
  CONSTRAINT `fk_cl_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `change_logs`
--

LOCK TABLES `change_logs` WRITE;
/*!40000 ALTER TABLE `change_logs` DISABLE KEYS */;
INSERT INTO `change_logs` VALUES (1,1,'2026-05-10 01:13:56','vacation_requests',7,'created',NULL,'2026-05-11 – 2006-05-20'),(2,1,'2026-05-10 01:20:55','vacation_requests',7,'status','pending','rejected'),(3,1,'2026-05-10 01:29:45','vacation_requests',1,'status','pending','approved'),(4,1,'2026-05-10 01:29:47','vacation_requests',6,'status','pending','rejected'),(5,1,'2026-05-10 01:29:48','vacation_requests',2,'status','pending','rejected'),(6,1,'2026-05-14 00:35:17','employees',16,'fire_date','','Thu May 14 2026 00:00:00 GMT+0300 (Москва, стандартное время)'),(7,1,'2026-05-14 18:42:50','employees',17,'fire_date','','Thu May 14 2026 00:00:00 GMT+0300 (Москва, стандартное время)'),(8,1,'2026-05-14 18:55:09','employees',7,'birth_date','Tue Jun 14 1983 01:00:00 GMT+0400 (Москва, летнее время)','Sat May 14 1983 01:00:00 GMT+0400 (Москва, летнее время)'),(9,1,'2026-05-14 19:12:14','users',2,'is_active','0','1'),(10,1,'2026-05-14 19:12:20','users',2,'is_active','1','0'),(11,1,'2026-05-16 05:07:57','attendance',183,'check_in',NULL,'2026-05-16T02:07:57.521Z'),(12,1,'2026-05-16 05:08:01','attendance',183,'check_out',NULL,'2026-05-16T02:08:01.996Z'),(13,1,'2026-05-16 05:11:09','vacation_requests',8,'status','','pending'),(14,1,'2026-05-16 05:11:09','vacation_requests',8,'start_date','','2026-05-15'),(15,1,'2026-05-16 05:11:09','vacation_requests',8,'end_date','','2026-05-28'),(16,1,'2026-05-16 05:11:09','vacation_requests',8,'type','','Ежегодный отпуск'),(17,1,'2026-05-16 05:30:13','users',2,'is_active','0','1'),(18,1,'2026-05-16 05:30:14','users',2,'is_active','1','0');
/*!40000 ALTER TABLE `change_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `departments`
--

DROP TABLE IF EXISTS `departments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `departments` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Название отдела',
  `description` text COLLATE utf8mb4_unicode_ci COMMENT 'Краткое описание',
  `parent_id` int unsigned DEFAULT NULL COMMENT 'Родительский отдел (иерархия)',
  `created_at` date NOT NULL DEFAULT (curdate()) COMMENT 'Дата создания',
  `is_active` tinyint(1) NOT NULL DEFAULT '1' COMMENT '1 — активен, 0 — ликвидирован',
  `head_id` int unsigned DEFAULT NULL COMMENT 'Руководитель отдела',
  PRIMARY KEY (`id`),
  KEY `fk_dept_parent` (`parent_id`),
  KEY `fk_dept_head` (`head_id`),
  CONSTRAINT `fk_dept_head` FOREIGN KEY (`head_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_dept_parent` FOREIGN KEY (`parent_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `departments`
--

LOCK TABLES `departments` WRITE;
/*!40000 ALTER TABLE `departments` DISABLE KEYS */;
INSERT INTO `departments` VALUES (1,'Руководство','Топ-менеджмент компании',NULL,'2026-05-10',1,1),(2,'IT-отдел','Разработка и поддержка ИТ-систем',NULL,'2026-05-10',1,3),(3,'Бухгалтерия','Финансовый учёт и отчётность',NULL,'2026-05-10',1,6),(4,'Отдел продаж','Работа с клиентами и продажи',NULL,'2026-05-10',1,8),(5,'HR-отдел','Управление персоналом',NULL,'2026-05-10',1,2),(6,'Команда фронтенда','Frontend-разработка',2,'2026-05-14',1,NULL),(7,'Команда бэкенда','Backend-разработка',2,'2026-05-14',1,NULL);
/*!40000 ALTER TABLE `departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employee_benefits`
--

DROP TABLE IF EXISTS `employee_benefits`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employee_benefits` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `employee_id` int unsigned NOT NULL COMMENT 'Сотрудник',
  `benefit_id` int unsigned NOT NULL COMMENT 'Льгота',
  `start_date` date NOT NULL COMMENT 'Дата начала предоставления',
  `end_date` date DEFAULT NULL COMMENT 'Дата окончания (NULL — бессрочно)',
  PRIMARY KEY (`id`),
  KEY `fk_eb_benefit` (`benefit_id`),
  KEY `idx_eb_employee` (`employee_id`),
  CONSTRAINT `fk_eb_benefit` FOREIGN KEY (`benefit_id`) REFERENCES `benefits` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_eb_employee` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employee_benefits`
--

LOCK TABLES `employee_benefits` WRITE;
/*!40000 ALTER TABLE `employee_benefits` DISABLE KEYS */;
/*!40000 ALTER TABLE `employee_benefits` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `employees`
--

DROP TABLE IF EXISTS `employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employees` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `last_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Фамилия',
  `first_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Имя',
  `middle_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Отчество',
  `birth_date` date DEFAULT NULL,
  `gender` enum('M','F') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Пол: M — мужской, F — женский',
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Номер телефона',
  `email` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Электронная почта',
  `inn` varchar(12) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `snils` varchar(14) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hire_date` date NOT NULL COMMENT 'Дата трудоустройства',
  `fire_date` date DEFAULT NULL COMMENT 'Дата увольнения (NULL — работает)',
  `department_id` int unsigned DEFAULT NULL COMMENT 'Отдел сотрудника',
  `position_id` int unsigned DEFAULT NULL COMMENT 'Должность сотрудника',
  `photo` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Путь к фото',
  PRIMARY KEY (`id`),
  KEY `idx_emp_dept` (`department_id`),
  KEY `idx_emp_position` (`position_id`),
  KEY `idx_emp_name` (`last_name`,`first_name`),
  CONSTRAINT `fk_emp_dept` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_emp_position` FOREIGN KEY (`position_id`) REFERENCES `positions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `employees`
--

LOCK TABLES `employees` WRITE;
/*!40000 ALTER TABLE `employees` DISABLE KEYS */;
INSERT INTO `employees` VALUES (1,'Иванов','Алексей','Сергеевич','1980-03-15','M','+7-900-100-01-01','ivanov@company.ru','771234567890','001-234-567 89','2015-01-10',NULL,1,1,NULL),(2,'Петрова','Мария','Николаевна','1985-07-22','F','+7-900-100-01-02','petrova@company.ru','771234567891','001-234-567 90','2017-03-15',NULL,5,2,NULL),(3,'Сидоров','Дмитрий','Андреевич','1990-11-08','M','+7-900-100-01-03','sidorov@company.ru','771234567892','001-234-567 91','2019-06-01',NULL,2,4,NULL),(4,'Козлова','Елена','Владимировна','1988-04-30','F','+7-900-100-01-04','kozlova@company.ru','771234567893','001-234-567 92','2018-09-12',NULL,2,5,NULL),(5,'Новиков','Артём','Павлович','1992-12-19','M','+7-900-100-01-05','novikov@company.ru','771234567894','001-234-567 93','2020-02-03',NULL,2,5,NULL),(6,'Морозова','Ольга','Игоревна','1987-09-05','F','+7-900-100-01-06','morozova@company.ru','771234567895','001-234-567 94','2018-11-20',NULL,3,6,NULL),(7,'Волков','Сергей','Михайлович','1983-05-14','M','+7-900-100-01-07','volkov@company.ru','771234567896','001-234-567 95','2016-04-08',NULL,3,7,NULL),(8,'Лебедева','Наталья','Александровна','1991-02-27','F','+7-900-100-01-08','lebedeva@company.ru','771234567897','001-234-567 96','2020-07-15',NULL,4,8,NULL),(9,'Захаров','Николай','Олегович','1986-08-11','M','+7-900-100-01-09','zakharov@company.ru','771234567898','001-234-567 97','2017-12-01',NULL,4,8,NULL),(10,'Соколова','Анна','Дмитриевна','1993-01-23','F','+7-900-100-01-10','sokolova@company.ru','771234567899','001-234-567 98','2021-04-19',NULL,4,8,NULL),(11,'Попов','Игорь','Вячеславович','1984-10-07','M','+7-900-100-01-11','popov@company.ru','771234567900','001-234-567 99','2016-08-22',NULL,2,9,NULL),(12,'Фёдорова','Светлана','Борисовна','1989-05-16','F','+7-900-100-01-12','fedorova@company.ru','771234567901','001-234-568 00','2019-01-14',NULL,5,11,NULL),(13,'Михайлов','Андрей','Юрьевич','1994-03-09','M','+7-900-100-01-13','mikhailov@company.ru','771234567902','001-234-568 01','2022-03-01',NULL,2,5,NULL),(14,'Никитина','Татьяна','Романовна','1990-07-18','F','+7-900-100-01-14','nikitina@company.ru','771234567903','001-234-568 02','2020-10-05',NULL,3,10,NULL),(15,'Орлов','Павел','Константинович','1982-12-28','M','+7-900-100-01-15','orlov@company.ru','771234567904','001-234-568 03','2015-06-30',NULL,4,3,NULL),(16,'Кириллов','Кирилл','Олегович','2000-11-11','M','+79999999999','dead@yandex.ru','123412412312','123-123-123 12','2026-05-13','2026-05-14',2,5,'/uploads/photos/16_1778708077824.jpg'),(17,'Дедюхин','Денис','Олегович','2000-11-11','M','+79966454545','dnis@gmail.com','123123321312','123-123-123 12','2026-05-14','2026-05-14',4,7,NULL);
/*!40000 ALTER TABLE `employees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL COMMENT 'Получатель уведомления',
  `type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Тип уведомления',
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Текст уведомления',
  `is_read` tinyint(1) NOT NULL DEFAULT '0' COMMENT '0 — не прочитано, 1 — прочитано',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notif_user` (`user_id`),
  KEY `idx_notif_is_read` (`is_read`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,1,'info','Новая заявка на отпуск от Козловой Е.В. (15–28 мая)',1,'2026-05-09 23:08:43'),(2,1,'info','Новая заявка на отпуск от Захарова Н.О. (1–14 июня)',1,'2026-05-09 20:08:43'),(3,1,'warning','Козлова Е.В. опоздала сегодня на 32 минуты',1,'2026-05-09 19:08:43'),(4,1,'warning','Захаров Н.О. опоздал сегодня на 45 минут',1,'2026-05-09 18:08:43'),(5,1,'info','Новая заявка на отпуск от Михайлова А.Ю. (20 мая – 2 июня)',1,'2026-05-09 13:08:43'),(6,1,'success','Заявка Волкова С.М. на отпуск согласована',1,'2026-05-09 01:08:43'),(7,1,'success','Заявка Морозовой О.И. на отпуск согласована',1,'2026-05-08 01:08:43'),(8,1,'info','Добавлен новый сотрудник: Михайлов Андрей Юрьевич',1,'2026-05-06 01:08:43'),(9,1,'user_created','Создан новый пользователь: Дедюхин Денис (логин: dedyuhin, роль: employee)',1,'2026-05-14 18:41:01'),(10,1,'birthday','Сегодня день рождения у Волков Сергей Михайлович (отдел: Бухгалтерия, 43 лет)',1,'2026-05-14 18:55:11'),(11,1,'birthday','Сегодня день рождения у Фёдорова Светлана Борисовна (отдел: HR-отдел, 37 лет)',1,'2026-05-16 05:02:38'),(12,1,'vacation_new','Захаров Н.О. подал заявку на отпуск с 15.05.2026 по 28.05.2026',1,'2026-05-16 05:11:09');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `positions`
--

DROP TABLE IF EXISTS `positions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `positions` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Название должности',
  `description` text COLLATE utf8mb4_unicode_ci COMMENT 'Описание обязанностей',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `positions`
--

LOCK TABLES `positions` WRITE;
/*!40000 ALTER TABLE `positions` DISABLE KEYS */;
INSERT INTO `positions` VALUES (1,'Генеральный директор',NULL),(2,'Директор по персоналу',NULL),(3,'Руководитель отдела',NULL),(4,'Старший разработчик',NULL),(5,'Разработчик',NULL),(6,'Главный бухгалтер',NULL),(7,'Бухгалтер',NULL),(8,'Менеджер по продажам',NULL),(9,'Системный администратор',NULL),(10,'Аналитик данных',NULL),(11,'Специалист по кадрам',NULL);
/*!40000 ALTER TABLE `positions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Название роли',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_roles_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'admin'),(4,'employee'),(2,'hr'),(3,'manager');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_roles`
--

DROP TABLE IF EXISTS `user_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_roles` (
  `user_id` int unsigned NOT NULL,
  `role_id` int unsigned NOT NULL,
  PRIMARY KEY (`user_id`,`role_id`),
  KEY `fk_ur_role` (`role_id`),
  CONSTRAINT `fk_ur_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_ur_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_roles`
--

LOCK TABLES `user_roles` WRITE;
/*!40000 ALTER TABLE `user_roles` DISABLE KEYS */;
INSERT INTO `user_roles` VALUES (1,1),(2,4),(3,4);
/*!40000 ALTER TABLE `user_roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `login` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Логин для входа',
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Хеш пароля (bcrypt/argon2)',
  `employee_id` int unsigned DEFAULT NULL COMMENT 'Связанный сотрудник',
  `is_active` tinyint(1) NOT NULL DEFAULT '1' COMMENT 'Статус учётной записи',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `failed_attempts` int NOT NULL DEFAULT '0',
  `locked_until` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_login` (`login`),
  KEY `fk_user_employee` (`employee_id`),
  CONSTRAINT `fk_user_employee` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'admin','$2a$12$Tg6ofeVt75ZEW5s46QZyGuk1EVmC77PKy4/lTf/YkQ.LCVZBLO3ty',1,1,'2026-05-10 01:08:43',0,NULL),(2,'kirillov','$2a$12$ObGYLSIWyhZXnvl6PIHCZ.SBorR/ryTVzGNv3l2882SBZv41tomIa',16,0,'2026-05-14 00:33:23',0,NULL),(3,'dedyuhin','$2a$12$FiyN5qEW8bZk8/f4aaNRUe.x4G.1I7M2KKObXEH5dQaeKBFx2xQf.',17,0,'2026-05-14 18:41:01',0,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vacation_requests`
--

DROP TABLE IF EXISTS `vacation_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vacation_requests` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `employee_id` int unsigned NOT NULL COMMENT 'Сотрудник-заявитель',
  `start_date` date NOT NULL COMMENT 'Дата начала отпуска',
  `end_date` date NOT NULL COMMENT 'Дата окончания отпуска',
  `type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Тип отпуска',
  `status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending' COMMENT 'Статус заявки',
  `approved_by` int unsigned DEFAULT NULL COMMENT 'Кто согласовал (ссылка на employees)',
  `comment` text COLLATE utf8mb4_unicode_ci COMMENT 'Комментарий согласующего',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_vr_approver` (`approved_by`),
  KEY `idx_vr_employee` (`employee_id`),
  KEY `idx_vr_status` (`status`),
  CONSTRAINT `fk_vr_approver` FOREIGN KEY (`approved_by`) REFERENCES `employees` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_vr_employee` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vacation_requests`
--

LOCK TABLES `vacation_requests` WRITE;
/*!40000 ALTER TABLE `vacation_requests` DISABLE KEYS */;
INSERT INTO `vacation_requests` VALUES (1,4,'2026-05-15','2026-05-28','Ежегодный отпуск','approved',1,'Прошу согласовать отпуск','2026-05-08 11:00:00'),(2,9,'2026-06-01','2026-06-14','Ежегодный отпуск','rejected',1,NULL,'2026-05-09 09:30:00'),(3,6,'2026-03-03','2026-03-14','Ежегодный отпуск','approved',1,NULL,'2026-02-20 10:00:00'),(4,7,'2026-04-05','2026-04-11','Без сохранения зарплаты','approved',1,NULL,'2026-03-25 14:30:00'),(5,10,'2026-02-10','2026-02-21','Учебный отпуск','approved',1,NULL,'2026-02-01 09:15:00'),(6,13,'2026-05-20','2026-06-02','Ежегодный отпуск','rejected',1,'Семейные обстоятельства','2026-05-09 16:00:00'),(7,7,'2026-05-11','2006-05-20','Ежегодный отпуск','rejected',1,'123','2026-05-10 01:13:56'),(8,9,'2026-05-15','2026-05-28','Ежегодный отпуск','pending',NULL,NULL,'2026-05-16 05:11:09');
/*!40000 ALTER TABLE `vacation_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `work_schedules`
--

DROP TABLE IF EXISTS `work_schedules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `work_schedules` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `department_id` int unsigned DEFAULT NULL COMMENT 'Отдел (NULL — общий график)',
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Название графика',
  `start_time` time NOT NULL COMMENT 'Начало рабочего дня',
  `end_time` time NOT NULL COMMENT 'Конец рабочего дня',
  PRIMARY KEY (`id`),
  KEY `fk_ws_dept` (`department_id`),
  CONSTRAINT `fk_ws_dept` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `work_schedules`
--

LOCK TABLES `work_schedules` WRITE;
/*!40000 ALTER TABLE `work_schedules` DISABLE KEYS */;
INSERT INTO `work_schedules` VALUES (1,NULL,'Стандартный 9-18','09:00:00','18:00:00'),(2,2,'IT-гибкий 10-19','10:00:00','19:00:00');
/*!40000 ALTER TABLE `work_schedules` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-05-16  7:44:45
