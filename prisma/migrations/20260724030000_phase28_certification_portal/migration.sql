ALTER TABLE "Certification"
ADD COLUMN "japaneseName" TEXT,
ADD COLUMN "portalCategory" TEXT NOT NULL DEFAULT 'Administrator';

UPDATE "Certification" SET
  "name" = 'Salesforce Certified Administrator',
  "japaneseName" = 'Salesforce 認定 Administrator',
  "portalCategory" = 'Administrator',
  "officialUrl" = 'https://help.salesforce.com/s/articleView?id=005298964&type=1'
WHERE "slug" = 'salesforce-certified-administrator';

UPDATE "Certification" SET
  "name" = 'Salesforce Certified Platform App Builder',
  "japaneseName" = 'Salesforce 認定 Platform App Builder',
  "portalCategory" = 'Developer',
  "officialUrl" = 'https://help.salesforce.com/s/articleView?id=005298964&type=1'
WHERE "slug" = 'salesforce-certified-platform-app-builder';

UPDATE "Certification" SET
  "name" = 'Salesforce Certified Platform Developer I',
  "japaneseName" = 'Salesforce 認定 Platform Developer I',
  "portalCategory" = 'Developer',
  "officialUrl" = 'https://help.salesforce.com/s/articleView?id=005298965&type=1'
WHERE "slug" = 'salesforce-certified-platform-developer-i';

INSERT INTO "Certification" (
  "id", "slug", "name", "japaneseName", "description", "portalCategory",
  "isPublished", "sortOrder", "officialUrl", "mockExamEnabled", "createdAt", "updatedAt"
) VALUES
  ('phase28-associate', 'salesforce-certified-associate', 'Salesforce Certified Associate', 'Salesforce 認定 Associate', 'Salesforceエコシステムの基礎知識を学ぶ入門資格です。', 'Associate', false, 100, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-ai-associate', 'salesforce-certified-ai-associate', 'Salesforce Certified AI Associate', 'Salesforce 認定 AI Associate', 'CRMとAIの基礎概念を学ぶ資格です。', 'AI', false, 110, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-advanced-admin', 'salesforce-certified-advanced-administrator', 'Salesforce Certified Advanced Administrator', 'Salesforce 認定 Advanced Administrator', '高度なSalesforce管理スキルを対象とする資格です。', 'Administrator', false, 120, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-pd2', 'salesforce-certified-platform-developer-ii', 'Salesforce Certified Platform Developer II', 'Salesforce 認定 Platform Developer II', '高度なプログラマティック開発スキルを対象とする資格です。', 'Developer', false, 130, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-js1', 'salesforce-certified-javascript-developer-i', 'Salesforce Certified JavaScript Developer I', 'Salesforce 認定 JavaScript Developer I', 'JavaScriptを用いたフロントエンド開発スキルを対象とします。', 'Developer', false, 140, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-data-architect', 'salesforce-certified-data-architect', 'Salesforce Certified Data Architect', 'Salesforce 認定 Data Architect', 'エンタープライズデータ設計を対象とする資格です。', 'Architect', false, 200, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-integration-architect', 'salesforce-certified-integration-architect', 'Salesforce Certified Integration Architect', 'Salesforce 認定 Integration Architect', 'Salesforce統合アーキテクチャを対象とする資格です。', 'Architect', false, 210, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-sharing-architect', 'salesforce-certified-sharing-visibility-architect', 'Salesforce Certified Sharing and Visibility Architect', 'Salesforce 認定 Sharing and Visibility Architect', '共有・可視性設計を対象とする資格です。', 'Architect', false, 220, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-identity-architect', 'salesforce-certified-identity-access-management-architect', 'Salesforce Certified Identity and Access Management Architect', 'Salesforce 認定 Identity and Access Management Architect', 'ID・アクセス管理設計を対象とする資格です。', 'Architect', false, 230, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-application-architect', 'salesforce-certified-application-architect', 'Salesforce Certified Application Architect', 'Salesforce 認定 Application Architect', 'Salesforceアプリケーション設計を対象とする資格です。', 'Architect', false, 240, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-system-architect', 'salesforce-certified-system-architect', 'Salesforce Certified System Architect', 'Salesforce 認定 System Architect', 'Salesforceシステム設計を対象とする資格です。', 'Architect', false, 250, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-technical-architect', 'salesforce-certified-technical-architect', 'Salesforce Certified Technical Architect', 'Salesforce 認定 Technical Architect', 'エンタープライズ全体の技術設計を対象とする資格です。', 'Architect', false, 260, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-sales-consultant', 'salesforce-certified-sales-cloud-consultant', 'Salesforce Certified Sales Cloud Consultant', 'Salesforce 認定 Sales Cloud Consultant', 'Sales Cloud導入スキルを対象とする資格です。', 'Consultant', false, 300, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-service-consultant', 'salesforce-certified-service-cloud-consultant', 'Salesforce Certified Service Cloud Consultant', 'Salesforce 認定 Service Cloud Consultant', 'Service Cloud導入スキルを対象とする資格です。', 'Consultant', false, 310, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-experience-consultant', 'salesforce-certified-experience-cloud-consultant', 'Salesforce Certified Experience Cloud Consultant', 'Salesforce 認定 Experience Cloud Consultant', 'Experience Cloud導入スキルを対象とする資格です。', 'Consultant', false, 320, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-field-service', 'salesforce-certified-field-service-consultant', 'Salesforce Certified Field Service Consultant', 'Salesforce 認定 Field Service Consultant', 'Field Service導入スキルを対象とする資格です。', 'Consultant', false, 330, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-crm-analytics', 'salesforce-certified-crm-analytics-consultant', 'Salesforce Certified CRM Analytics Consultant', 'Salesforce 認定 CRM Analytics Consultant', 'CRM Analyticsの設計・導入を対象とする資格です。', 'Data', false, 340, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-mc-admin', 'salesforce-certified-marketing-cloud-administrator', 'Salesforce Certified Marketing Cloud Administrator', 'Salesforce 認定 Marketing Cloud Administrator', 'Marketing Cloud管理スキルを対象とする資格です。', 'Marketing', false, 400, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-mc-email', 'salesforce-certified-marketing-cloud-email-specialist', 'Salesforce Certified Marketing Cloud Email Specialist', 'Salesforce 認定 Marketing Cloud Email Specialist', 'メールマーケティング運用を対象とする資格です。', 'Marketing', false, 410, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-mc-developer', 'salesforce-certified-marketing-cloud-developer', 'Salesforce Certified Marketing Cloud Developer', 'Salesforce 認定 Marketing Cloud Developer', 'Marketing Cloud開発スキルを対象とする資格です。', 'Marketing', false, 420, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('phase28-agentforce', 'salesforce-certified-agentforce-specialist', 'Salesforce Certified Agentforce Specialist', 'Salesforce 認定 Agentforce Specialist', 'Agentforceの設計・構築・運用を対象とする資格です。', 'AI', false, 500, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  ,('phase28-strategy-designer', 'salesforce-certified-strategy-designer', 'Salesforce Certified Strategy Designer', 'Salesforce 認定 Strategy Designer', '顧客中心のビジネス戦略とデザインを対象とする資格です。', 'Designer', false, 600, 'https://trailhead.salesforce.com/credentials', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
