// Package leaderboard ranks learners by XP or by how many tests they've
// finished, with a per-skill breakdown, over all time or over the current
// week. It owns no table: it reads users (XP, name, worn shop items), XP
// grants and graded submissions.
package leaderboard

import "time"

// Stats is one learner's standing, before ranking.
type Stats struct {
	UserID         uint64
	Name           string
	ImageURL       string
	EquippedAvatar *string
	EquippedFrame  *string
	// XP is what the board ranks: lifetime XP, or the XP earned in the
	// period. LifetimeXP always decides the level shown.
	XP         int
	LifetimeXP int
	Reading    int
	Listening  int
	Writing    int
	Speaking   int
}

// Attempts is every finished test, all skills together.
func (s Stats) Attempts() int {
	return s.Reading + s.Listening + s.Writing + s.Speaking
}

// Sort is what the board is ranked by.
type Sort string

const (
	SortXP       Sort = "xp"
	SortAttempts Sort = "attempts"
)

// Period is the stretch of time the board counts.
type Period string

const (
	PeriodAll  Period = "all"
	PeriodWeek Period = "week"
)

// Entry is a ranked row as the API serves it.
type Entry struct {
	Rank           int     `json:"rank"`
	UserID         uint64  `json:"user_id"`
	Name           string  `json:"name"`
	ImageURL       string  `json:"image_url"`
	EquippedAvatar *string `json:"equipped_avatar"`
	EquippedFrame  *string `json:"equipped_frame"`
	Level          int     `json:"level"`
	XP             int     `json:"xp"`
	Attempts       int     `json:"attempts"`
	Skills         Skills  `json:"skills"`
	IsMe           bool    `json:"is_me"`
}

type Skills struct {
	Reading   int `json:"reading"`
	Listening int `json:"listening"`
	Writing   int `json:"writing"`
	Speaking  int `json:"speaking"`
}

type Board struct {
	Sort   Sort   `json:"sort"`
	Period Period `json:"period"`
	// WeekStart and WeekEnd bound the weekly board (Monday 00:00 to the
	// next Monday, Vietnam time); empty on the all-time board.
	WeekStart *time.Time `json:"week_start,omitempty"`
	WeekEnd   *time.Time `json:"week_end,omitempty"`
	Entries   []Entry    `json:"entries"`
	// Me is the caller's own row, set when they're ranked but outside the
	// entries shown, so the page can still say where they stand.
	Me *Entry `json:"me"`
	// Total is how many learners are ranked (anyone with XP or a test done).
	Total int `json:"total"`
}
