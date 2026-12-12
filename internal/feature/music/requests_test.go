package music

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"
)

// memRequests keeps share requests in memory; pending ones are joined to
// the tracks in repo, as the SQL joins user_tracks.
type memRequests struct {
	mu   sync.Mutex
	reqs []ShareRequest
	repo *memRepo
}

func newMemRequests() *memRequests { return &memRequests{} }

func (m *memRequests) CreateRequest(_ context.Context, r *ShareRequest) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	r.ID = uint64(len(m.reqs) + 1)
	m.reqs = append(m.reqs, *r)
	return nil
}

func (m *memRequests) LatestStatuses(_ context.Context, userID uint64) (map[uint64]string, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := map[uint64]string{}
	for _, r := range m.reqs {
		if r.UserID == userID {
			out[r.UserTrackID] = r.Status
		}
	}
	return out, nil
}

func (m *memRequests) pending(r ShareRequest) (pendingRequest, bool) {
	if r.Status != RequestPending || m.repo == nil {
		return pendingRequest{}, false
	}
	t, err := m.repo.Get(context.Background(), r.UserID, r.UserTrackID)
	if err != nil {
		return pendingRequest{}, false
	}
	return pendingRequest{ShareRequest: r, Track: *t, UserName: "Learner"}, true
}

func (m *memRequests) ListPending(context.Context) ([]pendingRequest, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := []pendingRequest{}
	for _, r := range m.reqs {
		if p, ok := m.pending(r); ok {
			out = append(out, p)
		}
	}
	return out, nil
}

func (m *memRequests) GetPending(_ context.Context, id uint64) (*pendingRequest, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, r := range m.reqs {
		if r.ID == id {
			if p, ok := m.pending(r); ok {
				return &p, nil
			}
		}
	}
	return nil, ErrNotFound
}

func (m *memRequests) Decide(_ context.Context, id uint64, status string, _ uint64, _ time.Time) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for i := range m.reqs {
		if m.reqs[i].ID == id && m.reqs[i].Status == RequestPending {
			m.reqs[i].Status = status
			return nil
		}
	}
	return ErrNotFound
}

func requestSetup(t *testing.T) (Service, *memRepo, *memShared, *memStore, *TrackView) {
	t.Helper()
	repo, shared, store := &memRepo{}, &memShared{}, newMemStore()
	svc := NewService(repo, shared, &memRequests{repo: repo}, store)
	v, err := upload(svc, store, 5, "Carol.mp3", "", mp3)
	if err != nil {
		t.Fatal(err)
	}
	return svc, repo, shared, store, v
}

func TestApprovedRequestJoinsTheSharedList(t *testing.T) {
	svc, repo, shared, store, v := requestSetup(t)
	ctx := context.Background()
	if err := svc.RequestShare(ctx, 5, v.ID); err != nil {
		t.Fatalf("request: %v", err)
	}
	lib, _ := svc.Library(ctx, 5)
	if lib.Tracks[0].RequestStatus != RequestPending {
		t.Errorf("status = %q, want pending", lib.Tracks[0].RequestStatus)
	}
	reqs, err := svc.PendingRequests(ctx)
	if err != nil || len(reqs) != 1 || reqs[0].Title != "Carol" || reqs[0].URL == "" {
		t.Fatalf("pending = %+v, %v; want the proposed track with a link", reqs, err)
	}

	sv, err := svc.ApproveRequest(ctx, 1, reqs[0].ID)
	if err != nil {
		t.Fatalf("approve: %v", err)
	}
	if sv.Title != "Carol" || len(shared.tracks) != 1 {
		t.Fatalf("shared = %+v; want Carol added", shared.tracks)
	}
	if got := shared.tracks[0].ObjectKey; got[:len(sharedPrefix)] != sharedPrefix {
		t.Errorf("shared key = %q, want a copy under %s", got, sharedPrefix)
	}
	// The learner keeps their own track and its object.
	if len(repo.tracks) != 1 || len(store.objects) != 2 {
		t.Errorf("rows %d, objects %d; want the learner's track kept and a copy made", len(repo.tracks), len(store.objects))
	}
	lib, _ = svc.Library(ctx, 5)
	if lib.Tracks[0].RequestStatus != RequestApproved {
		t.Errorf("status = %q, want approved", lib.Tracks[0].RequestStatus)
	}
	if _, err := svc.ApproveRequest(ctx, 1, reqs[0].ID); !errors.Is(err, ErrNotFound) {
		t.Errorf("approving twice: err = %v, want ErrNotFound", err)
	}
	if err := svc.RequestShare(ctx, 5, v.ID); !errors.Is(err, ErrAlreadyRequested) {
		t.Errorf("proposing an approved track: err = %v, want ErrAlreadyRequested", err)
	}
}

func TestRejectedRequestCanBeMadeAgain(t *testing.T) {
	svc, _, shared, _, v := requestSetup(t)
	ctx := context.Background()
	_ = svc.RequestShare(ctx, 5, v.ID)
	if err := svc.RequestShare(ctx, 5, v.ID); !errors.Is(err, ErrAlreadyRequested) {
		t.Fatalf("second request while pending: err = %v, want ErrAlreadyRequested", err)
	}
	reqs, _ := svc.PendingRequests(ctx)
	if err := svc.RejectRequest(ctx, 1, reqs[0].ID); err != nil {
		t.Fatalf("reject: %v", err)
	}
	if len(shared.tracks) != 0 {
		t.Error("a rejected track must not be shared")
	}
	if left, _ := svc.PendingRequests(ctx); len(left) != 0 {
		t.Errorf("pending after reject = %d, want 0", len(left))
	}
	if err := svc.RequestShare(ctx, 5, v.ID); err != nil {
		t.Errorf("proposing again after a rejection: %v", err)
	}
}

func TestOnlyYourOwnTrackCanBeProposed(t *testing.T) {
	svc, _, _, _, v := requestSetup(t)
	if err := svc.RequestShare(context.Background(), 6, v.ID); !errors.Is(err, ErrNotFound) {
		t.Fatalf("someone else's track: err = %v, want ErrNotFound", err)
	}
}
