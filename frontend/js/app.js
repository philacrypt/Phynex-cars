/* =========================================================
   PHYNEX CARS
   COMPLETE SHARED FRONTEND JAVASCRIPT
   CUSTOMER | OWNER | ADMIN
   VEHICLE AVAILABILITY | BOOKINGS | MAPS
========================================================= */

"use strict";

/* =========================================================
   1. API CONFIGURATION
========================================================= */

const PHYNEX_API_BASE = "/phynex/backend/api";

let PHYNEX_CSRF = "";

/* =========================================================
   2. API REQUEST HANDLER
========================================================= */

async function api(path, options = {}) {

    const headers = {
        ...(options.headers || {})
    };

    if (
        !(options.body instanceof FormData) &&
        options.body !== undefined
    ) {
        headers["Content-Type"] = "application/json";
    }

    if (PHYNEX_CSRF) {
        headers["X-CSRF-Token"] = PHYNEX_CSRF;
    }

    const response = await fetch(
        `${PHYNEX_API_BASE}/${path}`,
        {
            credentials: "same-origin",
            ...options,
            headers
        }
    );

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error(
            "Server returned an unreadable response. Check Apache and PHP."
        );
    }

    if (!response.ok || result.success === false) {
        throw new Error(
            result.message || "The request could not be completed."
        );
    }

    if (result.csrf) {
        PHYNEX_CSRF = result.csrf;
    }

    return result;
}

/* =========================================================
   3. GENERAL HELPERS
========================================================= */

function safe(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character])
    );

}

function money(value) {

    return new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: "KES",
        maximumFractionDigits: 0
    }).format(Number(value || 0));

}

function showMessage(target, message, type = "info") {

    if (!target) return;

    target.className = `notice ${type}`;
    target.textContent = message;
    target.hidden = false;

}

function formatDate(value) {

    if (!value) return "—";

    const date = new Date(
        String(value).replace(" ", "T") + (
            /^\d{4}-\d{2}-\d{2}$/.test(String(value))
                ? "T00:00:00"
                : ""
        )
    );

    if (Number.isNaN(date.getTime())) {
        return safe(value);
    }

    return date.toLocaleDateString("en-KE", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

}

function getCoordinates(vehicle) {

    const latitude = Number(
        vehicle.latitude ?? vehicle.lat
    );

    const longitude = Number(
        vehicle.longitude ?? vehicle.lng ?? vehicle.lon
    );

    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180 ||
        (latitude === 0 && longitude === 0)
    ) {
        return null;
    }

    return {
        latitude,
        longitude
    };

}

/* =========================================================
   4. VEHICLE IMAGE URL
========================================================= */

function vehicleImageUrl(imagePath) {

    if (!imagePath) return "";

    const original = String(imagePath).trim();

    if (/^(https?:\/\/|data:image\/)/i.test(original)) {
        return original;
    }

    let path = original
        .replace(/\\/g, "/")
        .replace(/^\.\/+/, "")
        .replace(/^\/+/, "");

    if (path.startsWith("phynex/backend/")) {
        path = path.substring("phynex/backend/".length);
    } else if (path.startsWith("backend/")) {
        path = path.substring("backend/".length);
    } else if (path.startsWith("phynex/")) {
        path = path.substring("phynex/".length);
    }

    return "/phynex/backend/" + path
        .split("/")
        .map(encodeURIComponent)
        .join("/");

}

/* =========================================================
   5. VEHICLE AVAILABILITY
========================================================= */

function vehicleAvailability(v) {

    const isBooked = Number(v.is_booked) === 1;

    if (isBooked) {

        return `
            <div class="vehicle-availability booked">

                <i class="fas fa-calendar-xmark"></i>

                <div>
                    <strong>Currently Booked</strong>

                    <span>
                        Booked until ${formatDate(v.booked_until)}
                    </span>
                </div>

            </div>
        `;

    }

    return `
        <div class="vehicle-availability available">

            <i class="fas fa-circle-check"></i>

            <div>
                <strong>Available</strong>

                <span>Ready for booking</span>
            </div>

        </div>
    `;

}

/* =========================================================
   6. PROFESSIONAL VEHICLE CARDS
========================================================= */

function vehicleCard(v) {

    const image = v.image_path
        ? `
            <img
                src="${safe(vehicleImageUrl(v.image_path))}"
                alt="${safe(v.make)} ${safe(v.model)}"
                loading="lazy"
                onerror="
                    this.style.display='none';
                    this.nextElementSibling.style.display='flex';
                "
            >

            <div class="vehicle-image-fallback" style="display:none">
                <i class="fas fa-car"></i>
                <span>Photo unavailable</span>
            </div>
        `
        : `
            <div class="vehicle-image-fallback">
                <i class="fas fa-car"></i>
                <span>No vehicle photo</span>
            </div>
        `;

    const service = v.service_type === "chauffeur"
        ? "Chauffeur"
        : "Self-drive";

    const isBooked = Number(v.is_booked) === 1;

    return `
        <article class="vehicle-card">

            <div class="vehicle-photo">

                ${image}

                <span class="vehicle-status-badge ${isBooked ? "booked" : "available"}">
                    ${isBooked ? "BOOKED" : "AVAILABLE"}
                </span>

            </div>

            <div class="vehicle-info">

                <div class="vehicle-heading">

                    <h3>
                        ${safe(v.make)}
                        ${safe(v.model)}
                    </h3>

                    <span class="vehicle-year">
                        ${safe(v.year)}
                    </span>

                </div>

                <div class="vehicle-meta">

                    <span>
                        <i class="fas fa-map-marker-alt"></i>
                        ${safe(v.location || "Kenya")}
                    </span>

                    <span>
                        <i class="fas fa-car"></i>
                        ${safe(v.vehicle_type || "Vehicle")}
                    </span>

                    <span>
                        <i class="fas fa-user"></i>
                        ${service}
                    </span>

                </div>

                ${vehicleAvailability(v)}

                <div class="vehicle-bottom">

                    <div class="vehicle-price">
                        <strong>${money(v.daily_rate)}</strong>
                        <small>/ day</small>
                    </div>

                    <a
                        class="action-btn"
                        href="car-details.html?id=${encodeURIComponent(v.id)}"
                    >
                        View vehicle
                        <i class="fas fa-arrow-right"></i>
                    </a>

                </div>

            </div>

        </article>
    `;

}

