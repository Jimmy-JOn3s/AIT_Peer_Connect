import json
import time
import os
import sys
import logging
from datetime import datetime
import redis

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

# ------------------------------
# Configure logging
# ------------------------------
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

# Force unbuffered output for Docker
sys.stdout.reconfigure(line_buffering=True)
sys.stderr.reconfigure(line_buffering=True)


# ------------------------------
# Redis connection
# ------------------------------
logger.info("Initializing Redis connection...")
redis_host = os.getenv("REDIS_HOST", "localhost")
redis_port = int(os.getenv("REDIS_PORT", 6379))
logger.info(f"Redis config: host={redis_host}, port={redis_port}")

try:
    r = redis.Redis(host=redis_host, port=redis_port, db=0, socket_connect_timeout=5)
    # Test connection
    r.ping()
    logger.info("✅ Redis connection successful")
except Exception as e:
    logger.error(f"❌ Redis connection failed: {str(e)}")
    logger.error("Service will continue but updates will fail")
    r = None


# ------------------------------
# Selenium scrape function
# ------------------------------
def scrape_table():
    logger.info("Starting Selenium scrape...")
    
    # Check credentials
    USERNAME = os.getenv("AIT_USERNAME")
    PASSWORD = os.getenv("AIT_PASSWORD")
    
    if not USERNAME or not PASSWORD:
        logger.error("❌ Missing AIT_USERNAME or AIT_PASSWORD environment variables!")
        raise Exception("Missing AIT_USERNAME or AIT_PASSWORD environment variables!")
    
    logger.info(f"Credentials found: username={USERNAME[:3]}***")
    
    options = webdriver.ChromeOptions()
    options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")
    options.add_argument("--window-size=1920,1080")
    
    logger.info("Initializing Chrome driver...")
    try:
        driver = webdriver.Chrome(
            service=Service(ChromeDriverManager().install()),
            options=options
        )
        logger.info("✅ Chrome driver initialized")
    except Exception as e:
        logger.error(f"❌ Failed to initialize Chrome driver: {str(e)}")
        raise

    try:
        # Login
        logger.info("Navigating to login page...")
        driver.get("https://apps2.ait.ac.th/librarybooking/groupstudy/admin.php")
        logger.info("Login page loaded")

        logger.info("Entering credentials...")
        driver.find_element(By.NAME, "NewUserName").send_keys(USERNAME)
        driver.find_element(By.NAME, "NewUserPassword").send_keys(PASSWORD)
        driver.find_element(By.CLASS_NAME, "submit").click()
        logger.info("Login submitted")

        # Navigate to day view
        logger.info("Navigating to day view...")
        driver.get("https://apps2.ait.ac.th/librarybooking/groupstudy/day.php")
        logger.info("Day view loaded")

        logger.info("Extracting table data...")
        table = driver.find_element(By.ID, "day_main")
        rows = table.find_elements(By.TAG_NAME, "tr")
        logger.info(f"Found {len(rows)} rows in table")

        parsed = []
        for row in rows:
            cells = row.find_elements(By.TAG_NAME, "th") + row.find_elements(By.TAG_NAME, "td")
            parsed.append([c.text.strip() for c in cells])

        logger.info(f"✅ Successfully scraped {len(parsed)} rows")
        return parsed
    
    except Exception as e:
        logger.error(f"❌ Error during scraping: {str(e)}")
        raise
    
    finally:
        driver.quit()
        logger.info("Browser closed")


