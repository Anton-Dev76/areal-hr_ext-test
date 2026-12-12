exports.up = (pgm) => {
  pgm.sql(`
    CREATE FUNCTION record_entity_changes() RETURNS trigger AS $$
    DECLARE
      old_row jsonb := CASE WHEN TG_OP = 'INSERT' THEN '{}'::jsonb ELSE to_jsonb(OLD) END;
      new_row jsonb := CASE WHEN TG_OP = 'DELETE' THEN '{}'::jsonb ELSE to_jsonb(NEW) END;
      entity_id uuid := COALESCE(NEW.id, OLD.id);
      field text;
    BEGIN
      FOR field IN SELECT key FROM jsonb_object_keys(old_row || new_row) AS key LOOP
        IF field NOT IN ('id', 'created_at', 'updated_at', 'created_by')
           AND old_row ->> field IS DISTINCT FROM new_row ->> field THEN
          INSERT INTO change_history (entity_type, entity_id, field_name, old_value, new_value)
          VALUES (TG_TABLE_NAME, entity_id, field, old_row ->> field, new_row ->> field);
        END IF;
      END LOOP;
      RETURN COALESCE(NEW, OLD);
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER history_organizations AFTER INSERT OR UPDATE OR DELETE ON organizations FOR EACH ROW EXECUTE FUNCTION record_entity_changes();
    CREATE TRIGGER history_departments AFTER INSERT OR UPDATE OR DELETE ON departments FOR EACH ROW EXECUTE FUNCTION record_entity_changes();
    CREATE TRIGGER history_positions AFTER INSERT OR UPDATE OR DELETE ON positions FOR EACH ROW EXECUTE FUNCTION record_entity_changes();
    CREATE TRIGGER history_employees AFTER INSERT OR UPDATE OR DELETE ON employees FOR EACH ROW EXECUTE FUNCTION record_entity_changes();
    CREATE TRIGGER history_hr_operations AFTER INSERT OR UPDATE OR DELETE ON hr_operations FOR EACH ROW EXECUTE FUNCTION record_entity_changes();
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TRIGGER history_organizations ON organizations;
    DROP TRIGGER history_departments ON departments;
    DROP TRIGGER history_positions ON positions;
    DROP TRIGGER history_employees ON employees;
    DROP TRIGGER history_hr_operations ON hr_operations;
    DROP FUNCTION record_entity_changes();
  `);
};
