CREATE TABLE `membershipProducts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(100) NOT NULL,
	`durationDays` int NOT NULL,
	`price` int NOT NULL,
	`originalPrice` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `membershipProducts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `memberships` ADD `productId` int;--> statement-breakpoint
ALTER TABLE `memberships` ADD `status` enum('active','on_hold') DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE `memberships` ADD `holdDaysRemaining` int;