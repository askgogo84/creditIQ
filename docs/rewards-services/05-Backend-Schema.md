# Backend-Schema

Add a false-by-default opt-in to `reward_actions`. Write generic messages to `user_notifications` with a retry-safe fingerprint. CSV rows stay in browser memory.

`rewards_expert_reviews` holds the owner UUID, topic, chosen public card identifiers, status, reply and timestamps. A partial unique index allows one pending request per owner. Service-role database access sits behind server checks for account ownership or staff authorization. Requests are deleted when the owning authentication account is deleted.