/* =========================================================
   7. PUBLIC VEHICLE LIST
========================================================= */

async function loadVehicles() {

    const target = document.querySelector(
        "[data-vehicle-list]"
    );

    if (!target) return;

    target.innerHTML = `
        <div class="empty-state">
            Loading available vehicles...
        </div>
    `;

    const params = new URLSearchParams(location.search);
    const filters = new URLSearchParams();

    ["location", "type", "service"].forEach(key => {

        if (params.get(key)) {
            filters.set(key, params.get(key));
        }

    });

    try {

        const result = await api(
            `vehicles/list.php?${filters.toString()}`
        );

        const vehicles = result.vehicles || [];

        target.innerHTML = vehicles.length
            ? vehicles.map(vehicleCard).join("")
            : `
                <div class="empty-state">
                    No approved vehicles match your search yet.
                </div>
            `;

    } catch (error) {

        target.innerHTML = `
            <div class="notice error">
                ${safe(error.message)}
            </div>
        `;

    }

}

/* =========================================================
   8. VEHICLE DETAILS AND LOCATION MAP
========================================================= */

async function loadVehicleDetails() {

    const target = document.querySelector(
        "[data-vehicle-details]"
    );

    if (!target) return;

    const id = new URLSearchParams(
        location.search
    ).get("id");

    if (!id) {

        target.innerHTML = `
            <div class="notice error">
                No vehicle was selected. Return to Explore Cars and select a vehicle.
            </div>
        `;

        return;
    }

    target.innerHTML = `
        <div class="empty-state">
            Loading vehicle details...
        </div>
    `;

    try {

        const result = await api(
            `vehicles/details.php?id=${encodeURIComponent(id)}`
        );

        const v = result.vehicle;

        if (!v) {
            throw new Error(
                "Vehicle details could not be found."
            );
        }

        const coordinates = getCoordinates(v);

        const image = v.image_path
            ? `
                <img
                    class="vehicle-detail-image"
                    src="${safe(vehicleImageUrl(v.image_path))}"
                    alt="${safe(v.make)} ${safe(v.model)}"
                    loading="lazy"
                    onerror="
                        this.style.display='none';
                        this.nextElementSibling.style.display='flex';
                    "
                >

                <div
                    class="vehicle-detail-fallback"
                    style="display:none"
                >
                    <i class="fas fa-car"></i>
                    <span>Vehicle photo unavailable</span>
                </div>
            `
            : `
                <div class="vehicle-detail-fallback">
                    <i class="fas fa-car"></i>
                    <span>No vehicle photo supplied</span>
                </div>
            `;

        const service =
            v.service_type === "chauffeur"
                ? "Chauffeur service"
                : "Self-drive";

        const mapSection = coordinates
            ? `
                <section class="vehicle-location-section">

                    <div class="vehicle-section-heading">
                        <h3>
                            <i class="fas fa-location-dot"></i>
                            Vehicle location
                        </h3>

                        <p>
                            View the vehicle's registered pickup location.
                        </p>
                    </div>

                    <div id="vehicleDetailsMap"></div>

                    <a
                        class="vehicle-directions-button"
                        href="https://www.google.com/maps/dir/?api=1&destination=${coordinates.latitude},${coordinates.longitude}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <i class="fas fa-route"></i>
                        Get directions to vehicle
                    </a>

                </section>
            `
            : `
                <section class="vehicle-location-section">

                    <h3>
                        <i class="fas fa-location-dot"></i>
                        Vehicle location
                    </h3>

                    <p>
                        ${safe(v.location || "Location information unavailable")}
                    </p>

                    <div class="location-unavailable">
                        <i class="fas fa-map"></i>
                        <span>
                            Exact GPS coordinates have not been provided for this vehicle.
                        </span>
                    </div>

                </section>
            `;

        target.innerHTML = `

            <div class="vehicle-details">

                <div class="vehicle-detail-layout">

                    <div class="vehicle-detail-gallery">
                        ${image}
                    </div>

                    <div class="vehicle-detail-content">

                        <div class="vehicle-detail-title">

                            <div>
                                <h2>
                                    ${safe(v.make)}
                                    ${safe(v.model)}
                                </h2>

                                <span class="vehicle-detail-year">
                                    ${safe(v.year)}
                                </span>
                            </div>

                            <span class="vehicle-condition">
                                ${safe(v.condition || "Good condition")}
                            </span>

                        </div>

                        <p class="vehicle-detail-description">
                            ${safe(
                                v.description ||
                                "No additional description provided."
                            )}
                        </p>

                        <div class="vehicle-detail-meta">

                            <span>
                                <i class="fas fa-map-marker-alt"></i>
                                ${safe(v.location || "Kenya")}
                            </span>

                            <span>
                                <i class="fas fa-car"></i>
                                ${safe(v.vehicle_type || "Vehicle")}
                            </span>

                            <span>
                                <i class="fas fa-user"></i>
                                ${safe(service)}
                            </span>

                        </div>

                        <div class="vehicle-detail-price">
                            <strong>${money(v.daily_rate)}</strong>
                            <small> / day</small>
                        </div>

                        <a
                            class="vehicle-book-button"
                            href="booking.html?vehicle_id=${encodeURIComponent(v.id)}"
                        >
                            Continue to booking
                            <i class="fas fa-arrow-right"></i>
                        </a>

                    </div>

                </div>

                <section class="vehicle-specifications-section">

                    <h3>Vehicle specifications</h3>

                    <div class="vehicle-specifications">

                        <div class="vehicle-specification">
                            <i class="fas fa-calendar"></i>
                            <small>Year</small>
                            <strong>${safe(v.year || "—")}</strong>
                        </div>

                        <div class="vehicle-specification">
                            <i class="fas fa-car-side"></i>
                            <small>Vehicle type</small>
                            <strong>${safe(v.vehicle_type || "—")}</strong>
                        </div>

                        <div class="vehicle-specification">
                            <i class="fas fa-gears"></i>
                            <small>Transmission</small>
                            <strong>${safe(v.transmission || "—")}</strong>
                        </div>

                        <div class="vehicle-specification">
                            <i class="fas fa-gas-pump"></i>
                            <small>Fuel type</small>
                            <strong>${safe(v.fuel_type || "—")}</strong>
                        </div>

                        <div class="vehicle-specification">
                            <i class="fas fa-users"></i>
                            <small>Seats</small>
                            <strong>${safe(v.seats || "—")}</strong>
                        </div>

                        <div class="vehicle-specification">
                            <i class="fas fa-user-check"></i>
                            <small>Service</small>
                            <strong>${safe(service)}</strong>
                        </div>

                    </div>

                </section>

                ${mapSection}

                <div class="vehicle-detail-notice">
                    <i class="fas fa-shield-halved"></i>
                    Review the rental terms and booking details before confirming your reservation.
                </div>

            </div>

        `;

        if (coordinates && typeof L !== "undefined") {

            const mapElement = document.getElementById(
                "vehicleDetailsMap"
            );

            if (mapElement) {

                const map = L.map(mapElement, {
                    scrollWheelZoom: false
                }).setView(
                    [
                        coordinates.latitude,
                        coordinates.longitude
                    ],
                    15
                );

                L.tileLayer(
                    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
                    {
                        attribution: "Tiles © Esri",
                        maxZoom: 19
                    }
                ).addTo(map);

                L.marker([
                    coordinates.latitude,
                    coordinates.longitude
                ])
                .addTo(map)
                .bindPopup(`
                    <strong>${safe(v.make)} ${safe(v.model)}</strong><br>
                    ${safe(v.location || "Vehicle pickup location")}
                `)
                .openPopup();

                setTimeout(() => {
                    map.invalidateSize();
                }, 200);

            }

        }

    } catch (error) {

        target.innerHTML = `
            <div class="notice error">
                ${safe(error.message)}
            </div>
        `;

    }

}

