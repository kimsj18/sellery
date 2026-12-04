-- 미분류실 1차 ERD (MySQL 8)
-- 범위: 가입자, 책·굿즈, 제작 이력, 서점, 입고·반품, 위탁 정산, 직접 판매·증정, 북페어, 작업실
-- 장부의 주인은 가입자 개인이다. 내가 출판한 책, 내 서점 입고·정산, 내 재고를 내가 관리한다.
-- 작업실은 페어·마켓 같은 행사에 같이 나가는 사람들의 모임이다. 같이 나간 페어는 작업실이 가진다.
-- 같이 나간 페어의 비용은 나누지 않고 기록만 한다. 멤버별로는 각자 책의 판매액만 계산한다.
-- 서점은 가입자가 아니다. 제작자가 입고를 정리하려고 등록하는 데이터다.
-- 게시판·채팅(2차)은 users에 붙인다.
--
-- 관계
--   users           1 ─< N  items            가입자는 책·굿즈를 여러 개 가진다
--   users           1 ─< N  shops            가입자는 서점(입고처)을 여러 곳 등록한다
--   users           1 ─< N  stock_outs       가입자는 직접 판매·증정으로 내보낸다
--   items           1 ─< N  item_printings   품목은 판·쇄(굿즈는 제작 차수) 이력을 가진다
--   shops           1 ─< N  deliveries       서점에 여러 번 입고·반품한다
--   deliveries      1 ─< N  delivery_items   한 번 입고할 때 여러 품목을 보낸다
--   items           1 ─< N  delivery_items   → shops와 items는 N:M (delivery_items가 연결)
--   item_printings  1 ─< N  delivery_items   몇 쇄를 보냈는지 (선택)
--   shops           1 ─< N  settlements      위탁 판매분을 기간마다 정산받는다
--   settlements     1 ─< N  settlement_items 정산서 한 장에 여러 품목이 있다
--   items           1 ─< N  settlement_items
--   stock_outs      1 ─< N  stock_out_items  주문·증정 한 건에 여러 품목이 있다
--   items           1 ─< N  stock_out_items
--   users           1 ─< N  studio_members   한 사람이 여러 작업실에 들어갈 수 있다
--   studios         1 ─< N  studio_members   → users와 studios는 N:M
--   users           1 ─< N  fairs            혼자 나간 페어 (user_id)
--   studios         1 ─< N  fairs            같이 나간 페어 (studio_id). 둘 중 하나만 채운다
--   fairs           1 ─< N  fair_costs       참가비·부스비·교통비 (나누지 않고 기록만)
--   fairs           1 ─< N  fair_items       페어에 가져간 품목과 판매 수량
--   items           1 ─< N  fair_items       → fairs와 items는 N:M. 같이 나간 페어엔 여러 멤버의 책이 섞인다
--   users           1 ─< N  fairs (created_by) 같이 나간 페어를 누가 기록했는지

CREATE TABLE `users` (
	`user_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '가입자 ID',
	`email`	VARCHAR(255)	NOT NULL	COMMENT '로그인 이메일',
	`password_hash`	VARCHAR(255)	NULL	COMMENT '소셜 로그인만 쓰면 NULL',
	`nickname`	VARCHAR(50)	NOT NULL	COMMENT '커뮤니티에 보이는 이름',
	`publisher_name`	VARCHAR(100)	NULL	COMMENT '출판사·레이블 이름',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '가입일시',
	PRIMARY KEY (`user_id`),
	UNIQUE KEY `UQ_users_email` (`email`),
	UNIQUE KEY `UQ_users_nickname` (`nickname`)
) COMMENT='가입자(제작자)';

CREATE TABLE `items` (
	`item_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '품목 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID(만든 사람)',
	`item_type`	VARCHAR(10)	NOT NULL	COMMENT 'BOOK: 책, GOODS: 굿즈',
	`title`	VARCHAR(200)	NOT NULL	COMMENT '책 제목·굿즈 이름',
	`price`	INT	NOT NULL	DEFAULT 0	COMMENT '정가·판매가(원)',
	`isbn`	VARCHAR(13)	NULL	COMMENT '책만. 없으면 NULL',
	`is_archived`	TINYINT(1)	NOT NULL	DEFAULT 0	COMMENT '1: 절판·판매 종료(목록에서 숨김)',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시',
	PRIMARY KEY (`item_id`)
) COMMENT='품목(책·굿즈)';

