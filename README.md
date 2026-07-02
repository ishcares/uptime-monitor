# 📡 Uptime Monitor

A lightweight, full-stack uptime monitoring application that periodically pings registered URLs, stores health check results, and displays live status on a dashboard.

---

## 🏗️ Architecture

```
┌─────────────┐        polls every 15s        ┌──────────────────────────┐
│   Frontend  │ ─────────────────────────────▶ │   Backend (Express/TS)   │
│  React/Vite │ ◀───────────────────────────── │   REST API on :3001      │
│   on :80    │        JSON responses           │   Ping scheduler (60s)   │
└─────────────┘                                └───────────┬──────────────┘
                                                           │ pg Pool
                                                           ▼
                                                ┌──────────────────────┐
                                                │   PostgreSQL :5432   │
                                                │   targets table      │
                                                │   ping_logs table    │
                                                └──────────────────────┘
```

**Stack:**
- **Backend:** Node.js + TypeScript + Express
- **Database:** PostgreSQL (via `pg` connection pool)
- **Frontend:** React + TypeScript + Vite, served by nginx
- **Containerization:** Docker Compose

---

## 🚀 1-Line Setup

```bash
docker compose up --build
```

Then open **http://localhost** in your browser. The dashboard will appear immediately. The backend begins pinging all registered URLs within the first 60 seconds.

> **Prerequisites:** Docker Desktop must be running.

---

## 🧪 Verifying Up / Down Detection

Follow these exact steps to reproduce the up/down states our logic handles:

### Step 1 — Add a healthy URL (should show UP)

In the dashboard form:
- **Label:** `Example (healthy)`
- **URL:** `https://example.com`

Click **+ Add**. Within 60 seconds the card will show a green **200** badge and a response time.

### Step 2 — Add an unreachable URL (should show DOWN)

In the dashboard form:
- **Label:** `Broken domain`
- **URL:** `https://this-domain-does-not-exist-xyz123.com`

Click **+ Add**. Within 60 seconds the card will show a red **DNS_FAILURE** badge.

### Step 3 — Add a malformed URL (immediate DOWN on first ping)

- **Label:** `Bad URL`
- **URL:** `htp://not-a-url`

This will be caught before any network call and stored as `MALFORMED_URL`.

### Step 4 — Verify via the API directly (optional)

```bash
# List all monitored targets with their latest status
curl http://localhost:3001/api/targets

# View raw ping history for target with id=1
curl http://localhost:3001/api/targets/1/logs
```

---

## 📡 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/targets` | Register a URL to monitor |
| `GET` | `/api/targets` | List all targets with latest status |
| `GET` | `/api/targets/:id/logs` | Historical ping logs (last 100) |
| `DELETE` | `/api/targets/:id` | Remove a monitored URL |
| `GET` | `/health` | Backend health check |

**POST `/api/targets` body:**
```json
{ "name": "My Site", "url": "https://example.com" }
```

---

## 🗄️ Data Model

**`targets`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | SERIAL PK | Auto-incremented |
| `url` | TEXT UNIQUE | Validated before insert |
| `name` | TEXT | Human-readable label |
| `is_active` | BOOLEAN | Default `true` |
| `created_at` | TIMESTAMPTZ | Auto-set |

**`ping_logs`**
| Column | Type | Notes |
|--------|------|-------|
| `id` | SERIAL PK | |
| `target_id` | INTEGER FK | Cascades on target delete |
| `status_code` | INTEGER | `null` if no HTTP response |
| `response_time_ms` | INTEGER | Always recorded |
| `is_up` | BOOLEAN | `true` = any HTTP response received |
| `error_message` | TEXT | `TIMEOUT`, `DNS_FAILURE`, `MALFORMED_URL`, etc. |
| `checked_at` | TIMESTAMPTZ | Auto-set |

---

## ☁️ Deployment Sketch

> A brief hypothetical architecture for hosting this MVP on AWS.

### Option A — Minimal IaC (Terraform sketch)

```hcl
# main.tf — MVP deployment on AWS

# Single EC2 instance running Docker Compose (simplest possible path)
resource "aws_instance" "uptime_monitor" {
  ami           = "ami-0c55b159cbfafe1f0"  # Amazon Linux 2
  instance_type = "t3.micro"               # ~$9/month

  user_data = <<-EOF
    #!/bin/bash
    yum install -y docker
    systemctl start docker
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" \
      -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    git clone https://github.com/YOUR_USERNAME/uptime-monitor /app
    cd /app && docker-compose up -d
  EOF

  vpc_security_group_ids = [aws_security_group.web.id]
}

# Allow HTTP inbound
resource "aws_security_group" "web" {
  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
```

### Option B — Managed services (next step up)

If I were taking this beyond MVP on AWS:

```
Route 53 (DNS)
    │
    ▼
ALB (Application Load Balancer)
    │
    ├──▶ ECS Fargate (backend container)  ──▶ RDS PostgreSQL (db.t3.micro)
    │
    └──▶ S3 + CloudFront (static frontend build)
```

- **Backend:** ECS Fargate task — no servers to manage, scales to zero cost when idle
- **Database:** RDS PostgreSQL — automated backups, no manual vacuum management
- **Frontend:** S3 + CloudFront — near-zero cost for static assets at global edge
- **Secrets:** AWS Secrets Manager for DB credentials (never in environment variables)

**Why not just EC2 + Docker Compose in production?**
The EC2 approach works perfectly for an MVP demo. For production you'd want the managed services above because: the DB survives a container restart, CloudFront handles global latency, and Fargate means a crashed backend container is automatically replaced.

---

## 🛑 Known Limitations (MVP scope)

- The ping scheduler runs in-process. If the backend container restarts, it resumes within 60s (reads targets from DB on startup). A production system would use a persistent job queue (e.g., BullMQ + Redis).
- No authentication on the API — anyone with network access can add/delete monitors.
- Ping logs are kept indefinitely. A production system would add a cleanup job.
