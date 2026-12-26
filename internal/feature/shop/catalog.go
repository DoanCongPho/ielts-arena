package shop

import "time"

// Kind is the slot an item goes in.
type Kind string

const (
	KindAvatar Kind = "avatar"
	KindFrame  Kind = "frame"
)

// Season limits when an item is on sale. An item bought in season is
// kept, and can be equipped, for good.
type Season string

const (
	SeasonNone      Season = ""
	SeasonChristmas Season = "christmas"
	SeasonTet       Season = "tet"
)

// Item is one thing in the shop. The catalog lives here rather than in a
// table: prices are a game-design decision shipped with the code, and the
// server — never the client — says what an item costs. The frontend draws
// each item by its ID (components/Shop/items.jsx).
type Item struct {
	ID     string `json:"id"`
	Kind   Kind   `json:"kind"`
	Name   string `json:"name"`
	Price  int    `json:"price"`
	Season Season `json:"season,omitempty"`
}

var catalog = []Item{
	{ID: "avatar-banh-chung", Kind: KindAvatar, Name: "Bánh chưng xanh", Price: 150, Season: SeasonTet},
	{ID: "avatar-ao-dai", Kind: KindAvatar, Name: "Áo dài khăn đóng", Price: 220, Season: SeasonTet},
	{ID: "avatar-ong-do", Kind: KindAvatar, Name: "Ông đồ cho chữ", Price: 260, Season: SeasonTet},
	{ID: "avatar-ong-tao", Kind: KindAvatar, Name: "Ông Táo chầu trời", Price: 300, Season: SeasonTet},
	{ID: "avatar-lan", Kind: KindAvatar, Name: "Múa lân", Price: 350, Season: SeasonTet},
	{ID: "avatar-de-vang", Kind: KindAvatar, Name: "Dê vàng Đinh Mùi", Price: 450, Season: SeasonTet},

	{ID: "frame-li-xi", Kind: KindFrame, Name: "Khung bao lì xì", Price: 200, Season: SeasonTet},
	{ID: "frame-hoa-mai", Kind: KindFrame, Name: "Khung hoa mai", Price: 250, Season: SeasonTet},
	{ID: "frame-hoa-dao", Kind: KindFrame, Name: "Khung hoa đào", Price: 250, Season: SeasonTet},
	{ID: "frame-day-phao", Kind: KindFrame, Name: "Khung dây pháo", Price: 300, Season: SeasonTet},
	{ID: "frame-den-long", Kind: KindFrame, Name: "Khung đèn lồng", Price: 380, Season: SeasonTet},
	{ID: "frame-trong-dong", Kind: KindFrame, Name: "Khung trống đồng", Price: 450, Season: SeasonTet},
	{ID: "frame-phao-hoa", Kind: KindFrame, Name: "Khung pháo hoa giao thừa", Price: 550, Season: SeasonTet},
	{ID: "frame-rong-vang", Kind: KindFrame, Name: "Khung rồng vàng", Price: 700, Season: SeasonTet},

	{ID: "avatar-snowman", Kind: KindAvatar, Name: "Người tuyết", Price: 150, Season: SeasonChristmas},
	{ID: "avatar-gingerbread", Kind: KindAvatar, Name: "Bánh gừng", Price: 180, Season: SeasonChristmas},
	{ID: "avatar-penguin", Kind: KindAvatar, Name: "Chim cánh cụt quàng khăn", Price: 220, Season: SeasonChristmas},
	{ID: "avatar-elf", Kind: KindAvatar, Name: "Chú lùn tinh nghịch", Price: 260, Season: SeasonChristmas},
	{ID: "avatar-reindeer", Kind: KindAvatar, Name: "Tuần lộc mũi đỏ", Price: 320, Season: SeasonChristmas},
	{ID: "avatar-santa", Kind: KindAvatar, Name: "Ông già Noel", Price: 400, Season: SeasonChristmas},

	{ID: "frame-snowflake", Kind: KindFrame, Name: "Viền bông tuyết", Price: 200, Season: SeasonChristmas},
	{ID: "frame-candy-cane", Kind: KindFrame, Name: "Viền kẹo gậy", Price: 250, Season: SeasonChristmas},
	{ID: "frame-ribbon", Kind: KindFrame, Name: "Viền ruy băng quà", Price: 300, Season: SeasonChristmas},
	{ID: "frame-wreath", Kind: KindFrame, Name: "Vòng nguyệt quế", Price: 380, Season: SeasonChristmas},
	{ID: "frame-lights", Kind: KindFrame, Name: "Viền dây đèn", Price: 450, Season: SeasonChristmas},
	{ID: "frame-golden-star", Kind: KindFrame, Name: "Viền sao vàng lấp lánh", Price: 600, Season: SeasonChristmas},
}

// Catalog lists every item, in display order.
func Catalog() []Item {
	out := make([]Item, len(catalog))
	copy(out, catalog)
	return out
}

func findItem(id string) (Item, bool) {
	for _, it := range catalog {
		if it.ID == id {
			return it, true
		}
	}
	return Item{}, false
}

// vietnam is the learners' time zone. Fixed rather than loaded, so it
// doesn't depend on the host having tzdata; Vietnam has no daylight saving.
var vietnam = time.FixedZone("ICT", 7*60*60)

// The Tết Đinh Mùi season: up to and including rằm tháng Giêng (the 15th
// of the first lunar month), 20 February 2027. The lunar calendar moves it
// every year, so the dates are written out; keep them the same as TET in
// the frontend's lib/seasonalTheme.js.
var (
	tetFrom = time.Date(2026, time.December, 26, 0, 0, 0, 0, vietnam)
	tetEnd  = time.Date(2027, time.February, 21, 0, 0, 0, 0, vietnam) // exclusive
)

// inSeason reports whether a season's items are on sale at `now`.
// Christmas runs from 1 December to 6 January (Epiphany).
func inSeason(s Season, now time.Time) bool {
	switch s {
	case SeasonNone:
		return true
	case SeasonChristmas:
		return now.Month() == time.December || (now.Month() == time.January && now.Day() <= 6)
	case SeasonTet:
		return !now.Before(tetFrom) && now.Before(tetEnd)
	default:
		return false
	}
}
