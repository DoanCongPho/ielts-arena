package music

import (
	"context"
	"errors"
	"slices"
	"sort"
	"strings"
	"sync"
	"testing"
)

type memShared struct {
	mu     sync.Mutex
	tracks []SharedTrack
	next   uint64
}

func (m *memShared) ListShared(context.Context) ([]SharedTrack, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	out := append([]SharedTrack{}, m.tracks...)
	sort.SliceStable(out, func(i, j int) bool { return out[i].Position < out[j].Position })
	return out, nil
}

func (m *memShared) ReorderShared(_ context.Context, ids []uint64) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for i, id := range ids {
		for j := range m.tracks {
			if m.tracks[j].ID == id {
				m.tracks[j].Position = i + 1
			}
		}
	}
	return nil
}

func (m *memShared) CountShared(context.Context) (int, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	return len(m.tracks), nil
}

func (m *memShared) CreateShared(_ context.Context, t *SharedTrack) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.next++
	t.ID = m.next
	m.tracks = append(m.tracks, *t)
	return nil
}

func (m *memShared) GetShared(_ context.Context, id uint64) (*SharedTrack, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for _, t := range m.tracks {
		if t.ID == id {
			c := t
			return &c, nil
		}
	}
	return nil, ErrNotFound
}

func (m *memShared) DeleteShared(_ context.Context, id uint64) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	for i, t := range m.tracks {
		if t.ID == id {
			m.tracks = append(m.tracks[:i], m.tracks[i+1:]...)
			return nil
		}
	}
	return ErrNotFound
}

func uploadShared(svc Service, store *memStore, filename, license string, body []byte) (*TrackView, error) {
	ctx := context.Background()
	slot, err := svc.RequestSharedUpload(ctx, filename, len(body))
	if err != nil {
		return nil, err
	}
	if err := store.Put(ctx, slot.Key, slot.ContentType, body); err != nil {
		return nil, err
	}
	return svc.ConfirmShared(ctx, 1, slot.Key, filename, "", license)
}

func TestSharedTrackIsInEveryLearnersLibrary(t *testing.T) {
	shared, store := &memShared{}, newMemStore()
	svc := NewService(&memRepo{}, shared, newMemRequests(), store)

	v, err := uploadShared(svc, store, "Snow Waltz.mp3", "  CC0 ·\n pixabay.com/music/123 ", mp3)
	if err != nil {
		t.Fatalf("upload: %v", err)
	}
	if !strings.HasPrefix(v.URL, "get:music/shared/") {
		t.Errorf("url = %q, want a link under music/shared/", v.URL)
	}
	if v.License != "CC0 · pixabay.com/music/123" {
		t.Errorf("license = %q, want it trimmed to one line", v.License)
	}
	for _, user := range []uint64{1, 7, 8} {
		lib, err := svc.Library(context.Background(), user)
		if err != nil || len(lib.Shared) != 1 || lib.Shared[0].Title != "Snow Waltz" {
			t.Errorf("user %d library = %+v, %v; want the shared track", user, lib, err)
		}
		if len(lib.Tracks) != 0 {
			t.Errorf("user %d: a shared track must not count as their own", user)
		}
	}
}

func TestSharedTrackNeedsNoLicence(t *testing.T) {
	store := newMemStore()
	svc := NewService(&memRepo{}, &memShared{}, newMemRequests(), store)
	v, err := uploadShared(svc, store, "a.mp3", "   ", mp3)
	if err != nil {
		t.Fatalf("upload without a licence: %v", err)
	}
	if v.License != "" {
		t.Errorf("license = %q, want empty", v.License)
	}
}

func TestSharedConfirmOnlyTakesSharedKeys(t *testing.T) {
	store := newMemStore()
	svc := NewService(&memRepo{}, &memShared{}, newMemRequests(), store)
	ctx := context.Background()
	// A learner's own upload can't be turned into a shared track.
	slot, err := svc.RequestUpload(ctx, 5, "a.mp3", len(mp3))
	if err != nil {
		t.Fatal(err)
	}
	_ = store.Put(ctx, slot.Key, slot.ContentType, mp3)
	for _, key := range []string{slot.Key, "music/shared/../5/x.mp3", "music/shared/a/b.mp3"} {
		if _, err := svc.ConfirmShared(ctx, 1, key, "a.mp3", "", "CC0"); !errors.Is(err, ErrNotFound) {
			t.Errorf("confirming %q: err = %v, want ErrNotFound", key, err)
		}
	}
	if _, ok := store.objects[slot.Key]; !ok {
		t.Error("a refused claim must not delete the learner's object")
	}
}

