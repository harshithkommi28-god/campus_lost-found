https://campus-lost-found-29mr.onrender.com/

# CampusFind — Campus Lost and Found Portal

A full-stack student project built with HTML5, CSS3, JavaScript, Node.js, Express, MongoDB and Mongoose.

## Features
- Responsive home page with recent item reports and search/filter controls
- Registration, login, JWT authentication and logout
- Lost/found reports with optional image upload
- Search by keyword, category, location and listing type
- Claim submission, owner/admin review, approve/reject and claim tracking
- Student dashboard for listings and claims
- Admin dashboard with counts, item management and status updates
- Duplicate/similar report alert when a new item is submitted
- 10 sample listings via seed script
- Protected routes, password hashing, validation, Helmet and API rate limiting

## Requirements
- Node.js 18+
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## Setup (Windows PowerShell)
1. Extract the project ZIP and open the folder in VS Code.
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Create `.env` from `.env.example` and set a strong `JWT_SECRET` and your MongoDB URI.
   ```powershell
   Copy-Item .env.example .env
   ```
4. Make sure MongoDB is running.
5. Insert the admin, demo student and 10 sample item records:
   ```powershell
   npm run seed
   ```
6. Start the application:
   ```powershell
   npm run dev
   ```
7. Open **http://localhost:3000**.

## Demo accounts
After running `npm run seed`:
- Admin: `admin@campus.edu` / `Admin@12345`
- Student: `student@campus.edu` / `Student@123`

Change the admin password and JWT secret before deployment. Do not commit `.env`.

## API reference
Base URL: `http://localhost:3000/api`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Health check |
| POST | `/auth/register` | Public | Register student |
| POST | `/auth/login` | Public | Login |
| GET | `/auth/me` | Auth | Current user |
| GET | `/items` | Public | List/search/filter items |
| GET | `/items/:id` | Public | Get item |
| POST | `/items` | Auth | Create report (multipart form-data) |
| GET | `/items/mine` | Auth | Current user's listings |
| PUT | `/items/:id` | Owner/Admin | Update listing |
| DELETE | `/items/:id` | Owner/Admin | Delete listing |
| POST | `/claims` | Auth | Submit claim |
| GET | `/claims/mine` | Auth | My claims |
| GET | `/claims/received` | Auth | Claims on my items |
| PATCH | `/claims/:id/review` | Owner/Admin | Approve/reject claim |
| GET | `/admin/stats` | Admin | Dashboard statistics |
| GET | `/admin/items` | Admin | All listings |
| GET | `/admin/claims` | Admin | All claims |
| PATCH | `/admin/items/:id/status` | Admin | Update item status |
| DELETE | `/admin/items/:id` | Admin | Delete item |

### Search examples
- `/api/items?search=wallet`
- `/api/items?category=Electronics`
- `/api/items?location=Library`
- `/api/items?type=found&status=open`
- `/api/items?sort=oldest`

For protected APIs add header:
`Authorization: Bearer YOUR_JWT_TOKEN`

For `POST /api/items`, use Postman **Body → form-data** with keys `name`, `category`, `description`, `location`, `date`, `type`, and optional file key `image`.

## Postman test checklist (at least 8)
1. `POST /auth/register` with valid details → **201**
2. `POST /auth/login` with correct details → **200**, copy token
3. `GET /items` → **200**, item array (10 seed records)
4. `GET /items?type=found&category=Electronics` → **200**, filtered array
5. `GET /items/:id` using a real ID → **200**
6. `POST /items` without token → **401**
7. `POST /items` with token and valid form-data → **201**
8. `POST /items` with missing required fields → **400**
9. `POST /claims` with valid token and item ID owned by another user → **201**
10. `PUT /items/:id` with owner token → **200**
11. `PATCH /claims/:id/review` with owner/admin token and `{"status":"approved"}` → **200**
12. `GET /admin/stats` with student token → **403**, with admin token → **200**

Use separate student accounts for testing a claim against another student's item. Record actual Postman screenshots and responses in your report.

## Suggested GitHub workflow
```bash
git init
git add .
git commit -m "Initial CampusFind project"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/campus-lost-and-found.git
git push -u origin main
```

## Deployment notes
Deploy the Node app on an instructor-approved host and use MongoDB Atlas for persistent storage. Configure `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` as environment variables in the host dashboard. Ensure the host provides persistent storage for `/uploads`; otherwise use cloud object storage for images. Run the seed script once against the production database only if your instructor permits demo records. Use HTTPS and a unique strong admin password.

## Important project notes
- This is a functional educational starter, not a production-verified campus identity system.
- The current app stores JWT in localStorage for simple coursework demonstration; production apps should consider secure, httpOnly cookies and CSRF protections.
- The UI does not include email notifications. The extra feature implemented here is duplicate/similar-item alerts.
- Adapt names, colors, screenshots, deployment provider and report layout to your actual Sai University submission requirements.
- Understand the code, run every test yourself, and disclose AI assistance according to your university's rules.
=======
# campus_lost-found

