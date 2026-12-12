package music

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log"
	"strings"
	"time"
	"unicode/utf8"
)

// Shared tracks are the ones every learner hears: an admin uploads them
// (the routes are behind RequireAdmin). A licence note is optional; when
// given it's shown beside the track. They play in place of the built-in
// carols once there is at least one, in the order an admin sets
// (ReorderShared).

const (
	// MaxSharedTracks caps the shared list.
	MaxSharedTracks = 100
	// maxLicenseRunes caps a shared track's licence note.
	maxLicenseRunes = 300
	sharedPrefix    = "music/shared/"
)

var (
	ErrTooManyShared = errors.New("too many shared tracks")
	// ErrBadOrder: a new order that isn't exactly the current shared tracks.
	ErrBadOrder = errors.New("order must list every shared track once")
)

type SharedTrack struct {
	ID          uint64
	Title       string
	License     string
	ObjectKey   string
	ContentType string
	SizeBytes   int
	UploadedBy  uint64
	// Position orders the list, lowest first; ties keep upload order.
	Position  int
	CreatedAt time.Time
}

type SharedRepository interface {
	ListShared(ctx context.Context) ([]SharedTrack, error)
	CountShared(ctx context.Context) (int, error)
	CreateShared(ctx context.Context, t *SharedTrack) error
	GetShared(ctx context.Context, id uint64) (*SharedTrack, error)
	DeleteShared(ctx context.Context, id uint64) error
	// ReorderShared gives the tracks positions 1..n in the order of ids.
	ReorderShared(ctx context.Context, ids []uint64) error
}

type sharedRepository struct {
	db *sql.DB
}

func NewSharedRepository(db *sql.DB) SharedRepository {
	return &sharedRepository{db: db}
}

const sharedColumns = "id, title, license, object_key, content_type, size_bytes, uploaded_by, position, created_at"

func scanShared(row interface{ Scan(dest ...any) error }) (*SharedTrack, error) {
	var t SharedTrack
	if err := row.Scan(&t.ID, &t.Title, &t.License, &t.ObjectKey, &t.ContentType, &t.SizeBytes, &t.UploadedBy, &t.Position, &t.CreatedAt); err != nil {
		return nil, err
	}
	return &t, nil
}

func (r *sharedRepository) ListShared(ctx context.Context) ([]SharedTrack, error) {
	rows, err := r.db.QueryContext(ctx, "SELECT "+sharedColumns+" FROM shared_tracks ORDER BY position, created_at, id")
	if err != nil {
		return nil, fmt.Errorf("list shared tracks: %w", err)
	}
	defer rows.Close()
	out := []SharedTrack{}
	for rows.Next() {
		t, err := scanShared(rows)
		if err != nil {
			return nil, fmt.Errorf("scan shared track: %w", err)
		}
		out = append(out, *t)
	}
	return out, rows.Err()
}

func (r *sharedRepository) CountShared(ctx context.Context) (int, error) {
	var n int
	if err := r.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM shared_tracks").Scan(&n); err != nil {
		return 0, fmt.Errorf("count shared tracks: %w", err)
	}
	return n, nil
}

func (r *sharedRepository) CreateShared(ctx context.Context, t *SharedTrack) error {
	res, err := r.db.ExecContext(ctx,
		"INSERT INTO shared_tracks (title, license, object_key, content_type, size_bytes, uploaded_by, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
		t.Title, t.License, t.ObjectKey, t.ContentType, t.SizeBytes, t.UploadedBy, t.Position, t.CreatedAt)
	if err != nil {
		return fmt.Errorf("create shared track: %w", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		return fmt.Errorf("create shared track id: %w", err)
	}
	t.ID = uint64(id)
	return nil
}

func (r *sharedRepository) GetShared(ctx context.Context, id uint64) (*SharedTrack, error) {
	t, err := scanShared(r.db.QueryRowContext(ctx, "SELECT "+sharedColumns+" FROM shared_tracks WHERE id = ?", id))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get shared track: %w", err)
	}
	return t, nil
}

