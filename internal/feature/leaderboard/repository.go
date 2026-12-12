package leaderboard

import (
	"context"
	"database/sql"
	"fmt"
	"time"
)

type Repository interface {
	// All returns every learner with some XP or at least one graded
	// submission. With a non-zero `since`, only XP granted and tests
	// submitted from then on count, and learners with neither are left
	// out; LifetimeXP is still the user's whole XP.
	All(ctx context.Context, since time.Time) ([]Stats, error)
}

type repository struct {
	db *sql.DB
}

func NewRepository(db *sql.DB) Repository {
	return &repository{db: db}
}

// Only graded submissions count as a finished test: pending ones may still
// fail, and failed ones never got a result. Per-skill counts come from the
// test each submission answered.
const allQuery = `
SELECT u.id, u.name, COALESCE(u.image_url, ''), u.equipped_avatar, u.equipped_frame, u.xp, u.xp,
       COALESCE(SUM(t.skill = 'reading'), 0),
       COALESCE(SUM(t.skill = 'listening'), 0),
       COALESCE(SUM(t.skill = 'writing'), 0),
       COALESCE(SUM(t.skill = 'speaking'), 0)
FROM users u
LEFT JOIN submissions s ON s.user_id = u.id AND s.status = 'graded'
LEFT JOIN tests t ON t.id = s.test_id
GROUP BY u.id, u.name, u.image_url, u.equipped_avatar, u.equipped_frame, u.xp
HAVING u.xp > 0 OR COUNT(s.id) > 0`

// The weekly board: XP is what submission_xp_grants recorded since the
// week began (every XP grant goes through it), and the tests are the
// graded submissions handed in since then.
const sinceQuery = `
SELECT u.id, u.name, COALESCE(u.image_url, ''), u.equipped_avatar, u.equipped_frame,
       COALESCE(MAX(g.xp), 0), u.xp,
       COALESCE(SUM(t.skill = 'reading'), 0),
       COALESCE(SUM(t.skill = 'listening'), 0),
       COALESCE(SUM(t.skill = 'writing'), 0),
       COALESCE(SUM(t.skill = 'speaking'), 0)
FROM users u
LEFT JOIN (
    SELECT user_id, SUM(xp_awarded) AS xp
    FROM submission_xp_grants
    WHERE granted_at >= ?
    GROUP BY user_id
) g ON g.user_id = u.id
LEFT JOIN submissions s ON s.user_id = u.id AND s.status = 'graded' AND s.submitted_at >= ?
LEFT JOIN tests t ON t.id = s.test_id
GROUP BY u.id, u.name, u.image_url, u.equipped_avatar, u.equipped_frame, u.xp
HAVING COALESCE(MAX(g.xp), 0) > 0 OR COUNT(s.id) > 0`

func (r *repository) All(ctx context.Context, since time.Time) ([]Stats, error) {
	var (
		rows *sql.Rows
		err  error
	)
	if since.IsZero() {
		rows, err = r.db.QueryContext(ctx, allQuery)
	} else {
		since = since.UTC()
		rows, err = r.db.QueryContext(ctx, sinceQuery, since, since)
	}
	if err != nil {
		return nil, fmt.Errorf("leaderboard query: %w", err)
	}
	defer rows.Close()

	var out []Stats
	for rows.Next() {
		var s Stats
		var avatar, frame sql.NullString
		if err := rows.Scan(&s.UserID, &s.Name, &s.ImageURL, &avatar, &frame, &s.XP, &s.LifetimeXP,
			&s.Reading, &s.Listening, &s.Writing, &s.Speaking); err != nil {
			return nil, fmt.Errorf("scan leaderboard row: %w", err)
		}
		if avatar.Valid {
			s.EquippedAvatar = &avatar.String
		}
		if frame.Valid {
			s.EquippedFrame = &frame.String
		}
		out = append(out, s)
	}
	return out, rows.Err()
}