CREATE TABLE `item_printings` (
	`printing_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '제작 이력 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID',
	`edition`	INT	NOT NULL	DEFAULT 1	COMMENT '판. 굿즈는 1',
	`printing_no`	INT	NOT NULL	DEFAULT 1	COMMENT '쇄. 굿즈는 제작 차수',
	`printed_on`	DATE	NULL	COMMENT '인쇄·제작일',
	`quantity`	INT	NOT NULL	COMMENT '찍어낸 수·만든 수',
	`memo`	TEXT	NULL	COMMENT '메모',
	PRIMARY KEY (`printing_id`),
	UNIQUE KEY `UQ_item_printings` (`item_id`, `edition`, `printing_no`)
) COMMENT='제작 이력(판·쇄)';

CREATE TABLE `shops` (
	`shop_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '서점 ID',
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
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시',
	PRIMARY KEY (`shop_id`),
	UNIQUE KEY `UQ_shops_user_name` (`user_id`, `name`)
) COMMENT='서점(입고처)';

CREATE TABLE `deliveries` (
	`delivery_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '입고 ID',
	`shop_id`	BIGINT	NOT NULL	COMMENT '서점 ID',
	`delivery_type`	VARCHAR(10)	NOT NULL	DEFAULT 'IN'	COMMENT 'IN: 입고(작업실→서점), RETURN: 반품(서점→작업실)',
	`deal_type`	VARCHAR(10)	NOT NULL	COMMENT 'CONSIGN: 위탁, CASH: 현매. 기본값은 서점 설정',
	`delivered_on`	DATE	NOT NULL	COMMENT '입고일·반품일',
	`paid_on`	DATE	NULL	COMMENT '현매 입금일. NULL이면 입금 대기. 위탁은 정산에서 관리',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시',
	PRIMARY KEY (`delivery_id`)
) COMMENT='입고·반품(한 번 보낸 단위)';

CREATE TABLE `delivery_items` (
	`delivery_item_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '입고 항목 ID',
	`delivery_id`	BIGINT	NOT NULL	COMMENT '입고 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID',
	`printing_id`	BIGINT	NULL	COMMENT '보낸 쇄(선택)',
	`quantity`	INT	NOT NULL	COMMENT '부수. 반품도 양수로 적는다',
	`is_sample`	TINYINT(1)	NOT NULL	DEFAULT 0	COMMENT '1: 샘플북(판매 재고 아님)',
	`supply_rate`	DECIMAL(5,2)	NOT NULL	COMMENT '이번에 적용한 공급률(%). 기본값은 서점 기본 공급률',
	`amount`	INT	NULL	COMMENT '현매 금액(원). NULL이면 부수×정가×공급률로 계산',
	PRIMARY KEY (`delivery_item_id`)
) COMMENT='입고 항목(품목별 부수)';

CREATE TABLE `settlements` (
	`settlement_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '정산 ID',
	`shop_id`	BIGINT	NOT NULL	COMMENT '서점 ID',
	`period_start`	DATE	NOT NULL	COMMENT '정산 기간 시작',
	`period_end`	DATE	NOT NULL	COMMENT '정산 기간 끝',
	`settled_on`	DATE	NULL	COMMENT '정산서 받은 날',
	`paid_on`	DATE	NULL	COMMENT '입금일. NULL이면 입금 대기',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시',
	PRIMARY KEY (`settlement_id`)
) COMMENT='위탁 정산(서점 정산서 한 장)';

CREATE TABLE `settlement_items` (
	`settlement_item_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '정산 항목 ID',
	`settlement_id`	BIGINT	NOT NULL	COMMENT '정산 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID',
	`sold_quantity`	INT	NOT NULL	COMMENT '판매 부수',
	`amount`	INT	NOT NULL	COMMENT '정산 금액(원). 서점 정산서 기준',
	PRIMARY KEY (`settlement_item_id`),
	UNIQUE KEY `UQ_settlement_items` (`settlement_id`, `item_id`)
) COMMENT='정산 항목(품목별 판매)';

