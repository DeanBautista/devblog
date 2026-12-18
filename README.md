# DevCore CMS

DevCore CMS is a full-stack blog and content management system. Readers can browse and search published articles; authenticated editors can write drafts, publish posts, organize them with tags, and view engagement metrics.

- **Live site:** https://devcore-cms-dean.vercel.app/
- **Admin login:** https://devcore-cms-dean.vercel.app/admin/login
- **Source code:** https://github.com/DeanBautista/devcore-cms

## Features

### Public site

- Home page with featured and recent articles, author information, and site metrics
- Article archive with title search, tag filtering, and pagination
- Article pages with Markdown-style content, code highlighting, tags, and author details
- View and like counters
- About page
- Responsive layout

### Admin CMS

- Login-protected dashboard with post and tag metrics
- Post list with search, status filters, pagination, and delete confirmation
- Create and edit drafts; publish and update articles
- Custom title, URL slug, excerpt, reading time, cover image, and tags
- Published posts require one or two tags; drafts can be saved without publishing
- Tag management with usage counts and a view of posts using each tag
- Cover image upload and cleanup through Cloudinary
- Protected post records with disabled edit/delete controls in the admin interface

### Editor formatting

The editor toolbar provides these formats:

| Format | Syntax |
|---|---|
| Heading | `# Heading` |
| Bold | `**text**` |
| Italic | `*text*` |
| Link | `[link text](https://example.com)` |
| Inline code | `` `code` `` |
| Code block | Fenced block with a language label, such as `js` |
| Image | `![Alt text](https://example.com/image.png)` on its own line |
| Bulleted list | `- List item` |
| Divider | `---` |

The preview parser also recognizes heading levels one through six, ordered lists, checklists, blockquotes, and fenced code blocks. Inline formatting supported by the preview is bold, italic, links, and inline code. Other Markdown extensions, such as tables, may display as plain text.

## Technology

| Area | Technology |
|---|---|
| Client | React 19, Vite, React Router, Zustand, Axios, Tailwind CSS 4 |
| API | Node.js, Express 5, JWT, bcrypt, Multer |
| Database | MySQL through `mysql2` |
| Images | Cloudinary |
| Code highlighting | highlight.js |
| Hosting | Vercel (client and API) |

## Repository layout

```text
.
├── client/
│   └── src/
│       ├── components/       # Shared UI, editor, and document renderer
│       ├── pages/admin/      # Dashboard, posts, tags, and post editor
│       ├── pages/public/     # Home, article archive, article detail, and About
│       ├── stores/           # Zustand auth and editor state
│       └── lib/              # API clients
└── server/
    ├── api/                  # Serverless entry point
    ├── config/               # MySQL connection pool
    ├── controllers/          # Route handlers and SQL queries
    ├── middleware/           # Auth and cover upload handling
    ├── routes/               # API route definitions
    └── utils/                # Cloudinary, transactions, and helpers
```

## Local development

### Requirements

- Node.js 26.x (the version specified by `server/package.json`)
- MySQL 8 or a compatible MySQL service (for example, TiDB Cloud)
- Cloudinary credentials for cover image uploads

### 1. Get the source

```bash
git clone https://github.com/DeanBautista/devblog.git
cd devblog
```

### 2. Prepare MySQL

Create an empty database and set `DB_NAME` to the same name:

```sql
CREATE DATABASE IF NOT EXISTS `devcore_blog`;
```

Then select that database and run the schema below. The tables are created in dependency order, so the foreign keys resolve without disabling any checks.

