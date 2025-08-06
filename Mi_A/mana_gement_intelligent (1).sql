-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: localhost
-- Generation Time: Aug 06, 2025 at 01:15 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `mana_gement_intelligent`
--

-- --------------------------------------------------------

--
-- Table structure for table `admins`
--

CREATE TABLE `admins` (
  `admin_id` int(11) NOT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','manager') NOT NULL DEFAULT 'admin',
  `phone` varchar(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `admins`
--

INSERT INTO `admins` (`admin_id`, `username`, `password`, `role`, `phone`) VALUES
(4, 'Herve', '$2b$10$RIGj5r7vMA.qbYjziKs1uOH/dhZeILWkoSr5zV98p9Ncdinir5sxS', 'manager', '0795080659'),
(5, 'general', '$2b$10$JduNSaZHNGB0gB13pxYW8eWJZFGtdS62dzJQF9YszuAx/V7JlxtUa', 'manager', '0787435079'),
(6, 'Herve1', '$2b$10$J3cnViTQNI96yrIrYL4KI.UhtcLSpCMKTrIHSLnqEWJedhtjgL.TG', 'admin', '0783495170'),
(7, 'mutoni', '$2b$10$bq6Fpksn8ViH0mYf/TrQ2.0wVaaVTJOC27U2pUmWN5Sw/yzyNkB56', 'admin', '+250788931080'),
(8, 'gadine', '$2b$10$gS04hD3rXVepeqXl7p8.eOuZNmO8bMM9lMA/dWcdA0xzGT2dhtgL.', 'manager', '0790684631');

-- --------------------------------------------------------

--
-- Table structure for table `deposit_requests`
--

CREATE TABLE `deposit_requests` (
  `Id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `phone` int(15) NOT NULL,
  `amount` decimal(15,0) NOT NULL,
  `requested_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `notif_id` int(11) NOT NULL,
  `sender` varchar(100) NOT NULL,
  `receiver` varchar(100) NOT NULL,
  `message` text NOT NULL,
  `time_sent` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`notif_id`, `sender`, `receiver`, `message`, `time_sent`) VALUES
(1, 'System Manager', '15', 'Your withdrawal request of 12,400 RWF has been approved. The funds will be transferred to 0795080659 shortly.', '2025-07-26 08:07:18');

-- --------------------------------------------------------

--
-- Table structure for table `transactions`
--

CREATE TABLE `transactions` (
  `trans_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `type` enum('deposit','withdraw') NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `status` enum('pending','completed','declined') DEFAULT 'pending',
  `timestamp` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `email` varchar(255) NOT NULL,
  `id_number` varchar(20) DEFAULT NULL,
  `reg_number` varchar(20) DEFAULT NULL,
  `college` varchar(100) DEFAULT NULL,
  `faculty` varchar(100) DEFAULT NULL,
  `profile_image` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `balance` decimal(10,2) DEFAULT 0.00,
  `status` enum('active','inactive') DEFAULT 'active',
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `name`, `phone`, `email`, `id_number`, `reg_number`, `college`, `faculty`, `profile_image`, `password`, `balance`, `status`, `created_at`) VALUES
(3, 'mutoni', '0788931080', '', NULL, NULL, NULL, NULL, NULL, '$2b$10$S9iPsRI78R82w./h1QII4eOuNenWq.8m2G6KIe0.AP5vtBCssAjFS', 0.00, 'active', '2025-07-13 13:23:25'),
(15, 'ISHAMI DUSHIME Herve', '0795080659', '', NULL, NULL, NULL, NULL, NULL, '$2b$10$h6VONPMeFXneShqcezEXqe.pYo1khG6ST7ZWP2nXWH2fmwOVOaPaq', 0.00, 'active', '2025-07-15 12:11:37'),
(16, 'Weghost', '0787435079', '', NULL, NULL, NULL, NULL, NULL, '$2b$10$z8DZERe7r5Sf2Ecvk8TyOufMpqV098upKLumvJwO6BlutniHn0.re', 0.00, 'active', '2025-07-15 12:13:47'),
(17, 'Tricky', '0787435070', '', '23008956', '1233045', 'College of Education', 'Faculty of Science', '/uploads/profiles/72794191-3249-4246-8c43-a09b6156d579.jpeg', '$2b$10$02pSKaqtyJNCGqV2HmFm9u1FvpdFjF2FIRQ47VvQvB1k9TLGVapJe', 0.00, 'active', '2025-07-16 14:15:02'),
(18, 'mutoni', '0783495170', '', '1234567891', '+250788931080', 'College of Science and Technology', 'Faculty of Science', NULL, '$2b$10$b35QBdes47WvIQkEfS/rVe.C30TOMvAUhllW/t1MTG5OJN8eCjZgm', 0.00, 'active', '2025-07-25 14:11:47'),
(19, 'kayitesi', '250790684631', 'uwasechantal20008@gmail.com', '1234567890', '0788931080', 'College of Education', 'Faculty of Science', NULL, '$2b$10$goRnjpkvtozdqLJAYbtIXuGwvXZMhwE.SbgiVb0.vfvThnpwoz.Uq', 0.00, 'active', '2025-08-01 12:36:31'),
(21, 'gadine', '0785498400', 'gadineuwingabire@gmail.com', '0987652334567', '45456', 'College of Science and Technology', 'Faculty of Arts', NULL, '$2b$10$90aMeUGoGLE.aBBGW3SWJeYcuZRxgOYF7P2z3isJ8RgcYi2lDtzBS', 0.00, 'active', '2025-08-01 13:27:05');

-- --------------------------------------------------------

--
-- Table structure for table `withdraw_requests`
--

CREATE TABLE `withdraw_requests` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `phone` varchar(15) NOT NULL,
  `amount` int(255) NOT NULL,
  `message` text NOT NULL,
  `status` enum('pending','approved','rejected') DEFAULT 'pending',
  `request_type` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `withdraw_requests`
--

INSERT INTO `withdraw_requests` (`id`, `user_id`, `phone`, `amount`, `message`, `status`, `request_type`, `created_at`) VALUES
(1, 15, '0795080659', 0, 'Hy', 'pending', 'loan', '2025-07-15 13:24:26'),
(2, 15, '0795080659', 1200000, 'i want some loan', 'pending', 'loan', '2025-07-16 09:15:26'),
(3, 15, '0795080659', 0, '12400', 'approved', 'loan\r\n', '2025-07-16 11:35:02');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`admin_id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- Indexes for table `deposit_requests`
--
ALTER TABLE `deposit_requests`
  ADD PRIMARY KEY (`Id`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`notif_id`);

--
-- Indexes for table `transactions`
--
ALTER TABLE `transactions`
  ADD PRIMARY KEY (`trans_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `phone` (`phone`);

--
-- Indexes for table `withdraw_requests`
--
ALTER TABLE `withdraw_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admins`
--
ALTER TABLE `admins`
  MODIFY `admin_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `deposit_requests`
--
ALTER TABLE `deposit_requests`
  MODIFY `Id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `notif_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `transactions`
--
ALTER TABLE `transactions`
  MODIFY `trans_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `withdraw_requests`
--
ALTER TABLE `withdraw_requests`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `transactions`
--
ALTER TABLE `transactions`
  ADD CONSTRAINT `transactions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `withdraw_requests`
--
ALTER TABLE `withdraw_requests`
  ADD CONSTRAINT `withdraw_requests_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
