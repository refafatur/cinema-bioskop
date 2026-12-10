package main

import (
	"log"
	"os"
	"time"

	"cinema-backend/internal/config"
	"cinema-backend/internal/handlers"
	"cinema-backend/internal/middleware"
	"cinema-backend/internal/services"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	db := config.InitDB()

	// Background worker to release expired pending seat holds every 1 minute
	services.StartSeatHoldWorker(db, 1*time.Minute)

	r := gin.Default()
	_ = os.MkdirAll("./uploads", os.ModePerm)
	r.Static("/uploads", "./uploads")

	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:3000"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
	}))

	authH := &handlers.AuthHandler{DB: db}
	movieH := &handlers.MovieHandler{DB: db}
	bookingH := &handlers.BookingHandler{DB: db}
	cashierH := &handlers.CashierHandler{DB: db}
	adminUserH := &handlers.AdminUserHandler{DB: db}

	api := r.Group("/api")
	{
		// Public Auth
		api.POST("/auth/register", authH.Register)
		api.POST("/auth/login", authH.Login)

		// Public Catalog & Seat Map
		api.GET("/movies", movieH.ListMovies)
		api.GET("/studios", movieH.ListStudios)
		api.GET("/schedules", movieH.ListSchedules)
		api.GET("/schedules/:id/seats", bookingH.GetScheduleSeats)
		api.GET("/fnb", movieH.ListFnbItems)
		api.GET("/bookings/:code", bookingH.GetBookingByCode)

		// Customer Booking (authenticated or guest)
		api.POST("/bookings", bookingH.CreateCustomerBooking)
		api.POST("/bookings/:code/pay", bookingH.ConfirmPayment)

		// Admin-only routes
		admin := api.Group("/admin", middleware.AuthRequired(), middleware.RoleRequired("admin"))
		{
			admin.POST("/upload", movieH.UploadPoster)
			admin.POST("/movies", movieH.CreateMovie)
			admin.POST("/studios", movieH.CreateStudio)
			admin.POST("/schedules", movieH.CreateSchedule)
			admin.GET("/cashiers", adminUserH.ListCashiers)
			admin.POST("/cashiers", adminUserH.CreateCashier)
		}

		// Cashier & Admin POS routes
		cashier := api.Group("/cashier", middleware.AuthRequired(), middleware.RoleRequired("cashier", "admin"))
		{
			cashier.POST("/bookings", cashierH.CreateWalkInBooking)
			cashier.POST("/checkin", cashierH.CheckInTicket)
		}
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("Cinema Backend running on :%s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("failed to start server: %v", err)
	}
}
