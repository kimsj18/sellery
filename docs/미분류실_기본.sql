CREATE TABLE `users` (
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`email`	VARCHAR(255)	NULL	COMMENT '이메일. 카카오 등 소셜 로그인은 안 줄 수도 있어 NULL',
	`password_hash`	VARCHAR(255)	NULL	COMMENT '이메일 로그인용. 소셜 로그인만 쓰면 NULL',
	`nickname`	VARCHAR(50)	NOT NULL	COMMENT '커뮤니티에 보이는 이름',
	`publisher_name`	VARCHAR(100)	NULL	COMMENT '출판사·레이블 이름',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '가입일시'
);

CREATE TABLE `social_accounts` (
	`social_account_id`	BIGINT	NOT NULL	COMMENT '소셜 계정 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`provider`	VARCHAR(10)	NOT NULL	COMMENT 'KAKAO, GOOGLE, APPLE',
	`provider_user_id`	VARCHAR(255)	NOT NULL	COMMENT '그 서비스가 준 사용자 ID. (provider, provider_user_id) 중복 금지',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '연결일시'
);

CREATE TABLE `device_tokens` (
	`device_token_id`	BIGINT	NOT NULL	COMMENT '푸시 토큰 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`platform`	VARCHAR(10)	NOT NULL	COMMENT 'WEB: PWA·브라우저, ANDROID, IOS',
	`token`	TEXT	NOT NULL	COMMENT '푸시 토큰. 웹은 구독 정보',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `books` (
	`book_id`	BIGINT	NOT NULL	COMMENT '책 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID(펴낸 사람)',
	`title`	VARCHAR(200)	NOT NULL	COMMENT '책 이름',
	`author`	VARCHAR(100)	NULL	COMMENT '지은이',
	`isbn`	VARCHAR(13)	NULL	COMMENT 'ISBN. 없으면 NULL',
	`price`	INT	NOT NULL	DEFAULT 0	COMMENT '정가(원)',
	`published_on`	DATE	NULL	COMMENT '처음 펴낸 날',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `printings` (
	`printing_id`	BIGINT	NOT NULL	COMMENT '인쇄 ID',
	`book_id`	BIGINT	NOT NULL	COMMENT '책 ID',
	`edition`	INT	NOT NULL	DEFAULT 1	COMMENT '판. 예: 1판',
	`printing_no`	INT	NOT NULL	DEFAULT 1	COMMENT '쇄. 1이면 초쇄, 2 이상이면 재쇄',
	`trim_size`	VARCHAR(30)	NULL	COMMENT '판형. 예: A5, 128×188',
	`quantity`	INT	NOT NULL	COMMENT '인쇄 부수',
	`cost`	INT	NULL	COMMENT '인쇄 비용(원)',
	`printed_on`	DATE	NULL	COMMENT '인쇄일',
	`memo`	TEXT	NULL	COMMENT '인쇄소, 종이 등'
);

CREATE TABLE `goods` (
	`goods_id`	BIGINT	NOT NULL	COMMENT '굿즈 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID(만든 사람)',
	`name`	VARCHAR(200)	NOT NULL	COMMENT '굿즈 이름. 예: 엽서, 스티커',
	`price`	INT	NOT NULL	DEFAULT 0	COMMENT '판매가(원)',
	`quantity`	INT	NOT NULL	DEFAULT 0	COMMENT '만든 수량. 더 만들면 더한다',
	`cost`	INT	NULL	COMMENT '제작 비용 합계(원)',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `shops` (
	`shop_id`	BIGINT	NOT NULL	COMMENT '서점 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID(등록한 사람)',
	`name`	VARCHAR(100)	NOT NULL	COMMENT '서점 이름',
	`deal_type`	VARCHAR(10)	NOT NULL	DEFAULT 'CONSIGN'	COMMENT '기본 거래 방식. CONSIGN: 위탁, CASH: 현매',
	`supply_rate`	DECIMAL(5,2)	NULL	COMMENT '기본 공급률(%). 예: 65.00',
	`phone`	VARCHAR(30)	NULL	COMMENT '연락처',
	`memo`	TEXT	NULL	COMMENT '담당자, 정산일, 입고 조건 등',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `deliveries` (
	`delivery_id`	BIGINT	NOT NULL	COMMENT '입고 ID',
	`shop_id`	BIGINT	NOT NULL	COMMENT '서점 ID',
	`book_id`	BIGINT	NULL	COMMENT '책을 보내면 책 ID. 굿즈면 NULL',
	`goods_id`	BIGINT	NULL	COMMENT '굿즈를 보내면 굿즈 ID. 책이면 NULL',
	`delivery_type`	VARCHAR(10)	NOT NULL	DEFAULT 'IN'	COMMENT 'IN: 입고(내가 서점에 보냄), RETURN: 반품(서점이 돌려줌)',
	`deal_type`	VARCHAR(10)	NOT NULL	COMMENT 'CONSIGN: 위탁, CASH: 현매. 기본값은 서점 설정',
	`delivered_on`	DATE	NOT NULL	COMMENT '보낸 날·돌려받은 날',
	`quantity`	INT	NOT NULL	COMMENT '부수·수량. 반품도 양수로 적는다',
	`supply_rate`	DECIMAL(5,2)	NULL	COMMENT '이번에 적용한 공급률(%). 기본값은 서점 설정',
	`paid_on`	DATE	NULL	COMMENT '현매 입금일. NULL이면 입금 대기. 위탁은 정산에서 적는다',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `settlements` (
	`settlement_id`	BIGINT	NOT NULL	COMMENT '정산 ID',
	`shop_id`	BIGINT	NOT NULL	COMMENT '서점 ID',
	`book_id`	BIGINT	NULL	COMMENT '책이면 책 ID. 굿즈면 NULL',
	`goods_id`	BIGINT	NULL	COMMENT '굿즈면 굿즈 ID. 책이면 NULL',
	`period_start`	DATE	NOT NULL	COMMENT '정산 기간 시작',
	`period_end`	DATE	NOT NULL	COMMENT '정산 기간 끝',
	`sold_quantity`	INT	NOT NULL	COMMENT '서점에서 팔린 수량',
	`amount`	INT	NOT NULL	COMMENT '정산 금액(원). 서점 정산서 기준',
	`paid_on`	DATE	NULL	COMMENT '입금일. NULL이면 입금 대기',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `stock_outs` (
	`stock_out_id`	BIGINT	NOT NULL	COMMENT '출고 ID',
	`book_id`	BIGINT	NULL	COMMENT '책이면 책 ID. 굿즈면 NULL',
	`goods_id`	BIGINT	NULL	COMMENT '굿즈면 굿즈 ID. 책이면 NULL',
	`out_type`	VARCHAR(10)	NOT NULL	DEFAULT 'GIFT'	COMMENT 'SALE: 직접 판매, GIFT: 증정, LOSS: 파손·분실, ETC: 기타',
	`out_on`	DATE	NOT NULL	COMMENT '날짜',
	`quantity`	INT	NOT NULL	COMMENT '뺄 수량. 양수로 적는다',
	`unit_price`	INT	NOT NULL	DEFAULT 0	COMMENT '판매가(원). 직접 판매만 적고 증정·파손은 0',
	`channel`	VARCHAR(100)	NULL	COMMENT '판매 경로. 예: 온라인 스토어, 텀블벅, 지인',
	`recipient`	VARCHAR(100)	NULL	COMMENT '받은 사람·곳. 판매면 산 사람',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `studios` (
	`studio_id`	BIGINT	NOT NULL	COMMENT '작업실 ID',
	`name`	VARCHAR(100)	NOT NULL	COMMENT '작업실 이름. 페어 부스 이름으로도 쓴다',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '만든 일시'
);

CREATE TABLE `studio_members` (
	`studio_member_id`	BIGINT	NOT NULL	COMMENT '작업실 멤버 ID',
	`studio_id`	BIGINT	NOT NULL	COMMENT '작업실 ID. (studio_id, user_id) 중복 금지',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`role`	VARCHAR(10)	NOT NULL	DEFAULT 'MEMBER'	COMMENT 'OWNER: 관리자(멤버 관리), MEMBER: 멤버',
	`joined_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '들어온 일시'
);

CREATE TABLE `fairs` (
	`fair_id`	BIGINT	NOT NULL	COMMENT '페어 ID',
	`user_id`	BIGINT	NULL	COMMENT '혼자 나가면 가입자 ID. 작업실로 나가면 NULL',
	`studio_id`	BIGINT	NULL	COMMENT '작업실로 나가면 작업실 ID. 혼자 나가면 NULL',
	`name`	VARCHAR(100)	NOT NULL	COMMENT '페어·마켓 이름',
	`start_on`	DATE	NOT NULL	COMMENT '시작일',
	`end_on`	DATE	NULL	COMMENT '종료일. 하루짜리면 NULL',
	`place`	VARCHAR(200)	NULL	COMMENT '장소',
	`cost_amount`	INT	NOT NULL	DEFAULT 0	COMMENT '비용 합계(원). 참가비·부스비·교통비 등',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `fair_books` (
	`fair_book_id`	BIGINT	NOT NULL	COMMENT '페어 책 ID',
	`fair_id`	BIGINT	NOT NULL	COMMENT '페어 ID. (fair_id, book_id) 중복 금지',
	`book_id`	BIGINT	NOT NULL	COMMENT '책 ID. 누구 책인지는 books.user_id로 안다',
	`brought_quantity`	INT	NOT NULL	DEFAULT 0	COMMENT '가져간 부수',
	`sold_quantity`	INT	NOT NULL	DEFAULT 0	COMMENT '판매 부수',
	`unit_price`	INT	NOT NULL	COMMENT '페어 판매가(원). 기본은 정가, 할인하면 바꿔 적는다'
);

CREATE TABLE `fair_goods` (
	`fair_goods_id`	BIGINT	NOT NULL	COMMENT '페어 굿즈 ID',
	`fair_id`	BIGINT	NOT NULL	COMMENT '페어 ID. (fair_id, goods_id) 중복 금지',
	`goods_id`	BIGINT	NOT NULL	COMMENT '굿즈 ID. 누구 굿즈인지는 goods.user_id로 안다',
	`brought_quantity`	INT	NOT NULL	DEFAULT 0	COMMENT '가져간 수량',
	`sold_quantity`	INT	NOT NULL	DEFAULT 0	COMMENT '판매 수량',
	`unit_price`	INT	NOT NULL	COMMENT '페어 판매가(원). 기본은 굿즈 판매가'
);

ALTER TABLE `users` ADD CONSTRAINT `PK_USERS` PRIMARY KEY (
	`user_id`
);

ALTER TABLE `social_accounts` ADD CONSTRAINT `PK_SOCIAL_ACCOUNTS` PRIMARY KEY (
	`social_account_id`
);

ALTER TABLE `device_tokens` ADD CONSTRAINT `PK_DEVICE_TOKENS` PRIMARY KEY (
	`device_token_id`
);

ALTER TABLE `books` ADD CONSTRAINT `PK_BOOKS` PRIMARY KEY (
	`book_id`
);

ALTER TABLE `printings` ADD CONSTRAINT `PK_PRINTINGS` PRIMARY KEY (
	`printing_id`
);

ALTER TABLE `goods` ADD CONSTRAINT `PK_GOODS` PRIMARY KEY (
	`goods_id`
);

ALTER TABLE `shops` ADD CONSTRAINT `PK_SHOPS` PRIMARY KEY (
	`shop_id`
);

ALTER TABLE `deliveries` ADD CONSTRAINT `PK_DELIVERIES` PRIMARY KEY (
	`delivery_id`
);

ALTER TABLE `settlements` ADD CONSTRAINT `PK_SETTLEMENTS` PRIMARY KEY (
	`settlement_id`
);

ALTER TABLE `stock_outs` ADD CONSTRAINT `PK_STOCK_OUTS` PRIMARY KEY (
	`stock_out_id`
);

ALTER TABLE `studios` ADD CONSTRAINT `PK_STUDIOS` PRIMARY KEY (
	`studio_id`
);

ALTER TABLE `studio_members` ADD CONSTRAINT `PK_STUDIO_MEMBERS` PRIMARY KEY (
	`studio_member_id`
);

ALTER TABLE `fairs` ADD CONSTRAINT `PK_FAIRS` PRIMARY KEY (
	`fair_id`
);

ALTER TABLE `fair_books` ADD CONSTRAINT `PK_FAIR_BOOKS` PRIMARY KEY (
	`fair_book_id`
);

ALTER TABLE `fair_goods` ADD CONSTRAINT `PK_FAIR_GOODS` PRIMARY KEY (
	`fair_goods_id`
);

ALTER TABLE `social_accounts` ADD CONSTRAINT `FK_social_accounts_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `device_tokens` ADD CONSTRAINT `FK_device_tokens_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `books` ADD CONSTRAINT `FK_books_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `printings` ADD CONSTRAINT `FK_printings_books` FOREIGN KEY (`book_id`) REFERENCES `books` (`book_id`);

ALTER TABLE `goods` ADD CONSTRAINT `FK_goods_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `shops` ADD CONSTRAINT `FK_shops_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `deliveries` ADD CONSTRAINT `FK_deliveries_shops` FOREIGN KEY (`shop_id`) REFERENCES `shops` (`shop_id`);

ALTER TABLE `deliveries` ADD CONSTRAINT `FK_deliveries_books` FOREIGN KEY (`book_id`) REFERENCES `books` (`book_id`);

ALTER TABLE `deliveries` ADD CONSTRAINT `FK_deliveries_goods` FOREIGN KEY (`goods_id`) REFERENCES `goods` (`goods_id`);

ALTER TABLE `settlements` ADD CONSTRAINT `FK_settlements_shops` FOREIGN KEY (`shop_id`) REFERENCES `shops` (`shop_id`);

ALTER TABLE `settlements` ADD CONSTRAINT `FK_settlements_books` FOREIGN KEY (`book_id`) REFERENCES `books` (`book_id`);

ALTER TABLE `settlements` ADD CONSTRAINT `FK_settlements_goods` FOREIGN KEY (`goods_id`) REFERENCES `goods` (`goods_id`);

ALTER TABLE `stock_outs` ADD CONSTRAINT `FK_stock_outs_books` FOREIGN KEY (`book_id`) REFERENCES `books` (`book_id`);

ALTER TABLE `stock_outs` ADD CONSTRAINT `FK_stock_outs_goods` FOREIGN KEY (`goods_id`) REFERENCES `goods` (`goods_id`);

ALTER TABLE `studio_members` ADD CONSTRAINT `FK_studio_members_studios` FOREIGN KEY (`studio_id`) REFERENCES `studios` (`studio_id`);

ALTER TABLE `studio_members` ADD CONSTRAINT `FK_studio_members_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `fairs` ADD CONSTRAINT `FK_fairs_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `fairs` ADD CONSTRAINT `FK_fairs_studios` FOREIGN KEY (`studio_id`) REFERENCES `studios` (`studio_id`);

ALTER TABLE `fair_books` ADD CONSTRAINT `FK_fair_books_fairs` FOREIGN KEY (`fair_id`) REFERENCES `fairs` (`fair_id`);

ALTER TABLE `fair_books` ADD CONSTRAINT `FK_fair_books_books` FOREIGN KEY (`book_id`) REFERENCES `books` (`book_id`);

ALTER TABLE `fair_goods` ADD CONSTRAINT `FK_fair_goods_fairs` FOREIGN KEY (`fair_id`) REFERENCES `fairs` (`fair_id`);

ALTER TABLE `fair_goods` ADD CONSTRAINT `FK_fair_goods_goods` FOREIGN KEY (`goods_id`) REFERENCES `goods` (`goods_id`);
