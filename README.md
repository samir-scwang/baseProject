<<<<<<< HEAD
# baseProject
这个是我的一个软件基础模板
=======
# BaseProj Full-Stack Application

BaseProj is a simple student-management demo built with Spring Boot 3, MyBatis-Plus, Redis, JWT authentication, and a React 19 front-end.  
This document explains how to get the project running locally, outlines the authentication flow, and highlights developer toggles that were introduced.

## Prerequisites

- **Java** 21+
- **Node.js** 18+ and npm
- **MySQL** 8.x (or compatible) with a database named `stu_manage`
- **Redis** 6.x+

> Default connection strings are defined in `baseProj/src/main/resources/application.yml`.  
> Update credentials/hosts as needed before starting.

## Backend Setup

1. (Optional) Execute the seed script to create the schema and the default admin account:

   ```sql
   SOURCE my-react-app/sql/stu_manage.sql;
   ```

2. Update `application.yml` if your MySQL/Redis credentials differ.

3. Configure JWT/auth settings (same file):

   ```yaml
   jwt:
     secret: "baseproj-secret-key-1234567890-baseproj-secret"   # >=32 chars; change in production
     exp-minutes: 120

   auth:
     debug-return-code: true    # return OTP in API responses (dev only)
     code-cooldown-seconds: 60  # rate-limit window for /user/code
   ```

4. Start the API:

   ```bash
   cd baseProj
   mvn spring-boot:run
   ```

## Frontend Setup

```bash
cd my-react-app
npm install
npm run dev
```

Vite runs on <http://localhost:5173>. Axios is pre-configured to talk to the backend at `http://localhost:8080` with automatic `Authorization: Bearer <token>` headers and a 401 redirect to `/login`.

## Authentication Flow

1. **Send verification code** — `POST /user/code` (rate limited, reuses Redis).
2. **Register** — `POST /user/register`.
3. **Login** — `POST /user/login` returns a JWT; the token is cached in Redis and stored in `sessionStorage`.
4. **Protected routes** — Interceptors `RefreshTokenInterceptor` (refresh expiry) and `LoginInterceptor` (401 if missing) are active. All clients must use `Authorization: Bearer <token>`.
5. **Profile** — `GET/PUT /user/profile` fetches/updates account data. Password changes require the OTP plus the old password (`PUT /user/password`).

See `api.http` for a REST Client smoke collection covering the primary endpoints.

## Tests

`PasswordUtilTest` and `UserServiceImplTest` provide quick assurance around hashing and password validation. Run with:

```bash
cd baseProj
mvn test
```

## Notes & Next Steps

- Update `jwt.secret` and Redis/MySQL credentials before deploying.
- Disable `auth.debug-return-code` in production to avoid returning OTP values.
- Consider adding `/user/logout` (invalidate token hash) and login attempt throttling to further harden auth.

Happy hacking!
>>>>>>> d70db90 (main)
