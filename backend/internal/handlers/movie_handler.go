package handlers

import (
	"fmt"
	"net/http"
	"path/filepath"
	"strings"
	"time"

	"cinema-backend/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type MovieHandler struct {
	DB *gorm.DB
}

func (h *MovieHandler) ListMovies(c *gin.Context) {
	var movies []models.Movie
	status := c.Query("status")
	q := h.DB.Order("created_at desc")
	if status != "" {
		q = q.Where("status = ?", status)
	}
	if err := q.Find(&movies).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, movies)
}

func (h *MovieHandler) UploadPoster(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "file gambar wajib diunggah"})
		return
	}

	ext := strings.ToLower(filepath.Ext(file.Filename))
	switch ext {
	case ".jpg", ".jpeg", ".png", ".webp":
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "format gambar harus JPG, PNG, atau WebP"})
		return
	}

	filename := fmt.Sprintf("%d%s", time.Now().UnixNano(), ext)
	dst := filepath.Join("uploads", filename)
	if err := c.SaveUploadedFile(file, dst); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "gagal menyimpan gambar"})
		return
	}

	scheme := "http"
	if c.Request.TLS != nil {
		scheme = "https"
	}
	url := fmt.Sprintf("%s://%s/uploads/%s", scheme, c.Request.Host, filename)
	c.JSON(http.StatusOK, gin.H{"url": url})
}

func (h *MovieHandler) CreateMovie(c *gin.Context) {
	var movie models.Movie
	if err := c.ShouldBindJSON(&movie); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if movie.Status == "" {
		movie.Status = "now_showing"
	}
	if err := h.DB.Create(&movie).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, movie)
}

func (h *MovieHandler) ListStudios(c *gin.Context) {
	var studios []models.Studio
	if err := h.DB.Preload("Seats").Find(&studios).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, studios)
}

func (h *MovieHandler) CreateStudio(c *gin.Context) {
	var studio models.Studio
	if err := c.ShouldBindJSON(&studio); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if studio.TotalRows <= 0 || studio.TotalCols <= 0 || studio.TotalRows > 26 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "total_rows (1-26) and total_cols (>0) are required"})
		return
	}

	err := h.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&studio).Error; err != nil {
			return err
		}
		var seats []models.Seat
		for r := 0; r < studio.TotalRows; r++ {
			rowLabel := string(rune('A' + r))
			for col := 1; col <= studio.TotalCols; col++ {
				seats = append(seats, models.Seat{
					StudioID:   studio.ID,
					RowLabel:   rowLabel,
					SeatNumber: col,
				})
			}
		}
		return tx.Create(&seats).Error
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	h.DB.Preload("Seats").First(&studio, studio.ID)
	c.JSON(http.StatusCreated, studio)
}

func (h *MovieHandler) ListSchedules(c *gin.Context) {
	var schedules []models.Schedule
	q := h.DB.Preload("Movie").Preload("Studio").Order("start_time asc")
	if movieID := c.Query("movie_id"); movieID != "" {
		q = q.Where("movie_id = ?", movieID)
	}
	if err := q.Find(&schedules).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, schedules)
}

type createScheduleReq struct {
	MovieID   uint      `json:"movie_id" binding:"required"`
	StudioID  uint      `json:"studio_id" binding:"required"`
	StartTime time.Time `json:"start_time" binding:"required"`
	Price     float64   `json:"price" binding:"required,gt=0"`
}

func (h *MovieHandler) CreateSchedule(c *gin.Context) {
	var req createScheduleReq
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	schedule := models.Schedule{
		MovieID:   req.MovieID,
		StudioID:  req.StudioID,
		StartTime: req.StartTime,
		Price:     req.Price,
	}
	if err := h.DB.Create(&schedule).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	h.DB.Preload("Movie").Preload("Studio").First(&schedule, schedule.ID)
	c.JSON(http.StatusCreated, schedule)
}

func (h *MovieHandler) ListFnbItems(c *gin.Context) {
	var items []models.FnbItem
	if err := h.DB.Find(&items).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, items)
}
