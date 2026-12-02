CREATE TABLE planner_revision (id INTEGER PRIMARY KEY CHECK(id = 1), version INTEGER NOT NULL DEFAULT 0);
INSERT INTO planner_revision(id) VALUES (1);
CREATE TABLE planner_proposals (
 id TEXT PRIMARY KEY, air_date TEXT NOT NULL, version INTEGER NOT NULL,
 plan TEXT NOT NULL, ranking TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
 created_by TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL,
 approved_by TEXT, approved_at TEXT
);
CREATE TABLE planner_assertion (id TEXT PRIMARY KEY, valid INTEGER NOT NULL CHECK(valid = 1));
CREATE TABLE rehearsal_instance (id TEXT PRIMARY KEY, clock_iso TEXT NOT NULL, clock_real TEXT NOT NULL);
CREATE TRIGGER planner_program_days_insert AFTER INSERT ON program_days BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_program_days_update AFTER UPDATE ON program_days BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_program_days_delete AFTER DELETE ON program_days BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_program_blocks_insert AFTER INSERT ON program_blocks BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_program_blocks_update AFTER UPDATE ON program_blocks BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_program_blocks_delete AFTER DELETE ON program_blocks BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_media_assets_insert AFTER INSERT ON media_assets BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_media_assets_update AFTER UPDATE ON media_assets BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_media_assets_delete AFTER DELETE ON media_assets BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_slide_assets_insert AFTER INSERT ON slide_assets BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_slide_assets_update AFTER UPDATE ON slide_assets BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_slide_assets_delete AFTER DELETE ON slide_assets BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_scheduled_layers_insert AFTER INSERT ON scheduled_layers BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_scheduled_layers_update AFTER UPDATE ON scheduled_layers BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
CREATE TRIGGER planner_scheduled_layers_delete AFTER DELETE ON scheduled_layers BEGIN UPDATE planner_revision SET version = version + 1 WHERE id = 1; END;
