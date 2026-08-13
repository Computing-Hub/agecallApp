// ESP32 Bike Computer
// Hall effect wheel sensor + MPU6050 incline + MAX30102 heart rate,
// shown live on a 1.8" ST7735 TFT. See ../README.md for the wiring map.
//
// Libraries (Arduino Library Manager):
//   - Adafruit ST7735 and ST7789 Library (+ Adafruit GFX, installed with it)
//   - Adafruit MPU6050 (+ Adafruit Unified Sensor)
//   - SparkFun MAX3010x Pulse and Proximity Sensor Library

#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
#include <Adafruit_MPU6050.h>
#include <MAX30105.h>
#include <SPI.h>
#include <Wire.h>
#include <heartRate.h>

// ---------- User configuration ----------

// Rolling circumference of the wheel in metres. Measure it: mark the tyre,
// roll one full revolution along the ground, measure the distance.
// ~2.10 m for a 700x25c road wheel, ~2.05 m for a 26" MTB wheel.
static const float WHEEL_CIRCUMFERENCE_M = 2.10f;

// Trim for how the MPU6050 sits on the bike: with the bike on level ground,
// whatever pitch the display shows, put the negative of it here.
static const float PITCH_OFFSET_DEG = 0.0f;

// ---------- Pins ----------

static const uint8_t PIN_HALL = 27; // open-collector, 10k pull-up to 3V3

static const uint8_t PIN_TFT_CS = 5;
static const uint8_t PIN_TFT_DC = 2;
static const uint8_t PIN_TFT_RST = 4;
// TFT SCK=18 / MOSI=23 are the hardware VSPI pins, used implicitly.
// I2C SDA=21 / SCL=22 are the hardware pins, used implicitly by Wire.

// ---------- Wheel sensor (interrupt-driven) ----------

// Ignore a second trigger within 40 ms of the last one; that would be a
// magnet bounce, not a new revolution (40 ms/rev = ~190 km/h on a 2.1 m wheel).
static const uint32_t HALL_LOCKOUT_MS = 40;
// With no pulse for this long, treat the bike as stopped.
static const uint32_t SPEED_TIMEOUT_MS = 3000;

volatile uint32_t hallRevCount = 0;
volatile uint32_t hallLastPulseMs = 0;
volatile uint32_t hallPulseIntervalMs = 0;

void IRAM_ATTR onHallPulse() {
  uint32_t now = millis();
  uint32_t since = now - hallLastPulseMs;
  if (since < HALL_LOCKOUT_MS) return;
  hallPulseIntervalMs = since;
  hallLastPulseMs = now;
  hallRevCount++;
}

// ---------- Devices ----------

Adafruit_ST7735 tft(PIN_TFT_CS, PIN_TFT_DC, PIN_TFT_RST);
Adafruit_MPU6050 mpu;
MAX30105 pulseSensor; // the SparkFun library class also drives the MAX30102

bool mpuOk = false;
bool pulseOk = false;

// ---------- Heart rate state ----------

static const uint8_t BEAT_AVG_SIZE = 4;
uint8_t beatRates[BEAT_AVG_SIZE];
uint8_t beatIndex = 0;
uint8_t beatsStored = 0;
uint32_t lastBeatMs = 0;
int heartRateBpm = 0; // 0 = no reading

// ---------- Incline state ----------

float pitchFilteredDeg = 0.0f;
bool pitchSeeded = false;

// ---------- Display layout ----------
// 128x160 portrait: four labelled rows, values redrawn in place.

static const uint8_t ROW_Y[4] = {8, 46, 84, 122};
static const char *ROW_LABEL[4] = {"SPEED km/h", "DIST km", "HEART bpm", "INCLINE deg"};

void drawStaticFrame() {
  tft.fillScreen(ST77XX_BLACK);
  tft.setTextWrap(false);
  for (uint8_t i = 0; i < 4; i++) {
    tft.setTextSize(1);
    tft.setTextColor(ST77XX_CYAN);
    tft.setCursor(4, ROW_Y[i]);
    tft.print(ROW_LABEL[i]);
    if (i < 3) tft.drawFastHLine(0, ROW_Y[i] + 30, 128, 0x39E7);
  }
}

void drawValue(uint8_t row, const char *text, uint16_t color) {
  static char lastText[4][12] = {"", "", "", ""};
  if (strncmp(lastText[row], text, sizeof(lastText[row])) == 0) return;
  strncpy(lastText[row], text, sizeof(lastText[row]) - 1);
  tft.fillRect(4, ROW_Y[row] + 10, 124, 18, ST77XX_BLACK);
  tft.setTextSize(2);
  tft.setTextColor(color);
  tft.setCursor(4, ROW_Y[row] + 10);
  tft.print(text);
}

// ---------- Setup ----------

