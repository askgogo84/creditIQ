# Data model

Store one row per reward action with user ownership, ID, kind, label, date, optional amount, optional spend target, completion and revision. Use an indexed owner key and access policies for select, insert, update and delete. Cascade account deletion. Reserve dates for calendar days in India. Store no payment card identifiers or issuer account credentials. Leave statement imports and the existing device-local loyalty balances in their respective stores.
