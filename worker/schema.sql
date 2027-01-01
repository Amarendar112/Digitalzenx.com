-- DigitalZenX AI Growth Engine — Normalized Cloudflare D1 Schema

CREATE TABLE IF NOT EXISTS websites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  origin TEXT NOT NULL UNIQUE,
  normalized_url TEXT NOT NULL,
  hostname TEXT NOT NULL,
  business_name TEXT,
  industry TEXT,
  last_analyzed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analysis_requests (
  id TEXT PRIMARY KEY,
  website_id INTEGER REFERENCES websites(id),
  submitted_url TEXT NOT NULL,
  normalized_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Submitted',
  progress_pct INTEGER NOT NULL DEFAULT 0,
  current_step_message TEXT,
  overall_score INTEGER,
  seo_score INTEGER,
  performance_mobile_score INTEGER,
  performance_desktop_score INTEGER,
  security_status TEXT,
  error_message TEXT,
  client_ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_analysis_requests_url ON analysis_requests(normalized_url, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analysis_requests_status ON analysis_requests(status);

CREATE TABLE IF NOT EXISTS homepage_crawls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL UNIQUE REFERENCES analysis_requests(id) ON DELETE CASCADE,
  final_url TEXT,
  http_status INTEGER,
  content_type TEXT,
  response_time_ms INTEGER,
  html_bytes INTEGER,
  title TEXT,
  meta_description TEXT,
  canonical_url TEXT,
  robots_meta TEXT,
  viewport TEXT,
  lang TEXT,
  robots_txt_available INTEGER,
  sitemap_xml_available INTEGER,
  internal_links_count INTEGER,
  external_links_count INTEGER,
  images_count INTEGER,
  missing_alt_count INTEGER,
  h1_count INTEGER,
  word_count INTEGER,
  raw_extract_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS seo_findings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL REFERENCES analysis_requests(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  breakdown_json TEXT NOT NULL,
  findings_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS performance_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL REFERENCES analysis_requests(id) ON DELETE CASCADE,
  strategy TEXT NOT NULL CHECK (strategy IN ('mobile', 'desktop')),
  available INTEGER NOT NULL DEFAULT 0,
  performance_score INTEGER,
  accessibility_score INTEGER,
  best_practices_score INTEGER,
  seo_score INTEGER,
  lab_metrics_json TEXT,
  field_metrics_json TEXT,
  opportunities_json TEXT,
  screenshot_data_url TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_perf_request ON performance_results(request_id);

CREATE TABLE IF NOT EXISTS security_assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL UNIQUE REFERENCES analysis_requests(id) ON DELETE CASCADE,
  status_category TEXT NOT NULL,
  https_enabled INTEGER NOT NULL DEFAULT 0,
  http_redirects_https INTEGER,
  headers_json TEXT NOT NULL,
  findings_json TEXT NOT NULL,
  threat_intel_json TEXT NOT NULL,
  dns_json TEXT,
  caveat TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gemini_recommendations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL UNIQUE REFERENCES analysis_requests(id) ON DELETE CASCADE,
  ai_available INTEGER NOT NULL DEFAULT 0,
  model_used TEXT,
  content_analysis_json TEXT,
  quick_wins_json TEXT,
  mobile_recommendations_json TEXT,
  desktop_recommendations_json TEXT,
  security_interpretation TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS redesign_specs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL UNIQUE REFERENCES analysis_requests(id) ON DELETE CASCADE,
  spec_json TEXT NOT NULL,
  rationale_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS development_plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT NOT NULL UNIQUE REFERENCES analysis_requests(id) ON DELETE CASCADE,
  plan_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS usage_tracking (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day_key TEXT NOT NULL,
  month_key TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  tokens_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_usage_day ON usage_tracking(day_key);
CREATE INDEX IF NOT EXISTS idx_usage_month ON usage_tracking(month_key);

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  company TEXT,
  service TEXT NOT NULL,
  topic TEXT,
  message TEXT NOT NULL,
  recipient TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_inquiries_created ON contact_inquiries(created_at DESC);
