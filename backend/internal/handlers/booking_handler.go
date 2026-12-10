package handlers

import (
	"net/http"

	"cinema-backend/internal/models"
	"cinema-backend/internal/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type BookingHandler struct {
	DB *gorm.DB
}

type seatStatusResp struct {
	ID         uint   `json:"id"`
	RowLabel   string `json:"row_label"`
	SeatNumber int    `json:"seat_number"`
	Status     string `json:"status"` // "available", "locked", "sold"
}

func (h *BookingHandler) GetScheduleSeats(c *gin.Context) {
	scheduleID := c.Param("id")

	var schedule models.Schedule
	if err := h.DB.First(&schedule, scheduleID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "schedule not found"})
		return
	}

	var seats []models.Seat
	if err := h.DB.Where("studio_id = ?", schedule.StudioID).
		Order("row_label asc, seat_number asc").
		Find(&seats).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	type bookedRow struct {
		SeatID uint
		Status string
	}
	var booked []bookedRow
	h.DB.Table("booking_seats").
		Select("booking_seats.seat_id, bookings.status").
		Joins("JOIN bookings ON bookings.id = booking_seats.booking_id").
		Where("booking_seats.schedule_id = ? AND bookings.status IN ?", schedule.ID, []string{"pending", "paid"}).
		Scan(&booked)

	statusMap := make(map[uint]string, len(booked))
	for _, b := range booked {
		if b.Status == "paid" {
			statusMap[b.SeatID] = "sold"
		} else {
			statusMap[b.SeatID] = "locked"
		}
	}

	result := make([]seatStatusResp, 0, len(seats))
	for _, s := range seats {
		st := "available"
		if mapped, ok := statusMap[s.ID]; ok {
			st = mapped
		}
		result = append(result, seatStatusResp{
			ID:         s.ID,
			RowLabel:   s.RowLabel,
			SeatNumber: s.SeatNumber,
			Status:     st,
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"schedule": schedule,
		"seats":    result,
	})
}

func (h *BookingHandler) CreateCustomerBooking(c *gin.Context) {
	var input services.BookingInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if uidVal, exists := c.Get("userID"); exists {
		uid := uidVal.(uint)
		input.UserID = &uid
	}
	input.CashierID = nil

	booking, err := services.CreateBooking(h.DB, input)
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, booking)
}

type confirmPaymentReq struct {
	PaymentMethod string `json:"payment_method"`
}

func (h *BookingHandler) ConfirmPayment(c *gin.Context) {
	code := c.Param("code")
	var req confirmPaymentReq
	_ = c.ShouldBindJSON(&req)

	booking, err := services.ConfirmPayment(h.DB, code, req.PaymentMethod)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, booking)
}

func (h *BookingHandler) GetBookingByCode(c *gin.Context) {
	code := c.Param("code")
	var booking models.Booking
	if err := h.DB.Preload("Schedule.Movie").
		Preload("Schedule.Studio").
		Preload("BookingSeats.Seat").
		Preload("BookingFnbs.FnbItem").
		Where("booking_code = ?", code).
		First(&booking).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "booking not found"})
		return
	}
	c.JSON(http.StatusOK, booking)
}
