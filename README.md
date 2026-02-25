Eskalate Founding Full-Stack Engineer Assessment - News API
A production-ready RESTful API for authors to publish content and readers to consume it, featuring a robust analytics engine for tracking engagement and high-frequency data processing.

🚀 Tech Stack
Runtime: Node.js (v20+)

Language: TypeScript

Framework: Express.js

ORM: Prisma

Database: PostgreSQL (Local via pgAdmin)

Auth: JWT & Bcryptjs

🛠️ Setup Instructions
1. Prerequisites
Node.js installed

PostgreSQL instance running

2. Installation
Bash
# Clone the repository
git clone <your-repo-url>

# Navigate to backend directory
cd your-repo-name/backend

# Install dependencies
npm install
3. Environment Configuration
Create a .env file in the backend/ directory:

Code snippet
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/News?schema=public"
JWT_SECRET="your_secure_secret_generated_via_script"
PORT=3000
4. Database Setup
Bash
# Push the Prisma schema to your PostgreSQL database
npx prisma db push
5. Running the Application
Bash
# Start the server in development mode
npm run dev
🏗️ Architectural Choices
Directory Structure: Adheres strictly to the /backend source requirement to ensure automated build compatibility.

Soft Deletion: Implemented via a deletedAt timestamp. This preserves data for the Analytics Engine while ensuring deleted content is globally filtered from public-facing endpoints.

Async Analytics: Read tracking is non-blocking (Fire-and-Forget). The API responds to the reader immediately while the ReadLog is created in the background, ensuring maximum performance.

Analytics Engine: A background job aggregates raw ReadLog events into a DailyAnalytics table, handling high-frequency data efficiently.

💡 Bonus: Rate Limiting Engagement
Question: How would you prevent the same user from refreshing the page and generating 100 ReadLog entries in 10 seconds?

Answer: I implemented an in-memory Read Cache strategy in the getArticleById controller.

When an article is accessed, a unique key is generated using ${articleId}-${userId || IP}.

The system checks this key against a Map containing timestamps.

If the key exists and the last recorded read was less than 10 seconds ago, the ReadLog database insertion is skipped.

This effectively throttles engagement metrics without affecting the user experience.

📁 Repository Structure
Plaintext
/
├── README.md        # Project documentation (Root)
├── .env.example     # Environment template (Root)
├── .gitignore       # Git ignore rules (Root)
└── backend/         # Main source code directory
    ├── prisma/      # Database schema & client
    ├── src/
    │   ├── controllers/
    │   ├── middleware/
    │   ├── routes/
    │   ├── jobs/    # Analytics aggregation logic
    │   └── utils/   # Response formatters & helpers
    └── index.ts     # Server entry point