package music

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"path/filepath"
	"strings"
	"time"
)

// Share requests: a learner proposes one of their own uploads for the
// shared list; an admin listens and approves it (the audio is copied under
// music/shared/ and it joins the end of the list) or rejects it. A track
// has at most one request waiting at a time.

const (
	RequestPending  = "pending"
	RequestApproved = "approved"
	RequestRejected = "rejected"
)

var ErrAlreadyRequested = errors.New("track already proposed")

type ShareRequest struct {
	ID          uint64
	UserTrackID uint64
	UserID      uint64
	Status      string
	CreatedAt   time.Time
}

// RequestView is a waiting request as an admin sees it: the learner's
// track, with a link to listen to it.
type RequestView struct {
	ID        uint64    `json:"id"`
	TrackID   uint64    `json:"track_id"`
	Title     string    `json:"title"`
	URL       string    `json:"url"`
	UserName  string    `json:"user_name"`
	CreatedAt time.Time `json:"created_at"`
}

type pendingRequest struct {
	ShareRequest
	Track    Track
	UserName string
}

type RequestRepository interface {
	CreateRequest(ctx context.Context, r *ShareRequest) error
	// LatestStatuses maps each of the user's tracks that was ever proposed
	// to its latest request's status.
	LatestStatuses(ctx context.Context, userID uint64) (map[uint64]string, error)
	ListPending(ctx context.Context) ([]pendingRequest, error)
	GetPending(ctx context.Context, id uint64) (*pendingRequest, error)
	Decide(ctx context.Context, id uint64, status string, adminID uint64, at time.Time) error
}

type requestRepository struct {
	db *sql.DB
}

func NewRequestRepository(db *sql.DB) RequestRepository {
	return &requestRepository{db: db}
}