```sql
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `avatar_url` varchar(255) DEFAULT NULL,
  `bio` mediumtext,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email_UNIQUE` (`email`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE `tags` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `slug` varchar(50) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name_UNIQUE` (`name`),
  UNIQUE KEY `slug_UNIQUE` (`slug`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE `posts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `excerpt` mediumtext,
  `content` longtext NOT NULL,
  `cover_image` varchar(255) DEFAULT NULL,
  `status` enum('draft','published') NOT NULL DEFAULT 'draft',
  `views` int DEFAULT '0',
  `reading_time` int DEFAULT NULL,
  `published_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `likes` int DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug_UNIQUE` (`slug`),
  KEY `posts_idx` (`user_id`),
  CONSTRAINT `posts_user_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
) DEFAULT CHARSET=utf8mb4;

CREATE TABLE `post_tags` (
  `post_id` int NOT NULL,
  `tag_id` int NOT NULL,
  PRIMARY KEY (`post_id`,`tag_id`),
  KEY `tag_id_idx` (`tag_id`),
  CONSTRAINT `post_tags_post_fk` FOREIGN KEY (`post_id`) REFERENCES `posts` (`id`),
  CONSTRAINT `post_tags_tag_fk` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`id`)
) DEFAULT CHARSET=utf8mb4;
```

The tables are:

- `users` for login credentials and author profiles
- `posts` for article content, publication state, cover image, and counters
- `tags` for tag names and slugs
- `post_tags` for the many-to-many relationship between posts and tags

#### Create the first admin user

The app has no public registration endpoint, so the first editor account is created directly in the database. Passwords are stored as bcrypt hashes.

Generate a hash from the `server` directory (after `npm ci` in step 3):

```bash
cd server
node -e "require('bcrypt').hash(process.argv[1], 10).then(console.log)" "choose-a-strong-password"
```

Then insert the user with the hash that was printed:

```sql
INSERT INTO `users` (`name`, `email`, `password`, `bio`)
VALUES ('Your Name', 'you@example.com', '<paste-the-bcrypt-hash-here>', 'Short bio');
```

Use your own email and a strong password, and never commit real credentials or a seed file that contains them.

### 3. Configure and start the API

Create `server/.env` with your local settings. The file is ignored by Git; do not commit secrets.

```env
PORT=3000

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=devcore_blog
DB_SSL=false

JWT_ACCESS_SECRET=replace_with_a_long_random_secret
JWT_REFRESH_SECRET=replace_with_another_long_random_secret
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d

CORS_ALLOWED_ORIGINS=http://localhost:5173

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Generate each JWT secret with a random value, and use a different one for each:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`DB_SSL` defaults to off. For managed MySQL, enable it with `DB_SSL=true`; an optional CA can be supplied with `DB_SSL_CA` or `DB_SSL_CA_PATH`. For example, TiDB Cloud Starter uses port `4000` and requires TLS. `CORS_ALLOWED_ORIGINS` is a comma-separated list and is optional when using the defaults in `server/server.js`. Cloudinary settings are needed for cover uploads.

Start the API from the `server` directory:

```bash
cd server
npm ci
npm run dev
```

The API listens on port `3000` by default.

### 4. Configure and start the client

Create `client/.env.local`:

```env
VITE_API_URL=http://localhost:3000
```

Start the client in a second terminal:

```bash
cd client
npm ci
npm run dev
```

Vite serves the client at `http://localhost:5173` by default. `VITE_API_URL` sets the API base URL. Set it explicitly for production builds so the client points at your own deployed API.

Open `http://localhost:5173`. Sign in at `/admin/login` with the account you created in step 2.

## Environment variables

### API (`server/.env`)

| Variable | Required | Purpose |
|---|---:|---|
| `PORT` | No | API port; defaults to `3000` |
| `DB_HOST` | Yes | MySQL hostname |
| `DB_PORT` | No | MySQL port; defaults to `3306` |
| `DB_USER` | Yes | MySQL username |
| `DB_PASSWORD` | Yes | MySQL password |
| `DB_NAME` | Yes | Database name |
| `DB_SSL` | No | Enable TLS for the MySQL connection |
| `DB_SSL_CA` / `DB_SSL_CA_PATH` | No | CA certificate value or file path for TLS |
| `DB_SSL_REJECT_UNAUTHORIZED` | No | Override certificate verification behavior |
| `JWT_ACCESS_SECRET` | Yes | Signs access tokens |
| `JWT_REFRESH_SECRET` | Yes | Signs refresh tokens |
| `JWT_ACCESS_EXPIRATION` | No | Access token lifetime; defaults to `15m` |
| `JWT_REFRESH_EXPIRATION` | No | Refresh token lifetime; defaults to `7d` |
| `CORS_ALLOWED_ORIGINS` | No | Comma-separated allowed browser origins |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For uploads | Cloudinary API secret |

`NODE_ENV=production` enables secure, cross-site refresh-cookie settings.

### Client (`client/.env.local`)

| Variable | Required | Purpose |
|---|---:|---|
| `VITE_API_URL` | Recommended | API base URL; set it explicitly for production builds |

## API overview

All endpoints are mounted under `/api`. Admin endpoints require an access token in the `Authorization: Bearer <token>` header unless noted. Login and refresh flows use an HttpOnly refresh-token cookie.

### Authentication

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `POST` | `/api/auth/login` | Sign in and issue tokens | Public |
| `POST` | `/api/auth/refresh` | Refresh the access token | Refresh cookie |
| `POST` | `/api/auth/init` | Restore a session on app startup | Refresh cookie |
| `POST` | `/api/auth/logout` | Clear the refresh cookie | Refresh cookie |

### Public content

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/public/warmup` | Warm up public routes |
| `GET` | `/api/public/home` | Home page content and metrics |
| `GET` | `/api/public/tags` | Tags used by published articles |
| `GET` | `/api/public/articles` | Search and page through published articles; supports `q`, `tag`, `page`, and `limit` |
| `GET` | `/api/public/articles/:slug` | Read a published article |
| `POST` | `/api/public/articles/:slug/view` | Increment an article's view counter |
| `POST` | `/api/public/articles/:slug/like` | Like or unlike an article with `{ "action": "like" }` or `{ "action": "unlike" }` |

### Admin content

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/dashboard` | Dashboard metrics and top posts/tags |
| `GET` | `/api/posts` | Search, filter, and page through posts |
| `GET` | `/api/posts/:id` | Load an editable post by ID |
| `GET` | `/api/posts/slug/:slug` | Load an editable post by slug |
| `POST` | `/api/posts/submitpost` | Create a post or draft |
| `PUT` | `/api/posts/:id` | Update a post |
| `DELETE` | `/api/posts/:id` | Delete a post |
| `POST` | `/api/posts/cover-image` | Upload a cover image; maximum 5 MB, JPG/PNG/WEBP/GIF/AVIF |
| `POST` | `/api/posts/cover-image/delete` | Clean up an uploaded cover image |
| `GET` | `/api/tags` | Search and page through tags |
| `GET` | `/api/tags/:id/posts` | List posts using a tag |
| `POST` | `/api/tags` | Create a tag |
| `PUT` | `/api/tags/:id` | Rename a tag or change its slug |
| `DELETE` | `/api/tags/:id` | Delete a tag |

## Deployment

The project is deployed on Vercel. Both `client/` and `server/` contain Vercel configuration: the client config rewrites routes to the SPA entry point, and the server config routes requests through `server/api/index.js`. The API can also run as a regular Node process with `npm start`.

To deploy your own copy:

1. Deploy `server/` as its own Vercel project, and set the MySQL, JWT, and Cloudinary variables in its environment settings.
2. Set `CORS_ALLOWED_ORIGINS` to the client's public URL.
3. Deploy `client/` as a second Vercel project, with `VITE_API_URL` set to the API's public URL at build time.
4. Use HTTPS in production so the refresh cookie can use secure cross-site settings.

## Development commands

Run these from the relevant package directory:

| Directory | Command | Purpose |
|---|---|---|
| `client/` | `npm run dev` | Start Vite development server |
| `client/` | `npm run build` | Build the production client |
| `client/` | `npm run preview` | Preview a production build locally |
| `client/` | `npm run lint` | Run ESLint |
| `server/` | `npm run dev` | Start API with Nodemon |
| `server/` | `npm start` | Start API with Node |

There is no automated test script in either package at present.

## Known gaps

- There is no public registration, password reset, or account administration flow.
- Refresh tokens are not tracked on the server, so logging out clears the cookie but does not revoke the token.
- Comments and RSS are not implemented.
- Automated tests are not currently configured.

## Author and license

**Dean Bautista** · [GitHub](https://github.com/DeanBautista)

Released under the ISC license, as declared in `server/package.json`.