func TestSharedUploadRefusesWhatIsNotAudio(t *testing.T) {
	store := newMemStore()
	svc := NewService(&memRepo{}, &memShared{}, newMemRequests(), store)
	if _, err := uploadShared(svc, store, "page.mp3", "CC0", []byte("<html>hi</html>")); !errors.Is(err, ErrNotAudio) {
		t.Fatalf("err = %v, want ErrNotAudio", err)
	}
	if len(store.objects) != 0 {
		t.Error("the refused upload must be deleted")
	}
}

func TestDeleteSharedRemovesRowAndObject(t *testing.T) {
	shared, store := &memShared{}, newMemStore()
	svc := NewService(&memRepo{}, shared, newMemRequests(), store)
	v, err := uploadShared(svc, store, "a.mp3", "CC0", mp3)
	if err != nil {
		t.Fatal(err)
	}
	if err := svc.DeleteShared(context.Background(), v.ID); err != nil {
		t.Fatalf("delete: %v", err)
	}
	if len(store.objects) != 0 || len(shared.tracks) != 0 {
		t.Errorf("left %d objects, %d rows; want none", len(store.objects), len(shared.tracks))
	}
	if err := svc.DeleteShared(context.Background(), v.ID); !errors.Is(err, ErrNotFound) {
		t.Errorf("second delete: err = %v, want ErrNotFound", err)
	}
}

func sharedTitles(t *testing.T, svc Service) []string {
	t.Helper()
	lib, err := svc.Library(context.Background(), 1)
	if err != nil {
		t.Fatal(err)
	}
	var out []string
	for _, v := range lib.Shared {
		out = append(out, v.Title)
	}
	return out
}

func TestReorderSharedChangesThePlayOrder(t *testing.T) {
	store := newMemStore()
	svc := NewService(&memRepo{}, &memShared{}, newMemRequests(), store)
	var ids []uint64
	for _, name := range []string{"A.mp3", "B.mp3", "C.mp3"} {
		v, err := uploadShared(svc, store, name, "", mp3)
		if err != nil {
			t.Fatal(err)
		}
		ids = append(ids, v.ID)
	}
	if got := sharedTitles(t, svc); !slices.Equal(got, []string{"A", "B", "C"}) {
		t.Fatalf("before = %v, want upload order", got)
	}
	if err := svc.ReorderShared(context.Background(), []uint64{ids[2], ids[0], ids[1]}); err != nil {
		t.Fatalf("reorder: %v", err)
	}
	if got := sharedTitles(t, svc); !slices.Equal(got, []string{"C", "A", "B"}) {
		t.Errorf("after = %v, want [C A B]", got)
	}
	// A new upload goes to the end, after the reordered list.
	if _, err := uploadShared(svc, store, "D.mp3", "", mp3); err != nil {
		t.Fatal(err)
	}
	if got := sharedTitles(t, svc); !slices.Equal(got, []string{"C", "A", "B", "D"}) {
		t.Errorf("after upload = %v, want D last", got)
	}
}

func TestReorderSharedNeedsEveryTrackOnce(t *testing.T) {
	store := newMemStore()
	svc := NewService(&memRepo{}, &memShared{}, newMemRequests(), store)
	a, _ := uploadShared(svc, store, "A.mp3", "", mp3)
	b, _ := uploadShared(svc, store, "B.mp3", "", mp3)
	for _, ids := range [][]uint64{{a.ID}, {a.ID, a.ID}, {a.ID, 99}, {a.ID, b.ID, 99}} {
		if err := svc.ReorderShared(context.Background(), ids); !errors.Is(err, ErrBadOrder) {
			t.Errorf("ids %v: err = %v, want ErrBadOrder", ids, err)
		}
	}
	if got := sharedTitles(t, svc); !slices.Equal(got, []string{"A", "B"}) {
		t.Errorf("a refused order must change nothing, got %v", got)
	}
}