# ------------------------------
# Parse current availability AND full day bookings
# ------------------------------
def parse_availability(table_data):
    logger.info("Parsing availability data and full day bookings...")
    
    if not table_data or len(table_data) < 3:
        logger.warning(f"⚠️ Insufficient table data: {len(table_data) if table_data else 0} rows")
        return None, None
    
    header = table_data[0]
    rooms = table_data[2:]
    
    logger.info(f"Header: {header}")
    logger.info(f"Processing {len(rooms)} rooms")

    now = datetime.now()
    times = header[1:]
    logger.info(f"Time slots: {times}")

    slot_index = None
    for i in range(len(times) - 1):
        try:
            start = datetime.strptime(times[i], "%H:%M").replace(year=now.year, month=now.month, day=now.day)
            end = datetime.strptime(times[i + 1], "%H:%M").replace(year=now.year, month=now.month, day=now.day)

            if start <= now < end:
                slot_index = i + 1
                logger.info(f"Current time slot found: {times[i]} - {times[i+1]} (index: {slot_index})")
                break
        except Exception as e:
            logger.error(f"Error parsing time slot {i}: {str(e)}")
            continue

    # Parse full day bookings for all rooms
    full_day_bookings = []
    
    for idx, row in enumerate(rooms):
        try:
            room_raw = row[0]
            room_no = room_raw.split()[1]
            room_name = f"Library Study Room {room_no}"
            
            # Extract all bookings for this room
            room_bookings = []
            for i in range(len(times) - 1):
                if i + 1 < len(row):
                    booked_by = row[i + 1].strip()
                    if booked_by:  # If slot is booked
                        try:
                            start_time = times[i]
                            end_time = times[i + 1]
                            room_bookings.append({
                                "time_slot": f"{start_time} – {end_time}",
                                "start_time": start_time,
                                "end_time": end_time,
                                "booked_by": booked_by
                            })
                        except Exception as e:
                            logger.debug(f"Error parsing booking slot {i} for room {room_no}: {str(e)}")
                            continue
            
            full_day_bookings.append({
                "name": room_name,
                "room_number": room_no,
                "bookings": room_bookings,
                "total_bookings": len(room_bookings)
            })
        
        except Exception as e:
            logger.error(f"Error processing room {idx} for full day bookings: {str(e)}")
            continue
    
    logger.info(f"✅ Extracted full day bookings for {len(full_day_bookings)} rooms")
    total_slots_booked = sum(room['total_bookings'] for room in full_day_bookings)
    logger.info(f"Total booked slots today: {total_slots_booked}")

    # If we can't determine current time slot, still return full day bookings
    if slot_index is None:
        logger.warning(f"⚠️ Could not determine current time slot. Current time: {now.strftime('%H:%M')}")
        return None, full_day_bookings

    # Parse current availability
    results = []
    for idx, row in enumerate(rooms):
        try:
            room_raw = row[0]
            room_no = room_raw.split()[1]
            room_name = f"Library Study Room {room_no}"

            booked_by = row[slot_index] if slot_index < len(row) else ""
            available = (booked_by == "")

            room_info = {
                "name": room_name,
                "available": available,
                "current_slot": f"{times[slot_index - 1]} – {times[slot_index]}",
                "booked_by": booked_by if booked_by else None
            }
            results.append(room_info)
            
            status = "✅ AVAILABLE" if available else f"🔴 BOOKED by {booked_by}"
            logger.debug(f"  Room {room_no}: {status}")
        
        except Exception as e:
            logger.error(f"Error processing room {idx}: {str(e)}")
            continue

    logger.info(f"✅ Parsed {len(results)} rooms successfully")
    logger.info(f"Available: {sum(1 for r in results if r['available'])}/{len(results)}")
    return results, full_day_bookings


# ------------------------------
# Background loop
# ------------------------------
def main_loop():
    logger.info("=" * 60)
    logger.info("🔄 Library Room Redis Writer Service Started")
    logger.info("=" * 60)
    logger.info(f"Scrape interval: 300 seconds (5 minutes)")
    logger.info(f"Current time: {datetime.now()}")
    logger.info("=" * 60)

    iteration = 0
    while True:
        iteration += 1
        logger.info(f"\n{'='*60}")
        logger.info(f"Iteration #{iteration} - {datetime.now()}")
        logger.info(f"{'='*60}")
        
        try:
            # Check Redis connection
            if r is None:
                logger.error("❌ Redis connection not available, skipping iteration")
                time.sleep(300)
                continue
            
            # Test Redis is still alive
            try:
                r.ping()
                logger.info("✅ Redis connection verified")
            except Exception as e:
                logger.error(f"❌ Redis ping failed: {str(e)}")
                time.sleep(300)
                continue
            
            # Scrape
            logger.info("⏳ Starting scrape...")
            table = scrape_table()
            
            # Parse
            logger.info("⏳ Parsing availability and full day bookings...")
            availability, full_day_bookings = parse_availability(table)

            # Save full day bookings to Redis (always, even if we can't determine current slot)
            if full_day_bookings:
                bookings_json = json.dumps(full_day_bookings, indent=2)
                logger.info(f"⏳ Writing full day bookings to Redis (key: library_bookings)...")
                r.set("library_bookings", bookings_json)
                
                verify_bookings = r.get("library_bookings")
                if verify_bookings:
                    logger.info("✅ Successfully updated library_bookings in Redis")
                    logger.info(f"Bookings data size: {len(bookings_json)} bytes")
                else:
                    logger.error("❌ Redis write verification failed for bookings")
            
            # Save current availability to Redis (only if we determined current slot)
            if availability:
                availability_json = json.dumps(availability, indent=2)
                logger.info(f"⏳ Writing current availability to Redis (key: library_rooms)...")
                r.set("library_rooms", availability_json)
                
                # Verify write
                verify = r.get("library_rooms")
                if verify:
                    logger.info("✅ Successfully updated library_rooms in Redis")
                    logger.info(f"Availability data size: {len(availability_json)} bytes")
                    logger.info(f"Rooms stored: {len(availability)}")
                else:
                    logger.error("❌ Redis write verification failed for availability")
            else:
                logger.warning("⚠️ No current availability data to store (likely outside operating hours)")
                logger.info("Full day bookings were still stored for reference")

        except Exception as e:
            logger.error(f"❌ Error in iteration #{iteration}: {str(e)}", exc_info=True)

        logger.info(f"\n⏲️  Sleeping for 300 seconds until next scrape...")
        logger.info(f"Next scrape at: {datetime.fromtimestamp(time.time() + 300)}")
        time.sleep(300)


if __name__ == "__main__":
    try:
        main_loop()
    except KeyboardInterrupt:
        logger.info("\n🛑 Service stopped by user")
    except Exception as e:
        logger.critical(f"💥 Fatal error: {str(e)}", exc_info=True)
        sys.exit(1)
