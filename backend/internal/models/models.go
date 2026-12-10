package models

import "time"

type User struct {
	ID           uint      `gorm:"primaryKey" json:"id"`
	Name         string    `gorm:"size:100;not null" json:"name"`
	Email        string    `gorm:"size:150;uniqueIndex;not null" json:"email"`
	PasswordHash string    `gorm:"size:255;not null" json:"-"`
	Role         string    `gorm:"type:enum('admin','customer','cashier');default:'customer';not null" json:"role"`
	CreatedAt    time.Time `json:"created_at"`
}

type Movie struct {
	ID              uint      `gorm:"primaryKey" json:"id"`
	Title           string    `gorm:"size:200;not null" json:"title"`
	Synopsis        string    `gorm:"type:text" json:"synopsis"`
	DurationMinutes int       `gorm:"not null" json:"duration_minutes"`
	PosterURL       string    `gorm:"size:500" json:"poster_url"`
	Status          string    `gorm:"type:enum('now_showing','coming_soon');default:'now_showing';not null" json:"status"`
	CreatedAt       time.Time `json:"created_at"`
}

type Studio struct {
	ID        uint   `gorm:"primaryKey" json:"id"`
	Name      string `gorm:"size:100;uniqueIndex;not null" json:"name"`
	TotalRows int    `gorm:"not null" json:"total_rows"`
	TotalCols int    `gorm:"not null" json:"total_cols"`
	Seats     []Seat `gorm:"foreignKey:StudioID;constraint:OnDelete:CASCADE" json:"seats,omitempty"`
}

type Seat struct {
	ID         uint   `gorm:"primaryKey" json:"id"`
	StudioID   uint   `gorm:"not null;uniqueIndex:idx_studio_seat" json:"studio_id"`
	RowLabel   string `gorm:"size:5;not null;uniqueIndex:idx_studio_seat" json:"row_label"`
	SeatNumber int    `gorm:"not null;uniqueIndex:idx_studio_seat" json:"seat_number"`
}

type Schedule struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	MovieID   uint      `gorm:"not null;index" json:"movie_id"`
	Movie     Movie     `gorm:"foreignKey:MovieID" json:"movie,omitempty"`
	StudioID  uint      `gorm:"not null;index" json:"studio_id"`
	Studio    Studio    `gorm:"foreignKey:StudioID" json:"studio,omitempty"`
	StartTime time.Time `gorm:"not null;index" json:"start_time"`
	Price     float64   `gorm:"type:decimal(10,2);not null" json:"price"`
	CreatedAt time.Time `json:"created_at"`
}

type Booking struct {
	ID            uint          `gorm:"primaryKey" json:"id"`
	UserID        *uint         `gorm:"index" json:"user_id"`
	User          *User         `gorm:"foreignKey:UserID" json:"user,omitempty"`
	CashierID     *uint         `gorm:"index" json:"cashier_id"`
	Cashier       *User         `gorm:"foreignKey:CashierID" json:"cashier,omitempty"`
	ScheduleID    uint          `gorm:"not null;index" json:"schedule_id"`
	Schedule      Schedule      `gorm:"foreignKey:ScheduleID" json:"schedule,omitempty"`
	BookingCode   string        `gorm:"size:50;uniqueIndex;not null" json:"booking_code"`
	TotalPrice    float64       `gorm:"type:decimal(10,2);not null" json:"total_price"`
	PaymentMethod string        `gorm:"size:50;default:'qris'" json:"payment_method"`
	Status        string        `gorm:"type:enum('pending','paid','cancelled');default:'pending';not null" json:"status"`
	CheckedIn     bool          `gorm:"default:false;not null" json:"checked_in"`
	ExpiresAt     *time.Time    `gorm:"index" json:"expires_at"`
	CreatedAt     time.Time     `json:"created_at"`
	BookingSeats  []BookingSeat `gorm:"foreignKey:BookingID;constraint:OnDelete:CASCADE" json:"booking_seats,omitempty"`
	BookingFnbs   []BookingFnb  `gorm:"foreignKey:BookingID;constraint:OnDelete:CASCADE" json:"booking_fnbs,omitempty"`
}

// BookingSeat enforces UNIQUE INDEX on (schedule_id, seat_id) to prevent double booking.
type BookingSeat struct {
	ID         uint `gorm:"primaryKey" json:"id"`
	BookingID  uint `gorm:"not null;index" json:"booking_id"`
	SeatID     uint `gorm:"not null;uniqueIndex:idx_schedule_seat" json:"seat_id"`
	Seat       Seat `gorm:"foreignKey:SeatID" json:"seat,omitempty"`
	ScheduleID uint `gorm:"not null;uniqueIndex:idx_schedule_seat" json:"schedule_id"`
}

type FnbItem struct {
	ID    uint    `gorm:"primaryKey" json:"id"`
	Name  string  `gorm:"size:120;not null" json:"name"`
	Price float64 `gorm:"type:decimal(10,2);not null" json:"price"`
}

type BookingFnb struct {
	ID        uint    `gorm:"primaryKey" json:"id"`
	BookingID uint    `gorm:"not null;index" json:"booking_id"`
	FnbItemID uint    `gorm:"not null" json:"fnb_item_id"`
	FnbItem   FnbItem `gorm:"foreignKey:FnbItemID" json:"fnb_item,omitempty"`
	Quantity  int     `gorm:"not null;default:1" json:"quantity"`
	Subtotal  float64 `gorm:"type:decimal(10,2);not null" json:"subtotal"`
}
