CREATE TABLE `users` (
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`email`	VARCHAR(255)	NOT NULL	COMMENT '로그인 이메일',
	`password_hash`	VARCHAR(255)	NULL	COMMENT '소셜 로그인만 쓰면 NULL',
	`nickname`	VARCHAR(50)	NOT NULL	COMMENT '커뮤니티에 보이는 이름',
	`publisher_name`	VARCHAR(100)	NULL	COMMENT '출판사·레이블 이름',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '가입일시'
);

CREATE TABLE `items` (
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID(만든 사람)',
	`item_type`	VARCHAR(10)	NOT NULL	COMMENT 'BOOK: 책, GOODS: 굿즈',
	`title`	VARCHAR(200)	NOT NULL	COMMENT '책 제목·굿즈 이름',
	`price`	INT	NOT NULL	DEFAULT 0	COMMENT '정가·판매가(원)',
	`isbn`	VARCHAR(13)	NULL	COMMENT '책만. 없으면 NULL',
	`is_archived`	TINYINT(1)	NOT NULL	DEFAULT 0	COMMENT '1: 절판·판매 종료(목록에서 숨김)',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `item_printings` (
	`printing_id`	BIGINT	NOT NULL	COMMENT '제작 이력 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID',
	`edition`	INT	NOT NULL	DEFAULT 1	COMMENT '판. 굿즈는 1',
	`printing_no`	INT	NOT NULL	DEFAULT 1	COMMENT '쇄. 굿즈는 제작 차수',
	`printed_on`	DATE	NULL	COMMENT '인쇄·제작일',
	`quantity`	INT	NOT NULL	COMMENT '찍어낸 수·만든 수',
	`memo`	TEXT	NULL	COMMENT '메모'
);

CREATE TABLE `shops` (
	`shop_id`	BIGINT	NOT NULL	COMMENT '서점 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`name`	VARCHAR(100)	NOT NULL	COMMENT '서점 이름',
	`shop_type`	VARCHAR(20)	NOT NULL	DEFAULT 'INDEPENDENT'	COMMENT 'INDEPENDENT: 독립서점, CHAIN: 대형서점, ONLINE: 온라인서점, ETC: 기타',
	`default_deal_type`	VARCHAR(10)	NOT NULL	DEFAULT 'CONSIGN'	COMMENT '기본 거래 방식. CONSIGN: 위탁, CASH: 현매',
	`default_supply_rate`	DECIMAL(5,2)	NULL	COMMENT '기본 공급률(%). 예: 65.00',
	`settlement_cycle`	VARCHAR(10)	NULL	COMMENT '위탁 정산 주기. MONTHLY: 매월, QUARTERLY: 분기, ETC: 기타',
	`contact_name`	VARCHAR(50)	NULL	COMMENT '담당자',
	`phone`	VARCHAR(30)	NULL	COMMENT '연락처',
	`email`	VARCHAR(255)	NULL	COMMENT '이메일',
	`is_archived`	TINYINT(1)	NOT NULL	DEFAULT 0	COMMENT '1: 거래 종료(목록에서 숨김)',
	`memo`	TEXT	NULL	COMMENT '정산일, 입고 조건 등',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `deliveries` (
	`delivery_id`	BIGINT	NOT NULL	COMMENT '입고 ID',
	`shop_id`	BIGINT	NOT NULL	COMMENT '서점 ID',
	`delivery_type`	VARCHAR(10)	NOT NULL	DEFAULT 'IN'	COMMENT 'IN: 입고(작업실→서점), RETURN: 반품(서점→작업실)',
	`deal_type`	VARCHAR(10)	NOT NULL	COMMENT 'CONSIGN: 위탁, CASH: 현매. 기본값은 서점 설정',
	`delivered_on`	DATE	NOT NULL	COMMENT '입고일·반품일',
	`paid_on`	DATE	NULL	COMMENT '현매 입금일. NULL이면 입금 대기. 위탁은 정산에서 관리',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `delivery_items` (
	`delivery_item_id`	BIGINT	NOT NULL	COMMENT '입고 항목 ID',
	`delivery_id`	BIGINT	NOT NULL	COMMENT '입고 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID',
	`printing_id`	BIGINT	NULL	COMMENT '보낸 쇄(선택)',
	`quantity`	INT	NOT NULL	COMMENT '부수. 반품도 양수로 적는다',
	`is_sample`	TINYINT(1)	NOT NULL	DEFAULT 0	COMMENT '1: 샘플북(판매 재고 아님)',
	`supply_rate`	DECIMAL(5,2)	NOT NULL	COMMENT '이번에 적용한 공급률(%). 기본값은 서점 기본 공급률',
	`amount`	INT	NULL	COMMENT '현매 금액(원). NULL이면 부수×정가×공급률로 계산'
);

CREATE TABLE `settlements` (
	`settlement_id`	BIGINT	NOT NULL	COMMENT '정산 ID',
	`shop_id`	BIGINT	NOT NULL	COMMENT '서점 ID',
	`period_start`	DATE	NOT NULL	COMMENT '정산 기간 시작',
	`period_end`	DATE	NOT NULL	COMMENT '정산 기간 끝',
	`settled_on`	DATE	NULL	COMMENT '정산서 받은 날',
	`paid_on`	DATE	NULL	COMMENT '입금일. NULL이면 입금 대기',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `settlement_items` (
	`settlement_item_id`	BIGINT	NOT NULL	COMMENT '정산 항목 ID',
	`settlement_id`	BIGINT	NOT NULL	COMMENT '정산 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID',
	`sold_quantity`	INT	NOT NULL	COMMENT '판매 부수',
	`amount`	INT	NOT NULL	COMMENT '정산 금액(원). 서점 정산서 기준'
);

CREATE TABLE `stock_outs` (
	`stock_out_id`	BIGINT	NOT NULL	COMMENT '출고 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`out_type`	VARCHAR(10)	NOT NULL	COMMENT 'SALE: 직접 판매, GIFT: 증정·홍보, LOSS: 파손·분실, ETC: 기타',
	`out_on`	DATE	NOT NULL	COMMENT '출고일',
	`channel`	VARCHAR(100)	NULL	COMMENT '판매 경로. 예: 온라인 스토어, 텀블벅, 지인',
	`recipient`	VARCHAR(100)	NULL	COMMENT '받는 사람·곳. 증정이면 누구에게',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `stock_out_items` (
	`stock_out_item_id`	BIGINT	NOT NULL	COMMENT '출고 항목 ID',
	`stock_out_id`	BIGINT	NOT NULL	COMMENT '출고 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID',
	`quantity`	INT	NOT NULL	COMMENT '수량',
	`unit_price`	INT	NOT NULL	DEFAULT 0	COMMENT '판매가(원). 증정·파손은 0'
);

CREATE TABLE `studios` (
	`studio_id`	BIGINT	NOT NULL	COMMENT '작업실 ID',
	`name`	VARCHAR(100)	NOT NULL	COMMENT '작업실 이름. 페어 부스 이름으로도 쓴다',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '만든 일시'
);

CREATE TABLE `studio_members` (
	`studio_member_id`	BIGINT	NOT NULL	COMMENT '작업실 멤버 ID',
	`studio_id`	BIGINT	NOT NULL	COMMENT '작업실 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`role`	VARCHAR(10)	NOT NULL	DEFAULT 'MEMBER'	COMMENT 'OWNER: 관리자(멤버 관리), MEMBER: 멤버(같이 나간 페어 기록)',
	`joined_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '들어온 일시'
);

CREATE TABLE `fairs` (
	`fair_id`	BIGINT	NOT NULL	COMMENT '페어 ID',
	`user_id`	BIGINT	NULL	COMMENT '혼자 나간 페어면 가입자 ID. 같이 나갔으면 NULL',
	`studio_id`	BIGINT	NULL	COMMENT '같이 나간 페어면 작업실 ID. 혼자 나갔으면 NULL',
	`name`	VARCHAR(100)	NOT NULL	COMMENT '페어·마켓 이름',
	`start_on`	DATE	NOT NULL	COMMENT '시작일',
	`end_on`	DATE	NULL	COMMENT '종료일. 하루짜리면 NULL',
	`place`	VARCHAR(200)	NULL	COMMENT '장소',
	`card_amount`	INT	NOT NULL	DEFAULT 0	COMMENT '부스에서 카드로 받은 금액(원)',
	`cash_amount`	INT	NOT NULL	DEFAULT 0	COMMENT '부스에서 현금으로 받은 금액(원)',
	`transfer_amount`	INT	NOT NULL	DEFAULT 0	COMMENT '부스에서 계좌이체로 받은 금액(원)',
	`card_fee_rate`	DECIMAL(5,2)	NULL	COMMENT '카드 수수료율(%). 예: 3.30',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_by`	BIGINT	NULL	COMMENT '기록한 사람. 탈퇴하면 NULL',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시'
);

CREATE TABLE `fair_costs` (
	`fair_cost_id`	BIGINT	NOT NULL	COMMENT '페어 비용 ID',
	`fair_id`	BIGINT	NOT NULL	COMMENT '페어 ID',
	`label`	VARCHAR(50)	NOT NULL	COMMENT '참가비, 부스비, 교통비 등',
	`amount`	INT	NOT NULL	COMMENT '금액(원). 같이 나간 페어도 나누지 않고 전체 금액'
);

CREATE TABLE `fair_items` (
	`fair_item_id`	BIGINT	NOT NULL	COMMENT '페어 품목 ID',
	`fair_id`	BIGINT	NOT NULL	COMMENT '페어 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID. 누구 책인지는 items.user_id로 안다',
	`brought_quantity`	INT	NOT NULL	DEFAULT 0	COMMENT '가져간 수량',
	`sold_quantity`	INT	NOT NULL	DEFAULT 0	COMMENT '판매 수량. 남은 건 작업실로 돌아온다',
	`unit_price`	INT	NOT NULL	COMMENT '페어 판매가(원). 기본은 정가, 할인하면 바꿔 적는다'
);

ALTER TABLE `users` ADD CONSTRAINT `PK_USERS` PRIMARY KEY (
	`user_id`
);

ALTER TABLE `items` ADD CONSTRAINT `PK_ITEMS` PRIMARY KEY (
	`item_id`
);

ALTER TABLE `item_printings` ADD CONSTRAINT `PK_ITEM_PRINTINGS` PRIMARY KEY (
	`printing_id`
);

ALTER TABLE `shops` ADD CONSTRAINT `PK_SHOPS` PRIMARY KEY (
	`shop_id`
);

ALTER TABLE `deliveries` ADD CONSTRAINT `PK_DELIVERIES` PRIMARY KEY (
	`delivery_id`
);

ALTER TABLE `delivery_items` ADD CONSTRAINT `PK_DELIVERY_ITEMS` PRIMARY KEY (
	`delivery_item_id`
);

ALTER TABLE `settlements` ADD CONSTRAINT `PK_SETTLEMENTS` PRIMARY KEY (
	`settlement_id`
);

ALTER TABLE `settlement_items` ADD CONSTRAINT `PK_SETTLEMENT_ITEMS` PRIMARY KEY (
	`settlement_item_id`
);

ALTER TABLE `stock_outs` ADD CONSTRAINT `PK_STOCK_OUTS` PRIMARY KEY (
	`stock_out_id`
);

ALTER TABLE `stock_out_items` ADD CONSTRAINT `PK_STOCK_OUT_ITEMS` PRIMARY KEY (
	`stock_out_item_id`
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

ALTER TABLE `fair_costs` ADD CONSTRAINT `PK_FAIR_COSTS` PRIMARY KEY (
	`fair_cost_id`
);

ALTER TABLE `fair_items` ADD CONSTRAINT `PK_FAIR_ITEMS` PRIMARY KEY (
	`fair_item_id`
);

ALTER TABLE `items` ADD CONSTRAINT `FK_items_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `item_printings` ADD CONSTRAINT `FK_item_printings_items` FOREIGN KEY (`item_id`) REFERENCES `items` (`item_id`);

ALTER TABLE `shops` ADD CONSTRAINT `FK_shops_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `deliveries` ADD CONSTRAINT `FK_deliveries_shops` FOREIGN KEY (`shop_id`) REFERENCES `shops` (`shop_id`);

ALTER TABLE `delivery_items` ADD CONSTRAINT `FK_delivery_items_deliveries` FOREIGN KEY (`delivery_id`) REFERENCES `deliveries` (`delivery_id`);

ALTER TABLE `delivery_items` ADD CONSTRAINT `FK_delivery_items_items` FOREIGN KEY (`item_id`) REFERENCES `items` (`item_id`);

ALTER TABLE `delivery_items` ADD CONSTRAINT `FK_delivery_items_item_printings` FOREIGN KEY (`printing_id`) REFERENCES `item_printings` (`printing_id`);

ALTER TABLE `settlements` ADD CONSTRAINT `FK_settlements_shops` FOREIGN KEY (`shop_id`) REFERENCES `shops` (`shop_id`);

ALTER TABLE `settlement_items` ADD CONSTRAINT `FK_settlement_items_settlements` FOREIGN KEY (`settlement_id`) REFERENCES `settlements` (`settlement_id`);

ALTER TABLE `settlement_items` ADD CONSTRAINT `FK_settlement_items_items` FOREIGN KEY (`item_id`) REFERENCES `items` (`item_id`);

ALTER TABLE `stock_outs` ADD CONSTRAINT `FK_stock_outs_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `stock_out_items` ADD CONSTRAINT `FK_stock_out_items_stock_outs` FOREIGN KEY (`stock_out_id`) REFERENCES `stock_outs` (`stock_out_id`);

ALTER TABLE `stock_out_items` ADD CONSTRAINT `FK_stock_out_items_items` FOREIGN KEY (`item_id`) REFERENCES `items` (`item_id`);

ALTER TABLE `studio_members` ADD CONSTRAINT `FK_studio_members_studios` FOREIGN KEY (`studio_id`) REFERENCES `studios` (`studio_id`);

ALTER TABLE `studio_members` ADD CONSTRAINT `FK_studio_members_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `fairs` ADD CONSTRAINT `FK_fairs_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

ALTER TABLE `fairs` ADD CONSTRAINT `FK_fairs_studios` FOREIGN KEY (`studio_id`) REFERENCES `studios` (`studio_id`);

ALTER TABLE `fairs` ADD CONSTRAINT `FK_fairs_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`);

ALTER TABLE `fair_costs` ADD CONSTRAINT `FK_fair_costs_fairs` FOREIGN KEY (`fair_id`) REFERENCES `fairs` (`fair_id`);

ALTER TABLE `fair_items` ADD CONSTRAINT `FK_fair_items_fairs` FOREIGN KEY (`fair_id`) REFERENCES `fairs` (`fair_id`);

ALTER TABLE `fair_items` ADD CONSTRAINT `FK_fair_items_items` FOREIGN KEY (`item_id`) REFERENCES `items` (`item_id`);
