CREATE TABLE `clients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(128) NOT NULL,
	`clientName` varchar(255) NOT NULL,
	`ghlLocationId` varchar(128) NOT NULL,
	`ghlApiToken` varchar(255) NOT NULL,
	`avgRevenuePerAppointment` int NOT NULL DEFAULT 350,
	`timezone` varchar(64) NOT NULL DEFAULT 'America/Denver',
	`accessCode` varchar(128),
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clients_id` PRIMARY KEY(`id`),
	CONSTRAINT `clients_slug_unique` UNIQUE(`slug`)
);
