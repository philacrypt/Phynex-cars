/* =========================================================
   PHYNEX CARS
   COMPLETE SHARED FRONTEND JAVASCRIPT
   CUSTOMER | OWNER | ADMIN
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
        String(value).replace(" ", "T")
    );

    if (Number.isNaN(date.getTime())) {
        return safe(value);
    }

    return date.toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

}

/* =========================================================
   4. VEHICLE IMAGE URL
========================================================= */

function vehicleImageUrl(imagePath) {

    if (!imagePath) return "";

    const path = String(imagePath)
        .replace(/^\/+/, "")
        .replace(/^backend\//, "");

    return `/phynex/backend/${path
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`;

}

/* =========================================================
   5. PROFESSIONAL VEHICLE CARDS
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

    return `
        <article class="vehicle-card">

            <div class="vehicle-photo">
                ${image}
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
   6. PUBLIC VEHICLE LIST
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
   7. COMPACT PROFESSIONAL VEHICLE DETAILS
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
                No vehicle was selected.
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
                ? "Chauffeur"
                : "Self-drive";

        target.innerHTML = `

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
                            ${service}
                        </span>

                    </div>

                    <div class="vehicle-detail-bottom">

                        <div class="vehicle-detail-price">
                            <strong>${money(v.daily_rate)}</strong>
                            <small> / day</small>
                        </div>

                        <a
                            class="action-btn"
                            href="booking.html?vehicle_id=${encodeURIComponent(v.id)}"
                        >
                            Continue to booking
                            <i class="fas fa-arrow-right"></i>
                        </a>

                    </div>

                </div>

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
   8. AUTHENTICATION AND FORMS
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

            const data = Object.fromEntries(
                new FormData(form)
            );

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
   9. OWNER VEHICLE MANAGEMENT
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
   10. BOOKING MANAGEMENT / HISTORY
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
                        alert(error.message || "Could not update booking.");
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
   11. ADMIN STATISTICS
========================================================= */

async function loadAdminStats() {

    const target = document.querySelector(
        "[data-admin-stats]"
    );

    if (!target) return;

    try {

        const result = await api("admin/stats.php");

        const s = result.stats;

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
   12. ADMIN VEHICLE MANAGEMENT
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
   13. ADMIN USER MANAGEMENT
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
   14. ADMIN USER SEARCH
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
   15. ADMIN OWNER MANAGEMENT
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
   16. ADMIN REPORTS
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
   17. BOOKING DATE SETUP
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

            dropoff.min = pickup.value;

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
   18. ADMIN SIDEBAR NAVIGATION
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
   19. INITIALIZE PHYNEX APPLICATION
========================================================= */

document.addEventListener("DOMContentLoaded", async () => {

    document.querySelectorAll("[data-year]").forEach(element => {
        element.textContent = new Date().getFullYear();
    });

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