CREATE TABLE `stock_outs` (
	`stock_out_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '출고 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`out_type`	VARCHAR(10)	NOT NULL	COMMENT 'SALE: 직접 판매, GIFT: 증정·홍보, LOSS: 파손·분실, ETC: 기타',
	`out_on`	DATE	NOT NULL	COMMENT '출고일',
	`channel`	VARCHAR(100)	NULL	COMMENT '판매 경로. 예: 온라인 스토어, 텀블벅, 지인',
	`recipient`	VARCHAR(100)	NULL	COMMENT '받는 사람·곳. 증정이면 누구에게',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시',
	PRIMARY KEY (`stock_out_id`)
) COMMENT='작업실 출고(직접 판매·증정)';

CREATE TABLE `stock_out_items` (
	`stock_out_item_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '출고 항목 ID',
	`stock_out_id`	BIGINT	NOT NULL	COMMENT '출고 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID',
	`quantity`	INT	NOT NULL	COMMENT '수량',
	`unit_price`	INT	NOT NULL	DEFAULT 0	COMMENT '판매가(원). 증정·파손은 0',
	PRIMARY KEY (`stock_out_item_id`),
	UNIQUE KEY `UQ_stock_out_items` (`stock_out_id`, `item_id`)
) COMMENT='출고 항목(품목별 수량)';

CREATE TABLE `studios` (
	`studio_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '작업실 ID',
	`name`	VARCHAR(100)	NOT NULL	COMMENT '작업실 이름. 페어 부스 이름으로도 쓴다',
	`memo`	TEXT	NULL	COMMENT '메모',
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '만든 일시',
	PRIMARY KEY (`studio_id`)
) COMMENT='작업실(행사에 같이 나가는 모임)';

CREATE TABLE `studio_members` (
	`studio_member_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '작업실 멤버 ID',
	`studio_id`	BIGINT	NOT NULL	COMMENT '작업실 ID',
	`user_id`	BIGINT	NOT NULL	COMMENT '가입자 ID',
	`role`	VARCHAR(10)	NOT NULL	DEFAULT 'MEMBER'	COMMENT 'OWNER: 관리자(멤버 관리), MEMBER: 멤버(같이 나간 페어 기록)',
	`joined_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '들어온 일시',
	PRIMARY KEY (`studio_member_id`),
	UNIQUE KEY `UQ_studio_members` (`studio_id`, `user_id`)
) COMMENT='작업실 멤버';

CREATE TABLE `fairs` (
	`fair_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '페어 ID',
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
	`created_at`	DATETIME	NOT NULL	DEFAULT CURRENT_TIMESTAMP	COMMENT '등록일시',
	PRIMARY KEY (`fair_id`)
) COMMENT='북페어·마켓(혼자 또는 작업실로 같이)';

