package handlers

import (
	"net/http"

	"cinema-backend/internal/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type CashierHandler struct {
	DB *gorm.DB
}

func (h *CashierHandler) CreateWalkInBooking(c *gin.Context) {
	var input services.BookingInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	uidVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "cashier identity required"})
		return
	}
	cashierID := uidVal.(uint)
	input.CashierID = &cashierID
	input.UserID = nil

	booking, err := services.CreateBooking(h.DB, input)
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, booking)
}

type checkInReq struct {
	BookingCode string `json:"booking_code" binding:"required"`
}

func (h *CashierHandler) CheckInTicket(c *gin.Context) {
	var req checkInReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	booking, err := services.CheckInBooking(h.DB, req.BookingCode)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "check-in berhasil, silakan cetak tiket fisik",
		"booking": booking,
	})
}
