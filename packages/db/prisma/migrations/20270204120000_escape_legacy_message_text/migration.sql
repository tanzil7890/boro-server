-- These columns have only ever held plaintext. Match inertPlaintext before
-- readers start treating an boro1 header as authenticated ciphertext.
UPDATE messaging_outbound SET body = chr(8203) || body
WHERE body ~ '^boro1:[^:]+:';

UPDATE external_messages SET
  content = CASE WHEN content ~ '^boro1:[^:]+:' THEN chr(8203) || content ELSE content END,
  "batchContext" = CASE WHEN "batchContext" ~ '^boro1:[^:]+:' THEN chr(8203) || "batchContext" ELSE "batchContext" END,
  "engagementReason" = CASE WHEN "engagementReason" ~ '^boro1:[^:]+:' THEN chr(8203) || "engagementReason" ELSE "engagementReason" END
WHERE content ~ '^boro1:[^:]+:' OR "batchContext" ~ '^boro1:[^:]+:' OR "engagementReason" ~ '^boro1:[^:]+:';
