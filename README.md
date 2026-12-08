from pathlib import Path

readme = r"""# Car Catalog – Used Car Selling Platform

A full-stack used-car catalog and sales-recording application. Buyers can browse available cars, save listings, view vehicle details, and submit purchase requests. Administrators can manage inventory, update listings, review sold cars, and restore cars to the showroom.

> **Payment note:** This application records a purchase and marks the car as sold. It does not process online card payments.

## Features

### Buyer
- Register and sign in through the shared authentication interface.
- Browse available cars in the showroom.
- Search and filter listings by car details, brand, fuel type, and transmission.
- Sort listings and filter by price.
- Save cars for later.
- View car details, descriptions, and service records.
- Submit a purchase request with contact and address details.
- View purchase confirmation details.
- View and update profile information, including a profile picture.

### Administrator
- Sign in through the same login page as buyers.
- Access the protected administration area based on the account role.
- View and search the car inventory.
- Add new car listings and edit existing listings.
- Upload, replace, or remove car images.
- View sold cars and restore eligible listings to the showroom.
- View and update the administrator's own profile.

### Image uploads
- Supported formats: JPG, JPEG, PNG, and WebP.
- Maximum file size: 5 MB.
- The frontend checks file type and size before submitting.
- The backend should perform its own validation; frontend checks are not a security boundary.
- Uploaded files are served by the Django media configuration.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19 |
| Build tool / development server | Vite 6 |
| Routing | React Router 7 |
| Backend | Django |
| API | Django REST Framework |
| Authentication | JWT (Simple JWT) |
| Database | PostgreSQL |
| Image processing | Pillow |

The frontend package manifest is in `frontend/package.json`. The backend stack reflects the project configuration discussed for this repository; confirm exact installed versions from the backend dependency file.

## Project structure

The repository is organized as a frontend and a Django backend. The frontend directory contains:

```text
frontend/
├── src/
│   ├── components/
│   │   ├── CarCard.jsx
│   │   ├── Guard.jsx
│   │   └── Layout.jsx
│   ├── pages/
│   │   ├── Admin.jsx
│   │   ├── AuthPages.jsx
│   │   ├── CarDetail.jsx
│   │   ├── Profile.jsx
│   │   ├── Purchase.jsx
│   │   └── Showroom.jsx
│   ├── api.js
│   ├── App.jsx
│   ├── auth.jsx
│   ├── main.jsx
│   ├── saved.js
│   └── styles.css
├── index.html
├── package.json
└── vite.config.js
```

The Django backend contains the API and database models for users/profiles, cars, and orders. Its exact directory names and files may differ by checkout.

## Requirements

Install the following before running the project:

- Python compatible with the Django version used by the backend.
- Node.js and npm.
- PostgreSQL.
- Git.

Use the Python version supported by the backend dependencies. Do not assume that the newest Python release is compatible with every installed Django or database-driver version.

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/annnkit/Car-Web.git
cd Car-Web
```

### 2. Set up the Django backend

Open a terminal in the directory containing the backend's `manage.py` file.

Create and activate a virtual environment:

**Windows (Command Prompt):**

```bat
python -m venv venv
venv\Scripts\activate
```

Install the backend dependencies using the dependency file provided by the backend:

```bash
python -m pip install -r requirements.txt
```

If the dependency file is stored elsewhere, provide its relative path, for example:

```bash
python -m pip install -r backend/requirements.txt
```

Configure the backend's environment variables and Django settings for PostgreSQL. At minimum, configure the database name, database user, password, host, and port. Keep credentials in environment variables or a local, untracked `.env` file; do not commit secrets.

Apply migrations:

```bash
python manage.py makemigrations
python manage.py migrate
```

Create an administrator account if required:

```bash
python manage.py createsuperuser
```

Start the backend development server:

```bash
python manage.py runserver
```

The frontend's Vite proxy is configured to send `/api` and `/media` requests to:

```text
http://127.0.0.1:8000
```

If your backend runs on a different host or port, update `frontend/vite.config.js` accordingly.

### 3. Set up the React frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite is configured to use port `5173`. Open:

```text
http://localhost:5173
```

### 4. Build the frontend for production

From the `frontend/` directory:

```bash
npm run build
```

The production build is generated in `frontend/dist/`.

To preview the production build locally:

```bash
npm run preview
```

## API integration

The frontend calls the Django API using the following routes:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/users/register/` | Register a buyer account |
| POST | `/api/users/login/` | Sign in and obtain JWT tokens |
| POST | `/api/users/token/refresh/` | Refresh an access token |
| GET, PATCH | `/api/users/profile/` | Retrieve or update the signed-in user's profile |
| GET | `/api/cars/` | Retrieve showroom car listings |
| GET | `/api/cars/admin/cars/` | Retrieve administrator inventory |
| POST | `/api/cars/admin/cars/` | Create a car listing |
| GET, PATCH | `/api/cars/admin/cars/{id}/` | Retrieve or update a car listing |
| POST | `/api/orders/buy/` | Record a purchase |

The frontend also includes an administrator sold-cars/restore workflow. Confirm the corresponding backend route and HTTP method in the Django URL configuration before integrating or changing that endpoint.

## Authentication and authorization

- Buyers and administrators use the same login page.
- The login response is expected to include access and refresh JWT tokens, a username, and a role.
- The frontend stores the session in browser `localStorage`.
- Authenticated API requests send the access token as a Bearer token.
- If an API request returns `401`, the frontend attempts to refresh the access token.
- Route guards hide protected buyer and administrator pages from unauthenticated users.
- Administrator-only operations must also be enforced by backend permissions. Frontend route guards alone do not provide security.

## Purchase workflow

1. A signed-in buyer opens an available car.
2. The buyer submits the purchase form with their contact information and address.
3. The backend records the order and marks the car as sold.
4. The frontend displays a purchase confirmation.
5. Sold cars are removed from the available showroom; an administrator can restore a sold listing through the admin workflow.

No payment gateway or card charge is performed by this workflow.

## Image and media configuration

The Django backend should define media settings, for example:

```python
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
```

During local development, configure the project's root URL configuration to serve media files. The backend should validate uploaded images, enforce the size and format restrictions, and use safe generated filenames.

For production, serve media through an appropriate web server or object storage service rather than relying on Django's development media serving.

## Useful development commands

### Backend

```bash
python manage.py check
python manage.py showmigrations
python manage.py migrate
python manage.py runserver
```

### Frontend

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Security and repository hygiene

- Do not commit `.env` files, database passwords, API keys, JWT secrets, or other credentials.
- Do not commit Python virtual environments, `node_modules/`, or generated build output unless the project specifically requires it.
- Keep backend authorization checks in place for every administrator-only endpoint.
- Validate uploaded files on the backend even if the browser already checks them.
- Use HTTPS and secure production settings when deploying.
- Review uploaded media and database contents before publishing a production deployment.

## Current configuration notes

- The frontend development server runs on port `5173`.
- The Vite development proxy forwards `/api` and `/media` to `http://127.0.0.1:8000`.
- The frontend formats prices as USD and mileage as miles. If the intended deployment uses another currency or distance unit, update the formatting helpers in `frontend/src/api.js`.
- The backend environment variable names, exact dependency versions, database settings, and deployment configuration should be documented from the actual backend files before production release.

## License

Add the license and ownership information applicable to this project before distributing it.
"""
path = Path("/mnt/data/README.md")
path.write_text(readme, encoding="utf-8")
print(f"Created {path} ({path.stat().st_size} bytes)")
