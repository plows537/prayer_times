const themeToggle = document.getElementById("themeToggle");
const searchBtn = document.getElementById("searchBtn");
const locationInput = document.getElementById("locationInput");
const locationDisplay = document.getElementById("locationDisplay");
const datePicker = document.getElementById("datePicker");
const prayerTimesContainer = document.getElementById("prayerTimesContainer");
const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");

let isDarkMode = true;
let currentLocation = null;

// ===== THEME TOGGLE =====
themeToggle.addEventListener("click", () => {
    isDarkMode = !isDarkMode;
    applyTheme();
});

function applyTheme() {
    const svg = themeToggle.querySelector('.theme-icon');
    if (isDarkMode) {
        document.body.classList.add("dark-mode");
        document.body.classList.remove("light-mode");
        svg.innerHTML = '<path d="M565-395q35-35 35-85t-35-85q-35-35-85-35t-85 35q-35 35-35 85t35 85q35 35 85 35t85-35Zm-226.5 56.5Q280-397 280-480t58.5-141.5Q397-680 480-680t141.5 58.5Q680-563 680-480t-58.5 141.5Q563-280 480-280t-141.5-58.5ZM200-440H40v-80h160v80Zm720 0H760v-80h160v80ZM440-760v-160h80v160h-80Zm0 720v-160h80v160h-80ZM256-650l-101-97 57-59 96 100-52 56Zm492 496-97-101 53-55 101 97-57 59Zm-98-550 97-101 59 57-100 96-56-52ZM154-212l101-97 55 53-97 101-59-57Zm326-268Z"/>';
    } else {
        document.body.classList.add("light-mode");
        document.body.classList.remove("dark-mode");
        svg.innerHTML = '<path d="M480-120q-150 0-255-105T120-480q0-150 105-255t255-105q14 0 27.5 1t26.5 3q-41 29-65.5 75.5T444-660q0 90 63 153t153 63q55 0 101-24.5t75-65.5q2 13 3 26.5t1 27.5q0 150-105 255T480-120Zm0-80q88 0 158-48.5T740-375q-20 5-40 8t-40 3q-123 0-209.5-86.5T364-660q0-20 3-40t8-40q-78 32-126.5 102T200-480q0 116 82 198t198 82Zm-10-270Z"/>';
    }
}

applyTheme();

// ===== DATE PICKER SETUP =====
function setDefaultDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    datePicker.value = `${year}-${month}-${day}`;
}

setDefaultDate();

datePicker.addEventListener("change", () => {
    if (currentLocation) {
        fetchPrayerTimes(currentLocation);
    }
});

// ===== AUTO-DETECT ON PAGE LOAD =====
window.addEventListener("load", () => {
    autoDetectLocation();
});

// ===== LOCATION SEARCH =====
searchBtn.addEventListener("click", () => {
    const location = locationInput.value.trim();
    if (!location) {
        showError("Please enter a location");
        return;
    }
    searchLocation(location);
});

locationInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        searchBtn.click();
    }
});

function searchLocation(location) {
    showLoading(true);
    
    fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`)
        .then(response => response.json())
        .then(data => {
            if (data.length === 0) {
                showError("Location not found. Please try again.");
                showLoading(false);
                return;
            }
            currentLocation = {
                name: data[0].name,
                latitude: parseFloat(data[0].lat),
                longitude: parseFloat(data[0].lon)
            };
            locationDisplay.textContent = `📍 ${currentLocation.name}`;
            fetchPrayerTimes(currentLocation);
        })
        .catch(error => {
            showError("Error searching for location. Please try again.");
            console.error(error);
            showLoading(false);
        });
}

// ===== AUTO-DETECT LOCATION =====
function autoDetectLocation() {
    showLoading(true);
    
    if (!navigator.geolocation) {
        // Browser doesn't support geolocation, use IP fallback
        getLocationFromIP();
        return;
    }
    
    navigator.geolocation.getCurrentPosition(
        (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            
            fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`)
                .then(response => response.json())
                .then(data => {
                    currentLocation = {
                        name: data.address?.city || data.address?.town || data.address?.county || "Current Location",
                        latitude: latitude,
                        longitude: longitude
                    };
                    locationDisplay.textContent = `📍 ${currentLocation.name}`;
                    fetchPrayerTimes(currentLocation);
                })
                .catch(error => {
                    console.error(error);
                    getLocationFromIP();
                });
        },
        (error) => {
            // Browser geolocation failed or user denied permission, use IP fallback
            console.error(error);
            getLocationFromIP();
        }
    );
}

function getLocationFromIP() {
    showLoading(true);
    fetch('https://geolocation-db.com/json/geoip.php')
        .then(response => response.json())
        .then(data => {
            if (data.city && data.latitude && data.longitude) {
                currentLocation = {
                    name: data.city,
                    latitude: parseFloat(data.latitude),
                    longitude: parseFloat(data.longitude)
                };
                locationDisplay.textContent = `📍 ${currentLocation.name} (IP-based)`;
                fetchPrayerTimes(currentLocation);
            } else {
                showError("Unable to determine your location. Please search manually.");
                showLoading(false);
            }
        })
        .catch(error => {
            showError("Unable to determine your location. Please search manually.");
            console.error(error);
            showLoading(false);
        });
}

autoDetectBtn.addEventListener("click", () => {
    autoDetectLocation();
});

