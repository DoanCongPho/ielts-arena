package leaderboard

import (
	"context"
	"testing"
	"time"
)

type fakeRepo struct {
	stats []Stats
	since time.Time
}

func (f *fakeRepo) All(ctx context.Context, since time.Time) ([]Stats, error) {
	f.since = since
	return append([]Stats{}, f.stats...), nil
}

func newBoard(stats ...Stats) Service { return NewService(&fakeRepo{stats: stats}) }

func ids(entries []Entry) []uint64 {
	out := make([]uint64, len(entries))
	for i, e := range entries {
		out[i] = e.UserID
	}
	return out
}

func equalIDs(a, b []uint64) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

var sample = []Stats{
	{UserID: 1, Name: "An", XP: 300, Reading: 1},
	{UserID: 2, Name: "Bình", XP: 900, Reading: 1, Writing: 1},
	{UserID: 3, Name: "Chi", XP: 120, Reading: 3, Listening: 2, Speaking: 1},
	{UserID: 4, Name: "Dũng", XP: 300, Listening: 4},
}

func TestRanksByXPWithAttemptsAsTieBreak(t *testing.T) {
	b, err := newBoard(sample...).Board(context.Background(), SortXP, PeriodAll, 0, 10)
	if err != nil {
		t.Fatal(err)
	}
	if got, want := ids(b.Entries), []uint64{2, 4, 1, 3}; !equalIDs(got, want) {
		t.Errorf("order = %v, want %v", got, want)
	}
	// 4 and 1 have the same XP, so they share rank 2 and the next is 4th.
	ranks := [4]int{b.Entries[0].Rank, b.Entries[1].Rank, b.Entries[2].Rank, b.Entries[3].Rank}
	if ranks != [4]int{1, 2, 2, 4} {
		t.Errorf("ranks = %v, want [1 2 2 4]", ranks)
	}
}

func TestRanksByAttempts(t *testing.T) {
	b, err := newBoard(sample...).Board(context.Background(), SortAttempts, PeriodAll, 0, 10)
	if err != nil {
		t.Fatal(err)
	}
	if got, want := ids(b.Entries), []uint64{3, 4, 2, 1}; !equalIDs(got, want) {
		t.Errorf("order = %v, want %v", got, want)
	}
	first := b.Entries[0]
	if first.Attempts != 6 || first.Skills.Reading != 3 || first.Skills.Listening != 2 || first.Skills.Speaking != 1 {
		t.Errorf("first row = %+v, want 6 attempts (3 reading, 2 listening, 1 speaking)", first)
	}
}

func TestCallerBelowTheCutComesBackAsMe(t *testing.T) {
	b, err := newBoard(sample...).Board(context.Background(), SortXP, PeriodAll, 3, 2)
	if err != nil {
		t.Fatal(err)
	}
	if len(b.Entries) != 2 || b.Total != 4 {
		t.Fatalf("entries = %d, total = %d; want 2 and 4", len(b.Entries), b.Total)
	}
	if b.Me == nil || b.Me.UserID != 3 || b.Me.Rank != 4 || !b.Me.IsMe {
		t.Errorf("me = %+v, want user 3 at rank 4", b.Me)
	}
}

func TestCallerInTheTopIsMarkedNotRepeated(t *testing.T) {
	b, err := newBoard(sample...).Board(context.Background(), SortXP, PeriodAll, 2, 2)
	if err != nil {
		t.Fatal(err)
	}
	if !b.Entries[0].IsMe || b.Me != nil {
		t.Errorf("caller in the top: IsMe = %v, Me = %+v; want true and nil", b.Entries[0].IsMe, b.Me)
	}
}

func TestUnknownSortFallsBackToXP(t *testing.T) {
	b, err := newBoard(sample...).Board(context.Background(), Sort("banana"), Period("banana"), 0, 0)
	if err != nil {
		t.Fatal(err)
	}
	if b.Sort != SortXP || b.Period != PeriodAll || b.Entries[0].UserID != 2 {
		t.Errorf("sort = %q, first = %d; want xp and user 2", b.Sort, b.Entries[0].UserID)
	}
}

func TestWeekStartsMondayMidnightVietnamTime(t *testing.T) {
	cases := []struct{ now, start string }{
		// Wednesday afternoon in Vietnam.
		{"2026-12-09T08:00:00Z", "2026-12-06T17:00:00Z"},
		// Sunday 23:30 in Vietnam is still the week that began Monday the 7th.
		{"2026-12-13T16:30:00Z", "2026-12-06T17:00:00Z"},
		// Monday 00:30 in Vietnam (Sunday evening UTC) starts a new week.
		{"2026-12-13T17:30:00Z", "2026-12-13T17:00:00Z"},
	}
	for _, c := range cases {
		now, _ := time.Parse(time.RFC3339, c.now)
		want, _ := time.Parse(time.RFC3339, c.start)
		start, end := WeekBounds(now)
		if !start.Equal(want) || !end.Equal(want.AddDate(0, 0, 7)) {
			t.Errorf("WeekBounds(%s) = %s..%s, want start %s", c.now, start.UTC(), end.UTC(), want)
		}
	}
}

func TestWeeklyBoardAsksForThisWeekAndKeepsLifetimeLevel(t *testing.T) {
	repo := &fakeRepo{stats: []Stats{
		{UserID: 1, Name: "An", XP: 50, LifetimeXP: 5000, Reading: 1},
		{UserID: 2, Name: "Bình", XP: 80, LifetimeXP: 100, Listening: 1},
	}}
	now, _ := time.Parse(time.RFC3339, "2026-12-09T08:00:00Z")
	svc := &service{repo: repo, now: func() time.Time { return now }}
	b, err := svc.Board(context.Background(), SortXP, PeriodWeek, 1, 10)
	if err != nil {
		t.Fatal(err)
	}
	wantSince, _ := time.Parse(time.RFC3339, "2026-12-06T17:00:00Z")
	if !repo.since.Equal(wantSince) || b.WeekStart == nil || !b.WeekStart.Equal(wantSince) {
		t.Errorf("since = %s, week_start = %v; want %s", repo.since, b.WeekStart, wantSince)
	}
	if b.Period != PeriodWeek || b.Entries[0].UserID != 2 || b.Entries[0].XP != 80 {
		t.Errorf("weekly board = %+v; want user 2 first with 80 XP", b)
	}
	if b.Entries[1].Level <= b.Entries[0].Level {
		t.Errorf("levels = %d, %d; want the 5000-XP learner's level higher", b.Entries[1].Level, b.Entries[0].Level)
	}
}

func TestAllTimeBoardAsksForEverything(t *testing.T) {
	repo := &fakeRepo{stats: sample}
	if _, err := NewService(repo).Board(context.Background(), SortXP, PeriodAll, 0, 10); err != nil {
		t.Fatal(err)
	}
	if !repo.since.IsZero() {
		t.Errorf("since = %s, want zero", repo.since)
	}
}