/* =========================================================
   9. AUTHENTICATION AND FORMS
========================================================= */

async function initForms() {

    const session = await api(
        "auth/session.php"
    ).catch(() => null);

    if (session?.csrf) {
        PHYNEX_CSRF = session.csrf;
    }

    /* REGISTRATION */

    document.querySelectorAll(
        "[data-register-form]"
    ).forEach(form => {

        form.addEventListener("submit", async event => {

            event.preventDefault();

            const message = form.querySelector("[data-message]");
            const button = form.querySelector('[type="submit"]');

            const data = Object.fromEntries(
                new FormData(form)
            );

            if (data.password !== data.confirmPassword) {

                showMessage(
                    message,
                    "Passwords do not match.",
                    "error"
                );

                return;
            }

            const role = data.role;

            if (!["customer", "owner"].includes(role)) {

                showMessage(
                    message,
                    "Please select a valid account type.",
                    "error"
                );

                return;
            }

            delete data.confirmPassword;

            button.disabled = true;
            button.textContent = "Creating account...";

            try {

                const result = await api(
                    "auth/register.php",
                    {
                        method: "POST",
                        body: JSON.stringify(data)
                    }
                );

                showMessage(
                    message,
                    result.message || "Account created successfully.",
                    "success"
                );

                const destinations = {
                    customer: "customer/dashboard.html",
                    owner: "owner/dashboard.html",
                    admin: "admin/dashboard.html"
                };

                const registeredRole =
                    result.user?.role || result.role || role;

                if (!destinations[registeredRole]) {
                    throw new Error(
                        "Account created, but the server returned an invalid account role. Please sign in."
                    );
                }

                setTimeout(() => {
                    location.href = destinations[registeredRole];
                }, 700);

            } catch (error) {

                showMessage(
                    message,
                    error.message,
                    "error"
                );

                button.disabled = false;
                button.textContent = "Create Account →";

            }

        });

    });

    /* LOGIN */

    document.querySelectorAll(
        "[data-login-form]"
    ).forEach(form => {

        form.addEventListener("submit", async event => {

            event.preventDefault();

            const message = form.querySelector("[data-message]");
            const button = form.querySelector('[type="submit"]');

            const data = Object.fromEntries(
                new FormData(form)
            );

            button.disabled = true;
            button.textContent = "Signing in...";

            try {

                const result = await api(
                    "auth/login.php",
                    {
                        method: "POST",
                        body: JSON.stringify(data)
                    }
                );

                showMessage(
                    message,
                    result.message || "Login successful.",
                    "success"
                );

                const destinations = {
                    customer: "customer/dashboard.html",
                    owner: "owner/dashboard.html",
                    admin: "admin/dashboard.html"
                };

                const role = result.user?.role;

                if (!destinations[role]) {
                    throw new Error(
                        "Your account role was not recognised. Please contact support."
                    );
                }

                setTimeout(() => {
                    location.href = destinations[role];
                }, 500);

            } catch (error) {

                showMessage(
                    message,
                    error.message,
                    "error"
                );

                button.disabled = false;
                button.textContent = "Sign In";

            }

        });

    });

    /* BOOKING FORM */

    document.querySelectorAll(
        "[data-booking-form]"
    ).forEach(form => {

        form.addEventListener("submit", async event => {

            event.preventDefault();

            const message = form.querySelector("[data-message]");
            const button = form.querySelector('[type="submit"]');

            const data = Object.fromEntries(
                new FormData(form)
            );

            if (button) button.disabled = true;

            try {

                const result = await api(
                    "bookings/create.php",
                    {
                        method: "POST",
                        body: JSON.stringify(data)
                    }
                );

                showMessage(
                    message,
                    `${result.message} Booking reference: ${result.booking_id}. Estimated total: ${money(result.total_amount)}.`,
                    "success"
                );

            } catch (error) {

                showMessage(
                    message,
                    error.message,
                    "error"
                );

            } finally {

                if (button) button.disabled = false;

            }

        });

    });

    /* VEHICLE SUBMISSION FORM */

    document.querySelectorAll(
        "[data-vehicle-form]"
    ).forEach(form => {

        form.addEventListener("submit", async event => {

            event.preventDefault();

            const message = form.querySelector("[data-message]");
            const button = form.querySelector('[type="submit"]');

            const formData = new FormData(form);

            const image = formData.get("vehicle_image");

            if (!image || !image.size) {

                showMessage(
                    message,
                    "Please select a photo of your vehicle.",
                    "error"
                );

                return;
            }

            if (image.size > 5 * 1024 * 1024) {

                showMessage(
                    message,
                    "The vehicle photo must not exceed 5 MB.",
                    "error"
                );

                return;
            }

            button.disabled = true;
            button.textContent = "Submitting vehicle...";

            try {

                const result = await api(
                    "vehicles/create.php",
                    {
                        method: "POST",
                        body: formData
                    }
                );

                showMessage(
                    message,
                    result.message || "Vehicle submitted successfully.",
                    "success"
                );

                form.reset();

                const preview = document.querySelector(
                    "#preview-image"
                );

                if (preview) {
                    preview.removeAttribute("src");
                    preview.style.display = "none";
                }

                if (typeof loadOwnerVehicles === "function") {
                    await loadOwnerVehicles();
                }

            } catch (error) {

                showMessage(
                    message,
                    error.message,
                    "error"
                );

            } finally {

                button.disabled = false;
                button.textContent = "Submit for approval";

            }

        });

    });

    /* LOGOUT */

    document.querySelectorAll(
        "[data-logout]"
    ).forEach(button => {

        button.addEventListener("click", async event => {

            event.preventDefault();

            try {

                await api(
                    "auth/logout.php",
                    {
                        method: "POST",
                        body: "{}"
                    }
                );

                location.href = "../login.html";

            } catch (error) {

                alert(error.message);

            }

        });

    });

}

