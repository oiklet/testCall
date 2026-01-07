CREATE TABLE `autoMessageSettings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`messageType` varchar(50) NOT NULL,
	`messageContent` text NOT NULL,
	`isEnabled` int NOT NULL DEFAULT 1,
	`lastExecutedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `autoMessageSettings_id` PRIMARY KEY(`id`),
	CONSTRAINT `autoMessageSettings_messageType_unique` UNIQUE(`messageType`)
);
--> statement-breakpoint
CREATE TABLE `kakaoMessages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`messageType` enum('manual','auto_expiring') NOT NULL,
	`recipientType` varchar(50) NOT NULL,
	`recipientIds` text NOT NULL,
	`recipientCount` int NOT NULL,
	`messageContent` text NOT NULL,
	`status` enum('pending','sent','failed') NOT NULL DEFAULT 'pending',
	`sentAt` timestamp,
	`sentBy` varchar(100),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `kakaoMessages_id` PRIMARY KEY(`id`)
);
