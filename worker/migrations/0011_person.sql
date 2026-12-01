-- Eine Person kann mehrere Geräte haben (Handy, zweiter Browser). Ein Gerät verweist auf das Gerät, mit dem die Person zuerst da war.
ALTER TABLE geraete ADD COLUMN alias_von TEXT;