/* =========================================================
   10. OWNER VEHICLE MANAGEMENT
========================================================= */

async function loadOwnerVehicles() {

    const target = document.querySelector(
        "[data-owner-vehicles]"
    );

    if (!target) return;

    target.innerHTML = `
        <div class="empty-state">
            Loading your vehicles...
        </div>
    `;

    try {

        const result = await api("vehicles/mine.php");

        const vehicles = result.vehicles || [];

        if (!vehicles.length) {

            target.innerHTML = `
                <div class="empty-state">
                    You have not listed any vehicles yet.
                </div>
            `;

            return;
        }

        target.innerHTML = vehicles.map(v => {

            const image = v.image_path
                ? `
                    <img
                        src="${safe(vehicleImageUrl(v.image_path))}"
                        alt="${safe(v.make)} ${safe(v.model)}"
                        loading="lazy"
                        style="width:100%;height:180px;object-fit:cover;border-radius:12px"
                        onerror="this.outerHTML='<span>Vehicle photo unavailable</span>'"
                    >
                `
                : `<span>No vehicle photo supplied</span>`;

            return `
                <article class="vehicle-card">

                    <div class="vehicle-photo">
                        ${image}
                    </div>

                    <div class="vehicle-info">

                        <h3>
                            ${safe(v.make)}
                            ${safe(v.model)}
                            ${safe(v.year)}
                        </h3>

                        <p>
                            ${safe(v.location)}
                        </p>

                        <p>
                            ${money(v.daily_rate)} / day
                        </p>

                        <span class="status ${safe(v.status)}">
                            ${safe(v.status)}
                        </span>

                    </div>

                </article>
            `;

        }).join("");

    } catch (error) {

        target.innerHTML = `
            <div class="notice error">
                ${safe(error.message)}
            </div>
        `;

    }

}

/* =========================================================
   11. BOOKING MANAGEMENT / HISTORY
========================================================= */

