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
// (the routes are behind RequireAdmin) and must say where each came from
// and on what licence, because they're played to the public. They play in
// place of the built-in carols once there is at least one.

const (
	// MaxSharedTracks caps the shared list.
	MaxSharedTracks = 100
	// maxLicenseRunes caps a shared track's licence note.
	maxLicenseRunes = 300
	sharedPrefix    = "music/shared/"
)

var (
	ErrNoLicense     = errors.New("license required")
	ErrTooManyShared = errors.New("too many shared tracks")
)

type SharedTrack struct {
	ID          uint64
	Title       string
	License     string
	ObjectKey   string
	ContentType string
	SizeBytes   int
	UploadedBy  uint64
	CreatedAt   time.Time
}

type SharedRepository interface {
	ListShared(ctx context.Context) ([]SharedTrack, error)
	CountShared(ctx context.Context) (int, error)
	CreateShared(ctx context.Context, t *SharedTrack) error
	GetShared(ctx context.Context, id uint64) (*SharedTrack, error)
	DeleteShared(ctx context.Context, id uint64) error
}

type sharedRepository struct {
	db *sql.DB
}

func NewSharedRepository(db *sql.DB) SharedRepository {
	return &sharedRepository{db: db}
}

const sharedColumns = "id, title, license, object_key, content_type, size_bytes, uploaded_by, created_at"

func scanShared(row interface{ Scan(dest ...any) error }) (*SharedTrack, error) {
	var t SharedTrack
	if err := row.Scan(&t.ID, &t.Title, &t.License, &t.ObjectKey, &t.ContentType, &t.SizeBytes, &t.UploadedBy, &t.CreatedAt); err != nil {
		return nil, err
	}
	return &t, nil
}

func (r *sharedRepository) ListShared(ctx context.Context) ([]SharedTrack, error) {
	rows, err := r.db.QueryContext(ctx, "SELECT "+sharedColumns+" FROM shared_tracks ORDER BY created_at, id")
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
		"INSERT INTO shared_tracks (title, license, object_key, content_type, size_bytes, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
		t.Title, t.License, t.ObjectKey, t.ContentType, t.SizeBytes, t.UploadedBy, t.CreatedAt)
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
	if license == "" {
		return nil, ErrNoLicense
	}
	contentType, size, refuse, err := s.checkUploaded(ctx, sharedPrefix, key)
	if err != nil {
		return nil, err
	}
	if err := s.checkSharedRoom(ctx); err != nil {
		return refuse(err)
	}
	t := &SharedTrack{
		Title:       cleanTitle(title, filename),
		License:     license,
		ObjectKey:   key,
		ContentType: contentType,
		SizeBytes:   size,
		UploadedBy:  adminID,
		CreatedAt:   s.now(),
	}
	if err := s.shared.CreateShared(ctx, t); err != nil {
		_, _ = refuse(nil)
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

// cleanLicense trims the licence note and cuts it to maxLicenseRunes.
func cleanLicense(license string) string {
	l := strings.Join(strings.Fields(license), " ")
	if utf8.RuneCountInString(l) > maxLicenseRunes {
		l = string([]rune(l)[:maxLicenseRunes])
	}
	return l
}
