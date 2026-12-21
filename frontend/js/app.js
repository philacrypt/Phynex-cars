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
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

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
   4. VEHICLE CARDS
========================================================= */

function vehicleCard(v) {

    const image = v.image_path
        ? `<img src="../${safe(v.image_path)}"
             alt="${safe(v.make)} ${safe(v.model)}">`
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

                <div class="vehicle-meta">
                    ${safe(v.location)}
                    · ${safe(v.vehicle_type)}
                    <br>
                    ${v.service_type === "chauffeur"
                        ? "Chauffeur service"
                        : "Self-drive"}
                </div>

                <div class="vehicle-price">
                    ${money(v.daily_rate)}
                    <small>/ day</small>
                </div>

                <a class="action-btn"
                   href="car-details.html?id=${encodeURIComponent(v.id)}">
                    View vehicle
                </a>

            </div>

        </article>
    `;

}


/* =========================================================
   5. PUBLIC VEHICLE LIST
========================================================= */

async function loadVehicles() {

    const target = document.querySelector("[data-vehicle-list]");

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

        target.innerHTML = result.vehicles.length
            ? result.vehicles.map(vehicleCard).join("")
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
   6. VEHICLE DETAILS
========================================================= */

async function loadVehicleDetails() {

    const target = document.querySelector(
        "[data-vehicle-details]"
    );

    if (!target) return;

    const id = new URLSearchParams(location.search).get("id");

    if (!id) {

        target.innerHTML = `
            <div class="notice error">
                No vehicle was selected.
            </div>
        `;

        return;
    }

    try {

        const result = await api(
            `vehicles/details.php?id=${encodeURIComponent(id)}`
        );

        const v = result.vehicle;

        const image = v.image_path
            ? `<img src="../${safe(v.image_path)}"
                 alt="${safe(v.make)} ${safe(v.model)}"
                 style="width:100%;max-height:340px;object-fit:cover;border-radius:14px">`
            : `<div class="empty-state">No vehicle photo supplied.</div>`;

        target.innerHTML = `

            ${image}

            <h2 style="margin:20px 0 8px">
                ${safe(v.make)}
                ${safe(v.model)}
                ${safe(v.year)}
            </h2>

            <p>
                ${safe(v.description || "No additional description provided.")}
            </p>

            <p style="margin:12px 0;color:#647181">
                ${safe(v.location)}
                · ${safe(v.vehicle_type)}
                · ${v.service_type === "chauffeur"
                    ? "Chauffeur"
                    : "Self-drive"}
            </p>

            <h3 style="color:#078b3c;margin-bottom:18px">
                ${money(v.daily_rate)} / day
            </h3>

            <a class="action-btn"
               href="booking.html?vehicle_id=${encodeURIComponent(v.id)}">
                Continue to booking
            </a>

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
   7. AUTHENTICATION AND FORMS
========================================================= */

async function initForms() {

    // Get session and CSRF token.

    const session = await api(
        "auth/session.php"
    ).catch(() => null);

    if (session?.csrf) {
        PHYNEX_CSRF = session.csrf;
    }


    // REGISTRATION

    document.querySelectorAll(
        "[data-register-form]"
    ).forEach(form => {

        form.addEventListener("submit", async event => {

            event.preventDefault();

            const message = form.querySelector("[data-message]");

            const data = Object.fromEntries(
                new FormData(form)
            );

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
                    result.message,
                    "success"
                );

                location.href = "customer/dashboard.html";

            } catch (error) {

                showMessage(
                    message,
                    error.message,
                    "error"
                );

            }

        });

    });


    // LOGIN

    document.querySelectorAll(
        "[data-login-form]"
    ).forEach(form => {

        form.addEventListener("submit", async event => {

            event.preventDefault();

            const message = form.querySelector("[data-message]");

            const data = Object.fromEntries(
                new FormData(form)
            );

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
                    result.message,
                    "success"
                );

                const destinations = {
                    customer: "customer/dashboard.html",
                    owner: "owner/dashboard.html",
                    admin: "admin/dashboard.html"
                };

                location.href =
                    destinations[result.user.role] || "index.html";

            } catch (error) {

                showMessage(
                    message,
                    error.message,
                    "error"
                );

            }

        });

    });


    // BOOKING FORM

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


    // VEHICLE SUBMISSION FORM

    document.querySelectorAll(
        "[data-vehicle-form]"
    ).forEach(form => {

        form.addEventListener("submit", async event => {

            event.preventDefault();

            const message = form.querySelector("[data-message]");

            const data = Object.fromEntries(
                new FormData(form)
            );

            try {

                const result = await api(
                    "vehicles/create.php",
                    {
                        method: "POST",
                        body: JSON.stringify(data)
                    }
                );

                showMessage(
                    message,
                    result.message,
                    "success"
                );

                form.reset();

            } catch (error) {

                showMessage(
                    message,
                    error.message,
                    "error"
                );

            }

        });

    });


    // LOGOUT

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
   8. BOOKING MANAGEMENT / HISTORY
========================================================= */

async function loadBookings() {

    const target = document.querySelector("[data-bookings]");

    if (!target) return;

    target.innerHTML = `
        <div class="empty-state">
            Loading bookings...
        </div>
    `;

    try {

        const result = await api("bookings/list.php");

        const bookings = result.bookings || [];

        if (!bookings.length) {

            target.innerHTML = `
                <div class="empty-state">
                    No bookings have been recorded.
                </div>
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
                        </tr>
                    </thead>

                    <tbody>

                        ${bookings.map(b => `

                            <tr>

                                <td>#${safe(b.id)}</td>

                                <td>
                                    ${safe(b.make)}
                                    ${safe(b.model)}
                                </td>

                                <td>
                                    ${safe(b.customer_name || "—")}
                                </td>

                                <td>
                                    ${safe(b.pickup_date)}
                                    –
                                    ${safe(b.dropoff_date)}
                                </td>

                                <td>
                                    ${money(b.total_amount)}
                                </td>

                                <td>
                                    <span class="status ${safe(b.status)}">
                                        ${safe(b.status)}
                                    </span>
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
   9. ADMIN STATISTICS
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

            ["Pending Bookings", s.pending_bookings, "fa-hourglass-half"]

        ];

        target.innerHTML = cards.map(
            ([label, value, icon]) => `

                <div class="stat-card">

                    <div class="stat-icon">
                        <i class="fa-solid ${icon}"></i>
                    </div>

                    <h3>
                        ${Number(value).toLocaleString()}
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
   10. ADMIN VEHICLE MANAGEMENT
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


        // APPROVE / REJECT BUTTONS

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
   11. ADMIN USER MANAGEMENT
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


        // ACCOUNT STATUS BUTTONS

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
   12. ADMIN USER SEARCH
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
   13. ADMIN OWNER MANAGEMENT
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
   14. ADMIN REPORTS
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
   15. BOOKING DATE SETUP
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
   16. ADMIN SIDEBAR NAVIGATION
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
   17. INITIALIZE PHYNEX APPLICATION
========================================================= */

document.addEventListener("DOMContentLoaded", async () => {

    // Footer year

    document.querySelectorAll("[data-year]").forEach(element => {

        element.textContent = new Date().getFullYear();

    });


    // Authentication and forms

    await initForms();


    // Public and customer functionality

    loadVehicles();

    loadVehicleDetails();

    loadBookings();


    // Admin functionality

    loadAdminVehicles();

    loadAdminStats();

    loadAdminUsers();

    loadAdminOwners();

    loadAdminReports();


    // Admin search and navigation

    setupAdminUserSearch();

    setupAdminNavigation();


    // Booking date configuration

    setupBookingDates();

});