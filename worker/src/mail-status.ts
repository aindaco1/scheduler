export type MailHold = "rejected" | "uncertain";

export type MailIssue = {
  audience: "guest" | "owner" | "login" | "unknown";
  reason: MailHold | "retrying" | "expired" | "obsolete" | "unknown";
  count: number;
};

// Project only fixed categories. Never read a payload, recipient or provider error
// into the diagnostics response. Keep the original capped total for older clients.
export function mailStatus(sql: SqlStorage, now: number) {
  const rows = sql.exec<MailIssue & { held: number }>(
    `SELECT
       CASE WHEN j.id LIKE 'login:%' THEN 'login'
            WHEN j.data->>'mailKind'='admin_confirmed' THEN 'owner'
            WHEN j.data->>'mailKind' IN ('confirmed','reminder','rescheduled','cancelled') THEN 'guest'
            ELSE 'unknown' END AS audience,
       CASE WHEN j.data->>'expires' <= ? THEN 'expired'
            WHEN j.id LIKE 'login:%' AND NOT EXISTS (
              SELECT 1 FROM tokens WHERE hash=substr(j.id,7) AND purpose='login' AND expires>?
            ) THEN 'obsolete'
            WHEN j.data->>'bookingId' IS NOT NULL AND
              (b.id IS NULL OR b.data->>'revision' IS NOT j.data->>'revision') THEN 'obsolete'
            WHEN j.data->>'mailKind'='reminder' AND b.start<=? THEN 'expired'
            WHEN coalesce(j.data->>'terminal',0)=0 THEN 'retrying'
            WHEN j.data->>'holdReason' IN ('rejected','uncertain') THEN j.data->>'holdReason'
            ELSE 'unknown' END AS reason,
       min(100,count(*)) AS count,
       min(100,sum(coalesce(j.data->>'terminal',0))) AS held
     FROM jobs j LEFT JOIN bookings b ON b.id=j.data->>'bookingId'
     WHERE j.data->>'kind'='email' AND (j.data->>'terminal'=1 OR j.data->>'attempts'>0)
     GROUP BY audience,reason ORDER BY reason,audience`,
    now,now,now,
  ).toArray();
  return {
    heldMail: Math.min(100,rows.reduce((sum,row)=>sum+row.held,0)),
    mailIssues: rows.map(({audience,reason,count})=>({audience,reason,count})),
  };
}