async function loadBookings() {

    const target = document.querySelector("[data-bookings]");
    if (!target) return;

    const isAdmin = !!document.querySelector("[data-admin-stats]");

    target.innerHTML = `
        <div class="empty-state">Loading bookings...</div>
    `;

    try {

        const result = await api("bookings/list.php");
        const bookings = result.bookings || [];

        if (!bookings.length) {

            target.innerHTML = `
                <div class="empty-state">No bookings have been recorded.</div>
            `;

            return;
        }

        target.innerHTML = `
            <div class="data-table-wrap">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Booking</th>
                            <th>Vehicle</th>
                            <th>Customer</th>
                            <th>Dates</th>
                            <th>Total</th>
                            <th>Status</th>
                            ${isAdmin ? "<th>Actions</th>" : ""}
                        </tr>
                    </thead>
                    <tbody>
                        ${bookings.map(b => `
                            <tr>
                                <td>#${safe(b.id)}</td>
                                <td>${safe(b.make)} ${safe(b.model)}</td>
                                <td>${safe(b.customer_name || "—")}</td>
                                <td>${formatDate(b.pickup_date)} – ${formatDate(b.dropoff_date)}</td>
                                <td>${money(b.total_amount)}</td>
                                <td>
                                    <span class="status ${safe(b.status)}">
                                        ${safe(b.status)}
                                    </span>
                                </td>
                                ${isAdmin ? `
                                    <td class="booking-actions">
                                        ${b.status === "pending" ? `
                                            <button type="button" class="action-btn"
                                                data-booking-id="${safe(b.id)}"
                                                data-booking-status="confirmed">Approve</button>
                                            <button type="button" class="action-btn secondary"
                                                data-booking-id="${safe(b.id)}"
                                                data-booking-status="rejected">Reject</button>
                                        ` : ""}
                                        ${b.status === "confirmed" ? `
                                            <button type="button" class="action-btn"
                                                data-booking-id="${safe(b.id)}"
                                                data-booking-status="completed">Mark Completed</button>
                                        ` : ""}
                                        ${b.status === "completed" ? `
                                            <span class="status completed">Completed</span>
                                        ` : ""}
                                        ${["rejected", "cancelled"].includes(b.status) ? `
                                            <span class="status cancelled">${safe(b.status)}</span>
                                        ` : ""}
                                    </td>
                                ` : ""}
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

        if (isAdmin) {

            target.querySelectorAll("[data-booking-status]").forEach(button => {

                button.addEventListener("click", async () => {

                    const bookingId = button.dataset.bookingId;
                    const status = button.dataset.bookingStatus;

                    const labels = {
                        confirmed: "approve",
                        rejected: "reject",
                        completed: "mark as completed"
                    };

                    if (!confirm(`Are you sure you want to ${labels[status]} booking #${bookingId}?`)) {
                        return;
                    }

                    button.disabled = true;

                    try {

                        const response = await api("bookings/update-status.php", {
                            method: "POST",
                            body: JSON.stringify({
                                booking_id: Number(bookingId),
                                status
                            })
                        });

                        alert(response.message || "Booking updated successfully.");

                        await loadBookings();
                        await loadAdminStats();

                    } catch (error) {

                        alert(error.message);
                        button.disabled = false;

                    }

                });

            });

        }

    } catch (error) {

        target.innerHTML = `
            <div class="notice error">${safe(error.message)}</div>
        `;

    }

}

/* =========================================================
   12. ADMIN STATISTICS
========================================================= */

async function loadAdminStats() {

    const target = document.querySelector(
        "[data-admin-stats]"
    );

    if (!target) return;

    try {

        const result = await api("admin/stats.php");

        const s = result.stats;

        if (!s) {
            throw new Error("Statistics were not returned by the server.");
        }

        const cards = [
            ["Total Users", s.users, "fa-users"],
            ["Customers", s.customers, "fa-user"],
            ["Vehicle Owners", s.owners, "fa-user-tie"],
            ["Total Vehicles", s.vehicles, "fa-car"],
            ["Pending Approvals", s.pending_vehicles, "fa-clock"],
            ["Approved Vehicles", s.approved_vehicles, "fa-circle-check"],
            ["Total Bookings", s.bookings, "fa-calendar-check"],
            ["Pending Bookings", s.pending_bookings, "fa-hourglass-half"],
            ["Completed Booking Value", money(s.completed_booking_value), "fa-money-bill-wave"]
        ];

        target.innerHTML = cards.map(
            ([label, value, icon]) => `

                <div class="stat-card">

                    <div class="stat-icon">
                        <i class="fa-solid ${icon}"></i>
                    </div>

                    <h3>
                        ${typeof value === "string" && value.startsWith("KES")
                            ? safe(value)
                            : Number(value || 0).toLocaleString("en-KE")}
                    </h3>

                    <p>${label}</p>

                </div>

            `
        ).join("");

    } catch (error) {

        target.innerHTML = `
            <div class="notice error">
                ${safe(error.message)}
            </div>
        `;

    }

}

/* =========================================================
   13. ADMIN VEHICLE MANAGEMENT
========================================================= */

