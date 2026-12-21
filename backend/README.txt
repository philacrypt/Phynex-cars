PHYNEX CARS - XAMPP INSTALLATION
================================

1. Extract the PHYNEX_CARS_COMPLETE folder into:
   C:\xampp\htdocs\phynex

2. In XAMPP Control Panel, start Apache and MySQL.

3. Open phpMyAdmin:
   http://localhost/phpmyadmin

4. Import backend/database.sql.

5. Check backend/config/database.php:
   Default XAMPP settings are host=localhost, database=phynex_cars,
   username=root, password empty. Change if your MySQL settings differ.

6. Open:
   http://localhost/phynex/frontend/index.html

IMPORTANT:
- Frontend pages call the PHP API at /phynex/backend/api.
- Do not open the HTML files by double-clicking them. Use localhost.
- The supplied frontend/js/app.js is the shared JavaScript file. Keep your existing frontend/style.css; pages.css is supplied separately.
- Keep the existing homepage design if desired, but update its old
  absolute links (/cars, /login, etc.) to the actual frontend filenames.
- No demo vehicles, drivers, customers, bookings or fabricated metrics
  are inserted into the database.
- Registration creates customer accounts. Owner/admin accounts should
  be assigned by an administrator directly in the database until an
  administrator-management workflow is added.
- This is a development foundation. Before public deployment, configure
  HTTPS, secure cookie settings, email verification, rate limiting,
  audit logs, backups and a payment provider. No card or M-Pesa payment
  is collected by this starter.
