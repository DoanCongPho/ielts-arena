package leaderboard

import (
	"context"
	"sort"
	"time"

	"github/DoanCongPho/game-arena/internal/platform/leveling"
)

const (
	DefaultLimit = 50
	MaxLimit     = 100
)

type Service interface {
	// Board ranks everyone by `by` over `period` and returns the top
	// `limit`, marking the caller's row; if the caller is ranked below the
	// cut, their row comes back in Board.Me.
	Board(ctx context.Context, by Sort, period Period, userID uint64, limit int) (*Board, error)
}

type service struct {
	repo Repository
	now  func() time.Time
}

func NewService(repo Repository) Service {
	return &service{repo: repo, now: time.Now}
}

// vietnam is the learners' clock: the week turns over at Monday 00:00
// there. A fixed offset (Vietnam has no daylight saving) so the server
// needs no time zone database.
var vietnam = time.FixedZone("ICT", 7*60*60)

// WeekBounds returns the Monday 00:00 (Vietnam time) that starts the week
// containing t, and the Monday after it.
func WeekBounds(t time.Time) (time.Time, time.Time) {
	local := t.In(vietnam)
	daysSinceMonday := (int(local.Weekday()) + 6) % 7
	start := time.Date(local.Year(), local.Month(), local.Day()-daysSinceMonday, 0, 0, 0, 0, vietnam)
	return start, start.AddDate(0, 0, 7)
}

func (s *service) Board(ctx context.Context, by Sort, period Period, userID uint64, limit int) (*Board, error) {
	if by != SortAttempts {
		by = SortXP
	}
	if period != PeriodWeek {
		period = PeriodAll
	}
	if limit <= 0 {
		limit = DefaultLimit
	}
	if limit > MaxLimit {
		limit = MaxLimit
	}

	board := &Board{Sort: by, Period: period, Entries: []Entry{}}
	var since time.Time
	if period == PeriodWeek {
		start, end := WeekBounds(s.now())
		board.WeekStart, board.WeekEnd = &start, &end
		since = start
	}

	all, err := s.repo.All(ctx, since)
	if err != nil {
		return nil, err
	}
	board.Total = len(all)

	// Primary key first, the other as tie-break, then oldest account, so
	// the order is stable between requests.
	primary := func(st Stats) int { return st.XP }
	secondary := func(st Stats) int { return st.Attempts() }
	if by == SortAttempts {
		primary, secondary = secondary, primary
	}
	sort.SliceStable(all, func(i, j int) bool {
		a, b := all[i], all[j]
		if primary(a) != primary(b) {
			return primary(a) > primary(b)
		}
		if secondary(a) != secondary(b) {
			return secondary(a) > secondary(b)
		}
		return a.UserID < b.UserID
	})

	rank := 0
	for i, st := range all {
		// Standard competition ranking: equal scores share a rank (1, 2, 2, 4).
		if i == 0 || primary(st) != primary(all[i-1]) {
			rank = i + 1
		}
		e := toEntry(st, rank, st.UserID == userID)
		if i < limit {
			board.Entries = append(board.Entries, e)
		} else if e.IsMe {
			board.Me = &e
		}
	}
	return board, nil
}

func toEntry(st Stats, rank int, isMe bool) Entry {
	level, _, _ := leveling.LevelForXP(st.LifetimeXP)
	return Entry{
		Rank:           rank,
		UserID:         st.UserID,
		Name:           st.Name,
		ImageURL:       st.ImageURL,
		EquippedAvatar: st.EquippedAvatar,
		EquippedFrame:  st.EquippedFrame,
		Level:          level,
		XP:             st.XP,
		Attempts:       st.Attempts(),
		Skills: Skills{
			Reading:   st.Reading,
			Listening: st.Listening,
			Writing:   st.Writing,
			Speaking:  st.Speaking,
		},
		IsMe: isMe,
	}
}