func (r *sharedRepository) DeleteShared(ctx context.Context, id uint64) error {
	res, err := r.db.ExecContext(ctx, "DELETE FROM shared_tracks WHERE id = ?", id)
	if err != nil {
		return fmt.Errorf("delete shared track: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *sharedRepository) ReorderShared(ctx context.Context, ids []uint64) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("reorder shared tracks: %w", err)
	}
	defer func() { _ = tx.Rollback() }()
	for i, id := range ids {
		if _, err := tx.ExecContext(ctx, "UPDATE shared_tracks SET position = ? WHERE id = ?", i+1, id); err != nil {
			return fmt.Errorf("reorder shared tracks: %w", err)
		}
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("reorder shared tracks: %w", err)
	}
	return nil
}

// --- Service -------------------------------------------------------------

func (s *service) sharedViews(ctx context.Context) ([]TrackView, error) {
	tracks, err := s.shared.ListShared(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]TrackView, 0, len(tracks))
	for _, t := range tracks {
		link, err := s.store.DownloadURL(t.ObjectKey, linkTTL)
		if err != nil {
			return nil, fmt.Errorf("track link: %w", err)
		}
		out = append(out, TrackView{ID: t.ID, Title: t.Title, License: t.License, URL: link, SizeBytes: t.SizeBytes, CreatedAt: t.CreatedAt})
	}
	return out, nil
}

func (s *service) RequestSharedUpload(ctx context.Context, filename string, size int) (*UploadSlot, error) {
	contentType, ext, err := checkFile(filename, size)
	if err != nil {
		return nil, err
	}
	if err := s.checkSharedRoom(ctx); err != nil {
		return nil, err
	}
	key := sharedPrefix + randomHex(12) + ext
	link, err := s.store.UploadURL(key, uploadTTL)
	if err != nil {
		return nil, fmt.Errorf("upload link: %w", err)
	}
	return &UploadSlot{Key: key, UploadURL: link, ContentType: contentType}, nil
}

func (s *service) checkSharedRoom(ctx context.Context) error {
	n, err := s.shared.CountShared(ctx)
	if err != nil {
		return err
	}
	if n >= MaxSharedTracks {
		return ErrTooManyShared
	}
	return nil
}

func (s *service) ConfirmShared(ctx context.Context, adminID uint64, key, filename, title, license string) (*TrackView, error) {
	license = cleanLicense(license)
	contentType, size, refuse, err := s.checkUploaded(ctx, sharedPrefix, key)
	if err != nil {
		return nil, err
	}
	if err := s.checkSharedRoom(ctx); err != nil {
		return refuse(err)
	}
	v, err := s.addShared(ctx, adminID, key, contentType, size, cleanTitle(title, filename), license)
	if err != nil {
		_, _ = refuse(nil)
		return nil, err
	}
	return v, nil
}

// addShared records an object already under music/shared/ as a shared
// track, at the end of the list.
func (s *service) addShared(ctx context.Context, adminID uint64, key, contentType string, size int, title, license string) (*TrackView, error) {
	existing, err := s.shared.ListShared(ctx)
	if err != nil {
		return nil, err
	}
	last := 0
	for _, e := range existing {
		last = max(last, e.Position)
	}
	t := &SharedTrack{
		Title:       title,
		License:     license,
		ObjectKey:   key,
		ContentType: contentType,
		SizeBytes:   size,
		UploadedBy:  adminID,
		Position:    last + 1,
		CreatedAt:   s.now(),
	}
	if err := s.shared.CreateShared(ctx, t); err != nil {
		return nil, err
	}
	link, err := s.store.DownloadURL(t.ObjectKey, linkTTL)
	if err != nil {
		return nil, fmt.Errorf("track link: %w", err)
	}
	return &TrackView{ID: t.ID, Title: t.Title, License: t.License, URL: link, SizeBytes: t.SizeBytes, CreatedAt: t.CreatedAt}, nil
}

func (s *service) DeleteShared(ctx context.Context, id uint64) error {
	t, err := s.shared.GetShared(ctx, id)
	if err != nil {
		return err
	}
	if err := s.shared.DeleteShared(ctx, id); err != nil {
		return err
	}
	if err := s.store.Delete(ctx, t.ObjectKey); err != nil {
		log.Printf("music: delete object %s: %v", t.ObjectKey, err)
	}
	return nil
}

// ReorderShared puts the shared tracks in the order of ids, which must
// name every shared track exactly once.
func (s *service) ReorderShared(ctx context.Context, ids []uint64) error {
	tracks, err := s.shared.ListShared(ctx)
	if err != nil {
		return err
	}
	if len(ids) != len(tracks) {
		return ErrBadOrder
	}
	want := make(map[uint64]bool, len(tracks))
	for _, t := range tracks {
		want[t.ID] = true
	}
	for _, id := range ids {
		if !want[id] {
			return ErrBadOrder // unknown, or listed twice
		}
		delete(want, id)
	}
	return s.shared.ReorderShared(ctx, ids)
}

// cleanLicense trims the licence note and cuts it to maxLicenseRunes.
func cleanLicense(license string) string {
	l := strings.Join(strings.Fields(license), " ")
	if utf8.RuneCountInString(l) > maxLicenseRunes {
		l = string([]rune(l)[:maxLicenseRunes])
	}
	return l
}
