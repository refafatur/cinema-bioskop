package services

import (
	"errors"
	"fmt"
	"log"
	"time"

	"cinema-backend/internal/models"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type FnbOrderItem struct {
	FnbItemID uint `json:"fnb_item_id"`
	Quantity  int  `json:"quantity"`
}

type BookingInput struct {
	UserID        *uint          `json:"user_id"`
	CashierID     *uint          `json:"cashier_id"`
	ScheduleID    uint           `json:"schedule_id" binding:"required"`
	SeatIDs       []uint         `json:"seat_ids" binding:"required,min=1"`
	FnbItems      []FnbOrderItem `json:"fnb_items"`
	PaymentMethod string         `json:"payment_method"`
}

func CreateBooking(db *gorm.DB, input BookingInput) (*models.Booking, error) {
	if len(input.SeatIDs) == 0 {
		return nil, errors.New("minimal 1 kursi harus dipilih")
	}

	bookingCode := fmt.Sprintf("TIX-%d", time.Now().UnixNano()/1000000)
	var createdBooking models.Booking

	err := db.Transaction(func(tx *gorm.DB) error {
		var schedule models.Schedule
		if err := tx.First(&schedule, input.ScheduleID).Error; err != nil {
			return errors.New("jadwal tayang tidak ditemukan")
		}

		// Lock any existing booking_seats rows for this schedule & requested seats
		var existingSeats []models.BookingSeat
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("schedule_id = ? AND seat_id IN ?", input.ScheduleID, input.SeatIDs).
			Find(&existingSeats).Error; err != nil {
			return err
		}
		if len(existingSeats) > 0 {
			return errors.New("sebagian kursi sudah dipesan orang lain")
		}

		totalPrice := schedule.Price * float64(len(input.SeatIDs))

		var fnbRecords []models.BookingFnb
		for _, item := range input.FnbItems {
			if item.Quantity <= 0 {
				continue
			}
			var fnb models.FnbItem
			if err := tx.First(&fnb, item.FnbItemID).Error; err != nil {
				return fmt.Errorf("item F&B ID %d tidak ditemukan", item.FnbItemID)
			}
			subtotal := fnb.Price * float64(item.Quantity)
			totalPrice += subtotal
			fnbRecords = append(fnbRecords, models.BookingFnb{
				FnbItemID: fnb.ID,
				Quantity:  item.Quantity,
				Subtotal:  subtotal,
			})
		}

		status := "pending"
		var expiresAt *time.Time
		if input.CashierID != nil {
			status = "paid"
		} else {
			exp := time.Now().Add(10 * time.Minute)
			expiresAt = &exp
		}

		paymentMethod := input.PaymentMethod
		if paymentMethod == "" {
			paymentMethod = "qris"
		}

		createdBooking = models.Booking{
			UserID:        input.UserID,
			CashierID:     input.CashierID,
			ScheduleID:    input.ScheduleID,
			BookingCode:   bookingCode,
			TotalPrice:    totalPrice,
			PaymentMethod: paymentMethod,
			Status:        status,
			ExpiresAt:     expiresAt,
			CreatedAt:     time.Now(),
		}

		if err := tx.Create(&createdBooking).Error; err != nil {
			return err
		}

		for _, seatID := range input.SeatIDs {
			seatRecord := models.BookingSeat{
				BookingID:  createdBooking.ID,
				SeatID:     seatID,
				ScheduleID: input.ScheduleID,
			}
			if err := tx.Create(&seatRecord).Error; err != nil {
				return errors.New("gagal mengunci kursi, silakan coba lagi")
			}
		}

		for i := range fnbRecords {
			fnbRecords[i].BookingID = createdBooking.ID
			if err := tx.Create(&fnbRecords[i]).Error; err != nil {
				return err
			}
		}

		return nil
	})

	if err != nil {
		return nil, err
	}
	return &createdBooking, nil
}

func ConfirmPayment(db *gorm.DB, bookingCode string, paymentMethod string) (*models.Booking, error) {
	var booking models.Booking
	err := db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("booking_code = ?", bookingCode).
			First(&booking).Error; err != nil {
			return errors.New("booking tidak ditemukan")
		}

		if booking.Status == "paid" {
			return nil
		}
		if booking.Status == "cancelled" {
			return errors.New("booking sudah dibatalkan atau kedaluwarsa")
		}
		if booking.ExpiresAt != nil && time.Now().After(*booking.ExpiresAt) {
			return errors.New("batas waktu pembayaran telah habis")
		}

		booking.Status = "paid"
		booking.ExpiresAt = nil
		if paymentMethod != "" {
			booking.PaymentMethod = paymentMethod
		}
		return tx.Save(&booking).Error
	})
	if err != nil {
		return nil, err
	}
	return &booking, nil
}

func CheckInBooking(db *gorm.DB, bookingCode string) (*models.Booking, error) {
	var booking models.Booking
	err := db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Preload("Schedule.Movie").
			Preload("Schedule.Studio").
			Preload("BookingSeats.Seat").
			Where("booking_code = ?", bookingCode).
			First(&booking).Error; err != nil {
			return errors.New("kode booking tidak ditemukan")
		}
		if booking.Status != "paid" {
			return fmt.Errorf("booking belum lunas (status: %s)", booking.Status)
		}
		if booking.CheckedIn {
			return errors.New("tiket sudah pernah di-check-in")
		}

		booking.CheckedIn = true
		return tx.Model(&booking).Update("checked_in", true).Error
	})
	if err != nil {
		return nil, err
	}
	return &booking, nil
}

func CancelExpiredBookings(db *gorm.DB) (int64, error) {
	var cancelledCount int64
	err := db.Transaction(func(tx *gorm.DB) error {
		var expired []models.Booking
		if err := tx.Where("status = ? AND expires_at IS NOT NULL AND expires_at < ?", "pending", time.Now()).
			Find(&expired).Error; err != nil {
			return err
		}
		if len(expired) == 0 {
			return nil
		}

		ids := make([]uint, len(expired))
		for i, b := range expired {
			ids[i] = b.ID
		}

		if err := tx.Where("booking_id IN ?", ids).Delete(&models.BookingSeat{}).Error; err != nil {
			return err
		}
		res := tx.Model(&models.Booking{}).Where("id IN ?", ids).Update("status", "cancelled")
		cancelledCount = res.RowsAffected
		return res.Error
	})
	return cancelledCount, err
}

func StartSeatHoldWorker(db *gorm.DB, interval time.Duration) {
	ticker := time.NewTicker(interval)
	go func() {
		for range ticker.C {
			count, err := CancelExpiredBookings(db)
			if err != nil {
				log.Printf("[SeatHoldWorker] error cancelling expired bookings: %v", err)
			} else if count > 0 {
				log.Printf("[SeatHoldWorker] released seats for %d expired bookings", count)
			}
		}
	}()
}