void setup() {
  Serial.begin(115200);

  // Hall sensor: pin idles high via the external 10k pull-up, the sensor
  // pulls it low as the magnet passes. INPUT (not INPUT_PULLUP) because the
  // external resistor to 3V3 already sets the idle level.
  pinMode(PIN_HALL, INPUT);
  attachInterrupt(digitalPinToInterrupt(PIN_HALL), onHallPulse, FALLING);

  tft.initR(INITR_BLACKTAB); // if colours look wrong, try INITR_GREENTAB
  tft.setRotation(0);
  drawStaticFrame();

  Wire.begin(); // SDA=21, SCL=22

  mpuOk = mpu.begin(0x68, &Wire);
  if (mpuOk) {
    mpu.setAccelerometerRange(MPU6050_RANGE_4_G);
    mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);
  } else {
    Serial.println("MPU6050 not found - check SDA=21/SCL=22 wiring");
  }

  pulseOk = pulseSensor.begin(Wire, I2C_SPEED_FAST);
  if (pulseOk) {
    // Red+IR LEDs on, modest brightness; sample rate 100 Hz suits beat detection.
    pulseSensor.setup(0x1F, 4, 2, 100, 411, 4096);
  } else {
    Serial.println("MAX30102 not found - check SDA=21/SCL=22 wiring");
  }

  if (!mpuOk) drawValue(3, "no sensor", ST77XX_RED);
  if (!pulseOk) drawValue(2, "no sensor", ST77XX_RED);
}

// ---------- Sensor reads ----------

float readSpeedKmh() {
  noInterrupts();
  uint32_t interval = hallPulseIntervalMs;
  uint32_t lastPulse = hallLastPulseMs;
  interrupts();

  if (interval == 0 || millis() - lastPulse > SPEED_TIMEOUT_MS) return 0.0f;
  return WHEEL_CIRCUMFERENCE_M / (interval / 1000.0f) * 3.6f;
}

float readDistanceKm() {
  noInterrupts();
  uint32_t revs = hallRevCount;
  interrupts();
  return revs * WHEEL_CIRCUMFERENCE_M / 1000.0f;
}

void updateIncline() {
  if (!mpuOk) return;
  sensors_event_t accel, gyro, temp;
  mpu.getEvent(&accel, &gyro, &temp);

  // Pitch from gravity: angle of the X axis (pointing forward along the
  // bike) against the Y/Z plane. Positive = climbing.
  float pitch = atan2f(accel.acceleration.x,
                       sqrtf(accel.acceleration.y * accel.acceleration.y +
                             accel.acceleration.z * accel.acceleration.z)) *
                180.0f / PI;
  pitch += PITCH_OFFSET_DEG;

  // Low-pass filter so vibration doesn't shake the reading.
  if (!pitchSeeded) {
    pitchFilteredDeg = pitch;
    pitchSeeded = true;
  } else {
    pitchFilteredDeg += 0.08f * (pitch - pitchFilteredDeg);
  }
}

void updateHeartRate() {
  if (!pulseOk) return;
  long ir = pulseSensor.getIR();

  if (ir < 50000) { // no finger on the sensor
    heartRateBpm = 0;
    beatsStored = 0;
    return;
  }

  if (checkForBeat(ir)) {
    uint32_t now = millis();
    float bpm = 60000.0f / (now - lastBeatMs);
    lastBeatMs = now;
    if (bpm >= 30 && bpm <= 220) {
      beatRates[beatIndex] = (uint8_t)bpm;
      beatIndex = (beatIndex + 1) % BEAT_AVG_SIZE;
      if (beatsStored < BEAT_AVG_SIZE) beatsStored++;
      uint16_t sum = 0;
      for (uint8_t i = 0; i < beatsStored; i++) sum += beatRates[i];
      heartRateBpm = sum / beatsStored;
    }
  }
}

// ---------- Main loop ----------

void loop() {
  // The MAX30102 needs polling every pass for beat detection to work;
  // everything else runs on its own slower cadence below.
  updateHeartRate();

  static uint32_t lastInclineMs = 0;
  if (millis() - lastInclineMs >= 50) {
    lastInclineMs = millis();
    updateIncline();
  }

  static uint32_t lastDrawMs = 0;
  if (millis() - lastDrawMs >= 250) {
    lastDrawMs = millis();

    float kmh = readSpeedKmh();
    float km = readDistanceKm();
    char buf[12];

    snprintf(buf, sizeof(buf), "%.1f", kmh);
    drawValue(0, buf, ST77XX_WHITE);

    snprintf(buf, sizeof(buf), "%.2f", km);
    drawValue(1, buf, ST77XX_WHITE);

    if (pulseOk) {
      if (heartRateBpm > 0) snprintf(buf, sizeof(buf), "%d", heartRateBpm);
      else snprintf(buf, sizeof(buf), "--");
      drawValue(2, buf, ST77XX_GREEN);
    }

    if (mpuOk) {
      snprintf(buf, sizeof(buf), "%+.1f", pitchFilteredDeg);
      drawValue(3, buf, ST77XX_YELLOW);
    }

    Serial.printf("speed=%.1fkm/h dist=%.2fkm hr=%dbpm incline=%.1fdeg\n",
                  kmh, km, heartRateBpm, pitchFilteredDeg);
  }
}