func (r *requestRepository) CreateRequest(ctx context.Context, req *ShareRequest) error {
	res, err := r.db.ExecContext(ctx,
		"INSERT INTO shared_track_requests (user_track_id, user_id, status, created_at) VALUES (?, ?, ?, ?)",
		req.UserTrackID, req.UserID, req.Status, req.CreatedAt)
	if err != nil {
		return fmt.Errorf("create share request: %w", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		return fmt.Errorf("create share request id: %w", err)
	}
	req.ID = uint64(id)
	return nil
}

func (r *requestRepository) LatestStatuses(ctx context.Context, userID uint64) (map[uint64]string, error) {
	rows, err := r.db.QueryContext(ctx,
		"SELECT user_track_id, status FROM shared_track_requests WHERE user_id = ? ORDER BY id", userID)
	if err != nil {
		return nil, fmt.Errorf("share request statuses: %w", err)
	}
	defer rows.Close()
	out := map[uint64]string{}
	for rows.Next() {
		var trackID uint64
		var status string
		if err := rows.Scan(&trackID, &status); err != nil {
			return nil, fmt.Errorf("scan share request: %w", err)
		}
		out[trackID] = status // ordered by id, so the latest wins
	}
	return out, rows.Err()
}

const pendingQuery = `SELECT r.id, r.user_track_id, r.user_id, r.status, r.created_at,
	t.id, t.user_id, t.title, t.object_key, t.content_type, t.size_bytes, t.created_at, u.name
	FROM shared_track_requests r
	JOIN user_tracks t ON t.id = r.user_track_id
	JOIN users u ON u.id = r.user_id
	WHERE r.status = 'pending'`

func scanPending(row interface{ Scan(dest ...any) error }) (*pendingRequest, error) {
	var p pendingRequest
	err := row.Scan(&p.ID, &p.UserTrackID, &p.UserID, &p.Status, &p.CreatedAt,
		&p.Track.ID, &p.Track.UserID, &p.Track.Title, &p.Track.ObjectKey, &p.Track.ContentType, &p.Track.SizeBytes, &p.Track.CreatedAt,
		&p.UserName)
	if err != nil {
		return nil, err
	}
	return &p, nil
}

func (r *requestRepository) ListPending(ctx context.Context) ([]pendingRequest, error) {
	rows, err := r.db.QueryContext(ctx, pendingQuery+" ORDER BY r.created_at, r.id")
	if err != nil {
		return nil, fmt.Errorf("list share requests: %w", err)
	}
	defer rows.Close()
	out := []pendingRequest{}
	for rows.Next() {
		p, err := scanPending(rows)
		if err != nil {
			return nil, fmt.Errorf("scan share request: %w", err)
		}
		out = append(out, *p)
	}
	return out, rows.Err()
}

func (r *requestRepository) GetPending(ctx context.Context, id uint64) (*pendingRequest, error) {
	p, err := scanPending(r.db.QueryRowContext(ctx, pendingQuery+" AND r.id = ?", id))
	if errors.Is(err, sql.ErrNoRows) {
		return nil, ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get share request: %w", err)
	}
	return p, nil
}

// Decide settles a pending request; one already settled is ErrNotFound,
// so two admins can't both approve it.
func (r *requestRepository) Decide(ctx context.Context, id uint64, status string, adminID uint64, at time.Time) error {
	res, err := r.db.ExecContext(ctx,
		"UPDATE shared_track_requests SET status = ?, decided_by = ?, decided_at = ? WHERE id = ? AND status = 'pending'",
		status, adminID, at, id)
	if err != nil {
		return fmt.Errorf("decide share request: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return nil
}

// --- Service -------------------------------------------------------------

// RequestShare proposes one of the user's own tracks for the shared list.
func (s *service) RequestShare(ctx context.Context, userID, trackID uint64) error {
	if _, err := s.repo.Get(ctx, userID, trackID); err != nil {
		return err // not theirs, or gone
	}
	statuses, err := s.requests.LatestStatuses(ctx, userID)
	if err != nil {
		return err
	}
	if st := statuses[trackID]; st == RequestPending || st == RequestApproved {
		return ErrAlreadyRequested
	}
	return s.requests.CreateRequest(ctx, &ShareRequest{
		UserTrackID: trackID, UserID: userID, Status: RequestPending, CreatedAt: s.now(),
	})
}

func (s *service) PendingRequests(ctx context.Context) ([]RequestView, error) {
	reqs, err := s.requests.ListPending(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]RequestView, 0, len(reqs))
	for _, r := range reqs {
		link, err := s.store.DownloadURL(r.Track.ObjectKey, linkTTL)
		if err != nil {
			return nil, fmt.Errorf("track link: %w", err)
		}
		out = append(out, RequestView{ID: r.ID, TrackID: r.Track.ID, Title: r.Track.Title, URL: link, UserName: r.UserName, CreatedAt: r.CreatedAt})
	}
	return out, nil
}

// ApproveRequest copies the proposed track's audio under music/shared/ and
// adds it to the end of the shared list. The learner keeps their own copy.
func (s *service) ApproveRequest(ctx context.Context, adminID, id uint64) (*TrackView, error) {
	req, err := s.requests.GetPending(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := s.checkSharedRoom(ctx); err != nil {
		return nil, err
	}
	body, err := s.store.Get(ctx, req.Track.ObjectKey)
	if err != nil {
		return nil, fmt.Errorf("read proposed track: %w", err)
	}
	key := sharedPrefix + randomHex(12) + strings.ToLower(filepath.Ext(req.Track.ObjectKey))
	if err := s.store.Put(ctx, key, req.Track.ContentType, body); err != nil {
		return nil, fmt.Errorf("copy proposed track: %w", err)
	}
	// Settle the request first: if another admin got there, nothing is added.
	if err := s.requests.Decide(ctx, id, RequestApproved, adminID, s.now()); err != nil {
		_ = s.store.Delete(ctx, key)
		return nil, err
	}
	return s.addShared(ctx, adminID, key, req.Track.ContentType, len(body), req.Track.Title, "Đề xuất bởi "+req.UserName)
}

func (s *service) RejectRequest(ctx context.Context, adminID, id uint64) error {
	return s.requests.Decide(ctx, id, RequestRejected, adminID, s.now())
}