// ===== FETCH PRAYER TIMES =====
function fetchPrayerTimes(location) {
    showLoading(true);
    clearError();
    
    const date = datePicker.value;
    const [year, month, day] = date.split('-');
    
    fetch(`https://api.aladhan.com/v1/timings/${day}-${month}-${year}?latitude=${location.latitude}&longitude=${location.longitude}&method=2`)
        .then(response => response.json())
        .then(data => {
            if (data.code === 200) {
                displayPrayerTimes(data.data);
            } else {
                showError("Error fetching prayer times. Please try again.");
            }
            showLoading(false);
        })
        .catch(error => {
            showError("Error fetching prayer times. Please try again.");
            console.error(error);
            showLoading(false);
        });
}

// ===== DISPLAY PRAYER TIMES =====
function displayPrayerTimes(data) {
    prayerTimesContainer.innerHTML = "";
    
    const timings = data.timings;
    const prayers = [
        { name: "Fajr", key: "Fajr" },
        { name: "Sunrise", key: "Sunrise" },
        { name: "Dhuhr", key: "Dhuhr" },
        { name: "Asr", key: "Asr" },
        { name: "Sunset", key: "Sunset" },
        { name: "Maghrib", key: "Maghrib" },
        { name: "Isha", key: "Isha" }
    ];
    
    // Find next prayer and current prayer
    const nextPrayerKey = getNextPrayerKey(timings, prayers);
    const currentPrayerKey = getCurrentPrayerKey(timings, prayers);
    
    prayers.forEach(prayer => {
        const time = timings[prayer.key];
        const card = document.createElement("div");
        card.className = "prayer-card";
        
        // Add class based on prayer type
        if (prayer.key === nextPrayerKey) {
            card.classList.add("next-prayer");
        } else if (prayer.key === currentPrayerKey) {
            card.classList.add("current-prayer");
        } else if (prayer.key === "Sunrise" || prayer.key === "Sunset") {
            card.classList.add("sunrise-sunset");
        }
        
        const timeUntil = (prayer.key === nextPrayerKey) ? getTimeUntilPrayer(time) : '';
        const countdownHtml = timeUntil ? `<div class="countdown">${timeUntil}</div>` : '';
        
        card.innerHTML = `
            <h3>${prayer.name}</h3>
            <div class="time-section">
                <div class="time">${convertTo12Hour(time)}</div>
                ${countdownHtml}
            </div>
        `;
        
        prayerTimesContainer.appendChild(card);
    });
}

function getNextPrayerKey(timings, prayers) {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    // Filter out Sunset for next prayer logic
    const prayersList = prayers.filter(p => p.key !== "Sunset");
    
    for (let prayer of prayersList) {
        const [hours, minutes] = timings[prayer.key].split(':');
        const prayerTime = parseInt(hours) * 60 + parseInt(minutes);
        
        if (prayerTime > currentTime) {
            return prayer.key;
        }
    }
    
    // If no prayer found today, next prayer is Fajr (first prayer in list)
    return prayersList[0].key;
}

function getCurrentPrayerKey(timings, prayers) {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    // Only these are actual prayers (not sun events)
    const prayersList = prayers.filter(p => p.key !== "Sunrise" && p.key !== "Sunset");
    
    let currentPrayer = null;
    
    for (let i = 0; i < prayersList.length; i++) {
        const prayer = prayersList[i];
        const [hours, minutes] = timings[prayer.key].split(':');
        const prayerTime = parseInt(hours) * 60 + parseInt(minutes);
        
        if (prayerTime > currentTime) {
            // Current prayer is the previous one, but only if it exists
            if (i > 0) {
                // Check if there's a sun event between previous prayer and now
                const prevPrayer = prayersList[i - 1];
                const prevPrayerTime = parseInt(timings[prevPrayer.key].split(':')[0]) * 60 + parseInt(timings[prevPrayer.key].split(':')[1]);
                const sunriseTime = parseInt(timings["Sunrise"].split(':')[0]) * 60 + parseInt(timings["Sunrise"].split(':')[1]);
                const sunsetTime = parseInt(timings["Sunset"].split(':')[0]) * 60 + parseInt(timings["Sunset"].split(':')[1]);
                
                // Only set as current if we haven't passed into a sun event period
                if (!(currentTime > sunriseTime && currentTime < timings["Dhuhr"].split(':')[0] * 60)) {
                    currentPrayer = prevPrayer.key;
                }
            }
            break;
        } else if (i === prayersList.length - 1) {
            // Last prayer of the day
            currentPrayer = prayer.key;
        }
    }
    
    return currentPrayer;
}

function getTimeUntilPrayer(prayerTime) {
    const now = new Date();
    const [hours, minutes] = prayerTime.split(':');
    
    const prayerDate = new Date();
    prayerDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    // If prayer time has passed, it's tomorrow
    if (prayerDate < now) {
        prayerDate.setDate(prayerDate.getDate() + 1);
    }
    
    const diffMs = prayerDate - now;
    const diffMins = Math.floor(diffMs / 60000);
    
    const h = Math.floor(diffMins / 60);
    const m = diffMins % 60;
    
    if (h > 0) {
        return `In ${h}h ${m}m`;
    } else if (m > 0) {
        return `In ${m}m`;
    } else {
        return "Now";
    }
}

function convertTo12Hour(time24) {
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours);
    const isPM = hour >= 12;
    const displayHour = hour % 12 || 12;
    const ampm = isPM ? 'PM' : 'AM';
    return `${displayHour}:${minutes} ${ampm}`;
}

// ===== LOADING & ERROR STATES =====
function showLoading(show) {
    loadingState.style.display = show ? "block" : "none";
}

function showError(message) {
    errorState.textContent = message;
    errorState.style.display = "block";
}

function clearError() {
    errorState.style.display = "none";
    errorState.textContent = "";
}