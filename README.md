# WTN_Phase2_2300080235

**Student ID / Roll Number:** `2300080235`

## Repository Structure

```
WTN_Phase2_2300080235/
├── Lab_Practice_Exercises/
│   └── README.md
└── Capstone_Project/
    ├── Frontend/          # React JS + Vite student management portal
    ├── Backend/           # Spring Boot 3.3 microservices + API Gateway + JWT + MySQL
    ├── docker/            # MySQL database-per-service initialization script
    ├── docker-compose.yml # Full-stack container orchestration
    ├── .env.example
    └── README.md
```

## Capstone Project — EduCore Student Management System

See [Capstone_Project/README.md](./Capstone_Project/README.md) for full architecture, microservices breakdown, API documentation, seeded demo credentials, and setup instructions.

### Quick Start
```bash
cd Capstone_Project
cp .env.example .env
docker compose up --build
```
- **Frontend:** http://localhost:3000
- **API Gateway:** http://localhost:8080
