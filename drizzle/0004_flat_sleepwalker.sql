CREATE TABLE `membershipExtensions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`memberId` int NOT NULL,
	`membershipId` int NOT NULL,
	`productId` int,
	`productName` varchar(100) NOT NULL,
	`extensionDays` int NOT NULL,
	`price` int NOT NULL,
	`previousEndDate` date NOT NULL,
	`newEndDate` date NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `membershipExtensions_id` PRIMARY KEY(`id`)
);
