const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

/* ==============================
   CORS CONFIGURATION
============================== */

const allowedOrigins = (process.env.CORS_ORIGIN ||
  'https://ectravelandtour.com,https://www.ectravelandtour.com'
)
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

const allowAllOrigins = allowedOrigins.includes('*');

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowAllOrigins || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: !allowAllOrigins,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json());

/* ==============================
   GOOGLE APPS SCRIPT URL
============================== */

const GOOGLE_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw24aAnZVmTQN48j7iFxB-JwrMPlgvoqmxho-oTkpalQ8JloPJmEs_e3Or7xFtI0fSQ/exec';

/* ==============================
   SAVE BOOKING TO GOOGLE SHEET
============================== */

async function saveBookingToSheet(bookingData) {
  try {
    console.log('\n📋 Saving booking to Google Sheet...');
    console.log(`Guest: ${bookingData.firstName} ${bookingData.lastName}`);

    const response = await fetch(GOOGLE_APPS_SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'save_booking',
        bookingDateSubmitted:
          bookingData.bookingDateSubmitted || new Date().toISOString(),
        travelDate: bookingData.travelDate,
        firstName: bookingData.firstName,
        lastName: bookingData.lastName,
        email: bookingData.email,
        phone: bookingData.phone,
        address: bookingData.address,
        city: bookingData.city,
        country: bookingData.country,
        numberOfGuests: bookingData.numberOfGuests,
        package: bookingData.package,
        foodRestriction: bookingData.foodRestriction,
        specialRequests: bookingData.specialRequests,
        emergencyTitle: bookingData.emergencyTitle,
        emergencyFirstName: bookingData.emergencyFirstName,
        emergencyLastName: bookingData.emergencyLastName,
        emergencyPhone: bookingData.emergencyPhone,
        emergencyRelationship: bookingData.emergencyRelationship,
        couponCode: bookingData.couponCode,
        discountAmount: bookingData.discountAmount,
        paymentMethod: bookingData.paymentMethod,
        paymentFee: bookingData.paymentFee,
        totalPrice: bookingData.totalPrice
      })
    });

    const result = await response.json();

    if (result.success && result.saved) {
      console.log('✅ Booking saved successfully!');
      return true;
    } else {
      console.error('❌ Booking save failed:', result.error);
      return false;
    }
  } catch (error) {
    console.error('❌ Error saving booking:', error.message);
    return false;
  }
}

/* ==============================
   ROUTES
============================== */

// Health Check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'Server is running',
    timestamp: new Date()
  });
});

// Save Booking
app.post('/save-booking', async (req, res) => {
  const bookingData = req.body;

  if (!bookingData.firstName || !bookingData.lastName || !bookingData.email) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: firstName, lastName, email'
    });
  }

  try {
    const sheetUpdated = await saveBookingToSheet(bookingData);

    res.json({
      success: true,
      message: sheetUpdated
        ? 'Booking saved successfully'
        : 'Booking recorded (sheet update may have failed)',
      timestamp: new Date(),
      sheetUpdated
    });
  } catch (error) {
    console.error('❌ Server error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/* ==============================
   ERROR HANDLER
============================== */

app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(500).json({
    success: false,
    error: err.message
  });
});

/* ==============================
   START SERVER
============================== */

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 EC Travel Backend running on port ${PORT}`);
  console.log('Endpoints:');
  console.log('GET  /health');
  console.log('POST /save-booking');
});