CREATE TABLE `fair_costs` (
	`fair_cost_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '페어 비용 ID',
	`fair_id`	BIGINT	NOT NULL	COMMENT '페어 ID',
	`label`	VARCHAR(50)	NOT NULL	COMMENT '참가비, 부스비, 교통비 등',
	`amount`	INT	NOT NULL	COMMENT '금액(원). 같이 나간 페어도 나누지 않고 전체 금액',
	PRIMARY KEY (`fair_cost_id`)
) COMMENT='페어 비용';

CREATE TABLE `fair_items` (
	`fair_item_id`	BIGINT	NOT NULL	AUTO_INCREMENT	COMMENT '페어 품목 ID',
	`fair_id`	BIGINT	NOT NULL	COMMENT '페어 ID',
	`item_id`	BIGINT	NOT NULL	COMMENT '품목 ID. 누구 책인지는 items.user_id로 안다',
	`brought_quantity`	INT	NOT NULL	DEFAULT 0	COMMENT '가져간 수량',
	`sold_quantity`	INT	NOT NULL	DEFAULT 0	COMMENT '판매 수량. 남은 건 작업실로 돌아온다',
	`unit_price`	INT	NOT NULL	COMMENT '페어 판매가(원). 기본은 정가, 할인하면 바꿔 적는다',
	PRIMARY KEY (`fair_item_id`),
	UNIQUE KEY `UQ_fair_items` (`fair_id`, `item_id`)
) COMMENT='페어 품목(가져간 것·판 것)';

-- 외래키
-- 상세 행(제작 이력, 입고·정산·출고·페어 항목, 페어 비용, 작업실 멤버)은 부모를 지우면 같이 지운다.
-- 기록이 남은 가입자·품목·서점·작업실은 지울 수 없다(RESTRICT). 품목·서점은 is_archived로 숨긴다.
-- 같이 나간 페어를 기록한 사람(created_by)이 탈퇴하면 기록은 남기고 작성자만 비운다(SET NULL).

ALTER TABLE `items` ADD CONSTRAINT `FK_items_users` FOREIGN KEY (`user_id`)
	REFERENCES `users` (`user_id`);

ALTER TABLE `item_printings` ADD CONSTRAINT `FK_item_printings_items` FOREIGN KEY (`item_id`)
	REFERENCES `items` (`item_id`) ON DELETE CASCADE;

ALTER TABLE `shops` ADD CONSTRAINT `FK_shops_users` FOREIGN KEY (`user_id`)
	REFERENCES `users` (`user_id`);

ALTER TABLE `deliveries` ADD CONSTRAINT `FK_deliveries_shops` FOREIGN KEY (`shop_id`)
	REFERENCES `shops` (`shop_id`);

ALTER TABLE `delivery_items` ADD CONSTRAINT `FK_delivery_items_deliveries` FOREIGN KEY (`delivery_id`)
	REFERENCES `deliveries` (`delivery_id`) ON DELETE CASCADE;

ALTER TABLE `delivery_items` ADD CONSTRAINT `FK_delivery_items_items` FOREIGN KEY (`item_id`)
	REFERENCES `items` (`item_id`);

ALTER TABLE `delivery_items` ADD CONSTRAINT `FK_delivery_items_item_printings` FOREIGN KEY (`printing_id`)
	REFERENCES `item_printings` (`printing_id`) ON DELETE SET NULL;

ALTER TABLE `settlements` ADD CONSTRAINT `FK_settlements_shops` FOREIGN KEY (`shop_id`)
	REFERENCES `shops` (`shop_id`);

ALTER TABLE `settlement_items` ADD CONSTRAINT `FK_settlement_items_settlements` FOREIGN KEY (`settlement_id`)
	REFERENCES `settlements` (`settlement_id`) ON DELETE CASCADE;

ALTER TABLE `settlement_items` ADD CONSTRAINT `FK_settlement_items_items` FOREIGN KEY (`item_id`)
	REFERENCES `items` (`item_id`);

ALTER TABLE `stock_outs` ADD CONSTRAINT `FK_stock_outs_users` FOREIGN KEY (`user_id`)
	REFERENCES `users` (`user_id`);

ALTER TABLE `stock_out_items` ADD CONSTRAINT `FK_stock_out_items_stock_outs` FOREIGN KEY (`stock_out_id`)
	REFERENCES `stock_outs` (`stock_out_id`) ON DELETE CASCADE;

ALTER TABLE `stock_out_items` ADD CONSTRAINT `FK_stock_out_items_items` FOREIGN KEY (`item_id`)
	REFERENCES `items` (`item_id`);

ALTER TABLE `studio_members` ADD CONSTRAINT `FK_studio_members_studios` FOREIGN KEY (`studio_id`)
	REFERENCES `studios` (`studio_id`) ON DELETE CASCADE;

ALTER TABLE `studio_members` ADD CONSTRAINT `FK_studio_members_users` FOREIGN KEY (`user_id`)
	REFERENCES `users` (`user_id`) ON DELETE CASCADE;

ALTER TABLE `fairs` ADD CONSTRAINT `FK_fairs_users` FOREIGN KEY (`user_id`)
	REFERENCES `users` (`user_id`);

ALTER TABLE `fairs` ADD CONSTRAINT `FK_fairs_studios` FOREIGN KEY (`studio_id`)
	REFERENCES `studios` (`studio_id`);

ALTER TABLE `fairs` ADD CONSTRAINT `FK_fairs_created_by` FOREIGN KEY (`created_by`)
	REFERENCES `users` (`user_id`) ON DELETE SET NULL;

ALTER TABLE `fair_costs` ADD CONSTRAINT `FK_fair_costs_fairs` FOREIGN KEY (`fair_id`)
	REFERENCES `fairs` (`fair_id`) ON DELETE CASCADE;

ALTER TABLE `fair_items` ADD CONSTRAINT `FK_fair_items_fairs` FOREIGN KEY (`fair_id`)
	REFERENCES `fairs` (`fair_id`) ON DELETE CASCADE;

ALTER TABLE `fair_items` ADD CONSTRAINT `FK_fair_items_items` FOREIGN KEY (`item_id`)
	REFERENCES `items` (`item_id`);

-- 페어의 주인은 가입자(혼자) 또는 작업실(같이) 중 하나만이다.
-- ERD 도구에서 가져오기가 안 되면 이 문장만 빼고 넣어도 된다.
ALTER TABLE `fairs` ADD CONSTRAINT `CK_fairs_owner` CHECK (
	(`user_id` IS NOT NULL AND `studio_id` IS NULL) OR (`user_id` IS NULL AND `studio_id` IS NOT NULL)
);
