# Jyotish Darshan

A Vedic astrology website with consultations, courses, a blog, a student area and an admin panel where everything on the site can be edited.

Built with Next.js 16 (App Router), TypeScript, MongoDB, Cloudinary, Tailwind CSS, shadcn/ui and Auth.js.

## Run it on your computer

You need Node.js 20.9 or newer and a MongoDB database (a local one, or a free MongoDB Atlas cluster).

1. Install the packages: `npm install`
2. Copy `.env.example` to `.env.local` and fill it in (see the next section).
3. Add the admin account and sample content: `npm run seed`
4. Start the site: `npm run dev`
5. Open http://localhost:3000. Admins log in at http://localhost:3000/jyotish-super-admin and land in the panel at `/jyotish-admin`. Students log in at `/login`.

The seed script only fills what is empty. Running it again never overwrites your content.

## Environment variables

| Name | Needed | What it is |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Connection string, including the database name |
| `NEXTAUTH_SECRET` | Yes | Long random text that protects logins. Create one with `npx auth secret` |
| `NEXTAUTH_URL` | Yes | Public address of the site, without a slash at the end |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | For uploads | From the Cloudinary dashboard, under API Keys |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Yes, when live | Sends the sign-up, forgot-password and consultation booking codes. Without them the live site cannot take bookings. For Gmail use `smtp.gmail.com`, `465`, your address and an [App Password](https://myaccount.google.com/apppasswords). Without them, `npm run dev` prints the codes in the terminal, and the live site cannot send codes |
| `MAIL_FROM` | No | Sender address, if different from `SMTP_USER` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | For seeding | The first admin account. Used only by `npm run seed` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Optional | The keys can also be entered in the admin panel, under Settings, Payments |

Restart the server after changing any of these.

## Before you go live

The sample content is there to show the layout. Replace it in the admin panel:

- **Settings, Contact and social**: address, map link, Facebook link, and any change to the phone, email or WhatsApp number. The floating WhatsApp button appears once a number is set.
- **Pages, About**: the photo, story and facts.
- **Testimonials**: the sample ones are labelled as samples. Delete them and add real ones, with permission.
- **Pages, Policies**: privacy, terms and refund texts are starting drafts. Have them checked by a professional.
- **Courses and Services**: prices, descriptions and lessons.
- **Books**: add your books with a cover, price and shop link. Without a link, visitors order on WhatsApp.
- Change the admin password under **Account**.

## Cloudinary

1. Create an account and copy the three keys into the environment variables.
2. In Cloudinary, open Settings, Security and allow delivery of PDF and ZIP files. New accounts block PDFs by default.

No upload preset is needed. Each upload is signed by the server and can only go into the `jyotish-darshan` folder. Limits: images 8 MB, PDFs 20 MB, videos 100 MB (your Cloudinary plan may set a lower video limit). Images above 500 KB are converted in the browser before the upload, so every saved image is below 500 KB. Videos and PDFs of lessons are stored as private files and opened through signed links. For long recordings, an unlisted YouTube or Vimeo link is usually cheaper.

## Payments

By default, Enroll Now asks the visitor to send their details or message on WhatsApp. You then enroll them under **Students**.

To take payment by QR code or UPI, with no gateway fees:

1. In the admin panel, open **Settings, Payments** and choose **Pay by QR code or UPI**. Upload your QR code, add your UPI ID, or both.
2. A logged-in student pays, then sends a screenshot of the payment from the enroll page. The UTR (transaction ID) is optional. Without Cloudinary no screenshot can be sent, so the UTR is required instead. Screenshots are private Cloudinary files that only admins can open under Payments. Never approve from a screenshot alone, because it can be edited.
3. Open **Payments** in the admin menu and look for that payment in your bank account. Approve opens the course. Reject shows the student your reason and lets them send it again.

A UTR can only be used once. A payment sent without one has no such check, so compare its screenshot with earlier payments. Courses priced in another currency than INR keep the WhatsApp page. The student gets an email about the decision when SMTP is set up.

To take payment online with Razorpay:

1. In the admin panel, open **Settings, Payments**, choose Razorpay for courses, books or both, and press **Add keys**. The keys are checked with Razorpay and stored encrypted with `NEXTAUTH_SECRET`; if that changes, enter them again. They are not part of backups. The three `RAZORPAY_` variables still work and are used when no keys are saved in the panel. Use test keys first.
2. In the Razorpay dashboard, add a webhook for `https://your-domain/api/razorpay/webhook` with the events `payment.captured` and `order.paid`. Enter its secret with the keys.
3. Turn on automatic capture in Razorpay.
4. Press **Save** in **Settings, Payments**.

Books have their own choice there: WhatsApp, QR code or UPI, or Razorpay. With the last two, a buyer orders without an account and gives a delivery address. Orders arrive under **Book orders**: check a UPI payment first, then mark the book as sent. A book with a shop link always opens that shop, and a book without a price is always sold on WhatsApp.

To let students pay month by month, open the course in the admin panel, turn on **Monthly payment**, set the number of months and the price of one month, then choose a month for each chapter. Students can still pay the full price once. A student sees only the months paid for, whichever way payment is taken. For cash or WhatsApp payments, open more months under **Students**.

Students are enrolled when the payment signature is verified. The webhook covers buyers who close the tab too early.

## Backup and restore

Under **Account** in the admin panel, **Back up now** saves all content, settings, students, bookings, enquiries and payments. The history below it lists every backup and restore.

- Backups are stored in the same database, so download a copy now and then in case the database itself is lost. The file holds student details and password hashes: keep it private.
- A restore replaces the present data and asks for the admin password. The present data is backed up first, so a restore can be undone.
- Admin accounts are not in the file and never change in a restore. Cloudinary files are not in it either: an image deleted since the backup does not come back.
- The files of the latest 20 backups are kept. Uploaded files can be up to 4 MB.
- On Atlas a restore that fails changes nothing. A plain local MongoDB has no transactions, so there it can stop partway. Restore the entry "Saved before a restore" to go back.

## Deploy to Vercel with MongoDB Atlas

1. **Atlas**: create a cluster and a database user, then copy the connection string and add `/jyotish-darshan` before the `?`. Under Network Access, allow access from anywhere (`0.0.0.0/0`), because Vercel has no fixed addresses. Use a strong database password.
2. **Seed**: put the Atlas string and your admin details in `.env.local` and run `npm run seed` once from your computer.
3. **Vercel**: import the Git repository and add the environment variables. Set `NEXTAUTH_URL` to your real domain. `ADMIN_PASSWORD` is not needed there.
4. Deploy. The build reads the database to prepare the public pages, so Atlas must be reachable.
5. Submit `https://your-domain/sitemap.xml` in Google Search Console.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run seed` | Admin account and sample content |
| `npm run typecheck`, `npm run lint` | Code checks |

## Where things are

| Folder | Contents |
| --- | --- |
| `app/(public)` | Public pages |
| `app/(auth)`, `app/(student)` | Login, lessons, account |
| `app/jyotish-super-admin` | Admin login |
| `app/jyotish-admin` | Admin panel |
| `app/api` | Login, Razorpay webhook, CSV export, backup files |
| `actions` | Server actions, the only code that changes data |
| `components/sections` | Homepage sections, header, footer |
| `components/admin`, `components/forms`, `components/ui` | Admin tools, forms, basic controls |
| `lib` | Database, login, caching, theme, SEO. Zod schemas are in `lib/validations` |
| `models` | Mongoose models |

How editing works: public pages are cached. Every admin action checks the role, validates with Zod, saves, then calls `refreshSite()` in `lib/refresh.ts`, so the change shows on the next page load. Content changed directly in the database can take up to an hour to appear.

Security: student and admin logins are separate, and each accepts only its own accounts. `proxy.ts` shows a 404 for `/jyotish-admin` to anyone not logged in as an admin, and each admin page and action checks the role again against the database. Sign-up, password resets and consultation bookings need a 6-digit email code that works once, for 10 minutes and 5 tries. Login, registration, codes and public forms are rate limited. Rich text is cleaned on the server before it is stored.