async function loadAdminVehicles() {

    const target = document.querySelector(
        "[data-admin-vehicles]"
    );

    if (!target) return;

    try {

        const result = await api("admin/vehicles.php");

        const vehicles = result.vehicles || [];

        if (!vehicles.length) {

            target.innerHTML = `
                <div class="empty-state">
                    No vehicles have been submitted.
                </div>
            `;

            return;
        }

        target.innerHTML = `

            <div class="data-table-wrap">

                <table class="data-table">

                    <thead>
                        <tr>
                            <th>Vehicle</th>
                            <th>Owner</th>
                            <th>Service</th>
                            <th>Rate</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>

                        ${vehicles.map(v => `

                            <tr>

                                <td>
                                    ${safe(v.make)}
                                    ${safe(v.model)}
                                    ${safe(v.year)}
                                </td>

                                <td>
                                    ${safe(v.owner_name)}
                                </td>

                                <td>
                                    ${safe(v.service_type)}
                                </td>

                                <td>
                                    ${money(v.daily_rate)}
                                </td>

                                <td>
                                    <span class="status ${safe(v.status)}">
                                        ${safe(v.status)}
                                    </span>
                                </td>

                                <td>

                                    ${v.status === "pending" ? `

                                        <button
                                            class="action-btn"
                                            data-approve="${safe(v.id)}">
                                            Approve
                                        </button>

                                        <button
                                            class="action-btn secondary"
                                            data-reject="${safe(v.id)}">
                                            Reject
                                        </button>

                                    ` : "—"}

                                </td>

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>

        `;

        target.querySelectorAll(
            "[data-approve], [data-reject]"
        ).forEach(button => {

            button.addEventListener("click", async () => {

                const id =
                    button.dataset.approve ||
                    button.dataset.reject;

                const status = button.dataset.approve
                    ? "approved"
                    : "rejected";

                if (!confirm(
                    `Are you sure you want to ${status} this vehicle?`
                )) return;

                button.disabled = true;

                try {

                    await api(
                        "admin/vehicle-status.php",
                        {
                            method: "POST",
                            body: JSON.stringify({
                                vehicle_id: id,
                                status: status
                            })
                        }
                    );

                    await loadAdminVehicles();
                    await loadAdminStats();

                } catch (error) {

                    alert(error.message);
                    button.disabled = false;

                }

            });

        });

    } catch (error) {

        target.innerHTML = `
            <div class="notice error">
                ${safe(error.message)}
            </div>
        `;

    }

}

/* =========================================================
   14. ADMIN USER MANAGEMENT
========================================================= */

async function loadAdminUsers() {

    const target = document.querySelector(
        "#adminUsersList"
    );

    if (!target) return;

    const search = document.querySelector(
        "#adminUserSearch"
    )?.value || "";

    target.innerHTML = `
        <p class="admin-note">
            Loading registered users...
        </p>
    `;

    try {

        const result = await api(
            `admin/users.php?search=${encodeURIComponent(search)}`
        );

        const users = result.users || [];

        if (!users.length) {

            target.innerHTML = `
                <div class="empty-state">
                    No users found.
                </div>
            `;

            return;
        }

        target.innerHTML = `

            <div class="data-table-wrap">

                <table class="data-table">

                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Registered</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>

                        ${users.map(user => `

                            <tr>

                                <td>#${safe(user.id)}</td>

                                <td>
                                    ${safe(user.name)}
                                </td>

                                <td>
                                    ${safe(user.email)}
                                </td>

                                <td>
                                    ${safe(user.phone || "—")}
                                </td>

                                <td>
                                    ${safe(user.role)}
                                </td>

                                <td>
                                    <span class="status ${safe(user.status)}">
                                        ${safe(user.status)}
                                    </span>
                                </td>

                                <td>
                                    ${formatDate(user.created_at)}
                                </td>

                                <td>

                                    ${user.role === "admin"
                                        ? `<span>Protected</span>`
                                        : user.status === "active"
                                            ? `
                                                <button
                                                    class="action-btn secondary"
                                                    data-suspend="${safe(user.id)}">
                                                    Suspend
                                                </button>
                                            `
                                            : `
                                                <button
                                                    class="action-btn"
                                                    data-activate="${safe(user.id)}">
                                                    Reactivate
                                                </button>
                                            `
                                    }

                                </td>

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>

        `;

        target.querySelectorAll(
            "[data-suspend], [data-activate]"
        ).forEach(button => {

            button.addEventListener("click", async () => {

                const id =
                    button.dataset.suspend ||
                    button.dataset.activate;

                const status = button.dataset.suspend
                    ? "suspended"
                    : "active";

                if (!confirm(
                    `Are you sure you want to ${status} this account?`
                )) return;

                button.disabled = true;

                try {

                    const response = await api(
                        "admin/user-status.php",
                        {
                            method: "POST",
                            body: JSON.stringify({
                                user_id: id,
                                status: status
                            })
                        }
                    );

                    alert(response.message);

                    await loadAdminUsers();
                    await loadAdminStats();

                } catch (error) {

                    alert(error.message);
                    button.disabled = false;

                }

            });

        });

    } catch (error) {

        target.innerHTML = `
            <div class="notice error">
                ${safe(error.message)}
            </div>
        `;

    }

}

/* =========================================================
   15. ADMIN USER SEARCH
========================================================= */

function setupAdminUserSearch() {

    const input = document.querySelector(
        "#adminUserSearch"
    );

    if (!input) return;

    input.addEventListener("keydown", event => {

        if (event.key === "Enter") {

            event.preventDefault();
            loadAdminUsers();

        }

    });

}

/* =========================================================
   16. ADMIN OWNER MANAGEMENT
========================================================= */

async function loadAdminOwners() {

    const target = document.querySelector(
        "[data-admin-owners]"
    );

    if (!target) return;

    try {

        const result = await api("admin/users.php");

        const owners = (result.users || []).filter(
            user => user.role === "owner"
        );

        if (!owners.length) {

            target.innerHTML = `
                <div class="empty-state">
                    No vehicle owners are registered yet.
                </div>
            `;

            return;
        }

        target.innerHTML = `

            <div class="data-table-wrap">

                <table class="data-table">

                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Owner</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Status</th>
                            <th>Joined</th>
                        </tr>
                    </thead>

                    <tbody>

                        ${owners.map(owner => `

                            <tr>

                                <td>#${safe(owner.id)}</td>

                                <td>
                                    ${safe(owner.name)}
                                </td>

                                <td>
                                    ${safe(owner.email)}
                                </td>

                                <td>
                                    ${safe(owner.phone || "—")}
                                </td>

                                <td>
                                    <span class="status ${safe(owner.status)}">
                                        ${safe(owner.status)}
                                    </span>
                                </td>

                                <td>
                                    ${formatDate(owner.created_at)}
                                </td>

                            </tr>

                        `).join("")}

                    </tbody>

                </table>

            </div>

        `;

    } catch (error) {

        target.innerHTML = `
            <div class="notice error">
                ${safe(error.message)}
            </div>
        `;

    }

}

/* =========================================================
   17. ADMIN REPORTS
========================================================= */

async function loadAdminReports() {

    const target = document.querySelector(
        "[data-admin-reports]"
    );

    if (!target) return;

    try {

        const result = await api("admin/stats.php");

        const s = result.stats;

        target.innerHTML = `

            <div class="admin-stats">

                <div class="stat-card">

                    <div class="stat-icon">
                        <i class="fa-solid fa-calendar-check"></i>
                    </div>

                    <h3>${Number(s.bookings).toLocaleString()}</h3>

                    <p>Total bookings</p>

                </div>

                <div class="stat-card">

                    <div class="stat-icon">
                        <i class="fa-solid fa-circle-check"></i>
                    </div>

                    <h3>${Number(s.approved_vehicles).toLocaleString()}</h3>

                    <p>Approved vehicles</p>

                </div>

                <div class="stat-card">

                    <div class="stat-icon">
                        <i class="fa-solid fa-money-bill-wave"></i>
                    </div>

                    <h3>${money(s.completed_booking_value)}</h3>

                    <p>Value of completed bookings</p>

                </div>

                <div class="stat-card">

                    <div class="stat-icon">
                        <i class="fa-solid fa-clock"></i>
                    </div>

                    <h3>${Number(s.pending_bookings).toLocaleString()}</h3>

                    <p>Pending bookings</p>

                </div>

            </div>

            <p class="admin-note">
                Completed booking value is calculated from booking records.
                It is not verified payment revenue.
            </p>

        `;

    } catch (error) {

        target.innerHTML = `
            <div class="notice error">
                ${safe(error.message)}
            </div>
        `;

    }

}

/* =========================================================
   18. BOOKING DATE SETUP
========================================================= */

function setupBookingDates() {

    const vehicleId = new URLSearchParams(
        location.search
    ).get("vehicle_id");

    const idField = document.querySelector(
        '[name="vehicle_id"]'
    );

    if (idField && vehicleId) {
        idField.value = vehicleId;
    }

    const pickup = document.querySelector(
        '[name="pickup_date"]'
    );

    const dropoff = document.querySelector(
        '[name="dropoff_date"]'
    );

    const today = new Date();

    const local = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    if (pickup) pickup.min = local;

    if (dropoff) dropoff.min = local;

    if (pickup && dropoff) {

        pickup.addEventListener("change", () => {

            dropoff.min = pickup.value || local;

            if (
                dropoff.value &&
                dropoff.value <= pickup.value
            ) {
                dropoff.value = "";
            }

        });

    }

}

/* =========================================================
   19. ADMIN SIDEBAR NAVIGATION
========================================================= */

function setupAdminNavigation() {

    const links = document.querySelectorAll(
        ".admin-sidebar a[href^='#']"
    );

    if (!links.length) return;

    links.forEach(link => {

        link.addEventListener("click", () => {

            links.forEach(item => {
                item.classList.remove("active");
            });

            link.classList.add("active");

        });

    });

}

/* =========================================================
   20. VEHICLE DETAILS STYLES
========================================================= */

function addVehicleDetailsStyles() {

    if (document.getElementById("phynex-details-styles")) {
        return;
    }

    const style = document.createElement("style");

    style.id = "phynex-details-styles";

    style.textContent = `
        .vehicle-details {
            width: 100%;
        }

        .vehicle-detail-layout {
            display: grid;
            grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr);
            gap: 28px;
            align-items: start;
        }

        .vehicle-detail-gallery {
            min-width: 0;
            height: 380px;
            overflow: hidden;
            background: #f1f5f9;
            border-radius: 15px;
        }

        .vehicle-detail-image {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
        }

        .vehicle-detail-fallback {
            width: 100%;
            height: 100%;
            min-height: 260px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 12px;
            color: #64748b;
            background: #f1f5f9;
        }

        .vehicle-detail-fallback i {
            font-size: 48px;
            color: #078b3c;
        }

        .vehicle-detail-content {
            min-width: 0;
        }

        .vehicle-detail-title {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 12px;
            flex-wrap: wrap;
        }

        .vehicle-detail-title h2 {
            margin: 0 0 8px;
            font-size: clamp(24px, 3vw, 31px);
            font-weight: 900;
            color: #101c2c;
        }

        .vehicle-detail-year {
            color: #64748b;
            font-size: 14px;
        }

        .vehicle-condition {
            background: #eaf8ef;
            color: #078b3c;
            border-radius: 30px;
            padding: 8px 12px;
            font-size: 11px;
            font-weight: 800;
        }

        .vehicle-detail-description {
            color: #64748b;
            line-height: 1.8;
            font-size: 14px;
            margin: 20px 0;
        }

        .vehicle-detail-meta {
            display: flex;
            flex-direction: column;
            gap: 13px;
            padding: 18px 0;
            border-top: 1px solid #e5e7eb;
            border-bottom: 1px solid #e5e7eb;
        }

        .vehicle-detail-meta span {
            color: #475569;
            font-size: 13px;
        }

        .vehicle-detail-meta i {
            color: #078b3c;
            width: 22px;
        }

        .vehicle-detail-price {
            margin: 22px 0;
            color: #078b3c;
        }

        .vehicle-detail-price strong {
            font-size: 29px;
            font-weight: 900;
        }

        .vehicle-detail-price small {
            color: #64748b;
            font-size: 13px;
        }

        .vehicle-book-button,
        .vehicle-directions-button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            padding: 15px 20px;
            background: #078b3c;
            color: #fff !important;
            text-decoration: none;
            border-radius: 10px;
            font-weight: 800;
            font-size: 13px;
            border: 0;
        }

        .vehicle-book-button {
            width: 100%;
        }

        .vehicle-book-button:hover,
        .vehicle-directions-button:hover {
            background: #006d30;
        }

        .vehicle-specifications-section,
        .vehicle-location-section {
            margin-top: 35px;
            padding-top: 25px;
            border-top: 1px solid #e5e7eb;
        }

        .vehicle-specifications-section h3,
        .vehicle-location-section h3 {
            margin: 0 0 18px;
            font-size: 19px;
            font-weight: 800;
            color: #101c2c;
        }

        .vehicle-specifications {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 12px;
        }

        .vehicle-specification {
            padding: 17px;
            border: 1px solid #e5e7eb;
            background: #f8fafc;
            border-radius: 12px;
            min-width: 0;
        }

        .vehicle-specification i {
            display: block;
            color: #078b3c;
            margin-bottom: 12px;
        }

        .vehicle-specification small {
            display: block;
            color: #64748b;
            margin-bottom: 7px;
            font-size: 11px;
        }

        .vehicle-specification strong {
            display: block;
            color: #101c2c;
            font-size: 13px;
            overflow-wrap: anywhere;
        }

        .vehicle-section-heading p {
            color: #64748b;
            font-size: 13px;
            margin-top: -8px;
        }

        #vehicleDetailsMap {
            height: 350px;
            width: 100%;
            border-radius: 14px;
            overflow: hidden;
            background: #e2e8f0;
            z-index: 1;
        }

        .vehicle-directions-button {
            margin-top: 15px;
        }

        .location-unavailable {
            padding: 22px;
            display: flex;
            align-items: center;
            gap: 12px;
            background: #f8fafc;
            border: 1px solid #e5e7eb;
            border-radius: 12px;
            color: #64748b;
            font-size: 13px;
        }

        .location-unavailable i {
            color: #078b3c;
            font-size: 22px;
        }

        .vehicle-detail-notice {
            margin-top: 30px;
            padding: 17px;
            background: #f0fdf4;
            color: #166534;
            border-radius: 12px;
            font-size: 13px;
            line-height: 1.7;
        }

        .vehicle-detail-notice i {
            margin-right: 7px;
        }

        @media (max-width: 760px) {
            .vehicle-detail-layout {
                grid-template-columns: 1fr;
            }

            .vehicle-detail-gallery {
                height: 280px;
            }

            .vehicle-specifications {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }

            #vehicleDetailsMap {
                height: 280px;
            }
        }

        @media (max-width: 380px) {
            .vehicle-specifications {
                grid-template-columns: 1fr;
            }
        }
    `;

    document.head.appendChild(style);

}

/* =========================================================
   21. VEHICLE AVAILABILITY STYLES
========================================================= */

function addVehicleAvailabilityStyles() {

    if (document.getElementById("phynex-availability-styles")) {
        return;
    }

    const style = document.createElement("style");

    style.id = "phynex-availability-styles";

    style.textContent = `

        .vehicle-photo {
            position: relative;
        }

        .vehicle-status-badge {
            position: absolute;
            top: 12px;
            left: 12px;
            padding: 7px 12px;
            border-radius: 6px;
            font-size: 10px;
            font-weight: 900;
            letter-spacing: .5px;
            z-index: 2;
        }

        .vehicle-status-badge.available {
            background: #dcfce7;
            color: #166534;
        }

        .vehicle-status-badge.booked {
            background: #fee2e2;
            color: #b91c1c;
        }

        .vehicle-availability {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px;
            margin: 15px 0;
            border-radius: 9px;
        }

        .vehicle-availability.available {
            background: #f0fdf4;
            color: #166534;
            border: 1px solid #bbf7d0;
        }

        .vehicle-availability.booked {
            background: #fff1f2;
            color: #be123c;
            border: 1px solid #fecdd3;
        }

        .vehicle-availability > i {
            font-size: 20px;
        }

        .vehicle-availability div {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .vehicle-availability strong {
            font-size: 12px;
            font-weight: 800;
        }

        .vehicle-availability span {
            font-size: 11px;
        }

    `;

    document.head.appendChild(style);

}

/* =========================================================
   22. INITIALIZE PHYNEX APPLICATION
========================================================= */

document.addEventListener("DOMContentLoaded", async () => {

    document.querySelectorAll("[data-year]").forEach(element => {
        element.textContent = new Date().getFullYear();
    });

    addVehicleDetailsStyles();
    addVehicleAvailabilityStyles();

    await initForms();

    loadVehicles();
    loadVehicleDetails();
    loadOwnerVehicles();
    loadBookings();

    loadAdminVehicles();
    loadAdminStats();
    loadAdminUsers();
    loadAdminOwners();
    loadAdminReports();

    setupAdminUserSearch();
    setupAdminNavigation();
    setupBookingDates();

});